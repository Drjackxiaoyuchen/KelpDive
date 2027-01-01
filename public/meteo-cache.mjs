// Cache public model queries by the exact coordinates, fields, units and source.
// Only browser contexts may share in-flight I/O. Workers reuse resolved data.
const pending=new Map(), pauses=new Map()
const prefix='kd:meteo16:'
export function together(key,request){
 if(typeof document==='undefined')return request()
 if(!pending.has(key))pending.set(key,request().finally(()=>pending.delete(key)))
 return pending.get(key)
}

function lookup(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export function saved(key,ttl){
 if(typeof document==='undefined')return null
 const row=lookup(prefix+key),age=Date.now()-row?.at
 return Number.isFinite(row?.at)&&age>=0&&age<ttl?row:null
}
export function persist(key,row){
 if(typeof document==='undefined')return
 try{
  const keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix)&&k!==prefix+key)
  if(keys.length>=48){
   for(const k of keys.slice(0,keys.length-47))localStorage.removeItem(k)
  }
  localStorage.setItem(prefix+key,JSON.stringify(row))
 }catch{} // Storage can be disabled or full.
}

export async function requestSource(url,options){
 const host=new URL(url).hostname
 if(host!=='marine-api.open-meteo.com'&&host!=='api.open-meteo.com')return fetch(url,options)
 const key='kd:pause16:'+host
 const until=Math.max(pauses.get(host)||0,typeof document==='undefined'?Number(lookup(key))||0:0)
 if(Date.now()<until)throw Error('upstream 429')
 const response=await fetch(url,options)
 if(response.status===429){
  const header=response.headers.get('retry-after')?.trim(),now=Date.now()
  const retry=/^\d+$/.test(header)?now+Number(header)*1000:Date.parse(header)
  const next=Math.max(pauses.get(host)||0,retry>now?retry:now+60000)
  pauses.set(host,next)
  if(typeof document!=='undefined')try{localStorage.setItem(key,JSON.stringify(next))}catch{}
 }
 return response
}
