import {palette,normalized,clamp,citation,quote} from './pdfModel.mjs'
import './reader.css'
import {searchText,matchOffsets} from './pdfSearch.mjs'
const create=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
const div=(cls,...nodes)=>{const n=create('div',cls);n.append(...nodes);return n}
const ipc=window.electron.ipcRenderer
let lib
export async function library(){
 if(!lib){
  const [pdf,worker]=await Promise.all([
   import('../../../../../../../pdfdeps/node_modules/pdfjs-dist/build/pdf.mjs'),
   import('../../../../../../../pdfdeps/node_modules/pdfjs-dist/build/pdf.worker.min.mjs?url')
  ])
  pdf.GlobalWorkerOptions.workerSrc=new URL(worker.default,document.baseURI).href
  lib=pdf
 }
 return lib
}
const historyKey='study.pdf.library.22'
const books=()=>JSON.parse(localStorage.getItem(historyKey)||'{}')
const key=id=>'study.pdf.22:'+id
const read=id=>JSON.parse(localStorage.getItem(key(id))||'{"page":1,"zoom":1,"marks":[]}')
const save=(id,data)=>localStorage.setItem(key(id),JSON.stringify(data))
const names=['金黄','青绿','蓝色','粉红']
export function createReader(container,append,activate,targetName){
 const dock=create('section','pd'),tabs=div('pd-tabs'),controls=div('pd-controls'),actions=div('pd-actions')
 const scroll=div('pd-scroll'),drawer=div('pd-drawer'),tip=create('div','pd-tip'),split=div('pd-split')
 const loader=create('input','pd-load')
 const openDocs=new Map()
 let book,task,token=0,drawToken=0,canvas,pageNode,sel,clipping=false,ink=0,drawerMode='',delay,observer,download=false
 const say=t=>{tip.textContent=t}
 const report=e=>{if(e?.name!=='RenderingCancelledException')say(e?.message||String(e))}
 function button(label,fn,title=label,cls=''){
  const b=create('button',cls,label)
  b.type='button';b.title=title;b.setAttribute('aria-label',title)
  b.onmousedown=e=>e.preventDefault()
  b.onclick=async()=>{try{await fn()}catch(e){report(e)}}
  return b
 }
 function remember(){
  if(!book)return
  if(!canvas||dock.hidden)return
  const state=read(book.id)
  save(book.id,{...state,page:book.page,zoom:book.zoom,position:scroll.scrollTop/Math.max(1,scroll.scrollHeight)})
 }
 function focusReader(on){
  if(on===!dock.hidden)return
  if(!on)remember()
  dock.hidden=!on
  if(!on){hideDrawer();return}
  if(book)render(read(book.id).position)
  else home()
 }
 function home(){
  book=null;hideDrawer();token++;task?.cancel();tabs.replaceChildren()
  controls.hidden=actions.hidden=true
  const welcome=div('pd-home',create('div','pd-doc','PDF'),create('h2','','对照阅读'),create('p','','打开本地 PDF，选取文字或框选图表，摘录到右侧笔记。'),button('打开 PDF',()=>loader.click(),'打开 PDF','pd-primary'))
  const recent=Object.entries(books()).sort((a,b)=>b[1].used-a[1].used).slice(0,8)
  if(recent.length)welcome.append(create('h4','','最近阅读'))
  for(const [id,d] of recent){
   const b=button(d.name,()=>load(d.path,d.name,undefined,id),d.path,'pd-recent')
   b.append(create('small','','第 '+read(id).page+' 页'))
   welcome.append(b)
  }
  scroll.replaceChildren(welcome)
  tabs.append(create('b','','PDF 阅读'),button('×',()=>activate(false),'关闭阅读器','pd-close'))
  say('文件在本机打开，批注不会改写原件')
 }
 loader.type='file';loader.accept='.pdf,application/pdf';loader.multiple=true;loader.hidden=true
 loader.onchange=async()=>{
  const files=[...loader.files];loader.value=''
  for(const file of files){
   try{await load(window.electron.webUtils.getPathForFile(file),file.name,file)}catch(e){report(e)}
  }
 }
 async function load(path,name,file,expected,jump){
  if(expected&&openDocs.has(expected))return select(openDocs.get(expected),jump)
  say('正在打开 '+name)
  let bytes
  if(file)bytes=new Uint8Array(await file.arrayBuffer())
  else{
   if(!path||!await window.fileUtils.isFile(path))throw Error('原文件已移动，请重新打开同一份 PDF')
   bytes=new Uint8Array(await window.fileUtils.readFile(path))
  }
  const pdf=await library()
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('').slice(0,24)
  if(expected&&expected!==id)throw Error('原路径的 PDF 内容已变化，请重新选择')
  if(openDocs.has(id))return select(openDocs.get(id),jump)
  const base=new URL('./pdf-assets/',document.baseURI).href
  const job=pdf.getDocument({data:bytes,cMapUrl:base+'cmaps/',cMapPacked:true,standardFontDataUrl:base+'standard_fonts/',useWorkerFetch:false,useWasm:false,isEvalSupported:false})
  let doc
  try{doc=await job.promise}catch(e){
   await job.destroy()
   throw Error(e.name==='PasswordException'?'暂不支持加密 PDF，请打开未加密版本':'无法打开 PDF · '+e.message)
  }
  const info=books()
  info[id]={name,path,used:Date.now()}
  localStorage.setItem(historyKey,JSON.stringify(info))
  const state=read(id)
  const d={id,name,doc,path,page:clamp(state.page,1,doc.numPages),zoom:state.zoom}
  openDocs.set(id,d)
  activate(true)
  await select(d,jump)
 }
 async function select(d,jump){
  remember();hideDrawer();book=d
  const state=read(d.id)
  if(jump)d.page=clamp(jump,1,d.doc.numPages)
  tabs.replaceChildren()
  for(const item of openDocs.values()){
   const tab=button(item.name,()=>select(item),item.name,'pd-tab')
   tab.title=item.path||item.name
   if([...openDocs.values()].filter(a=>a.name===item.name).length>1)tab.textContent=(item.path?.split(/[\\/]/).at(-2)||item.id.slice(0,4))+' / '+item.name
   tab.setAttribute('aria-pressed',String(item===d))
   tabs.append(div('pd-tabset',tab,button('×',async()=>{
    if(item===book)remember()
    openDocs.delete(item.id)
    if(!openDocs.size)home()
    else await select(item===book?[...openDocs.values()].at(-1):book)
    await item.doc.destroy()
   },'关闭 '+item.name)))
  }
  tabs.append(button('＋',()=>loader.click(),'打开其他 PDF'),button('×',()=>activate(false),'关闭阅读器','pd-close'))
  tabs.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  controls.hidden=actions.hidden=false
  await render(jump?0:state.position)
 }
 const pageInput=create('input','pd-page')
 pageInput.type='number';pageInput.min=1;pageInput.setAttribute('aria-label','页码')
 pageInput.onchange=()=>go(Math.round(+pageInput.value))
 pageInput.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)pageInput.blur()}
 const count=create('span'),zoom=button('100%',()=>scale(1),'适合宽度')
 function go(p){
  if(!book)return
  book.page=clamp(p,1,book.doc.numPages);hideDrawer()
  return render()
 }
 function scale(z){
  book.zoom=clamp(z,.5,4)
  return render(scroll.scrollTop/Math.max(scroll.scrollHeight,1))
 }
 const night=button('夜读',()=>{
  dock.classList.toggle('pd-night')
  localStorage.setItem('study.pdf.night',dock.classList.contains('pd-night')?'1':'0')
  night.setAttribute('aria-pressed',String(dock.classList.contains('pd-night')))
 })
 dock.classList.toggle('pd-night',localStorage.getItem('study.pdf.night')==='1')
 night.setAttribute('aria-pressed',String(dock.classList.contains('pd-night')))
 const notes=button('批注',()=>side('批注'),'批注汇总')
 controls.append(button('搜索',()=>side('搜索')),button('目录',()=>side('目录')),button('缩略图',()=>side('缩略图')),button('‹',()=>go(book.page-1),'上一页'),pageInput,count,button('›',()=>go(book.page+1),'下一页'),button('−',()=>scale(book.zoom-.2),'缩小'),zoom,button('＋',()=>scale(book.zoom+.2),'放大'),night)
 const dots=div('pd-dots')
 palette.forEach((c,i)=>{
  const b=button('',()=>{ink=i;paintDots()},names[i]+'高亮','pd-dot')
  b.style.backgroundColor=c;dots.append(b)
 })
 function paintDots(){[...dots.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===ink)))}
 paintDots()
 const crop=button('框选',()=>clip(!clipping),'框选截图')
 function clip(flag){
  clipping=flag;dock.classList.toggle('pd-crop',flag);crop.setAttribute('aria-pressed',String(flag))
  say(flag?'拖动框选图表，松开后插入笔记 · Esc 取消':'选中文字后可高亮、批注或摘录')
 }
 const markup=button('标注 ⋯',()=>{
   if(clipping)clip(false)
   actions.classList.toggle('is-active')
   markup.setAttribute('aria-expanded',String(actions.classList.contains('is-active')))
 },'高亮、批注、框选与导出')
 controls.append(markup)
 markup.setAttribute('aria-expanded','false')
 actions.append(dots,button('高亮',()=>mark('')),button('写批注',()=>comment()),button('摘录到文末',()=>extract(),'追加到当前笔记末尾','pd-primary'),crop,notes,button('导出',()=>side('导出')))
 async function render(position=0){
  if(!book||dock.hidden)return
  clearTimeout(delay);const t=++token,d=book,n=d.page
  actions.classList.remove('is-active');markup.setAttribute('aria-expanded','false');task?.cancel();sel=null;clip(false);canvas=null;pageNode=null
  pageInput.value=n;pageInput.max=d.doc.numPages;count.textContent='/ '+d.doc.numPages
  zoom.textContent=Math.round(d.zoom*100)+'%'
  notes.textContent='批注 '+read(d.id).marks.length
  scroll.replaceChildren()
  say('正在绘制第 '+n+' 页…')
  const p=await d.doc.getPage(n)
  if(t!==token)return
  const unit=p.getViewport({scale:1})
  const size=Math.max(170,scroll.clientWidth-32)*d.zoom
  const view=p.getViewport({scale:size/unit.width})
  const node=div('pd-sheet'),bitmap=create('canvas'),text=div('pd-text'),overlay=div('pd-overlay')
  const ratio=Math.min(3,Math.max(2,devicePixelRatio),Math.sqrt(15000000/(view.width*view.height)),16000/Math.max(view.width,view.height))
  bitmap.width=Math.ceil(view.width*ratio);bitmap.height=Math.ceil(view.height*ratio)
  node.style.width=view.width+'px';node.style.height=view.height+'px'
  node.style.setProperty('--total-scale-factor',String(view.scale*view.userUnit||view.scale))
  node.append(bitmap,overlay,text);scroll.replaceChildren(node)
  scroll.scrollTop=position*scroll.scrollHeight
  task=p.render({canvas:bitmap,viewport:view,transform:[ratio,0,0,ratio,0,0]})
  try{await task.promise}catch(e){if(t===token)report(e);return}
  if(t!==token)return
  pageNode=node;canvas=bitmap
  paint();remember()
  const layer=new lib.TextLayer({textContentSource:p.streamTextContent(),container:text,viewport:view})
  await layer.render()
  if(t!==token)return
  say(text.children.length?'选择文字后高亮或摘录 · 点击页码可跳页':'本页无可选文字，可框选截图或添加页批注')
 }
 function paint(){
  if(!book||!pageNode)return
  const overlay=pageNode.querySelector('.pd-overlay'),marks=read(book.id).marks
  notes.textContent='批注 '+marks.length
  overlay.replaceChildren()
  for(const m of marks.filter(m=>m.page===book.page)){
   for(const [x,y,w,h] of m.boxes){
    const box=div('pd-mark')
    Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%',backgroundColor:m.color})
    overlay.append(box)
   }
  }
 }
 scroll.addEventListener('pointerdown',()=>{sel=null})
 function selection(){
  if(!pageNode||clipping)return
  const s=getSelection(),layer=pageNode.querySelector('.pd-text')
  if(!s.rangeCount||!layer.contains(s.anchorNode)||!layer.contains(s.focusNode))return
  const text=s.toString().trim()
  if(!text){sel=null;return}
  const bounds=pageNode.getBoundingClientRect()
  const boxes=[...s.getRangeAt(0).getClientRects()].map(r=>normalized(r,bounds)).filter(r=>r[2]>.0001&&r[3]>.0001)
  if(boxes.length){sel={text,boxes};actions.classList.add('is-active');markup.setAttribute('aria-expanded','true');say('将追加到《'+targetName()+'》文末')}
 }
 document.addEventListener('selectionchange',selection)
 function mark(note,picked=sel){
  if(!picked&&!note)throw Error('请先选择 PDF 中的文字')
  const state=read(book.id)
  state.marks.push({id:crypto.randomUUID(),text:picked?.text||'',boxes:picked?.boxes||[],note,page:book.page,color:palette[ink]})
  save(book.id,state);paint();getSelection().removeAllRanges();sel=null;say('已保存 · 第 '+book.page+' 页')
 }
 async function extract(item){
  if(!item&&!sel)throw Error('请先选择要摘录的文字')
  await append(quote(item||{...sel,page:book.page},book.name,book.id))
  say('已追加到笔记末尾 · 点击来源返回原页')
 }
 function hideDrawer(){
  drawer.hidden=true;drawerMode='';observer?.disconnect();drawToken++
 }
 function openDrawer(title){
  observer?.disconnect();drawToken++;drawer.hidden=false;drawerMode=title
  drawer.replaceChildren(div('pd-heading',create('b','',title),button('×',hideDrawer,'关闭列表')))
 }
 function comment(){
  const picked=sel,d=book,n=d.page
  openDrawer('新建批注')
  const field=create('textarea')
  field.placeholder='写下想法…';field.maxLength=4000
  drawer.append(create('p','',picked?.text||'第 '+n+' 页 · 整页批注'),field,button('保存批注',()=>{
   if(d!==book||n!==book.page)throw Error('页面已改变，请重新选择')
   if(!field.value.trim())throw Error('请输入批注内容')
   mark(field.value.trim(),picked);hideDrawer()
  },'保存批注','pd-primary'))
  field.focus()
 }
 async function side(mode){
  if(drawerMode===mode)return hideDrawer()
  openDrawer(mode)
  const d=book,t=drawToken
  const state=read(d.id)
  if(mode==='搜索'){
   const input=create('input'),list=div('pd-list')
   input.placeholder='输入关键词，按回车查找'
   drawer.append(input,list);input.focus()
   let queryId=0
   async function find(){
    const phrase=searchText(input.value)
    const id=++queryId
    list.replaceChildren()
    if(!phrase)return
    const status=create('p');list.append(status)
    let count=0
    for(let i=1;i<=d.doc.numPages;i++){
     if(t!==drawToken||queryId!==id)return
     status.textContent='查找中 · '+i+' / '+d.doc.numPages
     const page=await d.doc.getPage(i)
     const data=await page.getTextContent()
     const line=searchText(data.items.map(item=>item.str||'').join(''))
     if(t!==drawToken||queryId!==id)return
     const pos=line.indexOf(phrase)
     if(pos<0)continue
     count++
     const b=button('第 '+i+' 页',async()=>{
      await go(i)
      if(d!==book||!pageNode)return
      const walker=document.createTreeWalker(pageNode.querySelector('.pd-text'),NodeFilter.SHOW_TEXT)
      const nodes=[]
      while(walker.nextNode())nodes.push(walker.currentNode)
      const hit=matchOffsets(nodes.map(n=>n.data),phrase)
      if(!hit){say('已定位到匹配页，当前文本层无法精确高亮');return}
      const r=new Range()
      r.setStart(nodes[hit.first],hit.start);r.setEnd(nodes[hit.last],hit.end)
      const marker=new Highlight(r)
      CSS.highlights.set('pdfmatch',marker)
      const rect=r.getBoundingClientRect()
      scroll.scrollTop+=rect.top-scroll.getBoundingClientRect().top-scroll.clientHeight/2
      scroll.scrollLeft+=rect.left-scroll.getBoundingClientRect().left-scroll.clientWidth/2
      setTimeout(()=>{if(CSS.highlights.get('pdfmatch')===marker)CSS.highlights.delete('pdfmatch')},4000)
     },'查找结果 第 '+i+' 页','pd-entry')
     b.append(create('p','',line.slice(Math.max(pos-20,0),pos+phrase.length+30)))
     list.append(b)
    }
    status.textContent=count?'共匹配 '+count+' 页':'未找到可检索文字'
   }
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)find().catch(report)}
  }else if(mode==='目录'){
   const headings=await d.doc.getOutline()
   if(t!==drawToken)return
   if(!headings?.length)drawer.append(create('p','','这份 PDF 没有书签目录，可用缩略图浏览。'))
   function add(items,level){
    for(const h of items){
     const b=button(h.title,async()=>{
      const dest=typeof h.dest==='string'?await d.doc.getDestination(h.dest):h.dest
      if(!dest)throw Error('该书签未指向文档内的页面')
      const index=typeof dest[0]==='number'?dest[0]:await d.doc.getPageIndex(dest[0])
      if(t===drawToken)await go(index+1)
     },h.title,'pd-entry')
     b.style.paddingLeft=8+12*Math.min(6,level)+'px';drawer.append(b)
     add(h.items||[],level+1)
    }
   }
   add(headings||[],0)
  }else if(mode==='缩略图'){
   const grid=div('pd-thumbs');drawer.append(grid)
   observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     if(!entry.isIntersecting||t!==drawToken)continue
     const b=entry.target
     observer.unobserve(b)
     d.doc.getPage(+b.dataset.page).then(page=>{
      if(t!==drawToken)return
      const v=page.getViewport({scale:160/Math.max(1,page.getViewport({scale:1}).width)})
      if(v.height>1600)return
      const c=create('canvas');c.width=v.width;c.height=v.height;b.prepend(c)
      return page.render({canvas:c,viewport:v}).promise
     }).catch(report)
    }
   },{root:drawer})
   for(let i=1;i<=d.doc.numPages;i++){
    const b=button(String(i),()=>go(i),'第 '+i+' 页')
    b.dataset.page=i;b.setAttribute('aria-pressed',String(i===d.page));grid.append(b);observer.observe(b)
    if(i===d.page)requestAnimationFrame(()=>{drawer.scrollTop=Math.max(0,b.offsetTop-60)})
   }
  }else if(mode==='批注'){
   const q=create('input'),list=div('pd-list')
   q.placeholder='搜索摘录或批注';drawer.append(q,list)
   function refresh(){
    list.replaceChildren()
    const items=read(d.id).marks.filter(m=>(m.text+' '+m.note).toLowerCase().includes(q.value.trim().toLowerCase())).sort((a,b)=>a.page-b.page)
    if(!items.length)list.append(create('p','','暂无匹配批注'))
    for(const m of items){
     const card=div('pd-card',button('第 '+m.page+' 页',async()=>{
      await go(m.page)
      if(m.boxes.length&&pageNode)scroll.scrollTop=m.boxes[0][1]*pageNode.clientHeight-70
     }),create('p','',m.text),create('b','',m.note))
     card.style.borderColor=m.color
     const del=button('删除',()=>{
      if(del.textContent!=='确认删除'){del.textContent='确认删除';return}
      const v=read(d.id);v.marks=v.marks.filter(a=>a.id!==m.id);save(d.id,v);paint();refresh()
     })
     card.append(div('pd-actions',button('摘录',()=>extract(m)),del));list.append(card)
    }
   }
   q.oninput=refresh;refresh()
  }else{
   drawer.append(create('p','','共 '+state.marks.length+' 条批注。另存的 PDF 保留原文与可查看的批注，原文件不变。'),
    button('另存批注 PDF',async()=>{
     if(download)return
     download=true
     try{
      say('正在生成批注副本…')
      const {annotated}=await import('./pdfExport.mjs')
      const bytes=await annotated(await d.doc.getData(),d.doc,read(d.id).marks)
      const saved=await ipc.invoke('study:run','pdf-copy',{bytes,name:d.name})
      say(saved?'已导出 '+saved:'已取消导出')
     }finally{download=false}
    },'另存批注 PDF','pd-primary'),
    button('汇总到当前笔记',async()=>{
     const items=read(d.id).marks.sort((a,b)=>a.page-b.page)
     if(!items.length)throw Error('没有可汇总的批注')
     await append(items.map(m=>quote(m,d.name,d.id)).join('\n\n'))
     hideDrawer();say('已追加 '+items.length+' 条批注')
    }))
  }
 }
 scroll.addEventListener('pointerdown',e=>{
  if(!clipping||!pageNode?.contains(e.target)||!canvas)return
  e.preventDefault()
  const start=pageNode,b=start.getBoundingClientRect(),x=e.clientX,y=e.clientY
  const rect=div('pd-box');start.append(rect)
  scroll.setPointerCapture(e.pointerId)
  function region(ev){
   return normalized({left:Math.min(x,ev.clientX),top:Math.min(y,ev.clientY),right:Math.max(x,ev.clientX),bottom:Math.max(y,ev.clientY)},b)
  }
  scroll.onpointermove=ev=>{
   const [x,y,w,h]=region(ev)
   Object.assign(rect.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
  }
  const end=()=>{rect.remove();scroll.onpointermove=scroll.onpointerup=scroll.onpointercancel=null;clip(false)}
  scroll.onpointercancel=end
  scroll.onpointerup=async ev=>{
   if(!clipping||start!==pageNode)return end()
   const [u,v,w,h]=region(ev);end()
   if(w*b.width<5||h*b.height<5)return
   const out=create('canvas'),ratio=Math.min(1,1800/Math.max(w*canvas.width,h*canvas.height))
   out.width=w*canvas.width*ratio;out.height=h*canvas.height*ratio
   out.getContext('2d').drawImage(canvas,u*canvas.width,v*canvas.height,w*canvas.width,h*canvas.height,0,0,out.width,out.height)
   try{
    const src=out.toDataURL('image/png')
    await append('![PDF 截图]('+src+')\n\n'+citation(book.name,book.id,book.page))
    say('截图已内嵌到笔记')
   }catch(err){report(err)}
  }
 })
 scroll.addEventListener('scroll',()=>{
  clearTimeout(delay)
  const d=book,t=token
  delay=setTimeout(()=>{if(d===book&&t===token&&canvas&&!dock.hidden)remember()},180)
 })
 let debounce,lastWidth
 new ResizeObserver(()=>{
  if(lastWidth===scroll.clientWidth||dock.hidden)return
  lastWidth=scroll.clientWidth;clearTimeout(debounce)
  if(book)debounce=setTimeout(()=>render(read(book.id).position).catch(report),160)
 }).observe(scroll)
 split.onpointerdown=e=>{
  e.preventDefault();split.setPointerCapture(e.pointerId)
  split.onpointermove=ev=>{
   const r=dock.parentElement.getBoundingClientRect()
   dock.style.flexBasis=clamp((ev.clientX-r.left)/r.width*100,30,72)+'%'
  }
  split.onlostpointercapture=()=>{split.onpointermove=null}
 }
 dock.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing&&e.keyCode!==229){hideDrawer();clip(false)}if(e.target.matches('input,textarea'))e.stopPropagation()}
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&clipping&&!e.isComposing&&e.keyCode!==229)clip(false)
 })
 dock.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.stopPropagation()}})
 dock.addEventListener('drop',async e=>{
  e.preventDefault();e.stopPropagation()
  for(const file of [...e.dataTransfer.files].filter(f=>/\.pdf$/i.test(f.name))){
   try{await load(window.electron.webUtils.getPathForFile(file),file.name,file)}catch(err){report(err)}
  }
 })
 document.addEventListener('click',e=>{
  const link=e.target.closest('.mu-container .mu-link,.mu-container a')
  const href=link?.href||link?.getAttribute('href')||link?.dataset.raw?.slice(0,-1)
  const m=href?.match(/#study-pdf-([a-f0-9]{24})-(\d+)$/)
  if(!m)return
  e.preventDefault();e.stopImmediatePropagation()
  const info=books()[m[1]]
  activate(true)
  if(info)load(info.path,info.name,undefined,m[1],+m[2]).catch(report)
  else say('请先在本机打开对应 PDF，再点击来源')
 },true)
 window.addEventListener('beforeunload',()=>{if(book&&!dock.hidden)remember()})
 dock.hidden=true;drawer.hidden=true
 dock.append(loader,tabs,controls,actions,scroll,drawer,tip,split)
 container.prepend(dock)
 return {focusReader,open:()=>loader.click(),dock}
}

