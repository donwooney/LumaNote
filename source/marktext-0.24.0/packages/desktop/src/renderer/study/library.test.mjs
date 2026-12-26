import test from 'node:test'
import assert from 'node:assert/strict'
import { Shelf } from './shelf.mjs'
test('同名中文笔记分别收藏，重开后可独立取消',()=>{
 const a='D:/学习/自控/复习.md', b='D:/学习/数学/复习.md'
 const s=new Shelf()
 s.toggle(a);s.toggle(b)
 const copy=new Shelf(s.serialize())
 assert.deepEqual(copy.paths,[b,a])
 copy.toggle('d:\\学习\\自控\\复习.MD')
 assert.deepEqual(copy.paths,[b])
})
test('整条路径区分不同笔记库中的同名文件，支持多词筛选',()=>{
 const s=new Shelf()
 s.toggle('D:/考研/章节/复习.md')
 s.toggle('D:/大学/章节/复习.md')
 assert.deepEqual(s.filter('复习 考研'),['D:/考研/章节/复习.md'])
 assert.equal(s.caption(s.paths[0]),'大学 / 章节')
})
