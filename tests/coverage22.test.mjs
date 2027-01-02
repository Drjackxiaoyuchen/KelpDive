import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const script=readFileSync('public/currents.js','utf8')
const context=fetch=>{
 const c={fetch,AbortSignal,navigator:{onLine:true},setTimeout:fn=>fn(),
  isFresh:(t,h)=>Date.now()-Date.parse(t)<h*3600000}
 vm.runInNewContext(script,c)
 return c
}
const cove={lat:33.55,lon:-117.80}
const outside={lat:33.32,lon:-117.90}
const frame=(minutes,pos=cove)=>({time:new Date(Date.now()-minutes*60000).toISOString(),points:[[pos.lat,pos.lon,.25,.1]]})
const obs=(...frames)=>({kind:'observation',km:6,dLat:.05394,dLon:.062465,frames})
test('A sparse regional hour cannot displace a recent cove observation or mix two hours',async()=>{
 let hits=0
 const earlier=frame(165),latest=frame(105,outside)
 const c=context(async()=>{hits++;return Response.json(obs(earlier,latest))})
 const [shore,offshore]=await Promise.all([c.readRadar(false,cove),c.readRadar(false,outside)])
 assert.equal(hits,1)
 assert.equal(shore.frames.at(-1).time,earlier.time)
 assert.equal(shore.frames.at(-1).points.length,1)
 assert.equal(shore.localFrame,true)
 assert.equal(offshore.frames.at(-1).time,latest.time)
 assert.equal(offshore.localFrame,false)
 assert.equal((await c.readRadar(false,cove)).frames.at(-1).time,earlier.time)
 assert.equal(hits,1)
})
test('Expired, malformed and future near-site samples cannot override fresh regional coverage',()=>{
 const c=context()
 const valid=frame(80,outside)
 const data=obs(frame(241),valid,{...frame(20),points:[[0,1,null,0]]},frame(-1))
 assert.equal(c.areaFlow(data,cove).frames.at(-1).time,valid.time)
 assert.equal(c.areaFlow(obs(frame(280),frame(-3)),cove),null)
 assert.equal(c.areaFlow(data,{lat:34.4,lon:-118.5}),null)
})
test('Recover once from transport failure, skip retry for rate limiting, retain the last valid reading on outage',async()=>{
 let hits=0
 const c=context(async()=>++hits===2?Response.json(obs(frame(10))):new Response('',{status:503}))
 const reading=await c.readRadar(false,cove)
 assert.equal(hits,2)
 const backup=await c.readRadar(true,cove)
 assert.equal(hits,4)
 assert.equal(backup.cached,true)
 assert.equal(backup.frames[0].time,reading.frames[0].time)
 c.fetch=async()=>{hits++;return new Response('',{status:429})}
 await c.readRadar(true,cove)
 assert.equal(hits,5)
})
test('Fixed water mask covers the OC offshore grid and excludes inland coordinates',()=>{
 const rows=JSON.parse(readFileSync('public/assets/water-rows22.json'))
 assert.equal(rows.length,2816)
 function water(lat,lon){
  const x=(lon/360+.5)*262144-170*256
  const y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*131072-406*256
  return rows[Math.floor(y)].filter(c=>x>=c).length%2===1
 }
 assert.equal(water(33.5,-117.9),true)
 assert.equal(water(33.59,-117.68),false)
})
