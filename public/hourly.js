// Hourly timeline. All joins use UTC instants, with dates displayed in California.
(function(){
const cfg={dateIndex:0,selected:null,tab:'swell',scope:null};
const tabs={swell:'涌浪',wave:'海浪',wind:'风与天气',tide:'潮位'};
const H=3600000, valid=Number.isFinite;
let current=[], tideMap=new Map();
function calendar(i){let n=Date.now();return n+(24*i+12-Number(clock(n).slice(0,2)))*H}
function rows(){
 let d=day(calendar(cfg.dateIndex)), records=new Map();
 tideMap=new Map();
 for(const key of ['weather','marine','tide']){
  for(const r of data?.[key]?.hourly||[]){
   const t=Date.parse(r.time);if(!valid(t))continue;
   if(key==='tide')tideMap.set(t,r.height);
   if(day(t)!==d)continue;
   if(!records.has(t))records.set(t,{t});
   records.get(t)[key]=r;
  }
 }
 return [...records.values()].sort((a,b)=>a.t-b.t);
}
function stamp(r){
 const t=clock(r.t);
 if(current.filter(a=>a.stamp===t).length<2)return t;
 return t+' '+new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',timeZoneName:'short'}).formatToParts(r.t).find(f=>f.type==='timeZoneName').value;
}
function tideChange(r){
 const h=r.tide?.height,next=tideMap.get(r.t+H);
 if(!valid(h)||!valid(next))return [null,'—'];
 const delta=next-h;return [delta,Math.abs(delta)<.001?'持平':delta>0?'上涨':'回落'];
}
function compass(dir){
 if(!valid(dir))return '<span>—</span>';
 const d=((Math.round(dir)%360)+360)%360;
 return `<span class="kdhr-direction"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="13.75" fill="none" stroke="currentColor" opacity=".3"/><path d="M16 0v4m0 24v4M0 16h4m24 0h4" stroke="currentColor" stroke-width="1.3"/><path d="M16 5L21 21L16 18L11 21Z" fill="currentColor" transform="rotate(${d} 16 16)"/></svg>${direction(d)} ${d}°</span>`;
}
function value(v,k,p=1){return valid(v)?val(v,k,p)+' <small>'+units(k)+'</small>':'—'}
function wx(r){
 const w=r.weather;if(!valid(w?.code))return '—';
 const [label,i]=sky(w.code);return icon(i,17)+' '+label;
}
function summary(r){
 const m=r.marine||{},w=r.weather||{},t=r.tide||{};
 const sub=(key,title,v,detail)=>`<div class="kdhr-cell"><span>${title}</span><strong>${v}</strong><div>${detail}</div>${kf.forecast(data,key,false,r.t)}</div>`;
 const waveDesc=(h,d,p)=>valid(h)&&h===0?'无有效来向':compass(d)+'<span>'+value(p,'period')+'</span>';
 return `<div class="kdhr-primary"><div><span>${date(r.t)} · 加州时间</span><b>${stamp(r)}</b></div><div>${wx(r)}<strong>${value(w.air,'air')}</strong></div></div>
 <div class="kdhr-cells">${sub('swell','涌浪高度',value(m.swell,'wave',2),waveDesc(m.swell,m.swellDir,m.swellPeriod))}${sub('marine','有效浪高',value(m.wave,'wave',2),waveDesc(m.wave,m.dir,m.period))}${sub('weather','风速',value(w.wind,'wind'),compass(w.dir))}${sub('tide','潮位 · MLLW',value(t.height,'height',2),'下一小时 '+tideChange(r)[1])}</div>`;
}
function table(){
 const k=cfg.tab,sea=k==='swell'||k==='wave';
 const head=sea?[tabs[k]+'高度','来向',k==='swell'?'涌浪周期':'峰值周期']:k==='wind'?['风速','来向','气温 / 天气']:['预测潮位','趋势','下小时变化'];
 const cells=current.map(r=>{
  const m=r.marine||{},w=r.weather||{},t=r.tide||{};
  if(sea){let swell=k==='swell',h=swell?m.swell:m.wave;return [h,'wave',h===0?'—':compass(swell?m.swellDir:m.dir),value(swell?m.swellPeriod:m.period,'period')]}
  if(k==='wind')return [w.wind,'wind',compass(w.dir),value(w.air,'air')+' <span class="kdhr-wx">'+wx(r)+'</span>'];
  const [delta,label]=tideChange(r);
  return [t.height,'height',label,valid(delta)?(delta>0?'+':'')+value(delta,'height',2):'—'];
 });
 const nums=cells.map(a=>a[0]).filter(valid),min=Math.min(0,...nums),max=Math.max(0,...nums),range=max-min||1;
 return `<div class="kfLine">${kf.forecast(data,({wave:'marine',wind:'weather'})[k]||k)}</div><div class="kdhr-table"><div class="kdhr-line kdhr-labels"><span>时间</span>${head.map(h=>'<span>'+h+'</span>').join('')}</div><div class="kdhr-scroll">${cells.map(([h,u,a,b],i)=>{
   const r=current[i],pos=valid(h)?(Math.min(0,h)-min)/range*100:0,pct=valid(h)?Math.abs(h)/range*100:0;
   return `<button type="button" class="kdhr-line" data-kdhr-row="${i}" aria-pressed="${cfg.selected===r.t}"><span>${stamp(r)}</span><span class="kdhr-meter">${value(h,u,u==='wind'?1:2)}<i><u style="left:${pos}%;width:${pct}%;background:${h<0?'#9169af':k==='wind'?'#458ac3':k==='wave'?'#0086ab':'#079e92'}"></u></i></span><span>${a}</span><span>${b}</span></button>`
 }).join('')}</div></div>`;
}
function align(index){
 const root=document.querySelector('#kdhr'),box=root?.querySelector('.kdhr-scroll'),b=box?.querySelector('[data-kdhr-row="'+index+'"]');
 if(box&&b){const n=Math.floor(box.clientHeight/b.offsetHeight);box.scrollTop=box.children[Math.max(0,index-Math.floor(n/2))].offsetTop}
}
function choose(i,scroll){
 const root=document.querySelector('#kdhr'),r=current[i];if(!root||!r)return;
 cfg.selected=r.t;const slider=root.querySelector('#kdhr-slider');
 slider.value=i;slider.style.setProperty('--progress',100*i/Math.max(1,current.length-1)+'%');
 slider.setAttribute('aria-valuetext',stamp(r));
 root.querySelector('.kdhr-summary').innerHTML=summary(r);
 root.querySelectorAll('[data-kdhr-row]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.kdhrRow===i)));
 if(scroll)align(i);
}
window.hourlyHTML=function(){
 if(cfg.scope!==site.id){cfg.selected=null;cfg.dateIndex=0;cfg.scope=site.id}
 current=rows();for(let r of current)r.stamp=clock(r.t);
 let i=current.findIndex(r=>r.t===cfg.selected);
 if(i<0&&current.length){
  i=current.findIndex(r=>r.t>=Math.floor(Date.now()/H)*H);
  if(i<0)i=current.length-1;
  cfg.selected=current[i].t;
 }
 let out=`<section class="panel kdhr" id="kdhr"><div class="kdhr-head"><h2>${icon('clock-3',21)}逐小时预报</h2><div class="kdhr-dates">${['今天','明天','后天'].map((s,k)=>`<button type="button" data-kdhr-day="${k}" aria-pressed="${k===cfg.dateIndex}">${s}</button>`).join('')}</div></div>`;
 if(!current.length)return out+`<p>${loading?'正在读取逐小时数据…':'暂无该日逐小时预报。'} <button class="text" type="button" data-do="reload">重新获取</button></p></section>`;
 const r=current[i],last=current.length-1;
 requestAnimationFrame(()=>align(i));
 out+=`<div class="kdhr-box"><div class="kdhr-summary">${summary(r)}</div><div class="kdhr-slider-wrap"><input type="range" aria-label="选择预报小时" aria-valuetext="${stamp(r)}" id="kdhr-slider" min="0" max="${last}" step="1" value="${i}" style="--progress:${100*i/Math.max(1,last)}%"><div>${[...new Set([0,Math.round(last/4),Math.round(last/2),Math.round(3*(last+1)/4),last])].map(j=>`<button type="button" data-kdhr-jump="${j}">${current[j].stamp}</button>`).join('')}</div></div></div>
 <div class="kdhr-tabs">${Object.entries(tabs).map(([id,t])=>`<button type="button" data-kdhr-tab="${id}" aria-pressed="${cfg.tab===id}">${t}</button>`).join('')}</div>
 ${table()}<p class="kdhr-note">罗盘指向来向，色条仅供当天比较。涌浪用 Météo-France，海浪用 ECMWF，来自不同模型。潮位变化比较相邻两小时的预测值，不能据此推断流速。横线表示缺测。</p>
 <div class="kdhr-source">${data?.marine?link(data.marine.url,'海浪模型'):''}${data?.weather?link(data.weather.url,'气象模型'):''}${data?.tide?link(data.tide.url,(data.tide.cached?'NOAA 存档 · ':'潮站 · ')+esc(data.tide.name)):''}</div></section>`;
 return out;
};
document.addEventListener('input',e=>{if(e.target.id==='kdhr-slider')choose(+e.target.value,true)});
document.addEventListener('click',e=>{
 const el=e.target.closest('#kdhr button');if(!el)return;
 const d=el.dataset;
 if('kdhrJump' in d)return choose(+d.kdhrJump,true);
 if('kdhrRow' in d)return choose(+d.kdhrRow,false);
 if('kdhrDay' in d){
  const previous=current.find(a=>a.t===cfg.selected);
  cfg.dateIndex=+d.kdhrDay;
  if(previous)cfg.selected=rows().find(a=>clock(a.t)===previous.stamp)?.t??null;
 }else if(d.kdhrTab)cfg.tab=d.kdhrTab;
 else return;
 document.querySelector('#kdhr').outerHTML=hourlyHTML();
});
})();
