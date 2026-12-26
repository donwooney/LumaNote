import {PDFDocument,PDFName,PDFHexString} from '../../../../../../../pdfdeps/node_modules/pdf-lib/es/index.js'
import {pdfRegion} from './pdfModel.mjs'
export async function annotated(original,source,marks){
 const doc=await PDFDocument.load(original,{updateMetadata:false})
 const pages=doc.getPages()
 const hex=PDFHexString.fromText
 for(const mark of marks){
  const page=pages[mark.page-1]
  const view=(await source.getPage(mark.page)).getViewport({scale:1})
  const regions=mark.boxes.map(box=>pdfRegion(box,view))
  const color=mark.color.slice(1).match(/../g).map(n=>parseInt(n,16)/255)
  const rect=regions.length?[0,1,2,3].map(i=>regions.reduce((a,r)=>i<2?Math.min(a,r.rect[i]):Math.max(a,r.rect[i]),regions[0].rect[i])):[12,12,32,32]
  const annotation=doc.context.obj({
   Type:PDFName.of('Annot'),Subtype:PDFName.of(regions.length?'Highlight':'Text'),
   Rect:rect,C:color,F:4,CA:regions.length?.55:1,
   Contents:hex(mark.note||mark.text||'批注'),T:hex('星页 LumaNote'),NM:hex(mark.id),
   ...(regions.length?{QuadPoints:regions.flatMap(r=>r.points)}:{})
  })
  page.node.addAnnot(doc.context.register(annotation))
 }
 return doc.save()
}

