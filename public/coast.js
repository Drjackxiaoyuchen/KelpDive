let coastStations=[], lastStations=0, stationJob=null, surfData=null, surfPending=false, surfId=null, surfCall=0;
let wxStep=3, wxDay=0, wxHour=null, stationTab='wave', fixedPoint=null;
function coastActions(){
 const acts=[['scuba','水肺','waves-ladder'],['free','自由潜','waves'],['boat','船潜','ship'],['spear','渔猎','crosshair'],['line','海钓','fishing-rod'],['lobster','龙虾','shell']];
 return rankLink()+acts.map(([id,t,i])=>`<button data-sport="${id}">${icon(i,17)}${t}</button>`).join('')+`<button data-go="surf">${icon('sunset',17)}冲浪</button><button data-go="live"><i class="redDot"></i>海岸直播</button><button data-go="community">${icon('radio',17)}社区快报</button>`
}
function currentHistory(r,p,i){
 fixedPoint=r?{r,p,i}:null;
 const b=$('#flowPlot');if(!b)return;
 if(!r){b.innerHTML='';return}
 const rows=r.frames.map((f,j)=>{
  const pt=f.points.find(a=>Math.abs(a[0]-p[0])<1e-5&&Math.abs(a[1]-p[1])<1e-5);
  const v=pt?Math.hypot(pt[2],pt[3])*1.94384:null;
  return {v,t:clock(f.time),deg:pt&&v?(Math.atan2(pt[2],pt[3])*180/Math.PI+360)%360:null}
 });
 b.innerHTML=`<div class="flowHead"><b>${icon('activity',17)} 同一格点的流速 · kn</b><small>${r.kind==='model'?'SMOC 模型':'HF 雷达'}　${p[0].toFixed(3)}°N ${Math.abs(p[1]).toFixed(3)}°W</small></div><div class="kfLine">${r.kind==='model'?'':bi('最新一帧','Latest frame')} ${kf.flow(r,r.frames.at(-1))}</div><div class="velocity">${rows.map(({v,t,deg},j)=>`<div class="${i===j?'nowV':''}">${arrow3(deg)}<b>${signed(v,2)}</b><span><i style="height:${Math.min(100,(v||0)*100/Math.max(.1,...rows.map(x=>x.v||0)))}%"></i></span><small>${t}</small></div>`).join('')}</div><small>箭头指流往方向 · 空白为缺测 · 地图选点或回放切换格点后，本表按新坐标重查。</small>`
}
function arrow3(deg){return num(deg)?`<i class="dir3" style="transform:rotate(${deg}deg)">${icon('arrow-up',16)}</i>`:'—'}
function pickedBreak(){return BREAKS.find(s=>s.id===surfId)||BREAKS[0]}
function pickBreak(id){
 surfId=id;save('break',id);surfData=null;wxHour=null;wxDay=0;
 if(page==='surf'){render();scrollTo(0,0)}else location.hash='surf'
}
function nearestBreak(){return [...BREAKS].sort((a,b)=>distance(a)-distance(b))[0]}
function surfPage(){
 surfId=surfId||get('break','doheny');let s=pickedBreak();
 return `<div class="wrap coastPage"><div class="cHeading"><div><span class="eyebrow3">SURF GUIDE　/　${county[s.county]}</span><h1>冲浪指南</h1></div><div>${rankLink(true)} <button class="cSoft" data-near-break>${icon('locate-fixed',16)}${originPoint?"最近浪点":"定位浪点"}</button> <button data-surf-cam class="primary">${icon('video',17)}海岸直播</button></div></div>
 <div class="breaks3">${[...BREAKS].sort((a,b)=>distance(a)-distance(b)).map(x=>`<button class="${x.id===s.id?'on':''}" data-break-id="${x.id}"><b>${x.name}</b><small>${dist(distance(x),1)} · ${x.style.split(' · ')[0]}</small></button>`).join('')}</div>
 <div class="gSurf" data-daily="${s.id}">${gConditions(s,false)}</div><div id="surfLens"></div>${kdArrival.panel(s)}${kdWeekend.toolbar(s,"surf")}<div class="surfStack"><div class="surfHero"><div id="surfMap"></div><div class="breakBadge"><span>${icon('map-pin',15)} ${s.city}</span><h2>${s.name}</h2></div><button class="sfFlowBtn" type="button"></button><div id="breakDial"></div><div id="surfNow"></div></div>
 <section class="panel breakNote"><div class="panelHead"><h2>${icon('flag')}今日岸边</h2>${link('https://forecast.weather.gov/product.php?issuedby='+(s.county==='LA'?'LOX':'SGX')+'&product=SRF&site=NWS','NWS')}</div><div id="surfSafety"></div><p class="surfFlowNote">${bi("地图箭头指向表层流的去向，不能判断岸边离岸流。","Flow arrows show where surface water moves. Check rip risk separately.")} <button class="text" data-sf-info>${bi("来源","Sources")}</button></p><h3>${s.style}</h3><p>${s.note}</p><div class="links">${link(s.url,'当地指引')} ${link(water[s.county],'水质与关闭')}<button class="text" data-feed-filter="alert" data-scope3="${s.county}">警报动态 ↗</button></div></section></div>
 <div id="spotNews"></div><section class="panel">${gArrival(s)}</section><div id="wxPanel"></div><div id="stationPanel"></div>
 <section class="panel brief3"><h2>${icon('book-open')} 在岸上先看什么</h2><div><p><b>01　先看分区和旗色</b>核对救生员公告、开放范围和水质。大浪、雷暴、强离岸流也会威胁冲浪者，取消潜水并不意味着适合换板下水。</p><p><b>02　比较风和浪组</b>看阵风相对平均风的变化，再比较涌浪来向和周期。区域碎浪、浮标有效浪高与实际浪面高度各有不同。</p><p><b>03　找退路</b>从岸上观察多个浪组、沿岸漂移和桩基。先确认起乘区和回岸路线，超出经验范围就留在岸上。${link('https://www.weather.gov/safety/dangerous-currents','NWS 水流指引')}</p></div></section></div>`
}
function mountSurf(){
 const s=pickedBreak(),a=$('.breaks3'),b=$('.breaks3 .on');
 if(b)a.scrollLeft=Math.max(0,b.offsetLeft+b.offsetWidth-a.clientWidth+10);
 if(!map){
 map=L.map('surfMap',{attributionControl:false,scrollWheelZoom:false,zoomControl:false,minZoom:9,maxZoom:12,zoomAnimation:false}).setView([s.lat,s.lon],10);
 const m=map;
 const bathymetry=L.imageOverlay('assets/bight.png',[m.unproject([170*256,406*256],10),m.unproject([182*256,417*256],10)]).addTo(m);
 mountBreakFlow(m,bathymetry,s);
 const p=m.project([s.lat,s.lon]);m.setView(m.unproject(p.subtract([m.getSize().x*.04,-18])),10);
 for(let x of [...BREAKS.filter(x=>x!==s),s])L.circleMarker([x.lat,x.lon],{radius:x===s?9:6,fillOpacity:1,fillColor:x===s?'#54f3d8':'#ffb260',weight:2,color:'white'}).addTo(m).bindTooltip(x.name).on('click',()=>pickBreak(x.id));
 L.control.zoom({position:'bottomleft'}).addTo(m);
 L.control.attribution({prefix:false,position:'topright'}).addTo(m).addAttribution('<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen</a>');
 }
 fetchStations();renderStations(s);refreshBreak()
}
async function refreshBreak(){
 const n=++surfCall,s=pickedBreak();surfPending=true;
 if(surfData?.site!==s.id||!isFresh(surfData?.time,.5))surfData=null;
 drawBreak();
 try{let x=await oceanData(s,d=>{if(n===surfCall){surfData=d;drawBreak()}});if(n===surfCall&&x.site===s.id&&isFresh(x.time,.5))surfData=x}
 catch{if(n===surfCall)surfData=null}
 finally{if(n===surfCall){surfPending=false;drawBreak()}}
}
function drawBreak(){
 if(page!=='surf')return;
 coastLens.renderBlock($('#surfLens'),pickedBreak(),gCache,surfForecast?.source,Math.floor(Date.now()/hour)*hour,true);
 const d=surfData,s=pickedBreak(),w=d?.weather?.current||{},f=d?.surf,b=d?.buoy;
 const sea=d?.marine?.hourly?.find(x=>time(x.time)<=Date.now()&&time(x.time)>Date.now()-hour);
 const r=num(sea?.swell)?sea:surfForecast?.get(Math.floor(Date.now()/hour)*hour)||{};
 const k=surfPending?'载入中…':'待核实';
 $('#breakDial').innerHTML=`<div class="dial3"><span>N</span><span>E</span><span>S</span><span>W</span>${[[w.dir,'#9aee86'],[r.swellDir,'#4de3fe']].map(([dir,c],i)=>num(dir)?`<i style="--length:${i?37:28}%;background:${c};transform:rotate(${dir}deg)"></i>`:'').join('')}<b></b></div><small>风 · <em>涌浪</em> 来向</small>`;
 $('#surfNow').innerHTML=`<div><small>模型风 · ${direction(w.dir)||'—'}</small><b>${val(w.wind,'wind')} ${units('wind')}</b><small>阵风 ${val(w.gust,'wind')}</small>${num(w.wind)?kf.forecast(d,'weather',false,w.time):''}</div><div><small>涌浪 · ${direction(r.swellDir)||'—'}</small><b>${val(r.swell,'wave')} ${units('wave')}</b><small>周期 ${signed(r.swellPeriod)} s</small>${num(r.swell)?r===sea?kf.forecast(d,'swell',false,r.time):kf.forecast(surfForecast?.source,'marine',true,r.time):''}</div><div><small>水温 · 浮标</small><b>${val(b?.water,'water')} ${units('water')}</b><small>${b?dist(b.km,1)+' · '+clock(b.time):k}</small>${num(b?.water)?kf.obs('NDBC',b.time):''}</div>`;
 $('#surfSafety').innerHTML=`<div class="warn3 ${f?.risk==='High'?'bad3':''}">${icon('triangle-alert')} 离岸流风险 · ${esc(({High:'高 · 请远离水域',Moderate:'中等',Low:'低'})[f?.risk]||k)}</div><div class="dataRow"><span>区域碎浪</span><b>${esc(f?translateSurf(f.height):k)}</b></div><div class="dataRow"><span>雷暴可能性</span><b>${esc(({Chance:'有可能',None:'无',Likely:'可能性较高','Slight Chance':'小概率'})[f?.storm]||f?.storm||k)}</b></div><small>${f?date(f.time)+' '+clock(f.time)+' PT · NWS 分区预报':'请查看官方预报'}　<button data-wx-refresh class="text">${surfPending?'更新中':'刷新'}</button></small>${kf.nws(f)}`;
 wxRender()
}
function wxRender(){
 const root=$('#wxPanel');if(!root)return;
 const surf=page==='surf',d=surf?surfData:data,pending=surf?surfPending:loading;
 const target=day(Date.now()+(24*wxDay+12-Number(clock(Date.now()).slice(0,2)))*hour);
 let bag=new Map();
 for(const key of ['weather','marine','tide'])for(const r of d?.[key]?.hourly||[]){
  const t=time(r.time);
  if(day(t)!==target||Number(clock(t).slice(0,2))%wxStep)continue;
  const x=bag.get(t)||{t};x[key]=r;bag.set(t,x)
 }
 if(surf&&surfForecast)for(const [t,model] of surfForecast){
  if(day(t)!==target||Number(clock(t).slice(0,2))%wxStep)continue;
  const row=bag.get(t)||{t};
  if(!num(row.marine?.swell))row.marine=model;
  bag.set(t,row)
 }
 let rows=Array.from(bag.values()).sort((a,b)=>a.t-b.t);
 let i=rows.findIndex(x=>x.t===wxHour);
 if(i<0)i=wxDay===0?Math.max(0,rows.filter(x=>x.t<=Date.now()).length-1):0;
 let r=rows[i]||{},w=r.weather||{},m=r.marine||{};
 const top=`<div class="panelHead"><h2>${icon('wind',21)} 风浪对照</h2><div class="cGroup">${['今天','明天','后天'].map((k,j)=>`<button data-wday="${j}" aria-pressed="${wxDay===j}">${k}</button>`).join('')}</div></div>`;
 if(!rows.length){root.innerHTML=`<section class="panel wx3">${top}<p class="note">${pending?'读取逐小时风、阵风、云量和气压…':'没有可用数据。'} <button data-wx-refresh>重新获取</button></p></section>`;return}
 function wxAge(idx,type){
  if(type==='height')return kf.forecast(d,'tide');
  if(surf&&(idx===6||idx===7))return kf.forecast(surfForecast?.source,'marine',true);
  if(idx!==4&&idx!==5)return kf.forecast(d,'weather');
  const waves=rows.filter(x=>num(x.marine?.swell));
  const backup=x=>surf&&x.marine===surfForecast?.get(x.t);
  return (waves.some(x=>!backup(x))?kf.forecast(d,'swell'):'')+(waves.some(backup)?kf.forecast(surfForecast.source,'marine',true):'')
 }
 const grid=[
 ['天气','',x=>icon(sky(x.weather?.code)[1],18)],
 ['风来向','',x=>num(x.weather?.dir)?arrow3(x.weather.dir)+direction(x.weather.dir):'—'],
 ['风速',units('wind'),x=>x.weather?.wind,20,'wind'],
 ['阵风',units('wind'),x=>x.weather?.gust,24,'wind'],
 ['涌浪',units('wave'),x=>x.marine?.swell,3,'wave'],
 ['涌浪周期','s',x=>x.marine?.swellPeriod,18,'period'],
 ...(surf?[
 [bi('模型表层流','Modeled flow'),'kn',x=>{const n=surfForecast?.get(x.t)?.flow;return num(n)?(n*1.94384).toFixed(2):'—'}],
 [bi('流去向','Flow to'),'°',x=>{const n=surfForecast?.get(x.t)?.flowDir;return num(n)?arrow3(n)+Math.round(n)%360+'°':'—'}]
 ]:[]),
 ['潮位',units('height'),x=>x.tide?.height,2.5,'height'],
 ['降水','mm',x=>x.weather?.precip,5],
 ['云量','%',x=>x.weather?.cloud,100],
 ['气压','hPa',x=>x.weather?.pressure,null],
 ['湿度','%',x=>x.weather?.rh,null]
 ];
 root.innerHTML=`<section class="panel wx3">${top}<div class="wxPick"><div><b>${date(r.t)}　${clock(r.t)} PT</b>　${sky(w.code)[0]} ${val(w.air,'air')}${units('air')}　<span>大气能见度 ${num(w.airvis)?dist(w.airvis/1000,1):'—'}</span></div><div class="cGroup">${[3,1].map(t=>`<button data-step3="${t}" aria-pressed="${wxStep===t}">${t} h</button>`).join('')}</div></div>
 <div class="wxScroll"><table><thead><tr><th>加州时间</th>${rows.map((x,j)=>`<td class="${i===j?'sel3':''}"><button data-hour3="${x.t}">${clock(x.t)}</button></td>`).join('')}</tr></thead><tbody>${grid.map(([label,u,read,max,type],idx)=>`<tr><th>${label} <small>${u}</small>${wxAge(idx,type)}</th>${rows.map((x,j)=>{
 const v=read(x),heat=max&&num(v)?Math.min(1,Math.max(0,v/max)):0,cl=heat>.74?'#ffbb83':heat>.49?'#ffe0a1':heat>.25?'#abe9df':'#dcf2fa';
 return `<td class="${i===j?'sel3':''}" data-wcell="${x.t}" style="background:${max&&num(v)?cl:''}">${typeof v==='string'?v:num(v)?val(v,type,type==='height'?2:['hPa','%'].includes(u)?0:1):'—'}</td>`
 }).join('')}</tr>`).join('')}</tbody></table></div>
 <div class="cNotes">${surf?bi('表层流为逐时模型，箭头指流去向。与上方最新海域流场的时间和来源可能不同。','Hourly modeled flow points downstream. Map time and source may differ.')+' '+link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo')+' · ':''}${link('https://open-meteo.com/en/docs/gfs-api','NOAA / NCEP 天气模型')} · ${link('https://open-meteo.com/en/docs/marine-weather-api',surf?bi('涌浪 · Météo-France / Open-Meteo','Swell · Météo-France / Open-Meteo'):'Météo-France 涌浪')} · ${d?.tide?link(d.tide.url,esc(d.tide.name)+(d.tide.cached?' 存档':'')):'潮位缺测'} · 颜色按各行数值分级，不作安全评分。大气视距与水下视距不同。</div></section>`;
 const scroll=root.querySelector('.wxScroll'),col=scroll.querySelector('.sel3');
 scroll.scrollLeft=Math.max(0,col.offsetLeft-scroll.clientWidth/2)
}
async function fetchStations(){
 if(stationJob||Date.now()-lastStations<290000)return;
 stationJob=fetch('/api/stations',{signal:AbortSignal.timeout(9500)});
 try{const r=await stationJob,x=await r.json();coastStations=Array.isArray(x)?x:[]}catch{coastStations=[]}
 finally{lastStations=Date.now();stationJob=null;field?.drawSites();renderStations(page==='surf'?pickedBreak():site)}
}
function nearStations(s,key){
 return coastStations.filter(x=>isFresh(x.time,2)&&num(x[key])).sort((a,b)=>kmBetween(a,s)-kmBetween(b,s))
}
function stationInfo(x,s){
 let line=(l,v)=>`<div class="dataRow"><span>${l}</span><b>${v}</b></div>`;
 return `<p>${x.src==='METAR'?'机场风 · 可能受内陆地形影响':'海洋观测站'} · ${dist(kmBetween(x,s),1)} · ${date(x.time)} ${clock(x.time)} PT</p>${kf.obs(x.src,x.time)}${num(x.wind)?line('风速 · 来向',val(x.wind,'wind')+' '+units('wind')+' '+direction(x.dir))+line('阵风',val(x.gust,'wind')+' '+units('wind')):''}${num(x.wave)?line('有效浪高 · 来向',val(x.wave,'wave')+' '+units('wave')+' '+direction(x.waveDir))+line('主导周期',signed(x.period)+' s'):''}${num(x.water)?line('水温',val(x.water,'water')+units('water')):''}<p>${link(x.url,esc(x.id)+' 站点原报')}</p>`
}
function stationPins(mark,m){
 let occupied=[];
 for(const x of [...nearStations(site,'wave'),...nearStations(site,'wind')]){
 let p=m.latLngToContainerPoint([x.lat,x.lon]);if(occupied.some(y=>Math.abs(y.x-p.x)<67&&Math.abs(y.y-p.y)<30))continue;
 occupied.push(p);
 let k=num(x.wave)?'wave':'wind';
 mark(x.lat,x.lon,'obsPin',`<button>${icon(k==='wave'?'waves':'wind',14)}${val(x[k],k)}${units(k)}</button>`,()=>show(esc(x.name),stationInfo(x,site)),980,x.id)
 }
}
function renderStations(s){
 const root=$('#stationPanel');if(!root)return;
 const list=nearStations(s,stationTab).slice(0,6);
 root.innerHTML=`<section class="panel stations3"><div class="panelHead"><h2>${icon('radio-tower')} 附近实测</h2><div class="cGroup"><button data-stationtab="wave" aria-pressed="${stationTab==='wave'}">浮标浪高</button><button data-stationtab="wind" aria-pressed="${stationTab==='wind'}">实测风</button></div></div><div class="stationGrid">${list.map(x=>`<button data-station3="${x.id}"><span><b>${esc(x.name)}</b><small>${dist(kmBetween(x,s),1)} · ${clock(x.time)} PT</small>${kf.obs(x.src,x.time)}</span><span>${arrow3(stationTab==='wave'?x.waveDir:x.dir)} <b>${val(x[stationTab],stationTab)} ${units(stationTab)}</b><small>${stationTab==='wave'?'周期 '+signed(x.period)+' s':'阵风 '+val(x.gust,'wind')+' '+units('wind')}</small></span></button>`).join('')||`<p>${lastStations?'近两小时暂无有效观测。':'正在读取实测站…'}</p>`}</div><small>按距 ${s.name} 的直线距离排序 · 仅列两小时内报告 · 箭头指来向。机场风不代表海上风。</small></section>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-wcell]');if(!b)return;
 const d=b.dataset;
 if("surfCam"in d)pickCoastCam(({doheny:"dana",thalia:"laguna",sanc:"sanc",sanonofre:"sanc",hbpier:"hbn",hbstate:"hbs",newportpier:"newpier",manhattan:"smp",ljshore:"shores"})[surfId]);if(d.sport)openDiscipline(d.sport);
 if(d.breakId)pickBreak(d.breakId);
 if("nearBreak"in d){if(originPoint)pickBreak(nearestBreak().id);else locate()}
 if('wxRefresh'in d){if(page==='surf'){refreshBreak();surfFlowRefresh?.(true)}else load()}
 if(d.wday||d.step3||d.hour3||d.wcell){
  if(d.wday){wxDay=+d.wday;wxHour=null}
  if(d.step3)wxStep=+d.step3;
  if(d.hour3||d.wcell)wxHour=+(d.hour3||d.wcell);
  wxRender()
 }
 if(d.stationtab){stationTab=d.stationtab;renderStations(page==='surf'?pickedBreak():site)}
 if(d.station3){const x=coastStations.find(x=>x.id===d.station3);if(x)show(esc(x.name),stationInfo(x,page==='surf'?pickedBreak():site))}
});
function coastWake(){if(document.hidden)return;
 if(page==='live')camWeather();
 if(page==='surf'&&!surfPending&&(!surfData||!isFresh(surfData.time,5/60)))refreshBreak();
 if(['home','surf'].includes(page))fetchStations()
}
setInterval(coastWake,60000);document.addEventListener('visibilitychange',coastWake);

const camRef3={laguna:'thalia',newport:'newportpier',newpier:'newportpier',sanc:'sanc',monarch:'salt',dana:'doheny',hbn:'hbpier',hbs:'hbpier',scripps:'ljshore',shores:'ljshore',smp:'manhattan'};
const camCache3=new Map();
async function camWeather(){
 const panel=$('#camWeather3');if(!panel||panel.dataset.busy)return;
 const s=[...BREAKS,...SITES].find(x=>x.id===camRef3[panel.dataset.cam]);if(!s)return;
 let d=camCache3.get(s.id);
 if(!d||!isFresh(d.time,5/60)){
 panel.dataset.busy='1';panel.innerHTML='<small>正在查询 '+s.name+' 风浪…</small>';
 try{d=await oceanData(s);if(d.site!==s.id||!isFresh(d.time,.5))throw Error();camCache3.set(s.id,d)}
 catch{panel.innerHTML='<small>风浪暂不可用</small><button class="text" data-cam-retry>重试</button>';return}
 finally{delete panel.dataset.busy}
 }
 const w=d.weather?.current,b=d.buoy;
 panel.innerHTML=`<div class="camHead3">${s.name} · 周边参考点 <small>${date(d.time)} ${clock(d.time)} PT 查询</small></div>
 <div class="camWx3"><div><small>浮标有效浪高</small><b>${val(b?.wave,'wave')} ${units('wave')}</b><small>${b?dist(b.km,1)+' · '+clock(b.time)+' PT':'缺测'}</small>${kf.buoy(b)}</div><div><small>模型风速</small><b>${val(w?.wind,'wind')} ${units('wind')}</b><small>${direction(w?.dir)} · 阵风 ${val(w?.gust,'wind')}</small>${num(w?.wind)?kf.forecast(d,'weather',false,w.time):''}</div><div><small>离岸流风险</small><b class="${d.surf?.risk==='High'?'camHigh':''}">${({High:'高',Moderate:'中等',Low:'低'})[d.surf?.risk]||'待查'}</b>${kf.nws(d.surf)||'<small>NWS 分区预报</small>'}</div></div>`
}
let zoneReq3=0,zoneCache3=[],zoneFetch3=0;
const zoneTitle3={650:'圣巴巴拉海峡东部',655:'Point Mugu 至 San Mateo · Catalina',673:'Point Sal 至 Santa Cruz 岛外海',676:'Santa Cruz 岛至 San Clemente 岛外海',740:'San Mateo 至墨西哥边界 · 0–10 海里',745:'San Mateo 至墨西哥边界 · 10–60 海里'};
async function showZone3(id){
 const n=++zoneReq3,url='https://marine.weather.gov/MapClick.php?zoneid=PZZ'+id;
 show('船长简报 · 航区风浪',`<select id="zone3" aria-label="海上预报分区">${Object.entries(zoneTitle3).map(([z,l])=>`<option value="${z}" ${z===id?'selected':''}>PZZ${z} · ${l}</option>`).join('')}</select><div id="zoneBody3">正在查询 NWS 海上预报…</div><p>${link(url,'NWS 最新原报')}　${link('https://www.weather.gov/marine/'+(+id>=740?'sgxmz':'loxmz'),'核对分区图')}</p><small>所选分区仅供初筛。跨区出航须分别核对去程、潜点、返程与临时海上警报。英文预报保留原单位，kt 为节，ft 为英尺。</small>`);
 $('#zone3').onchange=e=>showZone3(e.target.value);
 if(!zoneCache3.length||Date.now()-zoneFetch3>300000){
 try{const res=await fetch('/api/passage',{signal:AbortSignal.timeout(8500)});zoneCache3=await res.json();zoneFetch3=Date.now()}catch{zoneCache3=[]}
 }
 if(!$('#zoneBody3')||n!==zoneReq3)return;
 const s=zoneCache3.find(z=>z.id==='PZZ'+id&&isFresh(z.time,12)&&time(z.expires)>Date.now());
 $('#zoneBody3').innerHTML=s?`<p>${s.id} · ${date(s.time)} ${clock(s.time)} PT 发布</p>${kf.nws(s)}${s.alerts.map(a=>`<div class="warn3 bad3">${icon('triangle-alert')}${esc(a)}</div>`).join('')}${s.rows.map(a=>`<h4>${esc(a.label)}</h4><p>${esc(a.body)}</p>`).join('')}`:'当前分区预报暂不可用，请直接查看官方原报。'
}
document.addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(d?.zone3)showZone3(d.zone3);if(d?.camRetry!==undefined)camWeather()});


let stopBreakFlow,surfFlowRefresh,surfForecast;
function mountBreakFlow(m,overlay,spot){
 const el=m.getContainer(),btn=$('.sfFlowBtn'),canvas=L.DomUtil.create('canvas','flowCanvas',el);
 const brush=flowPainter(el,m,overlay,canvas,paint);
 let active=true,moving=false,enabled=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frameId,last=0,fieldData=null,reading='',latest=0,turn=0;
 surfForecast=null;
 function paint(){
  if(!active)return;
  brush.rebuild(fieldData,fieldData?.frames.length-1)
 }
 function animate(t){
  if(!active||!enabled||!fieldData)return;
  if(t-last>=32){if(!moving)brush.advance(Math.min(.05,(t-last)/1000));last=t}
  frameId=requestAnimationFrame(animate)
 }
 function redraw(){
  cancelAnimationFrame(frameId);
  btn.innerHTML=reading+(fieldData?icon(enabled?'pause':'play',14):icon('refresh-cw',14));
  btn.setAttribute('aria-pressed',String(!!fieldData&&enabled));
  btn.dataset.ready=fieldData?'yes':'no';
  btn.title=fieldData?(enabled?bi('暂停表层流动画','Pause surface flow'):bi('播放表层流动画','Animate surface flow')):bi('重新获取','Retry');
  if(fieldData&&enabled)frameId=requestAnimationFrame(animate)
 }
 async function refresh(force=false){
  const mark=++turn;
  if(!fieldData){reading=bi('读取表层流…','Loading currents…');redraw()}
  planData(spot,force).then(({d})=>{
   if(!active||turn!==mark)return;
   surfForecast=new Map((isFresh(d?.time,.5)?d.marine?.hourly||[]:[]).map(row=>[time(row.time),row]));
   surfForecast.source=d;
   drawBreak()
  });
  const fresh=await readRadar(force,spot);
  if(!active||mark!==turn)return;
  latest=Date.now();
  fieldData=currentCoverage(fresh,spot)?fresh:null;
  if(!fieldData)reading=bi('表层流缺测 · 重试','No flow data · Retry');
  else{
   const frame=fieldData.frames.at(-1);
   const pts=frame.points.map(p=>({p,km:kmBetween(spot,{lat:p[0],lon:p[1]})})).sort((a,b)=>a.km-b.km);
   const {p,km}=pts[0],speed=Math.hypot(p[2],p[3]),degrees=(Math.atan2(p[2],p[3])*180/Math.PI+360)%360;
   const src=fieldData.kind==='model'?bi('SMOC 模型','SMOC model'):bi('HF 雷达','HF radar');
   reading=`<span><b>${bi('表层流','Surface')} · ${(speed*1.94384).toFixed(2)} kn ${speed?arrow3(degrees)+Math.round(degrees)%360+'°':''}</b><small>${src} · ${clock(frame.time)} PT · ${dist(km,1)}</small>${kf.flow(fieldData,frame)}</span>`
  }
  paint();redraw()
 }
 btn.onclick=()=>{if(!fieldData){refresh(true);return}enabled=!enabled;redraw()};
 paint();
 m.on('movestart',()=>{moving=true;canvas.style.visibility='hidden'}).on('moveend resize',()=>{moving=false;paint();canvas.style.visibility='visible'});
 const check=()=>{if(!document.hidden&&(Date.now()-latest>=600000||!currentCoverage(fieldData,spot)))refresh(true)};
 window.addEventListener('online',check);
 const timer=setInterval(check,90000);document.addEventListener('visibilitychange',check);
 stopBreakFlow=()=>{active=false;brush.remove();window.removeEventListener('online',check);clearInterval(timer);cancelAnimationFrame(frameId);document.removeEventListener('visibilitychange',check);surfForecast=null;stopBreakFlow=surfFlowRefresh=null};
 surfFlowRefresh=refresh;refresh()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-sf-info]'))radarHelp()})
