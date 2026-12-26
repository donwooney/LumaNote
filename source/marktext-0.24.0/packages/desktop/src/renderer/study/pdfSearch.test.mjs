import test from 'node:test'
import assert from 'node:assert/strict'
import {searchText,matchOffsets} from './pdfSearch.mjs'
test('兼容汉字与全角字符',()=>assert.equal(searchText('测试分⻚ 与正⽂ Ａ'),'测试分页与正文a'))
test('跨片段定位与前置表情',()=>assert.deepEqual(matchOffsets(['😀0 ','段。测试','分⻚余'],'0 段。测试分页'),{first:0,start:2,last:2,end:2}))
test('无结果不误标',()=>assert.equal(matchOffsets(['abc'],'缺失'),null))
