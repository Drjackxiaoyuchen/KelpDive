import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const code=readFileSync('public/watch.js','utf8')
function setup(){
 let now=Date.UTC(2027,0,2,4),english=true
 const listeners={},storage={},inbox={},spot={name:'Diver’s Cove',id:'divers'}
 const nodes={'#kwSite':{value:spot.id},'#kwPrefs':{},'#kwFeedback':{isConnected:true},'.kwInbox':inbox}
 const api=vm.runInNewContext(code+';kdWatch',{
  ports:[spot],port:id=>id===spot.id?spot:null,site:spot,
  bi:(zh,en)=>english?en:zh,esc:String,icon:()=>'',link:()=>'',shoreDate:t=>new Date(t).toISOString(),
  pVal:x=>x+' m',num:Number.isFinite,rankSports:{scuba:['水肺','Scuba'],free:['自由潜','Freedive']},
  hour:3600000,Date:class extends Date{static now(){return now}},time:Date.parse,
  isFresh:(t,h)=>now-Date.parse(t)<h*3600000,coastLens:{quality:(a,c)=>c.water,waterText:q=>q.status},
  document:{addEventListener:(k,f)=>listeners[k]=f},$:s=>nodes[s],$$:()=>[],
  get:(k,v)=>storage[k]?JSON.parse(storage[k]):v,save:(k,v)=>storage[k]=JSON.stringify(v),
  rankRead:async()=>null,show:()=>{}
 })
 const click=(id,dataset={})=>listeners.click({target:{closest:()=>({id,dataset,closest:()=>true})}})
 const update=(opts={},sport='scuba')=>api.ingest([{a:spot,cache:{},wave:.45,wind:3,status:'compare',arrival:Date.UTC(2027,0,2,16),d:{time:new Date(now).toISOString()},...opts}],{sport})
 return {api,click,update,read:()=>inbox.innerHTML,now:()=>now,advance:n=>now+=n,zh:()=>english=false}
}
test('Alerts are opt-in, scoped by site and type, deduplicated and removable',()=>{
 const {click,api,update,read,now,zh}=setup()
 const post={id:'p',observed:now()-1000,fish:'halibut',guest:true,spot:'divers',visibility:4}
 const cache={posts:[post,{...post,hidden:true,visibility:6},{...post,observed:now(),spot:'woods',visibility:8}]}
 update({cache,status:'wait'})
 assert.equal(api.ids().length,0)
 click('kwFollow')
 assert.equal(api.ids().join(','),'divers')
 update({cache,status:'wait'})
 assert.match(read(),/4 m/)
 assert.match(read(),/Guest · Unverified/)
 assert.match(read(),/Fish reports/)
 assert.match(read(),/2 unread/)
 click('kwRead')
 update({cache,status:'wait'})
 assert.match(read(),/0 unread/)
 click('',{kwType:'fish'})
 update({cache,status:'wait'})
 assert.doesNotMatch(read(),/Fish reports/)
 zh()
 update({cache,status:'wait'})
 assert.match(read(),/能见度实报/)
 update({cache:{posts:[]},status:'wait'})
 assert.doesNotMatch(read(),/4 m/)
 click('kwFollow')
 assert.equal(api.ids().length,0)
})
test('Forecast changes compare the same time and activity only, and expired windows disappear',()=>{
 const {click,update,read,advance,api}=setup()
 click('kwFollow')
 update()
 assert.match(read(),/Matching windows/)
 advance(60000)
 update({wave:1.5,status:'stop'},'free')
 assert.doesNotMatch(read(),/Conditions worsen/)
 update({wave:1.5,status:'stop',arrival:Date.UTC(2027,0,2,17)})
 assert.doesNotMatch(read(),/Conditions worsen/)
 update({wave:1.5,status:'stop'})
 assert.match(read(),/Conditions worsen/)
 assert.doesNotMatch(read(),/Matching windows/)
 advance(16*60000)
 assert.doesNotMatch(api.button(),/<b>/)
})
test('Closure alerts replace an eligible window and hidden reports do not trigger alerts',()=>{
 const {click,update,read,now,advance,api}=setup()
 click('kwFollow')
 update()
 const cache={water:{status:'closure',checkedAt:new Date(now()).toISOString()},posts:[{spot:'divers',observed:now(),visibility:8,hidden:true}]}
 update({status:'stop',cache,wave:NaN})
 assert.match(read(),/OC · closure/)
 update({cache})
 assert.doesNotMatch(read(),/Matching windows|Visibility/)
 advance(11*60000)
 assert.doesNotMatch(api.button(),/<b>/)
})

test('Missing arrival withdraws the earlier match and repeating a warning keeps it unread',()=>{
 const {click,update,read,advance}=setup()
 click('kwFollow')
 update()
 assert.match(read(),/Matching windows/)
 advance(60000)
 update({arrival:NaN,wave:-Infinity,wind:-Infinity,status:'stop'})
 assert.doesNotMatch(read(),/Matching windows/)
 for(let i=0;i<2;i++){
  advance(60000)
  update({wave:1.3,status:'stop'})
  assert.match(read(),/Conditions worsen/)
  assert.match(read(),/kwNew/)
 }
})
