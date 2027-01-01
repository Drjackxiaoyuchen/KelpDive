import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const hour=3600000
const at=h=>new Date(Date.UTC(2027,0,1,18)+h*hour).toISOString()
const now=Date.parse(at(.5)),point={lat:33.5462,lon:-117.7984}
function plan(){
 const hours=Array.from({length:65},(_,i)=>i-24)
 return {site:'shaws',time:at(.45),fetched:{weather:at(.46),marine:at(.48)},
  weather:{hourly:hours.map(h=>({time:at(h),wind:2,precip:h===24?8:0}))},
  marine:{hourly:hours.map(h=>({time:at(h),wave:h===8?1.1:h===17?1.8:.4,sst:18}))}}
}
async function setup(t,change=()=>{}){
 const requests=[]
 t.mock.method(Date,'now',()=>now)
 t.mock.method(globalThis,'fetch',async url=>{
  requests.push(url)
  const u=new URL(url),layer=u.searchParams.get('layer')
  const type=url.includes('BGC_001_028')?'kd':'ZSD'
  if(!layer){
   const end=type==='kd'?'2027-01-10':'2026-12-30'
   return new Response('<Layer><ows:Identifier>x/'+type+'</ows:Identifier><ows:Identifier>time</ows:Identifier><Value>2026-01-01T00:00:00Z/'+end+'T00:00:00Z/P1D</Value></Layer>')
  }
  const v={datasetId:layer.slice(0,-(type.length+1)),variableId:type,...(type==='kd'?
   {units:'m-1',lat:33.5,lon:-118,value:.06}:{units:'m',lat:33.5625,lon:-117.8125,value:19})}
  change(v)
  return Response.json({features:[{properties:v}]})
 })
 const {forecastRows}=await import('../marine/optics.mjs?case='+encodeURIComponent(t.name))
 return {forecastRows,requests}
}
test('OC archive matches actual browser grades and scores over three UTC days with satellite expiry',async t=>{
 const {forecastRows,requests}=await setup(t)
 const p=plan()
 const rows=await forecastRows('shaws',p,now)
 assert.equal(rows.length,36)
 assert.deepEqual(rows.map(r=>r.target),Array.from({length:36},(_,i)=>Date.parse(at(i+1))))
 assert.deepEqual(new Set(rows.map(r=>r.grade)),new Set([0,1,2]))
 assert.equal(rows[0].limited,false)
 assert.equal(rows.at(-1).limited,true)
 assert.equal(requests.length,6)
 assert.deepEqual(await forecastRows('shaws',p,now),rows)
 assert.equal(requests.length,6)
 const urls=new Set(requests)
 const c={num:Number.isFinite,isFresh:()=>true,Date,setTimeout,clearTimeout,AbortSignal,fetch}
 vm.createContext(c)
 const js=file=>fs.readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
 vm.runInContext(js('currents.js').split('\n').find(line=>line.startsWith('const kmBetween'))+'\n'+js('clarity.js').split('function visBlend')[0],c)
 const pack={sample:{kind:'site'},d:p,index:{byUTC:new Map(p.marine.hourly.map((marine,i)=>[Date.parse(marine.time),{marine,weather:p.weather.hourly[i]}]))}}
 for(const row of rows){
  pack.optics=await c.visOptics(point,row.target)
  const f=c.visForecast(pack,{ms:row.target})
  for(const key of ['grade','score','limited'])assert.equal(row[key],f[key])
  assert.equal(row.inputs.waveMax,f.wave)
  assert.equal(row.inputs.rain,f.rain)
  assert.equal(row.inputs.kd.day,f.model.day)
  assert.equal(row.inputs.sat?.day,f.local?.day)
 }
 assert.deepEqual(new Set(requests.slice(6)),urls)
})
test('stale sources, missing history, duplicates, area-only samples and mismatched sites do not archive',async t=>{
 const {forecastRows,requests}=await setup(t)
 const bad=plan()
 bad.fetched.marine=at(0)
 assert.deepEqual(await forecastRows('shaws',bad),[])
 const duplicate=plan()
 duplicate.weather.hourly.push(duplicate.weather.hourly[0])
 assert.deepEqual(await forecastRows('shaws',duplicate),[])
 const missing=plan()
 missing.weather.hourly.forEach(h=>h.precip=null)
 assert.deepEqual(await forecastRows('shaws',missing),[])
 assert.deepEqual(await forecastRows('divers',plan()),[])
 assert.deepEqual(await forecastRows('catalog-104',{...plan(),site:'catalog-104'}),[])
 assert.equal(requests.length,0)
})
test('wrong units and incorrect cell never produce forecasts from waves alone',async t=>{
 const {forecastRows,requests}=await setup(t,v=>{if(v.variableId==='kd')v.units='m';else v.lon=0})
 assert.deepEqual(await forecastRows('shaws',plan()),[])
 assert.ok(requests.length>2&&requests.length<=14)
})
