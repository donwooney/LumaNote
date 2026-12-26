const key = path => path.replaceAll('\\','/').toLowerCase()
export class Shelf {
  constructor(raw) {
    this.paths = []
    if (raw) {
      const values = JSON.parse(raw)
      if (!Array.isArray(values)) throw Error('收藏数据格式无效')
      this.paths = values.filter(p=>typeof p==='string' && /\.(md|mdown|markdown|mkd|mkdn)$/i.test(p))
    }
  }
  has(path) { return this.paths.some(p=>key(path)===key(p)) }
  toggle(path) {
    if (this.has(path)) this.paths=this.paths.filter(p=>key(p)!==key(path))
    else this.paths.unshift(path)
  }
  filter(query) {
    const words=key(query.trim()).split(/\s+/)
    return this.paths.filter(p=>words.every(w=>key(p).includes(w)))
  }
  caption(path) {
    const parts=path.split(/[\\/]/)
    for(let n=2;n<parts.length;n++) {
      const suffix=key(parts.slice(-n).join('/'))
      if(!this.paths.some(p=>p!==path && key(p).endsWith('/'+suffix))) return parts.slice(-n,-1).join(' / ')
    }
    return parts.slice(0,-1).join(' / ')
  }
  serialize() { return JSON.stringify(this.paths) }
}
