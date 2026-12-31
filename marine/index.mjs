import {notices} from './notices.mjs'
import {currents} from './current4.mjs'
import {conditions,stations,passage} from '../public/weather4.mjs'
import {feeds} from './feeds4.mjs'
import places from './places.json'
export function sea(req,path){
 const spot=places.find(x=>!x.guideOnly&&path==='/api/conditions/'+x.id);
 const fn=spot?()=>conditions(spot):({'/api/outlook':notices,'/api/feeds':feeds,'/api/stations':stations,'/api/passage':passage,'/api/currents':()=>currents(req)})[path];
 if(!fn)return null;
 if(req.method!=='GET')return new Response('GET only',{status:405});
 return (async()=>{
  const key=new Request(new URL(path,req.url).href);
  const cached=await caches.default.match(key).catch(()=>null);
  if(cached)return cached;
  const payload=await fn();
  const ttl=path==='/api/feeds'?60:120;
  const res=Response.json(payload,{headers:{'Cache-Control':'public, max-age='+ttl}});
  await caches.default.put(key,res.clone()).catch(()=>{});
  return res
 })().catch(()=>Response.json({error:'海况源暂不可用'},{status:503}))
}
