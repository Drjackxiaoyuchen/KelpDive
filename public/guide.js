// Guide locations describe the public shore or the broad search area. Never supply a wreck itinerary.
const guideBase='https://github.com/Drjackxiaoyuchen/KelpDive';
const guideAreas={la:[33.82,-118.45,9],oc:[33.53,-117.81,10],sd:[32.80,-117.26,10],channel:[33.95,-119.6,8],ventura:[34.1,-119.12,10],catalina:[33.39,-118.42,10],mexico:[32.41,-117.25,9],central:[36.61,-121.9,11],unknown:[33.48,-118.3,7]};
const guidesFirst=['shaws','crystal','salt','crescent','woods','divers','cabrillo','redondo','catalog-98','shores','jolla','catalog-7','catalog-15','catalog-9','catalog-34'];
const guidePicks={'catalog-1':'San Pedro','catalog-2':'Malibu','catalog-4':'Palos Verdes','catalog-7':'Avalon','catalog-33':'Two Harbors','catalog-37':'Malibu','catalog-38':'Rancho Palos Verdes','catalog-98':'Malibu','catalog-101':'Monterey','catalog-104':'Laguna Beach'};
const gText=(pair,def='')=>Array.isArray(pair)?pair[KD_EN?1:0]:pair||def;
const gSite=a=>getLive(a.id)||BREAKS.find(s=>s.id===a.id)||USER_SPOTS.find(s=>s.id===a.id);
const gAccess=a=>GUIDE_ACCESS[a.id]||GUIDE_PORTS[a.id]||{};
const gPoint=a=>{const p=gAccess(a);return gSite(a)||(num(p.lat)&&num(p.lon)?p:null)};
const gRegion=a=>a.reg||a.county?.toLowerCase()||'unknown';
const gPlace=a=>gSite(a)?.city||guidePicks[a.id]||(/Palos Verdes/.test(a.name)?'Palos Verdes':zones[gRegion(a)])||bi('区域待核实','Area unverified');
function guidePicture(a,detail=false){
 const exact=GUIDE_PHOTOS.find(p=>p.ids.includes(a.id));
 if(exact)return {pic:exact,exact:true};
 const entry=GUIDE_PHOTOS.find(p=>p.entryIds?.includes(a.id));
 if(entry)return {pic:entry,exact:false};
 const port=GUIDE_PHOTOS.find(p=>p.portIds?.includes(a.id));
 if(port&&(detail||port.portIds.length===1))return {pic:port,exact:false};
 const specific=GUIDE_PHOTOS.find(p=>p.referenceIds?.includes(a.id));
 if(specific)return {pic:specific,exact:false};
 const type=a.access!=='boat'?null:a.wreck?/(P-38|F4U|F6F|F8F|Aircraft|Skyraider|Cessna|Helldiver|TBF|PBM|F-4|TBM|SBD)/.test(a.name)?'airwreck-':'wreck-':'reef-';
 const choices=GUIDE_PHOTOS.filter(p=>type?p.file.startsWith('media/'+type):p.areas?.includes(gRegion(a)));
 const group=choices.length?choices:GUIDE_PHOTOS.filter(p=>p.file.includes("kelp-"));
 return {pic:group[Math.max(0,ATLAS.indexOf(a))%group.length],exact:false};
}
function gImg(a,full=false){
 const {pic:p,exact}=guidePicture(a,full);
 if(!p)return '';
 const label=p.portIds?.includes(a.id)?bi('参考登船港航拍','Example departure port'):p.entryIds?.includes(a.id)?bi('入口航拍','Access aerial'):p.aerial&&exact?bi('地点航拍','Site aerial'):p.archive&&exact?bi('历史照片','Archive'):exact?bi('地点照片','Site photo'):bi('参考图','Reference');
 const cover=`<img loading="${full?'eager':'lazy'}" src="${esc(p.file)}" alt="${esc(label+' · '+p.title)}"><span class="gLabel">${icon('camera',13)} ${label}${exact||p.aerial?'':' · '+esc(p.title)}</span>`;
 return full?`<figure class="gFigure"><div class="gCover">${cover}</div><figcaption>${link(p.url,esc(p.originalTitle||p.title))} · ${esc(p.credit)}${p.url.startsWith('https://commons.wikimedia.org/')&&!p.credit.includes('Wikimedia Commons')?' · Wikimedia Commons':''} · ${bi("已缩放为 WebP，显示时可能裁切",esc(p.modification||""))} · ${link(p.licenseUrl,esc(p.license))}</figcaption></figure>`:`<button class="gCover" data-atlas="${a.id}" aria-label="${esc(a.name)}">${cover}</button>`
}
let gCache={},gRefresh=0,gTimer,gMap=null;
const gZone=a=>({sd:'740',oc:'655',la:'655',catalina:'655'})[gRegion(a)];
function gVerdict(a,cache=gCache){
 const region=gRegion(a),p=gAccess(a),park=cache.parks?.[a.id];
 if(a.access==='view')return ['stop',bi('仅观景 · 无海滩入口','Overlook only · No beach access'),gText(p.closure),p.urls?.at(-1)||p.url,p.checked];
 if(park?.closed)return ['stop',bi('公园关闭公告','Park closure'),bi('官网显示关闭，先改期。','Park reports closure. Postpone this visit.'),park.url,park.checked];
 if(p.closure&&(!park||a.id==='sanonofre'))return ['stop',bi('通行限制 · 先核实','Access restriction'),gText(p.closure),p.url,p.checked];
 if(a.access==='boat'){
  const r=cache.seas?.find(z=>z.id==='PZZ'+gZone(a)&&time(z.expires)>Date.now());
  if(r?.alerts.length)return ['stop',bi('海区预警 · 先联系船方','Marine alert · call crew'),r.alerts.join(' · '),r.url,r.time];
  return ['wait',bi('向船方确认班次','Check with operator'),bi('确认当日航线、回程海况与登船时间。','Confirm the route, return forecast and boarding time.'),r?.url,r?.time]
 }
 const b=cache.regions?.[region.toUpperCase()];
 if(b&&isFresh(b.time,18)){
  const risk=/high/i.test(b.risk)||b.notes.some(n=>/high surf|warning|high rip/i.test(n));
  const note=bi('区域浪高 ','Regional surf ')+b.height+' · '+bi('离岸流风险 ','Rip risk ')+b.risk;
  return [risk?'stop':'wait',risk?bi('区域高风险 · 建议改期','Regional hazard · postpone'):bi('核实现场旗色与开放','Check flags & access'),note,'https://forecast.weather.gov/product.php?site=NWS&issuedby='+b.office+'&product=SRF',b.time]
 }
 return ['unknown',bi('今日状况待核实','Conditions unconfirmed'),bi('未取得相应预报。先查开放和水质，再向救生员确认。','Forecast unavailable. Check access, water quality and lifeguard guidance.'),null,null]
}
const gAge=t=>!t?'':String(t).length===10?t:shoreDate(time(t));
const gHref=addr=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(addr);
function gLatest(a){return gCache.posts?.find(p=>p.spot===a.id&&day(Date.now())===day(p.observed)&&!p.hidden&&num(p.visibility))}
function gConditions(a,detail){
 const [level,label,desc,url,t]=gVerdict(a);
 const found=gLatest(a),sea=a.access==='boat';
 const report=found?bi('实报能见度 ','Reported vis ')+val(found.visibility,'height')+' '+units('height')+' · '+clock(found.observed)+' PT':bi('暂无今日水下能见度','No visibility report today');
 const p=gPoint(a);
 const buoy=!sea&&p&&gCache.stations?.filter(b=>num(b.wave)&&isFresh(b.time,2)).sort((x,y)=>kmBetween(p,x)-kmBetween(p,y))[0];
 const local=!detail&&buoy&&kmBetween(p,buoy)<=40?buoy:null;
 const nearby=local?bi('浮标 ','Buoy ')+val(local.wave,'wave')+' '+units('wave')+' · '+dist(kmBetween(p,local),1):'';
 const heading=`<span class="gStatus ${level}">${icon(level==='stop'?'triangle-alert':'info',15)} ${esc(label)}${level==='stop'&&String(t).length===10?' · '+esc(t):''}</span>`;
 const q=coastLens.quality(a,gCache);
 if(!detail)return `${heading}${a.access?coastLens.waterBadge(q):''}<span class="gViz">${icon('eye',15)} ${found?esc(report):nearby||report}</span>${found?kf.report(found):kf.buoy(local)}`;
 const z=gZone(a);
 return `<div class="gToday">${heading}${coastLens.waterBadge(q)}<p>${esc(desc)}</p><div class="gSmall">${url?link(url,esc(new URL(url).hostname.replace('www.',''))):''} ${esc(gAge(t))}${kf.outlook(t,url)}</div>
 ${local?`<div>${link(local.url,'NDBC #'+local.id)} · ${nearby} · ${clock(local.time)} PT</div>`:''}
 ${sea&&z?`<button class="text" data-zone3="${z}">${bi('区域预报','Regional forecast')} · PZZ${z} ↗</button>`:''}
 ${!sea&&water[gRegion(a).toUpperCase()]?link(water[gRegion(a).toUpperCase()],bi('水质与关闭公告','Water quality & closures')):''}
 <button class="text" data-reports-at="${a.id}">${icon('eye',16)} ${esc(report)} ↗</button></div>`
}
function gParkingLine(a){
 const p=gAccess(a),boat=a.access==='boat',dock=GUIDE_PORTS[a.id];
 if(boat)return dock?[dock.name,gText(dock.rate)].filter(Boolean).join(' · '):bi('集合港待确认','Confirm departure port');
 return gText(p.rate,bi('车费待确认','Parking rate unverified'))
}
function gReal(a,full=false){
 const shot=GUIDE_SHOTS[a.id];
 if(!shot)return full&&!guidePicture(a).exact?`<p>${bi('暂无已核实的潜点实拍。欢迎分享这个点的照片。','No verified site photo yet. Share one from this spot.')}</p>`:'';
 const label=shot.archive?bi('历史影像','Archive'):shot.kind==='video'?bi('实拍视频','Site video'):bi('实拍图集','Site photos');
 return `<div class="pActual">${icon('camera',15)}${link(shot.url,label+(full?' · '+esc(shot.title):''))}</div>`
}
function gExtraPhoto(a){
 const p=GUIDE_PHOTOS.find(p=>p.entryIds?.includes(a.id)||p.portIds?.includes(a.id));
 if(!p||p===guidePicture(a,true).pic)return '';
 return `<figure class="gFigure"><div class="gCover"><img loading="lazy" src="${esc(p.file)}" alt="${esc(p.title)}"><span class="gLabel">${p.portIds?bi('参考港航拍','Example port'):bi('入口航拍','Access aerial')}</span></div><figcaption>${link(p.url,esc(p.originalTitle||p.title))} · ${esc(p.credit)}${p.url.startsWith('https://commons.wikimedia.org/')&&!p.credit.includes('Wikimedia Commons')?' · Wikimedia Commons':''} · ${link(p.licenseUrl,esc(p.license))}</figcaption></figure>`
}
function gCard(a){
 const s=gPoint(a),dock=a.access==='boat';
 return `<article class="gCard">
 <div class="gPhoto">${gImg(a)}${fav(a)}</div>
 <div class="gContent"><div class="gLocation">${icon('map-pin',14)} ${esc(gPlace(a))} ${s?' · '+dist(distance(s),1):''}<span>${dock?bi('船潜','Boat'):a.access==='view'?bi('崖顶观景','Bluff overlook'):a.access==='shore'?bi('岸潜','Shore'):bi('待核实','Unverified')}</span></div>
 <h2><button data-atlas="${a.id}">${esc(a.name)}</button></h2>
 <div class="gSpecs">${capBadge(a)}<span>${catDepth(a)}</span>${a.wreck?'<span>'+bi('残骸','Wreck')+'</span>':''}${a.free?'<span>'+bi('自由潜','Freedive')+'</span>':''}</div>
 <p>${esc(capGear.includes(filterSet.type)?captainRule(a).detail:tipFor(a))}</p>
 ${gReal(a)}<div class="gQuick" data-daily="${a.id}">${gConditions(a,false)}</div>
 <div class="gLine">${icon(dock?'anchor':'navigation',16)} <span>${esc(gParkingLine(a))}</span></div>
 <div class="gFoot"><button data-reports-at="${a.id}">${icon('messages-square',16)} ${bi('潜友实报','Reports')}</button><button data-atlas="${a.id}">${bi('查看详情','View guide')} ${icon('arrow-right',16)}</button></div></div></article>`
}
function gArrival(a){
 const p=gAccess(a),boat=a.access==='boat',dock=boat&&GUIDE_PORTS[a.id];
 const address=p.address||a.address;
 const source=p.url;
 const route=address?gHref(address):!boat?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a.name+' California'):null;
 const check=bi('以入口告示为准','Check posted signs');
 const row=(k,v)=>v?`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`:'';
 return `<div class="gArrival"><h3>${icon(boat?'anchor':'navigation',18)} ${boat?bi('登船与集合','Boarding'):bi('停车与入口','Parking & access')}</h3>
 ${boat?`<p>${esc(dock?.name||bi('集合点待确认','Confirm meeting point'))} · ${bi('区域船方参考，须先确认预订与本次出发地。','Regional example only. Confirm your booking and actual departure point.')}</p>`:''}
 ${route?`<p class="gAddress">${link(route,esc(address||bi('搜索地点','Search location')))}</p>`:''}
 <dl>${row(bi('费用','Rates'),gText(p.rate,boat?bi('向船方确认停车费','Ask crew about parking'):check))}
 ${row(bi('时段','Hours'),gText(p.hours))}${row(bi('停车','Parking'),gText(p.parking))}
 ${row(bi('拥挤提示','Demand'),gText(p.crowd,bi('没有实时车位数据','Live occupancy unavailable')))}</dl>
 <div class="gSmall">${bi('无实时余位','No live space count')} · ${esc(p.checked||(dock?'2026-12-31':''))} ${[...new Set([source,...(p.urls||[])])].filter(x=>typeof x==='string'&&x.startsWith('https://')).map(u=>link(u,new URL(u).hostname.replace('www.',''))).join(' ')}</div></div>`
}
// Keep one set of live panels and one dialog. The sheet shortcuts scroll to
// those panels, so late water-quality and forecast updates stay in sync.
function guideSheet(a){
 const dock=a.access==='boat',parking=dock?bi('登船','Boarding'):bi('停车','Parking');
 const close=bi('关闭','Close'),expand=bi('展开详情','Expand details'),collapse=bi('收起详情','Collapse details');
 const body=modal.querySelector('.body'),x=modal.querySelector('.close');
 body.id='gs21body';
 x.setAttribute('aria-label',close);
 x.insertAdjacentHTML('beforebegin',`<button id="gs21expand" aria-controls="gs21body" aria-expanded="false" aria-label="${expand}">${icon('chevron-down',20)}</button>`);
 const toggle=modal.querySelector('#gs21expand');
 function resize(full){
  toggle.setAttribute('aria-expanded',String(full));
  toggle.setAttribute('aria-label',full?collapse:expand);
 }
 toggle.onclick=()=>resize(toggle.getAttribute('aria-expanded')!=='true');
 body.querySelector('.gLocation').insertAdjacentHTML('afterend',`<button class="gs21parking" data-gs21=".gArrival">${icon(dock?'anchor':'navigation',16)}<span><b>${parking}</b> · ${esc(gParkingLine(a))}</span>${icon('chevron-down',16)}</button>`);
 modal.insertAdjacentHTML('beforeend',`<div class="gs21bar">
  <button data-gs21="#pSpot">${icon('waves',18)}${bi('海况','Forecast')}</button>
  <button data-gs21=".gArrival">${icon(dock?'anchor':'navigation',18)}${parking}</button>
  ${a.access==='view'?`<button data-reports-at="${a.id}">${icon('eye',18)}${bi('实报','Reports')}</button>`:`<button data-trip="${a.id}">${icon('clipboard-check',18)}${bi('加入行程','Add to trip')}</button>`}
  <button data-do="close">${icon('x',18)}${close}</button>
 </div>`);
 for(const b of modal.querySelectorAll('[data-gs21]'))b.onclick=()=>{
  resize(true);
  const section=body.querySelector(b.dataset.gs21);
  section.tabIndex=-1;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
 };
}
function guideDetail(a){
 const s=gPoint(a),p=gAccess(a),live=getLive(a.id);
 const point=s?`${bi('参考点','Reference')} · ${s.lat.toFixed(5)}, ${s.lon.toFixed(5)} · ${dist(distance(s),1)}`:bi('区域参考 · 无核实坐标','Area only · Coordinates unverified');
 const stores=s?SHOPS.slice().sort((x,y)=>kmBetween(s,x)-kmBetween(s,y)).slice(0,2).filter(t=>kmBetween(s,t)<60):[];
 show(esc(a.name),`<div class="gDetail">${gImg(a,true)}${kdArrival.panel(a)}${kdWeekend.toolbar(a)}${gReal(a,true)}<div id="pCommunity"></div>
 <div class="gLocation">${icon('map-pin',15)} ${esc(gPlace(a))} · ${catDepth(a)} · ${accessName[a.access]}</div>
 <h3>${bi('今天出发前','Before you go')} · ${date(Date.now())} PT</h3>
 <div data-daily="${a.id}" data-full>${gConditions(a,true)}</div>
 <div class="gActions">${kdNav.coves.includes(a.id)?'<button data-go="calendar/'+a.id+'">'+icon('calendar-days',17)+bi('生物日历','Sea life')+'</button>':''}${live?`<button class="primary" data-site="${a.id}">${icon('waves')} ${bi('洋流与风浪','Currents & surf')}</button>`:''}${a.access==="view"?"":`<button data-trip="${a.id}">${icon('clipboard-check',17)} ${bi('加入行程','Add to trip')}</button>`}<button data-compose="${a.id}">+ ${bi('发布观察','Post report')}</button></div>
 <div id="pSpot" aria-live="polite">${bi('查询当前风浪…','Checking the current forecast…')}</div>
 <h3>${bi('现场环境','Site overview')}</h3><p>${esc(tipFor(a))}</p>${live?`<p>${esc(live.access)} ${esc(live.caution)}</p>`:''}
 <div id="gLocator"></div><div class="gSmall">${point} · ${bi('只供辨位，不用于导航','Orientation only')}</div>
 ${gArrival(a)}${gExtraPhoto(a)}
 ${stores.length?`<h3>${bi('附近潜店 · 直线距离','Nearby shops · Straight line')}</h3>${stores.map(t=>`<p>${link(t.url,esc(t.name))} · ${dist(kmBetween(s,t),1)}<br>${esc(t.address)} ${link('tel:'+(t.phone||"").replace(/[^0-9+]/g,''),esc(t.phone))}</p>`).join('')}`:''}
 <div class="gRules">${capDetail(a)}</div><div class="links">${[...new Set([live?.url,...a.urls])].filter(Boolean).map(u=>link(u,esc(new URL(u).hostname.replace('www.','')))).join('')}</div>
 <div class="gActions"><button ${s?`data-shop-near="${a.id}"`:'data-go="gear"'}>${bi('潜店和装备','Shops & gear')}</button>${link(guideBase+'/issues/new?title='+encodeURIComponent(a.name+' · '),bi('补充信息','Contribute'))}</div></div>`);
 guideSheet(a);
 guideForecast(a);gMap?.remove();const center=s?[s.lat,s.lon,14]:guideAreas[a.reg]||guideAreas.unknown;
 gMap=reportMap('gLocator',center.slice(0,2),center[2]);
 if(s)L.circleMarker(center.slice(0,2),{radius:9,weight:3,color:'#fff',fillColor:'#00776d',fillOpacity:1}).addTo(gMap).bindTooltip(esc(a.name)).openTooltip();
 if(!gRefresh||Date.now()-gRefresh>300000)gFetch()
}
function gPaint(){
 if(page==='surf')coastLens.renderBlock($('#surfLens'),pickedBreak(),gCache,surfForecast?.source,Math.floor(Date.now()/hour)*hour,true);
 $$('[data-daily]').forEach(el=>{
 const a=atlasItem(el.dataset.daily)||gSite({id:el.dataset.daily});
 if(a)el.innerHTML=gConditions(a,el.hasAttribute('data-full'))
 })
}
let gInFlight=false;
async function gFetch(){
 if(gInFlight)return;
 gInFlight=true;
 const read=async path=>{try{const r=await fetch('/api/'+path,{signal:AbortSignal.timeout(14500)});if(r.ok)return await r.json()}catch{}};
 gCache={};gPaint();
 await Promise.all(['outlook','stations','reports','passage'].map(async k=>{
 const d=await read(k);
 if(k==='outlook'&&d)Object.assign(gCache,d);
 if(k==='reports')gCache.posts=d?.posts;
 if(k==='stations')gCache.stations=d;
 if(k==='passage')gCache.seas=d;
 gPaint()
 }));
 gRefresh=Date.now();gInFlight=false;
}
function guideMount(){
 clearInterval(gTimer);
 if(!['map','surf','home'].includes(page))return;
 if(page!=='home'&&Date.now()-gRefresh>300000)gFetch();
 gTimer=setInterval(()=>{if(!document.hidden&&(page!=='home'||$('#gLocator')))gFetch()},300000)
}
document.addEventListener('close',e=>{if(e.target.id==='modal'){gMap?.remove();gMap=null}},true);


document.addEventListener('click',e=>{
 const b=e.target.closest('[data-shop-near]');
 if(!b)return;
 const a=atlasItem(b.dataset.shopNear),p=gPoint(a);modal.close();
 if(p&&window.openShopsNear)openShopsNear({name:a.name,lat:p.lat,lon:p.lon});else location.hash='gear'
});

document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-expand-filters]');if(!btn)return;
 const on=btn.parentElement.classList.toggle('expanded');btn.setAttribute('aria-expanded',String(on))
});
