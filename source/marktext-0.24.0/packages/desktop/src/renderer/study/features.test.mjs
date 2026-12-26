import test from 'node:test'
import assert from 'node:assert/strict'
import {indexNotes, sections, table, merge, snapshot} from './core.mjs'
test('标签与链接跳过行内和围栏代码，同名优先同目录，歧义不乱连',()=>{
 const notes=[
 ['D:\\自控\\章节\\定义.md','#复习 #课程/自控 [[例题]] [[D:/数学/例题|另解]] ' + String.fromCharCode(96)+'#错误'+String.fromCharCode(96)+'\n~~~\n[[不存在]]\n~~~'],
 ['D:\\自控\\章节\\例题.md','[[定义#段落]]'],['D:\\数学\\例题.md',''],['D:\\其他\\页.md','[[例题]]']]
 const g=indexNotes(notes)
 assert.deepEqual(g[0].tags,['复习','课程/自控'])
 assert.deepEqual(g[0].links,[1,2])
 assert.deepEqual(g[0].back,[1])
 assert.deepEqual(g[3].missing,['例题'])
})
test('折叠节与选项卡保留正文',()=>{
 const md=sections('选项',['解法一','解法二'],['a','b'])
 assert.match(md,/### ▥ 解法一\n\na/)
 assert.match(md,/### ▥ 解法二\n\nb/)
 assert.throws(()=>sections('折叠',[''],['']))
 assert.match(table([['科目','公式'],['自控','a|b']],[1]),/a\\\|b/)
})
test('同步无自动覆盖，首次差异和双方改动报冲突',()=>{
 assert.equal(merge('a',null,null),'push')
 assert.equal(merge('a','a',null),'same')
 assert.equal(merge('a','b',null),'conflict')
 assert.equal(merge('a','b','a'),'pull')
 assert.equal(merge('c','b','a'),'conflict')
 assert.equal(merge('b','a','a'),'push')
})
test('历史去重、限制条数，保留空白版本',()=>{
 let h=snapshot([], '初稿', 0)
 h=snapshot(h,'初稿',1)
 assert.equal(h.length,1)
 for(let i=0;i<30;i++)h=snapshot(h,String(i),i+2)
 assert.equal(h.length,20)
 assert.equal(snapshot(h,'',40)[0].text,'')
})

test('表格对齐写入标准 Markdown，编号和竖线保持',async()=>{
 const {table}=await import('./core.mjs')
 const md=table([['编号','说明','数值'],['000317','A|B','3']],[],['left','center','right'])
 assert.equal(md.split('\n')[1],'| :--- | :---: | ---: |')
 assert.ok(md.includes('000317')&&md.includes('A\\|B'))
})
