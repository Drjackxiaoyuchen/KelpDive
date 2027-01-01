import {test} from 'node:test'
import assert from 'node:assert/strict'
import {planning} from '../public/weather4.mjs'

const a='wave_height_ecmwf_wam',b='wave_height_ncep_gfswave016'
const site={kind:'site',id:'shaws',lat:33.5462,lon:-117.7984}
const prior={marine:{hourly:[{time:'2027-01-01T01:00:00Z',wave:1.22}]},weather:{},alerts:[]}
function pair(){
 return {latitude:33.497,longitude:-117.846,utc_offset_seconds:0,
  hourly_units:{time:'iso8601',[a]:'m',[b]:'m'},
  hourly:{time:['2027-01-01T00:00','2027-01-01T01:00','2027-01-01T02:00'],
   [a]:[1.58,1.52,1.42],[b]:[1.2,null,1.08]}}
}

test('same-hour wave forecasts never pair across gaps or overwrite the main marine forecast',async t=>{
 let now=Date.parse('2027-01-01T00:30Z')
 t.mock.method(Date,'now',()=>now)
 const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json(pair()))
 const first=await planning(site,prior)
 assert.deepEqual(first.compare,{
  names:['ECMWF WAM','NOAA GFS Wave'],fetchedAt:'2027-01-01T00:30:00Z',
  hourly:[{time:'2027-01-01T00:00:00Z',a:1.58,b:1.2},{time:'2027-01-01T02:00:00Z',a:1.42,b:1.08}]
 })
 assert.deepEqual(first.marine,prior.marine)
 const query=new URL(fetch.mock.calls[0].arguments[0]).searchParams
 assert.equal(query.get('models'),'ecmwf_wam,ncep_gfswave016')
 assert.equal(query.get('hourly'),'wave_height')
 now+=60000
 assert.deepEqual((await planning(site,prior)).compare,first.compare)
 assert.equal(fetch.mock.callCount(),1)
 now+=900000
 assert.equal((await planning(site,first)).compare.fetchedAt,'2027-01-01T00:46:00Z')
})

test('missing or invalid comparison leaves the main forecast available',async t=>{
 const cases=[
  p=>{p.hourly[b]=[0,0,0]},
  p=>{p.hourly[b]=[1.3]},
  p=>{p.hourly_units[a]='ft'},
  p=>{p.utc_offset_seconds=-28800},
  p=>{p.hourly.time[2]=p.hourly.time[0]},
  p=>{p.hourly.time[2]='2027-01-01T02:30'},
  p=>{p.latitude=40},
  ()=>{throw new Error('unavailable')}
 ]
 let run
 t.mock.method(globalThis,'fetch',async()=>{
  const data=pair()
  run(data)
  return Response.json(data)
 })
 for(const [i,change] of cases.entries()){
  run=change
  const result=await planning({...site,lat:33.5+i*.001},prior)
  assert.equal(result.compare,null)
  assert.deepEqual(result.marine,prior.marine)
  assert.deepEqual(result.alerts,[])
 }
})
