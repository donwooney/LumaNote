import DOMPurify from 'dompurify'
import {createReader} from './reader.mjs'
import {indexNotes,sections,table,merge,snapshot} from './core.mjs'
const ipc=window.electron.ipcRenderer
const io=window.fileUtils
const $=s=>document.querySelector(s)
function el(tag,text='',cls=''){
 const x=document.createElement(tag);x.className=cls;x.textContent=text;return x
}
function group(...nodes){const x=el('div','','sp-row');x.append(...nodes);return x}
function field(hint,value='',tag='input'){
 const x=el(tag,'','sp-field');x.placeholder=hint;x.value=value;x.setAttribute('aria-label',hint);return x
}
const hint=t=>el('p',t,'sp-tip')
const status=el('div','','sp-status')
status.role='status'
function tell(text){status.textContent=text}
function button(label,fn,cls=''){
 const b=el('button',label,cls); b.type='button'
 b.onclick=async e=>{try{tell('');await fn(e)}catch(err){tell(err.message||String(err))}}
 return b
}
const main=(label,fn)=>button(label,fn,'sp-main')
const bar=el('nav','','sp-bar'),panel=el('aside','','sp-panel'),area=el('div','','sp-area'),title=el('b')
let activeToolButton
const close=button('×',()=>closeInspector(),'sp-close')
close.title='收起面板';close.setAttribute('aria-label','收起面板')
panel.append(group(title,close),area,status)
const nav=el('div','','sp-nav')
const openNote=path=>ipc.send('mt::open-file',path,{preview:false})
let engine,mode='',stamp=0,anchor,otherPath='',syncDir='',graph=[],tabChoice=new Map(),expanded=new Set()
let db
function historyDB(){
 return db??=new Promise((yes,no)=>{
 const req=indexedDB.open('study-history-v2',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('documents')
 req.onsuccess=()=>yes(req.result);req.onerror=()=>no(req.error)
 })
}
async function historyFor(path,text){
 if(!path)return []
 const store=await historyDB()
 return new Promise((ok,no)=>{
   const tx=store.transaction('documents',text===undefined?'readonly':'readwrite')
   const data=tx.objectStore('documents'),id=path.toLowerCase(),req=data.get(id)
   let list
   req.onsuccess=()=>{
     list=req.result||[]
     if(text!==undefined&&list[0]?.text!==text){list=snapshot(list,text);data.put(list,id)}
   }
   tx.oncomplete=()=>ok(list);tx.onabort=()=>no(Error('历史记录不可用，请检查磁盘空间'))
 })
}
const file=()=>engine.currentFile.value
const markdown=()=>engine.muya.getMarkdown()
function ready(){
 if(!file()||file().readOnly||engine.sourceCode.value||engine.muya.isReadOnly)throw Error('请在可编辑的可视模式下操作')
}
function capture(){
 if(engine.sourceCode.value)return
 try{anchor=getSelection()?.anchorNode?.parentElement?.closest('.mu-container')?engine.muya.getCursorOffset()?.focus:null}catch{anchor=null}
}
async function apply(text,original=markdown()){
 ready()
 const {id,pathname}=file()
 if(original===text)return
 if(pathname)await historyFor(pathname,original)
 if(file()?.id!==id||markdown()!==original)throw Error('笔记已变化，请重新操作')
 ready()
 engine.muya.replaceContent(text)
 engine.commitStudy()
 anchor=null
 tell('已更新，可用 Ctrl + Z 撤销')
}
async function insert(text,inline=false){
 ready()
 const md=markdown(),lines=md.split('\n')
 let pos=md.trimEnd().length
 if(anchor&&lines[anchor.line]!==undefined){
   const prefix=lines.slice(0,anchor.line).reduce((n,s)=>n+s.length+1,0)
   pos=prefix+(inline?Math.min(lines[anchor.line].length,anchor.ch):lines[anchor.line].length)
   if(inline){
     const marker=lines[anchor.line].match(/^ {0,3}(?:#{1,6}|[-+*>]|\d+\.)\s+/)
     if(marker)pos=Math.max(pos,prefix+marker[0].length)
   }
   const before=md.slice(0,pos)
   if((before.match(/^ {0,3}(?:\x60{3,}|~{3,}|\$\$).*$/gm)||[]).length%2)pos=md.trimEnd().length
 }
 const next=inline?md.slice(0,pos)+text+md.slice(pos):[md.slice(0,pos).replace(/\n+$/,''),text,md.slice(pos).replace(/^\n+/,'')].filter(Boolean).join('\n\n')
 await apply(next.endsWith('\n')?next:next+'\n',md)
}
function paintSections(){
 const body=$('.mu-editor .mu-container')
 if(!body)return
 const controls=[]
 let hide=false,groupId=0,tab=-1,foldId=0
 const key=file()?.id||''
 const candidates=body.querySelectorAll(':scope > :is(h1,h2,h3)')
 if(!nav.childElementCount&&!body.querySelector(':scope > [data-study-hidden]')&&
    !Array.from(candidates).some(h=>/^[#\s\u200b]*[▸▥] /.test(h.textContent))){
   nav.hidden=true
   if(body.querySelector('table'))resizeTables()
   return
 }
 for(const item of body.children){
   if(item.matches('hr,.mu-thematic-break')){hide=false;tab=-1}
   const heading=/^H[1-3]$/.test(item.tagName)
   const label=heading?item.textContent.replace(/^[#\s\u200b]+/,'').trim():''
   if(heading){
     hide=false
     if(label.startsWith('▥ ')){
       if(tab===-1){groupId++;controls.push(el('span','选项','sp-caption'))}
       const n=++tab,k=key+'-t'+groupId
       hide=(tabChoice.get(k)||0)!==n
       controls.push(button(label.slice(2),()=>{tabChoice.set(k,n);paintSections()},hide?'':'is-on'))
     }else{
       tab=-1
       if(label.startsWith('▸ ')){
         const k=key+'-f'+(++foldId)
         hide=!expanded.has(k)
         controls.push(button((hide?'展开 · ':'收起 · ')+label.slice(2),()=>{
           if(expanded.has(k))expanded.delete(k);else expanded.add(k);paintSections()
         }))
         item.removeAttribute('data-study-hidden')
         continue
       }
     }
   }
   item.toggleAttribute('data-study-hidden',hide)
 }
 nav.replaceChildren(...controls)
 nav.hidden=!controls.length
 resizeTables()
}
function blocks(){
 let type='折叠'
 const list=el('div'),rows=[]
 const add=(name,value)=>{
  const t=field('标题',name),body=field('正文',value,'textarea')
  rows.push([t,body]);list.append(t,body)
 }
 const more=button('＋ 增加选项',()=>add('解法 '+(rows.length+1),''))
 function choose(value){
  type=value;rows.length=0;list.replaceChildren();more.hidden=value==='折叠'
  add(more.hidden?'答案解析':'解法一','')
  if(!more.hidden)add('解法二','')
  a.classList.toggle('is-on',more.hidden);b.classList.toggle('is-on',!more.hidden)
 }
 const a=button('折叠块',()=>choose('折叠')),b=button('内容选项卡',()=>choose('选项'))
 choose(type)
 area.append(group(a,b),list,more,main('插入内容',()=>insert(sections(type,rows.map(x=>x[0].value),rows.map(x=>x[1].value))+'\n\n---')),hint('用三级标题标记范围，遇到分隔线或下一个一至三级标题结束。连续的 ▥ 标题组成一组选项。'))
}
function formula(seed=''){
 const src=field('输入 LaTeX',seed||'\\frac{a}{b}','textarea')
 const preview=el('div','','sp-math')
 const error=button('',()=>{src.focus();src.setSelectionRange(offset,offset+length)},'math-error')
 let offset=0,length=1
 const inline=main('行内公式',()=>put(true)),block=button('插入独立公式',()=>put(false))
 const render=()=>{
  error.hidden=true;src.removeAttribute('aria-invalid')
  block.disabled=!src.value.trim();inline.disabled=block.disabled||src.value.includes('\n')
  try{engine.katex.render(src.value,preview,{displayMode:true,throwOnError:true,trust:false})}
  catch(e){
   preview.replaceChildren();block.disabled=inline.disabled=true
   src.setAttribute('aria-invalid','true')
   offset=Math.max(0,e.position??src.value.length);length=Math.max(1,e.length||1)
   const parts=src.value.slice(0,offset).split('\n')
   const msg=String(e.message).split(/ at position| at end of input/)[0].replace(/^KaTeX parse error: /,'')
   error.hidden=false;error.textContent='第 '+parts.length+' 行 · 第 '+(parts.at(-1).length+1)+' 列　'+msg+'　点此定位'
  }
 }
 const controls=group()
 for(const [name,tex] of Object.entries({'分式':'\\frac{a}{b}','积分':'\\int_0^1 f(x)\\,dx','矩阵':'\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}','求和':'\\sum_{i=1}^{n} a_i','根号':'\\sqrt{x}','希腊字母':'\\alpha + \\beta + \\omega','极限':'\\lim_{x\\to 0} f(x)'})){
  controls.append(button(name,()=>{src.value=tex;render()}))
 }
 src.oninput=render;render()
 const put=inline=>{engine.katex.renderToString(src.value,{throwOnError:true});if(!src.value.trim())throw Error('请输入公式');return insert(inline?'$'+src.value+'$':'$$\n'+src.value+'\n$$',inline)}
 area.append(group(inline,block),controls,src,error,preview,button('从图片识别 →',()=>show('识别')))
}
function grid(){
 const box=el('div','','sp-grid'),rows=[['项目','说明'],['',''],['','']],align=[],count=el('small')
 function draw(){
  box.replaceChildren()
  count.textContent=rows.length+' 行 × '+rows[0].length+' 列'
  const selectors=group()
  rows[0].forEach((_,j)=>{
   const select=el('select','','sp-field')
   select.setAttribute('aria-label','第 '+(j+1)+' 列对齐')
   for(const [val,name] of [['','默认'],['left','左对齐'],['center','居中'],['right','右对齐']])select.add(new Option(name,val))
   select.value=align[j]||'';select.onchange=()=>align[j]=select.value
   selectors.append(select)
  })
  box.append(selectors)
  rows.forEach((r,i)=>{const row=group();r.forEach((v,j)=>{
   const f=field(i?'内容':'列名',v);f.oninput=()=>rows[i][j]=f.value;row.append(f)
  });box.append(row)})
 }
 draw()
 area.append(el('b','本文表格列宽'),group(button('自动适应',()=>fitTables(false)),button('平均分配',()=>fitTables(true))),group(el('b','新建表格'),count),box,group(button('＋ 行',()=>{rows.push(rows[0].map(()=>''));draw()}),button('－ 行',()=>{if(rows.length>2&&(!rows.at(-1).some(Boolean)||confirm('删除有内容的末行？')))rows.pop();draw()}),button('＋ 列',()=>{rows.forEach(r=>r.push(''));draw()}),button('－ 列',()=>{if(rows[0].length>1&&(!rows.some(r=>r.at(-1))||confirm('删除有内容的末列？'))){rows.forEach(r=>r.pop());align.length=rows[0].length};draw()})),main('插入表格',()=>insert(table(rows,[],align))),hint('第一行是表头。拖动正文表头右边缘调整列宽，双击恢复。对齐写入 Markdown，手动列宽仅在本机生效。'))
}
function pickImage(onImage){
 let serial=0
 const pick=el('input');pick.type='file';pick.accept='image/jpeg,image/png,image/webp'
 const img=el('img','','sp-image');img.hidden=true
 pick.onchange=async()=>{
   const request=++serial,f=pick.files[0];onImage('');img.hidden=true
   if(!f)return
   if(f.size>5242880||!['image/jpeg','image/png','image/webp'].includes(f.type)){tell('请选择不超过 5 MB 的 PNG、JPEG 或 WebP');return}
   const reader=new FileReader()
   reader.onload=()=>{if(request!==serial)return;img.src=reader.result;img.hidden=false;onImage(img.src)}
   reader.onerror=()=>tell('图片读取失败')
   reader.readAsDataURL(f)
 }
 area.append(pick,img)
 return img
}
function images(){
 let data=''
 const compression=el('div','','luma-compression')
 const img=pickImage(src=>{data=src;compression.replaceChildren()})
 imageOptions(img,()=>data,src=>data=src,compression)
 const alt=field('图片说明','插图'),width=field('图片宽度','420')
 width.type='range';width.min='80';width.max='960';width.value='420'
 const label=hint('宽度 420 px')
 width.oninput=()=>{img.style.width=width.value+'px';label.textContent='宽度 '+width.value+' px'}
 const center=el('input');center.type='checkbox';center.checked=true
 const line=el('label','居中显示 ');line.append(center)
 area.append(alt,label,width,line,main('内嵌到笔记',()=>{
  if(!data)throw Error('请先选图')
  const tag='<img src="'+data+'" width="'+width.value+'" alt="'+alt.value.replace(/[<>"&]/g,'')+'">'
  return insert(center.checked?'<p align="center">'+tag+'</p>':tag)
 }),hint('图片随 Markdown 保存，文件会变大。普通本地图片也可以在正文中拖动缩放。'))
}
function files(){
 const seen=new Set()
 function walk(tree){
  for(const f of tree.files||[])if(f.isMarkdown)seen.add(f.pathname)
  for(const folder of tree.folders||[])walk(folder)
 }
 for(const root of engine.projectStore.roots)walk(root.tree)
 for(const tab of engine.editorStore.tabs)if(tab.pathname)seen.add(tab.pathname)
 return [...seen]
}
const label=p=>(engine.projectStore.FILE_LABEL(p)||p).replaceAll('\\',' / ')
const basename=p=>p.split(/[\\/]/).pop()
const tabFor=p=>engine.editorStore.tabs.find(t=>t.pathname===p)
async function read(path){
 const open=tabFor(path)
 return open?open.markdown:await io.readFile(path,'utf8')
}
function go(path){
 const tab=tabFor(path)
 if(tab)engine.editorStore.UPDATE_CURRENT_FILE(tab)
 else openNote(path)
}
async function index(ticket){
 const paths=files(), entries=[]
 let skipped=0
 for(let start=0;start<paths.length;start+=8){
  if(ticket!==stamp)return false
  const batch=await Promise.all(paths.slice(start,start+8).map(async p=>{
    try{
      if((await io.stat(p)).size>8388608)return null
      return [p,await read(p)]
    }catch{return null}
  }))
  for(const x of batch)if(x)entries.push(x);else skipped++
 }
 if(ticket!==stamp)return false
 graph=followMoves(entries)
 tell(skipped?'已跳过 '+skipped+' 篇大于 8 MB 或无法读取的笔记':'')
 return true
}
function noteRow(n,link=false){
 const b=button(label(n.path),()=>go(n.path),'sp-note')
 b.title=n.path
 if(!link)return b
 const add=button('＋',()=>insert('[['+unique(n.path)+']]',true))
 add.title='在正文插入链接'
 return group(b,add)
}
function unique(p){
 const parts=p.replaceAll('\\','/').replace(/\.(md|markdown|mdown|mkd|mkdn)$/i,'').split('/')
 for(let i=1;i<parts.length;i++){
   const tail=parts.slice(-i).join('/')
   if(graph.filter(n=>n.path.replaceAll('\\','/').toLowerCase().replace(/\.(md|markdown|mdown|mkd|mkdn)$/i,'').endsWith('/'+tail.toLowerCase())).length===1)return tail
 }
 return parts.join('/')
}
async function network(ticket){
 area.append(hint('正在读取本地笔记…'))
 if(!await index(ticket))return
 area.replaceChildren()
 const me=graph.find(n=>n.path===file()?.pathname)
 const refresh=button('刷新',()=>show(mode))
 if(mode==='标签'){
  const q=field('输入标签，如 考研/自控')
  const all=new Set(graph.flatMap(n=>n.tags)),tags=group(),list=el('div')
  function filter(){
    const word=q.value.trim().replace(/^#/,'')
    tags.replaceChildren();list.replaceChildren()
    for(const t of [...all].sort())if(t.includes(word))tags.append(button('#'+t,()=>{q.value=t;filter()}))
    for(const n of graph)if(n.tags.some(t=>t.includes(word)))list.append(noteRow(n))
    if(!list.childElementCount)list.append(hint('暂无匹配笔记。用 #标签 在正文中分类。'))
  }
  q.oninput=filter;filter()
  area.append(q,group(main('添加到正文',async()=>{
   const t=q.value.trim().replace(/^#/,'')
   if(!/^[\p{L}\p{N}_/-]+$/u.test(t))throw Error('请输入单个标签')
   await insert(' #'+t+' ',true);show(mode)
  }),refresh),tags,list)
 }else if(mode==='双链'){
  const q=field('按标题或路径查找笔记'),list=el('div')
  const draw=()=>list.replaceChildren(...graph.filter(n=>n!==me&&n.path.toLowerCase().includes(q.value.toLowerCase())).map(n=>noteRow(n,true)))
  q.oninput=draw;draw()
  area.append(group(el('b','引用本文 · '+(me?.back.length||0)),refresh))
  for(const id of me?.back||[])area.append(noteRow(graph[id]))
  area.append(el('b','本文引用 · '+(me?.links.length||0)))
  for(const id of me?.links||[])area.append(noteRow(graph[id]))
  if(me?.missing.length)area.append(hint('未找到或同名不明确：'+me.missing.join('、')))
  area.append(el('b','插入链接'),q,hint('点 ＋ 写入 [[笔记名]]。按 Ctrl 点击正文链接可跳转。'),list)
 }else{
  const q=field('筛选图谱'),canvas=el('div','','sp-canvas')
  const draw=()=>{
   const matches=graph.filter(n=>n.path.toLowerCase().includes(q.value.toLowerCase()))
   const shown=matches.sort((a,b)=>Number(b===me)-Number(a===me)||b.back.length+b.links.length-a.back.length-a.links.length).slice(0,60)
   const create=(name,attrs)=>{
    const x=document.createElementNS('http://www.w3.org/2000/svg',name)
    for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v)
    return x
   }
   const svg=create('svg',{viewBox:'0 0 480 440',role:'img','aria-label':'笔记关系图'})
   const pos=new Map()
   shown.forEach((n,i)=>{
    const angle=(i-1)*Math.PI*2/Math.max(shown.length-1,1)-Math.PI/2
    const r=!i?0:shown.length<12?158:66+(i%3)*59
    pos.set(n,[240+Math.cos(angle)*r,220+Math.sin(angle)*r])
   })
   let edges=0
   for(const [n,[x,y]] of pos)for(const id of n.links){
    const dest=pos.get(graph[id]);if(!dest)continue
    svg.append(create('line',{x1:x,y1:y,x2:dest[0],y2:dest[1],stroke:'currentColor',opacity:'.38','stroke-width':1.5}));edges++
   }
   for(const [n,[x,y]] of pos){
    const g=create('g',{tabindex:0,role:'button','aria-label':label(n.path)})
    const dot=create('circle',{cx:x,cy:y,r:n===me?12:7,fill:n===me?'var(--themeColor)':'var(--editorColor)'})
    const name=create('text',{x,y:y+28,'text-anchor':'middle',fill:'currentColor','font-size':15})
    name.textContent=basename(n.path).replace(/\.\w+$/,'').slice(0,10)
    const tip=create('title',{});tip.textContent=label(n.path)
    g.append(tip,dot,name);g.onclick=()=>go(n.path);g.onkeydown=e=>{if(e.key==='Enter')go(n.path)}
    svg.append(g)
   }
   canvas.replaceChildren(hint('显示 '+shown.length+' / '+matches.length+' 篇 · '+edges+' 条引用'),svg,...shown.map(n=>noteRow(n)))
  }
  q.oninput=draw;draw();area.append(group(q,refresh),canvas)
 }
}
async function versions(ticket){
 const p=file()?.pathname
 if(!p)throw Error('请先保存当前笔记')
 const list=await historyFor(p)
 if(ticket!==stamp)return
 area.append(button('浏览全部快照',archive),main('保存当前快照',async()=>{if(file()?.pathname!==p||engine.sourceCode.value)throw Error('请切回原文的可视模式');await historyFor(p,markdown());show(mode)}),hint('本地保留最近 20 个版本。恢复操作可以撤销。'))
 const preview=el('div')
 area.append(preview)
 for(const item of list){
   area.append(button(new Date(item.time).toLocaleString('zh-CN')+' · '+item.text.length+' 字',()=>{
    const src=field('快照正文',item.text,'textarea');src.readOnly=true
    preview.replaceChildren(src,main('恢复这个版本',async()=>{
      if(file()?.pathname!==p)throw Error('当前笔记已切换')
      await apply(item.text);show(mode)
    }))
   },'sp-note'))
 }
}
function twin(){
 const choose=el('select','','sp-field')
 choose.setAttribute('aria-label','对照笔记')
 const box=field('右栏 Markdown','','textarea')
 box.classList.add('sp-source')
 const paths=files().filter(p=>p!==file()?.pathname)
 if(!paths.length){area.append(hint('请再打开一篇笔记或添加笔记库。'));return}
 for(const p of paths)choose.append(new Option(label(p),p))
 if(paths.includes(otherPath))choose.value=otherPath
 let base='',previous='',loading=0,busy=false
 const key=p=>'draft:'+p
 const conflict=el('div','','luma-conflict')
 const backup=button('草稿另存',async()=>{
  const dest=await ipc.invoke('study:run','snapshot-copy',box.value)
  if(dest)tell('已另存为 '+dest)
 })
 function changed(current){
  submit.disabled=true
  const compare=field('最新原文',current,'textarea')
  compare.readOnly=true
  conflict.hidden=false
  conflict.replaceChildren(el('b','原文已更新，已暂停应用'),hint('上方是你的草稿。先另存草稿，再核对最新原文。'),compare)
  tell('未覆盖原文')
 }
 function persist(){
  if(box.disabled||!previous)return
  try{
   if(box.value===base&&!submit.disabled)sessionStorage.removeItem(key(previous))
   else sessionStorage.setItem(key(previous),JSON.stringify({base,text:box.value}))
   tell('本次会话草稿 · 关闭程序前请应用或另存')
  }catch{tell('会话空间不足，请立即另存草稿')}
 }
 async function load(){
  const path=choose.value,token=++loading
  box.disabled=submit.disabled=backup.disabled=discard.disabled=true
  conflict.hidden=true;box.value=''
  try{
   const text=await read(path)
   if(token!==loading)return
   previous=otherPath=path
   const raw=sessionStorage.getItem(key(path))
   let draft
   if(raw!==null){
    try{draft=JSON.parse(raw)}catch{}
    if(typeof draft?.text!=='string'||typeof draft?.base!=='string')draft={text:raw,base:null}
   }
   base=draft?draft.base:text
   box.value=draft?draft.text:text
   box.disabled=submit.disabled=backup.disabled=discard.disabled=false
   tell(draft?'本次会话草稿，尚未写入笔记':'')
   if(text!==base)changed(text)
  }catch{if(token===loading)tell('无法读取这篇笔记')}
 }
 choose.onchange=load
 box.oninput=persist
 const discard=button('放弃草稿',()=>{
  if(busy)return
  if(box.value!==base&&!window.confirm('放弃右栏草稿并重新读取原文？'))return
  sessionStorage.removeItem(key(previous));return load()
 })
 const submit=main('应用到右栏笔记',async()=>{
  if(busy||box.disabled||submit.disabled||choose.value!==previous)return
  const path=previous,text=box.value,left=file()?.pathname
  const normalize=s=>s.trimEnd().replaceAll('\r\n','\n')
  busy=choose.disabled=box.disabled=discard.disabled=true
  try{
   const current=await read(path)
   if(current!==base)return changed(current)
   if(!area.contains(box)||file()?.pathname!==left)return
   go(path)
   for(let n=0;n<60&&file()?.pathname!==path;n++)await new Promise(r=>setTimeout(r,50))
   await new Promise(r=>setTimeout(r,150))
   if(!area.contains(box)||file()?.pathname!==path)throw Error('笔记已切换，草稿已保留')
   const original=markdown()
   if(file().diskConflict||normalize(original)!==normalize(base))return changed(original)
   await apply(text,original)
   sessionStorage.removeItem(key(path));base=markdown();box.value=base
   if(left&&left!==path)go(left)
   tell('已应用，沿用编辑器保存设置')
  }finally{busy=choose.disabled=box.disabled=discard.disabled=false}
 })
 area.append(choose,box,group(submit,backup,discard),conflict,hint('左栏可视编辑，右栏编辑 Markdown。草稿只保留到本次窗口关闭。'))
 load()
}

const cfg={url:localStorage.getItem('study.url')||'http://127.0.0.1:11434/v1/chat/completions',model:localStorage.getItem('study.model')||'',key:''}
function assistant(ocr){
 const id=file()?.id
 const draft=(!ocr&&writingDrafts.get(id))||{original:lastSelection,task:'',result:''}
 if(!ocr&&id!=null){
   writingDrafts.set(id,draft)
   if(file()?.isPreview)file().isPreview=false
 }
 const ticket=stamp
 const url=field('完整接口地址',cfg.url),model=field('模型名',cfg.model),token=field('密钥（仅本次窗口）',cfg.key)
 token.type='password';token.autocomplete='off'
 const task=field('要发送的内容',ocr?'请识别图片中的数学公式，只输出 LaTeX，不含美元符号或代码围栏。':'','textarea')
 const result=field('回复可在这里修改',draft.result,'textarea')
 if(!ocr){task.value=draft.task;result.oninput=()=>{draft.result=result.value}}
 let image
 const settings=el('details')
 settings.open=!cfg.model
 settings.append(el('summary','模型设置'),hint('兼容 Chat Completions 的完整地址。识别需要视觉模型。'),url,model,token)
 url.oninput=()=>{token.value='';cfg.key=''}
 area.append(settings)
 if(ocr)pickImage(src=>image=src)
 const destination=hint('')
 const update=()=>{destination.textContent='确认后仅发送待发送内容'+(ocr?'和所选图片':'')+'至 '+url.value}
 url.addEventListener('input',update);update()
 const send=main(ocr?'发送并识别':'发送提问',async()=>{
   if(draft.stale)throw Error('原文已更改，请重新选择任务或编辑待发送内容')
   if(draft.pending)throw Error('正在等待上一次回复')
   if(ocr&&!image)throw Error('请先选择公式图片')
   if(!url.value.trim()||!model.value.trim()||!task.value.trim())throw Error('请填写接口地址、模型和提示')
   const parsed=new URL(url.value.trim())
   if(parsed.username||parsed.password||parsed.search||parsed.hash)throw Error('请使用不含密钥、查询参数或片段的地址')
   Object.assign(cfg,{url:parsed.href,model:model.value.trim(),key:token.value})
   localStorage.setItem('study.url',cfg.url);localStorage.setItem('study.model',cfg.model)
   if(!ocr&&draft.result&&!window.confirm('将替换上一次回复，请先复制需要保留的内容。继续？'))return
   draft.pending=true
   if(draft.clear)draft.clear.disabled=true
   draft.send=send
   send.disabled=true;send.textContent='等待响应…'
   try{
    const answer=await ipc.invoke('study:run','ask',{...cfg,prompt:task.value,image})
    draft.result=ocr?answer.trim().replace(/^\${1,2}|\${1,2}$/g,''):answer
    draft.output.value=draft.result
   }catch(e){if(ticket===stamp||draft.output.isConnected)throw Error('请求失败，原文未修改。'+e.message.slice(-120))}
   finally{draft.pending=false;if(draft.clear)draft.clear.disabled=false;draft.send.disabled=false;draft.send.textContent=ocr?'发送并识别':'发送提问'}
 })
 draft.output=result;draft.send=send
 if(draft.pending){send.disabled=true;send.textContent='等待响应…'}
 if(!ocr)writingActions(task,draft)
 area.append(task,destination,send,result,button(ocr?'预览公式':'插入回复',()=>{
   if(!result.value)throw Error('还没有结果')
   if(ocr){show('公式',result.value);return}
   return insert(result.value)
 }))
}
async function digest(text){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('')
}
function sync(){
 const path=file()?.pathname
 if(!path)throw Error('请先保存笔记')
 const root=engine.projectStore.FIND_ROOT(path)?.pathname
 const relative=root?basename(root)+'/'+path.slice(root.length+1).replaceAll('\\','/'):basename(path)
 const target=el('div')
 const choose=button('选择同步文件夹',async()=>{
  const dir=await ipc.invoke('study:run','choose')
  if(dir){syncDir=dir;await compare()}
 })
 async function compare(){
  target.replaceChildren()
  if(!syncDir)return
  if(file()?.pathname!==path||!file().isSaved)throw Error('请先保存当前笔记，再比较')
  const remote=syncDir+'\\'+relative.replaceAll('/','\\')
  if(window.fileUtils.isSamePathSync(remote,path))throw Error('目标与当前文件相同')
  const local=await io.readFile(path,'utf8')
  if(/[\u0000\ufffd]/.test(local))throw Error('只支持 UTF-8 Markdown')
  let copy=null
  if(await io.pathExists(remote)){
   if((await io.stat(remote)).size>16777216)throw Error('远端超过 16 MB，请手动核对')
   copy=await io.readFile(remote,'utf8')
   if(/[\u0000\ufffd]/.test(copy))throw Error('同步文件不是 UTF-8 文本')
  }
  const key='shared:'+path+'|'+remote
  const hash=await digest(local),rh=copy===null?null:await digest(copy)
  const action=merge(hash,rh,localStorage.getItem(key))
  target.append(hint(remote),el('b',({same:'两边一致',push:'本地有新内容',pull:'同步目录有新内容',conflict:'两边不同，已停止自动合并'})[action]))
  if(action==='same'){localStorage.setItem(key,hash);return}
  if(copy!==null){
   const preview=field('同步副本',copy,'textarea');preview.readOnly=true
   target.append(preview)
  }
  const verify=async()=>{
   if(file()?.pathname!==path||!file().isSaved||await io.readFile(path,'utf8')!==local)throw Error('本地笔记已变化，请重新比较')
  }
  if(action==='push')target.append(main('同步到所选文件夹',async()=>{
   await verify()
   await ipc.invoke('study:run','publish',{dir:syncDir,relative,text:local,expected:copy})
   localStorage.setItem(key,hash);await compare()
  }))
  if(action==='pull')target.append(main('应用同步副本',async()=>{
   await verify()
   if(await io.readFile(remote,'utf8')!==copy)throw Error('同步副本已变化，请重新比较')
   await apply(copy);tell('已应用到编辑器，请保存后重新比较')
  }))
  if(action==='conflict')target.append(button('打开副本手动合并',()=>go(remote)),hint('不会覆盖任一文件。将两边改为一致后重新比较。'))
 }
 area.append(hint('单篇双向同步 · 选择两台设备已有的网盘同步目录。保留笔记库名和子目录，仅同步 Markdown，图片请内嵌。'),choose,button('重新比较',compare),target)
 if(syncDir)compare().catch(e=>tell(e.message))
}
const aliasKey='study.alias.22'
const aliases=()=>JSON.parse(localStorage.getItem(aliasKey)||'{}')
const lower=p=>p.replaceAll('\\','/').toLowerCase()
function followMoves(entries){
 const map=aliases()
 const notes=indexNotes(entries)
 const paths=new Map(entries.map(([p],i)=>[lower(p),i]))
 if(!Object.keys(map).length)return notes
 for(const [i,node] of notes.entries()){
  node.missing=node.missing.filter(name=>{
   const tail='/'+lower(name).replace(/\.md$/,'')
   const ids=new Set(Object.entries(map).filter(([p])=>lower(p).replace(/\.md$/,'').endsWith(tail)).map(([,to])=>paths.get(lower(to))).filter(j=>j!=null))
   if(ids.size!==1)return true
   const [dest]=ids
   if(!node.links.includes(dest)){node.links.push(dest);notes[dest].back.push(i)}
   return false
  })
 }
 return notes
}
ipc.on('study:relocated',(_,src,dest)=>{
 const match=p=>lower(p)===lower(src)||lower(p).startsWith(lower(src)+'/')
 const move=p=>match(p)?dest+p.slice(src.length):p
 const prefs=k=>JSON.parse(localStorage.getItem(k)||'null')
 const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
 const favorites=prefs('study.favorites.v1')
 if(favorites){write('study.favorites.v1',favorites.map(move));window.dispatchEvent(new StorageEvent('storage',{key:'study.favorites.v1'}))}
 const order=prefs('study.order.21')
 if(order){
  order.pins=order.pins.map(move)
  order.groups=Object.fromEntries(Object.entries(order.groups).map(([group,rows])=>[move(group),rows.map(move)]))
  write('study.order.21',order);window.dispatchEvent(new Event('study-refresh-order'))
 }
 for(const key of Object.keys(localStorage)){
  const prefix=['study.review.21:','study.equal:','study:column:','draft:'].find(p=>key.startsWith(p))
  if(!prefix)continue
  const rest=key.slice(prefix.length)
  if(!match(rest)&&!lower(rest).startsWith(lower(src)+':'))continue
  const target=prefix+dest+rest.slice(src.length)
  if(target===key)continue
  if(localStorage.getItem(target)===null){
   localStorage.setItem(target,localStorage.getItem(key));localStorage.removeItem(key)
  }else if(prefix==='study.review.21:'){
   const merged=[...new Map([...prefs(target),...prefs(key)].map(m=>[m.id,m])).values()]
   write(target,merged);localStorage.removeItem(key)
  }
 }
 const map=aliases()
 for(const p in map)map[p]=move(map[p])
 if(/\.md$/i.test(src))map[src]=dest
 for(const path of files()){
  if(match(path))map[path]=move(path)
  else if(lower(path).startsWith(lower(dest)+'/'))map[src+path.slice(dest.length)]=path
 }
 write(aliasKey,map)
 if(mode==='审阅')setTimeout(()=>show(mode),120)
})
const hiddenKey='study.hiddenTools'
const toolMenu=el('div','','study-tool-menu')
toolMenu.id='study-tool-menu'
toolMenu.setAttribute('popover','auto')
toolMenu.setAttribute('role','group')
toolMenu.setAttribute('aria-label','研读工具')
const toolButtons=new Map()
const pinKey='luma.toolbar.pins'
const defaultPins=[]
function pins(){
 try{
  const saved=JSON.parse(localStorage.getItem(pinKey)||'null')
  if(Array.isArray(saved))return saved.filter(n=>Object.hasOwn(lineIcons,n)).slice(0,4)
  const old=JSON.parse(localStorage.getItem(hiddenKey)||'[]')
  return defaultPins.filter(n=>!old.includes(n))
 }catch{return defaultPins}
}
function visibility(){
 const selected=pins()
 let count=0
 for(const [name,{pinned}] of toolButtons){
  pinned.hidden=!selected.includes(name)
  if(!pinned.hidden)pinned.dataset.rank=String(++count)
 }
}
function customize(standalone=false){
 const box=el(standalone?'div':'details'),list=el('div','','study-checks')
 if(!standalone)box.append(el('summary','自定义顶部工具栏'))
 box.append(hint('最多固定 4 项。窗口收窄时可在文档菜单中找到全部功能。'),list)
 for(const [name,{pinned}] of toolButtons){
  const label=el('label',name),c=el('input')
  c.type='checkbox';c.checked=!pinned.hidden
  c.onchange=()=>{
   const selected=new Set(pins())
   if(c.checked&&selected.size>=4){c.checked=false;tell('已固定 4 项，请先取消一项');return}
   if(c.checked)selected.add(name)
   else selected.delete(name)
   localStorage.setItem(pinKey,JSON.stringify([...selected]))
   visibility();tell('已更新工具栏')
  }
  label.prepend(c);list.append(label)
 }
 box.append(button('还原工具栏',()=>{
  localStorage.setItem(pinKey,JSON.stringify(defaultPins));visibility();show(mode)
 }))
 area.append(box)
}
function profiles(prefs,update){
 const key='study.presets.22'
 const profiles=()=>JSON.parse(localStorage.getItem(key)||'[]')
 const name=field('新预设名称')
 name.maxLength=28
 const save=button('保存',async()=>{
  const label=name.value.trim()
  if(!label)throw Error('请填写预设名称')
  const {fontSize,lineHeight,editorFontFamily}=await ipc.invoke('mt::preferences::get')
  localStorage.setItem(key,JSON.stringify([{label,layout,base:{fontSize,lineHeight,editorFontFamily}},...profiles().filter(p=>p.label!==label)]))
  show('排版')
 })
 const box=el('details')
 box.append(el('summary','排版预设'),group(name,save))
 for(const p of profiles())box.append(group(button(p.label,async()=>{
  await update(p.base);layout={...defaults,...p.layout};applyLayout();show('排版')
 }),button('移除',()=>{localStorage.setItem(key,JSON.stringify(profiles().filter(x=>x.label!==p.label)));show('排版')})))
 area.append(box)
 const fontGroup=el('details')
 fontGroup.append(el('summary','西文与代码字体'))
 for(const [key,title,options] of [['latin','西文字体',['Georgia','Times New Roman','Arial','Calibri']],['code','代码字体',['Consolas','Cascadia Mono','Courier New','Lucida Console']]]){
  const list=el('select','','sp-field')
  list.setAttribute('aria-label',title)
  for(const name of ['跟随编辑器',...options])list.add(new Option(name,name))
  list.value=layout[key]||'跟随编辑器'
  list.onchange=()=>{layout[key]=list.selectedIndex?list.value:'';applyLayout()}
  fontGroup.append(el('div','', 'sp-tip'),el('b',title),list)
 }
 area.append(fontGroup)
}
document.addEventListener('dblclick',e=>{
 const img=e.target.closest('.mu-container img')
 if(!img||!img.src)return
 const preview=el('dialog','','study-viewer'),photo=img.cloneNode()
 photo.removeAttribute('width');photo.removeAttribute('height');photo.removeAttribute('style')
 let zoom=1
 const set=value=>{zoom=Math.max(.2,Math.min(6,value));photo.style.width=Math.round(zoom*photo.naturalWidth)+'px'}
 const reset=()=>{photo.style.width='';zoom=photo.width/Math.max(1,photo.naturalWidth)}
 const body=el('div','','study-photo')
 body.append(photo)
 preview.append(group(button('−',()=>set(zoom/1.25)),button('适应窗口',reset),button('原尺寸',()=>set(1)),button('＋',()=>set(zoom*1.25)),button('关闭',()=>preview.close())),body)
 preview.onclose=()=>preview.remove()
 preview.onclick=ev=>{if(ev.target===preview||ev.target===body)preview.close()}
 document.body.append(preview);preview.showModal();photo.onload=reset
})


const styleKey='study.layout.21'
const defaults={width:'自适应',align:'左对齐',gap:0.8,indent:0,tracking:0,mixed:true,floating:true}
let layout={...defaults,...JSON.parse(localStorage.getItem(styleKey)||'{}')}
const widths={'自适应':'calc(42em + 124px)','窄版':'764px','标准':'924px','宽版':'1124px','全宽':'100%','跟随偏好':''}
function applyLayout(){
 const root=document.documentElement
 const v=layout
 root.style.setProperty('--luma-break',v.strict===false?'auto':'strict')
 for(const [k,value] of Object.entries({width:widths[v.width],align:v.align==='两端对齐'?'justify':'left',gap:v.gap+'em',indent:v.indent+'em',tracking:v.tracking+'px',spacing:v.mixed?'normal':'no-autospace'}))
   root.style.setProperty('--study-'+k,value)
 for(const k of ['latin','code']){
  root.toggleAttribute('data-study-'+k,!!v[k])
  root.style.setProperty('--study-'+k,JSON.stringify(v[k]||''))
 }
 localStorage.setItem(styleKey,JSON.stringify(v))
 root.toggleAttribute('data-hide-selection-tools',!v.floating)
}
async function typography(ticket){
 let prefs=await ipc.invoke('mt::preferences::get')
 if(stamp!==ticket)return
 async function update(changes){
  const result=await ipc.invoke('mt::preferences::update',changes)
  if(!['persisted','unchanged'].includes(result.status))throw Error('偏好保存失败')
  prefs=result.preferences||{...prefs,...changes}
 }
 function choices(label,key,options){
  const row=group()
  for(const text of options){
   const b=button(text,()=>{layout[key]=text;applyLayout();for(const x of row.children)x.classList.toggle('is-on',x===b)})
   b.classList.toggle('is-on',text===layout[key]);row.append(b)
  }
  area.append(el('b',label),row)
 }
 function slider(text,key,min,max,step,unit,global=false){
  const s=el('input'),out=el('output')
  Object.assign(s,{type:'range',min,max,step,value:global?prefs[key]:layout[key]})
  s.setAttribute('aria-label',text)
  out.textContent=s.value+unit
  s.oninput=()=>{
   out.textContent=s.value+unit
   if(!global){layout[key]=Number(s.value);applyLayout()}
  }
  if(global)s.onchange=()=>update({[key]:Number(s.value)}).catch(e=>tell(e.message))
  area.append(group(el('span',text),s,out))
 }
 const presets=group()
 for(const [name,width,align,gap,indent,fontSize,lineHeight] of [
  ['写作','自适应','左对齐',.7,0,17,1.75],['阅读','窄版','左对齐',1,0,19,1.9],['交稿','标准','两端对齐',.5,2,16,1.75]
 ])presets.append(button(name,async()=>{
  await update({fontSize,lineHeight})
  Object.assign(layout,{width,align,gap,indent,tracking:0,strict:true,mixed:true})
  applyLayout();show('排版')
 }))
 area.append(el('b','中文排版'),presets,hint('只改变编辑区显示。PDF 字号、行距和页边距在导出时单独设置。'))
 profiles(prefs,update)
 choices('正文宽度','width',Object.keys(widths))
 area.append(hint('自适应按字号限制每行约 42 个汉字。跟随偏好使用原有宽度。'))
 choices('段落对齐','align',['左对齐','两端对齐'])
 const fonts=el('select','','sp-field')
 fonts.setAttribute('aria-label','正文字体')
 for(const font of new Set([prefs.editorFontFamily,'Microsoft YaHei','SimSun','KaiTi','FangSong','Georgia','Arial']))fonts.add(new Option(font,font))
 fonts.onchange=()=>update({editorFontFamily:fonts.value}).catch(e=>tell(e.message))
 area.append(el('b','正文字体'),fonts)
 slider('字号','fontSize',12,30,1,'px',true)
 slider('行高','lineHeight',1.2,2.5,.05,' 倍',true)
 slider('段间距','gap',0,2,.1,'em')
 slider('字间距','tracking',0,3,.1,'px')
 slider('首行缩进','indent',0,4,1,' 字')
 for(const [key,text] of [['strict','中文标点严格避头尾'],['mixed','中英文自动间距'],['floating','选中文字显示工具栏']]){
  const l=el('label',text),c=el('input')
  c.type='checkbox';c.checked=key==='strict'?layout.strict!==false:layout[key];c.onchange=()=>{layout[key]=c.checked;applyLayout()}
  l.prepend(c);area.append(l)
 }
 customize()
 area.append(button('恢复星页默认排版',async()=>{
  await update({fontSize:17,lineHeight:1.75,editorFontFamily:'Microsoft YaHei'})
  layout={...defaults};applyLayout();show('排版')
 }),hint('设置保存在本机。段落样式用于可视编辑，不修改 Markdown 源文件。'))
}
const crumbs=el('div','','study-crumbs')
function trail(){
 crumbs.replaceChildren()
 const p=file()?.pathname
 crumbs.hidden=!p
 if(!p)return
 const root=engine.projectStore.FIND_ROOT(p)?.pathname
 let path=root||p.slice(0,p.lastIndexOf('\\'))
 const items=[basename(path),...p.slice(path.length+1).split(/[\\/]/)]
 for(const [i,name] of items.entries()){
  if(i){path=window.path.join(path,name);crumbs.append(el('span','›'))}
  const target=path
  const b=button(name,()=>engine.projectStore.REVEAL_FILE_IN_SIDE_BAR(target))
  b.title=target;crumbs.append(b)
 }
}
function findPath(){
 const q=field('文件名或路径，空格分隔关键词'),list=el('div','','study-results')
 const all=files()
 function search(){
  const words=q.value.toLowerCase().replaceAll('\\','/').trim().split(/\s+/)
  const matches=all.filter(p=>words.every(w=>p.toLowerCase().replaceAll('\\','/').includes(w)))
  const score=p=>words.some(w=>basename(p).toLowerCase().includes(w))?1:0
  matches.sort((a,b)=>score(b)-score(a))
  list.replaceChildren(hint(matches.length?'匹配 '+matches.length+' 篇'+(matches.length>100?' · 显示前 100 篇':''):'没有匹配的笔记'))
  for(const p of matches.slice(0,100)){
   const b=button(basename(p),()=>{go(p);show('')},'sp-note')
   b.title=p;b.append(el('small',p.slice(0,-basename(p).length)));list.append(b)
  }
 }
 q.oninput=search;q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)list.querySelector('button')?.click()}
 area.append(q,list);search();q.focus()
}
function tools(){
 applyLayout()
 observeEditor(()=>file()?.pathname,trail,{immediate:true})
}
function remember(){
 capture()
 const s=getSelection()
 lastSelection=s.anchorNode?.parentElement?.closest('.mu-container')?s.toString().trim():''
}
function review(){
 const path=file()?.pathname
 if(!path){area.append(hint('请先保存笔记。'));return}
 const key='study.review.21:'+path
 const list=()=>JSON.parse(localStorage.getItem(key)||'[]')
 function save(rows){
  localStorage.setItem(key,JSON.stringify(rows))
  lastSelection=''
  show('审阅')
 }
 const quote=field('选中原文，或输入要定位的原文',lastSelection,'textarea')
 const note=field('批注内容或建议替换的新文字','','textarea')
 function add(edit){
  const text=quote.value.trim()
  if(file()?.pathname!==path)throw Error('文件路径已变化，请重新打开审阅')
  if(!text||!note.value.trim())throw Error('请填写原文和内容')
  if(!markdown().includes(text))throw Error('未找到原文，请核对 Markdown 标记')
  save([{id:crypto.randomUUID(),text,body:note.value,edit},...list()])
 }
 area.append(hint('选中文字后添加批注或提出替换建议。记录按文件路径保存在本机。'),quote,note,group(main('添加批注',()=>add(false)),button('建议替换',()=>add(true))))
 for(const item of list()){
  const card=el('section','','study-card')
  const remove=()=>save(list().filter(x=>x.id!==item.id))
  const row=group(button('定位',()=>{
   const walker=document.createTreeWalker($('.mu-container'),NodeFilter.SHOW_TEXT)
   while(walker.nextNode()){
    const node=walker.currentNode,i=node.data.indexOf(item.text)
    if(i<0)continue
    node.parentElement.scrollIntoView({block:'center'})
    const range=new Range();range.setStart(node,i);range.setEnd(node,i+item.text.length)
    CSS.highlights.set('review',new Highlight(range))
    setTimeout(()=>CSS.highlights.delete('review'),3500)
    return
   }
   tell('原文已变化或跨多个格式，请用全文搜索定位')
  }))
  if(item.edit)row.append(main('接受',async()=>{
   ready()
   if(file()?.pathname!==path)throw Error('文件路径已变化，请重新打开审阅')
   const md=markdown(),i=md.indexOf(item.text)
   if(i<0||i!==md.lastIndexOf(item.text))throw Error('原文已变化或出现多次，未执行替换')
   await apply(md.slice(0,i)+item.body+md.slice(i+item.text.length),md)
   if(file()?.pathname===path)remove()
  }))
  row.append(button(item.edit?'拒绝':'解决',remove))
  card.append(el('b',item.edit?'修订建议':'批注'),hint(item.text),el('div',item.body),row)
  area.append(card)
 }
}
function fitTables(equal){
 const path=file()?.pathname
 if(!$('.mu-container table'))throw Error('当前笔记没有表格')
 for(const [i,t] of document.querySelectorAll('.mu-container table').entries()){
  t.classList.toggle('luma-even',equal);t.style.width=equal?'100%':''
  t.style.tableLayout=equal?'fixed':'auto'
  if(path)localStorage.setItem('study.equal:'+path+':'+i,String(equal))
  for(const [j,th] of Array.from(t.rows[0]?.cells||[]).entries()){
   th.style.minWidth=''
   if(path)localStorage.removeItem('study:column:'+path+':'+i+':'+j)
  }
 }
 tell('已调整本文所有表格的列宽')
}

let lastSelection=''
const lessons=[
 ['排版','让长文更好读','写完第一稿，先放下它。\n隔天再读一遍，删掉多余的词。','写完第一稿，先放下它。\n隔天再读一遍，删掉多余的词。','在排版里调整行高和段间距，只改变显示。'],
 ['对照','一边看资料，一边写','周会纪要\n周五前确认发布时间。','周会纪要        │  发布计划\n周五前确认    │  □ 确认日期\n发布时间。    │  □ 通知团队','打开对照，选择另一篇笔记作为参考。'],
 ['历史','找回改掉的句子','周五见。','上一个版本\n周五下午三点，图书馆见。','先查看保存过的快照，确认内容后再恢复。'],
 ['公式','把公式排得更清楚','x^2 + y^2 = r^2','x² + y² = r²','打开公式后可继续编辑，点击插入才会写入正文。'],
 ['AI','把记录整理成要点','今天评审通过，明天提交，周五上线。','✓ 评审通过\n□ 明天提交\n□ 周五上线','这是本地示例。实际使用需要配置模型，确认后才发送。']
]
function actionFinder(){
 const input=field('查找功能或文件 · 试试「页码」')
 input.type='search'
 const results=el('div','','luma-list')
 let paths
 const actions=[
  ['查找文件 · Ctrl + P','文件 笔记 打开','file.quick-open'],
  ['所有命令 · Ctrl + Shift + P','命令 快捷键',null,()=>{closeInspector();engine.openCommandPalette()}],
  ['专注当前段落','高亮 其他段落变淡','view.focus-mode'],
  ['打字机模式','当前行居中 写作','view.typewriter-mode'],
  ['导出 PDF','打印 页眉 页脚 页码 样式',null,()=>{closeInspector();engine.openPdfExport()}],
  ['浏览本地快照','找回 删除 历史 备份',null,archive],
  ...Object.keys(views).filter(n=>n!=='试一试').map(n=>[n,({AI:'润色 翻译 总结 续写',图片:'压缩 失效 缩放',排版:'行距 混排 标点',历史:'恢复 版本 快照',对照:'双栏 参考'})[n]||'',null,()=>show(n)])
 ]
 function search(){
  results.replaceChildren()
  const q=input.value.trim().toLowerCase()
  if(!q)return
  for(const [label,words,id,fn] of actions){
   if((label+' '+words).toLowerCase().includes(q))
    results.append(button(label,fn||(()=>{closeInspector();return run(id)})))
  }
  paths??=files()
  for(const p of paths.filter(p=>basename(p).toLowerCase().includes(q)).slice(0,6)){
   const row=button(basename(p),()=>{closeInspector();go(p)},'sp-note')
   row.append(el('small',label(p)));row.title=p;results.append(row)
  }
  if(!results.childElementCount)results.append(hint('换个关键词，或用 Ctrl + P 查找文件。'))
 }
 input.oninput=()=>{
  search()
  for(const child of area.children)if(child!==input&&child!==results)child.hidden=!!input.value.trim()
 }
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)results.querySelector('button')?.click()}
 area.append(input,results)
 const selected=lastSelection
 const suggestions=selected?['选中文字 → AI 写作',()=>show('AI')]:documentPictures().length?['检查本文图片',()=>show('图片')]:['专注当前段落',()=>{closeInspector();return run('view.focus-mode')}]
 const row=group(button(...suggestions),button('更多命令',()=>{closeInspector();engine.openCommandPalette()}))
 row.classList.add('luma-suggestions')
 area.append(row)
 input.focus({preventScroll:true})
}
async function archive(){
 const ticket=++stamp
 mode='归档';panel.dataset.tool=mode;area.replaceChildren();title.textContent='本地快照'
 const store=await historyDB()
 const keys=await new Promise((resolve,reject)=>{
  const req=store.transaction('documents').objectStore('documents').getAllKeys()
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
 if(ticket!==stamp)return
 const query=field('输入原文件名'),list=el('div','','luma-list'),preview=el('div')
 area.append(hint('每篇最多 20 份。即使原文件被删除，也能把已有快照另存为新文件。'),query,preview,list)
 let request=0
 function search(){
  request++;list.replaceChildren();preview.replaceChildren()
  for(const path of keys.filter(p=>p.includes(query.value.toLowerCase())).slice(0,100)){
   const row=button(path.split(/[\\/]/).pop(),async()=>{
    const id=++request,items=await historyFor(path)
    if(id!==request)return
    preview.replaceChildren(hint(path))
    for(const item of items)preview.append(button(new Date(item.time).toLocaleString()+' · '+item.text.length+' 字',()=>{
     const body=field('历史正文',item.text,'textarea');body.readOnly=true
     preview.replaceChildren(hint(path),body,main('另存为 Markdown',async()=>{
      const dest=await ipc.invoke('study:run','snapshot-copy',item.text)
      tell(dest?'已另存到 '+dest:'已取消另存')
     }),button('返回列表',search))
    }))
   },'sp-note')
   row.title=path;row.append(el('small',path));list.append(row)
  }
  if(!list.childElementCount)list.append(hint('没有匹配的快照。'))
 }
 query.oninput=search;search()
}
const writingDrafts=new Map()
function draftCount(ids){
 let count=0
 for(const [id,v] of writingDrafts){
  if((!ids||ids.includes(id))&&(v.pending||v.result||v.manual&&v.task||v.edited&&v.original))count++
 }
 if(!ids)for(let i=0;i<sessionStorage.length;i++){
  const k=sessionStorage.key(i)
  if(k?.startsWith('draft:'))count++
 }
 return count
}
window.addEventListener('luma-check-drafts',e=>{e.detail.count=draftCount(e.detail.ids)})

function writingActions(task,draft){
 const original=field('原文或选中文字',draft.original,'textarea')
 const options=group()
 const refresh=()=>{
  if(!draft.instruction&&!draft.manual)return
  if(draft.manual){
   draft.stale=original.value!==draft.source
   if(draft.stale)tell('原文已变动。请重新选择任务，或修改下方待发送内容后再发送。')
   else tell('')
  }else{
   task.value=draft.task=original.value.trim()?draft.instruction+'\n\n'+original.value:''
   draft.source=original.value
  }
 }
 original.oninput=()=>{draft.edited=true;draft.original=original.value;refresh()}
 task.oninput=()=>{
  Object.assign(draft,{task:task.value,manual:true,stale:false,source:original.value})
  tell('')
 }
 for(const [name,instruction] of Object.entries({润色:'保留原意，精简措辞，只输出修改后的正文。',总结:'总结为三条要点，不补充未提及的事实。',翻译:'中文译成英文，其余语言译成中文，保留 Markdown 格式。',续写:'沿用原文的语气续写一段，仅输出新增段落。'})){
  const action=button(name,()=>{
   if(!original.value.trim())throw Error('请先填写原文或选中正文')
   if(draft.manual&&task.value&&!window.confirm('用新任务替换手动编辑的待发送内容？'))return
   Object.assign(draft,{instruction,manual:false,stale:false})
   for(const b of options.children)b.setAttribute('aria-pressed',String(b===action))
   refresh()
   task.focus()
  })
  action.setAttribute('aria-pressed',String(draft.instruction===instruction))
  options.append(action)
 }
 const fill=button('填入所选文字',()=>{
  const selection=engine.muya.getSelectedText()||lastSelection
  if(!selection)throw Error('请先在正文中选中文字')
  original.value=selection;original.oninput()
 })
 if(lastSelection&&lastSelection!==draft.original)fill.textContent='使用新选区'
 const clear=button('清空',()=>{
  if((original.value||task.value||draft.result)&&!window.confirm('清空这篇笔记的 AI 原文、提示和回复？'))return
  writingDrafts.delete(file()?.id);lastSelection='';show('AI')
 })
 clear.disabled=!!draft.pending
 draft.clear=clear
 area.append(group(el('b','原文'),fill,clear),original,options,el('b','待发送内容'))
 if(draft.stale)refresh()
}
function documentPictures(){
 return [...document.querySelectorAll('.mu-editor .mu-container img:not(.mu-icon-inner)')].filter(i=>!i.closest('.katex,.mu-icon,.mu-copy-header-link'))
}

function imageOptions(img,getData,setData,compression){
 const report=hint(''),check=button('检查本文图片',()=>{
  const all=documentPictures()
  const broken=all.filter(i=>i.complete&&!i.naturalWidth)
  report.textContent='页面中 '+all.length+' 张，加载失败 '+broken.length+' 张，加载中 '+all.filter(i=>!i.complete).length+' 张。'
  broken.slice(0,10).forEach(i=>report.append(button(i.alt||'定位失效图片',()=>i.scrollIntoView({block:'center'}))))
 })
 area.append(group(check,button('压缩为 WebP',async()=>{
  const src=getData()
  if(compression.childElementCount)throw Error('已压缩，需要重试请先还原')
  if(!src)throw Error('请先选择图片')
  await img.decode()
  if(src!==getData())return
  const c=document.createElement('canvas'),k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
  c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k))
  c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  const next=c.toDataURL('image/webp',.84)
  if(next.length>=src.length){tell('原图更小，已保留原图');return}
  if(getData()!==src||compression.childElementCount)return
  img.src=next;setData(next)
  compression.replaceChildren(el('span','体积减少 '+Math.round(100-next.length*100/src.length)+'%  '),button('还原图片',()=>{
   if(getData()===next){img.src=src;setData(src)}
   compression.replaceChildren()
  }))
 })),hint('压缩仅用于待插入的静态图片，最长边 1600 px。动图会变成单帧。'),compression,report)
}


function discover(){
 actionFinder()
 const list=el('div','','luma-list'),demo=el('div','','luma-demo')
 const block=el('section','','luma-guide')
 block.append(demo,el('b','更多示例'),list)
 area.append(block)
 function choose(index){
  const [name,label,before,after,help]=lessons[index]
  Array.from(list.children).forEach((b,i)=>{b.hidden=i===index})
  const sample=el('div','','luma-sample')
  const toggle=button('查看效果',()=>render(!enabled))
  let enabled=false
  function render(on){
   enabled=on
   sample.textContent=on?after:before
   if(on&&name==='公式')engine.katex.render(before,sample,{displayMode:false,trust:false})
   if(on&&name==='对照'){
    const columns=el('div','','luma-columns')
    columns.append(el('span','周会纪要\n周五前确认发布时间。'),el('span','发布计划\n□ 确认日期\n□ 通知团队'))
    sample.replaceChildren(columns)
   }
   sample.classList.toggle('luma-relaxed',on&&name==='排版')
   toggle.textContent=on?'还原示例':'查看效果'
   toggle.setAttribute('aria-pressed',String(on))
  }
  sample.setAttribute('aria-live','polite')
  render(false)
  const badge=el('small','本地示例 · 不改正文')
  const heading=group(el('b',label),badge)
  demo.replaceChildren(heading,sample,group(toggle,main('打开'+name,()=>show(name,name==='公式'?before:undefined))),hint(help))
 }
 lessons.forEach(([,label],i)=>list.append(button(label,()=>{choose(i);demo.scrollIntoView({block:'nearest'})})))
 choose(0)
}


const views={'固定工具':()=>customize(true),'试一试':discover,'排版':typography,'公式':formula,'表格':grid,'图片':images,'内容':blocks,'审阅':review,'找笔记':findPath,'对照':twin,'标签':network,'双链':network,'图谱':network,'历史':versions,'AI':()=>assistant(false),'识别':()=>assistant(true),'同步':sync}
let reader
async function show(name,seed){
 if(name&&reader&&!reader.dock.hidden){resumeReader=true;togglePDF(false)}
 const ticket=++stamp
 mode=name
 area.replaceChildren();area.scrollTop=0;tell('')
 panel.hidden=!name
 panel.dataset.tool=name
 bar.querySelector('.luma-trial')?.setAttribute('aria-expanded',String(name==='试一试'))
 panel.classList.toggle('sp-wide',name==='图谱'||name==='对照')
 for(const [key,{menu,pinned}] of toolButtons){
   menu.setAttribute('aria-pressed',String(key===name))
   pinned?.setAttribute('aria-pressed',String(key===name))
 }
 if(!name)return
 title.textContent=({'AI':'AI 助手','识别':'公式识别','历史':'版本历史','图谱':'知识图谱','对照':'双栏对照','同步':'同步当前笔记'})[name]||name
 try{await views[name](name==='公式'?seed:ticket)}catch(err){tell(err.message)}
}
const lineIcons={
 '排版':'M3 5h18M3 10h13M3 15h18M3 20h10',
 '公式':'M18 7V4H5l7 8-7 8h13v-3',
 '表格':'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11',
 '图片':'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 6M9 8h.1',
 '内容':'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
 '审阅':'M3 4h18v13H9l-5 4V4M8 9h8M8 13h5',
 '找笔记':'M18 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 15l5 6',
 '对照':'M3 4h18v16H3zM12 4v16',
 '标签':'M3 4h9l9 9-8 8-10-10zM8 8h.1',
 '双链':'M10 7l2-2a5 5 0 0 1 7 7l-3 3M14 17l-2 2a5 5 0 1 1-7-7l3-3M9 15l6-6',
 '图谱':'M10 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 16l5-9M13 7l5 9M7 18h10',
 '历史':'M3 5v6h6M4 10a8 8 0 1 1 1 7M12 7v6l3 2',
 'AI':'M12 3q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9M19 2v5M16.5 4.5h5',
 '识别':'M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5M8 8h8M12 8v9',
 '同步':'M3 10a9 9 0 0 1 16-4l2 3M21 3v6h-6M21 14a9 9 0 0 1-16 4l-2-3M3 21v-6h6'
}
function decorate(b,name){
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',lineIcons[name]);svg.append(path)
 b.replaceChildren(svg,el('span',''+name))
 const tips={'图片':'压缩后再插入，或检查加载失败的图片','排版':'调整行距、中文标点和中英文间距','历史':'找回改掉的段落，或另存快照','对照':'同时查看两篇笔记','AI':'选中正文后润色、总结、翻译或续写','图谱':'查看笔记之间的链接','审阅':'给选中的句子留批注','表格':'预览行列数后再插入','同步':'比较本地笔记与同步目录里的版本'}
 b.title=tips[name]||name;b.setAttribute('aria-label',name)
 b.classList.add('study-key')
}

const toolGroups=[
 ['编辑',['公式','表格','图片','内容','排版']],
 ['导航与研读',['找笔记','对照','审阅','标签','双链','图谱','历史']],
 ['扩展',['同步','AI','识别']]
]
let pdfButton,moreButton,resumeReader=false
const visits=[]
let visitIndex=-1,pendingVisit=null
function trackVisit(pathname){
 if(!pathname)return
 if(pendingVisit!==null&&visits[pendingVisit]===pathname){
   visitIndex=pendingVisit
   pendingVisit=null
   return
 }
 pendingVisit=null
 if(visits[visitIndex]===pathname)return
 visits.splice(visitIndex+1,visits.length,pathname)
 if(visits.length>24)visits.shift()
 visitIndex=visits.length-1
}
async function revisit(direction){
 const index=visitIndex+direction
 const pathname=visits[index]
 if(!pathname)return
 if(!await io.pathExists(pathname))throw Error('原文件已移动或删除：'+pathname)
 pendingVisit=index
 openNote(pathname)
}
function closeInspector(){
 if(resumeReader){togglePDF(true);return}
 show('')
 if(activeToolButton?.isConnected&&!activeToolButton.hidden)activeToolButton.focus()
 else engine.muya.focus()
 activeToolButton=null
}
function openTool(name,trigger){
 activeToolButton=trigger
 return show(mode===name?'':name)
}
async function reopenClosed(){
 const path=engine.editorStore.recentlyClosedFiles?.[0]
 if(!path)throw Error('没有已关闭的文件标签')
 if(!await io.pathExists(path))throw Error('原文件已移动或删除：'+path)
 openNote(path)
 engine.editorStore.recentlyClosedFiles=engine.editorStore.recentlyClosedFiles.filter(item=>item!==path)
}
const previewDialog=el('dialog','','study-paste-dialog')
previewDialog.setAttribute('aria-label','粘贴预览')
function tableFromClipboard(text){
 const rows=text.replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n').map(row=>row.split('\t'))
 const width=rows[0]?.length??0
 if(width<2||width>40||rows.length>200||rows.some(row=>row.length!==width))return ''
 const table=el('table'),body=el('tbody')
 for(const [index,row] of rows.entries()){
   const tr=el('tr')
   for(const value of row)tr.append(el(index===0?'th':'td',value))
   body.append(tr)
 }
 table.append(body)
 return table.outerHTML
}
async function previewPaste(){
 ready()
 const id=file().id,base=markdown(),cursor=engine.muya.getCursorOffset()
 if(!cursor)throw Error('请先在正文中放置光标')
 const data=await window.electron.clipboard.readPreview()
 if(file()?.id!==id||markdown()!==base)throw Error('文档已变化，请重新预览')
 if(!data.text&&!data.html)throw Error(data.tooLarge?'内容超出预览范围':'剪贴板中没有可预览的文字')
 const structured=DOMPurify.sanitize(data.html,{
   ALLOWED_TAGS:['p','br','div','span','strong','b','em','i','s','del','u','pre','code','blockquote',
     'h1','h2','h3','h4','h5','h6','ul','ol','li','table','thead','tbody','tr','th','td','a'],
   ALLOWED_ATTR:['href','colspan','rowspan'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false
 })
 const plain=data.text||new DOMParser().parseFromString(structured,'text/html').body.textContent||''
 const formats=new Map()
 if(plain)formats.set('纯文本','')
 if(structured)formats.set('保留结构',structured)
 const table=tableFromClipboard(plain)
 if(table)formats.set('转换为表格',table)
 if(!formats.size)throw Error('没有可粘贴的内容')
 const choice=el('select','','sp-field')
 choice.setAttribute('aria-label','粘贴格式')
 for(const name of formats.keys())choice.append(new Option(name,name))
 const preview=el('div','','study-paste-content')
 preview.inert=true
 const message=el('p','','sp-tip')
 const update=()=>{
   const html=formats.get(choice.value)
   preview.replaceChildren()
   if(html){
     const template=document.createElement('template')
     template.innerHTML=html
     preview.append(template.content)
   }else preview.append(el('pre',plain))
   message.textContent=data.tooLarge?'超出预览范围的格式已省略。':
     choice.value==='转换为表格'?'首行将作为表头。':
     choice.value==='保留结构'?'仅保留文字和基本结构，图片及样式会省略。':''
 }
 choice.onchange=update
 const confirm=el('button','粘贴','sp-main')
 confirm.type='button'
 confirm.onclick=async()=>{
   try{confirm.disabled=true
     if(file()?.id!==id||markdown()!==base)throw Error('正文已变化，请重新预览')
     ready()
     previewDialog.close('confirm')
     engine.muya.focus()
     if(!engine.muya.setCursorByOffset(cursor))throw Error('原光标位置不可用，请重新预览')
     await engine.muya.editor.clipboard.pasteReviewed(plain,formats.get(choice.value))
     engine.commitStudy()
   }catch(error){
     if(previewDialog.open)message.textContent=error.message
     else engine.notifyWorkbench(error.message)
   }finally{confirm.disabled=false}
 }
 previewDialog.replaceChildren(el('h2','粘贴预览'),choice,preview,message,
   group(button('取消',()=>previewDialog.close()),confirm))
 update()
 if(!previewDialog.open)previewDialog.showModal()
 choice.focus()
}
function register(id,description,execute){
 engine.commands.REGISTER_COMMAND({id,description,execute})
}
function run(id){return engine.commands.EXECUTE_COMMAND(id)}
function positionTools(){
 if(!toolMenu.matches(':popover-open'))return
 const bounds=moreButton.getBoundingClientRect()
 toolMenu.style.top=bounds.bottom+5+'px'
 toolMenu.style.right=Math.max(8,innerWidth-bounds.right)+'px'
 toolMenu.style.maxHeight=Math.max(100,innerHeight-bounds.bottom-15)+'px'
}
function togglePDF(on){
 if(on){resumeReader=false;show('')}
 reader.focusReader(on)
 pdfButton.setAttribute('aria-pressed',String(on))
}
const unwatch=[]
function observeEditor(...args){
 unwatch.push(engine.watch(...args))
}
let detach
function start(){
 if(!window.studyEngine||!$('.editor-with-tabs .container')||engine===window.studyEngine)return
 detach?.()
 const controller=new AbortController()
 const {signal}=controller
 engine=window.studyEngine
 const shell=$('.editor-with-tabs'),container=shell.querySelector('.container')
 reader??=createReader(container,async text=>{
   ready()
   const md=markdown()
   await apply(md.trimEnd()+(md.trim()?'\n\n':'')+text+'\n',md)
 },togglePDF,()=>file()?.filename||"当前笔记")
 container.prepend(reader.dock)
 pdfButton=button('PDF',()=>togglePDF(reader.dock.hidden),'study-pdf')
 pdfButton.title='对照阅读 PDF'
 tools()
 bar.setAttribute('aria-label','编辑工作台')
 const quick=button('搜索',()=>pick('search',quick),'study-quick')
 const source=button('源码',()=>run('view.source-code-mode'),'study-mode')
 observeEditor(()=>engine.sourceCode.value,(value)=>{
   source.textContent=value?'返回写作':'源码'
   source.setAttribute('aria-pressed',String(value))
 },{immediate:true})
 const commands=button('命令',engine.openCommandPalette,'study-commands')
 moreButton=button('文档 ⋯',()=>{
   toolMenu.togglePopover()
   positionTools()
   if(toolMenu.matches(':popover-open'))toolMenu.querySelector('button')?.focus()
 },'study-more')
 moreButton.setAttribute('aria-controls',toolMenu.id)
 moreButton.setAttribute('aria-expanded','false')
 toolMenu.addEventListener('toggle',()=>moreButton.setAttribute('aria-expanded',String(toolMenu.matches(':popover-open'))),{signal})
 window.addEventListener('resize',positionTools,{signal})
 register('study.pdf','星页：对照阅读 PDF',()=>togglePDF(reader.dock.hidden))
 pdfButton.onclick=()=>run('study.pdf')
 register('study.reopen-closed','文件：重新打开已关闭的标签',async()=>{
   try{await reopenClosed()}catch(error){engine.notifyWorkbench(error.message)}
 })
 register('study.paste-preview','编辑：粘贴预览',async()=>{
   try{await previewPaste()}catch(error){engine.notifyWorkbench(error.message)}
 })
 const paste=button('粘贴预览',()=>{
   toolMenu.hidePopover()
   return run('study.paste-preview')
 })
 observeEditor(()=>!!file()&&!file().readOnly&&!engine.sourceCode.value,(available)=>{
   paste.disabled=!available
 },{immediate:true})
 const reopen=button('重新打开关闭的标签',()=>{
   toolMenu.hidePopover()
   return run('study.reopen-closed')
 })
 observeEditor(()=>engine.editorStore.recentlyClosedFiles?.length,(count)=>reopen.disabled=!count,{immediate:true})
 register('study.back','文件：返回上一位置',async()=>{
   try{await revisit(-1)}catch(error){engine.notifyWorkbench(error.message)}
 })
 register('study.forward','文件：前往下一位置',async()=>{
   try{await revisit(1)}catch(error){engine.notifyWorkbench(error.message)}
 })
 const back=button('返回上一位置',()=>{toolMenu.hidePopover();return run('study.back')})
 const forward=button('前往下一位置',()=>{toolMenu.hidePopover();return run('study.forward')})
 const updateVisitButtons=()=>{
   back.disabled=visitIndex<1
   forward.disabled=visitIndex>=visits.length-1
 }
 observeEditor(()=>file()?.pathname,(pathname)=>{
   trackVisit(pathname);updateVisitButtons()
 },{immediate:true})
 const layoutGroup=el('section','','study-tool-group')
 layoutGroup.append(el('strong','工作台'),button('切换文件栏',()=>{toolMenu.hidePopover();return run('view.toggle-sidebar')}),back,forward,reopen,paste)
 layoutGroup.append(button('固定工具',()=>{toolMenu.hidePopover();openTool('固定工具',moreButton)}))
 toolMenu.append(layoutGroup)
 bar.append(pdfButton)
 for(const [groupName,names] of toolGroups){
   const section=el('section','','study-tool-group')
   section.append(el('strong',groupName))
   for(const name of names){
     const id='study.tool.'+name
     register(id,'星页：'+name+({公式:' · LaTeX 数学',历史:' · 找回 快照',图片:' · 压缩',对照:' · 双栏'})[name]||'',()=>openTool(name,activeToolButton))
     const menu=button(name,()=>{
       toolMenu.hidePopover()
       activeToolButton=moreButton
       return run(id)
     })
     decorate(menu,name);menu.onmousedown=remember
     section.append(menu)
     const pinned=button(name,()=>{
         activeToolButton=pinned
         return run(id)
       })
       decorate(pinned,name);pinned.onmousedown=remember
     bar.append(pinned)
     toolButtons.set(name,{menu,pinned})
   }
   toolMenu.append(section)
 }
 const trial=button('试一试',()=>{
   dismissTip()
   return openTool('试一试',trial)
 },'luma-trial')
 const tip=el('div','','luma-welcome')
 const dismissTip=()=>{tip.remove();localStorage.setItem('luma.guide.241','seen')}
 if(!localStorage.getItem('luma.guide.241')){
   const dismiss=button('×',dismissTip)
   dismiss.title='不再提示';dismiss.setAttribute('aria-label',dismiss.title)
   tip.append(el('span','找功能、看示例'),dismiss)
 }
 trial.onmousedown=remember
 trial.title='查找文件或功能，用示例看效果'
 const cue=el('span','','luma-cue')
 trial.append(cue)
 trial.setAttribute('aria-label','试一试')
 trial.setAttribute('aria-expanded','false')
 moreButton.onmousedown=remember
 const sidebar=button('',()=>{
  if(innerWidth<=940&&(mode||!reader.dock.hidden)){
   if(mode)closeInspector()
   if(!reader.dock.hidden)togglePDF(false)
   if($('.side-bar')?.style.display!=='none')return
  }
  run('view.toggle-sidebar')
 },'luma-sidebar')
 const ns='http://www.w3.org/2000/svg'
 const icon=document.createElementNS(ns,'svg'),outline=document.createElementNS(ns,'path')
 icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true')
 outline.setAttribute('d','M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM9 4v16')
 icon.append(outline);sidebar.append(icon)
 sidebar.title='显示或隐藏文件栏'
 sidebar.setAttribute('aria-label',sidebar.title)
 bar.prepend(sidebar)
 let cueFrame
 document.addEventListener('selectionchange',()=>{
   if(cueFrame)return
   cueFrame=requestAnimationFrame(()=>{
    cueFrame=0
    const sel=getSelection()
    const active=sel&&!sel.isCollapsed&&sel.anchorNode?.parentElement?.closest('.mu-container')&&sel.focusNode?.parentElement?.closest('.mu-container')
    tip.hidden=!!active
   const text=active?' · 润色 / 总结':''
    if(cue.textContent!==text)cue.textContent=text
   })
 },{signal})
 commands.title='查找命令 · Ctrl + Shift + P'
 quick.title='找文件、搜正文或执行命令'
 register('study.archive','星页：找回本地快照',async()=>{await show('试一试');await archive()})
 register('study.discover','星页：试一试',()=>openTool('试一试',trial))
 const picker=el('div','','study-tool-menu luma-picker')
 picker.setAttribute('popover','auto')
 const plus=button('＋ 插入',()=>pick('insert',plus),'luma-add')
 plus.onmousedown=remember
 function pick(kind,trigger){
  if(picker.matches(':popover-open')){picker.hidePopover();return}
  picker.replaceChildren()
  const add=(label,action)=>picker.append(button(label,()=>{picker.hidePopover();return action()}))
  if(kind==='search'){
   add('找文件　 Ctrl + P',()=>run('file.quick-open'))
   add('搜正文　 Ctrl + Shift + F',()=>run('edit.find-in-folder'))
   add('查找本文　 Ctrl + F',()=>run('edit.find'))
   add('执行命令　 Ctrl + Shift + P',()=>engine.openCommandPalette())
  }else{
   for(const name of ['公式','表格','图片','内容'])add(name==='内容'?'折叠与选项':name,()=>openTool(name,trigger))
   add('粘贴预览',()=>run('study.paste-preview'))
  }
  const r=trigger.getBoundingClientRect()
  picker.style.top=r.bottom+5+'px'
  picker.style.right=Math.max(6,innerWidth-r.right)+'px'
  picker.style.maxHeight=Math.max(80,innerHeight-r.bottom-12)+'px'
  picker.showPopover();picker.querySelector('button').focus()
 }
 const layoutButton=button('',()=>{
   document.documentElement.classList.toggle('classic-workspace')
   localStorage.setItem('luma.classic',document.documentElement.classList.contains('classic-workspace')?'1':'0')
   refreshLayout();toolMenu.hidePopover()
 })
 function refreshLayout(){
   const classic=localStorage.getItem('luma.classic')==='1'
   document.documentElement.classList.toggle('classic-workspace',classic)
   layoutButton.textContent=classic?'恢复简洁布局':'显示路径和已打开文件'
 }
 refreshLayout()
 layoutGroup.append(button('分页预览与导出 PDF',()=>{toolMenu.hidePopover();engine.openPdfExport()}),source,button('目录　Ctrl + K',()=>{toolMenu.hidePopover();return $('.document-outline .outline-toggle')?.click()}),layoutButton,trial)
 for(const b of [source,trial])b.addEventListener('click',()=>toolMenu.hidePopover(),{capture:true,signal})
 bar.append(quick,plus,moreButton)
 container.before(picker)
 document.addEventListener('keydown',e=>{
   if(e.isComposing||e.keyCode===229||e.defaultPrevented)return
   if(e.key==='/'&&e.ctrlKey&&e.altKey&&!e.shiftKey&&e.target.closest('.mu-editor')){
    e.preventDefault();remember();pick('insert',plus)
   }
 },{signal})
 plus.title='插入公式、表格、图片或折叠内容 · Ctrl + Alt + /'
 const firstHint=button('直接写作，或点 ＋ 插入　×',()=>{
   localStorage.setItem('luma.hint25','1');firstHint.remove()
 },'luma-first')
 observeEditor(()=>[file()?.id,file()?.markdown],()=>{
   const empty=file()&&!file().pathname&&!file().markdown?.trim()
   if(empty&&!localStorage.getItem('luma.hint25'))bar.insertBefore(firstHint,quick)
   else if(firstHint.isConnected){firstHint.remove();localStorage.setItem('luma.hint25','1')}
 },{immediate:true})
 picker.addEventListener('keydown',e=>{
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  const items=[...picker.querySelectorAll('button')]
  items[(items.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
 })
 observeEditor(()=>engine.editorStore.tabs.length,n=>shell.classList.toggle('one-note',n===1),{immediate:true})

 engine.commands.SORT_COMMANDS()
 visibility();container.before(bar,crumbs,nav,toolMenu,previewDialog);container.append(panel)
 show('')
 const observer=new MutationObserver(records=>{
  if(records.every(r=>{
   const node=r.target.nodeType===3?r.target.parentElement:r.target
   return node?.matches('.mu-container > p, .mu-container > p *')&&!node.closest('table')
  }))return
  clearTimeout(timer);timer=setTimeout(paintSections,95)
 })
 let timer
 detach=()=>{
  picker.remove();controller.abort()
  clearTimeout(timer);cancelAnimationFrame(cueFrame)
  observer.disconnect()
  for(const stop of unwatch.splice(0))stop()
  if(!reader.dock.hidden)togglePDF(false)
  if(previewDialog.open)previewDialog.close()
  show('')
  toolButtons.clear();toolMenu.replaceChildren();bar.replaceChildren()
  anchor=null;lastSelection='';activeToolButton=null
  resumeReader=false
  detach=null
 }
 window.addEventListener('study-detach',detach,{once:true,signal})
 observer.observe($('.mu-editor'),{childList:true,subtree:true,characterData:true})
 paintSections()
 panel.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing&&e.keyCode!==229){closeInspector();e.stopPropagation()}else if(e.target.matches('textarea,input,select'))e.stopPropagation()}
 observeEditor(()=>engine.editorStore.tabs.map(tab=>tab.id),ids=>{
   for(const id of writingDrafts.keys())if(!ids.includes(id))writingDrafts.delete(id)
 })
 observeEditor(()=>file()?.id,()=>{
   anchor=null;lastSelection=''
   if(['AI','试一试','图片','审阅','双链','标签','图谱','历史','同步'].includes(mode))show(mode)
   setTimeout(paintSections,120)
 })
 observeEditor(()=>[file()?.pathname,file()?.isSaved,file()?.markdown],([p,s,md],[old,was,text])=>{
   if(!p||p!==old||typeof md!=='string')return
   const save=text=>historyFor(p,text).catch(e=>engine.notifyWorkbench('未能保存本地快照 · '+e.message))
   if(was&&text!==md&&typeof text==='string')save(text)
   if(s&&!was)save(md)
 })
}
window.addEventListener('study-ready',start)
start()
function resizeTables(){
 const path=file()?.pathname
 for(const [i,table] of document.querySelectorAll('.mu-container table').entries()){
  const fixed=path&&localStorage.getItem('study.equal:'+path+':'+i)==='true'
  table.style.width=fixed?'100%':'';table.style.tableLayout=fixed?'fixed':'auto'
  table.classList.toggle('luma-even',!!fixed)
  for(const [j,cell] of Array.from(table.rows[0]?.cells||[]).entries()){
   const key='study:column:'+path+':'+i+':'+j
   const width=Number(localStorage.getItem(key))
   cell.style.minWidth=width&&path?width+'px':''
   cell.ondblclick=e=>{
    if(cell.getBoundingClientRect().right-e.clientX>10)return
    cell.style.minWidth=''
    if(path)localStorage.removeItem(key)
   }
   cell.onpointermove=e=>{cell.style.cursor=cell.getBoundingClientRect().right-e.clientX<10?'col-resize':''}
   cell.onpointerdown=e=>{
     const rect=cell.getBoundingClientRect()
     if(e.detail>1)return
     if(e.button!==0||rect.right-e.clientX>10)return
     e.preventDefault();e.stopPropagation()
     const move=x=>{table.classList.remove('luma-even');table.style.width='';table.style.tableLayout='auto';if(path)localStorage.removeItem('study.equal:'+path+':'+i);cell.style.minWidth=Math.max(48,Math.min(1000,Math.round(rect.width+x.clientX-e.clientX)))+'px'}
     const stop=()=>{
       window.removeEventListener('pointermove',move)
       window.removeEventListener('pointerup',stop)
       window.removeEventListener('pointercancel',stop)
       if(path)localStorage.setItem(key,parseInt(cell.style.minWidth)||0)
     }
     window.addEventListener('pointermove',move)
     window.addEventListener('pointerup',stop)
     window.addEventListener('pointercancel',stop)
   }
  }
 }
}
document.addEventListener('click',e=>{
 if(!e.ctrlKey||!e.target.closest('.mu-editor')||e.target.closest('code,pre,a'))return
 const pos=document.caretPositionFromPoint(e.clientX,e.clientY)
 if(pos?.offsetNode.nodeType!==3)return
 const text=pos.offsetNode.nodeValue
 for(const m of text.matchAll(/\[\[([^\]\n]+)\]\]/g)){
  if(m.index>pos.offset||pos.offset>m.index+m[0].length)continue
  const path=file()?.pathname
  const notes=followMoves([[path||'',m[0]],...files().filter(p=>p!==path).map(p=>[p,''])])
  const n=notes[notes[0].links[0]]
  if(n?.path)go(n.path);else show('双链')
  e.preventDefault();e.stopPropagation()
  break
 }
},true)
