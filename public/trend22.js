'use strict';
// Compare successive Open-Meteo downloads, not model runs or on-site measurements.
window.kdTrend22=(()=>{
 const storageKey='kd:compare.open-meteo.v1',limit=96,lifetime=48*3600000;
 let session;
 function read(){
  if(session)return session;
  try{
   const items=JSON.parse(localStorage.getItem(storageKey));
   if(Array.isArray(items))return items.slice(0,limit)
  }catch{}
  return []
 }
 function save(items){
  try{localStorage.setItem(storageKey,JSON.stringify(items))}
  catch{session=items}
 }
 function note(text){return `<small class="trend22">${text}</small>`}
 function render(sample,d,row,key){
  const field=key==='wave'?'marine':'weather';
  const target=row?.ms,at=Date.parse(d?.fetched?.[field]),value=row?.[field]?.[key];
  const grid=d?.[field]?.grid,now=Date.now();
  if(!sample?.id||sample.id!==d?.site||!Number.isFinite(target)||target<=now||
     !Number.isFinite(value)||value<0||!Number.isFinite(at)||at>now+60000||now-at>=1800000||
     !Array.isArray(grid)||grid.length!==2||![...grid,sample.lat,sample.lon].every(Number.isFinite))return '';
  const id=JSON.stringify([sample.id,sample.kind,sample.lat,sample.lon,target,key,...grid]);
  const usable=x=>Number.isFinite(x?.at)&&x.at<=now+60000&&now-x.at<lifetime&&Number.isFinite(x.value)&&x.value>=0;
  const entries=read().filter(x=>usable(x)&&x.target>now);
  const current=entries.find(x=>x.id===id);
  if(current&&(at<current.at||at===current.at&&value!==current.value))return '';
  const last=current?.at===at?current.previous:current;
  const previous=usable(last)&&last.at<at?{at:last.at,value:last.value}:null;
  if(at!==current?.at){
   save([{id,target,at,value,previous},...entries.filter(x=>x.id!==id)].slice(0,limit))
  }
  if(!previous)return note(bi('首次获取','First download'));
  const delta=value-previous.value;
  const change=delta===0?bi('未变','No change'):(delta>0?'+':'−')+pVal(Math.abs(delta),key,Math.abs(delta)<.05?2:1);
  const stamp=localDay(previous.at).slice(5)+' '+ptHour(previous.at)+' PT';
  return note(`<b>${change}</b> ${bi('较','vs')} ${stamp}`)
 }
 return {render}
})();
