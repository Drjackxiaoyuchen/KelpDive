import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const samples=JSON.parse(readFileSync('public/sampling.json'))
const now=Date.parse('2026-08-11T14:00:00Z')
const c={get:()=>({}),document:{addEventListener(){}},KD_EN:true,num:Number.isFinite,bi:(_,en)=>en,time:Date.parse,
 Date:class extends Date{static now(){return now}},val:String,units:()=>'',
 isFresh:(t,h)=>(now-Date.parse(t))<3600000*h, getLive:id=>c.SITES.find(x=>x.id===id)}
c.window=c
vm.createContext(c)
for(const name of ['catalog','sites','breaks','pins','guideData','captain','guide','brief','currents','clarity','coves','coastLens','rank']){
 vm.runInContext(readFileSync('public/'+name+'.js','utf8'),c)
}
const st={sport:'scuba',when:'2026-08-11',at:'08:00'}
const iso=hours=>new Date(now+hours*3600000).toISOString()
const pack=(id='shaws',km=10)=>{
 const a=c.ATLAS.find(x=>x.id===id)||{...c.BREAKS.find(x=>x.id===id)}
 const rows=[1,2,3,25,26,27].map(h=>({time:iso(h),isDay:1,wind:2,gust:4,wave:.5,flow:.08,height:.7,code:1,precip:0,swellPeriod:10}))
 const d={site:id,time:iso(0),alerts:[],weather:{hourly:rows},marine:{hourly:rows},tide:{hourly:rows}}
 return {d,a,km,index:c.indexPlan(d),sample:samples[id],ok:true,cache:{water:{ok:true,checkedAt:iso(0),spots:{[id]:{status:'clear',match:'exact'}}},checked:iso(0),regions:{OC:{risk:'Low',notes:[],time:iso(0)}}}}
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

function opticsPack(id='shaws'){
 const p=pack(id);
 const rows=Array.from({length:27},(_,i)=>({time:iso(i-23),isDay:1,wind:2,gust:4,wave:.4,flow:.08,height:.7,code:1,precip:0,swellPeriod:10}))
 p.d.weather.hourly=p.d.marine.hourly=p.d.tide.hourly=rows
 p.index=c.indexPlan(p.d)
 p.optics={sat:{day:'2026-08-10',km:4,value:18},kd:{day:'2026-08-11',km:25,value:.062}}
 return p
}
test('Optical forecast needs matching dates, an actual site, bounded proxies and complete local sea and rain data',()=>{
 const p=opticsPack()
 const get=()=>c.rankWindow(p,st).forecast
 assert.equal(get().grade,2)
 p.optics.kd.day='2026-08-12'
 assert.equal(get().model,null)
 p.optics.sat.km=10
 assert.equal(get(),null)
 p.optics.kd.day='2026-08-11'
 assert.equal(get().limited,true)
 p.d.marine.hourly[24].wave=null
 assert.equal(get(),null)
 p.d.marine.hourly[24].wave=.3
 p.d.weather.hourly[7].precip=null
 assert.equal(get(),null)
 p.d.weather.hourly[7].precip=0
 p.sample={kind:'area'}
 assert.equal(get(),null)
})
test('Visibility ranks all diving modes but cannot offset a warning, low report, or influence surfing',()=>{
 const p=opticsPack(),q=opticsPack('crystal')
 q.optics.sat.value=5
 q.optics.kd.value=.16
 for(const sport of ['spear','scuba','free']){
  const pref={...st,sport}
  assert.ok(c.rankWindow(p,pref).score>c.rankWindow(q,pref).score)
  assert.equal(c.rankWindow(q,pref).status,'wait')
 }
 assert.equal(c.rankWindow(p,{...st,sport:'surf'}).score,c.rankWindow(q,{...st,sport:'surf'}).score)
 p.cache.posts=[{observed:now,spot:'shaws',visibility:0}]
 const x=c.rankWindow(p,st)
 assert.equal(x.status,'wait')
 assert.match(c.visMatch(x.forecast,x.viz,x.arrival),/murkier/)
 assert.equal(c.visMatch(x.forecast,x.viz,x.arrival+3600000),'')
 p.d.alerts=[{event:'High surf',start:iso(1),end:iso(2)}]
 assert.equal(c.rankWindow(p,st).status,'stop')
})
test('No estimate from weather alone. Rain and swell lower an optical outlook independently of reports',()=>{
 const p=opticsPack(),a=c.rankWindow(p,st)
 p.d.weather.hourly[14].precip=15
 p.d.marine.hourly[21].wave=2
 const b=c.rankWindow(p,st)
 assert.ok(b.forecast.score<a.forecast.score)
 p.optics=null
 assert.equal(c.rankWindow(p,st).forecast,null)
})
test('guest visibility is display-only and does not displace member observations in ranking',()=>{
 const guest={spot:'shaws',visibility:12,observed:now,guest:1}
 const member={spot:'shaws',visibility:2,observed:now-5000}
 assert.equal(c.rankViz([guest,member],'shaws',now),member)
 assert.equal(c.rankViz([guest,member],'shaws',now,true),guest)
 assert.equal(c.rankViz([{...guest,hidden:2}],'shaws',now,true),undefined)
 assert.equal(c.rankViz([guest],'shaws',now),undefined)
})

test('County closures override favorable sea conditions and nearby notices never close another beach',()=>{
 const p=pack('divers'),water=p.cache.water
 const advice=()=>c.rankWindow(p,st)
 water.spots.divers.status='closure'
 assert.equal(advice().status,'stop')
 assert.equal(c.evaluateWindow({...p,settings:{period:'白天'}},st.when,st.at).status,'stop')
 water.spots.divers.match='nearby'
 assert.equal(advice().status,'wait')
 assert.match(advice().reasons[0],/Nearby/)
 water.spots.divers.match='exact'
 for(const status of ['rain','warning','advisory','uncertain','unknown']){
  water.spots.divers.status=status
  assert.equal(advice().status,'wait')
 }
 water.spots.divers.status='clear'
 assert.equal(advice().status,'compare')
 water.checkedAt=iso(-1)
 assert.equal(advice().status,'wait')
 delete p.cache.water
 assert.equal(advice().status,'wait')
 const outside=pack('redondo')
 delete outside.cache.water
 outside.cache.regions.LA=outside.cache.regions.OC
 assert.equal(c.rankWindow(outside,st).status,'compare')
})
test('Only aligned and recent paired heights trigger wave disagreement review',()=>{
 const p=pack(),obs={time:iso(2),a:.8,b:1.1}
 p.d.compare={hourly:[obs],fetchedAt:iso(0)}
 const advice=()=>c.rankWindow(p,st)
 assert.equal(advice().status,'wait')
 assert.match(advice().reasons[0],/straddle/)
 obs.a=.2;obs.b=.7
 assert.equal(advice().status,'wait')
 obs.time=iso(4)
 assert.equal(advice().status,'compare')
 obs.time=iso(1)
 p.d.compare.fetchedAt=iso(-2)
 assert.equal(advice().status,'compare')
 p.d.compare.fetchedAt=iso(0)
 p.d.alerts=[{event:'Storm',start:iso(1),end:iso(3)}]
 assert.equal(advice().status,'stop')
})
test('Agreement on high waves still prompts review when the primary forecast is low',()=>{
 const p=pack('divers')
 p.d.compare={fetchedAt:iso(0),hourly:[1,2,3].map(h=>({time:iso(h),a:1.8,b:1.9}))}
 const advice=c.rankWindow(p,st)
 assert.equal(advice.status,'wait')
 assert.match(advice.reasons[0],/Both wave forecasts/)
})
test('Profile can restrict a shortlist but never override closures and other holds',()=>{
 const a=pack(),b=pack('woods'),r=pack('salt')
 const prev=c.get
 try{
  c.get=()=>({skill:'limited'})
  assert.equal(c.rankWindow(a,st).status,'compare')
  assert.equal(c.rankWindow(b,st).status,'wait')
  c.get=()=>({avoid:true})
  assert.equal(c.rankWindow(a,st).status,'wait')
  assert.equal(c.rankWindow(r,st).status,'compare')
  a.cache.water.spots.shaws.status='closure'
  assert.equal(c.rankWindow(a,st).status,'stop')
 } finally {c.get=prev}
})
