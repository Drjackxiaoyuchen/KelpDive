import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const src=readFileSync(new URL('../public/import18.js',import.meta.url),'utf8')
const api=vm.runInNewContext(src+'\nkdImport18',{bi:(_,en)=>en})
const now=Date.parse('2026-02-01T00:00:00Z')
const preview=(s,utc=false,logs=[])=>api.preview(api.parse(s),utc,logs,now)
test('Subsurface XML rejects external declarations before parsing',()=>{
 for(const prefix of ['<!DOCTYPE dives>','<!ENTITY evil "bad">','<?xml-stylesheet href="x"?>']){
  assert.throws(()=>api.parse(prefix+'<dives/>'),/Subsurface/)
 }
})
test('BOM, quoted names, metric and imperial, multiline notes, PT conversion',()=>{
 const sample=preview('\ufeff'+api.example)[0].r
 assert.equal(sample.name,'Shaw’s Cove')
 assert.equal(sample.type,'水肺')
 assert.equal(sample.vis,6)
 const {r}=preview('date,time,site,depth_ft,duration_min,temp_f,visibility_ft,note\r\n2025-06-01,03:05:10,"Cove, ""North""",30,2.8,50,0,"A\nB"\r\n',true)[0]
 assert.equal(r.date,'2025-05-31')
 assert.equal(r.start,'20:05')
 assert.equal(r.name,'Cove, "North"')
 assert.equal(r.depth,9.144)
 assert.equal(r.temp,10)
 assert.equal(r.minutes,3)
 assert.equal(r.vis,0)
 assert.equal(r.note,'A\nB')
})
test('Existing KelpDive CSV is already PT and preserves journal details',()=>{
 const {r}=preview('日期 PT,入水时间 PT,潜点,类型,目的,时段,最大深度 ft,时长 min,水温 °F,能见度 ft,潜伴,观察物种,清单快照,备注\n2024-02-29,11:16,Crystal Cove,自由潜,观光,白天,10,7,59,,Jenny,Garibaldi,4/4,OK',true)[0]
 assert.equal(r.start,'11:16')
 assert.equal(r.temp,15)
 assert.equal(r.vis,null)
 assert.equal(r.buddy,'Jenny')
 assert.equal(r.checks,'4/4')
 assert.equal(r.type,'自由潜')
})
test('Invalid dates, future, DST gaps, ambiguous PT and bad units are skipped',()=>{
 const results=preview('date,time,site,depth_m\n2025-02-29,09:00,A,10\n2028-01-01,12:00,B,10\n2024-03-10,02:15,C,10\n2024-11-03,01:15,D,10\n2024-07-01,10:01,E,-1\n2024-07-02,10:01,F,10 ft\n2024-07-02,10:01,G,15')
 assert.ok(results.slice(0,6).every(x=>x.error))
 assert.equal(results[6].r.name,'G')
})
test('Duplicate minute rejected within one file and against stored entries',()=>{
 const [a,b]=preview('date,time,site\n2025-01-01,07:00:01,A\n2025-01-01,07:00:30,B')
 assert.match(b.error,/Duplicate/)
 assert.match(preview('date,time,site\n2025-01-01,07:00,C',false,[a.r])[0].error,/Duplicate/)
})
test('Reject ambiguous headers, damaged files and excessive batches',()=>{
 for(const input of ['date,time,site,depth_ft,depth_m\n2025-01-01,07:00,A,12,4','date,time,time,site\n2025-01-01,07:00,07:01,A',
   'date,time,site\n2025-01-01,07:00,"A','date,time,site\n'+'2025-01-01,07:00,A\n'.repeat(251),'bad\0data','x'.repeat(3145729)]){
  assert.throws(()=>api.parse(input))
 }
})
