'use strict';
window.kdCompare=(()=>{
 let ids=[],saved='',when='',at='',generation=0,timer;
 const hours=Array.from({length:24},(_,i)=>String(i).padStart(2,'0')+':00');
 const sites=()=>ATLAS.filter(a=>a.access==='shore'&&gPoint(a));
 const valid=()=>pDays().includes(when)&&hours.includes(at)&&(when>localDay(Date.now())||at>=ptHour(Date.now()));
 const stamp=t=>localDay(Date.parse(t)).slice(5)+' '+ptHour(Date.parse(t))+' PT';
 function choices(){
  const pool=sites();
  return [...new Set([...favorites,'shaws','divers','crescent','woods','crystal','salt',...pool.map(a=>a.id)])].filter(id=>pool.some(a=>a.id===id))
 }
 function html(){
  const days=pDays(),key=JSON.stringify(favorites);
  if(!ids.length||saved!==key){ids=choices().slice(0,2);saved=key}
  if(!valid()){when=ptHour(Date.now())>'08:00'?days[1]:days[0];at='08:00'}
  return `<section id="cmp20" class="wrap inside" translate="no">
   <div class="cp20title"><h1>${bi('岸潜点对比','Compare shore sites')}</h1><a href="#me">${icon('heart',16)} ${bi('我的收藏','Favorites')}</a></div>
   <p>${bi('收藏的岸潜点优先列出。按同一加州时刻比较风浪、能见度和入口。','Mapped shore sites, favorites first. Compare forecasts and access at the same Pacific hour.')}</p>
   <div class="cp20controls"><label>${bi('日期','Date')}<input type="date" id="cmp20day" min="${days[0]}" max="${days.at(-1)}" value="${when}"></label>
    <label>${bi('到达时间','Arrival')} · PT<select id="cmp20hour">${hours.map(h=>`<option ${at===h?'selected':''}>${h}</option>`).join('')}</select></label>
    <button id="cmp20toggle" class="place"></button></div>
   <div class="cp20box"><div id="cmp20spots"></div>
    <div id="cmp20status" role="status"></div>
    <div id="cmp20matrix"></div>
   </div>
   <p>${bi('模型网格可能覆盖多个海湾。浪高并非岸边破浪高度，水下能见度为实验预期。须另查现场警示、保护区边界和通行限制。','Neighboring sites may share a forecast grid. Wave heights are offshore, visibility outlooks experimental. Check posted warnings, access and protected area boundaries.')}</p>
   <p>Generated using E.U. Copernicus Marine Service Information · ${link('https://doi.org/10.48670/moi-00015','Kd')} · ${link('https://doi.org/10.48670/moi-00279','ZSD')} · ${link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo')} · ${link('https://ocbeachinfo.com/','OC Beachinfo')}</p>
  </section>`
 }
 function metrics(a,pack={}){
  const {sample,d,cache={}}=pack;
  const area=sample?.kind==='area';
  const row=(area||sample?.kind==='site')&&sample.id===a.id&&isFresh(d?.time,.5)&&briefDateRows(d,a,when,at)?.r;
  const wind=row&&isFresh(d.fetched?.weather,.5)&&row.weather;
  const sea=row&&isFresh(d.fetched?.marine,.5)&&row.marine;
  const f=!area&&wind&&sea?visForecast(pack,row):null;
  const obs=rankViz(cache.posts,a.id,Date.now(),true);
  const source=k=>(area?bi('区域 · ','Area · '):'')+stamp(d.fetched[k])+(num(d[k]?.km)?' · '+dist(d[k].km,1):'');
  const q=coastLens.quality(a,cache);
  const [level,text,,url,checked]=gVerdict(a,cache);
  const warning=level==='stop'?`<b class="cp20warn">${esc(text)}</b>${url?`<small>${link(url,bi('公告','Notice'))} ${esc(gAge(checked))}</small>`:''}`:'';
  const current=q?`<span>${esc(coastLens.waterText(q))}</span>${q.checkedAt?`<small>OC · ${stamp(q.checkedAt)}</small>`:''}`:'';
  const trend=key=>window.kdTrend22?.render(sample,d,row,key)||'';
  const reading=(v,key)=>num(v)&&v>=0?pVal(v,key):'—';
  return [
   (warning+current)||bi('请核实','Verify locally'),
   `<strong>${reading(sea?.wave,'wave')}</strong>${sea?`<small>${source('marine')}</small>${trend('wave')}`:''}`,
   `<strong>${reading(wind?.wind,'wind')}</strong><small>${bi('阵风','Gust')} ${reading(wind?.gust,'wind')}</small>${wind?`<small>${source('weather')}</small>${trend('wind')}`:''}`,
   sea&&num(sea.flow)&&sea.flow>=0?pSpeed(sea.flow)+`<small>${source('marine')}</small>`:'—',
   `<b>${visLabel(f)}</b>${f?`<small>${f.limited?bi('低把握','Low confidence'):bi('实验预报','Experimental')}</small>${kf.visibility(f)}`:''}`,
   obs?`<b>${pVal(obs.visibility,'height')}</b><small>${obs.guest?bi('游客 · ','Guest · '):''}${esc(shoreDate(obs.observed))}</small>`:cache.posts?bi('暂无实报','No report'):bi('暂不可用','Unavailable')
  ]
 }
 function access(a){
  const g=gAccess(a),r=captainRule(a);
  const state={closed:bi('禁止捕捞','No take'),limited:bi('仅限定例外','Limited exceptions'),mixed:bi('跨区核界','Check boundaries')}[r.state]||bi('待核实','Verify rules');
  return [
   esc(gText(KD_COVES[a.id]?.entry)||g.address||bi('入口待核实','Verify access')),
   esc(gParkingLine(a))+(g.url?`<small>${link(g.url,bi('来源','Source'))} ${esc(g.checked||'')}</small>`:''),
   r.url?link(r.url,state):state,
   `<button class="text" data-atlas="${a.id}">${bi('地点详情','Details')}</button>${valid()?`<button class="primary" data-cmp-plan="${a.id}">${bi('带入计划','Plan')}</button>`:''}`
  ]
 }
 function mount(){
  const root=document.getElementById('cmp20');
  const controls=root.querySelector('#cmp20spots'),toggle=root.querySelector('#cmp20toggle'),matrix=root.querySelector('#cmp20matrix'),status=root.querySelector('#cmp20status');
  function selectors(){
   const all=choices();
   toggle.textContent=ids.length===2?bi('＋ 第三个地点','+ Third site'):bi('移除第三个','Remove third');
   root.style.setProperty('--columns',ids.length);
   controls.innerHTML=ids.map((id,i)=>`<label><small>${String.fromCharCode(65+i)} ${favorites.includes(id)?'♥':''}</small><span>${esc(atlasItem(id).name)}</span>${icon("chevron-down",15)}
    <select data-cmp20="${i}">${all.map(k=>`<option value="${k}" ${k===id?'selected':ids.includes(k)?'disabled':''}>${esc(atlasItem(k).name)}</option>`).join('')}</select></label>`).join('')
  }
  function draw(places,packs,state){
   const labels=[bi('当前通告 · 与出行日期分开核实','Current notices · check again before going'),bi('有效浪高 · Open-Meteo','Wave height · Open-Meteo'),bi('风速 · Open-Meteo','Wind · Open-Meteo'),bi('表层流速模型 · Open-Meteo','Surface current model · Open-Meteo'),bi('水下能见度预期 · KelpDive','Visibility outlook · KelpDive'),bi('近 24 小时实报 · 社区','Site visibility · Community · 24 h'),bi('常用入口','Access'),bi('停车','Parking'),bi('采捕限制','Harvest rules'),bi('下一步','Next')];
   const columns=places.map((a,i)=>[...(packs?metrics(a,packs[i]):Array(6).fill(state==='loading'?'…':'—')),...access(a)]);
   matrix.innerHTML=labels.map((l,i)=>`<div class="cp20row"><div class="cp20label">${l}</div>${columns.map(col=>`<div class="cp20cell">${col[i]}</div>`).join('')}</div>`).join('');
   matrix.dataset.state=state
  }
  async function update(){
   clearTimeout(timer);
   const run=++generation,active=()=>run===generation&&root.isConnected;
   const places=ids.map(atlasItem);
   if(!valid()){
    status.textContent=bi('请选择未来七天内尚未过去的整点。','Choose a future hour in the seven-day forecast.');
    draw(places,null,'invalid');return
   }
   const slot={when,at,sport:'scuba'};
   status.textContent=bi('正在核对预报和实报…','Checking forecasts and reports…');
   draw(places,null,'loading');
   const packs=await Promise.all(places.map(async a=>{
    try{return (await rankCollect([{a,point:gPoint(a)}],slot,false,active))[0]}catch{return undefined}
   }));
   if(!active())return;
   if(!valid())return update();
   status.textContent=when+' · '+at+' PT · '+bi('风浪标注获取时间和网格距离。区域预报仅供参考，— 表示缺测或过期。','Wind and waves show retrieval time and grid distance. Area data are regional. Dashes mark missing or stale data.')+
    (window.kdTrend22?bi(' 变化值对比本机 48 小时内上次获取的同地点、同网格、同一时段预报。',' Changes compare the previous forecast downloaded here within 48 h for the same site, grid and arrival hour.'):'');
   draw(places,packs,'ready');
   timer=setTimeout(()=>{if(active())update()},300000)
  }
  toggle.onclick=()=>{
   if(ids.length===3)ids.pop();else ids.push(choices().find(k=>!ids.includes(k)));
   selectors();update()
  };
  controls.onchange=e=>{
   ids[Number(e.target.dataset.cmp20)]=e.target.value;selectors();update()
  };
  root.querySelector('#cmp20day').onchange=e=>{when=e.target.value;update()};
  root.querySelector('#cmp20hour').onchange=e=>{at=e.target.value;update()};
  matrix.onclick=e=>{
   const id=e.target.closest('[data-cmp-plan]')?.dataset.cmpPlan;
   if(!id||!ids.includes(id))return;
   if(!valid())return update();
   Object.assign(trip,{date:when,at});
   setTrip(atlasItem(id))
  };
  selectors();update()
 }
 return {html,mount}
})();
