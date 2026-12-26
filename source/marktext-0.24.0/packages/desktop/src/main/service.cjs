const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto')
async function ask({url,model,prompt,key='',image}){
 const endpoint=new URL(url)
 if(endpoint.username||endpoint.password||!(endpoint.protocol==='https:'||
   (endpoint.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname))))
   throw Error('只支持 HTTPS 或本机服务')
 if(!model?.trim()||!prompt?.trim()||prompt.length>60000)throw Error('请填写模型和不超过 6 万字的提示')
 if(image&&(!/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(image)||image.length>8000000))throw Error('请使用小于 5 MB 的 PNG、JPEG 或 WebP 图片')
 const content=image?[{type:'text',text:prompt},{type:'image_url',image_url:{url:image}}]:prompt
 const r=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
 headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
 body:JSON.stringify({model,messages:[{role:'user',content}],stream:false})})
 if(!r.ok)throw Error('服务返回 '+r.status+'，请检查地址、模型和密钥')
 const answer=(await r.json())?.choices?.[0]?.message?.content
 if(typeof answer!=='string'||!answer.trim())throw Error('未收到有效结果')
 return answer
}
async function publish(dir,relative,text,expected){
 if(!dir||!relative||relative.split(/[\\/]/).some(s=>!s||s==='.'||s==='..'||s.includes(':'))||!/\.(md|markdown|mdown|mkd|mkdn)$/i.test(relative))throw Error('无效的同步路径')
 const base=await fs.realpath(dir)
 const target=path.join(base,relative)
 let parent=base
 for(const name of relative.split(/[\\/]/).slice(0,-1)){
   parent=path.join(parent,name)
   try{await fs.mkdir(parent)}catch(e){if(e.code!=='EEXIST')throw e}
   if((await fs.lstat(parent)).isSymbolicLink())throw Error('同步目录包含符号链接')
 }
 if(expected===null){await fs.writeFile(target,text,{flag:'wx'});return}
 const tmp=target+'.'+crypto.randomUUID()+'.tmp'
 await fs.writeFile(tmp,text,{flag:'wx'})
 try{
   if(!(await fs.lstat(target)).isFile()||await fs.readFile(target,'utf8')!==expected)throw Error('同步文件有变化，请重新比较')
   await fs.rename(tmp,target)
 }finally{await fs.unlink(tmp).catch(()=>{})}
}
function register(electron){
 const {ipcMain,BrowserWindow,dialog}=electron
 const allowed=new Map()
 ipcMain.handle('study:run',async(e,op,data)=>{
   const win=BrowserWindow.fromWebContents(e.sender)
   if(!win||e.senderFrame!==e.sender.mainFrame||!e.senderFrame.url.startsWith('file:'))throw Error('请从本地编辑器操作')
   if(op==='snapshot-copy'){
     if(typeof data!=='string')throw Error('无效的快照')
     const result=await dialog.showSaveDialog(win,{title:'另存快照',defaultPath:'找回的笔记.md',filters:[{name:'Markdown',extensions:['md']}]})
     if(result.canceled||!result.filePath)return null
     if(!/\.md$/i.test(result.filePath))throw Error('请使用 .md 文件名')
     try{await fs.writeFile(result.filePath,data,{flag:'wx'})}
     catch(error){if(error.code==='EEXIST')throw Error('请使用新文件名，已有文件不会被覆盖');throw error}
     return result.filePath
   }
   if(op==='pdf-copy'){
     const {bytes,name}=data
     if(!(bytes instanceof Uint8Array)||Buffer.from(bytes.subarray(0,5)).toString()!=='%PDF-')throw Error('无效的 PDF 副本')
     const result=await dialog.showSaveDialog(win,{
       title:'另存批注 PDF',defaultPath:path.basename(name,'.pdf')+'-批注.pdf',
       filters:[{name:'PDF',extensions:['pdf']}]
     })
     if(result.canceled||!result.filePath)return null
     if(!/\.pdf$/i.test(result.filePath))throw Error('请选择 PDF 文件名')
     try{await fs.writeFile(result.filePath,bytes,{flag:'wx'})}
     catch(err){if(err.code==='EEXIST')throw Error('为保护原件，请换一个未使用的文件名');throw err}
     return result.filePath
   }
   if(op==='ask')return ask(data)
   if(op==='choose'){
     const r=await dialog.showOpenDialog(win,{title:'选择已由网盘同步的文件夹',properties:['openDirectory','createDirectory']})
     if(r.canceled)return null
     allowed.set(e.sender.id,r.filePaths[0])
     return r.filePaths[0]
   }
   if(op==='publish'&&allowed.get(e.sender.id)===data.dir)return publish(data.dir,data.relative,data.text,data.expected)
   throw Error('请先选择同步目录')
 })
}
module.exports={ask,publish,register}

function firstLaunch(options,dir) {
 const fs=require('node:fs'), path=require('node:path')
 if(options._.some(value=>!value.startsWith('--')) || fs.existsSync(path.join(dir,'state','application-state.json')))return
 try{
   const prefs=JSON.parse(fs.readFileSync(path.join(dir,'preferences.json'),'utf8'))
   const root=prefs.defaultDirectoryToOpen
   if(root && path.isAbsolute(root) && fs.statSync(root).isDirectory())options._.push(root)
 }catch{ /* A missing library leaves the normal empty workspace available. */ }
}

module.exports.firstLaunch=firstLaunch
