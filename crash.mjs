import {chromium} from '../node_modules/playwright-core/index.mjs'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root=mkdtempSync(path.resolve('audit-'))
const left=path.join(root,'甲库','章节'),right=path.join(root,'乙库','附录')
mkdirSync(left,{recursive:true})
mkdirSync(right,{recursive:true})
const readmeA=path.join(left,'导读.md'),readmeB=path.join(right,'导读.md')
writeFileSync(readmeA,'# 甲库导读\n\n这是合成文档甲。\n\n## 章节一\n\n示例。\n')
writeFileSync(readmeB,'# 乙库导读\n\n这是合成文档乙。\n')
const args=[path.dirname(left),path.dirname(right),readmeA]
async function open(executable,name) {
  const profile=path.join(root,name)
  mkdirSync(profile,{recursive:true})
  writeFileSync(path.join(profile,'preferences.json'),JSON.stringify({
    language:'zh-CN',autoSave:false,autoSaveDelay:5000,startUpAction:'openLastFolder',restoreEditors:true,showTabBar:true
  }))
  const active=path.join(profile,'DevToolsActivePort')
  if(existsSync(active))await import('node:fs').then(m=>m.renameSync(active,active+'.previous'));const proc=spawn(executable,['--remote-debugging-port=0','--user-data-dir',profile,...args],{windowsHide:true,stdio:['ignore','ignore','pipe']})
  let diagnostics=''
  proc.stderr.on('data',d=>diagnostics+=d.toString())
  let browser
  try {
    for(let i=0;i<110&&!existsSync(active)&&proc.exitCode===null;i++)await wait(100)
    assert.ok(existsSync(active), diagnostics.slice(-1600))
    const port=Number(readFileSync(active,'utf8').split('\n')[0])
    browser=await chromium.connectOverCDP('http://127.0.0.1:'+port)
    const context=browser.contexts()[0], page=context.pages()[0]||await context.waitForEvent('page',{timeout:8000})
    page.setDefaultTimeout(7000)
    await page.locator('.mu-editor').getByText('甲库导读',{exact:true}).first().waitFor()
    await page.locator('.sp-bar button').first().waitFor()
    return {proc,page,browser}
  } catch(error) {
    await close({proc,browser})
    throw error
  }
}
async function close({proc,browser}) {
  if(proc.exitCode===null) {
    const exit=new Promise(ok=>proc.once('exit',ok))
    proc.kill()
    await exit
  }
  await browser?.close().catch(()=>{})
}
const metrics=new WeakMap()
async function size(page,width,height) {
  if(!metrics.has(page))metrics.set(page,await page.context().newCDPSession(page))
  await metrics.get(page).send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
  await page.waitForFunction(target=>innerWidth===target,width)
}
const screenshots=path.join(root,'screenshots')
mkdirSync(screenshots)
const snapshot=(page,file)=>page.screenshot({scale:'css',path:path.join(screenshots,file),animations:'disabled'})

console.log(root)
const exe=path.resolve('../../outputs/LumaNote-2.6.0/LumaNote.exe')
const app=await open(exe,'crash')
const {page}=app
try{
 await page.locator('.mu-container>p').first().click()
 await page.keyboard.press('End')
 await page.keyboard.insertText('未保存恢复测试260')
 await wait(4500)
 assert.ok(!readFileSync(readmeA,'utf8').includes('恢复测试260'))
 console.log('dirty',await page.evaluate(()=>[window.studyEngine.currentFile.value.isSaved,window.studyEngine.muya.getMarkdown().includes('恢复测试260')]))
}finally{await close(app)}
await wait(1500)
args.length=0
const fresh=await open(exe,'crash')
try{
 await wait(700)
 console.log('recovery',await fresh.page.evaluate(()=>[window.studyEngine.currentFile.value?.isSaved,window.studyEngine.muya.getMarkdown().includes('恢复测试260')]))
 assert.ok(await fresh.page.evaluate(()=>window.studyEngine.muya.getMarkdown().includes('恢复测试260')))
}finally{await close(fresh)}

