import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import {observationDetails,regionPin} from '../marine/observations.mjs';

const read=path=>readFileSync(path,'utf8');
const details=JSON.stringify({depth:6,entry:'shore',zone:'kelp',clarity:'particles',surge:'light',horizontal:true});
const observed=Date.now()-120000;
const base={nickname:'KelpFan',visibility:'0',sea:'小浪',spot:'shaws',observed,details};
test('legacy reports stay unclassified and invalid readings or free text are rejected',()=>{
 assert.equal(observationDetails(null,0),'{}');
 assert.equal(observationDetails(details,0),details);
 assert.equal(observationDetails(details,null),null);
 for(const value of ['bad','null','[]','{"depth":"3"}','{"depth":151}','{"depth":-1}','{"entry":"<img>"}','{"lat":33}','{"__proto__":"x"}']){
  assert.equal(observationDetails(value,10),null)
 }
 assert.equal(regionPin('area-unknown'),undefined)
});

// Actual handler SQL against a disposable in-memory database, no deployed requests.
function harness(){
 const db=new DatabaseSync(':memory:');
 for(const f of readdirSync('migrations').filter(x=>x.endsWith('.sql')).sort())db.exec(read('migrations/'+f));
 const DB={
  prepare(sql){return {bind(...args){
   const stmt=db.prepare(sql);
   return {run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}
  }}},
  batch:arr=>arr.map(x=>x.run())
 };
 const source=stripTypeScriptTypes(read('api/reports.ts').replace(/^import .*$/gm,'').replace(/^export /gm,''));
 const {GET,POST,sanitize}=vm.runInNewContext(source+'\n;({GET,POST,sanitize})',{
  Response,Request,crypto,URL,TextEncoder,env:{DB,BUCKET:{}},
  observationDetails,regionPin,places:JSON.parse(read('marine/places.json')),extra:[],
  getChatGPTUser:req=>req.headers.has('user')?{userId:req.headers.get('user')}:null,
  chatGPTSignInPath:()=>'',chatGPTSignOutPath:()=>''
 });
 const endpoint='https://example.invalid/api/reports';
 return {
  sanitize,
  post(user,fields){
   const body=new FormData();
   for(const [name,value] of Object.entries(fields))body.set(name,String(value));
   return POST(new Request(endpoint,{method:'POST',headers:{'x-kelp-write':'report',...(user?{user}:{})},body}))
  },
  async list(view='public',user='member'){
   return (await (await GET(new Request(endpoint+'?view='+view,{headers:{user}}))).json()).posts
  }
 }
}
test('guest approval, zero visibility, server-side area privacy and rate limiting',async()=>{
 const {post,list}=harness(),guest={action:'guest',...base,spot:'area-oc',lat:33.5462,lon:-117.7984};
 assert.equal((await post('',{...guest,observed:Date.now()+3600000})).status,400);
 assert.equal((await post('',{...guest,details:'{"location":"shaws"}'})).status,400);
 assert.equal((await post('',guest)).status,202);
 assert.equal((await post('',guest)).status,429);
 assert.equal((await list()).length,0);
 const [p]=await list('review');
 assert.equal(p.details,details);assert.equal(p.lat,null);assert.equal(p.lon,null);
 assert.equal((await post('member',{action:'approve',id:p.id})).status,200);
 const [result]=await list();
 assert.equal(result.spot,'area-oc');assert.equal(result.visibility,0);
 assert.equal(result.lat,null);assert.equal(result.observed,observed);
});
test('signed observations persist on save, editing remains owner-only and cannot alter measurements',async()=>{
 const {post,list}=harness(),pub={action:'publish',...base,activity:'水肺',fish:'Kelp bass'};
 assert.equal((await post('member',{...pub,visibility:'101'})).status,400);
 const created=await post('member',pub);
 assert.equal(created.status,201);
 const {id}=await created.json();
 assert.equal((await post('member',{action:'saveDive',id})).status,200);
 const edit={action:'edit',id,fish:'Garibaldi',visibility:50,spot:'area-oc'};
 assert.equal((await post('other',edit)).status,409);
 assert.equal((await post('member',edit)).status,200);
 const [p]=await list();
 assert.equal(p.fish,'Garibaldi');assert.equal(p.visibility,0);assert.equal(p.spot,'shaws');
 assert.equal((await post('other',{action:'remove',id})).status,403);
 assert.equal((await post('member',{action:'remove',id})).status,200);
 assert.equal((await list()).length,0);
 const [saved]=await list('dives');
 assert.equal(saved.details,details);assert.equal(saved.fish,'Kelp bass');
});
test('upload sanitizer strips EXIF, XMP, comments, and trailing bytes',()=>{
 const {sanitize}=harness();
 const frame=[255,192,0,11,8,0,1,0,1,1,1,17,0,255,218,0,8,1,1,0,0,63,0,1,255,217];
 const tag=(id,payload)=>[255,id,0,2+payload.length,...Buffer.from(payload)];
 const image=Uint8Array.from([255,216,...tag(225,'Exif GPS'),...tag(225,'XMP'),...tag(254,'secret'),...frame,1,2]);
 assert.deepEqual([...sanitize(image)],[255,216,...frame]);
});
test('regional privacy drops site coordinates and PT timestamps reject DST gaps or overlap',()=>{
 const ctx={USER_SPOTS:[],SITES:[],BREAKS:[],ATLAS:[],URLSearchParams,location:{search:''},
  document:{addEventListener(){}},window:{KD_EN:true},num:Number.isFinite,metric:true,esc:String,val:String,units:()=>'m',
  $:id=>({value:id==='#rObserved'?local:''}),
  day:t=>new Date(t).toLocaleDateString('zh-CN',{timeZone:'America/Los_Angeles',month:'2-digit',day:'2-digit',year:'numeric'}),
  clock:t=>new Date(t).toLocaleTimeString('zh-CN',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 };
 vm.runInNewContext(read('public/reports.js'),ctx);
 const form=new FormData();
 for(const key of ['lat','lon','visibility'])form.set(key,'12');
 form.set('spot','area-sd');form.set('elapsed','custom');
 let local='2020-11-01T01:15';assert.equal(ctx.rSetDetails(form,{}),false);
 local='2020-03-08T02:30';assert.equal(ctx.rSetDetails(form,{}),false);
 local='2020-07-08T09:15';assert.equal(ctx.rSetDetails(form,{}),true);
 assert.equal(form.get('observed'),String(Date.parse('2020-07-08T16:15Z')));
 assert.equal(form.has('lat')||form.has('lon'),false);
 assert.match(ctx.reportDetails({details}),/Kelp/);
 assert.equal(ctx.reportDetails({details:{zone:'<img>'}}),'');
 assert.equal(ctx.groupReports([{spot:'area-sd'}]).size,0);
});
