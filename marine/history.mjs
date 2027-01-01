import {forecastRows} from './optics.mjs'

export const pilot=['shaws','divers','crescent','woods','salt','crystal']
const H=3600000,D=24*H
export const version='oc-vis-1'
const la=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'})
const pt=ms=>la.formatToParts(ms).filter(p=>p.type!=='literal').map(p=>p.value)
const sameDay=(a,b)=>pt(a).slice(0,3).join()===pt(b).slice(0,3).join()

// First successful server forecast per site/cycle wins. No browser data or report input.
export async function archive(db,id,plan,generate=forecastRows,clock=Date.now){
 if(!db||!pilot.includes(id))return
 const start=clock(), cycle=Math.floor(start/(3*H))
 if(await db.prepare('SELECT 1 FROM clarity_runs WHERE spot=? AND version=? AND cycle=?').bind(id,version,cycle).first())return
 const rows=await generate(id,plan,start),issued=clock()
 const snapshot=Object.fromEntries(rows.filter(r=>r.target>=issued+H&&r.target<=issued+36*H&&[0,1,2].includes(r.grade)).map(r=>[r.target,r]))
 if(!Object.keys(snapshot).length)return
 await db.prepare('INSERT OR IGNORE INTO clarity_runs(spot,version,cycle,issued,forecasts) VALUES (?,?,?,?,?)')
  .bind(id,version,cycle,issued,JSON.stringify(snapshot)).run()
 await db.prepare('DELETE FROM clarity_runs WHERE issued<?').bind(issued-180*D).run()
}

// The same matching rule powers the individual log and the public audit.
// Never compare against a rerun, even if the original inputs are missing.
const match=(select,source="clarity_runs c")=>`SELECT ${select}
 FROM ${source} WHERE c.spot=r.spot AND c.version=?
 AND c.cycle BETWEEN (r.target-37*3600000)/10800000 AND r.target/10800000
 AND c.issued BETWEEN r.target-36*3600000 AND min(r.observed,r.target)-3600000
 AND json_type(c.forecasts,'$."'||r.target||'"')='object' ORDER BY c.issued DESC LIMIT 1`
async function pair(db,spot,observed,now){
 const target=Math.round(observed/H)*H
 if(!pilot.includes(spot)||!Number.isSafeInteger(observed)||observed>now||observed<now-180*D||!sameDay(observed,target))return null
 const select=`c.issued,json_extract(c.forecasts,'$."'||r.target||'"') AS fc`
 const row=await db.prepare('WITH r AS (SELECT ? spot,CAST(? AS INTEGER) target,? observed) '+match(select,'r, clarity_runs c')).bind(spot,target,observed,version).first()
 if(!row?.fc)return null
 const {grade,wave,wind,sst}=JSON.parse(row.fc)
 return {target,issued:row.issued,version,grade,wave,wind,sst}
}
const totals=()=>({n:0,hit:0,over:0,under:0})
function count(s,delta){
 s.n++
 s[delta>0?'over':delta<0?'under':'hit']++
}
export function summarize(rows){
 const groups=new Map()
 for(const r of rows){
  if(!sameDay(r.observed,r.target))continue
  const key=r.spot+'-'+r.target
  if(!groups.has(key))groups.set(key,{spot:r.spot,target:r.target,first:r.observed,values:new Map()})
  const g=groups.get(key)
  // Ordered earliest observation first. Use its forecast for the whole hour.
  if(g.first===r.observed)g.fc=r.fc
  if(!g.values.has(r.owner))g.values.set(r.owner,r.visibility)
 }
 const sites=Object.fromEntries(pilot.map(id=>[id,{id,...totals(),recent:[]}]))
 for(const g of groups.values()){
  if(!g.fc)continue
  const {grade,inputs}=JSON.parse(g.fc),a=[...g.values.values()].sort((x,y)=>x-y)
  const median=(a[(a.length-1)>>1]+a[a.length>>1])/2, actual=median<3?0:median<8?1:2
  const site=sites[g.spot], delta=grade-actual
  count(site,delta)
  const hour=Number(pt(g.target).at(-1))
  if(inputs?.rain>=1)count(site.rain??=totals(),delta)
  if(hour>=12&&hour<18)count(site.pm??=totals(),delta)
  site.recent.unshift({target:g.target,grade,actual})
  if(site.recent.length>4)site.recent.pop()
 }
 return sites
}

async function overview(db,now){
 const cutoff=now-90*D
 const coverage=await db.prepare(`SELECT c.spot,c.issued,json_extract(c.forecasts,'$."'||CAST(? AS INTEGER)||'".grade') as grade
 FROM clarity_runs c WHERE c.version=? AND c.issued>=? AND c.cycle=(SELECT max(x.cycle) FROM clarity_runs x WHERE x.spot=c.spot AND x.version=c.version)`)
  .bind((Math.floor(now/H)+2)*H,version,cutoff).all()
 // Trim each matched forecast to grade and rain in SQL. Bound D1 response size.
 const compact=match(`json_object('grade',json_extract(c.forecasts,'$."'||r.target||'".grade'),'inputs',json_object('rain',json_extract(c.forecasts,'$."'||r.target||'".inputs.rain')))`)
 const result=await db.prepare(`WITH r AS (
  SELECT spot,observed,owner,visibility,((observed+1800000)/3600000)*3600000 AS target
  FROM reports WHERE hidden=0 AND guest=0 AND observed BETWEEN ? AND ? AND observed<=created AND created<=?
  AND visibility BETWEEN 0 AND 100 AND activity IN ('水肺','自由潜','浮潜','渔猎')
  AND spot IN (?,?,?,?,?,?) AND json_extract(details,'$.horizontal')=1
  ORDER BY observed DESC,created DESC,id DESC LIMIT 2001)
  SELECT r.*,(${compact}) AS fc FROM r ORDER BY observed ASC`).bind(cutoff,now,now,...pilot,version).all()
 const sites=summarize(result.results.slice(-2000))
 for(const c of coverage.results)if(sites[c.spot])Object.assign(sites[c.spot],{issued:c.issued,grade:c.grade})
 return {version,now,target:(Math.floor(now/H)+2)*H,sites:Object.values(sites),truncated:result.results.length>2000}
}
export async function visibility(req,db,now=Date.now()){
 if(req.method!=='GET')return new Response('GET only',{status:405})
 const q=new URL(req.url).searchParams
 try{
  const body=q.has('observed')||q.has('spot')?{pair:await pair(db,q.get('spot'),Number(q.get('observed')),now)}:await overview(db,now)
  return Response.json(body,{headers:{'Cache-Control':'no-store'}})
 }catch{return Response.json({error:'Archive unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
