import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const source=['guideData','coves','arrival'].map(name=>readFileSync('public/'+name+'.js','utf8')).join('\n')
const shaws={id:'shaws',name:'Shaw’s Cove'}
function setup(store={},english=true){
 const events={},text={}
 let notice,now=Date.UTC(2027,0,1,0,25),next
 const ctx={
  esc:String,icon:()=>'',bi:(zh,en)=>english?en:zh,link:(url,name)=>'<a href="'+url+'">'+name+'</a>',
  get:(key,fallback)=>store[key]??fallback,save:(key,val)=>store[key]=val,
  Date:class extends Date{static now(){return now}},
  setTimeout:f=>next=f,clearTimeout:()=>next=null,
  document:{
   addEventListener:(k,fn)=>events[k]=fn,querySelectorAll:()=>[],
   body:{append:el=>notice=el},getElementById:()=>notice,
   createElement:()=>({setAttribute(){},querySelector:()=>text,remove:()=>notice=null})
  },
  addEventListener:(k,fn)=>events[k]=fn
 }
 ctx.window=ctx
 const api=vm.runInNewContext(source+';({arrival:kdArrival,coves:KD_COVES})',ctx)
 events.DOMContentLoaded()
 const click=button=>events.click({target:{closest:()=>button}})
 const start=minutes=>click({
  dataset:{arStart:shaws.id},
  closest:()=>({dataset:{arName:shaws.name},querySelector:()=>({reportValidity:()=>minutes>0,valueAsNumber:minutes})})
 })
 return {...api,start,stop:()=>click({dataset:{arStop:''}}),advance:m=>{now+=m*60000;next?.()},alert:()=>notice?text.textContent:''}
}
test('OC dive and surf sites distinguish parking from walking access and link to local sources',()=>{
 const {arrival,coves}=setup()
 assert.equal(Object.keys(coves).length,13)
 for(const id of Object.keys(coves)){
  const html=arrival.panel({id,name:id})
  const links=[...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1]))
  const [drive,walk]=links.map(l=>l.searchParams)
  assert.equal(drive.get('travelmode'),'driving',id)
  assert.equal(walk.get('travelmode'),'walking',id)
  assert.notEqual(drive.get('destination'),walk.get('destination'),id)
  assert.ok(drive.get('destination').startsWith(arrival.parking({id})),id)
  assert.ok(links.length>=4&&links.every(l=>l.protocol==='https:'),id)
  assert.match(html,/If full/)
  assert.doesNotMatch(html,/undefined|<nav/)
 }
 assert.equal(arrival.panel({id:'redondo'}),'')
 assert.equal(arrival.parking({id:'redondo'}),'')
 assert.match(arrival.panel({id:'catalog-104'}),/shore reference/)
 assert.match(arrival.panel({id:'salt'}),/unloading gear.*prohibited/)
 assert.match(setup({},false).arrival.panel(shaws),/步行至入口/)
})
test('Parking time survives reload and changing beaches. Ten-minute warning and expiry are distinct',()=>{
 const store={},first=setup(store)
 first.start(0)
 assert.match(first.arrival.panel(shaws),/Start timer/)
 first.start(15)
 assert.equal(first.alert(),'')
 assert.match(first.arrival.panel(shaws),/16:40 PT/)
 const second=setup(store)
 second.advance(5)
 assert.match(second.alert(),/10 min left/)
 assert.match(second.arrival.panel({id:'doheny'}),/Shaw’s Cove.*10 min left/)
 second.advance(10)
 assert.match(second.alert(),/Time up/)
 second.stop()
 assert.equal(second.alert(),'')
 assert.match(setup(store).arrival.panel(shaws),/Start timer/)
})
