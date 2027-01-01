import {readFile} from 'node:fs/promises'
import {setTimeout as pause} from 'node:timers/promises'
const {sites,generated}=JSON.parse(await readFile(process.argv[2],'utf8'))
// The public host imports only from its fixed origin. Send no data to it.
const cycle=t=>Math.floor(t/10800000)
for(let i=0;i<7;i++){
 try{
  const r=await fetch('https://kelpdive-socal.jackchen38652.chatgpt.site/api/visibility',{signal:AbortSignal.timeout(10000)})
  if(r.ok){
   const summary=await r.json()
   const missing=Object.keys(sites).filter(id=>!summary.sites.some(s=>s.id===id&&cycle(s.issued)>=cycle(generated)))
   console.log('Awaiting archive',missing)
   if(!missing.length)process.exit(0)
  }
 }catch(e){console.warn(e.message)}
 await pause(i===0?8000:64000)
}
throw Error('Forecast receipt not confirmed')
