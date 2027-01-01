import {SMOC,loadModel,usable,read} from '../public/ocean-grid.mjs';
// Hourly, real UTC observations from NDBC. SMOC is an explicitly labelled fallback.
// East/north vector components in m/s, lat/lon in degrees. No user location is sent.
const BASE = 'https://dods.ndbc.noaa.gov/thredds/dodsC/hfradar_uswc_6km';
const RADAR = {source:'NOAA NDBC · HF Radar', url:BASE+'.html', kind:'observation',
  km:6, depth:2.4, dLat:0.05394, dLon:0.062465};
const HOUR=3600000, finite=Number.isFinite;
const iso = secs => new Date(secs*1000).toISOString().replace('.000Z','Z');
function check(ok){if(!ok)throw new Error('Invalid ocean grid')}

function numbers(raw, n, integer) {
  const list=raw.split(','); check(list.length===n);
  return list.map(s=>{
    check(s.trim()!=='' && (integer ? Number.isSafeInteger(+s) : finite(+s)));
    return +s;
  });
}
function component(text,name){
  const axes=['time','lat','lon'].map((k,i)=>{
    const m=text.match(new RegExp('^'+name+'[.]'+k+'\\[(\\d+)\\]\\r?\\n([^\\r\\n]+)','m'));
    check(m && +m[1]>0 && +m[1]<=(i===0?15:32));
    const values=numbers(m[2],+m[1],i===0);
    check(values.every((v,j)=>!j||v>values[j-1]));
    return values;
  });
  const [nt,ny,nx]=axes.map(a=>a.length);
  const label=name+'.'+name+'['+nt+']['+ny+']['+nx+']';
  const start=text.indexOf(label), end=text.indexOf(name+'.time[',start);
  check(start>=0 && end>start);
  const rows=Array(nt*ny);let count=0;
  for(const m of text.slice(start,end).matchAll(/^\[(\d+)\]\[(\d+)\],[ \t]*([^\r\n]+)/gm)){
    const i=+m[1],j=+m[2],index=i*ny+j;
    check(i<nt && j<ny && !rows[index]);
    rows[index]=numbers(m[3],nx,true); count++;
  }
  check(count===rows.length);
  return {axes,rows};
}
async function loadRadar(){
  const dds=await read(BASE+'.dds',4000);
  const last=Number(dds.match(/Int32 time\[time = (\d+)\]/)?.[1])-1;
  check(Number.isSafeInteger(last)&&last>0);
  const slice='%5B'+Math.max(0,last-14)+':'+last+'%5D%5B42:69%5D%5B185:215%5D';
  const text=await read(BASE+'.ascii?u'+slice+',v'+slice,4600);
  const u=component(text,'u'),v=component(text,'v');
  check(JSON.stringify(u.axes)===JSON.stringify(v.axes));
  const [stamps,ys,xs]=u.axes,frames=[];
  check(ys.every(y=>y>=31&&y<=36)&&xs.every(x=>x>=-121&&x<=-115));
  for(let t=0;t<stamps.length;t++){
    const age=Date.now()-1000*stamps[t];
    if(age<0||age>16*HOUR)continue;
    const points=[];
    for(let j=0;j<ys.length;j++){
      const row=t*ys.length+j;
      for(let k=0;k<xs.length;k++){
        const east=u.rows[row][k],north=v.rows[row][k];
        // Packed cm/s. Missing -32767, invalid speed and incomplete pairs are omitted.
        if(east*east+north*north<=101*101)points.push([ys[j],xs[k],east/100,north/100]);
      }
    }
    if(points.length)frames.push({time:iso(stamps[t]),points});
  }
  return frames.slice(-12);
}
const memory=Object.create(null);
// Keep only plain data between invocations, never a request, response or unresolved I/O.
async function field(origin,meta,fetchData){
  const model=meta===SMOC, key=meta.kind;
  const cache=globalThis.caches?.default;
  const url=origin+'/__kelpdive_cache/ocean-v8-'+key;
  let rec=memory[key],hit=true;
  if(cache&&!(rec?.next>Date.now())){
    try{
      const response=await cache.match(url);
      const stored=response&&await response.json();
      if(stored&&(!rec||stored.next>rec.next))rec=memory[key]=stored;
    }catch{/* Work without edge cache when unavailable. */}
  }
  let frames=usable(rec,model);
  if(!(rec?.next>Date.now())||(!model&&!frames.length&&rec.frames.length&&!rec.failed)){
    let fresh=[];
    try{fresh=await fetchData()}catch{/* Fall back to a still-valid prior observation. */}
    const good=usable({frames:fresh},model);
    hit=!good.length;
    rec={frames:hit?frames:fresh,fetchedAt:hit?rec?.fetchedAt:Date.now(),failed:hit,next:Date.now()+(hit?60000:model?2*HOUR:600000)};
    memory[key]=rec;
    if(cache&&frames.length){
      try{
        await cache.put(url,Response.json(rec,{headers:{'Cache-Control':'public, max-age='+(model?7200:14400)}}));
      }catch{/* Cache availability must not determine source availability. */}
    }
    frames=usable(rec,model);
  }
  return frames.length?{...meta,frames,error:null,cached:hit,fetchedAt:rec.fetchedAt}:null;
}
export async function currents(request){
  const origin=new URL(request?.url||BASE).origin;
  return await field(origin,RADAR,loadRadar) || await field(origin,SMOC,loadModel) ||
    {...RADAR,frames:[],error:'雷达与备用海流模型暂无可用数据',cached:false};
}
