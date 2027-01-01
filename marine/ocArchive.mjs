import {archive,pilot,version} from './history.mjs'

// Never import client-supplied forecasts. Only this project's fixed public feed.
// Use D1 receipt time for issue/lead checks, even if the job was delayed.
const origin='https://raw.githubusercontent.com/Drjackxiaoyuchen/KelpDive/oc-outlook/oc.json'
const H=3600000
let retryAt=0
export function validRun(data,id,now){
 if(!pilot.includes(id)||data?.version!==version||!Number.isSafeInteger(data.generated)||
    data.generated>now||now-data.generated>H)return []
 const rows=data.sites?.[id]
 if(!Array.isArray(rows)||!rows.length||rows.length>36||JSON.stringify(rows).length>40000)return []
 const seen=new Set()
 for(const r of rows){
  if(!Number.isSafeInteger(r?.target)||r.target%H||seen.has(r.target)||r.target>data.generated+36*H)return []
  seen.add(r.target)
  const s=r.score
  if(!Number.isFinite(s)||s<0||s>1||r.grade!==(s<.34?0:s<.67?1:2))return []
  const inputs=r.inputs
  if(!inputs||![r.wave,inputs.waveMax,inputs.rain].every(n=>Number.isFinite(n)&&n>=0)||
     ![r.sst,r.wind].every(n=>n===null||Number.isFinite(n)))return []
  const optics=[inputs.kd,inputs.sat].filter(Boolean)
  if(!optics.length||!optics.every(x=>Number.isFinite(x.value)&&x.value>0))return []
  const times=[Date.parse(inputs.weatherAt),Date.parse(inputs.marineAt),...optics.map(x=>x.fetchedAt)]
  if(!times.every(t=>Number.isFinite(t)&&t<=data.generated&&data.generated-t<=H))return []
 }
 return rows.map(r=>({...r,generated:data.generated}))
}

export async function importLatest(db){
 const now=Date.now()
 if(!db||now<retryAt)return
 retryAt=now+60000
 const response=await fetch(origin,{redirect:'manual',signal:AbortSignal.timeout(8000)})
 if(!response.ok||Number(response.headers.get('content-length'))>320000)return
 const raw=await response.text()
 if(raw.length>320000)return
 const data=JSON.parse(raw)
 for(const id of pilot){
  const rows=validRun(data,id,Date.now())
  if(rows.length)await archive(db,id,null,async()=>rows)
 }
}
