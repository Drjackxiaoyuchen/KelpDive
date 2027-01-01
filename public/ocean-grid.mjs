import {together,saved,persist,requestSource} from './meteo-cache.mjs';
// Public ocean grid. Queries contain fixed ocean cells, never a visitor's GPS location.
const SMOC = {source:'Open-Meteo · Météo-France SMOC', url:'https://open-meteo.com/en/docs/marine-weather-api',
  kind:'model', km:8, depth:null, dLat:1/12, dLon:1/12};
const HOUR=3600000, finite=Number.isFinite;
const iso = secs => new Date(secs*1000).toISOString().replace('.000Z','Z');
function check(ok){if(!ok)throw new Error('Invalid ocean grid')}

async function read(url, ms) {
  const ac=new AbortController(), timer=setTimeout(()=>ac.abort(),ms);
  try {
    const res=await requestSource(url,{credentials:'omit',signal:ac.signal});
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
// Fixed overlapping tiles keep the native spacing and time series intact.
// A selected coastal site determines the tile. The server retains the full grid.
const tiles={
  sd:[391,398,-1415,-1406],
  oc:[397,404,-1425,-1408],
  la:[400,407,-1425,-1416],
  all:[391,407,-1425,-1406]
};
async function readTile(tile){
  const [south,north,west,east]=tiles[tile];
  const cells=[],jobs=[],combined=new Map();
  for(let y=south;y<=north;y++)for(let x=west;x<=Math.min(east,y>=405?-1420:y>=402?-1410:-1406);x++)cells.push([y,x]);
  // Keep the OC coast in the first request if the offshore batch fails.
  if(tile==='oc')cells.sort((a,b)=>b[1]-a[1]);
  for(let i=0;i<cells.length;i+=85)jobs.push(batch(cells.slice(i,i+85)));
  // Only combine valid batches from the same model and exact UTC timestamp.
  const results=await Promise.allSettled(jobs);
  for(const part of results){
    if(part.status!=='fulfilled')continue;
    for(const [ts,pts] of part.value){
      if(!combined.has(ts))combined.set(ts,[]);
      combined.get(ts).push(...pts);
    }
  }
  const frames=[...combined].sort(([a],[b])=>a-b).map(([ts,points])=>({time:iso(ts),points}));
  return {frames,complete:results.every(r=>r.status==='fulfilled'&&r.value.size>0)};
}
async function loadModel(){
  return (await readTile('all')).frames;
}

function usable(record,model){
  const now=Date.now();
  const frames=(record?.frames||[]).filter(f=>{
    const age=now-Date.parse(f.time);
    return f.points.length&&age>=0&&(model?age<12*HOUR:age<=16*HOUR);
  }).slice(-12);
  return frames.length&&now-Date.parse(frames.at(-1).time)<=4*HOUR?frames:[];
}

export function directModel(target){
 const tile=!target?'all':target.lat<33.1?'sd':target.lon<-118.1?'la':'oc';
 const key='smoc:'+tile;
 return together(key,()=>directTile(tile,key));
}
async function directTile(tile,key){
 try{
  const item=saved(key,600000);
  if(item){
   const frames=usable(item,true);
   if(frames.length&&frames.every(f=>new Date(f.time).toISOString().replace('.000Z','Z')===f.time&&
    f.points.length<=340&&f.points.every(p=>Array.isArray(p)&&p.length===4&&p.every(finite)&&p[0]>=32&&p[0]<=34&&p[1]>=-119&&p[1]<=-117&&Math.hypot(p[2],p[3])<10))){
     return {...SMOC,frames,cached:true,error:null,fetchedAt:item.at}
   }
  }
 }catch{}
 const tileData=await readTile(tile);
 const frames=usable(tileData,true);
 const at=Date.now();
 if(frames.length&&tileData.complete)persist(key,{frames,at});
 return frames.length?{...SMOC,frames,cached:false,error:null,fetchedAt:at}:null
}
export {SMOC,loadModel,usable,read};
