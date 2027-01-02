'use strict';
function gearPage(){return kdGear.view()}
function initGear(){kdGear.init()}
function openMarket(){kdGear.open('market')}
function openShops(){kdGear.open('shops')}
window.openShopsNear=s=>kdGear.near(s);
window.openShopById=id=>kdGear.byId(id);

const kdGear=(()=>{
 let nearPoint=null, inHours=false, hourTimer;
 const place=()=>nearPoint||locationOrigin();
 const pacific=new Intl.DateTimeFormat('en-US',{weekday:'short',hourCycle:'h23',hour:'2-digit',timeZone:'America/Los_Angeles'});
 const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 const pad=h=>String(h).padStart(2,'0')+':00';
 function shopTime(s,now=new Date()){
   const pt=Object.fromEntries(pacific.formatToParts(now).map(o=>[o.type,o.value]));
   const d=days.indexOf(pt.weekday), h=Number(pt.hour),w=s.visit.week, today=w[d];
   if(today&&h>=today[0]&&h<today[1])return {active:true,label:bi('按常规时间营业至 ','Scheduled until ')+pad(today[1])};
   if(today&&h<today[0])return {active:false,label:bi('今日 ','Today ')+pad(today[0])+bi(' 开门',' opening')};
   for(let i=1;i<=7;i++){
     const next=(d+i)%7;if(!w[next])continue;
     const when=i===1?bi('明天','Tomorrow'):bi('周'+'日一二三四五六'[next],days[next]);
     return {active:false,label:bi('下次开门 ','Next opening ')+when+' '+pad(w[next][0])}
   }
 }
 function badge(s){
   const t=shopTime(s);
   return `<span class="ge-hours ${t.active?'ge-within':''}">${t.label} PT</span>`;
 }
 function visit(s){
   const v=s.visit;
   return `<details class="ge-more"><summary>${bi('到店停车与服务费用','Parking & service rates')} ${icon('chevron-down',16)}</summary>
    <div class="ge-block"><h4>${bi('停车与装卸','Parking & loading')}</h4>
    <p>${esc(bi(...v.parking))}</p>
    <div class="ge-source">${v.parkURL?aux(v.parkURL,bi('停车资料','Parking source')):''}${aux('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('parking near '+s.address),bi('查附近停车场','Find nearby parking'))}</div>
    <h4>${bi('服务与参考价','Services & listed rates')}</h4>
    <p>${esc(bi(...v.service))}</p>
    <div class="ge-source">${v.links.map(([zh,en,url])=>aux(url,bi(zh,en))).join('')}</div>
    <small>${bi('资料核对','Checked')} ${s.checked} · ${bi('车位、排队及当日收费请向门店确认','Confirm parking, queues and fees with the shop')}</small></div></details>`
 }
 function byId(id){
   const s=SHOPS.find(x=>x.id===id);if(!s)return;
   document.querySelector('dialog[open]')?.close();
   region='all';tag='全部';focused=s.id;inHours=false;nearPoint=null;open('shops')
 }
 function near(s){
   if(s&&Number.isFinite(s.lat)&&Number.isFinite(s.lon)){
    nearPoint={lat:s.lat,lon:s.lon,name:s.name};
   }else nearPoint=null;
   document.querySelector('dialog[open]')?.close();
   region='all';tag='全部';focused='';inHours=false;open('shops')
 }
 const regions={all:'全区',OC:'橙县',LA:'洛杉矶县'};
 const matchService=s=>(tag==='全部'||s.tags.includes(tag))&&(!inHours||shopTime(s).active);
 const matchRegion=(s,r)=>r==='all'||s.region===r;
 const countRegion=r=>window.SHOPS.filter(s=>matchService(s)&&matchRegion(s,r)).length;
 const regionBar=()=>Object.entries(regions).map(([key,label])=>`<button data-ge-region="${key}" aria-pressed="${region===key}">${label}<span>${countRegion(key)}</span></button>`).join('');
 const terms={'脚蹼':'scuba fins','潜水衣':'wetsuit','防寒衣':'wetsuit','潜水服':'wetsuit','电脑表':'dive computer','潜水电脑':'dive computer','调节器':'scuba regulator','浮力背心':'scuba BCD','气瓶':'scuba tank','干衣':'drysuit','面镜':'scuba mask','水下摄影':'underwater housing','潜水灯':'dive light','自由潜':'freediving','长脚蹼':'freediving fins','背板':'scuba backplate'};
 let tab='shops',region='all',tag='全部',source='全部',query='',leaf=null,focused='',marks=new Map(),viewBounds;
 const getEl=id=>document.getElementById(id);
 const aux=(url,title)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title} ${icon('arrow-up-right',15)}</a>`;
 const go=s=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(s.address);
 const tel=s=>'tel:+1'+s.phone.replace(/\D/g,'');
 const sorted=()=>{const center=place();return window.SHOPS.filter(s=>matchService(s)&&matchRegion(s,region)).map(s=>({...s,km:kmBetween(center,s)})).sort((a,b)=>a.km-b.km)};
 const selectButtons=(options,selected,attr)=>options.map(n=>`<button data-ge-${attr}="${esc(n)}" aria-pressed="${n===selected}">${esc(n)}</button>`).join('');
 function view(){
  stop();
  return `<div class="wrap inside ge"><div class="ge-head"><div><h1>潜店与装备</h1><p>${tab==='shops'?'查找附近的充气、租赁与维修服务，出发前先联系门店。':'在本地找二手装备，或前往专业商家的回收与寄售专区。'}</p></div>
   <div class="ge-tabs"><button data-go="locker">${icon('watch',17)}${bi('装备库','Locker')}</button><button data-ge-tab="shops" aria-pressed="${tab==='shops'}">${icon('map-pin',17)}附近潜店</button><button data-ge-tab="market" aria-pressed="${tab==='market'}">${icon('bookmark',17)}二手市场</button></div></div>
   ${tab==='shops'?shops():market()}</div>`
 }
 function shops(){
  const origin=place(),list=sorted();
  if(!list.some(s=>s.id===focused))focused=list[0]?.id||'';
  return `<div class="ge-toolbar ge-regionbar"><div class="ge-region" role="group" aria-label="按地区筛选">${regionBar()}</div>
   <button class="ge-locate" data-locate title="使用浏览器位置重新排序">${icon('crosshair',16)}使用我的位置</button></div>
   <div class="ge-filter ge-services" role="group" aria-label="按服务筛选">${selectButtons(['全部','水肺','自由潜','鱼猎','充气','租赁','维修','课程','Nitrox'],tag,'tag')}</div>
   <div class="ge-ref">
    <span>${bi('按直线距离排序','Distance from')} · <b>${esc(origin.name)}</b></span>
    ${nearPoint?`<button data-ge-reset>${bi('恢复原位置','Reset origin')}</button>`:`<button data-ge-site>${bi('按当前潜点排序','Use selected site')} · ${esc(site.name)}</button>`}
    <button class="ge-filterhours" data-ge-hour aria-pressed="${inHours}">${icon('clock',15)}${bi('常规营业时段内','Within listed hours')}</button>
   </div>
   <div class="ge-hoursnote">${bi('按加州常规时间计算。非实时营业或车流信息，假日与临时调整请电话核实。','Based on normal Pacific hours. Call for holiday changes, queues and parking. No live status.')}</div>
   <div class="ge-layout"><div class="panel ge-mapbox">
    <div class="ge-maphead"><span>${icon('map-pin',17)}${esc(origin.name)} · ${list.length} 家</span><button data-ge-full>查看全图 ${icon('map',15)}</button></div>
    <div id="ge-map" aria-label="附近潜店地图"></div><div id="ge-current"></div>
    <div class="ge-caption" id="ge-status">按直线距离排序，标记为门店附近位置，导航请以街道地址为准。</div>
   </div>
   <div class="ge-list" id="ge-list">${list.map((s,i)=>`<article class="panel ge-shop${s.id===focused?' ge-active':''}" data-ge-id="${s.id}"><button data-ge-focus="${s.id}" class="ge-title" title="在地图上查看"><span class="ge-num">${i+1}</span><strong>${esc(s.name)}</strong><b>${dist(s.km,1)}</b></button>
    <div class="ge-tags">${badge(s)}<span class="ge-county">${regions[s.region]}</span>${s.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
    <div class="ge-line">${icon('map-pin',15)}${esc(s.address)}</div><div class="ge-line">${icon('clock',15)}${esc(s.hours)}</div><p>${esc(s.note)}</p>${visit(s)}
    <div class="ge-links"><a href="${tel(s)}">${icon('phone',15)}${esc(s.phone)}</a>${aux(s.url,'官网')}${s.rates?aux(s.rates,'租赁详情'):''}${aux(go(s),'导航')}</div></article>`).join('')||'<p>暂无符合条件的门店。</p>'}</div></div>
   <div class="ge-caption">共收录 ${window.SHOPS.length} 家门店，地址和常规营业时间核对于 2026-12-31。时间按加州当地时间显示，节假日营业与价格请向门店确认。</div>`
 }
 function stop(){clearInterval(hourTimer);if(leaf)leaf.remove();leaf=null;marks.clear()}
 function focus(id,fly){
  const s=sorted().find(s=>s.id===id);if(!s||!getEl('ge-current'))return;
  focused=id;
  getEl('ge-current').innerHTML=`<strong>${esc(s.name)}</strong><button class="ge-see" data-ge-see="${s.id}">${bi('停车与费用','Parking & fees')} ↓</button><div class="ge-links"><a href="${tel(s)}">${icon('phone',15)}${esc(s.phone)}</a>${aux(s.url,'官网')}${s.rates?aux(s.rates,'租赁详情'):''}${aux(go(s),'导航')}</div>`;
  for(const [k,m] of marks){m.setZIndexOffset(id===k?1000:0);m.getElement()?.classList.toggle('ge-picked',k===id)}
  const cards=[...document.querySelectorAll('[data-ge-id]')];cards.forEach(el=>el.classList.toggle('ge-active',el.dataset.geId===id));
  if(fly==='marker'){
   const card=cards.find(el=>el.dataset.geId===id),box=getEl('ge-list');
   if(box.scrollHeight>box.clientHeight)box.scrollTop=card.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop;
   else getEl('ge-current').scrollIntoView({block:'nearest'});
  }
  if(fly==='card'&&leaf){
   leaf.setView([s.lat,s.lon],15,{animate:false});
   if(matchMedia('(max-width:900px)').matches)getEl('ge-map').scrollIntoView({block:'center'});
  }
 }
 function init(){
  stop();const area=getEl('ge-map');if(!area)return;
  const o=place(),group=sorted();focus(focused);
  const hourKey=()=>pacific.format(Date.now());
  let last=hourKey();
  hourTimer=setInterval(()=>{if(!area.isConnected){stop();return}const key=hourKey();if(last!==key){last=key;if(inHours)render();else document.querySelectorAll('[data-ge-id]').forEach(el=>{const shop=SHOPS.find(s=>s.id===el.dataset.geId);if(shop)el.querySelector('.ge-hours').outerHTML=badge(shop)})}},30000);
  if(!group.length){area.textContent=bi('没有符合条件的门店。试试调整地区或服务。','No matching shops. Try a different region or service.');return}
  if(!window.L){area.textContent='地图暂不可用，仍可通过列表联系门店。';return}
  const map=L.map(area,{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false});
  leaf=map;viewBounds=group.map(s=>[s.lat,s.lon]);
  // If the user is far away, keep the shop cluster readable.
  if(!group.length||group[0].km<75)viewBounds.push([o.lat,o.lon]);
  map.fitBounds(viewBounds,{padding:[34,36],maxZoom:14,animate:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).on('tileerror',()=>{if(leaf===map&&getEl('ge-status'))getEl('ge-status').textContent='部分地图暂不可用，仍可通过店址导航。'}).addTo(map);
  L.circleMarker([o.lat,o.lon],{radius:7,fillOpacity:1,fillColor:'#2e72d6',color:'#fff',weight:3}).bindTooltip(esc(o.name),{direction:'top',permanent:true}).addTo(map);
  group.forEach((s,i)=>{
   const mark=L.marker([s.lat,s.lon],{title:s.name,icon:L.divIcon({className:'ge-dot',iconSize:[30,30],html:String(i+1)})}).addTo(map);
   mark.bindTooltip(esc(s.name),{direction:'top',offset:[0,-14]}).on('click',()=>focus(s.id,'marker'));
   marks.set(s.id,mark)
  });
  // At county scale the Dana Point shops can be less than a marker apart.
  // Fan out labels only at these scales, and draw a leader to each true point.
  const lines=L.layerGroup().addTo(map);
  function spread(){
   if(leaf!==map||!area.isConnected)return;
   const size=map.getSize(),placed=[map.latLngToContainerPoint([o.lat,o.lon])];
   lines.clearLayers();
   for(const s of group){
    const actual=[s.lat,s.lon],p=map.latLngToContainerPoint(actual),m=marks.get(s.id);
    if(!m)continue;
    let anchor=p;
    if(p.x>0&&p.y>0&&p.x<size.x&&p.y<size.y&&placed.some(v=>v.distanceTo(p)<34)){
     const choices=[];
     for(let r=32;r<=95;r+=12)for(let i=0;i<12;i++){
      const a=i*Math.PI/6,end=p.add([r*Math.cos(a),r*Math.sin(a)]);
      if(end.x<17||end.y<17||end.x>size.x-17||end.y>size.y-23||placed.some(v=>v.distanceTo(end)<34))continue;
      choices.push(end);
     }
     if(choices.length)anchor=choices[0];
    }
    const moved=anchor!==p;
    const coords=moved?map.containerPointToLatLng(anchor):actual;
    if(moved)L.polyline([actual,coords],{color:'#164b62',weight:1.6,opacity:.9,interactive:false}).addTo(lines);
    m.setLatLng(coords);placed.push(anchor)
   }
  }
  map.on('zoomend moveend resize',spread);spread();
  focus(focused)
 }
 function market(){
  return `<div class="panel ge-search">
   <form id="ge-query"><label>${icon('search',20)}<input type="search" id="ge-key" maxlength="100" aria-label="搜索二手装备" placeholder="输入品牌、型号或装备" value="${esc(query)}"></label><button class="primary">搜索装备</button></form>
   <div class="ge-terms">${['脚蹼','防寒衣','电脑表','浮力背心','调节器','水下摄影'].map(t=>`<button data-ge-term="${t}">${t}</button>`).join('')}<button data-ge-term="">清空</button></div>
  </div>
  <div class="ge-toolbar"><div class="ge-filter">${selectButtons(['全部','本地交易','专业潜水','综合平台'],source,'source')}</div>
  <small>库存、价格与交易由外部平台提供</small></div>
  <section id="ge-vendors" aria-live="polite">${vendors()}</section>
  <aside class="panel ge-safety">${icon('shield-alert',22)}<div><strong>二手生命支持装备需先检修</strong><p>购买调节器、浮力背心或气瓶前先索取保养记录，确认零件和维修支持。首次使用前请合格技师检查。气瓶还需核实目检和水压测试记录。</p><div class="ge-links">${aux('https://dan.org/safety-prevention/return-to-diving-safely/equipment/','DAN 装备指南')}${aux('https://dan.org/alert-diver/article/inspecting-and-testing-scuba-cylinders/','气瓶检验')}<button data-ge-repair>查附近维修点 ${icon('arrow-right',15)}</button></div></div></aside>`
 }
 function vendors(){
  const q=Object.hasOwn(terms,query)?terms[query]:query;
  const all=window.MARKETS.filter(v=>source==='全部'||v.type===source);
  if(q)all.sort((a,b)=>Number(!!b.search)-Number(!!a.search));
  const direct=all.filter(v=>v.search).length;
  return `<p class="ge-instruction">${q?'关键词 “'+esc(q)+'” 可带入 '+direct+' 家平台。选择下方搜索链接查看商品，其他专区需手动查找。':'选择平台进入专区，或先输入关键词生成跨站搜索链接。外站可能同时展示新品。'}</p>
   <div class="ge-grid">${all.map(v=>{
    const canSearch=q&&v.search;
    const url=canSearch?v.search.replace('{q}',encodeURIComponent(q)):v.url;
    return `<article class="panel ge-vendor"><div class="ge-vheader"><span class="ge-vicon">${icon(v.type==='专业潜水'?'anchor':v.type==='本地交易'?'map-pin':'bookmark',21)}</span><div><small>${esc(v.type)}</small><h2>${esc(v.name)}</h2></div></div>
    <div class="ge-area">${esc(v.area)}</div><p>${esc(v.note)}</p>
    <div class="ge-visit">${aux(url,canSearch?'在此平台搜索':v.id==='divecenter'?'查看换购流程':'进入装备专区')}${canSearch?aux(v.url,'平台入口'):''}</div></article>`
   }).join('')}</div>`
 }
 function open(which){
  tab=which;if(location.hash==='#gear'){render();window.scrollTo(0,0)}else location.hash='gear'
 }
 function apply(term){
  query=String(term).trim();getEl('ge-key').value=query;getEl('ge-vendors').innerHTML=vendors()
 }
 document.addEventListener('submit',e=>{if(e.target.id==='ge-query'){e.preventDefault();apply(getEl('ge-key').value)}});
 document.addEventListener('click',e=>{
  const b=e.target.closest('.ge button');if(!b)return;
  const d=b.dataset;
  if('locate' in d){nearPoint=null;focused=''}
  if(d.geSee){const card=document.querySelector('[data-ge-id="'+d.geSee+'"]');if(card){card.querySelector('details').open=true;card.scrollIntoView({block:'start',behavior:'smooth'})}}
  else if('geHour' in d){inHours=!inHours;render()}
  else if('geReset' in d){nearPoint=null;focused='';render()}
  else if('geSite' in d){nearPoint={name:site.name,lat:site.lat,lon:site.lon};focused='';render()}
  else if(d.geTab)open(d.geTab);
  else if(d.geRegion){region=d.geRegion;focused='';render()}
  else if(d.geTag){tag=d.geTag;focused='';render()}
  else if(d.geFocus)focus(d.geFocus,'card');
  else if('geFull' in d&&leaf)leaf.fitBounds(viewBounds,{padding:[34,36],maxZoom:14,animate:false});
  else if('geTerm' in d)apply(d.geTerm);
  else if(d.geSource){source=d.geSource;query=getEl('ge-key').value.trim();render()}
  else if('geRepair' in d){region='all';tag='维修';focused='';inHours=false;nearPoint=null;open('shops')}
 });
 window.addEventListener('hashchange',()=>{if(location.hash!=='#gear'){stop();tab='shops'}});
 return {view,init,open,near,byId}
})();
