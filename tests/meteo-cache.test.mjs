import test from 'node:test'
import assert from 'node:assert/strict'
import {directModel} from '../public/ocean-grid.mjs'

const shaws={id:'shaws',kind:'site',lat:33.5462,lon:-117.7984}
const prior={weather:{},alerts:[],marine:{}}
const start=Date.parse('2027-01-01T00:30:00Z')
function browser(t){
 let now=start
 t.mock.method(Date,'now',()=>now)
 globalThis.document={}
 globalThis.localStorage={
  getItem(k){return this[k]??null},
  setItem(k,v){this[k]=v},
  removeItem(k){delete this[k]}
 }
 t.after(()=>{delete globalThis.document;delete globalThis.localStorage})
 return ms=>{now+=ms}
}
function waves(b=.8){
 return Response.json({latitude:33.5,longitude:-117.8,utc_offset_seconds:0,
  hourly_units:{time:'iso8601',wave_height_ecmwf_wam:'m',wave_height_ncep_gfswave016:'m'},
  hourly:{time:['2027-01-01T01:00'],wave_height_ecmwf_wam:[.7],wave_height_ncep_gfswave016:[b]}})
}

test('shared forecast requests retain their original timestamp across page loads and expire',async t=>{
 const tick=browser(t)
 const fetch=t.mock.method(globalThis,'fetch',async()=>waves())
 const {planning}=await import('../public/weather4.mjs?page=1')
 const [first,again]=await Promise.all([planning(shaws,prior),planning(shaws,prior)])
 assert.equal(fetch.mock.callCount(),1)
 assert.equal(first.compare.fetchedAt,'2027-01-01T00:30:00Z')
 assert.deepEqual(first.compare,again.compare)
 tick(600000)
 const reload=await import('../public/weather4.mjs?page=2')
 assert.deepEqual((await reload.planning(shaws,prior)).compare,first.compare)
 assert.equal(fetch.mock.callCount(),1)
 tick(300000)
 assert.equal((await reload.planning(shaws,prior)).compare.fetchedAt,'2027-01-01T00:45:00Z')
 assert.equal(fetch.mock.callCount(),2)
})

test('an empty or corrupted paired forecast does not mask a later valid response',async t=>{
 browser(t)
 const page=await import('../public/weather4.mjs?page=3')
 let good=false
 const fetch=t.mock.method(globalThis,'fetch',async()=>waves(good ? .8 : null))
 assert.equal((await page.planning(shaws,prior)).compare,null)
 good=true
 assert.equal((await page.planning(shaws,prior)).compare.hourly[0].b,.8)
 assert.equal(fetch.mock.callCount(),2)
 for(const k of Object.keys(localStorage))if(typeof localStorage[k]==='string')localStorage[k]=JSON.stringify({at:start,raw:{}})
 const reload=await import('../public/weather4.mjs?page=4')
 assert.equal((await reload.planning(shaws,prior)).compare.hourly[0].b,.8)
 assert.equal(fetch.mock.callCount(),3)
})

function currentCell(url){
 const q=new URL(url).searchParams
 const ys=q.get('latitude').split(',').map(Number)
 const xs=q.get('longitude').split(',').map(Number)
 return Response.json(ys.map((latitude,i)=>({latitude,longitude:xs[i],utc_offset_seconds:0,
  hourly_units:{time:'unixtime',ocean_current_velocity:'m/s',ocean_current_direction:'°'},
  hourly:{time:[start/1000-1800],ocean_current_velocity:[.4],ocean_current_direction:[270]}})))
}
test('OC direct current fallback covers Laguna without fetching the entire bight',async t=>{
 const tick=browser(t)
 const fetch=t.mock.method(globalThis,'fetch',async url=>currentCell(url))
 const [home,surf]=await Promise.all([directModel(shaws),directModel({lat:33.46,lon:-117.69})])
 assert.deepEqual(home.frames,surf.frames)
 const points=home.frames.at(-1).points
 assert.ok(points.some(([y,x,u,v])=>Math.abs(y-33.5)<.001&&Math.abs(x+117.833)<.001&&u===-.4&&Math.abs(v)<.001))
 assert.equal(fetch.mock.callCount(),2)
 const cells=fetch.mock.calls.flatMap(call=>new URL(call.arguments[0]).searchParams.get('latitude').split(','))
 assert.equal(cells.length,138)
 tick(590000)
 const reload=await import('../public/ocean-grid.mjs?reload')
 assert.equal((await reload.directModel(shaws)).fetchedAt,start)
 assert.equal(fetch.mock.callCount(),2)
 tick(10000)
 assert.equal((await reload.directModel(shaws)).fetchedAt,start+600000)
 assert.equal(fetch.mock.callCount(),4)
})

test('an offshore-only response cannot hide a restored OC coastline for ten minutes',async t=>{
 browser(t)
 let recovered=false
 t.mock.method(globalThis,'fetch',async url=>{
  const q=new URL(url).searchParams
  if(!recovered&&q.get('longitude').includes('-117.83333'))return new Response('',{status:503})
  return currentCell(url)
 })
 const hasCoast=grid=>grid.frames.at(-1).points.some(([y,x])=>Math.abs(y-33.5)<.001&&Math.abs(x+117.833)<.001)
 assert.equal(hasCoast(await directModel(shaws)),false)
 recovered=true
 assert.equal(hasCoast(await directModel(shaws)),true)
})

test('a marine 429 pauses other marine requests until Retry-After, while air data still loads',async t=>{
 const tick=browser(t)
 const page=await import('../public/weather4.mjs?page=5')
 const fetch=t.mock.method(globalThis,'fetch',async url=>{
  if(new URL(url).hostname==='api.open-meteo.com')return Response.json({latitude:33.5,longitude:-117.8,utc_offset_seconds:0,hourly:{time:['2027-01-01T01:00'],wind_speed_10m:[2]}})
  return Date.now()===start?new Response('',{status:429,headers:{'Retry-After':'90'}}):waves()
 })
 assert.equal((await page.planning(shaws,prior)).compare,null)
 tick(85000)
 assert.equal(await directModel(shaws),null)
 assert.equal((await page.planning(shaws,{...prior,weather:null})).weather.hourly[0].wind,2)
 assert.equal(fetch.mock.callCount(),2)
 tick(5000)
 assert.equal((await page.planning(shaws,prior)).compare.hourly[0].b,.8)
 assert.equal(fetch.mock.callCount(),3)
})
