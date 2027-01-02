'use strict';
const pacificDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const pacificTime=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const localDay=ms=>pacificDay.format(ms),ptHour=ms=>pacificTime.format(ms);
const pDays=()=>Array.from({length:7},(_,i)=>new Date(Date.parse(localDay(Date.now())+'T12:00Z')+i*86400000).toISOString().slice(0,10));
let briefRun=0,briefCopy='',briefKey='',briefTimer,activePack;
const briefInputs=()=>JSON.stringify([trip.id,trip.type,trip.date,trip.at,trip.period,trip.purpose,trip.level,trip.config,trip.gas,trip.gas?gasSummary():'']);
function invalidateBrief(){++briefRun;briefCopy='';briefKey='';clearTimeout(briefTimer);activePack=null}
const pCache=new Map();
function pDefaultTime(){
 const now=Date.now(),today=localDay(now);
 if(trip.date!==today)return trip.period==='夜间'?'20:00':'08:00';
 const next=now+3600000;
 if(localDay(next)!==today)return '23:59';
 return ptHour(next).slice(0,2)+':00'
}
async function readPlan(path) {
 try{const res=await fetch('/'+path,{signal:AbortSignal.timeout(11500),cache:'no-store'});if(res.ok)return await res.json()}catch{}
 return null
}
let samplingJob;
function planSamples(){
 if(!samplingJob)samplingJob=readPlan('sampling.json').then(x=>{if(!x)samplingJob=null;return x});
 return samplingJob
}
async function planData(a,force=false){
 const prior=pCache.get(a.id);
 if(!force&&prior&&Date.now()-prior.at<180000)return prior.p;
 const p=(async()=>{
  const [sampling,d]=await Promise.all([planSamples(),readPlan('api/plan/'+a.id)]);
  const sample=sampling?.[a.id];
  if(!sample)return {};
  const raw=d?.site===a.id&&isFresh(d.time,.5)?d:null;
  if(raw?.weather&&raw.marine&&raw.tide&&raw.alerts&&raw.compare)return {sample,d:raw};
  try{
   const mod=await import('./weather4.mjs');
   return {sample,d:await mod.planning(sample,raw||{})}
  }catch{return {sample,d:raw}}
 })();
 pCache.set(a.id,{at:Date.now(),p});
 return p
}
function indexPlan(d){
 const byLocal=new Map(),byUTC=new Map();
 for(const src of ['weather','marine','tide']){
  for(const row of d?.[src]?.hourly||[]){
   const ms=time(row.time);if(!num(ms))continue;
   if(!byUTC.has(ms)){
    const key=localDay(ms)+' '+ptHour(ms),r={ms};
    byUTC.set(ms,r);byLocal.set(key,byLocal.has(key)?null:r)
   }
   byUTC.get(ms)[src]=row
  }
 }
 return {byLocal,byUTC}
}
function briefDateRows(d,a,when,at,index=indexPlan(d)){
 if(!a||!at||!when||d?.site!==a.id)return null;
 const key=when+' '+at.slice(0,2)+':00',r=index.byLocal.get(key);
 if(!r)return null;
 return {r,span:[r,index.byUTC.get(r.ms+3600000),index.byUTC.get(r.ms+7200000)]}
}
const pVal=(n,key,p=1)=>num(n)?val(n,key,p)+' '+units(key):'—';
const pSpeed=v=>num(v)?(v*1.94384).toFixed(2)+' kn':'—';
const pDir=v=>num(v)?' · '+Math.round(v)+'°':'';
const pMax=(span,key,field)=>Math.max(...span.map(x=>x?.[key]?.[field]).filter(num));
function evaluateWindow(pack,when,at){
 const settings=pack.settings||trip,surf=settings.surf, waveLimit=surf?1.8:1;
 const {a,d,cache,index}=pack, now=Date.now(),today=localDay(now),same=today===when;
 const hold=[],review=[],flags=[], selection=briefDateRows(d,a,when,at,index);
 const {r,span=[]}=selection||{};
 coastLens.assess(pack,r,surf,hold,review);
 const past=when<today||same&&at<ptHour(now);
 if(!when||!at)return {status:'wait',reasons:[bi('请选择日期和时间。','Pick a date and time.')]};
 if(past)hold.push(bi('到达时间已过，请改选。','Arrival time has passed.'));
 if(!pack.ok)hold.push(bi('地点与当前活动或深度档不匹配。','Activity or depth setting does not match this site.'));
 const [level,label,note]=gVerdict(a,cache);
 if(level==='stop'&&(same||gAccess(a).closure||a.access==='view'||cache.parks?.[a.id]?.closed))hold.push(label+' · '+note);
 if(same&&level==='unknown')review.push(label);
 if(!r||!pDays().includes(when)||!isFresh(d?.time,.5)){
  review.push(!d||!d.weather&&!d.marine?bi('暂时取不到风浪预报，请检查网络或稍后刷新。','Forecast unavailable. Check your connection or refresh later.'):bi('这个时段缺少有效的逐时预报，请在七天内另选时间。','No valid hourly forecast. Choose another time within seven days.'));
  return {status:hold.length?'stop':'wait',reasons:hold.concat(review)}
 }
 const begin=r.ms+Number(at.slice(3))*60000,end=begin+7200000;
 for(const x of d.alerts||[]){
  if(time(x.start)<end&&time(x.end)>begin)flags.push(x.event)
 }
 if(flags.length)hold.push('NWS · '+[...new Set(flags)].join(' / '));
 if(!Array.isArray(d.alerts)||a.reg==='mexico')review.push(bi('未能核对 NWS 预警。','NWS alert check unavailable.'));
 if(pMax(span,'marine','flow')*1.94384>=0.5)review.push(bi('表层流模型达到 0.5 节筛选值，向当地潜店或船长核对实际流况。','Modeled surface flow reaches the 0.5 kn review filter. Check local currents with the shop or captain.'));
 const maxWind=pMax(span,'weather','wind'),maxGust=pMax(span,'weather','gust'),maxWave=pMax(span,'marine','wave');
 if(span.some(x=>x?.weather?.code>=95))hold.push(bi('预报有雷暴。','Thunderstorms in forecast.'));
 if(maxWave>=waveLimit||maxWind>=6||maxGust>=9){
  hold.push((surf?bi('超过本榜冲浪筛选值','Above surf shortlist limits'):bi('超出偏平静的行程筛选值','Above the calm-water planning filter'))+' · '+[
   maxWave>=waveLimit?bi('浪高 ','Wave ')+pVal(maxWave,'wave'):'',
   maxWind>=6?bi('风速 ','Wind ')+pVal(maxWind,'wind'):'',
   maxGust>=9?bi('阵风 ','Gust ')+pVal(maxGust,'wind'):''].filter(Boolean).join(' / '))
 }
 if(span.some(x=>![x?.weather?.wind,x?.weather?.gust,x?.marine?.wave,x?.marine?.swellPeriod,x?.marine?.flow,x?.tide?.height,x?.weather?.code].every(num)))review.push(bi('风浪、表层流或潮位预报有缺项。','Wind, sea, current or tide data incomplete.'));
 if(a.id==='crystal'&&span.some(x=>x?.weather?.isDay===0))hold.push(bi('P-2 车场日落关闭，请调整行程或核实其他入口。','P-2 closes at sunset. Change the time or verify other access.'));
 if(span.some(x=>x?.weather?.isDay===0)&&settings.period==='白天')review.push(bi('部分时段在日落后或日出前，调整到达时间。','Part of this window is outside daylight.'));
 if(a.access==='shore'&&[...index.byUTC.values()].some(x=>x.ms>=begin-72*3600000&&x.ms<=end&&x.weather?.precip>0))review.push(bi('此前 72 小时或选中时段模型有降水，先核对水质和径流。','Modeled rain in the preceding 72 h or selected window. Check runoff and water quality.'));
 if(settings.gas&&when===settings.date&&at===settings.at&&window.gasReview?.().issues.length)hold.push(bi('附带的气量计划有待处理项。','Attached gas plan needs review.'));
 return {status:hold.length?'stop':review.length?'wait':'compare',reasons:hold.concat(review),r,span}
}
const pLabel=status=>({stop:bi('不建议按此方案出发','Postpone or change plans'),wait:bi('先核实，再决定','Review before deciding'),compare:bi('风浪较缓，可列为候选','Calmer forecast · consider this window')})[status];
function weekStrip(pack){
 const days=pDays();
 return '<div class="pWeek">'+days.map((date,i)=>{
  const dayName=new Intl.DateTimeFormat(KD_EN?'en-US':'zh-CN',{weekday:'short',timeZone:'UTC'}).format(new Date(date+'T12:00Z'));
  const d=pack?evaluateWindow(pack,date,trip.at):null,w=d?.r?.marine?.wave;
  return `<button data-pday="${date}" class="${d?.status||''}" aria-pressed="${date===trip.date}" aria-label="${date} ${d?pLabel(d.status):''}"><span>${i?dayName:bi('今天','Today')}</span><b>${+date.slice(5,7)}/${+date.slice(8)}</b><span>${num(w)?val(w,'wave')+units('wave'):'—'}</span><i></i></button>`
 }).join('')+'</div>'
}
function timeChart(pack){
 const rows=Array.from({length:24},(_,i)=>String(i).padStart(2,'0')+':00').map(at=>({at,r:pack.index.byLocal.get(trip.date+' '+at)}));
 if(!pDays().includes(trip.date)||!rows.some(x=>x.r?.marine||x.r?.weather))return '';
 const max=Math.max(0.2,...rows.map(x=>x.r?.marine?.wave||0));
 return `<div class="pCaption">${bi('逐时对比 · 点选到达时刻','Compare hours · select arrival')} <span>PT</span></div>
 <div class="pPlot"><div class="pAxis"><span>PT</span><span>${bi('浪高','Wave')} · ${units('wave')}</span><span>${bi('风','Wind')} · ${units('wind')}</span><span>${bi('潮','Tide')} · ${units('height')}</span></div>
 <div class="pScroll">${rows.map(({r,at})=>`<button data-phour="${at}" aria-pressed="${trip.at.slice(0,2)===at.slice(0,2)}" ${r?'':'disabled'}><span>${at}</span><i style="height:${Math.max(1,(r?.marine?.wave||0)*35/max)}px"></i><b>${val(r?.marine?.wave,'wave')}</b><span>${val(r?.weather?.wind,'wind')}</span><span>${val(r?.tide?.height,'height')}</span></button>`).join('')}</div></div>`
}

function planMetrics(r){
 const w=r?.weather,m=r?.marine;
 return [
  [bi('有效浪高','Wave height'),pVal(m?.wave,'wave'),bi('来自 ','From ')+(num(m?.dir)?Math.round(m.dir)+'°':'—')],
  [bi('风速','Wind'),pVal(w?.wind,'wind'),bi('阵风 ','Gust ')+pVal(w?.gust,'wind')],
  [bi('涌浪','Swell'),pVal(m?.swell,'wave'),pVal(m?.swellPeriod,'period')+pDir(m?.swellDir)],
  [bi('表层流','Surface flow'),pSpeed(m?.flow),num(m?.flowDir)?bi('流向 ','Toward ')+Math.round(m.flowDir)+'°':'—'],
  [bi('潮位','Tide'),pVal(r?.tide?.height,'height',2),'MLLW'],
  [bi('水表温度','Sea surface'),pVal(m?.sst,'water'),bi('气温 ','Air ')+pVal(w?.air,'air',0)]]
}
function pScope(sample,d){
 if(!sample)return bi('未核实预报位置','Forecast location unavailable');
 return (sample.kind==='area'?bi('区域参考','Area proxy'):bi('近岸网格','Coastal grid'))+' · '+sample.name+(num(d?.marine?.km)?' · '+bi('浪场网格偏移 ','Wave grid offset ')+dist(d.marine.km,1):'')
}
function pBuoy(d){
 const b=d?.buoy;
 return b&&isFresh(b.time,2)&&b.km<=40&&num(b.wave)?'NDBC '+b.id+' · '+pVal(b.wave,'wave')+' · '+shoreDate(time(b.time))+' · '+dist(b.km,1):bi('40 km 内暂无匹配浮标近两小时浪高','No matching buoy wave reading within 40 km / 2 h')
}
function pSources(sample,d){
 return `<div class="pSources">${link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo')} ${sample?.source?.startsWith('https://')?link(sample.source,bi('参考位置','Sample area')):''}
 ${d?.tide?link(d.tide.url,'NOAA · '+esc(d.tide.name)+(num(sample?.tideKm)?' · '+dist(sample.tideKm):'')):''}
 ${d?.alertUrl?link(d.alertUrl,'NWS'):''}${kf.forecast(d,'alerts',true)} ${d?.buoy?link(d.buoy.url,'NDBC'):''}</div>`
}
function pGrid(metrics,d){
 return `<div class="pMetrics">${metrics.map(([label,value,detail],i)=>`<div><small>${esc(label)}</small><b>${esc(value)}</b><small>${esc(detail)}</small>${kf.forecast(d,['marine','weather','marine','marine','tide','marine'][i],true)}</div>`).join('')}</div>`
}
function calmerWindow(pack,current){
 if(!current.r||!trip.at||!pack.ok||trip.gas)return '';
 const rank=x=>pMax(x.span,'marine','wave')+pMax(x.span,'weather','wind')/6;
 const choices=pDays().map(date=>({date,v:evaluateWindow(pack,date,trip.at)}))
  .filter(({date,v})=>v.r&&v.status!=='stop'&&v.span.every(x=>[x?.marine?.wave,x?.weather?.wind,x?.weather?.gust,x?.marine?.flow,x?.tide?.height].every(num))&&date!==trip.date&&rank(v)<rank(current)-.05)
  .sort((x,y)=>rank(x.v)-rank(y.v));
 if(!choices.length)return '';
 const {date,v}=choices[0];
 return `<button type="button" data-pday="${date}" class="pAlternative">${bi('比较较平静时段','Compare calmer conditions')} · ${date.slice(5).replace('-','/')} ${trip.at} · ${bi('浪高','Wave')} ${pVal(v.r.marine.wave,'wave')} ↗</button>`
}
function paintBrief(pack){
 const out=$('#briefOut');if(!out||!['plan','field'].includes(page)||pack.a.id!==tripSite().id)return;
 const {a,d,sample,cache}=pack;
 const v=evaluateWindow(pack,trip.date,trip.at),same=trip.date===localDay(Date.now());
 const opticsTime=v.r?.ms;
 const visKey=num(opticsTime)?visDay(opticsTime):null;
 const lens=pack.sample?.kind==='site'&&a.access==='shore'&&visKey;
 if(lens&&pack.opticsDay!==visKey){
  pack.opticsDay=visKey;pack.optics=null;
  visOptics(pack.sample,opticsTime).then(result=>{
   if(pack!==activePack||pack.opticsDay!==visKey||!['plan','field'].includes(page))return;
   pack.optics=result;paintBrief(pack)
  })
 }
 const outlook=lens&&pack.optics?visForecast(pack,v.r):null;
 const latest=rankViz(cache.posts,a.id,Date.now()),arrival=opticsTime+Number(trip.at.slice(3))*60000;
 if(lens&&!pack.optics&&v.status==='compare'){v.status='wait';v.reasons.push(bi('正在核对水体透明度。','Checking water clarity.'))}
 if(outlook?.grade===0||latest&&arrival-latest.observed<=86400000&&arrival>=latest.observed&&latest.visibility<3){
  if(v.status==='compare')v.status='wait';
  v.reasons.push(bi('能见度预期偏浑或近期同点实报不足 3 米。请复核。','Murky outlook or a recent report below 3 m. Verify before travel.'))
 }
 const point=cache.posts?.find(x=>x.spot===a.id&&!x.hidden&&num(x.visibility)&&x.observed<=Date.now()&&localDay(x.observed)===localDay(Date.now()));
 const viz=point?pVal(point.visibility,'height')+' · '+shoreDate(point.observed):bi('暂无今日同点水下能见度实报','No underwater visibility report here today');
 const sourceTime=d?.time?shoreDate(time(d.time)):'—';
 const metricRows=planMetrics(v.r),scope=pScope(sample,d);
 const [level,label,note,url,issue]=gVerdict(a,cache);
 const context=bi('海况预报不能确认下水安全。到场看岸浪、警旗与撤退路线。','Forecasts cannot clear entry. Check shore break, flags and exits on arrival.');
 const subtitle=trip.date+' · '+trip.at+' PT';
 const reminders=[a.access==='boat'?bi('向船方核对航次、实际目的地、接回与返航风浪。','Confirm destination, pickup and return conditions with your operator.'):bi('出发前查水质、停车和入口开放情况。','Check water quality, parking and access before leaving.'),
  trip.type==='钩线'||trip.purpose==='渔猎'?bi('核对保护区、渔法、物种与许可。','Verify boundaries, methods, species and permits.'):bi('与潜伴确认水下能见度、失散与中止手势、供氧和救援安排。','Confirm visibility, lost-buddy and abort signals, oxygen and rescue arrangements.'),
  bi('把返程时间和应急联系人留给岸上联系人。','Share return time and emergency contacts with someone ashore.')];
 if(trip.gas)reminders.push(...(window.gasReview?.().issues||[]));
 const rules=bi('色条依次表示橙色改期、黄色待核实、青色候选。按整点起算，检查本小时及随后两小时的模型。浪高 ≥ 1 m、风 ≥ 6 m/s 或阵风 ≥ 9 m/s 是本站偏好平静海况的筛选值，不是安全标准。表层流不能代表水下或离岸流。','Orange means postpone, amber means review and teal marks a candidate. The arrival hour and two subsequent hours are screened for waves ≥ 1 m, wind ≥ 6 m/s or gusts ≥ 9 m/s. These are calm-water preferences, not safety limits. Surface flow cannot predict rip or underwater currents.');
 const extra=water[gRegion(a).toUpperCase()];
 const stamp=trip.at?bi('到达整点预报','Forecast at the hour')+' · '+trip.at.slice(0,2)+':00 PT':bi('待选时间','Select arrival');
 if(page==='plan'){
 $('#pWeek').innerHTML=weekStrip(pack);
 out.innerHTML=`<div class="pAdvice ${v.status}"><small>${esc(subtitle)} · ${bi('行前简报','Briefing')}</small><h3>${pLabel(v.status)}</h3>
 ${v.reasons.map(s=>`<p>${esc(s)}</p>`).join('')}
 <p>${context}</p></div>${calmerWindow(pack,v)}
 <div class="pCaption">${stamp} <span>${num(v.r?.weather?.code)?sky(v.r.weather.code)[0]:''}</span></div><div class="pScope">${esc(scope)}</div>
 ${pGrid(metricRows,d)}${coastLens.panel(a,cache,d,v.r)}${kdArrival.panel(a)}${kdWeekend.tripTools(a,trip)}${timeChart(pack)}
 ${lens?pack.optics?`<div class="viRank">${visPair(outlook,latest,cache.posts,null,arrival)}${visDetails(outlook,a)}</div>`:`<p>${bi('核对水体透明度…','Checking water clarity…')}</p>`:''}
 <div class="pScope">${rules}</div>
 <div class="pCaption">${bi('当前观测与通报','Current reports')} · ${same?bi('今天','Today'):bi('不代表出行日','Not your trip date')}</div>
 <div class="pNow"><div>${esc(pBuoy(d))}${d?.buoy?.km<=40&&isFresh(d.buoy.time,2)?kf.buoy(d.buoy):''}</div><div>${esc(viz)}${kf.report(latest)}</div>
 <div>${esc(label)} · ${esc(note)} ${url?link(url,bi('详情','Details')):''}${kf.outlook(issue,url)}</div></div>
 <details class="pMore"><summary>${bi('停车、现场复核与联络','Parking, site checks & contacts')} · ${esc(gParkingLine(a))}</summary>
 ${gArrival(a)}${gExtraPhoto(a)}<ul>${reminders.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>
 <div class="pSources">${extra?link(extra,bi('水质与关闭','Water quality & closures')):''}
 <button class="text" data-atlas="${a.id}">${bi('潜点详情','Site details')} ↗</button>
 ${pack.ok&&(!lens||pack.optics)?`<button class="text" data-kd="export">${bi('下载方案','Download brief')} ↓</button>`:''}</div>
 <div class="pScope">${bi('查询于','Checked')} ${esc(sourceTime)}</div>${pSources(sample,d)}`;
 const gasText=$('.packing pre');if(gasText)gasText.textContent=gasSummary();
 const sc=out.querySelector('.pScroll'),active=sc?.querySelector('[aria-pressed=true]');
 if(active)sc.scrollLeft=active.offsetLeft-sc.clientWidth/2+active.clientWidth/2;
 }
 briefKey=lens&&!pack.optics?'':briefInputs();
 const parking=GUIDE_PORTS[a.id]||gAccess(a);
 briefCopy=[subtitle,pLabel(v.status),...v.reasons,context,scope,stamp,...(lens?[bi('实验性能见度预期 ','Experimental visibility outlook ')+visLabel(outlook)]:[]),...metricRows.map(row=>row.join(' · ')),rules,
 bi('当前报告，非出行日预报','Current reports, not a trip forecast'),sourceTime,pBuoy(d),viz,label,note,url||'',
 parking.address,gParkingLine(a),gText(parking.hours),gText(parking.parking),...reminders].filter(Boolean).join('\n');
 if(page==='field'&&briefKey)kdField.ready();
}
async function makeBrief(force=false){
 const a=tripSite(),out=$('#briefOut');if(!out)return;
 invalidateBrief();const run=briefRun;
 out.innerHTML=`<div class="pLoading">${bi('正在查询','Checking')} ${esc(a.name)} · ${bi('风浪、潮位与预警…','wind, waves, tides & alerts…')}</div>`;
 try{
 const [{sample,d},alerts,seas,posts]=await Promise.all([planData(a,force),readPlan('api/outlook'),a.access==='boat'?readPlan('api/passage'):null,readPlan('api/reports?spot='+encodeURIComponent(a.id))]);
 if(run!==briefRun||!out.isConnected)return;
 const pack={sample,d,a,ok:candidates().includes(a),index:indexPlan(d),cache:{...alerts,seas,posts:posts?.posts}};
 activePack=pack;paintBrief(pack);
 if(page==='plan')briefTimer=setTimeout(()=>{if(page==='plan')makeBrief(true)},300000)
 }catch(err){if(run===briefRun){out.textContent=bi('未能完成核对，请刷新。','Brief unavailable. Please refresh.');console.warn(err)}}
}
function changeSchedule(date,at){
 trip.at=at;trip.date=date;save('trip2',trip);
 const dateField=$('[data-triptext=date]'),timeField=$('[data-triptext=at]');
 dateField.value=date;timeField.value=at;
 const done=get(progressKey(),[]);
 for(const box of $$('[data-tick]'))box.checked=done.includes(box.dataset.tick);
 const t=tripSummary();$('.packing progress').value=t.checked;$('#count').textContent=t.checked+' / '+t.total;
 if(trip.gas&&$('.packing pre'))$('.packing pre').textContent=gasSummary();
 if(activePack&&activePack.d&&!isFresh(activePack.d.time,.5))makeBrief(true);else if(activePack)paintBrief(activePack);else $('#pWeek').innerHTML=weekStrip()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||page!=='plan')return;
 if(b.id==='briefMake')makeBrief(true);
 if(b.dataset.pday)changeSchedule(b.dataset.pday,trip.at);
 if(b.dataset.phour)changeSchedule(trip.date,b.dataset.phour)
});
document.addEventListener('input',e=>{
 if(page==='plan'&&['date','at'].includes(e.target.dataset.triptext))changeSchedule($('[data-triptext=date]').value,$('[data-triptext=at]').value)
});
async function guideForecast(a){
 const el=$('#pSpot');if(!el)return;
 const [{d,sample},reports,cache]=await Promise.all([planData(a),readPlan('api/reports?spot='+encodeURIComponent(a.id)),rankRead('api/outlook')]);if(!el.isConnected)return;
 const shots=(reports?.posts||[]).filter(x=>!x.hidden&&x.photos>0&&x.spot===a.id).slice(0,3);
 const gallery=shots.map(x=>`<button data-enlarge><img loading="lazy" src="/api/photo?id=${encodeURIComponent(x.id)}&n=0" alt="${esc(a.name)}">${esc(shoreDate(x.observed))}</button>`).join('');
 const album=$('#pCommunity');
 if(album&&shots.length)album.innerHTML=`<h3>${bi('潜友上传 · 未核实','Community photos · unverified')}</h3><div class="rPhotos">${gallery}</div>`;
 const r=briefDateRows(d,a,localDay(Date.now()),ptHour(Date.now()))?.r;
 el.innerHTML=`<h3>${bi('当前整点模型','Hourly model')} · ${ptHour(Date.now()).slice(0,2)}:00 PT</h3><div class="pScope">${esc(pScope(sample,d))}</div>
 ${coastLens.panel(a,cache,d,r)}${r?pGrid(planMetrics(r),d):bi('暂无预报','No forecast available')}<div class="pScope">${esc(pBuoy(d))}${d?.buoy?.km<=40&&isFresh(d.buoy.time,2)?kf.buoy(d.buoy):''}</div>${pSources(sample,d)}`
}
function referenceNav(){
 return `<div class="wrap kTabs"><a href="#species" class="${page==='species'?'active':''}">${bi('实拍图鉴','Species')}</a><a href="#calendar" class="${page==='calendar'?'active':''}">${bi('生物日历','Sea life')}</a><a href="#fish" class="${page==='fish'?'active':''}">${bi('物种与渔规','Fish & rules')}</a><a href="#learn" class="${page==='learn'?'active':''}">${bi('行前安全','Trip safety')}</a></div>`
}
function aboutPage(){
 return `<div class="wrap inside gAbout"><div class="rHead"><div><small>KELPDIVE / SOUTHERN CALIFORNIA</small><h1>${bi('关于与联系','About & contact')}</h1></div>${icon('waves',42)}</div>
 <section class="panel"><h2>${bi('永久免费，欢迎一起开发','Free forever. Come build it with me.')}</h2>
 <p>${bi('我做 KelpDive，纯粹是因为喜欢潜水。每次出发前，我都想知道水下能看多远、岸边浪有多大、刚上岸的潜友看到了什么。于是，我把这些信息放在了一起。','I built KelpDive for the love of diving. Before heading out, I always want to know how far I’ll be able to see underwater, how big the waves are at the beach and what other divers just saw. So I put it all in one place.')}</p>
 <p>${bi('我会持续更新和维护 KelpDive，从海况数据到潜点入口和停车信息。项目源码公开，欢迎大家在 GitHub 上一起开发，也欢迎在社区分享现场观察、帮忙纠错。','I’ll keep KelpDive up to date, from marine forecasts to dive site access and parking details. The source code is public. Join me on GitHub, report a correction or share what you saw in the water.')}</p>
 <div class="links"><button data-go="community" class="primary">${bi('发布现场观察','Share an observation')}</button>${link(guideBase,'GitHub')} ${link(guideBase+'/issues/new',bi('反馈与纠错','Report an issue'))}</div></section>
 <section class="panel rednoteCard">
 <div><small>${bi('小红书 · 联系站长','REDNOTE · CONTACT THE CREATOR')}</small>
 <h2>崽崽的虎虎</h2>
 <div class="rednoteId">${bi('小红书号','Rednote ID')} <strong>1076232571</strong></div>
 <div class="rednoteActions"><button class="primary" type="button" data-copy-rednote aria-live="polite">${bi('复制小红书号','Copy ID')}</button>
 <a href="https://r.rednote.com/m/6njGMBke031" target="_blank" rel="noopener noreferrer">${bi('打开小红书','Open Rednote')} ↗</a></div>
 <p>${bi('扫码或在小红书搜索账号，分享潜点照片、停车变化和出行建议。','Scan or search the ID in Rednote to share spot photos, parking updates or trip tips.')}</p></div>
 <a class="rednoteQR" href="rednote.svg" target="_blank" rel="noopener"><img src="rednote.svg" width="148" height="148" alt="${bi('放大小红书二维码','Enlarge Rednote QR code')}"></a></section>
 <section class="panel"><h2>${bi('参考资料与隐私','Sources & privacy')}</h2>
 <details><summary>${bi('首页影片与署名','Opening film and credits')} · NOAA Fisheries</summary>${filmSources()}</details>
 <p>${link(guideBase+'/blob/main/public/PHOTOS.md',bi('全部照片、作者与许可','Photo credits and licenses'))} · ${link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md',bi('地形来源','Terrain credits'))}</p>
 <p>Mapzen Terrain Tiles · ETOPO1 — NOAA · 3DEP, GMTED2010 & SRTM — USGS · Mexico — INEGI, Continental relief, 2016</p>
 <p>${bi('外部直播和图鉴由原站提供。社区照片归相应权利人所有。如需更正署名或申请移除，请通过上方小红书私信发送页面链接、作品信息和权属说明。','External webcams and species profiles are provided by their publishers. Contributors and other rights holders retain their rights. For credit corrections or removal, send the page URL, work identification and rights information privately via Rednote above.')}</p>
 <p>${bi('地点索引参考 James 的 California Dive Guide。点击照片查看地点详情及作者许可。摄于周边或历史时期的照片均标出。','The location index draws on James’s California Dive Guide. Open a spot for photo credits. Regional and historical images are labeled.')}</p>
 <p>${bi('行程与日志保存在本浏览器。发布到社区的昵称、照片、地点和文字公开可见。请勿公开住址或潜伴的联系方式。','Trip plans and logs stay in this browser. Published names, photos, locations and reports are public. Keep home addresses and buddy contact details private.')}</p>
 <button class="text" data-do="sources">${bi('数据来源与时效','Sources & freshness')} ↗</button>　${link(guideBase+'/blob/main/CONTRIBUTING.md',bi('参与开发','Contribute'))}</section></div>`
}

document.addEventListener('click', async event => {
 const button = event.target.closest('[data-copy-rednote]');
 if (!button) return;
 const id = button.closest('.rednoteCard').querySelector('.rednoteId strong');
 try {
  await navigator.clipboard.writeText(id.textContent);
  button.textContent = bi('已复制','Copied');
 } catch {
  const selection = window.getSelection();
  selection?.selectAllChildren(id);
  button.textContent = bi('请手动复制号码','Copy manually');
 }
 setTimeout(()=>{ button.textContent = bi('复制小红书号','Copy ID') },2600);
});
