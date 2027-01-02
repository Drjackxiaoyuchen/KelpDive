'use strict';
// Times are Pacific wall times. Only public site IDs leave this page for forecasts.
const rankOrigins=[
 ['Laguna Hills',33.5955,-117.659],['Laguna Beach',33.542,-117.783],['Irvine',33.684,-117.826],
 ['Dana Point',33.467,-117.698],['Newport Beach',33.619,-117.929],['Huntington Beach',33.66,-118],
 ['Long Beach',33.77,-118.19],['Redondo Beach',33.85,-118.39],['Los Angeles',34.05,-118.24],
 ['Malibu',34.025,-118.78],['San Diego',32.715,-117.161],['Monterey',36.60,-121.89]
];
const rankSports={scuba:['水肺','Scuba','life-buoy'],free:['自由潜','Freedive','waves'],spear:['渔猎','Spearfish','crosshair'],surf:['冲浪','Surf','sunset']};
const rankState={sport:'scuba',when:'',at:'08:00',radius:50,city:0};
let rankRun=0,rankMap=null,rankMarkers=[],rankTimer,rankPacks=[];
function clearRanking(){
 rankRun++;clearTimeout(rankTimer);rankMap?.remove();rankMap=null;rankMarkers=[];rankPacks=[]
}
function rankTabs(){
 return `<div class="rkTabs"><button data-go="plan" aria-pressed="${page==='plan'}">${icon('clipboard-check',16)}${bi('按地点规划','Plan by spot')}</button><button data-go="rank" aria-pressed="${page==='rank'}">${icon('map-pin',16)}${bi('按时间找点','Find by time')}</button><button data-go="compare" aria-pressed="${page==='compare'}">${icon('layers-2',16)}${bi('潜点对比','Compare')}</button></div>`
}
function rankLink(surf=false){
 return `<button class="rkLink" data-rank-open="${surf?'surf':'scuba'}">${icon('map-pin',16)}${bi('附近推荐','Nearby picks')}</button>`
}
function rankOrigin(){
 const [name,lat,lon]=rankOrigins[rankState.city];
 return kdWeekend.scope()||originPoint||{lat,lon,name}
}
function rankPage(){
 const st=rankState,days=pDays(),sat=days.find(d=>new Date(d+'T12:00Z').getUTCDay()===6&&(d!==days[0]||ptHour(Date.now())<'08:00'));
 if(!st.when)st.when=sat||days[1];
 const field=(k,l,type,extra='')=>`<label>${l}<input type="${type}" data-rfield="${k}" value="${st[k]}" ${extra}></label>`;
 return `<div class="wrap inside rkPage">${rankTabs()}
 <div class="rkHeading"><div><h1>${bi('附近推荐','Nearby picks')}</h1><p>${bi('选择到达时间，比较接下来两小时的海况。','Compare conditions for the two hours after arrival.')} · PT</p></div>
 <button class="rkLocate" data-locate>${icon('locate-fixed',17)} ${originPoint?bi('重新定位','Relocate'):bi('使用我的位置','Use my location')}</button></div>
 <div class="rkForm">
 <div class="rkSports">${Object.entries(rankSports).map(([k,[z,e,i]])=>`<button data-rsport="${k}" aria-pressed="${k===st.sport}">${icon(i,19)}${bi(z,e)}</button>`).join('')}</div>
 <div class="rkInputs"><label>${bi('出发地','From')}<select data-rfield="city">${kdWeekend.scope()?`<option selected disabled>${esc(kdWeekend.scope().name)}</option>`:originPoint?`<option selected disabled>${bi('我的位置','My location')}</option>`:''}${opts(Object.fromEntries(rankOrigins.map(([n],i)=>[i,n])),originPoint||kdWeekend.scope()?'':String(st.city))}</select></label>
 <label>${bi('直线半径','Radius')}<select data-rfield="radius">${opts(Object.fromEntries([15,25,50,100,200].map(n=>[n,dist(n)])),String(st.radius))}</select></label>
 ${field('when',bi('日期','Date'),'date',`min="${days[0]}" max="${days.at(-1)}"`)}
 ${field('at',bi('到达','Arrival'),'time')}
 <div class="rkShort">${sat?`<button data-rslot="${sat}">${bi('周六','Sat')} 08:00</button>`:''}<button data-rslot="${days[1]}">${bi('明早','Tomorrow')} 08:00</button></div></div>
 ${coastLens.profile()}</div>
 <div id="rkWeek"></div><div class="rkLine"><strong id="rkTitle" aria-live="polite"></strong><button data-rrefresh>${icon('refresh-cw',15)}${bi('刷新','Refresh')}</button></div>
 <div class="rkLayout"><div class="rkPanel"><div id="rkMap"></div><div id="rkLegend"></div></div><div id="rkList"></div></div>
 </div>`
}
function rankPool(sport,origin,radius){
 const pool=sport==='surf'?BREAKS:ATLAS.filter(a=>a.access==='shore'&&!a.wreck&&(sport==='spear'?a.free&&captainRule(a).state==='limited'&&capMatches(a,'spear'):a[sport]));
 return pool.map(a=>({a,point:gPoint(a)})).filter(x=>x.point).map(x=>({...x,km:kmBetween(origin,x.point)})).filter(x=>x.km<=radius).sort((a,b)=>a.km-b.km)
}
function rankViz(posts,id,now,includeGuests=false){
 return posts?.filter(x=>!x.hidden&&(includeGuests||!x.guest)&&x.spot===id&&num(x.visibility)&&x.visibility>=0&&x.visibility<=100&&num(x.observed)&&x.observed<=now&&now-x.observed<=86400000).sort((a,b)=>b.observed-a.observed)[0]
}
// Weights describe preferences only. A high score can never override a hold.
function rankWindow(pack,st){
 const {a,km,d,sample,cache}=pack,{sport,when,at}=st,surf=sport==='surf',now=Date.now();
 const verdict=evaluateWindow({...pack,settings:{surf,period:'白天'}},when,at);
 const {r,span=[],reasons}=verdict;
 let status=verdict.status;
 const review=msg=>{if(status==='compare')status='wait';reasons.push(msg)};
 const wave=pMax(span,'marine','wave'),wind=pMax(span,'weather','wind'),flow=pMax(span,'marine','flow')*1.94384,period=r?.marine?.swellPeriod;
 const arrival=r?.ms+Number(at.slice(3))*60000;
 const viz=surf?null:rankViz(cache.posts,a.id,now);
 const recent=viz&&arrival>=now-60000&&arrival-viz.observed<=86400000;
 if(!r&&d?.alerts?.length){
  const wall=Date.parse(when+'T'+at+'Z');
  const starts=[7,8].map(h=>wall+h*3600000).filter(ms=>localDay(ms)===when&&ptHour(ms)===at);
  const alerts=d.alerts.filter(alert=>starts.some(start=>time(alert.start)<start+7200000&&time(alert.end)>start));
  if(alerts.length){status='stop';reasons.unshift('NWS · '+[...new Set(alerts.map(a=>a.event))].join(' / '))}
 }
 const buoy=d?.buoy&&isFresh(d.buoy.time,2)&&num(d.buoy.wave)?d.buoy:null;
 const near=arrival>=now-60000&&arrival-now<=3*3600000;
 if(near&&buoy&&buoy.wave>=(surf?1.8:1))review(bi('附近浮标浪高偏大，需核实岸边实况。','Elevated waves at the nearby buoy. Verify at shore.'));
 if(recent&&viz.visibility<3)review(bi('最近实报水下能见度低于 3 米。','Recent underwater visibility below 3 m.'));
 if(sample?.kind!=='site')review(bi('仅有区域预报。','Area forecast only.'));
 if(!isFresh(cache.checked,.5))review(bi('未取得海岸通报。','Coastal bulletin unavailable.'));
 if(span.some(x=>x?.weather?.isDay!==1))review(bi('仅比较已确认的白天时段。','Daylight hours required.'));
 if(surf&&wave<.35)review(bi('预报浪小，先看直播确认是否起浪。','Small seas. Check a live cam for breaking waves.'));
 const unit=x=>num(x)?Math.max(0,Math.min(1,x)):0;
 const distanceFit=1/(1+km/30),sea=unit(1-wave),light=unit(1-wind/6),current=unit(1-flow/.5);
 const forecast=surf||st.screenOnly?null:visForecast(pack,r);
 const visibility=surf?0:visBlend(forecast,viz,recent);
 if(forecast?.grade===0)review(bi('水下能见度预期偏浑，向当地核实。','Murky outlook. Check locally.'));
 const seaFit=unit(1-Math.abs(wave-1)/1.0),swell=unit((period-4)/10);
 const factors={
  scuba:[sea*30,current*15,light*10,visibility*25,distanceFit*20],
  free:[sea*25,current*30,light*10,visibility*20,distanceFit*15],
  spear:[sea*20,current*25,light*10,visibility*30,distanceFit*15],
  surf:[seaFit*35,swell*20,light*25,distanceFit*20]
 }[sport];
 const unmatched=coastLens.fit(a,surf).length>0;
 const adjustment=near&&buoy?Math.min(10,buoy.wave*5):0;
 const score=factors.reduce((x,y)=>x+y,0)-adjustment;
 return {...pack,unmatched,forecast,arrival,status,reasons,factors,adjustment,score,wave,wind,flow,period,viz,recent,buoy,near,r}
}
function rankSort(list){
 const order={compare:0,wait:1,stop:2};
 return list.sort((x,y)=>order[x.status]-order[y.status]||Number(!!x.unmatched)-Number(!!y.unmatched)||Number(!!y.r)-Number(!!x.r)||y.score-x.score||x.km-y.km)
}
function rankWhy(x,all,sport){
 if(!x.r)return '';
 const peers=all.filter(y=>y.status===x.status&&y.r),why=[];
 const best=(fn,label)=>{
  const v=fn(x),others=peers.map(fn).filter(num);
  if(num(v)&&others.length>1&&v===Math.min(...others)&&Math.max(...others)-v>.001)why.push(label)
 };
 if(sport==='surf'){
  best(y=>Math.abs(y.wave-1),bi('最接近目标浪高','Closest to target waves'));
  best(y=>-y.period,bi('涌浪周期最长','Longest swell period'))
 }else{
  if(x.recent&&x.viz.visibility>=3)why.push(bi('有近期水下实报','Recent dive report'));
  if(x.forecast?.grade===2&&!x.forecast.limited)why.push(bi('水体预期较清','Clearer outlook'));
  best(y=>y.flow,bi('表层流最弱','Weakest current'));
  best(y=>y.wave,bi('预报浪最小','Smallest seas'))
 }
 best(y=>y.wind,bi('风最轻','Lightest wind'));best(y=>y.km,bi('距离最近','Closest'));
 return why.length?bi('同组比较 · ','In group · ')+why.slice(0,3).join(' / '):''
}
function rankCard(x,i,all,st){
 const {a,status,km,reasons,r,wave,wind,flow,period,viz,buoy,d}=x,surf=st.sport==='surf';
 const label=status==='compare'?bi('可考虑','Shortlist'):status==='stop'?bi('建议改期','Postpone'):bi('先核实','Review');
 const why=rankWhy(x,all,st.sport);
 const keys=surf?bi(['目标浪高','周期','风','距离'],['Wave fit','Period','Wind','Distance']):bi(['浪','流','风','能见度','距离'],['Waves','Current','Wind','Visibility','Distance']);
 const parts=x.factors.map((v,j)=>keys[j]+' '+v.toFixed(1)).join(' · ')+(x.adjustment?' · '+bi('浮标','Buoy')+' −'+x.adjustment.toFixed(1):'');
 const metrics=[[bi('浪高','Waves'),pVal(wave,'wave')],[bi('风速','Wind'),pVal(wind,'wind')],[bi('表层流','Current'),num(flow)?flow.toFixed(2)+' kn':'—'],[bi('涌浪周期','Swell'),num(period)?period.toFixed(1)+' s':'—']];
 const q=water[gRegion(a).toUpperCase()];
 return `<article class="rkCard ${status}" id="rkCard${i}" data-key="${a.id}">
 <div class="rkTop"><button data-rpin="${i}" title="${bi('在地图查看','Locate on map')}"><span class="rkNum">${x.tag}</span><span>${esc(a.name)}<small>${icon('map-pin',12)} ${dist(km,1)} · ${esc(gPlace(a))}</small></span></button><b>${label}</b></div>
 <div class="rkMetrics">${metrics.map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div>
 <div class="kfLine">${kf.plan(d,r)}</div>${coastLens.panel(a,x.cache,d,r,surf)}${kdArrival.panel(a)}
 ${!surf?`<div class="viRank">${visPair(x.forecast,viz,x.cache.posts,x.recent,x.arrival)}${visDetails(x.forecast,a)}</div>`:''}
 ${why&&status!=='stop'?`<p class="rkWhy">${why}</p>`:''}
 ${reasons.length?`<div class="rkWarn">${esc(reasons[0])}${reasons.length>1?`<details><summary>${bi('其余注意事项','More checks')} +${reasons.length-1}</summary>${reasons.slice(1).map(s=>`<p>${esc(s)}</p>`).join('')}</details>`:''}</div>`:''}
 ${st.sport==='spear'?`<p>${bi('仅有鳍鱼限定例外。核对鱼种、许可和实际边界。','Limited finfish exception. Check species, license and exact boundaries.')} ${link(captainRule(a).url,'CDFW')} · ${link(boundary,bi('边界','Map'))}</p>`:''}
 ${status!=='stop'&&r?`<details class="rkObs"><summary>${bi('为什么排在这里？','Why this position?')}</summary><p>${bi('同组按偏好得分排序，缺测项不加分。分数不表示安全概率。','Within each group, preference points determine order. Missing inputs add nothing. Points do not measure safety.')}</p>${parts}</details>`:''}
 <details class="rkObs"><summary>${bi('浮标实测、潮位与数据源','Buoy, tide & sources')}</summary>
 <p>${buoy?`${link(buoy.url||'https://www.ndbc.noaa.gov/','NDBC '+buoy.id)} · ${dist(buoy.km,1)} · ${pVal(buoy.wave,'wave')} · ${shoreDate(time(buoy.time))} ${kf.buoy(buoy)} ${x.near?bi('已计入','Weighted'):bi('仅供回顾','History only')}`:bi('暂无两小时内浮标观测','No buoy reading within 2 h')}</p>
 <p>${bi('到达时潮位','Arrival tide')} · ${pVal(r?.tide?.height,'height')} MLLW · ${esc(d?.tide?.name||'—')}${kf.forecast(d,'tide',true,r?.ms)}</p>
 <p>${link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo')} · ${bi('模型格点偏移','Grid offset')} ${num(d?.marine?.km)?dist(d.marine.km,1):'—'} · ${d?.time?shoreDate(time(d.time)):''}</p>
 ${kf.forecast(d,'alerts',true)}<p>${link('https://www.weather.gov/safety/ripcurrent','NWS')} ${q?link(q,bi('水质公告','Water quality')):''}</p></details>
 ${kdWeekend.toolbar(a,st.sport,st.when,st.at)}<div class="rkFoot"><button data-rpin="${i}">${icon('map',15)}${bi('地图','Map')}</button>
 ${surf?`<button data-break-id="${a.id}">${bi('冲浪指南','Surf guide')} →</button>`:`<button data-atlas="${a.id}">${bi('入口与停车','Access')}</button><button data-rplan="${a.id}">${bi('带入行程','Use in plan')} →</button>`}</div></article>`
}
function rankGuide(st){
 const pref={
  scuba:bi('水肺优先小浪和水下能见度。','Scuba favors lower waves and visibility.'),
  free:bi('自由潜更看重弱流和小浪。','Freediving prioritizes light currents and small seas.'),
  spear:bi('渔猎优先能见度和弱流。只列有明确鱼叉例外的岸点，禁捕区及规定不明的点不列入。','Spearfishing favors visibility and light currents. Only sites with specific spear exceptions are considered.'),
  surf:bi('偏好约 1 米的外海浪、较长涌浪周期和轻风。浪高并非岸边破浪高度。','Favors ~1 m seas, longer swell periods and light winds. Wave height is offshore, not breaking surf.')
 }[st.sport];
 return `<div class="rkInfo">${st.sport!=='surf'?'<div class="viKey">'+bi('能见度预期　● 偏浑　●● 一般　●●● 较清','Vis outlook　● Murky　●● Mixed　●●● Clearer')+'</div>':''}<b>${pref}</b><p>${bi('数字为候选，字母仅供比较。点击标记查看原因。','Numbers are picks. Letters are for comparison only. Tap pins for details.')}</p>
 <details><summary>${bi('排序依据与限制','Ranking method & limits')}</summary>
 <p>${bi('同级中先列符合本机偏好的点。橙县水质来自当前公告，已匹配的关闭点不推荐，范围不明或缺报时需核实。','Matches to your preferences come first within each group. Current OC closures block a pick. Uncertain coverage or missing local notices require review.')}</p>
 <p>${bi('直线距离越近越优先。风、浪、流取到达整点起连续三个小时刻度的最大值，周期和潮位取首个刻度。','Shorter straight-line distance helps. Wind, wave and current use the maximum of three hourly samples from the arrival hour. Period and tide use the first sample.')}</p>
 <p>${bi('预警重叠、已知关闭、雷暴或风 ≥6 m/s、阵风 ≥9 m/s、潜水浪高 ≥1 m、冲浪浪高 ≥1.8 m 时建议改期。筛选值是本站偏好，不能判断安全。','Overlapping alerts, closures, thunderstorms, wind ≥6 m/s, gusts ≥9 m/s, diving waves ≥1 m or surf waves ≥1.8 m trigger a hold. Filters reflect preferences, not safety limits.')}</p>
 <p>${bi('仅在三小时内出发时计入近期浮标。潜水能见度项中，同点实报到达时不超过 24 小时才计分。有预报时实报占 80%，预报占 20%。只有预报时最多给该项一半分数，远期或单一来源最多 30%。出发前仍须核实水质、现场能见度和开放情况。','Recent buoy data affects arrivals within 3 h. Site reports must be within 24 h of arrival. With both inputs, visibility uses 80% report and 20% outlook. Outlook alone can earn half the visibility points, or 30% for longer lead or single-source estimates. Recheck water quality, visibility and access on site.')}</p></details></div>`
}
function rankFocus(i,fromMap){
 const m=rankMarkers[i],card=$('#rkCard'+i);if(!m||!card)return;
 $$('.rkCard').forEach(c=>c.classList.toggle('rkActive',c===card));
 rankMarkers.forEach(pin=>{pin.setZIndexOffset(pin===m?900:0);pin.getElement()?.classList.toggle('rkActive',pin===m)});
 if(!fromMap){rankMap.setView(m.entryPoint,14,{animate:false});$('#rkMap').scrollIntoView({block:'nearest'})}
 m.openTooltip();
 if(fromMap)card.scrollIntoView({block:'nearest'})
}
function rankDraw(rows,origin){
 const m=rankMap,points=[[origin.lat,origin.lon],...rows.map(x=>[x.point.lat,x.point.lon])];
 const fit=()=>m.fitBounds(points,{padding:[34,36],maxZoom:12,animate:false});
 fit();
 L.circleMarker(points[0],{radius:7,color:'white',weight:3,fillColor:'#256beb',fillOpacity:1}).addTo(m).bindTooltip(esc(origin.name));
 const tooltip=({a,cache})=>{
  const q=coastLens.quality(a,cache);
  return q?'<br>OC · '+esc(coastLens.waterText(q)):''
 };
 rankMarkers=rows.map(({tag,a,status},i)=>L.marker(points[i+1],{title:a.name,alt:a.name,icon:L.divIcon({className:'rkPin '+status,html:`<span>${tag}</span>${rows[i].forecast?'<i class="viTicks">'+['●','●●','●●●'][rows[i].forecast.grade]+'</i>':''}`,iconSize:[31,31]})}).addTo(m).bindTooltip(esc(a.name)+tooltip(rows[i])+(rankState.sport==='surf'?'':'<br>'+bi('能见度预期 ','Vis outlook ')+visLabel(rows[i].forecast)+' · '+bi('实报 ','Reported ')+(rows[i].viz?pVal(rows[i].viz.visibility,'height'):'—')),{direction:'top',offset:[0,-13]}).on('click',()=>rankFocus(i,true)));
 // Spread close coves at overview zoom with a leader to the true entrance.
 const lines=L.layerGroup().addTo(m);
 function arrange(){
  lines.clearLayers();const used=[m.latLngToContainerPoint(points[0])];
  rankMarkers.forEach((pin,i)=>{
   const at=pin.entryPoint=points[i+1],base=m.latLngToContainerPoint(at);let p=base;
   for(let j=0;j<64&&used.some(q=>q.distanceTo(p)<45);j++){
    const angle=j*2.4,rad=46+Math.floor(j/9)*12;
    p=base.add([Math.sin(angle)*rad,Math.cos(angle)*rad]);
    if(!m.getSize().subtract([16,16]).contains(p)||p.x<16||p.y<16)p=base
   }
   used.push(p);const end=m.containerPointToLatLng(p);pin.setLatLng(end);
   if(p!==base)L.polyline([at,end],{color:'#154b5e',weight:2,interactive:false}).addTo(lines)
  })
 }
 m.on('zoomend moveend',arrange);arrange();
 $('#rkFit').onclick=fit
}
function rankPaint(packs,total){
 const st=rankState,origin=rankOrigin(),list=rankSort(packs.map(p=>rankWindow(p,st)));
 const shown=list.slice(0,5),n=shown.filter(x=>x.status==='compare').length;
 let letters=0;
 shown.forEach((x,i)=>x.tag=x.status==='compare'?String(i+1):String.fromCharCode(65+letters++));
 const week=pDays().map(date=>{
  const expired=date===localDay(Date.now())&&st.at<ptHour(Date.now());
  const group=expired?[]:date===st.when?list:packs.map(p=>rankWindow(p,{...st,when:date,screenOnly:true}));
  const count=group.filter(x=>x.status==='compare').length;
  const state=count?'compare':group.some(x=>x.status==='wait')?'wait':'stop';
  const weekday=new Intl.DateTimeFormat(KD_EN?'en-US':'zh-CN',{weekday:'short',timeZone:'UTC'}).format(Date.parse(date+'T12:00Z'));
  return `<button data-rdate="${date}" aria-pressed="${date===st.when}" ${expired?'disabled':''}><span>${weekday}</span><b>${+date.slice(5,7)}/${+date.slice(8)}</b><em class="${state}">${expired?'—':count?count+bi(' 处',' picks'):state==='wait'?bi('待查','Check'):bi('改期','Hold')}</em></button>`
 }).join('');
 $('#rkWeek').innerHTML=`<div>${(st.sport==='surf'?bi('同一时间 · 候选数','Same time · eligible sites'):bi('海况初筛（仅选中日含能见度预报）','Sea screen (vis forecast on selected day only)'))} · ${st.at} PT</div><div class="rkDays">${week}</div>`;
 const summary=n?bi('推荐候选 '+n+' 处',n+' shortlisted'):list.every(x=>x.status==='stop')?bi('暂无推荐 · 建议改期','No picks · postpone'):bi('暂无推荐 · 等待核实','No picks · review needed');
 $('#rkTitle').textContent=st.when+' · '+st.at+' PT  /  '+summary;
 const label=st.sport==='surf'?bi('浪点','surf breaks'):bi('岸点','shore sites');
 const scope=bi('比较 '+packs.length+' 个'+label,'Compared '+packs.length+' '+label)+(total>packs.length?bi('（共 '+total+' 个，取最近）',' (nearest of '+total+')'):'');
 let next='';
 if(!n){
  const options=pDays().filter(date=>date>st.when).map(date=>({date,count:packs.filter(p=>rankWindow(p,{...st,when:date,screenOnly:true}).status==='compare').length}));
  const alt=options.find(v=>v.count);
  if(alt)next=`<button class="rkAlt" data-rdate="${alt.date}">${alt.date} · ${st.at} · ${bi('初筛 '+alt.count+' 处，查看预报','See '+alt.count+' preliminary picks')} →</button>`
 }
 $('#rkLegend').innerHTML=`<div class="rkFoot"><span>${scope} · ${clock(Date.now())} PT</span><button id="rkFit">${icon('map',14)}${bi('全览','Fit all')}</button></div>${rankGuide(st)}`;
 $('#rkList').innerHTML=next+shown.map((x,i)=>rankCard(x,i,shown,st)).join('');
 rankDraw(shown,origin);kdWatch.ingest(list,st)
}
const rankRequests=new Map();
function rankRead(path,force){
 const old=rankRequests.get(path);
 if(!force&&old&&Date.now()-old.at<60000)return old.job;
 const job=readPlan(path);
 rankRequests.set(path,{job,at:Date.now()});
 return job
}
async function rankCollect(chosen,st,force,active,progress=()=>{}){
  const outlook=rankRead('api/outlook',force),packs=[],queue=[...chosen];
  await Promise.all(Array.from({length:3},async()=>{
   while(queue.length&&active()){
    const x=queue.shift(),id=x.a.id;
    const weather=planData(x.a,force);
    const when=st.screenOnly?[]:[7,8].map(h=>time(st.when+'T'+st.at+'Z')+h*3600000).filter(ms=>num(ms)&&localDay(ms)===st.when&&ptHour(ms)===st.at);
    const [{sample,d},cache,optics,reports]=await Promise.all([weather,outlook,st.sport==='surf'||when.length!==1?null:visOptics(x.point,when[0]),rankRead('api/reports?spot='+encodeURIComponent(id),force)]);
    if(!active())return;
    packs.push({...x,optics,sample,d,index:indexPlan(d),ok:true,cache:{...cache,posts:reports?.posts}});
    progress()
   }
  }));
  return packs
}
async function startRanking(force=false){
 clearRanking();const run=rankRun,st={...rankState},origin=rankOrigin(),days=pDays();
 const out=$('#rkList'),title=$('#rkTitle');if(!out)return;
 out.innerHTML='';$('#rkWeek').innerHTML='';$('#rkLegend').innerHTML=rankGuide(st);
 rankMap=reportMap('rkMap',[origin.lat,origin.lon],10);
 $('#slSkill').parentElement.hidden=st.sport==='surf';
 $$('.rkSports button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rsport===st.sport)));
 if(!days.includes(st.when)||!st.at||st.when===days[0]&&st.at<ptHour(Date.now())){
  title.textContent=bi('请选择未来七天内尚未过去的时间。','Choose a future time within seven days.');return
 }
 const pool=rankPool(st.sport,origin,st.radius),chosen=pool.slice(0,10);
 if(!chosen.length){
  title.textContent=bi('范围内没有符合条件的地点。','No eligible spots in range.');
  out.innerHTML=`<p class="rkInfo">${bi('试试扩大半径、换城市或切换活动。','Try a wider radius, another city or activity.')}</p>`;return
 }
 let done=0;
 function progress(){title.textContent=st.when+' · '+st.at+' PT  /  '+bi('正在核对海况 ','Checking sites ')+done+' / '+chosen.length}
 progress();
 try{
  const packs=await rankCollect(chosen,st,force,()=>run===rankRun,()=>{done++;progress()});
  if(run!==rankRun)return;
  rankPacks=packs;rankPaint(packs,pool.length);
  rankTimer=setTimeout(()=>{if(page==='rank')startRanking(true)},300000)
 }catch(err){if(run===rankRun){console.warn(err);title.textContent=bi('暂时无法比较，请刷新。','Comparison unavailable. Refresh to retry.')}}
}
document.addEventListener('change',e=>{
 if(e.target.id==='slSkill'){coastLens.setProfile(false);if(page==='rank')startRanking();return}
 const k=e.target.dataset.rfield;if(!k)return;
 if(k==='city'){kdWeekend.clear();originPoint=null;rankState.city=Number(e.target.value);render();return}
 rankState[k]=k==='radius'?Number(e.target.value):e.target.value;startRanking()
});
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if(d.rankOpen){kdWeekend.clear();rankState.sport=d.rankOpen;location.hash='rank';return}
 if(page==='me'&&e.target.closest('#slSteps')){coastLens.setProfile(true);$('.slProfile').outerHTML=coastLens.profile();return}
 if(page!=='rank')return;
 if(e.target.closest('#slSteps')){
  coastLens.setProfile(true);
  $('#slSteps').setAttribute('aria-pressed',String($('#slSteps').getAttribute('aria-pressed')!=='true'));
  startRanking();return
 }
 if(d.rsport){rankState.sport=d.rsport;startRanking()}
 if(d.rslot||d.rdate){
  rankState.when=d.rslot||d.rdate;
  if(d.rslot)rankState.at='08:00';
  for(const key of ['when','at'])$('[data-rfield="'+key+'"]').value=rankState[key];
  startRanking()
 }
 if('rrefresh' in d)startRanking(true);
 if(d.rpin!==undefined)rankFocus(+d.rpin,false);
 if(d.rplan){
  const a=atlasItem(d.rplan);if(!a||!rankPacks.some(p=>p.a===a))return;
  rankTrip(a,rankState)
 }
});
function rankTrip(a,{when,at,sport}){
  Object.assign(trip,{id:a.id,access:a.access,date:when,at,period:'白天',type:sport==='scuba'?'水肺':'自由潜',purpose:sport==='spear'?'渔猎':'观光',target:'鱼类',gas:false});
  if(trip.level.startsWith('Tech'))trip.level='OW';
  syncTrip();
  if(page==='plan'){render();scrollTo(0,0)}else location.hash='plan'
}
