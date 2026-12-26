const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http')
const fs=require('node:fs'),path=require('node:path')
const {ask,publish}=require('./service.cjs')
test('仅向本地模拟端点发送已确认的文字和图片，禁止明文外网',async()=>{
 let seen
 const server=http.createServer(async(req,res)=>{
   let data='';for await(const chunk of req)data+=chunk
   seen=JSON.parse(data)
   res.end(JSON.stringify({choices:[{message:{content:'x^2'}}]}))
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 try{
 const form={url:'http://127.0.0.1:'+server.address().port+'/v1/chat/completions',model:'demo',prompt:'测试',image:'data:image/png;base64,iVBORw0KGgo='}
 assert.equal(await ask(form),'x^2')
 assert.equal(seen.messages[0].content[1].image_url.url,form.image)
 await assert.rejects(ask({...form,url:'http://example.org'}))
 }finally{server.close()}
})
test('同步目标已改动时拒绝覆盖，路径必须在选定目录内',async()=>{
 const d=fs.mkdtempSync('模拟网盘-')
 const p=path.join(d,'自控','复习.md')
 await publish(d,'自控/复习.md','初稿',null)
 assert.equal(fs.readFileSync(p,'utf8'),'初稿')
 await publish(d,'自控/复习.md','二稿','初稿')
 await assert.rejects(publish(d,'自控/复习.md','错误','初稿'))
 assert.equal(fs.readFileSync(p,'utf8'),'二稿')
 await assert.rejects(publish(d,'../错误.md','错误',null))
})
