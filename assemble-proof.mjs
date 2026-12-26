// Reuse the verified Electron 45 Windows runtime with its native dependency tree.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {extractFile} from '@electron/asar'
const original='../original.asar',out='source/marktext-0.24.0/packages/desktop/out'
const base=fs.readFileSync(original)
const header=JSON.parse(base.toString('utf8',16,16+base.readUInt32LE(12)))
const payload=base.subarray(8+base.readUInt32LE(4))
const pieces=[]
let total=0
function preserve(tree){
 for(const f of Object.values(tree.files)){
  if(f.files)preserve(f)
  else if(f.offset!=null&&!f.unpacked){
    const start=Number(f.offset)
    pieces.push(payload.subarray(start,start+f.size))
    f.offset=String(total);total+=f.size
  }
 }
}
delete header.files.out
delete header.files['package.json']
preserve(header)
function put(name,b){
 const parts=name.split('/')
 const file=parts.pop()
 const folder=parts.reduce((d,p)=>(d[p]??={files:{}}).files,header.files)
 const sha=x=>createHash('sha256').update(x).digest('hex')
 const blocks=[]
 for(let i=0;i<b.length;i+=4194304)blocks.push(sha(b.subarray(i,i+4194304)))
 folder[file]={size:b.length,offset:String(total),integrity:{algorithm:'SHA256',hash:sha(b),blockSize:4194304,blocks}}
 pieces.push(b);total+=b.length
}
for(const file of fs.readdirSync(out,{recursive:true})){
 const p=path.join(out,file)
 if(fs.statSync(p).isFile())put('out/'+file.replaceAll('\\','/'),file.replaceAll('\\','/')==='main/index.js'?Buffer.concat([Buffer.from(`require('electron').app.on('web-contents-created',(e,w)=>{const print=w.printToPDF.bind(w);w.printToPDF=async o=>{const x=await print(o);require('fs').writeFileSync(process.env.TEST_PDF+'.raw',x);return x}});require('electron').dialog.showSaveDialog=async(win,options)=>({canceled:false,filePath:options.title==='另存快照'?process.env.TEST_COPY:process.env.TEST_PDF});\n`),fs.readFileSync(p)]):fs.readFileSync(p))
}
for(const dir of ['cmaps','standard_fonts']){
 const base='pdfdeps/node_modules/pdfjs-dist/'+dir
 for(const f of fs.readdirSync(base))put('out/renderer/pdf-assets/'+dir+'/'+f,fs.readFileSync(base+'/'+f))
}
for(const name of ['pdfjs-dist/LICENSE','pdf-lib/LICENSE.md','@pdf-lib/standard-fonts/LICENSE.md','@pdf-lib/upng/LICENSE','pako/LICENSE','tslib/LICENSE.txt']){
 const file='pdfdeps/node_modules/'+name
 if(fs.existsSync(file))put('out/renderer/pdf-assets/'+name,fs.readFileSync(file))
}
for(const name of ['zh-CN.json','zh-CN.min.json','en.json','en.min.json']){
 const src=path.join(out,'../static/locales',name)
 if(fs.existsSync(src))put('static/locales/'+name,fs.readFileSync(src))
}
const pkg=JSON.parse(extractFile(original,'package.json'))
Object.assign(pkg,{name:'marktext-study-2',productName:'星页 LumaNote',version:'2.6.0',description:'星页 LumaNote 2.6.0'})
put('package.json',Buffer.from(JSON.stringify(pkg,null,2)))
assert(fs.existsSync(out+'/main/index.js')&&fs.existsSync(out+'/renderer/index.html'))
const json=Buffer.from(JSON.stringify(header)),n=Math.ceil(json.length/4)*4+16
const h=Buffer.alloc(n)
;[4,n-8,n-12,json.length].forEach((v,i)=>h.writeUInt32LE(v,i*4))
json.copy(h,16)
const dest='export-runtime/resources/app.asar'
fs.writeFileSync(dest,Buffer.concat([h,...pieces]))
assert.equal(JSON.parse(extractFile(dest,'package.json')).version,'2.6.0')
console.log('Study',pkg.version,total)









