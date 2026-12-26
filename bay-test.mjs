import {chromium} from '../node_modules/playwright-core/index.mjs'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {existsSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root=mkdtempSync(path.resolve('bay-test-'))
const lib=path.resolve('../../outputs/星页体验馆')
const args=[lib,path.join(lib,'灯塔来信.md')]
console.log(root)
async function open(executable,name) {
  const profile=path.join(root,name)
  mkdirSync(profile)
  writeFileSync(path.join(profile,'preferences.json'),JSON.stringify({
    language:'zh-CN',autoSave:false,autoSaveDelay:5000,startUpAction:'blank',showTabBar:true
  }))
  const active=path.join(profile,'DevToolsActivePort')
  const proc=spawn(executable,['--remote-debugging-port=0','--user-data-dir',profile,...args],{windowsHide:true,stdio:['ignore','ignore','pipe']})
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
    await page.locator('.mu-editor').getByText('灯塔来信',{exact:true}).first().waitFor()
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

const app=await open(path.resolve('../../outputs/LumaNote-2.6.0/LumaNote.exe'),'profile')
const {page}=app
try{
await size(page,1280,820)
const cd=metrics.get(page)
const shot=async(file)=>{
  await wait(600)
  const {data}=await cd.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:1280,height:820,scale:1}})
  writeFileSync(file+'.png',Buffer.from(data,'base64'))
}
await wait(1200)
await shot('bay-start')
const nav=page.locator('.sp-nav')
console.log(await nav.innerText(),await page.locator('.mu-editor img').evaluateAll(xs=>xs.map(x=>x.naturalWidth)),await page.locator('.mu-editor .katex').count())
await nav.getByText('东岸',{exact:true}).click()
assert.ok(await page.getByText(/周岚坐在潮汐站/).first().isVisible())
await nav.getByText('西堤',{exact:true}).click()
await nav.getByText(/展开.*封存/).click()
assert.ok(await page.getByText(/那排白色小方格/).first().isVisible())
await nav.getByText(/收起.*封存/).click()
console.log('TABS FOLD OK')
await page.locator('.sp-bar .study-more').click()
await page.locator('.study-tool-menu').getByRole('button',{name:'图谱',exact:true}).click()
await wait(800)
console.log('graph',await page.locator('.sp-canvas').innerText())
await shot('bay-graph')
await page.locator('.sp-bar .study-pdf').click()
const pdf=page.locator('.pd')
await pdf.locator('input[type=file]').setInputFiles(path.join(lib,'白屿航海日志.pdf'))
await pdf.locator('.pd-text span').first().waitFor()
await pdf.locator('.pd-controls').getByText('搜索',{exact:true}).click()
await pdf.locator('.pd-drawer input').fill('上层甲板');await pdf.locator('.pd-drawer input').press('Enter')
await pdf.locator('.pd-list .pd-entry').first().click()
await page.waitForFunction(()=>[...(CSS.highlights.get('pdfmatch')||[])].some(r=>r.toString()))
console.log('SEARCH',await pdf.locator('.pd-page').inputValue())
await pdf.locator('.pd-page').fill('1');await pdf.locator('.pd-page').press('Enter')
await wait(500)
await pdf.locator('.pd-close').click()
console.log('links',await page.locator('.mu-editor .mu-link').allInnerTexts())
await page.locator('.mu-editor .mu-link').filter({hasText:'第 2 页'}).first().click()
await wait(1400)
await shot('bay-link')
console.log('return',await pdf.isVisible(),await pdf.locator('.pd-page').inputValue())
assert.ok(await pdf.isVisible()&&await pdf.locator('.pd-page').inputValue()==='2')
await pdf.locator('.pd-close').click()
await wait(600)
}finally{await close(app)}


