import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {planning} from '../public/weather4.mjs'

const source=readFileSync(new URL('../public/freshness.js',import.meta.url),'utf8')
const base=Date.parse('2026-12-31T23:00:00Z')
const minutes=n=>base-n*60000
const iso=n=>new Date(minutes(n)).toISOString()
function labels(en=true,globals={}){
 return vm.runInNewContext(source+'\nkf',{bi:(zh,english)=>en?english:zh,esc:String,Date:class extends Date{static now(){return base}},...globals})
}

test('obs, model and bulletin timestamps use different clocks, independent of request or target time',()=>{
 const k=labels()
 const d={time:iso(0),weather:{current:{time:iso(2)}},fetched:{weather:iso(19)},buoy:{wave:0,time:iso(91)}}
 assert.match(k.stat(d,'wind',0),/Forecast · GFS.*fetched 19m ago/)
 assert.match(k.stat(d,'wave',0),/data-state="old".*Observed · NDBC.*observed 91m ago/)
 assert.match(k.nws({time:iso(180)}),/NWS.*issued 3h ago/)
 assert.match(k.flow({kind:'model',fetchedAt:minutes(6)},{time:iso(200)}),/Forecast · SMOC.*fetched 6m ago/)
 assert.match(k.flow({kind:'observation',fetchedAt:base},{time:iso(104)}),/Observed · NOAA HF.*observed 104m ago/)
 assert.match(labels(false).report({guest:true,observed:minutes(7),created:base}),/实报 · 游客.*7 分钟前观察/)
})

test('unknown or invalid dates never imply fresh data, visibility uses oldest input',()=>{
 const k=labels()
 for(const t of [null,undefined,'',iso(-15),'2026-12-31','invalid']){
  assert.match(k.forecast({tide:{},time:iso(0),fetched:{tide:t}},'tide'),/Time unknown/)
 }
 assert.equal(k.stat({buoy:{time:iso(1)}},'wave',null),'')
 const f={model:{fetchedAt:minutes(22)},fetched:{marine:iso(14),weather:iso(8)},ms:minutes(-180)}
 assert.match(k.visibility(f),/KelpDive.*fetched 22m ago/)
 delete f.fetched.weather
 assert.match(k.visibility(f),/Time unknown/)
})

test('relative clock changes text and state in place, skipping hidden tabs',()=>{
 const el={textContent:'',parentNode:{dataset:{}},dataset:{at:String(minutes(60)),verb:'obs',limit:'60'}}
 let tick,wake
 const document={hidden:true,querySelectorAll:()=>[el],addEventListener:(_,fn)=>{wake=fn}}
 labels(true,{document,setInterval:(fn,n)=>{tick=fn;assert.equal(n,30000)}})
 tick()
 assert.equal(el.textContent,'')
 document.hidden=false
 wake()
 assert.equal(el.textContent,'observed 60m ago')
 assert.equal(el.parentNode.dataset.state,'old')
})

test('cache hits and partial retries retain the original per-source receipt time',async t=>{
 let now=base
 t.mock.method(Date,'now',()=>now)
 const f=t.mock.method(globalThis,'fetch',async()=>Response.json({features:[]}))
 const site={id:'example',lat:33.5,lon:-117.8}
 const prior={weather:{},marine:{},fetched:{weather:iso(12),marine:iso(7)}}
 const first=await planning(site,prior)
 now+=120000
 const second=await planning(site,prior)
 assert.equal(f.mock.callCount(),1)
 assert.notEqual(second.time,first.time)
 assert.deepEqual(second.fetched,{...prior.fetched,alerts:'2026-12-31T23:00:00Z'})
 now+=61000
 const third=await planning(site,prior)
 assert.equal(f.mock.callCount(),2)
 assert.notEqual(third.fetched.alerts,first.fetched.alerts)
})
