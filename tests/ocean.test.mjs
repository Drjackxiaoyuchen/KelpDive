import {test} from 'node:test'
import assert from 'node:assert/strict'
import {usable, directModel} from '../public/ocean-grid.mjs'
import {currents} from '../marine/current4.mjs'
const hour=3600000
const sample=h=>({time:new Date(Date.now()-h*hour).toISOString(),points:[[33,-118,0,.2]]})
test('Currents require recent, non-future data and valid points',()=>{
 assert.equal(usable({frames:[sample(6),sample(4.1),sample(-1)]},true).length,0)
 assert.equal(usable({frames:[sample(13),sample(3),sample(1)]},true).length,2)
 assert.equal(usable({frames:[sample(13),sample(3),sample(1)]},false).length,3)
 assert.equal(usable({frames:[{...sample(1),points:[]}]},false).length,0)
})
function reply(url) {
 const q=new URL(url).searchParams
 const xs=q.get('longitude').split(',').map(Number)
 const ys=q.get('latitude').split(',').map(Number)
 return Response.json(xs.map((longitude,i)=>({longitude,latitude:ys[i],utc_offset_seconds:0,
  hourly_units:{time:'unixtime',ocean_current_velocity:'m/s',ocean_current_direction:'°'},
  hourly:{time:[Math.floor(Date.now()/1000)-60],ocean_current_velocity:[.1],ocean_current_direction:[90]}})))
}
test('A failed grid retries after a minute. Surface model remains distinct from radar.',async t=>{
 let now=Date.now(),ready=false
 t.mock.method(Date,'now',()=>now)
 t.mock.method(globalThis,'fetch',async url=>{
  if(!ready||String(url).includes('ndbc.noaa.gov'))return new Response('',{status:503})
  return reply(url)
 })
 assert.equal((await currents()).frames.length,0)
 ready=true
 now+=61000
 const data=await currents()
 assert.equal(data.kind,'model')
 const points=data.frames.at(-1).points
 assert.ok(points.length>200)
 assert.ok(points.every(p=>Math.abs(p[2]-.1)<1e-5&&Math.abs(p[3])<1e-5))
 const direct=await directModel()
 assert.deepEqual(data.frames,direct.frames)
})
