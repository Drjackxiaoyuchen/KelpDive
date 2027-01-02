import {env} from 'cloudflare:workers';
import {getChatGPTUser,chatGPTSignInPath} from '../api-local';
import places from '../marine/places.json';
import extra from '../marine/extra.json';

export const dynamic='force-dynamic';
const spots=new Set([...places,...extra].map(p=>p.id));
const week=7*86400000;
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
const fail=(status:number)=>reply({error:status},status);
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const validId=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
type Row={id:string,owner:string,created:number,updated:number,revision:number,details:string,cancelled:number};

export async function POST(req:Request){
 if(req.headers.get('x-kelp-buddy')!=='1'||req.headers.get('origin')!==new URL(req.url).origin)return fail(403);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>2400)return fail(400);
 const b=await req.json<any>().catch(()=>null);
 if(!b||typeof b!=='object'||Array.isArray(b))return fail(400);
 const auth=await getChatGPTUser(req),uid=auth?.userId,db=env.DB!,now=Date.now(),cutoff=now-week;
 const {op,id,revision}=b;
 const view=(r:Row)=>({id:r.id,mine:r.owner===uid,updated:r.updated,revision:r.revision,expires:r.created+week,cancelled:!!r.cancelled,...JSON.parse(r.details)});
 if(op==='mine'){
  if(!uid)return reply({login:chatGPTSignInPath('/#buddy')});
  const rows=await db.prepare('SELECT * FROM buddy_trips WHERE owner=? AND created>? ORDER BY created DESC').bind(uid,cutoff).all<Row>();
  return reply({trips:rows.results.map(view)})
 }
 if(op!=='create'&&(typeof id!=='string'||!validId.test(id)))return fail(400);
 if(op==='read'){
  const row=await db.prepare('SELECT * FROM buddy_trips WHERE id=? AND created>?').bind(id,cutoff).first<Row>();
  return row?reply(view(row)):fail(404)
 }
 if(!uid)return fail(401);
 if(!['create','update','cancel'].includes(op))return fail(400);
 if(op!=='create'&&(!Number.isSafeInteger(revision)||revision<1))return fail(400);
 const {spot,date,at,back,meet,activity}=b;
 let details='';
 if(op!=='cancel'){
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format(now);
  if(!spots.has(spot)||!['水肺','CCR','自由潜','钩线','渔猎'].includes(activity)||
    ![date,at,back,meet].every(x=>typeof x==='string')||!/^\d{4}-\d{2}-\d{2}$/.test(date)||
    !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||
    date<today||Date.parse(date)-Date.parse(today)>6*86400000||
    !clock.test(at)||!clock.test(back)||back<=at||!meet.trim()||meet.length>100||/[\x00-\x1f<>\u202a-\u202e]/.test(meet))return fail(400);
  details=JSON.stringify({spot,date,at,back,meet:meet.trim(),activity})
 }
 if(op==='create'){
  const key=crypto.randomUUID();
  const [,insert]=await db.batch<Row>([
    db.prepare('DELETE FROM buddy_trips WHERE created<=?').bind(cutoff),
    db.prepare('INSERT INTO buddy_trips (id,owner,created,updated,revision,details,cancelled) SELECT ?,?,?,?,1,?,0 WHERE (SELECT COUNT(*) FROM buddy_trips WHERE owner=? AND created>?)<10 RETURNING *')
      .bind(key,uid,now,now,details,uid,now-86400000)
  ]);
  return insert.results[0]?reply(view(insert.results[0]),201):fail(429)
 }
 // Compare-and-swap prevents an old tab from overwriting changes or reopening a cancelled trip.
 const changed=await db.prepare('UPDATE buddy_trips SET updated=?,revision=revision+1,cancelled=?,details=COALESCE(?,details) WHERE id=? AND owner=? AND revision=? AND created>? AND cancelled=0 RETURNING *')
  .bind(now,op==='cancel'?1:0,details||'{}',id,uid,revision,cutoff).first<Row>();
 return changed?reply(view(changed)):fail(409)
}
