import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const source=name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8')
const dive={id:'private-local',name:'Shaw’s Cove',date:'2024-07-10',start:'09:15',vis:8,buddy:'private buddy',note:'private note'}
const observed=Date.parse('2024-07-10T16:15Z')
function browser(logs=[dive],en=true){
 const requests=[],callbacks={}
 const app=vm.createContext({
   KD_EN:en,metric:true,URLSearchParams,location:{search:''},AbortSignal,
   USER_SPOTS:[],BREAKS:[],GUIDE_ACCESS:{},get:()=>logs,
   esc:x=>String(x??'').replaceAll('<','&lt;'),icon:()=>'',heading:()=>'',
   num:Number.isFinite,units:k=>k==='wind'?'m/s':'m',val:n=>n,
   document:{addEventListener:(name,fn)=>(callbacks[name]??=[]).push(fn)},
   fetch:async (url,opts)=>{requests.push({url,opts});return {ok:true,json:async()=>app.payload}}
 })
 app.window=app
 for(const name of ['catalog','sites','brief','reports','clarity'])vm.runInContext(source(name),app)
 callbacks.click=[];callbacks.change=[]
 vm.runInContext(source('journal'),app)
 const click=async(selector,btn)=>{for(const fn of callbacks.click)await fn({target:{closest:s=>s===selector?btn:null}})}
 return {app,requests,click,html:app.journalPage()}
}
test('Only supported OC sites offer opt-in lookup. Reject DST gaps and ambiguous clocks',()=>{
 const {html,requests}=browser([dive,{...dive,name:'Shaw’s Cove west'},{...dive,name:'La Jolla Cove'},
  {...dive,date:'2024-03-10',start:'02:15'},{...dive,date:'2024-11-03',start:'01:30'}])
 assert.equal(requests.length,0)
 assert.equal(html.match(/data-jlpair=/g).length,1)
 assert.ok(html.includes('data-jlms="'+observed+'"'))
 assert.match(browser([dive],false).html,/对照历史预报/)
})
test('Explicit lookup sends only site and time. Reject missing, later and distant forecasts',async()=>{
 const {app,requests,click}=browser()
 const pair={issued:observed-7200000,target:observed-900000,version:'v17',grade:2,wave:null,wind:1,sst:null}
 for(const candidate of [pair,null,{...pair,issued:observed},{...pair,target:observed+1800001}]){
  app.payload={pair:candidate}
  const result={}
  await click('[data-jlpair]',{dataset:{jlpair:'shaws',jlms:String(observed),jlvis:'8'},nextElementSibling:result})
  const {url,opts}=requests.at(-1)
  assert.equal(url,'/api/visibility?spot=shaws&observed='+observed)
  assert.equal(opts.credentials,'omit')
  assert.equal(opts.referrerPolicy,'no-referrer')
  assert.equal(opts.body,undefined)
  if(candidate===pair){
   assert.match(result.innerHTML,/Clearer.*Same band/)
   assert.match(result.innerHTML,/Wind 1 m\/s/)
   assert.doesNotMatch(result.innerHTML,/SST|Wave/)
  }else assert.match(result.textContent,/No matching/)
 }
})
test('Pacific annual review counts unique days, deduplicates saved copies and excludes regional estimates',async()=>{
 const {app,requests,click}=browser()
 const p={id:'a',observed,spot:'shaws',activity:'水肺',visibility:1,details:'{"zone":"kelp","depth":9}'}
 app.payload={signedIn:true,posts:[p,p,{...p,id:'b',spot:'area-oc',observed:observed+86400000,details:null},
  {...p,id:'c',spot:'woods',observed:Date.parse('2025-01-01T01:00Z'),visibility:4,details:null}]}
 const box={querySelector:()=>({value:'2024'}),isConnected:true}
 const button={closest:()=>box,nextElementSibling:{}}
 await click('[data-jlsaved]',button)
 assert.equal(requests[0].url,'/api/reports?view=dives&offset=0')
 const html=box.innerHTML
 assert.match(html,/Ocean days<\/small><b>3/)
 assert.match(html,/Sites<\/small><b>2/)
 assert.match(html,/Logged dives<\/small><b>1/)
 assert.match(html,/Median visibility · n=2<\/small><b>6 m/)
 assert.equal(html.match(/Depth 9 m/g).length,1)
 assert.equal(html.match(/data-jlpair=/g).length,2)
 await click('[data-jlsaved]',button)
 assert.doesNotMatch(box.innerHTML,/Depth 9 m/)
 assert.equal(requests.length,1)
})
