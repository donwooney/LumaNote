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
  mkdirSync(profile)
  writeFileSync(path.join(profile,'preferences.json'),JSON.stringify({
    language:'zh-CN',autoSave:true,autoSaveDelay:5000,startUpAction:'blank',showTabBar:true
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
const app=await open(path.resolve('../../outputs/LumaNote-2.6.0/LumaNote.exe'),'candidate')
const {page}=app,side=page.locator('.sp-panel'),bar=page.locator('.sp-bar'),trial=page.locator('.luma-trial')
const tool=async name=>{await bar.locator('.study-more').click();await page.locator('.study-tool-menu').getByRole('button',{name,exact:true}).click();await wait(200)}
const shot=async name=>{await wait(240);await snapshot(page,name+'.png')}
const closeSide=async()=>{if(await side.isVisible())await side.locator('.sp-close').click()}
const edit=async text=>{await page.locator('.mu-container>p').first().click();await page.keyboard.press('End');await page.keyboard.insertText(text);await wait(500)}
const info=async()=>page.evaluate(()=>{const e=window.studyEngine;return [e.currentFile.value?.filename,e.currentFile.value?.isSaved,e.muya.getMarkdown().slice(0,130)]})
page.on('pageerror',e=>console.log('error',e.message.slice(0,180)))
const save=async()=>{await page.keyboard.press('Control+s');await wait(650)}
const attempt=async(name,fn)=>{try{await fn()}catch(e){console.log(name,e.message.slice(0,300));await shot(name+'-error')}finally{await closeSide()}}
try{
await size(page,1280,780)
const render=async(name,w,h)=>{
 await size(page,w,h);await wait(400)
 const cd=metrics.get(page)
 const data=await cd.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:w,height:h,scale:1}})
 writeFileSync(path.join(screenshots,name+'.png'),Buffer.from(data.data,'base64'))
 console.log(name,await page.evaluate(()=>['.sp-bar','.study-more','.luma-demo .sp-main','.pd-scroll','.document-body'].map(s=>{const el=document.querySelector(s);if(!el||!el.clientWidth)return '-';const rect=el.getBoundingClientRect();return [s,Math.round(rect.right),Math.round(rect.bottom),el.clientHeight,el.scrollWidth-el.clientWidth]})))
}
const by=(s,name)=>s.getByRole('button',{name,exact:true})
const act=async name=>by(side,name).click()
await render('home',1280,780)
await bar.locator('.study-more').click();await trial.click()
await render('guide',1280,780)
await render('guide720',720,490)
await render('guide550',550,350)
assert.ok((await side.locator('.luma-demo .sp-main').boundingBox()).y<310)
await closeSide()
await size(page,1280,780)
await tool('固定工具')
await side.getByLabel('图片',{exact:true}).check()
await side.getByLabel('AI',{exact:true}).check()
await closeSide()
await bar.getByRole('button',{name:'图片',exact:true}).click()
await act('检查本文图片')
assert.match(await side.innerText(),/页面中 0 张/)
await side.locator('input[type=file]').setInputFiles(path.resolve('LumaNote.png'))
await side.locator('img').waitFor()
await act('压缩为 WebP');await act('检查本文图片');await act('还原图片')
assert.match(await side.locator('img').getAttribute('src'),/^data:image\/png/)
console.log('PASS: pins, zero images, independent reset')
await closeSide()
await tool('对照')
const box=side.getByPlaceholder('右栏 Markdown')
await box.fill('# 乙库导读\n\n旧草稿\n');await closeSide()
writeFileSync(readmeB,'# 乙库导读\n\n外部更新\n')
await wait(500);await tool('对照')
assert.ok(await by(side,'应用到右栏笔记').isDisabled())
assert.match(await side.getByPlaceholder('最新原文').inputValue(),/外部更新/)
assert.match(await box.inputValue(),/旧草稿/)
await render('conflict',1280,780)
await wait(6000)
assert.match(readFileSync(readmeB,'utf8'),/外部更新/)
page.once('dialog',dialog=>dialog.accept())
await act('放弃草稿');await wait(450)
await box.fill('# 乙库导读\n\n外部更新，已核对\n')
await act('应用到右栏笔记');await wait(6500)
console.log('normal',readFileSync(readmeB,'utf8'))
assert.match(readFileSync(readmeB,'utf8'),/已核对/)
console.log('PASS: old draft blocked, normal apply saved')
await closeSide()
await render('duplicates',1280,780)
await page.locator('.mu-container>p').first().evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);getSelection().removeAllRanges();getSelection().addRange(r)})
for(const w of [720,550,880,1160,1240]){
 await render('selected'+w,w,490)
 assert.ok(await bar.evaluate(e=>e.scrollWidth<=e.clientWidth))
}
await size(page,1280,780)
await tool('AI')
const original=side.getByPlaceholder('原文或选中文字')
const task=side.getByPlaceholder('要发送的内容')
await original.fill('旧稿测试');await act('总结');await original.fill('终稿')
assert.match(await task.inputValue(),/终稿/)
const switchTo=async i=>{await page.evaluate(i=>{const s=window.studyEngine.editorStore;s.UPDATE_CURRENT_FILE(s.tabs[i])},i);await wait(450)}
await switchTo(1);assert.equal(await original.inputValue(),'');await switchTo(0)
assert.equal(await original.inputValue(),'终稿')
await task.fill('手工修改的提示');await original.fill('又改了')
await act('发送提问')
assert.match(await side.innerText(),/原文已更改/)
console.log('PASS: AI prompt refresh, per-tab isolation and stale manual prompt blocked')
await closeSide()
await page.locator('.study-themes [data-theme="one-dark"]').click();await wait(400)
await bar.locator('.study-more').click();await trial.click();await render('dark',1366,768);await closeSide()
await bar.locator('.study-pdf').click()
const pdf=page.locator('.pd')
await pdf.locator('input[type=file]').setInputFiles(path.resolve('../v240/export-test-Ilen4H/样本.pdf'))
await pdf.locator('.pd-text span').first().waitFor()
for(const term of ['测试分页','0 段。测试分','正文']){
 await pdf.locator('.pd-controls').getByText('搜索',{exact:true}).click()
 const q=pdf.locator('.pd-drawer input')
 await q.fill(term);await q.press('Enter')
 await pdf.locator('.pd-list .pd-entry').first().click()
 await page.waitForFunction(()=>[...(CSS.highlights.get('pdfmatch')||[])].some(r=>r.toString()))
 const actual=await page.evaluate(()=>[...CSS.highlights.get('pdfmatch')][0].toString())
 console.log('match',actual)
 assert.equal(actual.normalize('NFKC').replaceAll('⻚','页').replaceAll(' ',''),term.replaceAll(' ',''))
}
await render('pdf',920,650);await render('pdf-mini',550,350)
assert.ok((await pdf.locator('.pd-scroll').boundingBox()).height>=115)
console.log('PASS PDF')


}finally{await close(app)}

