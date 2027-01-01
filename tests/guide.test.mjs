import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,existsSync } from 'node:fs'
import vm from 'node:vm'
const c={get:()=>({}),KD_EN:true,document:{addEventListener(){}},num:Number.isFinite,
 bi:(_,en)=>en,isFresh:()=>true,time:Date.parse,shoreDate:String,esc:String,icon:()=>''}
c.window=c
vm.createContext(c)
const load=n=>vm.runInContext(readFileSync('public/'+n+'.js','utf8'),c)
for(const name of ['catalog','sites','breaks','pins','shops','guideData','guide','coves','coastLens','brief'])load(name)
const ids=new Set(c.ATLAS.map(s=>s.id))
test('Unique sites and linked, attributed images',()=>{
 assert.equal(ids.size,c.ATLAS.length)
 assert.ok(ids.size>=110)
 assert.equal(new Set(c.GUIDE_PHOTOS.map(p=>p.file)).size,c.GUIDE_PHOTOS.length)
 for(const p of c.GUIDE_PHOTOS){
  assert.ok(/^media\/[\w-]+\.webp$/.test(p.file)&&existsSync('public/'+p.file),p.file)
  assert.ok(p.credit&&p.license&&p.title&&p.url.startsWith('https://')&&p.licenseUrl.startsWith('https://'),p.file)
 }
 for(const a of c.ATLAS){
  const {pic,exact}=c.guidePicture(a)
  assert.ok(pic,a.id)
  assert.equal(exact,pic.ids.includes(a.id),a.id)
 }
})
test('Bilingual access records cover non-boat locations, breaks & shared pins',()=>{
 for(const a of [...c.ATLAS.filter(a=>a.access!=='boat'),...c.BREAKS,...c.USER_SPOTS]){
  const p=c.GUIDE_ACCESS[a.id]
  assert.ok(p?.address&&p.url.startsWith('https://')&&p.checked,a.id)
  assert.ok(p.parking?.[0]&&p.parking?.[1]&&Number.isFinite(p.lat)&&Number.isFinite(p.lon),a.id)
 }
 const places=JSON.parse(readFileSync('marine/places.json'))
 const extra=JSON.parse(readFileSync('marine/extra.json'))
 for(const id of ids)assert.equal([...places,...extra].filter(x=>x.id===id).length,1,id)
 assert.equal(c.SHOPS.length,new Set(c.SHOPS.map(s=>s.id)).size)
})
test('No implicit clearance, no extrapolation from shore to boat',()=>{
 const a=c.ATLAS.find(s=>s.id==='shaws')
 assert.equal(c.gVerdict(a,{})[0],'unknown')
 const high={regions:{OC:{risk:'High',notes:[],height:'6 ft'}}}
 assert.equal(c.gVerdict(a,high)[0],'stop')
 assert.equal(c.gVerdict(a,{parks:{shaws:{closed:true}}})[0],'stop')
 assert.equal(c.gVerdict({...a,access:'boat'},high)[0],'wait')
 assert.equal(c.briefDateRows({},a,'2099-01-01','12:00'),null)
 assert.equal(c.briefDateRows({weather:{hourly:[{time:'2026-11-01T08:00Z'},{time:'2026-11-01T09:00Z'}]}},a,'2026-11-01','01:15'),null)
})

test('Point Vicente is a viewpoint only',()=>{
 const a=c.ATLAS.find(s=>s.id==='catalog-38')
 assert.equal(a.access,'view')
 assert.ok(!a.free&&!a.scuba)
 assert.equal(c.gVerdict(a,{})[0],'stop')
})

const samples=JSON.parse(readFileSync('public/sampling.json'))
test('Every location has a scoped model sample and a separate approach photo',()=>{
 for(const a of c.ATLAS){
  const s=samples[a.id],boat=a.access==='boat',p=(boat?c.GUIDE_PORTS:c.GUIDE_ACCESS)[a.id]
  assert.equal(s.id,a.id)
  assert.ok(Number.isFinite(s.lat)&&Number.isFinite(s.lon)&&s.source.startsWith('https://'),a.id)
  if(boat)assert.equal(s.kind,'area')
  assert.ok(p.address&&p.url&&p.parking[1],a.id)
  assert.ok(c.GUIDE_PHOTOS.some(pic=>pic[boat?'portIds':'entryIds']?.includes(a.id)||pic.aerial&&pic.ids.includes(a.id)),a.id)
  if(a.reg==='oc')assert.ok(c.guidePicture(a).exact||c.GUIDE_SHOTS[a.id],a.id)
 }
})
test('Advice follows the chosen hour and active alert interval, with no clearance for gaps',()=>{
 const now=Date.now()
 const start=Math.floor(now/3600000)*3600000+24*3600000
 const when=vm.runInContext('localDay('+start+')',c),at=vm.runInContext('ptHour('+start+')',c)
 const rows=[0,1,2].map(i=>({time:new Date(start+i*3600000).toISOString(),wind:2,gust:5,wave:.3,flow:.08,swellPeriod:12,code:1,height:.6,isDay:1}))
 c.trip={period:'白天',date:when,at}
 c.val=String;c.units=()=>'';c.window=c
 const a=c.ATLAS.find(s=>s.id==='crystal'), d={site:a.id,time:new Date(now).toISOString(),alerts:[],weather:{hourly:rows},marine:{hourly:rows},tide:{hourly:rows}}
 const pack={a,d,ok:true,index:c.indexPlan(d),cache:{water:{ok:true,checkedAt:new Date(now).toISOString(),spots:{crystal:{status:'clear',match:'exact'}}},regions:{OC:{risk:'High',notes:[],height:'6 ft'}}}}
 const status=()=>c.evaluateWindow(pack,when,at).status
 assert.equal(status(),'compare')
 d.alerts=[{event:'High Surf',start:new Date(start-3600000).toISOString(),end:new Date(start).toISOString()}]
 assert.equal(status(),'compare')
 d.alerts[0].end=new Date(start+3600000).toISOString()
 assert.equal(status(),'stop')
 d.alerts=null
 assert.equal(status(),'wait')
 d.alerts=[];rows[2].wave=1.4
 assert.equal(status(),'stop')
 rows[2].wave=null
 assert.equal(status(),'wait')
 assert.equal(c.briefDateRows(d,{id:'shaws'},when,at),null)
 assert.equal(c.evaluateWindow(pack,'2099-01-01',at).status,'wait')
})
