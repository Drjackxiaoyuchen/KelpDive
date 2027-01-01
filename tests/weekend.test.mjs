import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

function setup(){
 const context=vm.createContext({
  document:{addEventListener(){}},bi:(_,en)=>en,icon:()=>'',esc:String,link:s=>s,
  kdArrival:{parking:a=>a?.parking},kdWatch:{button:()=>''},
  ATLAS:[{id:'shaws',parking:'Cliff'}],BREAKS:[],atlasItem:id=>context.ATLAS.find(a=>a.id===id),
  gPoint:a=>a,trip:{level:'OW'},syncTrip(){},render:()=>context.paint++,paint:0,
  page:'plan',scrollTo(){},location:{hash:'#plan'},
  Date:class extends Date{static now(){return Date.parse('2027-01-02T17:30Z')}},
  localDay:()=> '2027-01-02',ptHour:()=> '09:30'
 })
 for(const source of ['rank','weekend'])vm.runInContext(readFileSync('public/'+source+'.js','utf8'),context)
 context.rankWindow=(pack,st)=>({...pack,...st})
 return [context,vm.runInContext('kdWeekend',context)]
}

test('Weekend scan skips elapsed hours, prioritizes the better status and respects manual choices',()=>{
 const [,ui]=setup()
 const slots=ui.scan([{a:{id:'shaws'},score:10,status:'compare'}],'free',['2027-01-02','2027-01-03','2027-01-04'])
 assert.equal(slots.length,10)
 assert.equal(slots[0].at,'11:00')
 slots[0].top.status='stop'
 slots[0].top.score=99
 slots[9].top.score=100
 assert.equal(ui.pick(slots).when,'2027-01-02')
 assert.equal(ui.pick(slots).at,'14:00')
 assert.equal(ui.pick(slots,'2027-01-02','11:00').top.status,'stop')
 assert.equal(ui.pick(slots,'2027-01-04','14:00').sport,'free')
})

test('Swap excludes the original site and can avoid a shared parking origin',()=>{
 const [,ui]=setup()
 const pool=['shaws','other','ramp'].map((id,i)=>({a:{id,parking:i===2?'Park':'Cliff'}}))
 assert.deepEqual(ui.alternatives(pool,'shaws','near'),pool.slice(1))
 assert.deepEqual(ui.alternatives(pool,'shaws','park'),pool.slice(2))
})

test('Trip swaps respect mission and refresh a briefing even on the plan route',()=>{
 const [context,ui]=setup()
 const a={id:'shaws',access:'shore'}
 const trip={type:'自由潜',purpose:'渔猎',period:'白天',target:'龙虾'}
 assert.equal(ui.tripTools(a,trip),'')
 assert.equal(ui.tripTools(a,{...trip,type:'水肺',target:'鱼类'}),'')
 assert.match(ui.tripTools(a,{...trip,target:'鱼类'}),/data-wk-sport="spear"/)
 context.rankTrip(a,{when:'2027-01-03',at:'09:00',sport:'free'})
 assert.equal(context.paint,1)
 assert.equal(context.trip.id,'shaws')
 assert.equal(context.trip.at,'09:00')
 assert.equal(context.trip.type,'自由潜')
})

test('All OC profiles open regional Windfinder forecasts, with no invented pages for other sites',()=>{
 const [,ui]=setup()
 for(const id of ['shaws','divers','crescent','woods','sanc','salt','crystal','thalia','doheny','catalog-104','hbpier','hbstate','newportpier']){
  assert.match(ui.wind({id}),/https:\/\/www\.windfinder\.com\/forecast\//)
 }
 assert.equal(ui.wind({id:'redondo'}),'')
})
