import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {archive,visibility} from '../marine/history.mjs'

const H=3600000, D=24*H, M=60000
const target=Date.parse('2026-01-20T21:00:00Z') // 13:00 PT
const forecast=(t=target,grade=0)=>({target:t,grade,wave:null,wind:2,sst:15,inputs:{rain:1,internal:'private'}})
function harness(t){
 const sql=new DatabaseSync(':memory:')
 t.after(()=>sql.close())
 const directory=new URL('../migrations/',import.meta.url)
 for(const f of readdirSync(directory).filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync(new URL(f,directory),'utf8'))
 const db={prepare(query){
  const stmt=sql.prepare(query)
  return {bind(...args){return {run:()=>stmt.run(...args),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}}}
 }}
 let id=0
 function report(changes={}){
  const r={id:String(++id),owner:'private-'+id,nickname:'private',spot:'shaws',lat:33,lon:-117,activity:'水肺',
   observed:target,visibility:0,sea:'小浪',fish:'',body:'private',photos:0,hidden:0,guest:0,details:'{"horizontal":true}',...changes}
  r.created??=r.observed+M
  sql.prepare('INSERT INTO reports('+Object.keys(r)+') VALUES ('+Object.keys(r).map(()=>'?')+')').run(...Object.values(r))
 }
 async function get(now=target+2*H,query=''){
  const res=await visibility(new Request('https://example.invalid/api/visibility'+query),db,now)
  assert.equal(res.status,200)
  assert.equal(res.headers.get('cache-control'),'no-store')
  const result=await res.json()
  assert.doesNotMatch(JSON.stringify(result),/private|nickname|owner|inputs|body/)
  return result
 }
 const pair=async(observed=target,spot='shaws',now=target+H)=>(await get(now,'?spot='+spot+'&observed='+observed)).pair
 const write=(issued,rows=[forecast()],spot='shaws')=>archive(db,spot,{},async()=>rows,()=>issued)
 return {db,sql,report,get,pair,write}
}

test('Archive locks first valid run per cycle, exposes only the eligible pre-dive forecast and expires old data',async t=>{
 const {write,pair,get,db}=harness(t)
 await write(target-6*H,[])
 await write(target-6*H,[forecast(target,2)])
 await archive(db,'shaws',{},async()=>assert.fail('cannot recompute a frozen cycle'),()=>target-5*H)
 assert.equal((await pair()).grade,2)
 await write(target-3*H)
 const p=await pair()
 assert.deepEqual(p,{target,issued:target-3*H,version:'oc-vis-1',grade:0,wave:null,wind:2,sst:15})
 assert.equal((await pair(target-30*M)).grade,0)
 assert.equal(await pair(target+30*M),null)
 assert.equal(await pair(target,'area-oc'),null)
 assert.equal(await pair(target,'divers'),null)
 assert.equal(await pair(target,'shaws',target-M),null)
 assert.equal(await pair(target,'shaws',target+181*D),null)
 const coverage=await get(target-2*H+M)
 assert.equal(coverage.target,target)
 assert.equal(coverage.sites.find(s=>s.id==='shaws').grade,0)
})

test('Forecast lead uses issuance after generation. No after-the-fact substitutions',async t=>{
 const {db,write,pair,get,report}=harness(t)
 let clock=target-65*M
 await archive(db,'shaws',{},async()=>{clock+=10*M;return [forecast()]},()=>clock)
 await write(target+H)
 report()
 assert.equal(await pair(),null)
 assert.equal((await get()).sites.find(s=>s.id==='shaws').n,0)
 await write(target-H)
 assert.equal(await pair(target-M),null)
 assert.equal((await pair()).issued,target-H)
})

test('Public audit excludes hidden, guest, region, legacy, non-diving, invalid and future rows. Zero is an observation',async t=>{
 const {write,get,report,sql}=harness(t)
 await write(target-3*H)
 for(const changes of [{hidden:1},{hidden:2},{guest:1},{spot:'area-oc'},{spot:'catalog-104'},{details:'{}'},
  {details:'{"horizontal":false}'},{activity:'冲浪'},{visibility:null},{visibility:-1},{visibility:101},
  {observed:target+15*M},{created:target+M},{created:target-M}])report(changes)
 const at=async ms=>(await get(ms)).sites.find(s=>s.id==='shaws')
 assert.equal((await at(target)).n,0)
 report({id:'visible',created:target,visibility:0})
 const live=await at(target)
 assert.equal(live.hit,1)
 assert.equal(live.n,1)
 assert.deepEqual(live.recent,[{target,grade:0,actual:0}])
 sql.prepare("UPDATE reports SET hidden=1 WHERE id='visible'").run()
 assert.equal((await at(target)).n,0)
 assert.equal((await at(target+20*M)).n,1)
 assert.equal((await at(target+91*D)).n,0)
})

test('One vote per owner per site-hour. Median across owners, directional errors and rain/PM subsets',async t=>{
 const {write,get,report}=harness(t)
 await write(target-3*H,[forecast(),forecast(target+H,2),forecast(target+2*H,1)])
 report({owner:'one',visibility:0})
 report({owner:'one',visibility:20,observed:target+M})
 report({owner:'two',visibility:8})
 report({owner:'one',visibility:3,observed:target+H})
 report({visibility:7,observed:target+2*H})
 const s=(await get(target+3*H)).sites.find(s=>s.id==='shaws')
 assert.deepEqual(s.recent.map(x=>x.actual),[1,1,1])
 assert.deepEqual(s.pm,{n:3,hit:1,over:1,under:1})
 assert.deepEqual(s.rain,s.pm)
 assert.equal(s.n,3)
})

test('PT date boundaries apply identically to public statistics and journal links',async t=>{
 const {write,report,pair,get}=harness(t)
 const midnight=Date.parse('2026-07-01T07:00Z')
 await write(midnight-3*H,[forecast(midnight)])
 report({observed:midnight-M})
 const matches=async()=>(await get(midnight+H)).sites.find(s=>s.id==='shaws').n
 assert.equal(await pair(midnight-M,'shaws',midnight+H),null)
 assert.equal(await matches(),0)
 report({observed:midnight+M})
 assert.equal((await pair(midnight+M,'shaws',midnight+H)).target,midnight)
 assert.equal(await matches(),1)
})
