import samples from '../public/sampling.json'
import {notices} from './notices.mjs'
import {currents} from './current4.mjs'
import {conditions,stations,passage,planning} from '../public/weather4.mjs'
import {feeds} from './feeds4.mjs'
import places from './places.json'
import {importLatest} from './ocArchive.mjs'
import {archive,visibility} from './history.mjs'
export function sea(req,path,db,ctx){
 if(path==='/api/visibility'){
  if(req.method==='GET'&&ctx&&!new URL(req.url).search)
   ctx.waitUntil(importLatest(db).catch(()=>console.warn('OC outlook unavailable')))
  return visibility(req,db)
 }
 const ref=path.startsWith('/api/plan/')&&Object.hasOwn(samples,path.slice(10))?samples[path.slice(10)]:null;
 const spot=places.find(x=>!x.guideOnly&&path==='/api/conditions/'+x.id);
 const fn=ref?()=>planning(ref):spot?()=>conditions(spot):({'/api/outlook':notices,'/api/feeds':feeds,'/api/stations':stations,'/api/passage':passage,'/api/currents':()=>currents(req)})[path];
 if(!fn)return null;
 if(req.method!=='GET')return new Response('GET only',{status:405});
 return (async()=>{
  const key=new Request(new URL(path,req.url).href);
  const cached=await caches.default.match(key).catch(()=>null);
  if(cached)return cached;
  const payload=await fn();
  if(ref&&db&&ctx)ctx.waitUntil(archive(db,ref.id,payload).catch(()=>console.warn('Visibility archive skipped',ref.id)));
  if(path==='/api/currents'&&!payload.frames?.length)return Response.json(payload,{headers:{'Cache-Control':'no-store'}});
  const ttl=path==='/api/feeds'?60:120;
  const res=Response.json(payload,{headers:{'Cache-Control':'public, max-age='+ttl}});
  await caches.default.put(key,res.clone()).catch(()=>{});
  return res
 })().catch(()=>Response.json({error:'海况源暂不可用'},{status:503}))
}
