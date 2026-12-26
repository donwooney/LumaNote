const clean=s=>s.replaceAll('\\','/').replace(/\.(?:md|markdown|mdown|mkd|mkdn)$/i,'').toLowerCase()
export function indexNotes(entries){
 const notes=entries.map(([path])=>({path,name:clean(path).split('/').pop(),links:[],back:[],missing:[],tags:[]}))
 const lookup=new Map()
 notes.forEach((n,i)=>{
   const p=clean(n.path).split('/')
   for(let j=0;j<p.length;j++){
     const k=p.slice(j).join('/')
     if(!lookup.has(k))lookup.set(k,[])
     lookup.get(k).push(i)
   }
 })
 for(const [i,n] of notes.entries()){
   let fence=''
   const s=entries[i][1].split(/\r?\n/).filter(line=>{
     const m=line.match(/^ {0,3}(\x60{3,}|~{3,})/)
     if(fence){if(m?.[1].startsWith(fence))fence='';return false}
     if(m){fence=m[1];return false}
     return true
   }).join('\n').replace(/(\x60+).*?\1/g,'').replace(/<!--[\s\S]*?-->/g,'')
   n.tags=[...new Set([...s.matchAll(/(?:^|[\s，,])#([\p{L}\p{N}_/-]+)/gu)].map(m=>m[1]))]
   for(const m of s.matchAll(/\[\[([^\]\n]+)\]\]/g)){
     const name=m[1].split(/[|#]/)[0].trim()
     if(!name)continue
     const key=clean(name)
     const choices=lookup.get(key)||[]
     const local=clean(n.path).split('/').slice(0,-1).join('/')+'/'+key
     const dest=choices.length===1?choices[0]:choices.find(j=>clean(notes[j].path)===local)
     if(dest==null)n.missing.push(name)
     else if(!n.links.includes(dest)){n.links.push(dest);notes[dest].back.push(i)}
   }
 }
 return notes
}
export function sections(type,titles,bodies){
 if(titles.some(t=>!t.trim()||t.includes('\n')))throw Error('请填写标题')
 return titles.map((t,i)=>'### '+(type==='折叠'?'▸ ':'▥ ')+t.trim()+'\n\n'+(bodies[i].trim()||'待补充')).join('\n\n')
}
export function table(rows,widths=[],align=[]){
 const line=r=>'| '+r.join(' | ')+' |'
 const data=rows.map(row=>line(row.map(v=>v.replaceAll('|','\\|').replace(/\r?\n/g,'<br>'))))
 data.splice(1,0,line(rows[0].map((_,i)=>(align[i]==='center'||align[i]==='left'?':':'')+'-'.repeat(Math.max(3,widths[i]||3))+(align[i]==='center'||align[i]==='right'?':':''))))
 return data.join('\n')
}
export function merge(local,remote,last){
 if(local===remote)return 'same'
 if(remote===null||remote===last)return 'push'
 if(local===last)return 'pull'
 return 'conflict'
}
export function snapshot(list,text,time=Date.now()){
 if(list[0]?.text===text)return list
 return [{text,time},...list].slice(0,20)
}
