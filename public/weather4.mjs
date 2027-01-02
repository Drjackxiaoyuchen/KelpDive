import {together,saved,persist,requestSource} from './meteo-cache.mjs';
// SoCal public marine sources. All output times UTC. Wind m/s, heights m,
// pressure hPa, temperatures °C, precipitation mm, periods s, directions FROM.
const BUOYS={
  46221:'Santa Monica Bay',46222:'San Pedro',46224:'Oceanside Offshore',
  46225:'Torrey Pines Outer',46253:'San Pedro South',46254:'Scripps Nearshore',
  46256:'Long Beach Channel',46258:'Mission Bay West',46266:'Del Mar Nearshore',
  46268:'Topanga Nearshore',46273:'Torrey Pines Inner',46274:'Leucadia Nearshore',
  46275:'Red Beach Nearshore',46277:'Green Beach Offshore',46285:'Capistrano Beach Nearshore'
};
const TIDES=[
  ['9410840','Santa Monica Pier',34.0083,-118.5],
  ['9410660','Los Angeles Outer Harbor',33.72,-118.272],
  ['9410580','Newport Bay Entrance',33.6033,-117.883],
  ['9410230','La Jolla',32.866889,-117.257139]
];
const AIR={air:'temperature_2m',wind:'wind_speed_10m',dir:'wind_direction_10m',
  code:'weather_code',gust:'wind_gusts_10m',precip:'precipitation',cloud:'cloud_cover',
  pressure:'pressure_msl',rh:'relative_humidity_2m',airvis:'visibility'};
const SEA={wave:'wave_height',period:'wave_peak_period',dir:'wave_direction'};
const SWELL={swell:'swell_wave_height',swellPeriod:'swell_wave_period',swellDir:'swell_wave_direction'};
const REGIONS={
  OC:['SGX','Orange County Coastal Areas-'], SD:['SGX','San Diego County Coastal Areas-'],
  LA:['LOX','Los Angeles County Beaches-']
};
const ZONES={LOX:['PZZ650','PZZ655','PZZ676','PZZ673'],SGX:['PZZ740','PZZ745']};
const NDBC='https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt';
const METAR='https://aviationweather.gov/api/data/metar?ids=KSNA,KSLI,KCRQ,KNFG,KLGB,KTOA,KSMO,KOKB,KSAN&format=json';
const product=(type,office)=>'https://api.weather.gov/products/types/'+type+'/locations/'+office+'/latest';
const H=3600000,DAY=24*H;
const iso=ms=>new Date(ms).toISOString().slice(0,19)+'Z';
const round1=n=>Math.round(n*10)/10;
const fresh=(t,now,duration)=>0<=now-t&&now-t<=duration;
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9]+$/.test(x);
function stamp(val) {
  if(typeof val!=='string'||!/^20\d\d-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d)?Z?$/.test(val))throw Error('UTC date');
  const str=val.replace(' ','T').replace(/Z$/,'');
  const result=iso(Date.parse(str+'Z'));
  if(!result.startsWith(str))throw Error('invalid date');
  return result;
}
function number(x) {
  if(typeof x==='number')return Number.isFinite(x)?x:null;
  if(typeof x!=='string'||!x.trim())return null;
  return Number.isFinite(+x)?+x:null;
}
function km(site,lat,lon) {
  const rad=Math.PI/180, a=site.lat*rad, b=lat*rad;
  const h=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin((site.lon-lon)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(h));
}
const bay=site=>site.lat>=33.77&&site.lon<=-118.36;
const cache=new Map();
async function source(url,ttl,parse,timeout){
  const now=Date.now(),model=/^https:\/\/(?:marine-)?api\.open-meteo\.com\//.test(url);
  const hit=cache.get(url);
  const row=hit&&now>=hit.at&&now<hit.until?hit:model?saved(url,ttl*1000):null;
  if(row){
    try{
      const value=parse(row.raw);
      if(!model||value!=null)return {value,at:iso(row.at)};
    }catch{} // Recheck persisted model payloads before use.
  }
  const fresh=await together(url,()=>download(url,timeout));
  const value=parse(fresh.raw);
  if(!model||value!=null){
    for(const [k,entry] of cache)if(entry.until<=now)cache.delete(k);
    if(cache.size>=128)cache.delete(cache.keys().next().value);
    cache.set(url,{...fresh,until:fresh.at+ttl*1000});
    if(model)persist(url,fresh);
  }
  return {value,at:iso(fresh.at)};
}
async function read(url,ttl){
  return (await source(url,ttl,r=>r)).value;
}
async function download(url,timeout=typeof document==='undefined'?4500:8000) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    const response=await requestSource(url,{
      signal:controller.signal,
      headers:typeof document==='undefined'?{'User-Agent':'KelpDive/4.0 (Southern California marine dashboard)'}:{},credentials:'omit'
    });
    if(!response.ok)throw Error('upstream '+response.status);
    const raw=await response.text();
    if(!raw||raw.length>2000000)throw Error('upstream body');
    const value=url===NDBC?ndbc(raw):JSON.parse(raw);
    if(value==null||value.error)throw Error('invalid data');
    return {at:Date.now(),raw:value};
  }catch(e){
    if(controller.signal.aborted||e?.name==='AbortError'||e?.name==='TimeoutError')throw Error('timeout');
    throw e;
  }finally{clearTimeout(timer)}
}
// Read NDBC by field name. Filter before object allocation to keep the CPU
// cost low on the national feed. The catalog buoy search is a separate filter.
function ndbc(text){
  const lines=text.split('\n'),names=lines[0].trim().replace(/^#/,'').split(/\s+/);
  const index=Object.fromEntries(names.map((v,i)=>[v,i]));
  if(['STN','LAT','LON','YYYY','MM','DD','hh','mm'].some(k=>index[k]==null))throw Error('NDBC header');
  const records=[];
  for(let i=2;i<lines.length;i++){
    const p=lines[i].trim().split(/\s+/);
    if(p.length!==names.length)continue;
    const lat=number(p[index.LAT]),lon=number(p[index.LON]),id=p[index.STN];
    if(lat==null||lon==null||!validId(id))continue;
    const named=Object.hasOwn(BUOYS,id);
    if(!named&&!(lat>=31.0&&lat<=38.5&&lon>=-124.5&&lon<=-117))continue;
    const raw=['YYYY','MM','DD','hh','mm'].map(k=>Number(p[index[k]]));
    const [yr,mo,d,h,m]=raw;
    const ms=Date.UTC(yr,mo-1,d,h,m);
    if(!Number.isFinite(ms)||yr<2000||mo<1||mo>12||d<1||h<0||m<0||m>59||h>23||new Date(ms).getUTCDate()!==d)continue;
    const n=k=>number(p[index[k]]);
    records.push({id,lat,lon,name:named?BUOYS[id]:'NDBC '+id,time:iso(ms),
      url:'https://www.ndbc.noaa.gov/station_page.php?station='+id,src:'NDBC',
      wind:n('WSPD'),gust:n('GST'),dir:n('WDIR'),wave:n('WVHT'),period:n('DPD'),waveDir:n('MWD'),water:n('WTMP')});
  }
  return records;
}
function buoy(records,site,now){
  let best=null,limit=40;
  for(const r of records){
    if(!Object.hasOwn(BUOYS,r.id)||bay(site)!==['46221','46268'].includes(r.id))continue;
    const d=km(site,r.lat,r.lon);
    if(d>=limit||r.wave==null||!fresh(Date.parse(r.time),now,2*H))continue;
    limit=d;
    const {id,name,time,url,wave,water,period,waveDir:dir}=r;
    best={id,name,time,url,wave,water,period,dir,km:round1(d)};
  }
  return best;
}
export async function stations(){
  const [sea,land]=await Promise.all([read(NDBC,300).catch(()=>[]),read(METAR,300).catch(()=>[])]);
  const result=new Map(),now=Date.now();
  function add(x){
    if(!(x.lat>=32.43&&x.lat<=34.31&&x.lon>=-119.35&&x.lon<=-117)||!fresh(Date.parse(x.time),now,2*H))return;
    if(x.wind==null&&x.wave==null)return;
    if(!result.has(x.id)||result.get(x.id).time<x.time)result.set(x.id,x);
  }
  for(const row of sea)add(row);
  for(const r of Array.isArray(land)?land:[]){
    const id=r?.icaoId,t=number(r?.obsTime)*1000;
    if(!validId(id)||!fresh(t,now,2*H)||typeof r.name!=='string')continue;
    const knots=x=>number(x)==null?null:number(x)*.514444;
    add({id,lat:number(r.lat),lon:number(r.lon),name:r.name.split(',')[0],src:'METAR',
      wind:knots(r.wspd),gust:knots(r.wgst),dir:Number.isFinite(r.wdir)?r.wdir:null,
      url:'https://aviationweather.gov/data/metar/?id='+id,time:iso(t)});
  }
  return Array.from(result.values());
}
function point(row,fields,i) {
  const val=k=>i===undefined?row[k]:row[k]?.[i];
  const p={time:stamp(val('time'))};
  for(const key in fields)p[key]=number(val(fields[key]));
  return p;
}
function hours(raw,fields){
  if(raw.utc_offset_seconds!==0)throw Error('non-UTC model');
  return raw.hourly.time.map((_,i)=>point(raw.hourly,fields,i));
}
function model(raw,site,now,marine) {
  const hourly=hours(raw,marine?SEA:AIR),key=marine?'wave':'air';
  const start=iso(now),end=iso(now+2*H);
  if(!hourly.some(p=>p[key]!=null&&p.time>=start&&p.time<=end))return null;
  if(!Number.isFinite(raw.latitude)||!Number.isFinite(raw.longitude))return null;
  const result={hourly,km:round1(km(site,raw.latitude,raw.longitude)),
    url:'https://open-meteo.com/en/docs/'+(marine?'marine-weather-api':'gfs-api'),
    name:'Open-Meteo · '+(marine?'ECMWF WAM':'NOAA/NCEP')};
  if(!marine){
    result.current=point(raw.current,AIR);
    if(!fresh(Date.parse(result.current.time),now,H))return null;
  }
  return result;
}
function predictions(raw,hilo,now) {
  const rows=[];
  for(const v of raw.predictions){
    const row={time:stamp(v.t),height:number(v.v)};
    if(hilo){
      if(v.type!=='H'&&v.type!=='L')throw Error('tide type');
      row.type=v.type;
    }
    if(row.height!=null)rows.push(row);
  }
  const at=iso(now);
  return rows.length&&rows[0].time<=at&&rows[rows.length-1].time>at?rows:null;
}

function bulletin(doc,office,maxHours,now){
  const issued=Date.parse(doc.issuanceTime);
  if(doc.issuingOffice!=='K'+office||!(issued<=now&&now-issued<maxHours*H))return null;
  return {issued,text:doc.productText.replace(/\r/g,'')};
}
function surf(doc,county,now) {
  const [office,heading]=REGIONS[county],b=bulletin(doc,office,18,now);
  if(!b)return null;
  const loc=b.text.indexOf(heading);
  if(loc===-1)return null;
  const sections=b.text.slice(loc+heading.length).split('$$')[0].split(/^\.([A-Z ]+)\.{3}/m);
  const timezone={timeZone:'America/Los_Angeles'};
  const fmt=new Intl.DateTimeFormat('en-US',timezone);
  const label=fmt.format(b.issued)===fmt.format(now)?'TODAY':
    new Intl.DateTimeFormat('en-US',{...timezone,weekday:'long'}).format(now).toUpperCase();
  const idx=sections.findIndex((s,i)=>i%2&&(s===label||s.startsWith(label+' THROUGH ')||(label==='TODAY'&&/^THIS (?:MORNING|AFTERNOON|EVENING)(?: THROUGH |$)/.test(s))));
  if(idx<0)return null;
  function field(key) {
    const m=new RegExp(key+String.raw`\.*[ \t]*([^\n]+)`).exec(sections[idx+1]);
    return m?m[1].trim().replace(/\.+$/,''):null;
  }
  const height=field('Surf Height'),risk=field('Rip Current Risk\\*?');
  if(!height||!risk)return null;
  return {time:doc.issuanceTime,height,risk,storm:field('Thunderstorm Potential'),
    notes:Array.from(sections[0].matchAll(/^\.{3}(.+?)\.{3}/gm),m=>m[1]),office};
}
function passageRows(doc,office,now){
  const b=bulletin(doc,office,12,now),out=[];
  if(!b)return out;
  const {issued,text}=b,compact=s=>s.trim().replace(/\s+/g,' ');
  for(const zone of ZONES[office]){
    const m=new RegExp('^'+zone+String.raw`-(\d{2})(\d{2})(\d{2})-[ \t]*\n`,'m').exec(text);
    if(!m||+m[2]>23||+m[3]>59)continue;
    // NWS UGC encodes only day of month and UTC time. Roll forward from
    // the product day through the month/year boundary, at most three days.
    const expiry=new Date(issued);
    expiry.setUTCHours(+m[2],+m[3],0,0);
    for(let i=0;i<3&&expiry.getUTCDate()!==+m[1];i++)expiry.setUTCDate(expiry.getUTCDate()+1);
    if(expiry.getUTCDate()!==+m[1]||now>=+expiry)continue;
    const section=text.slice(m.index+m[0].length).split('$$')[0];
    const parts=section.split(/^\.([A-Z][A-Z ]*)\.\.\./m);
    if(parts.length<3)continue;
    const alerts=Array.from(parts[0].matchAll(/\.\.\.(.+?)\.\.\./gs),x=>compact(x[1])),rows=[];
    for(let i=1;i+1<parts.length&&rows.length<5;i+=2){
      rows.push({label:parts[i],body:compact(parts[i+1]).slice(0,950)});
    }
    out.push({id:zone,time:iso(issued),expires:iso(expiry),alerts,rows});
  }
  return out;
}
export async function passage(){
  const regions=await Promise.all(Object.keys(ZONES).map(async office=>{
    try{return passageRows(await read(product('CWF',office),600),office,Date.now())}
    catch{return []}
  }));
  return regions.flat().filter(r=>Date.parse(r.expires)>Date.now());
}
const params=fields=>new URLSearchParams(fields).toString().replace(/%2C/g,',');
const ymd=t=>iso(t).slice(0,10).replace(/-/g,'');
// Caller supplies only a trusted site from the local catalog.
export async function conditions(site,previous,early){
  const now=Date.now(),[office]=REGIONS[site.county];
  const candidates=bay(site)?TIDES.slice(0,1):TIDES.slice(1);
  const dist=r=>km(site,r[2],r[3]);
  const station=candidates.sort((a,b)=>dist(a)-dist(b))[0];
  const [id,name]=station;
  const tide='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?'+params({
    product:'predictions',begin_date:ymd(now-7*H),end_date:ymd(now-7*H+2*DAY),
    datum:'MLLW',station:id,time_zone:'gmt',units:'metric'
  });
  const coords={latitude:+site.lat.toFixed(4),longitude:+site.lon.toFixed(4),forecast_days:4,past_days:1};
  const air=Object.values(AIR).join(',');
  const weather='https://api.open-meteo.com/v1/gfs?'+params({...coords,hourly:air,current:air,wind_speed_unit:'ms'});
  const marine=(fields,models)=>'https://marine-api.open-meteo.com/v1/marine?'+params({
    ...coords,hourly:Object.values(fields).join(','),models
  });
  const out={errors:{},fetched:{...previous?.fetched},time:iso(now),site:site.id};
  async function run(key,url,ttl,parse){
    try{
      if(previous){
        if(key==='buoy'||key==='surf')return previous[key]??null;
        if(key==='tide'&&previous.tide)return previous.tide.hourly;
        if(key==='extremes'&&previous.tide?.extremes?.length)return previous.tide.extremes;
        if(key==='weather'&&previous.weather)return previous.weather;
        if(key==='marine'&&previous.marine)return previous.marine;
        if(key==='swell'&&previous.marine&&!previous.errors?.swell)return null;
      }
      const {value,at}=await source(url,ttl,parse);
      out.fetched[key]=at;
      if(value==null)out.errors[key]=key==='buoy'?'附近未获取到两小时内的有效浮标浪高':'缺少有效时段的数据';
      return value;
    }catch(e){
      out.errors[key]=e?.message==='timeout'?'数据源响应超时':'数据源暂不可用';
      return null;
    }
  }
  const pending=[
    run('swell',marine(SWELL,'meteofrance_wave'),900,r=>{
      const rows=hours(r,SWELL);
      return rows.some(p=>p.swell!=null)?new Map(rows.map(p=>[p.time,p])):null;
    }),
    run('buoy',NDBC,300,r=>buoy(r,site,now)),
    run('weather',weather,600,r=>model(r,site,now,false)),
    run('marine',marine(SEA,'ecmwf_wam'),900,r=>model(r,site,now,true)),
    run('tide',tide+'&interval=h&format=json',43200,r=>predictions(r,false,now)),
    run('extremes',tide+'&interval=hilo&format=json',43200,r=>predictions(r,true,now)),
    run('surf',product('SRF',office),600,r=>surf(r,site.county,Date.now()))
  ];
  if(early) {
    const [swell,buoy,weather,marine,surf]=await Promise.all([pending[0],pending[1],pending[2],pending[3],pending[6]]);
    if(marine&&swell)for(const p of marine.hourly)Object.assign(p,swell.get(p.time));
    early({...out,buoy,weather,marine,surf,tide:previous?.tide});
  }
  const [swell,obs,wind,sea,heights,extremes,beach]=await Promise.all(pending);
  if(sea&&swell)for(const p of sea.hourly)Object.assign(p,swell.get(p.time));
  if(previous?.errors)for(const key of ['buoy','surf'])if(previous.errors[key])out.errors[key]=previous.errors[key];
  out.tideStation={id,name,url:'https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id='+id};
  out.buoy=obs;
  out.weather=wind;
  out.marine=sea;
  out.surf=beach;
  out.tide=heights?{id,name,km:round1(dist(station)),
    url:'https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id='+id,
    hourly:heights,extremes:extremes||[],cached:false}:null;
  return out;
}

// Visitor guide uses only a regional NWS bulletin, never a clearance to enter.
export async function coastalOutlook(){
  const results=await Promise.all(['SGX','LOX'].map(o=>read(product('SRF',o),300).catch(()=>null)));
  const regions={};
  for(const county of Object.keys(REGIONS)){
    const doc=results[county==='LA'?1:0];
    try{regions[county]=doc?surf(doc,county,Date.now()):null}catch{regions[county]=null}
  }
  return {regions,checked:iso(Date.now())}
}

// Planner: a complete Pacific week including the UTC rollover. A sample is
// a public entrance or a named offshore area, never a navigation coordinate.
const seaWeek={wave:'wave_height',period:'wave_period',dir:'wave_direction',...SWELL,
 flow:'ocean_current_velocity',flowDir:'ocean_current_direction',sst:'sea_surface_temperature'};
// One UTC axis for two regional significant-wave products. The selected model
// grids can differ and neither product represents breaking surf at the entry.
async function wavePair(site,coords){
 if(site.kind!=='site'&&site.kind!=='area')return null;
 const url='https://marine-api.open-meteo.com/v1/marine?'+params({
  ...coords,past_days:1,cell_selection:'sea',hourly:'wave_height',models:'ecmwf_wam,ncep_gfswave016'
 });
 const {value:hourly,at}=await source(url,900,raw=>waveRows(site,raw),2200);
 return hourly?{names:['ECMWF WAM','NOAA GFS Wave'],fetchedAt:at,hourly}:null;
}
function waveRows(site,raw){
 const a='wave_height_ecmwf_wam',b='wave_height_ncep_gfswave016';
 if(!Number.isFinite(raw.latitude)||!Number.isFinite(raw.longitude)||km(site,raw.latitude,raw.longitude)>55)return null;
 if(raw.utc_offset_seconds!==0||raw.hourly_units?.time!=='iso8601')return null;
 const h=raw.hourly;
 if(!Array.isArray(h?.time)||[a,b].some(k=>raw.hourly_units[k]!=='m'||!Array.isArray(h[k])||h[k].length!==h.time.length))return null;
 const hourly=[];
 let prev=-Infinity;
 for(let i=0;i<h.time.length;i++){
  const time=stamp(h.time[i]),ms=Date.parse(time);
  if(ms%H!==0||ms<=prev)return null;
  prev=ms;
  const x=h[a][i],y=h[b][i];
  if(Number.isFinite(x)&&x>=0&&Number.isFinite(y)&&y>=0)hourly.push({time,a:x,b:y});
 }
 // Some coastal land cells return a full run of zeros rather than nulls.
 if(!hourly.some(row=>row.a>0)||!hourly.some(row=>row.b>0))return null;
 return hourly;
}
export async function planning(site,prior={}) {
 const now=Date.now(), lat=+site.lat.toFixed(4),lon=+site.lon.toFixed(4);
 const coords={latitude:lat,longitude:lon,forecast_days:8,wind_speed_unit:'ms'};
 const pointQuery=lat+','+lon;
 const airUrl='https://api.open-meteo.com/v1/forecast?'+params({...coords,past_days:3,hourly:Object.values(AIR).join(',')+',is_day'});
 const seaUrl='https://marine-api.open-meteo.com/v1/marine?'+params({...coords,past_days:1,hourly:Object.values(seaWeek).join(',')});
 const tideUrl='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?'+params({
  product:'predictions',begin_date:ymd(now-DAY),end_date:ymd(now+8*DAY),datum:'MLLW',station:site.tide,time_zone:'gmt',units:'metric',interval:'h',format:'json'
 });
 const alertUrl='https://api.weather.gov/alerts/active?point='+pointQuery;
 const fetched={...prior.fetched};
 const get=(key,url,ttl,parse)=>prior[key] != null?prior[key]:source(url,ttl,parse).then(({at,value})=>{fetched[key]=at;return value}).catch(()=>null);
 function forecast(raw,fields,required) {
  const rows=hours(raw,fields), offset=km(site,raw.latitude,raw.longitude);
  if(!(offset<=55)||!rows.some(r=>number(r[required])!=null&&Date.parse(r.time)>now))return null;
  return {km:round1(offset),grid:[raw.latitude,raw.longitude],hourly:rows};
 }
 const [weather,marine,tide,buoyObs,alerts,compare]=await Promise.all([
  get('weather',airUrl,600,r=>forecast(r,{...AIR,isDay:'is_day'},'wind')),
  get('marine',seaUrl,900,r=>{
   if(r.hourly_units.ocean_current_velocity!=='m/s')throw Error('current units');
   return forecast(r,seaWeek,'wave')
  }),
  site.tide?get('tide',tideUrl,7200,r=>{
   const rows=predictions(r,false,now);if(!rows)return null;
   return {id:site.tide,name:site.tideName||site.tide,hourly:rows,url:'https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id='+site.tide}
  }):null,
  site.buoy?get('buoy',NDBC,240,rows=>{
   const b=rows.find(x=>x.id===String(site.buoy)&&fresh(Date.parse(x.time),now,2*H)&&x.wave!=null);
   return b?{...b,km:round1(km(site,b.lat,b.lon))}:null
  }):null,
  get('alerts',alertUrl,180,r=>r.features.map(x=>x.properties).filter(p=>p.status==='Actual'&&p.messageType!=='Cancel').map(p=>({
   event:p.event,start:p.onset||p.effective,end:p.ends||p.expires,severity:p.severity
  }))),
  fresh(Date.parse(prior.compare?.fetchedAt),now,900000)?prior.compare:wavePair(site,coords).catch(()=>null)
 ]);
 return {site:site.id,time:iso(now),weather,marine,tide,buoy:buoyObs,alerts,alertUrl,fetched,compare};
}
