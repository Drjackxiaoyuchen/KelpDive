import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {setImmediate} from 'node:timers/promises'

const now=Date.parse('2027-01-02T04:00:00Z')
const current=new Date(now).toISOString()
const stale=new Date(now-3600000).toISOString()
function page({favorites=[],sampleId,weather=current,marine=current,kind='site',delay,en=true}={}){
 const fields={}
 const root={isConnected:true,style:{setProperty(){}},querySelector:k=>fields[k]??={dataset:{}}}
 const box={
  window:{},Date:class extends Date{static now(){return now}},num:Number.isFinite,time:Date.parse,
  favorites,bi:(z,e)=>en?e:z,icon:()=>'',esc:String,link:(_,s)=>s,
  units:k=>k==='wind'?'m/s':'m',val:v=>v.toFixed(1),shoreDate:t=>new Date(t).toISOString(),
  document:{getElementById:()=>root,addEventListener(){}},setTimeout(){},clearTimeout(){},
  coastLens:{quality:()=>null},gVerdict:()=>['stop','Regional hazard'],KD_EN:en,
  gAccess:()=>({}),gText:v=>v?.[1],gPoint:()=>({}),gParkingLine:()=>'$2/h',
  isFresh:(t,h)=>now-Date.parse(t)<h*3600000,trip:{},setTrip:a=>{box.trip.id=a.id}
 }
 for(const name of ['catalog','captain','coves','brief','clarity','rank','compare20'])runInNewContext(readFileSync('public/'+name+'.js','utf8'),box)
 Object.assign(box,box.window,{
  atlasItem:id=>box.ATLAS.find(a=>a.id===id),
  planData:async a=>{
   if(delay&&a.id==='divers')await delay
   const time='2027-01-02T16:00:00Z'
   return {sample:{kind,id:sampleId||a.id},d:{site:a.id,time:current,fetched:{marine,weather},
    weather:{hourly:[{time,wind:5,gust:7}]},marine:{hourly:[{time,wave:1.2,flow:.4}]}}}
  },
  visOptics:async()=>({}),rankRead:async()=>({posts:[
   {spot:'shaws',visibility:4,observed:now-1000},{spot:'divers',visibility:6,observed:now-90000000}
  ]})
 })
 const html=box.kdCompare.html()
 box.kdCompare.mount()
 return {html,fields,trip:box.trip,table:()=>fields['#cmp20matrix'].innerHTML,change:(key,value)=>fields[key].onchange({target:{value}})}
}
test('Defaults favor saved shore sites, skip boats, and allow adding a distinct third site',async()=>{
 const p=page({favorites:['catalog-9','crystal']})
 await setImmediate()
 assert.match(p.html,/value="2027-01-02"/)
 assert.match(p.fields['#cmp20spots'].innerHTML,/value="crystal" selected/)
 assert.doesNotMatch(p.fields['#cmp20spots'].innerHTML,/catalog-9"/)
 assert.match(p.table(),/Limited exceptions/)
 assert.match(p.table(),/No take/)
 p.fields['#cmp20toggle'].onclick()
 await setImmediate()
 assert.equal((p.table().match(/data-atlas=/g)||[]).length,3)
 p.fields['#cmp20matrix'].onclick({target:{closest:()=>({dataset:{cmpPlan:'crystal'}})}})
 assert.deepEqual(p.trip,{id:'crystal',date:'2027-01-02',at:'08:00'})
})
test('Same Pacific hour, separate model and field sources, no expired observation',async()=>{
 const p=page()
 await setImmediate()
 assert.match(p.table(),/1.2 m</)
 assert.match(p.table(),/5.0 m\/s/)
 assert.match(p.table(),/4.0 m</)
 assert.doesNotMatch(p.table(),/6.0 m</)
 assert.match(p.table(),/Regional hazard/)
 p.change('#cmp20hour','09:00')
 await setImmediate()
 assert.doesNotMatch(p.table(),/1.2 m</)
 assert.match(p.table(),/4.0 m</)
 p.change('#cmp20day','2026-12-30')
 assert.doesNotMatch(p.table(),/data-cmp-plan/)
})
test('Stale wind does not hide fresh waves, mismatched samples never provide forecasts',async()=>{
 const a=page({weather:stale,en:false}),b=page({sampleId:'wrong'}),c=page({marine:stale})
 await setImmediate()
 assert.match(a.table(),/有效浪高/)
 assert.match(a.table(),/1.2 m</)
 assert.doesNotMatch(a.table(),/5.0 m\/s/)
 assert.doesNotMatch(b.table(),/1.2 m<|5.0 m\/s/)
 assert.doesNotMatch(c.table(),/1.2 m</)
 assert.match(c.table(),/5.0 m\/s/)
})
test('Regional grids are labelled separately and never yield a site-specific visibility outlook',async()=>{
 const p=page({kind:'area'})
 await setImmediate()
 assert.match(p.table(),/Area · 01-01/)
 assert.match(p.table(),/No estimate/)
})
test('Slower response for former spot cannot replace a new selection',async()=>{
 const {promise,resolve}=Promise.withResolvers()
 const p=page({delay:promise})
 p.fields['#cmp20spots'].onchange({target:{value:'woods',dataset:{cmp20:'1'}}})
 await setImmediate()
 assert.match(p.table(),/data-atlas="woods"/)
 resolve()
 await setImmediate()
 assert.doesNotMatch(p.table(),/data-atlas="divers"/)
})
