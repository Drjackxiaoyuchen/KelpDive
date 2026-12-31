import {env} from 'cloudflare:workers';
import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../api-local';
import places from '../marine/places.json';
import extra from '../marine/extra.json';
export const dynamic='force-dynamic';
const hour=3600000;
const out=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(error:string,status=400)=>out({error},status);
export async function GET(req:Request){
 const auth=await getChatGPTUser(),query=new URL(req.url).searchParams, db=env.DB!;
 const params:(number|string)[]=[auth?.userId||'',auth?.userId||''];
 let cond='(hidden=0 OR owner=?)';
 const site=query.get('spot');
 if(site){cond+=' AND spot=?';params.push(site)}
 const start=Number(query.get('before')||0);
 if(start>0){cond+=' AND observed<?';params.push(start)}
 const result=await db.prepare('SELECT id,nickname,spot,lat,lon,created,observed,activity,visibility,swell,sea,fish,body,photos,hidden,owner=? AS mine FROM reports WHERE '+cond+' ORDER BY observed DESC, created DESC LIMIT 101').bind(...params).all();
 return out({signedIn:!!auth,login:chatGPTSignInPath('/?compose=1#community'),logout:chatGPTSignOutPath('/#community'),posts:result.results.slice(0,100),more:result.results.length>100})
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
 const auth=await getChatGPTUser();
 if(!auth)return fail('请先登录 ChatGPT',401);
 if(req.headers.get('x-kelp-write')!=='report'||req.headers.get('sec-fetch-site')==='cross-site')return fail('请在站内操作',403);
 const owner=auth.userId,db=env.DB!,bucket=env.BUCKET!,now=Date.now();
 if(Number(req.headers.get('content-length'))>5_000_000)return fail('照片过大，请换一张试试',413);
 let form:FormData;
 try{form=await req.formData()}catch{return fail('请检查上传内容')}
 const field=(key:string)=>String(form.get(key)??'').trim();
 const action=field('action'),id=field('id');
 if(action==='remove'||action==='flag'){
  const row=await db.prepare('SELECT owner,photos FROM reports WHERE id=?').bind(id).first<{owner:string,photos:number}>();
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
 if(action!=='publish')return fail('操作不正确');
 const spot=field('spot'),place=places.find(x=>x.id===spot);
 if(!place&&!extra.some(x=>x.id===spot))return fail('请选择地点');
 const lat=place?.lat??Math.round(Number(field('lat'))*100)/100,lon=place?.lon??Math.round(Number(field('lon'))*100)/100;
 if(!(lat>27&&lat<37&&lon> -124&&lon< -114))return fail('请在地图标注该潜点的大致位置');
 const nickname=field('nickname'),body=field('body'),fish=field('fish'),sea=field('sea'),activity=field('activity'),observed=Number(field('observed'));
 if(!nickname||nickname.length>30||fish.length>120||body.length>800||!['水肺','自由潜','浮潜','渔猎','钓鱼','冲浪','岸边观察'].includes(activity)||!['','平静','小浪','中浪','大浪','涌动强'].includes(sea))return fail('请核对昵称、活动及长度');
 if(!(observed>=now-7*24*hour&&observed<=now+60000))return fail('仅接受过去 7 天内的观察');
 const amount=(name:string)=>field(name)===''?null:Number(field(name));
 const visibility=amount('visibility'),swell=amount('swell');
 if((visibility!==null&&!(visibility>=0&&visibility<=100))||(swell!==null&&!(swell>=0&&swell<=30)))return fail('能见度或浪高超出范围');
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
  await db.prepare('INSERT INTO reports(id,owner,nickname,spot,lat,lon,created,observed,activity,visibility,swell,sea,fish,body,photos) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(uid,owner,nickname,spot,lat,lon,now,observed,activity,visibility,swell,sea,fish,body,images.length).run()
 }catch{
  if(keys.length)await bucket.delete(keys);
  return fail('暂时无法发布，请重试',503)
 }
 return out({ok:true,id:uid},201)
}
