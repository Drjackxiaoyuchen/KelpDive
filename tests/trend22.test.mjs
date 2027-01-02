import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {planning} from '../public/weather4.mjs'

const start=Date.parse('2027-01-01T20:00:00Z'),hour=3600000
const shaw={id:'shaws',kind:'site',lat:33.5462,lon:-117.7984}
const grid=[33.497,-117.846]
function browser({storage=new Map(),zh=false,us=false}={}){
 let now=start
 const view={
  window:{},Date:class extends Date{static now(){return now}},document:{addEventListener(){}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  bi:(z,e)=>zh?z:e,num:Number.isFinite,
  units:k=>us?(k==='wind'?'mph':'ft'):(k==='wind'?'m/s':'m'),
  val:(v,k,p)=>((us?k==='wind'?2.23694:3.28084:1)*v).toFixed(p)
 }
 for(const name of ['brief','trend22'])runInNewContext(readFileSync('public/'+name+'.js','utf8'),view)
 return (value,{minute=0,age=0,key='wave',target=start+72*hour,site=shaw,cell=grid}={})=>{
  now=start+minute*60000
  const field=key==='wind'?'weather':'marine'
  const d={site:site.id,fetched:{[field]:new Date(now-age*60000).toISOString()},[field]:{grid:cell}}
  return view.window.kdTrend22.render(site,d,{ms:target,[field]:{[key]:value}},key)
 }
}
test('same-hour changes survive reload, cached repeats, field gaps and old responses',()=>{
 const storage=new Map(),read=browser({storage})
 assert.match(read(1.2),/First download/)
 assert.match(read(4,{key:'wind'}),/First download/)
 assert.equal(read(null,{minute:10}),'')
 const changed=read(1.5,{minute:15})
 assert.match(changed,/\+0.3 m.*01-01 12:00 PT/)
 assert.equal(read(1.5,{minute:20,age:5}),changed)
 assert.equal(read(2,{minute:22,age:15}),'')
 assert.equal(read(8,{minute:22,age:7}),'')
 const reload=browser({storage,us:true})
 assert.match(reload(1.5,{minute:22,age:7}),/\+1.0 ft/)
 assert.match(reload(3,{key:'wind',minute:24}),/−2.2 mph/)
 assert.match(reload(1.5,{minute:30}),/No change.*12:15 PT/)
})
test('shared coves, different hours and shifted grids never produce a false delta',()=>{
 const read=browser()
 read(1)
 for(const options of [{cell:[33.497,-117.84601]},{site:{...shaw,id:'divers'}},{site:{...shaw,kind:'area'}},{site:{...shaw,lat:33.54}},{target:start+71*hour}]){
  assert.match(read(1.8,{minute:10,...options}),/First download/)
 }
 for(const options of [{cell:null},{cell:[null,1]},{age:30},{age:-3},{target:start}]){
  assert.equal(read(2,{minute:12,...options}),'')
 }
 assert.match(read(2,{minute:16}),/\+1.0 m/)
 assert.match(read(1,{minute:48*60+16}),/First download/)
})
test('local snapshots are bounded, and blocked or malformed storage leaves comparisons usable',()=>{
 const read=browser({zh:true,storage:{get(){throw Error()},set(){throw Error()}}})
 assert.match(read(1),/首次获取/)
 assert.match(read(1.2,{minute:10}),/\+0.2 m.*较/)
 const storage=new Map(),sample=browser({storage})
 for(let i=0;i<100;i++)sample(1,{site:{...shaw,id:'site'+i}})
 assert.match(sample(2,{site:{...shaw,id:'site0'},minute:20}),/First download/)
 assert.match(sample(2,{site:{...shaw,id:'site99'},minute:20}),/\+1.0 m/)
 storage.set([...storage.keys()][0],'{')
 assert.match(sample(3,{minute:21}),/First download/)
})
test('planning provides source grid coordinates separately for marine and weather',async t=>{
 t.mock.method(Date,'now',()=>start)
 t.mock.method(globalThis,'fetch',async url=>{
  const marine=url.includes('marine-api')
  return Response.json({latitude:marine?grid[0]:33.5,longitude:grid[1],utc_offset_seconds:0,hourly_units:{ocean_current_velocity:'m/s'},
   hourly:{time:['2027-01-02T16:00'],wave_height:[1.5],wind_speed_10m:[3]}})
 })
 const d=await planning(shaw,{alerts:[],compare:{fetchedAt:new Date(start).toISOString()}})
 assert.deepEqual(d.weather.grid,[33.5,grid[1]])
 assert.deepEqual(d.marine.grid,grid)
})
