// Hourly, real UTC observations from NDBC. SMOC is an explicitly labelled fallback.
// East/north vector components in m/s, lat/lon in degrees. No user location is sent.
const BASE = 'https://dods.ndbc.noaa.gov/thredds/dodsC/hfradar_uswc_6km';
const RADAR = {source:'NOAA NDBC · HF Radar', url:BASE+'.html', kind:'observation',
  km:6, depth:2.4, dLat:0.05394, dLon:0.062465};
const SMOC = {source:'Open-Meteo · Météo-France SMOC', url:'https://open-meteo.com/en/docs/marine-weather-api',
  kind:'model', km:8, depth:null, dLat:1/12, dLon:1/12};
const HOUR=3600000, finite=Number.isFinite;
const iso = secs => new Date(secs*1000).toISOString().replace('.000Z','Z');
function check(ok){if(!ok)throw new Error('Invalid ocean grid')}

async function read(url, ms) {
  const ac=new AbortController(), timer=setTimeout(()=>ac.abort(),ms);
  try {
    const res=await fetch(url,{headers:{'User-Agent':'KelpDive/4 (SoCal ocean dashboard)'},signal:ac.signal});
    if(!res.ok||!res.body||Number(res.headers.get('content-length'))>1048576) {
      await res.body?.cancel(); throw new Error('Ocean source unavailable');
    }
    const reader=res.body.getReader(), decoder=new TextDecoder();
    let length=0, text='';
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>1048576){await reader.cancel();throw new Error('Grid too large')}
      text+=decoder.decode(value,{stream:true});
    }
    return text+decoder.decode();
  } finally { clearTimeout(timer) }
}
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
async function batch(coords){
  const axis=j=>coords.map(p=>(p[j]/12).toFixed(5)).join(',');
  const url='https://marine-api.open-meteo.com/v1/marine?latitude='+axis(0)+'&longitude='+axis(1)+
    '&cell_selection=nearest&hourly=ocean_current_velocity,ocean_current_direction&forecast_hours=3&past_hours=11&timeformat=unixtime&wind_speed_unit=ms&models=meteofrance_currents';
  const data=JSON.parse(await read(url,4800));
  check(Array.isArray(data)&&data.length===coords.length);
  const map=new Map();
  for(let i=0;i<data.length;i++){
    const {latitude:y,longitude:x,hourly:h,hourly_units:u,utc_offset_seconds:offset}=data[i];
    check(u.time==='unixtime'&&u.ocean_current_velocity==='m/s'&&u.ocean_current_direction==='°'&&offset===0);
    if(!finite(y)||!finite(x)||Math.abs(y*12-coords[i][0])>.01||Math.abs(x*12-coords[i][1])>.01)continue;
    check(h.time.length<=16&&h.time.length===h.ocean_current_velocity.length&&h.time.length===h.ocean_current_direction.length);
    for(let k=0;k<h.time.length;k++){
      const ts=h.time[k],vel=h.ocean_current_velocity[k],deg=h.ocean_current_direction[k];
      if(!Number.isSafeInteger(ts)||!finite(vel)||!finite(deg)||vel<0||vel>=10||deg<0||deg>360)continue;
      if(ts*1000>Date.now()+3*HOUR||ts*1000<=Date.now()-12*HOUR)continue;
      const a=deg*Math.PI/180; // direction TO, clockwise from north
      if(!map.has(ts))map.set(ts,[]);
      map.get(ts).push([y,x,+(Math.sin(a)*vel).toFixed(5),+(Math.cos(a)*vel).toFixed(5)]);
    }
  }
  return map;
}
async function loadModel(){
  const cells=[],jobs=[],combined=new Map();
  for(let y=391;y<408;y++)for(let x=-1425;x<=(y>=405?-1420:y>=402?-1410:-1406);x++)cells.push([y,x]);
  for(let i=0;i<cells.length;i+=85)jobs.push(batch(cells.slice(i,i+85)));
  // Only combine valid batches from the same model and exact UTC timestamp.
  for(const part of await Promise.allSettled(jobs)){
    if(part.status!=='fulfilled')continue;
    for(const [ts,pts] of part.value){
      if(!combined.has(ts))combined.set(ts,[]);
      combined.get(ts).push(...pts);
    }
  }
  return [...combined].sort(([a],[b])=>a-b).map(([ts,points])=>({time:iso(ts),points}));
}

const memory=Object.create(null);
function usable(record,model){
  const now=Date.now();
  const frames=(record?.frames||[]).filter(f=>{
    const age=now-Date.parse(f.time);
    return f.points.length&&age>=0&&(model?age<12*HOUR:age<=16*HOUR);
  }).slice(-12);
  return frames.length&&now-Date.parse(frames.at(-1).time)<=4*HOUR?frames:[];
}
// Keep only plain data between invocations, never a request, response or unresolved I/O.
async function field(origin,meta,fetchData){
  const model=meta===SMOC, key=meta.kind;
  const cache=globalThis.caches?.default;
  const url=origin+'/__kelpdive_cache/ocean-v4-'+key;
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
    rec={frames:hit?frames:fresh,failed:hit,next:Date.now()+(model?2*HOUR:hit?90000:600000)};
    memory[key]=rec;
    if(cache){
      try{
        await cache.put(url,Response.json(rec,{headers:{'Cache-Control':'public, max-age='+(model?7200:14400)}}));
      }catch{/* Cache availability must not determine source availability. */}
    }
    frames=usable(rec,model);
  }
  return frames.length?{...meta,frames,error:null,cached:hit}:null;
}
export async function currents(request){
  const origin=new URL(request?.url||BASE).origin;
  return await field(origin,RADAR,loadRadar) || await field(origin,SMOC,loadModel) ||
    {...RADAR,frames:[],error:'雷达与备用海流模型暂无可用数据',cached:false};
}
