// Independent of the page and of submitted reports. Keep grades in step with
// public/clarity.js via the browser parity test in tests/optics.test.mjs.
import places from './places.json' with {type:'json'}
import sampling from '../public/sampling.json' with {type:'json'}

const base='https://wmts.marine.copernicus.eu/teroWmts'
const layers={
 kd:'GLOBAL_ANALYSISFORECAST_BGC_001_028/cmems_mod_glo_bgc-optics_anfc_0.25deg_P1D-m_202311',
 ZSD:'OCEANCOLOUR_GLO_BGC_L4_NRT_009_102/cmems_obs-oc_glo_bgc-transp_nrt_l4-gapfree-multi-4km_P1D_202311'
}
const hour=3600000, day=24*hour
const date=ms=>new Date(ms).toISOString().slice(0,10)
const num=Number.isFinite
const clamp=x=>Math.min(1,Math.max(0,x))
const cache=new Map()

// Cache only resolved public data. A Worker must not share request-bound I/O.
async function read(url,parse,signal){
 const hit=cache.get(url)
 if(hit&&Date.now()<hit.until)return hit.value
 let value=null
 try{
  const response=await fetch(url,{signal,redirect:'manual',credentials:'omit'})
  if(response.ok){
   const body=await response.text()
   if(body.length<=1000000)value=parse(body)
  }
 }catch{}
 if(cache.size>=128)cache.delete(cache.keys().next().value)
 cache.set(url,{value,until:Date.now()+(value?1800000:90000)})
 return value
}
function range(type,signal){
 return read(base+'/'+layers[type]+'?request=GetCapabilities&service=WMTS',xml=>{
  const layer=xml.split('/'+type+'</ows:Identifier>')[1]?.split('</Layer>')[0]
  const match=layer?.split('>time</ows:Identifier>')[1]?.match(/<Value>(\d{4}-\d\d-\d\d)T[^/]+\/(\d{4}-\d\d-\d\d)T[^/]+\/P1D<\/Value>/)
  if(!match||date(Date.parse(match[1]))!==match[1]||date(Date.parse(match[2]))!==match[2]||match[1]>match[2])return null
  return {start:match[1],end:match[2]}
 },signal)
}
function distance(a,b){
 const r=Math.PI/180
 return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lon-b.lon)*r/2)**2)))
}
function cells({lat,lon},sat){
 if(sat){
  const round=x=>(Math.round(24*x-.5)+.5)/24
  return [[lat,lon],[lat-.026,lon-.027],[lat-.015,lon-.051]].map(([y,x])=>({lat:round(y),lon:round(x)}))
 }
 if(lat>=33.4&&lat<=33.61&&lon>=-117.94&&lon<=-117.68)return [{lat:33.5,lon:-118},{lat:33.25,lon:-117.75}]
 const y=Math.round(4*lat)/4,x=Math.round(4*lon)/4
 return [{lat:y,lon:x},{lat:y,lon:x-.25},{lat:y-.25,lon:x-.25}]
}
async function sample(site,type,key,signal){
 const sat=type==='ZSD',limit=sat?7:33
 for(const cell of cells(site,sat)){
  if(signal.aborted||distance(site,cell)>limit)continue
  const x=Math.floor((cell.lon+180)/360*262144),y=Math.floor((1-Math.asinh(Math.tan(cell.lat*Math.PI/180))/Math.PI)*131072)
  const url=base+'?service=WMTS&request=GetFeatureInfo&layer='+layers[type]+'/'+type+
   '&tilematrixset=EPSG:3857&tilematrix=10&tilerow='+(y>>8)+'&tilecol='+(x>>8)+'&i='+x%256+'&j='+y%256+
   '&INFOFORMAT=application/json'+(sat?'':'&elevation=-0.4940253794193268')+'&time='+key+'T00:00:00Z'
  const p=await read(url,body=>{
   const v=JSON.parse(body)?.features?.[0]?.properties
   if(v?.datasetId!==layers[type]||v.variableId!==type||v.units!==(sat?'m':'m-1')||!num(v.value)||v.value<=0||v.value>(sat?100:5))return null
   if(!num(v.lat)||!num(v.lon)||Math.abs(v.lat)>90||Math.abs(v.lon)>180||distance(v,cell)>1)return null
   return {day:key,value:v.value,lat:v.lat,lon:v.lon,fetchedAt:Date.now()}
  },signal)
  if(p&&distance(p,site)<=limit)return {...p,km:distance(p,site)}
 }
 return null
}
async function optics(site,targets,now){
 const signal=AbortSignal.timeout(6000)
 const kd=new Map()
 const [,sat]=await Promise.all([
  range('kd',signal).then(async dates=>{
   if(!dates)return
   const days=[...new Set(targets.map(row=>date(row.target)))]
   await Promise.all(days.filter(key=>key>=dates.start&&key<=dates.end).map(async key=>{
    kd.set(key,await sample(site,'kd',key,signal))
   }))
  }),
  range('ZSD',signal).then(dates=>{
   if(dates&&dates.end<=date(now)&&dates.end>=date(now-3*day))return sample(site,'ZSD',dates.end,signal)
   return null
  })
 ])
 return {kd,sat}
}
function timeline(rows){
 if(!Array.isArray(rows)||rows.length>400)return null
 const index=new Map()
 for(const row of rows){
  if(typeof row?.time!=='string')return null
  const ms=Date.parse(row.time)
  if(!num(ms)||ms%hour!==0||index.has(ms)||!row.time.endsWith('Z'))return null
  index.set(ms,row)
 }
 return index
}
export async function forecastRows(id,plan,nowMs=Date.now()){
 const site=places.find(p=>p.id===id&&p.county==='OC')
 if(!site||sampling[id]?.kind!=='site'||plan?.site!==id||!Number.isSafeInteger(nowMs))return []
 for(const time of [plan.time,plan.fetched?.weather,plan.fetched?.marine]){
  const age=nowMs-Date.parse(time)
  if(!(age>=0&&age<1800000))return []
 }
 const air=timeline(plan.weather?.hourly),sea=timeline(plan.marine?.hourly)
 if(!air||!sea)return []
 const candidates=[]
 for(let target=Math.floor(nowMs/hour)*hour+hour;target<=nowMs+36*hour;target+=hour){
  const waves=Array.from({length:9},(_,i)=>sea.get(target+(2-i)*hour)?.wave)
  const precip=Array.from({length:26},(_,i)=>air.get(target+(2-i)*hour)?.precip)
  if(!waves.every(v=>num(v)&&v>=0)||!precip.every(v=>num(v)&&v>=0))continue
  const {wave,sst}=sea.get(target),{wind}=air.get(target)
  candidates.push({target,wave,wind:num(wind)&&wind>=0?wind:null,sst:num(sst)?sst:null,
   waveMax:Math.max(...waves),rain:precip.reduce((a,b)=>a+b,0)})
 }
 if(!candidates.length)return []
 const {kd,sat}=await optics(site,candidates,nowMs)
 const rows=[]
 for(const {target,wave,wind,sst,waveMax,rain} of candidates){
  const model=kd.get(date(target))||null
  const local=sat&&sat.day>=date(target-3*day)?sat:null
  if(!model&&!local)continue
  const k=model?clamp((.15-model.value)/.11):null,z=local?clamp((local.value-4)/16):null
  const prior=model&&local?k*.45+z*.55:model?k:z
  const score=clamp(prior-.45*clamp((waveMax-.45)/1.05)-.35*clamp(rain/10))
  const inputs={kd:model,sat:local,waveMax,rain,weatherAt:plan.fetched.weather,marineAt:plan.fetched.marine}
  rows.push({target,score,grade:score<.34?0:score<.67?1:2,wave,wind,sst,limited:!local||!model,inputs})
 }
 return rows
}
