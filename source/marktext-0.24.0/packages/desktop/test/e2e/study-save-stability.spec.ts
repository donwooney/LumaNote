import { expect, test } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { launchElectron, sendIpcToRenderer, typeIntoEditor, waitForEditor } from './helpers'

const preferences = { language: 'en', autoSave: false }

test('saving an unedited document preserves its exact bytes and timestamp', async({}, info) => {
  mkdirSync(info.outputDir, { recursive: true })
  const file = info.outputPath('untouched.md')
  const original = Buffer.from('\ufeff# Heading\r\n\r\nTrailing spaces  \r\n\r\n')
  writeFileSync(file, original)
  const modified = statSync(file).mtimeMs
  const { app, page } = await launchElectron([file], { preferences })
  try {
    await waitForEditor(page)
    await page.evaluate(() => {
      const observed = window as Window & { saveFinished?: boolean }
      window.electron.ipcRenderer.on('mt::state::document-saved', () => {
        observed.saveFinished = true
      })
    })
    await sendIpcToRenderer(app, 'mt::editor-ask-file-save')
    await page.waitForFunction(() => (window as Window & { saveFinished?: boolean }).saveFinished)
    expect(readFileSync(file)).toEqual(original)
    expect(statSync(file).mtimeMs).toBe(modified)
  } finally {
    await app.close()
  }
})

for (const diskChange of ['modified', 'removed'] as const) {
  test('saving a copy preserves the draft when the original was ' + diskChange, async({}, info) => {
    mkdirSync(info.outputDir, { recursive: true })
    const file = info.outputPath('original.md')
    const copy = info.outputPath('draft.md')
    writeFileSync(file, 'Original paragraph.\n')
    const { app, page } = await launchElectron([file], { preferences })
    try {
      await waitForEditor(page)
      await typeIntoEditor(page, 'draft text')
      await app.evaluate(({ dialog }, copyPath) => {
        dialog.showMessageBox = async() => ({ response: 0, checkboxChecked: false })
        dialog.showSaveDialog = async() => ({ canceled: false, filePath: copyPath })
      }, copy)
      if (diskChange === 'removed') unlinkSync(file)
      else writeFileSync(file, 'External version.\n')
      await sendIpcToRenderer(app, 'mt::editor-ask-file-save')
      await expect.poll(() => existsSync(copy) && readFileSync(copy, 'utf8')).toContain('draft text')
      if (diskChange === 'removed') expect(existsSync(file)).toBe(false)
      else expect(readFileSync(file, 'utf8')).toBe('External version.\n')
    } finally {
      await app.close()
    }
  })
}


