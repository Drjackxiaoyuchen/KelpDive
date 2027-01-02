import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const code=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
const samples=JSON.parse(code('sampling.json'))
const now=Date.parse('2027-01-02T04:00:00Z')
const current=new Date(now).toISOString()
const next=()=>new Promise(resolve=>setImmediate(resolve))
const base={id:'example',spot:'shaws',revision:1,date:'2027-01-02',at:'07:30',back:'11:15',
 activity:'水肺',meet:'At the stairs',updated:now,expires:now+86400000}
const forecast=(id='shaws',time='2027-01-02T15:00Z')=>({sample:samples[id],d:{
 site:id,time:current,fetched:{weather:current,marine:current},
 weather:{km:2,hourly:[{time,wind:3.2,gust:4.5}]},marine:{km:4,hourly:[{time,wave:.6}]}
}})
function screen(reply=base,plan=async a=>forecast(a.id),en=true,hash='#buddy/example'){
 const nodes={},node=k=>nodes[k]??={isConnected:true,dataset:{},innerHTML:'',querySelector:k=>k==='form'?null:node(k),
 insertAdjacentHTML(_,s){this.innerHTML+=s}}
 const trip={...base,date:'2026-12-31',type:'水肺'}
 const win={}
 const box=vm.createContext({window:win,page:'buddy',document:{addEventListener(){}},location:{hash,origin:'https://example.com'},
  Date:class extends Date{static now(){return now}},KD_EN:en,bi:(z,e)=>en?e:z,
  $:node,icon:()=>'',link:(_,t)=>t,esc:s=>String(s),dist:v=>v+' km',time:Date.parse,
  isFresh:(t,h)=>Math.abs(now-Date.parse(t))<h*36e5,num:Number.isFinite,
  units:k=>k==='wind'?'m/s':'m',val:v=>v.toFixed(1),setInterval(){},
  tripSite:()=>samples.shaws,trip,ATLAS:Object.values(samples),candidates:()=>[samples.shaws],
  atlasItem:id=>samples[id],GUIDE_PORTS:{},KD_COVES:{},kdArrival:{access:()=>null},
  gAccess:a=>win.GUIDE_ACCESS[a.id],gParkingLine:a=>win.GUIDE_ACCESS[a.id].rate[en?1:0],
  gText:p=>p?.[en?1:0],fetch:async()=>({ok:true,json:()=>typeof reply==='function'?reply():reply})})
 vm.runInContext(code('brief.js'),box)
 vm.runInContext(code('guideData.js'),box)
 box.GUIDE_PHOTOS=win.GUIDE_PHOTOS
 box.planData=plan
 vm.runInContext(code('field18.js')+';kdField.mount()',box)
 return {node,trip}
}

test('Shared OC access matches the shared site, even with a different private plan',async()=>{
 for(const spot of ['shaws','divers','crescent','woods','salt','crystal']){
  const calls=[]
  const {node}=screen({...base,spot},async a=>{calls.push(a.id);return forecast(a.id)})
  await next()
  assert.deepEqual(calls,[spot])
  assert.ok(node('#f18main').innerHTML.includes('media/air-'+spot+'.webp'))
  assert.match(node('#f19conditions').innerHTML,/07:00 PT.*3.2 m\/s.*0.6 m/s)
 }
})
test('Past meetings, wrong spot, expired source and wrong Pacific day are never substituted',async()=>{
 const wrongDate=forecast('shaws','2027-01-03T15:00Z')
 const stale=forecast();stale.d.fetched.weather='2026-12-01T00:00Z'
 for(const [data,reply,status] of [[forecast('woods'),base,'missing'],[wrongDate,base,'missing'],
  [forecast(),{...base,date:'2027-01-01'},'past'],[stale,base,'ready']]){
  const {node}=screen(reply,async()=>data,false)
  await next()
  const box=node('#f19conditions')
  assert.equal(box.dataset.state,status)
  assert.doesNotMatch(box.innerHTML,/3.2 m\/s/)
  if(data===stale)assert.match(box.innerHTML,/有效浪高.*0.6 m/s)
 }
})
test('Cancellation clears access and late forecast or read cannot restore the old plan',async()=>{
 let resolveWeather,resolveRead
 const weather=new Promise(r=>{resolveWeather=r}),read=new Promise(r=>{resolveRead=r})
 const replies=[base,read,{revision:2,cancelled:true,updated:now}]
 const {node}=screen(()=>replies.shift(),()=>weather)
 await next()
 node('#f18refresh').onclick()
 node('#f18refresh').onclick()
 await next()
 resolveRead(base);resolveWeather(forecast())
 await next()
 assert.match(node('#f18main').innerHTML,/Trip cancelled/)
 assert.doesNotMatch(node('#f18main').innerHTML,/parking|stairs|shaws/i)
 assert.equal(node('#f19conditions').innerHTML,'')
})
test('Old planner date is reset only for a new link, with a reminder and no private plan edits',async()=>{
 const {node,trip}=screen({trips:[]},null,true,'#buddy')
 await next()
 assert.match(node('#f18main').innerHTML,/Tomorrow is preselected/)
 assert.match(node('#f18main').innerHTML,/value="2027-01-02"/)
 assert.equal(trip.date,'2026-12-31')
 const owner=screen({...base,mine:true,date:'2026-12-31'})
 await next()
 owner.node('#f18edit').onclick()
 assert.match(owner.node('#f18main').innerHTML,/value="2026-12-31"/)
})
