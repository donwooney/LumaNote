import { Shelf } from './shelf.mjs'
const ipc=window.electron.ipcRenderer
const storageKey='study.favorites.v1'
const select=q=>document.querySelector(q)
const el=(tag,cls,text='')=>{
  const node=document.createElement(tag)
  node.className=cls
  node.textContent=text
  return node
}
const button=(cls,label,action)=>{
  const b=el('button',cls,label)
  b.type='button'
  b.onclick=action
  return b
}
const panel=el('section','study')
const tools=el('div','study-tools')
const favorites=el('div','study-list')
const filter=el('input','study-filter')
filter.placeholder='筛选收藏 · 文件名或路径'
filter.setAttribute('aria-label','筛选收藏')
const notice=el('div','study-notice')
notice.setAttribute('role','status')
let current='',state='',fold=localStorage.getItem('study.fold')==='1'
const read=()=>new Shelf(localStorage.getItem(storageKey))
function toggle(path) {
  try {
    const s=read()
    s.toggle(path)
    localStorage.setItem(storageKey,s.serialize())
    notice.textContent=''
    if(s.has(path)) { fold=false; filter.value='';localStorage.setItem('study.fold','0') }
    redraw()
  } catch {notice.textContent='无法更新收藏，请检查配置目录。'}
}
const heading=button('study-heading','',()=>{
  fold=!fold;localStorage.setItem('study.fold',fold?'1':'0');redraw()
})
const star=button('study-star','',()=>current && toggle(current))
tools.append(heading,star)
const themes=el('div','study-themes')
for(const [id,label,color] of [['light','白昼','#ffffff'],['everforest-light','暖纸','#f3eacc'],['graphite','石墨','#acb8ca'],['one-dark','夜读','#343b4b']]){
  const b=button('study-swatch','',async()=>{
    const r=await ipc.invoke('mt::preferences::update',{theme:id,followSystemTheme:false})
    if(!['persisted','unchanged'].includes(r.status)) notice.textContent='主题保存失败'
    else {notice.textContent='';syncTheme(r.preferences||{theme:id})}
  })
  b.dataset.theme=id
  b.title=label
  b.setAttribute('aria-label',label)
  b.style.backgroundColor=color
  themes.append(b)
}
function syncTheme(p) {
  for(const b of themes.children) b.setAttribute('aria-pressed',String(p.theme===b.dataset.theme))
}
ipc.invoke('mt::preferences::get').then(syncTheme)
ipc.on('mt::preferences::changed',(_,p)=>syncTheme(p))
const bar=el('div','study-bar')
const add=button('study-add','＋ 添加笔记库',()=>ipc.send('mt::cmd-add-folder'))
bar.append(el('strong','','笔记库'),add)
panel.append(tools,filter,favorites,notice,bar)
filter.oninput=()=>redraw()
filter.onkeydown=e=>{
  e.stopPropagation()
  if(e.isComposing || e.keyCode === 229)return
  if(e.key==='Escape'){ filter.value='';redraw() }
  if(e.key==='Enter') favorites.querySelector('.study-go')?.click()
}
function redraw(){
  let s
  try{s=read()}catch{notice.textContent='无法读取收藏';return}
  heading.hidden=!s.paths.length
  heading.textContent=(fold?'▸  ':'▾  ')+'我的收藏  '+s.paths.length
  heading.setAttribute('aria-expanded',String(!fold))
  const saved=current && s.has(current)
  star.textContent=saved?'★ 已收藏':'☆ 收藏当前'
  star.disabled=!current
  star.title=current?(saved?'取消收藏 ':'收藏 ')+current:'请先打开已保存的笔记'
  star.setAttribute('aria-pressed',String(!!saved))
  favorites.hidden=fold
  filter.hidden=fold||(!filter.value && s.paths.length<4)
  favorites.replaceChildren()
  if(fold)return
  for(const path of s.filter(filter.value)) {
    const row=el('div','study-row')
    const go=button('study-go','',async()=>{
      notice.textContent=''
      if(!await window.fileUtils.pathExists(path)){
        notice.textContent='找不到笔记，请检查原路径或重新收藏。'
        return
      }
      const tab=[...document.querySelectorAll('.tabs-container li[title]')].find(t=>t.title===path)
      if(tab)tab.click()
      else ipc.send('mt::open-file',path,{preview:false})
    })
    go.title=path
    go.append(el('span','study-name',path.split(/[\\/]/).pop().replace(/\.(md|markdown)$/i,'')),el('small','study-path',s.caption(path)))
    if(current===path)go.setAttribute('aria-current','page')
    const remove=button('study-remove','×',()=>toggle(path))
    remove.title='取消收藏 · '+path
    remove.setAttribute('aria-label',remove.title)
    row.append(go,remove);favorites.append(row)
  }
  if(!favorites.childElementCount)favorites.append(el('div','study-empty',s.paths.length?'没有匹配的收藏':'打开笔记后，点 ☆ 固定到这里'))
}
function update(){
  const tabs=[...document.querySelectorAll('.tabs-container li[title]')].filter(t=>t.title)
  const open=new Shelf()
  open.paths=tabs.map(t=>t.title)
  for(const tab of tabs){
    const name=tab.title.split(/[\\/]/).pop().toLowerCase()
    const duplicate=tabs.some(t=>t!==tab && t.title.split(/[\\/]/).pop().toLowerCase()===name)
    if(duplicate)tab.dataset.parent=open.caption(tab.title)
    else delete tab.dataset.parent
  }
  for(const row of document.querySelectorAll('.side-bar .opened-file[title]')){
    const name=row.title.split(/[\\/]/).pop().toLowerCase()
    if(name&&open.paths.some(p=>p!==row.title&&p.split(/[\\/]/).pop().toLowerCase()===name))
      row.dataset.parent=open.caption(row.title)
    else delete row.dataset.parent
  }
  const side=select('.side-bar'), header=side?.querySelector('.sidebar-header')
  if(!side)return
  const footer=side.querySelector('.sidebar-footer')
  if(footer && themes.parentNode!==footer)footer.append(themes)
  if(!header){panel.remove();state='';return}
  const title=header.querySelector('.sidebar-title')
  if(title && title.textContent!=='星页工作区')title.textContent='星页工作区'
  if(panel.parentNode!==side)header.after(panel)
  const path=select('.tabs-container li.active')?.title || side.querySelector('.side-bar-file.current')?.dataset.treePath || ''
  current=/\.(md|mdown|markdown|mkd|mkdn)$/i.test(path)?path:''
  const next='file:'+current
  if(state!==next){state=next;redraw()}
}
window.addEventListener('storage',e=>{if(e.key===storageKey)redraw()})
let frame=0
new MutationObserver(records=>{
  if(frame||records.every(r=>panel.contains(r.target)||themes.contains(r.target)||r.target.closest?.('.mu-editor')))return
  frame=requestAnimationFrame(()=>{frame=0;update()})
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','title']})
update()

import './studio.mjs'

