import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const samples=JSON.parse(readFileSync('public/sampling.json'))
const now=Date.parse('2026-08-11T14:00:00Z')
const c={document:{addEventListener(){}},KD_EN:true,num:Number.isFinite,bi:(_,en)=>en,time:Date.parse,
 Date:class extends Date{static now(){return now}},val:String,units:()=>'',
 isFresh:(t,h)=>(now-Date.parse(t))<3600000*h, getLive:id=>c.SITES.find(x=>x.id===id)}
c.window=c
vm.createContext(c)
for(const name of ['catalog','sites','breaks','pins','guideData','captain','guide','brief','currents','rank']){
 vm.runInContext(readFileSync('public/'+name+'.js','utf8'),c)
}
const st={sport:'scuba',when:'2026-08-11',at:'08:00'}
const iso=hours=>new Date(now+hours*3600000).toISOString()
const pack=(id='shaws',km=10)=>{
 const a=c.ATLAS.find(x=>x.id===id)||{...c.BREAKS.find(x=>x.id===id)}
 const rows=[1,2,3,25,26,27].map(h=>({time:iso(h),isDay:1,wind:2,gust:4,wave:.5,flow:.08,height:.7,code:1,precip:0,swellPeriod:10}))
 const d={site:id,time:iso(0),alerts:[],weather:{hourly:rows},marine:{hourly:rows},tide:{hourly:rows}}
 return {d,a,km,index:c.indexPlan(d),sample:samples[id],ok:true,cache:{checked:iso(0),regions:{OC:{risk:'Low',notes:[],time:iso(0)}}}}
}
test('Only verified finfish exceptions enter the spear pool. Surf has its own 9 forecasts.',()=>{
 const origin={lat:33.5955,lon:-117.659}
 assert.equal(c.rankPool('spear',origin,50).map(x=>x.a.id).sort().join(),'crystal,salt')
 const surf=c.rankPool('surf',origin,300)
 assert.equal(surf.length,9)
 for(const {a} of surf)assert.ok(samples[a.id].buoy&&samples[a.id].tide)
 assert.ok(c.rankPool('scuba',origin,200).every(x=>x.a.scuba&&x.a.access==='shore'))
 assert.ok(c.rankPool('free',origin,200).every(x=>x.a.free&&x.a.access==='shore'))
})
test('Position, same-site observations and trip horizon change order',()=>{
 const p=pack(),q=pack('crystal',15)
 const first=st=>c.rankSort([q,p].map(x=>c.rankWindow(x,st)))[0].a.id
 assert.equal(first(st),'shaws')
 q.cache.posts=[{spot:'crystal',observed:now-3600000,visibility:10}]
 assert.equal(first(st),'crystal')
 assert.equal(first({...st,when:'2026-08-12'}),'shaws')
 for(const bad of [{hidden:true},{observed:now+5000},{spot:'salt'},{observed:now-25*3600000},{visibility:null}]){
  assert.ok(!c.rankViz([{...q.cache.posts[0],...bad}],'crystal',now))
 }
 q.cache.posts[0].visibility=1
 assert.equal(c.rankWindow(q,st).status,'wait')
})
test('Live buoy cannot clear a warning. A high buoy affects only imminent arrivals.',()=>{
 const p=pack()
 assert.equal(c.rankWindow(p,st).status,'compare')
 p.d.buoy={wave:2,time:iso(-.2)}
 assert.equal(c.rankWindow(p,st).status,'wait')
 assert.equal(c.rankWindow(p,{...st,when:'2026-08-12'}).status,'compare')
 p.d.alerts=[{event:'High surf',start:iso(1),end:iso(3)}]
 assert.equal(c.rankWindow(p,st).status,'stop')
 p.index=c.indexPlan(null)
 assert.equal(c.rankWindow(p,st).status,'stop')
 p.d.alerts=[]
 assert.equal(c.rankWindow(p,st).status,'wait')
})
test('Surface conditions have activity-specific effects and no hold can outrank a candidate',()=>{
 const p=pack('doheny'),q=pack()
 p.d.marine.hourly[1].wave=1.2
 const dive=c.rankWindow(p,st)
 assert.equal(dive.status,'stop')
 assert.equal(c.rankWindow(p,{...st,sport:'surf'}).status,'compare')
 assert.equal(c.rankSort([{...dive,score:9999},c.rankWindow(q,st)])[0].status,'compare')
 q.d.marine.hourly[0].flow=.29
 assert.equal(c.rankWindow(q,{...st,sport:'free'}).status,'wait')
})
