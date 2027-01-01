import {env} from 'cloudflare:workers';
import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../api-local';
import places from '../marine/places.json';
import extra from '../marine/extra.json';
import {observationDetails,regionPin} from '../marine/observations.mjs';
export const dynamic='force-dynamic';
const hour=3600000;
const out=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(error:string,status=400)=>out({error},status);
const day=24*hour;
const cols='id,nickname,spot,lat,lon,created,observed,activity,visibility,swell,sea,fish,body,photos,hidden,guest,details';
const diveCols='id,spot,observed,activity,visibility,swell,sea,fish,body,details';
export async function GET(req:Request){
 const auth=await getChatGPTUser(req),query=new URL(req.url).searchParams, db=env.DB!;
 const view=query.get('view')||'public';
 if(!['public','mine','dives','review'].includes(view))return fail('Unknown view');
 if(view!=='public'&&!auth)return fail('请先登录 ChatGPT',401);
 const uid=auth?.userId||'';
 const params:(number|string)[]=[];
 let sql='',order='observed DESC,created DESC';
 if(view==='dives'){
  sql='SELECT '+diveCols+' FROM saved_dives WHERE owner=?';params.push(uid);order='observed DESC,id'
 }else if(view==='review'){
  sql='SELECT '+cols+' FROM reports WHERE guest=1 AND hidden=2 AND created>?';params.push(Date.now()-day);order='created ASC'
 }else if(view==='mine'){
  sql='SELECT '+cols+',1 AS mine, EXISTS(SELECT 1 FROM saved_dives d WHERE d.id=reports.id AND d.owner=reports.owner) AS saved FROM reports WHERE owner=? AND guest=0';
  params.push(uid)
 }else{
  // Optional private binding. Never accept recognition from a nickname or form.
  const roles=(env as {KELP_ROLES?:string}).KELP_ROLES||'{}';
  sql='SELECT '+cols+`,owner=? AS mine,
   (SELECT value FROM json_each(CASE WHEN json_valid(?) THEN ? ELSE '{}' END)
    WHERE key=reports.owner AND value IN ('shop','guide') AND reports.guest=0 AND reports.spot NOT LIKE 'area-%' LIMIT 1) AS role,
   CASE WHEN guest=0 AND spot NOT LIKE 'area-%' THEN (
    SELECT COUNT(DISTINCT CAST(r.observed/86400000 AS INTEGER))>=3 FROM reports r
    WHERE r.owner=reports.owner AND r.spot=reports.spot AND r.guest=0 AND r.hidden=0
   ) ELSE 0 END AS regular FROM reports WHERE hidden=0`;params.push(uid,roles,roles);
  const site=query.get('spot');
  if(site){sql+=' AND spot=?';params.push(site)}
  const start=Number(query.get('before')||0);
  if(start>0){sql+=' AND observed<?';params.push(start)}
 }
 const offset=view==='public'?0:Number(query.get('offset')||0);
 if(!Number.isSafeInteger(offset)||offset<0||offset>100000)return fail('Invalid offset');
 const take=view==='public'?100:20;
 const result=await db.prepare(sql+' ORDER BY '+order+' LIMIT ? OFFSET ?').bind(...params,take+1,offset).all();
 return out({signedIn:!!auth,login:chatGPTSignInPath('/?compose=1#community'),logout:chatGPTSignOutPath('/#community'),posts:result.results.slice(0,take).map(r=>regionPin(r.spot)?{...r,lat:null,lon:null}:r),more:result.results.length>take})
}

// Rotate the network pseudonym daily. Never store raw network addresses.
async function guestReport(req:Request,form:FormData,now:number){
 const db=env.DB!;
 const bad=(zh:string,en:string,status=400)=>fail(req.headers.get('x-kelp-lang')==='en'?en:zh,status);
 const fields=new Set(['action','nickname','spot','visibility','sea','elapsed','observed','details','website','lat','lon']);
 for(const [key,value] of form.entries()){
  if(!fields.has(key)||typeof value!=='string'||form.getAll(key).length!==1)return bad('游客仅可填写快速实报','Only quick report fields are allowed')
 }
 const text=(key:string)=>String(form.get(key)??'').trim();
 const nickname=text('nickname').normalize('NFKC'),spot=text('spot'),sea=text('sea');
 if(text('website')||!/^\p{L}[\p{L}\p{N} _-]{0,19}$/u.test(nickname)||/(https?|www|admin|moderator|kelpdive|官方|管理员|微信|\d{6})/iu.test(nickname))
  return bad('昵称需以文字开头，限 20 字，不含联系方式或官方称呼。','Start with a letter. Use up to 20 characters, no contact details or official titles.');
 const place=regionPin(spot)??places.find(x=>x.id===spot);
 if(!place&&!extra.some(x=>x.id===spot))return bad('请选择潜点','Choose a listed site');
 const lat=place?.lat??Math.round(Number(text('lat'))*100)/100,lon=place?.lon??Math.round(Number(text('lon'))*100)/100;
 if(!(lat>27&&lat<37&&lon> -124&&lon< -114))return bad('请在地图标记潜点','Mark the site on the map');
 const vis=Number(text('visibility')),ago=Number(text('elapsed')||0);
 if(!text('visibility')||!(vis>=0&&vis<=100)||!['平静','小浪','中浪','大浪','涌动强'].includes(sea)||![0,.5,1,2,3,4,6,8,12,18,24].includes(ago))
  return bad('请核对能见度、浪况和时间','Check visibility, surf and time');
 const observed=text('observed')?Number(text('observed')):now-ago*hour;
 const details=observationDetails(form.get('details'),vis);
 if(!Number.isSafeInteger(observed)||observed>now||observed<now-day||details===null)
  return bad('请核对观察详情和时间，限过去 24 小时','Check details and observation time within the last 24 hours');
 const today=Math.floor(now/day);
 await db.prepare('INSERT OR IGNORE INTO rate_salts(day,salt) VALUES (?,?)').bind(today,crypto.randomUUID()).run();
 const row=await db.prepare('SELECT salt FROM rate_salts WHERE day=?').bind(today).first<{salt:string}>();
 const network=req.headers.get('cf-connecting-ip')||'shared';
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(row!.salt+'|'+network));
 const key='guest:'+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 // A single conditional insert also enforces limits on concurrent submissions.
 const sql=`INSERT INTO reports (id,owner,nickname,spot,lat,lon,created,observed,activity,visibility,swell,sea,fish,body,photos,hidden,guest,details)
 SELECT ?,?,?,?,?,?,?,?,'游客实报',?,NULL,?,'','',0,2,1,?
 WHERE NOT EXISTS(SELECT 1 FROM reports WHERE owner=? AND created>?)
 AND (SELECT COUNT(*) FROM reports WHERE owner=? AND created>?)<5
 AND NOT EXISTS(SELECT 1 FROM reports WHERE guest=1 AND spot=? AND nickname=? AND created>?)
 AND (SELECT COUNT(*) FROM reports WHERE hidden=2 AND created>?)<200`;
 const [, ,result]=await db.batch([
  db.prepare('DELETE FROM rate_salts WHERE day<?').bind(today-1),
  db.prepare('DELETE FROM reports WHERE guest=1 AND hidden IN (1,2) AND created<?').bind(now-day),
  db.prepare(sql).bind(crypto.randomUUID(),key,nickname,spot,lat,lon,now,observed,vis,sea,details,key,now-60000,key,now-hour,spot,nickname,now-600000,now-hour)
 ]);
 if(!result.meta.changes)return bad('提交过于频繁或重复，请稍后再试。','Duplicate or too many reports. Try again later.',429);
 return out({ok:true,pending:true},202)
}
// Canvas emits a single baseline JPEG scan. Drop metadata, comments and trailing bytes.
function sanitize(a:Uint8Array){
 if(a[0]!==255||a[1]!==216)throw Error();
 const dest=new Uint8Array(a.length);dest.set(a.subarray(0,2));let pos=2,write=2,frame=false;
 while(pos+4<a.length){
  if(a[pos]!==255)throw Error();
  const m=a[pos+1],n=a[pos+2]*256+a[pos+3],end=pos+2+n;
  if(n<2||end>a.length)throw Error();
  if(m===192){
   const h=a[pos+5]*256+a[pos+6],w=a[pos+7]*256+a[pos+8];
   if(frame||n<11||!h||!w||h>1920||w>1920)throw Error();frame=true
  }
  if([192,196,219,221,218].includes(m)){
    dest.set(a.subarray(pos,end),write);write+=end-pos
  }else if(!(m>=224&&m<=239)&&m!==254)throw Error();
  pos=end;
  if(m===218&&frame){
   for(let j=pos;j<a.length-1;j++)if(a[j]===255){
    const t=a[j+1];if(t===217&&j>pos){dest.set(a.subarray(pos,j+2),write);return dest.slice(0,write+j+2-pos)}
    if(t!==0&&t!==255&&!(t>=208&&t<=215))throw Error()
   }
   throw Error()
  }
 }
 throw Error()
}
export async function POST(req:Request){
 const auth=await getChatGPTUser(req);

 if(req.headers.get('x-kelp-write')!=='report'||req.headers.get('sec-fetch-site')==='cross-site')return fail('请在站内操作',403);
 const db=env.DB!,bucket=env.BUCKET!,now=Date.now();
 if(!auth&&Number(req.headers.get('content-length'))>8192)return fail('Quick report too large',413);
 if(Number(req.headers.get('content-length'))>5_000_000)return fail('照片过大，请换一张试试',413);
 let form:FormData;
 try{
  if(!auth&&req.body){
   const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;
   for(;;){
    const item=await reader.read();if(item.done)break;
    size+=item.value.byteLength;
    if(size>8192){void reader.cancel();return fail('Quick report too large',413)}
    chunks.push(item.value)
   }
   const data=new Uint8Array(size);let pos=0;
   for(const chunk of chunks){data.set(chunk,pos);pos+=chunk.byteLength}
   form=await new Response(data,{headers:{'Content-Type':req.headers.get('content-type')||''}}).formData()
  }else form=await req.formData()
 }catch{return fail('请检查上传内容')}
 const field=(key:string)=>String(form.get(key)??'').trim();
 const action=field('action'),id=field('id');
 if(action==='guest')return guestReport(req,form,now);
 if(!auth)return fail('请先登录 ChatGPT',401);
 const owner=auth.userId;
 if(action==='saveDive'||action==='forgetDive'){
  const result=action==='saveDive'
    ?await db.prepare('INSERT OR IGNORE INTO saved_dives (owner,'+diveCols+') SELECT owner,'+diveCols+' FROM reports WHERE id=? AND owner=? AND guest=0').bind(id,owner).run()
    :await db.prepare('DELETE FROM saved_dives WHERE id=? AND owner=?').bind(id,owner).run();
  return result.meta.changes?out({ok:true}):fail('记录不存在或已处理 · No change',409)
 }
 if(action==='approve'||action==='reject'){
  const result=await db.prepare(`UPDATE reports SET hidden=?,reviewer=?,reviewed=? WHERE id=? AND guest=1 AND hidden=2 AND created>?
   AND (SELECT COUNT(*) FROM reports WHERE reviewer=? AND reviewed>?)<30`).bind(action==='approve'?0:1,owner,now,id,now-day,owner,now-hour).run();
  return result.meta.changes?out({ok:true}):fail('已处理、已过期或审核过于频繁 · Already reviewed, expired or rate limited',409)
 }
 if(action==='remove'||action==='flag'){
  const row=await db.prepare('SELECT owner,photos FROM reports WHERE id=? AND hidden<>2').bind(id).first<{owner:string,photos:number}>();
  if(!row)return fail('这条记录已不存在',404);
  if(action==='remove'){
   if(row.owner!==owner)return fail('仅发布者可以删除',403);
   await db.prepare('UPDATE reports SET hidden=1 WHERE id=? AND owner=?').bind(id,owner).run();
   if(row.photos)await bucket.delete(Array.from({length:row.photos},(_,i)=>id+'/'+i));
   await db.prepare('DELETE FROM reports WHERE id=? AND owner=?').bind(id,owner).run()
  }else{
   if(row.owner===owner)return fail('请直接管理自己的记录');
   await db.batch([db.prepare('INSERT OR IGNORE INTO flags(report,visitor,created) VALUES (?,?,?)').bind(id,owner,now),
   db.prepare('UPDATE reports SET hidden=1 WHERE id=? AND (SELECT COUNT(*) FROM flags WHERE report=?)>=3').bind(id,id)])
  }
  return out({ok:true})
 }
 if(action==='edit'){
  // Keep observation facts immutable and preserve separate private snapshots.
  const body=field('body'),fish=field('fish');
  if(body.length>800||fish.length>120)return fail('文字过长 · Text too long');
  const result=await db.prepare(`UPDATE reports SET body=?,fish=?
   WHERE id=? AND owner=? AND guest=0 AND hidden=0
   AND (?<>'' OR ?<>'' OR sea<>'' OR visibility IS NOT NULL OR swell IS NOT NULL)`).bind(body,fish,id,owner,body,fish).run();
  return result.meta.changes?out({ok:true}):fail('内容为空或不可编辑 · Empty or unavailable',409)
 }
 if(action!=='publish')return fail('操作不正确');
 const spot=field('spot'),place=regionPin(spot)??places.find(x=>x.id===spot);
 if(!place&&!extra.some(x=>x.id===spot))return fail('请选择地点');
 const lat=place?.lat??Math.round(Number(field('lat'))*100)/100,lon=place?.lon??Math.round(Number(field('lon'))*100)/100;
 if(!(lat>27&&lat<37&&lon> -124&&lon< -114))return fail('请在地图标注该潜点的大致位置');
 const nickname=field('nickname'),body=field('body'),fish=field('fish'),sea=field('sea'),activity=field('activity'),observed=Number(field('observed'));
 if(!nickname||nickname.length>30||fish.length>120||body.length>800||!['水肺','自由潜','浮潜','渔猎','钓鱼','冲浪','岸边观察'].includes(activity)||!['','平静','小浪','中浪','大浪','涌动强'].includes(sea))return fail('请核对昵称、活动及长度');
 if(!(Number.isSafeInteger(observed)&&observed>=now-7*24*hour&&observed<=now))return fail('仅接受过去 7 天内的观察');
 const amount=(name:string)=>field(name)===''?null:Number(field(name));
 const visibility=amount('visibility'),swell=amount('swell');
 if((visibility!==null&&!(visibility>=0&&visibility<=100))||(swell!==null&&!(swell>=0&&swell<=30)))return fail('能见度或浪高超出范围');
 const details=observationDetails(form.get('details'),visibility);
 if(details===null)return fail('请核对观察详情 · Check observation details');
 if(visibility===null&&swell===null&&!body&&!fish&&!sea)return fail('请填写至少一项现场信息');
 const limit=await db.prepare('SELECT COUNT(*) AS n,MAX(created) AS last FROM reports WHERE owner=? AND created>?').bind(owner,now-hour).first<{n:number,last:number}>();
 if(limit&&(limit.n>=12||limit.last>now-10000))return fail('发布太频繁，请稍后再试',429);
 const files=form.getAll('photo'),images:Uint8Array[]=[];
 if(files.length>3)return fail('每帖最多 3 张照片');
 try{
 for(const f of files){
  if(typeof f==='string'||f.type!=='image/jpeg'||f.size>1500000)throw Error();
  images.push(sanitize(new Uint8Array(await f.arrayBuffer())))
 }
 }catch{return fail('照片格式不支持，请换一张 JPEG 或 PNG 再试')}
 const uid=crypto.randomUUID(),keys=images.map((_,i)=>uid+'/'+i);
 try{
  for(let i=0;i<images.length;i++)await bucket.put(keys[i],images[i],{httpMetadata:{contentType:'image/jpeg'}});
  await db.prepare('INSERT INTO reports(id,owner,nickname,spot,lat,lon,created,observed,activity,visibility,swell,sea,fish,body,photos,details) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(uid,owner,nickname,spot,lat,lon,now,observed,activity,visibility,swell,sea,fish,body,images.length,details).run()
 }catch{
  if(keys.length)await bucket.delete(keys);
  return fail('暂时无法发布，请重试',503)
 }
 return out({ok:true,id:uid},201)
}
