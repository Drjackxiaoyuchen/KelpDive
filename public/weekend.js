'use strict';
const kdWeekend=(()=>{
 const slots=['07:00','09:00','11:00','14:00'];
 const known=id=>BREAKS.find(x=>x.id===id)||atlasItem(id);
 const stateName=s=>s==='compare'?bi('候选','Candidate'):s==='wait'?bi('需复核','Review'):bi('建议改期','Postpone');
 const weekday=d=>new Intl.DateTimeFormat(KD_EN?'en-US':'zh-CN',{weekday:'short',timeZone:'UTC'}).format(new Date(d+'T12:00Z'));
 const weekend=d=>[0,6].includes(new Date(d+'T12:00Z').getUTCDay());
 const future=(d,h)=>d>localDay(Date.now())||d===localDay(Date.now())&&h>ptHour(Date.now());
 const span=h=>h+'–'+String(Number(h.slice(0,2))+2).padStart(2,'0')+':00';
 const wf={
  laguna_beach_california_united_states:['Laguna Beach','shaws','divers','crescent','woods','thalia','catalog-104'],
  dana_point:['Dana Point Buoy','doheny','salt'],
  balboa_pier_newport_beach:['Balboa Pier','crystal','newportpier'],
  huntington_beach:['Huntington Beach','hbpier','hbstate'],
  san_clemente_pier:['San Clemente Pier','sanc']
 };
 function wind(a){
  const match=Object.entries(wf).find(([,arr])=>arr.includes(a.id));
  if(!match)return '';
  return `<div class="wkWind" translate="no">${link('https://www.windfinder.com/forecast/'+match[0],'Windfinder · '+match[1][0])} ${bi('区域预报对照 · 不计入排名','Regional forecast · outside ranking')}</div>`
 }
 let run=0,timer,view,anchor=null,selected='',slot='',sport='';
 const scope=()=>anchor?{...gPoint(anchor),name:anchor.name}:null;
 function restore(){
  const q=new URLSearchParams(location.search),a=known(q.get('coast'));
  if(a&&q.get('day')&&!pDays().includes(q.get('day'))){rankState.when='';show('KelpDive',bi('分享日期已超出预报范围，已恢复默认日期。','Shared date outside the forecast. Showing the default date.'));return}
  if(!a||!gPoint(a)||!Object.hasOwn(rankSports,q.get('sport'))||!pDays().includes(q.get('day'))||!slots.includes(q.get('at')))return;
  anchor=a;Object.assign(rankState,{when:q.get('day'),at:q.get('at'),sport:q.get('sport'),radius:50})
 }
 function openRank(a,st){
  anchor=a;
  Object.assign(rankState,{when:st.when,at:st.at,sport:st.sport,radius:50});
  modal.close();
  if(page==='rank'){render();scrollTo(0,0)}else location.hash='rank'
 }
 function toolbar(a,type='',date='',at=''){
  const b=known(a.id);
  if(!b||!gPoint(b))return '';
  const s=type||(BREAKS.includes(b)?'surf':b.free&&!b.scuba?'free':'scuba');
  return `<div class="wkTools" translate="no"><button type="button" data-wk-swap="${a.id}" data-wk-sport="${s}" data-wk-date="${esc(date)}" data-wk-at="${esc(at)}">${icon('route',16)} Plan B · ${bi('换个地点','Find another spot')}</button>${kdWatch.button(b)}</div>`
 }
 function tripTools(a,plan){
  if(a.access!=='shore'||plan.period!=='白天')return '';
  const sightseeing=plan.purpose==='观光';
  const spear=plan.type==='自由潜'&&plan.purpose==='渔猎'&&plan.target==='鱼类';
  const kind=spear?'spear':sightseeing&&plan.type==='水肺'?'scuba':sightseeing&&plan.type==='自由潜'?'free':'';
  return kind?toolbar(a,kind,plan.date,plan.at):''
 }
 function shell(){
  return `<section class="wk" id="weekend" translate="no">
   <div class="wkHead"><h2>${icon('waves',20)}${bi('周末雷达','Weekend radar')}</h2><button data-wk-jump>${icon('map',15)}${bi('洋流地图','Currents')}</button>${kdWatch.button(site)}</div>
   <div class="wkInner" aria-live="polite">${bi('正在比较未来七天的海况…','Comparing the next seven days…')}</div>
  </section>`
 }
 function reset(){clearTimeout(timer);run++;view=null}
 function scan(packs,s,days){
  const result=[];
  for(const when of days)for(const at of slots){
   if(!future(when,at))continue;
   const st={when,at,sport:s,screenOnly:true};
   const rows=rankSort(packs.map(p=>rankWindow(p,st)));
   if(rows.length)result.push({when,at,sport:s,top:rows[0]})
  }
  return result
 }
 function pick(windows,day,h){
  const chosen=windows.filter(v=>(!day||v.when===day)&&(!h||v.at===h));
  const weekends=chosen.filter(v=>weekend(v.when));
  const list=weekends.length?weekends:chosen.length?chosen:windows;
  return [...list].sort((x,y)=>{
   const priority={compare:0,wait:1,stop:2};
   return priority[x.top.status]-priority[y.top.status]||Number(!!y.top.r)-Number(!!x.top.r)||y.top.score-x.top.score
  })[0]
 }
 function choices(s){
  return `<select aria-label="${bi('活动','Activity')}" id="wkSport">${Object.entries(rankSports).map(([key,[z,e]])=>`<option value="${key}" ${s===key?'selected':''}>${bi(z,e)}</option>`).join('')}</select>`
 }
 function draw(v){
  const host=$('#weekend .wkInner');if(!host)return;
  const {rows,st,windows}=v,x=rows[0],a=x?.a;
  if(!x){host.innerHTML=`${choices(sport)} ${bi('附近没有符合该活动的海岸点。','No nearby sites for this activity.')} <button data-wk-rank>${bi('扩大搜索','Widen search')}</button>`;return}
  const {when,at}=st;
  const backup=rows.slice(1).find(r=>r.status==='compare');
  const week=pDays().map(d=>{
   const day=windows.filter(e=>e.when===d);
   const state=when===d?x.status:pick(day,d,at)?.top.status;
   return `<button data-wk-day="${d}" aria-pressed="${when===d}" ${day.length?'':'disabled'}><span>${weekday(d)}</span><b>${+d.slice(5,7)}/${+d.slice(8)}</b><i class="${state||''}">${state?({compare:bi('候选','Pick'),wait:bi('复核','Check'),stop:bi('改期','Hold')})[state]:'—'}</i></button>`
  }).join('');
  const hours=windows.filter(w=>w.when===when).map(w=>`<option value="${w.at}" ${at===w.at?'selected':''}>${span(w.at)} PT</option>`).join('');
  const vicinity=esc(v.origin.name);
  const observations=x.cache.posts?.filter(p=>!p.hidden&&p.spot===a.id&&num(p.observed)&&p.observed<=Date.now()&&Date.now()-p.observed<=86400000).length;
  const summary=x.status==='compare'?bi('本时段候选','Shortlisted'):bi('对照点','For comparison');
  const detail=x.reasons[0]||bi('到场复核浪区、能见度和开放状态。','Recheck surf, visibility and access on arrival.');
  const metric=(name,value)=>`<div><small>${name}</small><b>${value}</b></div>`;
  host.innerHTML=`<div class="wkGrid">
    <div class="wkChoice">
     <div class="wkWhere">${choices(sport)}<span>${icon('map-pin',13)} ${vicinity} · ${rows.length} ${bi('处','sites')}</span></div>
     <div class="wkWeek">${week}</div>
     <div class="wkWhen"><select id="wkTime" aria-label="${bi('到达时段','Arrival window')}">${hours}</select>
     <button data-wk-auto>${bi('重选周末','Scan weekend')}</button></div>
    </div>
    <div class="wkFocus">
     <div class="wkName"><strong>${esc(a.name)}</strong><span class="${x.status}">${stateName(x.status)}</span></div>
     <div class="wkSub">${summary} · ${weekday(when)} ${span(at)} PT · ${dist(x.km,1)}</div>
     <div class="wkMetrics">${metric(bi('最高浪高','Peak waves'),pVal(x.wave,'wave'))}${metric(bi('最大风速','Peak wind'),pVal(x.wind,'wind'))}${metric(sport==='surf'?bi('涌浪周期','Swell period'):bi('能见度预期','Vis outlook'),sport==='surf'?(num(x.period)?x.period.toFixed(1)+' s':'—'):(v.loading?'…':visLabel(x.forecast)))}</div>
     <p>${esc(detail)}</p>
     ${backup&&!v.loading?`<p><b>Plan B</b> · ${esc(backup.a.name)} · ${pVal(backup.wave,'wave')}</p>`:''}
     <div class="wkMeta">${kf.plan(x.d,x.r)}${sport==='surf'?'':`<span>${bi('24h 实报','24h reports')} · ${observations??'—'} · ${bi('能见度为实验预报','Experimental visibility')}</span>`}</div>
    </div>
    <div class="wkActs"><button data-wk-rank>${icon('map-pin',16)}${bi('地图与排名','Map & ranking')}</button><button data-wk-swap="${a.id}" data-wk-sport="${sport}" data-wk-date="${when}" data-wk-at="${at}">Plan B · ${bi('对比备选','Alternatives')}</button><button data-wk-share ${v.loading?'disabled':''}>${bi('分享','Share')}</button></div>
   </div>
   <div class="wkNote">${bi('先按海况筛选，选中后再核对能见度。出发前请复查公告和现场条件。','Visibility checked on selection for dives. Recheck notices and local conditions before going.')}</div>`
 }
 async function loadRadar(){
  reset();
  const seq=run,box=$('#weekend .wkInner');if(!box)return;
  const origin=originPoint||site;
  const pref=get('radarActivity','scuba');
  sport=sport||(Object.hasOwn(rankSports,pref)?pref:'scuba');
  const pool=rankPool(sport,origin,50);
  const chosen=pool.slice(0,4);
  const extra=pool.filter(p=>kdWatch.ids().includes(p.a.id)&&!chosen.includes(p)).slice(0,2);
  if(box.querySelector('.wkFocus')){box.querySelector('.wkFocus').style.opacity='.55';for(const b of box.querySelectorAll('.wkActs button'))b.disabled=true}
  timer=setTimeout(()=>{if(!document.hidden&&page==='home')loadRadar()},300000);
  try{
   const packs=await rankCollect([...chosen,...extra],{sport,screenOnly:true},false,()=>seq===run);
   if(seq!==run)return;
   const windows=scan(packs,sport,pDays()),st=pick(windows,selected,slot);
   if(!st){view={origin,rows:[],st:{sport,when:pDays()[1],at:'09:00'}};draw(view);return}
   const ordered=()=>rankSort(packs.map(p=>rankWindow(p,st)));
   view={origin,st,windows,rows:ordered(),loading:sport!=='surf'};
   draw(view);
   if(sport!=='surf'){
    await Promise.all(packs.map(async p=>{
     const ms=p.index.byLocal.get(st.when+' '+st.at)?.ms;
     if(num(ms))p.optics=await visOptics(p.point,ms)
    }));
    if(seq!==run)return;
    view.rows=ordered();view.loading=false;draw(view)
   }
   kdWatch.ingest(view.rows,st)
  }catch(e){
   if(seq===run)box.innerHTML=`${choices(sport)} ${bi('周末预报暂不可用','Weekend outlook unavailable')} <button data-wk-auto>${bi('重试','Retry')}</button>`;
   console.warn(e)
  }
 }
 let swapSeq=0;
 function alternatives(pool,id,reason){
  const others=pool.filter(x=>x.a.id!==id);
  if(reason!=='park')return others;
  const street=kdArrival.parking(known(id));
  return others.filter(x=>!street||kdArrival.parking(x.a)!==street)
 }
 async function swap(a,s,when,at,reason='near'){
  const mark=++swapSeq;
  if(!a||!gPoint(a))return;
  if(when&&!pDays().includes(when)&&when>localDay(Date.now())){show('Plan B',bi('超出七天预报范围，请另选日期。','Outside the seven-day forecast. Choose another date.'));return}
  if(!when||!at||when<localDay(Date.now())||when===localDay(Date.now())&&at<ptHour(Date.now())){
   const next=Date.now()+hour;when=localDay(next);at=ptHour(next)
  }
  const surfing=reason==='surf',st={when,at,sport:surfing?'surf':s};
  const filters=[['near',bi('附近同活动','Nearby')],['now',bi('下一整点','Next hour')],['park',bi('换停车点','Other parking')],['later',bi('晚两小时','2 h later')]];
  if(s!=='surf')filters.push(['surf',bi('单查冲浪','Check surf')]);
  if(reason==='now'){const next=Date.now()+hour;st.when=localDay(next);st.at=ptHour(next)}
  if(reason==='later'){
   const h=Number(at.slice(0,2))+2;
   if(h>=24)st.when=new Date(Date.parse(when+'T12:00Z')+86400000).toISOString().slice(0,10);
   st.at=String(h%24).padStart(2,'0')+at.slice(2)
  }
  show('Plan B · '+esc(a.name),`<section class="wkSwap" translate="no"><div class="wkFilters">${filters.map(([key,title])=>`<button data-wk-filter="${key}" aria-pressed="${reason===key}">${title}</button>`).join('')}</div>
   <p>${st.when} · ${st.at} PT · ${bi(...rankSports[st.sport])} · ${bi('距原地点直线距离','Straight line from original spot')}</p>
   <div id="wkOptions" aria-live="polite">${bi('正在核对附近地点…','Checking alternatives…')}</div>
   <div class="wkLinks"><button data-go="gear">${bi('附近潜店','Dive shops')}</button><button data-go="live">${bi('看海岸直播','Watch cams')}</button><button data-go="community">${bi('查看实报','Field reports')}</button></div></section>`);
  const host=$('#wkOptions');
  for(const btn of $$('.wkFilters button'))btn.onclick=()=>swap(a,s,when,at,btn.dataset.wkFilter);
  const spots=rankPool(st.sport,gPoint(a),50);
  const pool=(reason==='later'?spots:alternatives(spots,a.id,reason)).slice(0,6);
  try{
   const packs=await rankCollect(pool,st,false,()=>mark===swapSeq&&host.isConnected&&modal.open);
   if(mark!==swapSeq||!host.isConnected||!modal.open)return;
   const rows=rankSort(packs.map(p=>rankWindow(p,st)));
   if(reason==='park')rows.sort((x,y)=>x.status===y.status?Number(!!kdArrival.parking(y.a))-Number(!!kdArrival.parking(x.a)):0);
   const any=rows.some(x=>x.status==='compare');
   host.innerHTML=`${any?'':`<strong>${bi('没有通过筛选的备选点，建议暂缓。','No qualifying alternatives. Hold off.')}</strong>`}
   ${reason==='park'?`<p>${bi('对照停车入口，车位需现场确认。','Compare parking access. Occupancy is unverified.')}</p>`:''}
   ${rows.slice(0,3).map(x=>`<article>
    <div class="wkName"><strong>${esc(x.a.name)}</strong><span class="${x.status}">${stateName(x.status)}</span></div>
    <p>${dist(x.km,1)} · ${bi('浪高','Waves')} ${pVal(x.wave,'wave')} · ${bi('风','Wind')} ${pVal(x.wind,'wind')} ${st.sport==='surf'?'':' · '+visLabel(x.forecast)}</p>
    <div class="wkMeta">${kf.plan(x.d,x.r)}</div>
    ${x.reasons.length?`<p>${esc(x.reasons[0])}</p>`:''}
    ${kdArrival.panel(x.a)||`<p>${bi('停车入口待核实','Check parking locally')}</p>`}
    <div class="wkLinks">${st.sport==='surf'?`<button data-wk-break="${x.a.id}">${bi('冲浪指南','Surf guide')}</button>`:`<button data-atlas="${x.a.id}">${bi('地点详情','Site details')}</button>${x.status==='compare'?`<button data-wk-trip="${x.a.id}">${bi('用此备选','Use this spot')}</button>`:''}`}</div></article>`).join('')}
   <button id="wkCompare">${bi('查看这一带的完整排名与地图','All sites on map, including original')} →</button>`;
   $('#wkCompare').onclick=()=>openRank(a,st);
   for(const b of host.querySelectorAll('[data-wk-trip]'))b.onclick=()=>{modal.close();rankTrip(known(b.dataset.wkTrip),st)}
  }catch(e){host.textContent=bi('暂时无法核对，请稍后重试。','Unable to compare. Retry later.');console.warn(e)}
 }
 async function share(){
  if(!view?.rows.length||view.loading)return;
  const {st,rows}=view,url=new URL(location.pathname,location.origin);
  const a=originPoint?rows[0].a:site;
  url.search=new URLSearchParams({coast:a.id,sport:st.sport,day:st.when,at:st.at});
  url.hash='rank';
  const text=`${rows[0].a.name} · ${st.when} ${span(st.at)} PT · ${bi(...rankSports[st.sport])} · ${stateName(rows[0].status)} · ${bi('请重新核对海况','Recheck before going')}`;
  if(navigator.share)try{await navigator.share({title:'KelpDive',text,url:url.href});return}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+' '+url.href);$('#weekend [data-wk-share]').textContent=bi('已复制','Copied')}
  catch{show('KelpDive',`<textarea readonly>${esc(text+' '+url.href)}</textarea>`)}
 }
 document.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;if(!d)return;
  if(d.wkBreak){modal.close();pickBreak(d.wkBreak);return}
  if(d.wkSwap){swap(known(d.wkSwap),d.wkSport,d.wkDate,d.wkAt);return}
  if(page!=='home')return;
  if('wkJump' in d)$('#oceanStage')?.scrollIntoView({block:'start'});
  if('wkRank' in d&&view)openRank(originPoint?null:site,view.st);
  if('wkShare' in d)share();
  if(d.wkDay||'wkAuto' in d){
   selected=d.wkDay||'';slot=selected&&view&&future(selected,view.st.at)?view.st.at:'';loadRadar()
  }
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='wkSport'){sport=e.target.value;save('radarActivity',sport);loadRadar()}
  if(e.target.id==='wkTime'){selected=view?.st.when||selected;slot=e.target.value;loadRadar()}
 });
 document.addEventListener('visibilitychange',()=>{if(page==='home'&&!document.hidden)loadRadar()});
 return {shell,loadRadar,reset,toolbar,tripTools,wind,restore,scope,openRank,clear:()=>{anchor=null},scan,pick,alternatives}
})();
