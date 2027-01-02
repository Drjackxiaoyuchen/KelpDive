// Print refreshed counts for editorial review. Do not overwrite the deployed snapshot.
// Run from repo root with Node 22. One call per site and species, with no personal records.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {setTimeout as sleep} from 'node:timers/promises';
const ctx={window:{}};
runInNewContext(readFileSync('public/sites.js','utf8'),ctx);
const taxa={sp44:53693,sp22:108547,sp18:1439813,sp106:47638,sp65:105388,sp66:81963,sp19:61371,sp68:102710,sp28:153981,sp59:117572};
const counts={};
for(const id of ['shaws','divers','crescent','woods','salt','crystal']){
 const point=ctx.window.SITES.find(s=>s.id===id);
 counts[id]={};
 for(const [key,taxon_id] of Object.entries(taxa)){
  await sleep(1100);
  const q=new URLSearchParams({lat:point.lat,lng:point.lon,radius:0.2,quality_grade:'research',d1:'2021-01-01',d2:'2026-12-31',interval:'month_of_year',geoprivacy:'open',taxon_id});
  const r=await fetch('https://api.inaturalist.org/v1/observations/histogram?'+q,{headers:{'User-Agent':'KelpDive/19 (https://github.com/Drjackxiaoyuchen/KelpDive)'},signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error(id+' '+key+' HTTP '+r.status);
  const hist=(await r.json()).results.month_of_year;
  const series=Array.from({length:12},(_,i)=>hist[i+1]);
  if(!series.every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Incomplete histogram for '+id+' '+key);
  counts[id][key]=series;
 }
}
console.log(JSON.stringify({retrieved:new Date().toISOString(),taxa,counts}));
