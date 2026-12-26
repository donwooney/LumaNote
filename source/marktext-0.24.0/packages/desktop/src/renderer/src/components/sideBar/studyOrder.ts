import { ref } from 'vue'

const key = 'study.order.21'
const prefs = ref<{pins:string[], groups:Record<string,string[]>}>(JSON.parse(localStorage.getItem(key) || '{"pins":[],"groups":{}}'))
window.addEventListener('study-refresh-order',()=>{
  prefs.value = JSON.parse(localStorage.getItem(key) || '{"pins":[],"groups":{}}')
})
const save = () => localStorage.setItem(key, JSON.stringify(prefs.value))
export const pinned = (path:string) => prefs.value.pins.includes(path)
export function pin(path:string) {
  if (pinned(path)) prefs.value.pins = prefs.value.pins.filter(x => x !== path)
  else prefs.value.pins.push(path)
  save()
}
const parent = (path:string) => path.replace(/[^/\\]+$/, '')
export function ordered<T extends {pathname:string}>(rows:T[]) {
  if (!rows?.length) return rows
  const sequence = prefs.value.groups[parent(rows[0].pathname)] || []
  const rank = new Map(sequence.map((path,i) => [path,i]))
  return [...rows].sort((a,b) => Number(pinned(b.pathname))-Number(pinned(a.pathname)) ||
    (rank.get(a.pathname) ?? Infinity)-(rank.get(b.pathname) ?? Infinity))
}
export function reorder(event:PointerEvent) {
  if(event.button !== 0) return
  const handle = event.currentTarget as HTMLElement
  const source = handle.closest<HTMLElement>('.side-bar-file,.folder-name')!
  const folder = source.matches('.folder-name')
  const parentRow = folder ? source.parentElement!.parentElement! : source.parentElement!
  const rows = [...parentRow.querySelectorAll<HTMLElement>(folder ? ':scope > .side-bar-folder > .folder-name' : ':scope > .side-bar-file')]
    .filter(row => pinned(row.dataset.treePath!) === pinned(source.dataset.treePath!))
  let target:HTMLElement|undefined
  handle.setPointerCapture(event.pointerId)
  handle.onpointermove = e => {
    target?.classList.remove('order-target')
    target = rows.find(row => {const r=row.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom})
    target?.classList.add('order-target')
  }
  handle.onlostpointercapture = () => {
    target?.classList.remove('order-target')
    handle.onpointermove = null
    handle.onpointerup = null
  }
  handle.onpointerup = () => {
    if (!target || target === source) return
    const to = rows.indexOf(target)
    rows.splice(rows.indexOf(source),1)
    rows.splice(to,0,source)
    const paths = rows.map(r=>r.dataset.treePath!)
    const group = parent(paths[0])
    prefs.value.groups[group] = paths.concat((prefs.value.groups[group]||[]).filter(p=>!paths.includes(p)))
    save()
  }
}
