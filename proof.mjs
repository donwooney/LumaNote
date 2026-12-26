import {_electron} from '../node_modules/playwright-core/index.mjs'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir=fs.mkdtempSync(path.resolve('export-test-'))
const profile=path.join(dir,'profile')
fs.mkdirSync(profile);fs.writeFileSync(path.join(profile,'preferences.json'),'{"language":"zh-CN","autoSave":false}')
const file=path.join(dir,'样本.md'),pdf=path.join(dir,'样本.pdf'),copy=path.join(dir,'找回.md')
const paras=Array.from({length:48},(_,i)=>'第 '+(i+1)+' 段　白屿观测站在海面上记录到第七束光。灯塔 Bay 07 每隔 12 秒闪烁一次，照亮半径约 300 m 的海域。记录员说：“注意观察，别错过下一次闪光。”').join('\n\n')
const text='# 报告\n\n## 白屿观测记录\n\n排版校验　中文与 LumaNote 2.6 混排，第一批样本编号 000317。检验行内公式 $E=mc^2$。\n\n$$\n\\int_0^1 x^2\\,dx=\\frac{1}{3}\n$$\n\n| 编号 | 地点 | 光强 | 状态 |\n| --- | :---: | ---: | --- |\n'+Array.from({length:49},(_,i)=>'| '+(317+i).toString().padStart(6,'0')+' | 东岸 | '+(22+i)+' | 已复核 |').join('\n')+'\n\n## 数学与数据\n\n$$\n'+Array(17).fill('a_{n}^2').join('+')+'=1\n$$\n\n|甲|乙|丙|丁|戊|己|庚|辛|\n|---|---|---|---|---|---|---|---|\n|长文本内容|2|3|4|5|6|7|8|\n\n~~~js\nconst id = "000317";\n~~~\n\n'+paras+'\n\n## 结语\n\n全稿结束 END260\n'
fs.writeFileSync(file,text)
import {chromium} from '../node_modules/playwright-core/index.mjs'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const root=dir,args=[file]
process.env.TEST_PDF=pdf;process.env.TEST_COPY=copy
async function open(executable,name) {
  const profile=path.join(root,name)
  mkdirSync(profile)
  writeFileSync(path.join(profile,'preferences.json'),JSON.stringify({
    language:'zh-CN',autoSave:false,startUpAction:'blank',showTabBar:true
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
    page.setDefaultTimeout(9000)
    await page.locator('.mu-editor').getByText('报告',{exact:true}).first().waitFor()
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

const app=await open(path.resolve('export-runtime/LumaNote.exe'),'test')
try{
 const {page}=app
 const side=page.locator('.sp-panel')
 page.on('pageerror',e=>console.log('ERROR',e.message))
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,240))})
 const bar=page.locator('.sp-bar'),menu=page.locator('.study-tool-menu:not(.luma-picker)')
 const tool=async name=>{await bar.locator('.study-more').click();await menu.getByRole('button',{name,exact:true}).click();await wait(350)}
 const closeSide=()=>side.locator('.sp-close').click()
 await tool('公式')
 await side.getByPlaceholder('输入 LaTeX').fill('\\notacommand{x}')
 await side.locator('.math-error').click()
 assert.ok(await side.getByText('行内公式',{exact:true}).isDisabled())
 await side.getByPlaceholder('输入 LaTeX').fill('\\frac{1}{2}')
 assert.ok(await side.getByText('行内公式',{exact:true}).isEnabled())
 await closeSide()
 await tool('表格')
 await side.locator('select').first().selectOption('right')
 await side.getByText('＋ 列',{exact:true}).click()
 assert.equal(await side.locator('select').count(),3)
 await closeSide()
 await tool('排版')
 await side.getByText('交稿',{exact:true}).click()
 await wait(550)
 await closeSide()
 console.log('PASS formula error and recovery, table, typography')
 await tool('分页预览与导出 PDF')
 await page.getByText('页眉和页脚',{exact:true}).first().click()
 await page.getByText('显示页码和总页数').click()
 await page.getByRole('button',{name:'分页预览',exact:true}).last().click()
 await wait(2100)
 console.log((await page.locator('body').innerText()).slice(-260))
 const modal=page.locator('.luma-proof')
 await modal.locator('canvas').waitFor({timeout:13000})
 console.log('pages',await modal.innerText())
 await page.screenshot({path:'preview260.png'})
 await modal.locator('[data-next]').click()
 await modal.getByLabel('第 2 页').waitFor()
 await modal.locator('[data-save]').click()
 for(let i=0;i<100&&!fs.existsSync(pdf);i++)await wait(100)
 assert.ok(fs.existsSync(pdf))
 assert.equal(fs.readFileSync(file,'utf8'),text)
 assert.deepEqual(fs.readFileSync(pdf),fs.readFileSync(pdf+'.raw'))
 console.log('PASS exact PDF bytes and unchanged Markdown',pdf)
}finally{await close(app)}

