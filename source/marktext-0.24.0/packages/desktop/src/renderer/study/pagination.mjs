import {library} from './reader.mjs'
import './pagination.css'
const call=(op,data={})=>window.electron.ipcRenderer.invoke('luma:print',op,data)
const sizes={A3:[297,420],A4:[210,297],A5:[148,210],Letter:[215.9,279.4],Legal:[215.9,355.6],Tabloid:[279.4,431.8]}
export function printable(opts){
 const {pageSize,pageSizeWidth,pageSizeHeight,isLandscape,pageMarginLeft:l,pageMarginRight:r,pageMarginTop:t,pageMarginBottom:b}=opts
 let [w,h]=sizes[pageSize]||[pageSizeWidth,pageSizeHeight]
 if(isLandscape)[w,h]=[h,w]
 const width=w-l-r,height=h-t-b
 if(![w,h,l,r,t,b].every(Number.isFinite)||width<45||height<55||Math.min(l,r,t,b)<0)throw Error('可打印区域过小，请减小页边距。')
 if(opts.pageNumbers&&b<10)throw Error('显示页码时请至少留出 10 mm 下边距。')
 return {width,height}
}
export async function preparePrint(opts){
 const {width,height}=printable(opts)
 const root=document.querySelector('article.print-container')
 const body=root.querySelector('.markdown-body')
 if(!body)throw Error('没有可预览的正文')
 root.style.cssText='display:block;position:fixed;visibility:hidden;left:-30000px;top:0;width:'+width+'mm'
 body.style.setProperty('--paper-height',Math.max(30,height-24)+'mm')
 const warnings=[]
 // Keep measurements together only in the detached print copy.
 const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT)
 const units=/\b\d+(?:\.\d+)?[ \u00a0]?(?:kWh|km|mm|cm|kg|mg|GHz|MHz|Hz|kPa|MPa|kW|kV|ms|mL|ml|GB|MB|KB|m|s|g|V|W|L|℃|°C|%)(?![A-Za-z0-9])/g
 const texts=[]
 for(let t=walker.nextNode();t;t=walker.nextNode())if(!t.parentElement.closest('pre,code,.katex,math,svg,a,style,script'))texts.push(t)
 for(const t of texts){
  const parts=[],text=t.data
  let pos=0
  for(const match of text.matchAll(units)){
   const span=document.createElement('span');span.style.whiteSpace='nowrap';span.textContent=match[0]
   parts.push(text.slice(pos,match.index),span);pos=match.index+match[0].length
  }
  if(pos)t.replaceWith(...parts,text.slice(pos))
 }
 try{
  const images=[...body.querySelectorAll('img')]
  const results=await Promise.all(images.map(async img=>{
    img.loading='eager'
    try{await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(reject,6500))]);return img.naturalWidth>0}catch{return false}
  }))
  if(results.includes(false))warnings.push(results.filter(v=>!v).length+' 张图片未就绪')
  body.getBoundingClientRect()
  await document.fonts.ready
  for(const table of body.querySelectorAll('table')){
   if(table.scrollWidth>body.clientWidth+2 || (table.rows[0]?.cells.length||0)>6){
    table.classList.add('fit-wide')
    warnings.push('宽表已适配，必要时改横向')
   }
  }
  for(const eq of body.querySelectorAll('.katex-display')){
   const inner=eq.querySelector('.katex')||eq
   const need=Math.max(inner.scrollWidth,eq.scrollWidth)
   const allowed=Math.min(eq.parentElement.clientWidth,body.clientWidth)
   if(allowed>0&&need>allowed+2){
    const ratio=allowed/need*.95
    inner.style.fontSize=(parseFloat(getComputedStyle(inner).fontSize)*ratio)+'px'
    warnings.push(ratio<.64?'公式缩放较大，建议拆行或横向':'长公式已缩放')
   }
  }
  if(body.querySelector('.katex-error'))warnings.push('有公式语法错误')
  if(body.scrollWidth>body.clientWidth+3)warnings.push('正文可能溢出，请核对或改横向')
 }finally{root.removeAttribute('style')}
 return [...new Set(warnings)].join(' · ')
}
export async function previewPdf(payload,valid,reset,settings,notify){
 let doc,task,seq=0,zoom=1,index=1,busy=false,fullPage=true
 const dialog=document.createElement('dialog')
 dialog.className='luma-proof'
 dialog.innerHTML='<header><button data-back>返回设置</button><strong>分页预览</strong><span></span><button data-save disabled>保存 PDF</button><button data-close aria-label="关闭预览">×</button></header><nav><button data-prev aria-label="上一页">‹</button><input type="number" min="1" aria-label="页码"><b></b><button data-next aria-label="下一页">›</button><button data-out aria-label="缩小">−</button><button data-fit>适合宽度</button><button data-in aria-label="放大">＋</button></nav><section></section><footer role="status">正在准备页面…</footer>'
 const q=s=>dialog.querySelector(s),stage=q('section'),status=q('footer'),save=q('[data-save]')
 document.body.append(dialog)
 let warning=''
 const draw=async(n)=>{
  if(!doc||!dialog.open)return
  const ticket=++seq
  task?.cancel()
  index=Math.max(1,Math.min(doc.numPages,Math.round(n)||1))
  q('input').value=index
  q('[data-prev]').disabled=index===1;q('[data-next]').disabled=index===doc.numPages
  const page=await doc.getPage(index)
  if(seq!==ticket||!dialog.open)return
  const base=page.getViewport({scale:1})
  const scale=Math.max(.08,Math.min(1.5,(stage.clientWidth-40)/base.width,fullPage?(stage.clientHeight-36)/base.height:Infinity))*zoom
  const viewport=page.getViewport({scale:Math.min(scale*Math.min(2,devicePixelRatio+0.5),Math.sqrt(11000000/(base.width*base.height)))})
  const c=document.createElement('canvas')
  c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);c.style.width=base.width*scale+'px'
  c.setAttribute('aria-label','第 '+index+' 页')
  q('header span').textContent=Math.round(base.width*25.4/72)+' × '+Math.round(base.height*25.4/72)+' mm'
  try{
   task=page.render({canvasContext:c.getContext('2d'),viewport})
   await task.promise
   if(ticket!==seq)return
   stage.replaceChildren(c);stage.scrollTo(0,0)
   status.textContent=warning||'保存的是当前预览的 PDF · 原文保持不变'
   save.disabled=false
  }catch(e){if(ticket===seq)status.textContent='预览渲染失败，请返回设置重试'}
 }
 dialog.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229||e.target.tagName==='INPUT')return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();draw(index+(e.key==='ArrowRight'?1:-1))}
 })
 q('[data-close]').onclick=()=>dialog.close()
 q('[data-back]').onclick=()=>dialog.close('back')
 q('[data-prev]').onclick=()=>draw(index-1);q('[data-next]').onclick=()=>draw(index+1)
 q('input').onchange=e=>draw(+e.target.value)
 q('input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}
 q('[data-out]').onclick=()=>{zoom=Math.max(.5,zoom-.25);draw(index)}
 q('[data-in]').onclick=()=>{zoom=Math.min(3,zoom+.25);draw(index)}
 q('[data-fit]').onclick=()=>{fullPage=!fullPage;zoom=1;q('[data-fit]').textContent=fullPage?'适合宽度':'整页';draw(index)}
 save.onclick=async()=>{
  if(!valid()){save.disabled=true;status.textContent='文档已变更，请返回设置重新生成。';return}
  busy=true;save.disabled=true
  try{
   const path=await call('save',payload)
   if(path){dialog.close();notify(path)}
  }catch(e){status.textContent=e.message}
  finally{busy=false;save.disabled=false}
 }
 dialog.oncancel=e=>{if(busy)e.preventDefault()}
 const resize=new ResizeObserver(()=>{if(doc)draw(index)})
 dialog.onclose=()=>{
  ++seq;resize.disconnect();task?.cancel();doc?.destroy();dialog.remove()
  call('clear').catch(()=>{})
  if(dialog.returnValue==='back')settings()
 }
 try{
  warning=await preparePrint(payload.pageOptions)
  const bytes=await call('preview',payload)
  reset()
  dialog.showModal()
  const pdf=await library()
  const job=pdf.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useWorkerFetch:false,useWasm:false,cMapUrl:new URL('./pdf-assets/cmaps/',document.baseURI).href,standardFontDataUrl:new URL('./pdf-assets/standard_fonts/',document.baseURI).href})
  doc=await job.promise
  if(!dialog.open){await doc.destroy();return}
  q('b').textContent='/ '+doc.numPages;q('input').max=doc.numPages
  resize.observe(stage)
 }catch(e){
  if(dialog.open)dialog.close()
  else{dialog.remove();await call('clear')}
  throw e
 }
}
