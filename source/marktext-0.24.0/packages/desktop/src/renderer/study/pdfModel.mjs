export const palette=['#f5c542','#63cd94','#63a9ff','#fa8b9f']
export function clamp(n,min,max){return Math.min(max,Math.max(min,n))}
export function normalized(r,b){
 const x=clamp((r.left-b.left)/b.width,0,1),y=clamp((r.top-b.top)/b.height,0,1)
 return [x,y,clamp((r.right-b.left)/b.width,x,1)-x,clamp((r.bottom-b.top)/b.height,y,1)-y]
}
export function citation(name,id,page){
 return '['+name.replace(/[\[\]\\\r\n]/g,' ')+' · 第 '+page+' 页](#study-pdf-'+id+'-'+page+')'
}
export function quote(item,name,id){
 const out=[item.text,item.note].filter(Boolean).join('\n\n').replace(/([\\*_<>[\]\x60$])/g,'\\$1')
 return (out?out.split('\n').map(line=>'> '+line).join('\n')+'\n>\n':'')+'> '+citation(name,id,item.page)
}
export function pdfRegion([x,y,w,h],view){
 const pts=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([u,v])=>view.convertToPdfPoint(u*view.width,v*view.height))
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 return {rect:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],points:pts.flat()}
}

