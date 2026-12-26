// Keep offsets in UTF-16 units, including characters expanded by normalization.
export const searchText=text=>text.normalize('NFKC').replaceAll('⻚','页').toLowerCase().replace(/\s+/gu,'')
export function matchOffsets(parts,phrase){
 const query=searchText(phrase)
 if(!query)return null
 let text=''
 const positions=[]
 for(const [index,part] of parts.entries()){
  let offset=0
  for(const char of part){
   const value=searchText(char)
   for(let i=0;i<value.length;i++)positions.push({index,start:offset,end:offset+char.length})
   text+=value
   offset+=char.length
  }
 }
 const at=text.indexOf(query)
 if(at<0)return null
 const a=positions[at],b=positions[at+query.length-1]
 return {first:a.index,start:a.start,last:b.index,end:b.end}
}
