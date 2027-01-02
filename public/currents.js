let originPoint=null, geoStatus='', field=null, radar=null, radarJob=null, lastRadarCheck=0;
const locationOrigin=()=>originPoint||{lat:33.5955,lon:-117.659,name:'Laguna Hills'};
const kmBetween=(a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lon-b.lon)*r/2)**2)))};
function locate(){
 if(geoStatus==='pending')return;
 function fail(){geoStatus='';show('定位未获得',`<p>当前按 ${esc(locationOrigin().name)} 计算距离。可在浏览器中允许位置访问，或手动选择附近海滩。</p><button data-do="choose" class="primary">选择海滩</button>`)}
 if(!navigator.geolocation)return fail();
 geoStatus='pending';$$('[data-locate]').forEach(b=>{b.title='正在定位';b.classList.add('waiting')});
 navigator.geolocation.getCurrentPosition(pos=>{
  geoStatus='';const {latitude:lat,longitude:lon,accuracy}=pos.coords;
  originPoint={lat,lon,name:'我的位置',accuracy};const closest=[...SITES].sort((a,b)=>distance(a)-distance(b))[0];
  const nearby=distance(closest)<=100;
  if(page==='rank')kdWeekend.clear();
  if(page==="surf"&&nearby)pickBreak(nearestBreak().id);else if(page==='home'&&nearby)select(closest.id);else render();
  if(!nearby)show('已定位 · 超出海况范围',`<p>最近的已接入潜点是 ${closest.name}，距离约 ${dist(distance(closest))}。当前继续显示南加州海岸。距离已按实际位置更新。</p>`);
 },()=>{$$('.waiting').forEach(e=>e.classList.remove('waiting'));fail()},{timeout:9000,maximumAge:60000,enableHighAccuracy:true})
}
function currentHome(){
 return `<section id="oceanStage"><div id="oceanMap" aria-label="南加州表层洋流地图"></div>
 <div class="scope">
 <section class="glass station"><div class="locator"><button data-locate title="使用浏览器定位">${icon('locate-fixed',15)}${esc(locationOrigin().name)}</button><span>直线 ${dist(distance(site),1)}</span>${originPoint?'<button data-clear-geo>清除</button>':''}</div>
 <div class="stationName"><button data-do="choose">${site.name}${icon('chevron-down',20)}</button>${fav(site)}</div>
 <div class="stationSub">${site.city} · ${county[site.county]}</div>
 <div id="reading" aria-live="polite">正在获取表层流…</div>
 <div class="stationButtons"><button data-do="details">${icon('info',15)}潜点详情</button><button data-go="fish">${icon('shield-check',16)}${rule(site)}</button></div></section>
 <aside class="maptools glass"><button aria-label="定位到我的位置" title="定位并选择最近潜点" data-locate>${icon('locate-fixed')}</button><button title="放大" data-map="in">${icon('plus')}</button><button title="缩小" data-map="out">${icon('minus')}</button><button title="回到所选潜点" data-map="reset">${icon('crosshair')}</button><button title="全屏地图" data-map="expand">${icon('maximize')}</button></aside>
 <div class="mapbar glass"><button data-layer="flow" aria-pressed="true">${icon('waves',17)}洋流</button>${window.kdWater21?`<button data-layer="water" aria-pressed="false" translate="no">${icon('droplet',16)}${bi('水质','Water')}</button>`:''}<button data-layer="sites" aria-pressed="true">${icon('map-pin',16)}潜点</button><button data-layer="store" aria-pressed="false">${icon('store',16)}潜店</button><button data-layer="wx" aria-pressed="false">${icon('wind',16)}实测</button><button data-layer="surf" aria-pressed="false">${icon('waves-ladder',16)}浪点</button><button data-layer="posts" aria-pressed="true">${icon("messages-square",16)}实报</button></div>
 <div id="radarTime" class="glass"></div></div></section>
 <div class="wrap under"><section id="viHome" class="panel"></section><div id="spotNews"></div><div id="coastActions">${coastActions()}</div><div class="siteWeather"><h2>${site.name}<span>天气与海况</span></h2><div class="quick"><button data-do="surf" id="riskTop">海滩预报</button><button data-map="hour">${icon('table-2',16)}逐小时</button><button data-trip="${site.id}" class="primary">加入行程 ${icon('arrow-right',16)}</button></div></div></div>`
}
const mapPlaces=[
 [33.767,-118.19,'Long Beach'],[33.835,-117.915,'Anaheim'],[33.69,-117.82,'Irvine'],[33.65,-117.994,'Huntington Beach'],[33.617,-117.901,'Newport Beach'],[33.567,-117.783,'Laguna Beach'],[33.467,-117.688,'Dana Point'],[33.424,-117.603,'San Clemente'],[33.34,-118.34,'SANTA CATALINA'],[33.996,-118.44,'Santa Monica'],[33.82,-118.36,'Redondo Beach'],[33.164,-117.324,'Carlsbad'],[33.212,-117.368,'Oceanside'],[33.038,-117.262,'Encinitas'],[32.87,-117.22,'La Jolla'],[32.742,-117.146,'San Diego'],[33.905,-117.52,'Corona'],[33.29,-117.32,'Camp Pendleton'],[33.53,-117.25,'Temecula'],[33.602,-117.89,'Balboa'],[33.746,-117.857,'Santa Ana'],[33.796,-118.11,'Seal Beach'],[33.76,-118.32,'San Pedro'],[33.77,-117.39,'Lake Elsinore'],[33.127,-118.515,'SAN CLEMENTE ISLAND']
];
function radarHelp(){
 show('如何读洋流图',`<p translate="no">${bi('优先显示近 4 小时内距所选地点 18 公里内有数据的最近一帧。若无，则查 40 公里内的区域数据。请确认时间和格点距离。','Uses the latest frame in the past 4 hours with a reading within 18 km, then checks regional coverage within 40 km. Check the time and grid distance.')}</p><p>${link('https://hfradar.ndbc.noaa.gov/','NOAA NDBC 高频雷达')} · 西海岸约 6 km 网格，代表上层约 2.4 m 水体。每小时一帧，发布时间有延迟。最新观测超过 4 小时即停用。</p>
 <h4>观测不足时</h4><p>雷达最新有效场超过 4 小时或无法获取时，改用 © ${link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo / Météo-France SMOC')} 的约 8 km 模型。地图注明模型与有效时间，发布时刻未知。两类数据不会混合。</p><p>${bi('雷达在所选地点附近缺测时也会尝试模型。服务器没有可用数据时，浏览器直接查询固定海域网格，不发送个人定位。','If radar coverage is missing near your site, we try the model. If the server lacks data, your browser requests a fixed ocean grid without sending your GPS position.')}</p><h4>方向与速度</h4><p>点击海面选择附近的有效格点。最近有效格点可能随时次改变，回放时请留意采样位置。读数直接取格点的东西和南北分量，箭头指水流的去向。流线用相邻有效点在局部插值，颜色表示节数，动画加速仅为展示。空白表示缺测或没有覆盖，不能当作静水。</p>
 <h4>近岸限制</h4><p>这不是入水路线或漂移轨迹。岸边离岸流、潮道、底流及岩礁附近流况可能完全不同。请同时查看区域碎浪和离岸流预报。</p>
 <h4>地图与隐私</h4><p>${link('https://github.com/tilezen/joerd/blob/master/docs/data-sources.md','Mapzen Terrain Tiles')} · 地形与海底高程仅供辨位，不作航海图。浏览器定位需主动授权，坐标仅在本页内存使用。默认用 Laguna Hills 的市区参考点。</p>`)
}
function currentCoverage(data,target){
 const last=data?.frames?.at(-1);
 return !!last?.points?.length&&isFresh(last.time,4)&&last.points.some(p=>kmBetween(target,{lat:p[0],lon:p[1]})<=40)
}
// A fresh regional frame can have a large gap off Laguna. Prefer the newest
// locally covered observation within the same four-hour validity limit.
function areaFlow(data,target){
 if(!Array.isArray(data?.frames)||!['observation','model'].includes(data.kind)||
    !(data.dLat>0&&data.dLon>0&&data.km>0))return null;
 const frames=data.frames.filter(f=>isFresh(f?.time,16)&&Date.parse(f.time)<=Date.now()&&Array.isArray(f.points)&&f.points.length&&
  f.points.every(p=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)));
 let edge=-1;
 for(let i=frames.length-1;i>=0;i--){
  const f=frames[i];
  if(!isFresh(f.time,4))continue;
  const near=radius=>f.points.some(p=>kmBetween(target,{lat:p[0],lon:p[1]})<=radius);
  if(near(18)){edge=i;break}
  if(edge===-1&&near(40))edge=i
 }
 if(edge===-1)return null;
 return {...data,frames:frames.slice(0,edge+1),localFrame:edge<frames.length-1}
}
async function requestFlow(){
 // The origin may run two successive radar lookups and a model fallback.
 for(let attempt=0;attempt<2;attempt++){
  try{
   const res=await fetch('/api/currents',{cache:'no-store',signal:AbortSignal.timeout(attempt?3900:14500)});
   if(res.ok)return await res.json();
   if(res.status<500&&res.status!==408)break
  }catch{}
  if(attempt||navigator.onLine===false)break;
  await new Promise(resolve=>setTimeout(resolve,650))
 }
 return null
}
async function readRadar(force=false,target=site){
 if(!force&&Date.now()-lastRadarCheck<600000){
  const hit=areaFlow(radar,target);
  if(hit)return hit
 }
 // Share only the regional request. A switch to another coast during the
 // download must use its own coverage decision and correct model tile.
 if(!radarJob)radarJob=requestFlow().then(data=>{
  if(data?.frames?.length){radar=data;lastRadarCheck=Date.now()}
  return data
 }).finally(()=>radarJob=null);
 const previous=radar;
 const result=areaFlow(await radarJob,target);
 if(result)return result;
 const available=areaFlow(previous,target);
 if(available)return {...available,cached:true};
 try{
  const model=await import('./ocean-grid.mjs');
  return areaFlow(await model.directModel(target),target)
 }catch{return null}
}
function initOcean(){
 const stage=$('#oceanStage'),el=$('#oceanMap');
 const ocean=L.map(el,{zoomControl:false,scrollWheelZoom:false,zoomSnap:.25,zoomDelta:.75,attributionControl:false,minZoom:9,maxZoom:12.5,zoomAnimation:false,fadeAnimation:false,maxBounds:[[32.1,-119.8],[34.45,-116.6]],maxBoundsViscosity:1});
 const overlay=L.imageOverlay('assets/bight.png',[ocean.unproject([170*256,406*256],10),ocean.unproject([182*256,417*256],10)],{interactive:false}).addTo(ocean);
 L.control.attribution({prefix:false,position:'bottomright'}).addTo(ocean).addAttribution('<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen</a>');
 const canvas=L.DomUtil.create('canvas','flowCanvas',el);
 const markers=L.layerGroup().addTo(ocean),radMark=L.layerGroup().addTo(ocean);
 let stopped=false,running=true,timer=null,frameNo=-1,r=null,sample=null,raf,last=0,animating=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const layers={posts:true,flow:true,sites:true,store:false,wx:false,surf:false,water:false};
 const base=()=>{let z=el.clientWidth>900?10.5:el.clientWidth>620?10.25:9.75;
 const p=ocean.project([site.lat,site.lon],z);ocean.setView(ocean.unproject(p.subtract([el.clientWidth*(el.clientWidth>700?.115:.03),-el.clientHeight*(el.clientWidth>700?.145:.155)]),z),z,{animate:false})};
 base();
 window.kdWater21?.mount(ocean,stage);
 const pt=(p)=>ocean.latLngToContainerPoint([p.lat,p.lon]);
 function mark(group,lat,lon,css,html,cb,z=0,title=''){
 const m=L.marker([lat,lon],{icon:L.divIcon({className:'geoMark '+css,html,iconSize:[0,0]}),zIndexOffset:z,keyboard:!!cb,interactive:!!cb,title}).addTo(group);if(cb)m.on('click',cb);return m
 }
 function drawSites(){if(stopped)return;
  markers.clearLayers();const origin=locationOrigin(),sp=pt(site),op=pt(origin),reserved=[sp,op];let pins=[];
  const near=(a,b,dx=90,dy=28)=>Math.abs(a.x-b.x)<dx&&Math.abs(a.y-b.y)<dy;
  if(layers.sites&&!layers.water){
   mark(markers,site.lat,site.lon,'selectedSite',`<button class="pinSite" aria-label="${site.name}">${icon('map-pin',19)}</button><span>${site.name}${visPin(site)}</span>`,()=>action('details'),910,site.name);
   pins.push(sp);
   for(const s of SITES)if(s!==site){
    const p=pt(s);if(pins.some(a=>near(a,p,22,22)))continue;
    mark(markers,s.lat,s.lon,'spotPin',`<button aria-label="${s.name}"></button>`,()=>select(s.id),440,s.name);pins.push(p)
   }
  }
  if(layers.posts&&!layers.water)markReports((...a)=>mark(markers,...a),ocean);
  if(layers.wx)stationPins((...args)=>mark(markers,...args),ocean);
  if(layers.surf)for(const s of BREAKS)mark(markers,s.lat,s.lon,'breakPin',`<button aria-label="冲浪 ${s.name}">${icon('waves-ladder',15)}</button>`,()=>pickBreak(s.id),991,s.name);
  if(layers.store)for(const s of SHOPS){
   const m=mark(markers,s.lat,s.lon,'shopPin',`<button aria-label="${s.name}">${icon('store',15)}</button>`,()=>show(s.name,`<p>${s.address}</p><p>${s.hours} · 行前请电话确认</p><p>${s.note}</p><p>${link(s.url,'门店官网')} · <a href="tel:+1${s.phone.replace(/\D/g,'')}">${s.phone}</a></p><button data-go="gear" class="primary">浏览附近潜店</button>`),980,s.name)
  }
  if(!near(sp,op,18,18))mark(markers,origin.lat,origin.lon,'myPos',`<i></i><span>${origin.name}</span>`,null,805);
  for(let [lat,lon,name] of mapPlaces){
   const p=pt({lat,lon});if(reserved.some(q=>near(p,q,109,36))||pins.some(q=>near(p,q,49,15)))continue;
   reserved.push(p);mark(markers,lat,lon,'city',`<span>${name}</span>`,null,0)
  }
 }
 function drawTime(){
  if(!r)return;
  const fr=r.frames[frameNo],max=r.frames.length-1;
  $('#radarTime').innerHTML=`<div class="playing"><button title="${timer?'暂停历史回放':'播放历史流场'}" data-map="time" class="play">${icon(timer?'pause':'play',17)}</button><div><strong>${date(fr.time)} &nbsp;${clock(fr.time)} PT</strong><small>${r.cached?'缓存 · ':''}${r.kind==='model'?'模型有效时间':frameNo===max?(r.localFrame?bi('本区观测','Local obs.'):'最新观测'):'历史回放'} · ${r.kind==='model'?'SMOC':'NOAA'}</small></div></div>
  <div class="scrub"><input aria-label="洋流时间" type="range" min="0" max="${max}" value="${frameNo}" style="--progress:${max?frameNo/max*100:100}%"><div>${r.frames.map((f,i)=>i===max||i%3===0&&max-i>1?`<button data-frame="${i}" style="left:${max?100*i/max:0}%">${clock(f.time)}</button>`:'').join('')}</div></div>
  <div class="scaleFlow"><div>流速 · kn <button title="流线动画开关" data-map="animate">${icon(animating?'pause':'play',14)}</button></div><i></i><small><span>0</span><span>0.5</span><span>1</span><span>1.5+</span></small></div>`;
  const bar=$('#radarTime input');
  bar.oninput=()=>{if(timer){clearInterval(timer);timer=null}frameNo=+bar.value;setFrame(false);bar.style.setProperty('--progress',frameNo/max*100+'%');let f=r.frames[frameNo];$('.playing strong').textContent=date(f.time)+' '+clock(f.time)+' PT';$('.playing small').textContent=(r.cached?'缓存 · ':'')+(r.kind==='model'?'模型有效时间':frameNo===max?(r.localFrame?bi('本区观测','Local obs.'):'最新观测'):'历史回放')+' · '+(r.kind==='model'?'SMOC':'NOAA');$('.play').innerHTML=icon('play',17)};
  bar.onchange=()=>{drawTime();$('#radarTime input').focus({preventScroll:true})}
 }
 function readPoint(){
  currentHistory(null);
  if(!r)return;
  const target=sample||site,f=r.frames[frameNo];radMark.clearLayers();
  let p=null,km=Infinity;
  for(const q of f.points){const k=kmBetween(target,{lat:q[0],lon:q[1]});if(k<km){p=q;km=k}}
  if(!p||km>(sample?r.km:40)){
   $('#reading').innerHTML=`<b>此处无有效数据</b><div><button data-map="nearest">回到潜点</button> · <button data-map="info">覆盖说明</button></div>`;return
  }
  currentHistory(r,p,frameNo);
  const speed=Math.hypot(p[2],p[3]),deg=(Math.atan2(p[2],p[3])*180/Math.PI+360)%360;
  if(layers.flow)mark(radMark,p[0],p[1],'radPoint',`<div><i style="transform:rotate(${deg}deg)">${speed?icon('arrow-up',18):'·'}</i></div>`,null,890);
  $('#reading').innerHTML=`<div class="readcap"><button data-map="info">${r.kind==='model'?'表层流 · SMOC 模型':'表层洋流 · HF 雷达'} ${icon('info',14)}</button><span>${r.km} km 网格</span></div>
  <div class="readbig"><div><strong>${(speed*1.94384).toFixed(2)}</strong> kn <small>${speed.toFixed(2)} m/s</small></div><div class="bearing"><i style="transform:rotate(${deg}deg)">${icon('arrow-up',21)}</i>${speed?'向'+direction(deg)+' '+Math.round(deg)%360+'°':'静止'}</div></div>
  <button class="distRead" data-map="nearest">${sample?'所选海域 · 返回潜点':'最近格点距潜点 '+dist(km,1)} ${icon('crosshair',13)}</button>${kf.flow(r,f)}`
 }
 function setFrame(controls=true){
  if(!r)return;
  if(controls)drawTime();readPoint();rebuild()
 }
 const painter=flowPainter(el,ocean,overlay,canvas,rebuild);
 function rebuild(){if(!stopped)painter.rebuild(layers.flow?r:null,frameNo)}
 function tick(t){if(stopped)return;if(t-last>=32){if(running&&animating&&layers.flow)painter.advance(Math.min(.05,(t-last)/1000));last=t}raf=requestAnimationFrame(tick)}
 function toggleTimer(){if(timer){clearInterval(timer);timer=null}else{const next=()=>{frameNo=(frameNo+1)%r.frames.length;setFrame()};timer=setInterval(next,1500);next()}drawTime()}
 function control(e){
  let b=e.target.closest('button');if(!b)return;
  let d=b.dataset,k=d.map;
  if(d.layer){
   const l=d.layer,wasWater=layers.water;
   // Water pins replace site/report pins. Restore the previous selection on exit.
   if(wasWater&&['sites','posts'].includes(l)){layers.water=false;layers[l]=true}
   else layers[l]=!layers[l];
   if(wasWater!==layers.water)window.kdWater21?.toggle(layers.water);
   for(const btn of stage.querySelectorAll('[data-layer]')){
    const id=btn.dataset.layer;
    btn.setAttribute('aria-pressed',String(layers[id]&&!(layers.water&&['sites','posts'].includes(id))))
   }
   drawSites();if(r&&l==='flow')setFrame()
  }
  if(d.frame){if(timer)toggleTimer();frameNo=+d.frame;setFrame()}
  if(k==='time'&&r)toggleTimer();if(k==='animate'){animating=!animating;drawTime()}
  if(k==='nearest'){sample=null;readPoint();base()}
  if(k==='info')radarHelp();if(k==='retry')fetchMap(true);
  if(k==='in')ocean.zoomIn(.75);if(k==='out')ocean.zoomOut(.75);
  if(k==='reset'){sample=null;base();readPoint()}
  if(k==='expand'){stage.classList.toggle('wide');ocean.invalidateSize();base()}
 }
 function escMap(e){if(e.key==='Escape'&&stage.classList.contains('wide')){stage.classList.remove('wide');ocean.invalidateSize()}}
 let mapCheck=0,lookup=0;
 async function fetchMap(force){
  const request=++lookup;
  if(!r&&force)$('#reading').textContent=bi('正在重新获取洋流…','Checking surface currents…');
  let fresh=await readRadar(force);if(stopped||request!==lookup)return;
  mapCheck=Date.now();
  if(timer)toggleTimer();
  r=fresh;frameNo=r?r.frames.length-1:-1;
  if(r)setFrame();else{currentHistory(null);rebuild();radMark.clearLayers();$('#reading').innerHTML='近 4 小时洋流数据不可用';$('#radarTime').innerHTML='<button data-map="retry">重新获取洋流</button><button data-map="info">查看来源</button>'}
 }
 drawSites();rebuild();
 ocean.on('movestart',()=>{running=false;canvas.style.visibility='hidden'}).on('moveend',()=>{if(stopped)return;running=true;drawSites();rebuild();canvas.style.visibility='visible'});
 ocean.on('click',e=>{sample={lat:e.latlng.lat,lon:e.latlng.lng};readPoint()});
 stage.addEventListener('click',control);document.addEventListener('keydown',escMap);
 raf=requestAnimationFrame(tick);fetchMap(false);
 const wake=()=>{if(!document.hidden&&(!r||!isFresh(r.frames.at(-1)?.time,4)||Date.now()-mapCheck>=600000))fetchMap(true)};
 window.addEventListener('online',wake);
 const id=setInterval(wake,60000);document.addEventListener('visibilitychange',wake);
 field={drawSites,remove(){stopped=true;window.removeEventListener('online',wake);painter.remove();window.kdWater21?.leave();clearInterval(timer);clearInterval(id);document.removeEventListener('visibilitychange',wake);document.removeEventListener('keydown',escMap);cancelAnimationFrame(raf);ocean.remove()}}
}

// Compact water intervals use exactly the same projected bounds as bight.png.
// The data file has no velocity values. A relief outage cannot invent a flow.
let waterRows22,waterJob22;
function loadWaterRows(){
 if(!waterJob22)waterJob22=fetch('assets/water-rows22.json',{signal:AbortSignal.timeout(6000)})
  .then(r=>r.ok?r.json():null).then(rows=>{
   if(rows?.length===2816&&rows.every(row=>Array.isArray(row)&&!(row.length%2)&&
     row.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=3072&&(!i||x>row[i-1]))))waterRows22=rows
  }).catch(()=>{}).finally(()=>waterJob22=null);
 return waterJob22
}
function flowBackdrop(el,ocean,overlay,paint){
 const coast=L.DomUtil.create('canvas','flowCoast',el);
 coast.style.cssText='display:none;position:absolute;inset:0;z-index:202;pointer-events:none';
 let timer,retries=0,active=true;
 const loaded=()=>{coast.style.display='none';paint()};
 function retry(){
  if(!active||retries>=2)return;
  clearTimeout(timer);
  timer=setTimeout(()=>overlay.setUrl('assets/bight.png?retry='+ ++retries),retries?2300:350)
 }
 overlay.on('error',retry).on('load',loaded);
 function loadMask(){
  if(!waterRows22)loadWaterRows().then(()=>{if(active&&waterRows22)paint()})
 }
 function online(){
  loadMask();
  if(!overlay.getElement()?.naturalWidth){retries=0;retry()}
 }
 window.addEventListener('online',online);
 loadMask();
 function mask(w,h,n,m){
  const bounds=overlay.getBounds(),a=ocean.latLngToContainerPoint(bounds.getNorthWest()),b=ocean.latLngToContainerPoint(bounds.getSouthEast());
  const image=overlay.getElement(),ready=image?.complete&&image.naturalWidth>0;
  if(!waterRows22){
   if(!ready)return null;
   const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
   ctx.canvas.width=n;ctx.canvas.height=m;
   ctx.drawImage(image,a.x/5,a.y/5,(b.x-a.x)/5,(b.y-a.y)/5);
   const rgba=ctx.getImageData(0,0,n,m).data;
   return Uint8Array.from({length:n*m},(_,i)=>rgba[4*i+3]&&rgba[4*i]<26?1:0)
  }
  const sx=(b.x-a.x)/3072,sy=(b.y-a.y)/2816;
  if(!ready){
   coast.width=w;coast.height=h;coast.style.display='block';
   const ctx=coast.getContext('2d');
   ctx.fillStyle='#253e52';ctx.fillRect(0,0,w,h);ctx.fillStyle='#0a3652';
   for(let y=0;y<h;y++){
    const row=waterRows22[Math.floor((y-a.y)/sy)];
    if(row)for(let i=0;i<row.length;i+=2)ctx.fillRect(a.x+row[i]*sx,y,(row[i+1]-row[i])*sx,1)
   }
  }
  const field=new Uint8Array(n*m);
  for(let y=0;y<m;y++){
   const row=waterRows22[Math.floor(((y+.5)*5-a.y)/sy)];
   if(!row)continue;
   let i=0;
   for(let x=0;x<n;x++){
    const col=((x+.5)*5-a.x)/sx;
    while(i<row.length&&col>=row[i])i++;
    field[y*n+x]=i%2
   }
  }
  return field
 }
 function remove(){
  active=false;window.removeEventListener('online',online);clearTimeout(timer);overlay.off('error',retry).off('load',loaded);coast.remove()
 }
 return {mask,remove}
}

function flowPainter(el,ocean,overlay,canvas,paint){
 const backdrop=flowBackdrop(el,ocean,overlay,paint);
 const g=canvas.getContext('2d');
 let view=null,particles=[];
 const col=['#509dde','#5abcff','#33e5ee','#3ff7cf','#a6f9a0','#ffdb65','#ff9664'];
 function rebuild(r,frameNo){
  let w=el.clientWidth,h=el.clientHeight,dpr=Math.min(devicePixelRatio,2);if(!w||!h)return;
  canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+'px';canvas.style.height=h+'px';g.setTransform(dpr,0,0,dpr,0,0);
  view=null;particles=[];
  const step=5,n=Math.ceil(w/step),m=Math.ceil(h/step);
  const mask=backdrop.mask(w,h,n,m);
  if(!r||!mask)return;
  const fr=r.frames[frameNo],P=fr.points,lat=P[0][0],lon=P[0][1],key=(i,j)=>i*128+j,points=new Map;
  for(const p of P)points.set(key(Math.round((p[0]-lat)/r.dLat),Math.round((p[1]-lon)/r.dLon)),p);
  const field=new Array(n*m),valid=[];
  const xAxis=Array.from({length:n},(_,j)=>(ocean.containerPointToLatLng([(j+.5)*step,0]).lng-lon)/r.dLon);
  for(let i=0;i<m;i++){
   const y=(ocean.containerPointToLatLng([0,(i+.5)*step]).lat-lat)/r.dLat,iy=Math.floor(y);
   for(let j=0;j<n;j++){
    const x=xAxis[j],ix=Math.floor(x),idx=i*n+j;
    if(!mask[idx])continue;
    let u=0,v=0,sum=0,closest=2;
    for(let a=iy;a<=iy+1;a++)for(let b=ix;b<=ix+1;b++){
     let p=points.get(key(a,b));if(!p)continue;
     let wt=(1-Math.abs(y-a))*(1-Math.abs(x-b));
     closest=Math.min(closest,(y-a)**2+(x-b)**2);
     u+=p[2]*wt;v-=p[3]*wt;sum+=wt;
    }
    if(sum<.32||closest>.55)continue;
    u/=sum;v/=sum;const s=Math.hypot(u,v);if(s<.004)continue;
    field[idx]=[u,v,Math.min(6,Math.floor(s*1.94384*4))];valid.push(idx);
   }
  }
  if(!valid.length)return;
  view={w,h,n,step,field,valid};
  for(let t=0;t<Math.min(4300,valid.length*.16);t++)particles.push(seed());
  for(let i=0;i<30;i++)advance(.029);
 }
 function seed(){
  let {valid,n,step}=view,idx=valid[Math.floor(Math.random()*valid.length)];
  return {x:(idx%n+Math.random())*step,y:(Math.floor(idx/n)+Math.random())*step,life:.3+Math.random()*2.2}
 }
 function advance(dt){
  if(!view)return;
  const {field,w,h,n,step}=view;
  g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,'+(1-Math.exp(-dt*3.25))+')';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
  let paths=col.map(()=>new Path2D());
  for(let i=0;i<particles.length;i++){
   let q=particles[i],v=field[Math.floor(q.y/step)*n+Math.floor(q.x/step)];
   if(!v||q.x<0||q.x>=w||q.y<0||q.y>=h||(q.life-=dt)<0){particles[i]=seed();continue}
   let path=paths[v[2]];path.moveTo(q.x,q.y);q.x+=v[0]*dt*195;q.y+=v[1]*dt*195;path.lineTo(q.x,q.y)
  }
  g.lineWidth=1.18;g.lineCap='round';g.globalAlpha=.85;
  paths.forEach((path,i)=>{g.strokeStyle=col[i];g.stroke(path)});g.globalAlpha=1;
 }
 return {advance,rebuild,remove:backdrop.remove}
}
