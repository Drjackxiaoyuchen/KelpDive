import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const context={window:{EN_TEXT:{}},document:{addEventListener(){}}}
for(const path of ['lafish4.js','fish.js','en-fish.js'])
 vm.runInNewContext(readFileSync('public/'+path,'utf8'),context)
const win=context.window
for(const en of [false,true])test('2027 measurements and OC boundary exceptions '+(en?'EN':'ZH'),()=>{
 win.KD_EN=en
 const html=win.laFishHTML()
 for(const term of ['Laguna-Beach','Crystal-Cove','Dana-Point'])assert.ok(html.includes('MPAs/'+term))
 for(const page of [1,81,83])assert.ok(html.includes('DocumentID=247915&amp;inline=#page='+page+'"'))
 assert.ok(html.includes('Regulations/Inseason'))
 for(const term of en?['Effective Jan 1, 2027','total length only','No recreational take','tidepools','fork length']:['2027 年 1 月 1 日起','取消从背鳍起量','禁止休闲采捕','禁止从潮池','叉长'])assert.ok(html.includes(term),term)
 assert.doesNotMatch(html,/2026 season and limits|2026 开放季与限额|For 2027 check the new rules|2027 年请先查新版/)
})

test('Species sources match the approved text and the current lobster season',()=>{
 for(const fish of win.FISH){
  for(const key of ['source','rule','season','method'])assert.ok(win.EN_TEXT[fish[key]],fish[key])
  if(['calico','whiteseabass'].includes(fish.id)){
   assert.ok(fish.url.endsWith('DocumentID=247915&inline=#page='+(fish.id==='calico'?81:83)))
   assert.match(win.EN_TEXT[fish.method],/total length only/)
  }
 }
 const lobster=win.FISH.find(f=>f.id==='lobster')
 assert.match(win.EN_TEXT[lobster.season],/March 17, 2027.*April 30, 2027/)
})
