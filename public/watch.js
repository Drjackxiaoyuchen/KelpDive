'use strict';
const kdWatch=(()=>{
 const key='spotAlerts', topics={
  water:['水质与关闭','Water & closures'],vis:['能见度实报','Visibility'],fish:['鱼讯','Fish reports'],
  window:['候选时段','Matching windows'],change:['海况或筛选变差','Conditions worsen']
 };
 const latest=new Map();
 let refreshId=0;
 const read=()=>get(key,{spots:{},items:[],samples:{}});
 const ids=()=>Object.keys(read().spots).filter(port);
 const fresh=(item,now)=>{
  if(item.arrival)return item.arrival>now&&now-item.at<15*60000;
  return now-item.at<(item.type==='water'?10*60000:24*hour);
 };
 function current(){
  const state=read(),now=Date.now();
  state.items=state.items.filter(x=>state.spots[x.id]?.includes(x.type)&&fresh(x,now));
  for(const [k,s] of Object.entries(state.samples))if(s.arrival<=now||now-s.at>24*hour)delete state.samples[k];
  return state
 }
 function label(s){
  const n=s.items.filter(x=>!x.seen).length;
  return icon('bell',16)+bi('订阅','Alerts')+(n?'<b>'+n+'</b>':'')
 }
 function button(a){
  return `<button type="button" translate="no" class="kwButton" data-kw-open="${esc(a?.id||'')}">${label(current())}</button>`
 }
 function persist(state){
  state.items.sort((a,b)=>b.at-a.at);
  state.items.length=Math.min(state.items.length,60);
  save(key,state);
  const result=current();
  for(const b of $$('[data-kw-open]'))b.innerHTML=label(result);
  const inbox=$('.kwInbox');
  if(inbox)inbox.innerHTML=entries(result);
 }
 function collect(state,a,cache){
  const id=a.id,flags=state.spots[id];
  if(!flags)return;
  function put(type,entry){
   if(!flags.includes(type))return;
   const prior=state.items.find(x=>x.id===id&&x.type===type);
   state.items=state.items.filter(x=>x!==prior);
   if(entry)state.items.push({id,type,...entry,seen:prior?.token===entry.token&&!!prior?.seen})
  }
  const q=coastLens.quality(a,cache),park=cache.parks?.[id];
  if(park?.closed&&isFresh(park.checked,1/6)){
   put('water',{token:'park',at:time(park.checked)})
  }else if(q&&q.status!=='unknown'){
   const token=[q.status,q.match,q.notice].join('/');
   put('water',q.status==='clear'?null:{token,at:time(q.checkedAt),q});
  }else if(park?.closed===false&&isFresh(park.checked,1/6))put('water',null);
  const restricted=!!park?.closed||!!q&&q.status!=='clear';
  if(restricted)state.items=state.items.filter(x=>x.id!==id||x.type!=='window');
  if(!Array.isArray(cache.posts))return restricted;
  const now=Date.now(),posts=cache.posts.filter(p=>!p.hidden&&p.spot===id&&num(p.observed)&&p.observed<=now&&now-p.observed<24*hour).sort((a,b)=>b.observed-a.observed);
  for(const type of ['vis','fish']){
   const p=posts.find(x=>type==='fish'?x.fish:num(x.visibility)&&x.visibility>=0&&x.visibility<=100);
   put(type,p&&{token:p.id||p.observed,at:p.observed,guest:!!p.guest,visibility:type==='vis'?p.visibility:null})
  }
  return restricted
 }
 function forecast(state,row,sport,restricted){
  const {a,arrival,status,wave,wind,d,unmatched}=row,id=a.id,flags=state.spots[id],now=Date.now();
  if(!flags||!rankSports[sport])return;
  if(!num(arrival)||arrival<=now){
   state.items=state.items.filter(x=>x.type!=='window'||x.id!==id||x.sport!==sport);
   return
  }
  const slot=id+'/'+sport+'/'+arrival;
  const old=state.samples[slot],previous=state.items.find(x=>x.slot===slot);
  const valid=isFresh(d?.time,.5)&&num(wave)&&num(wind);
  if(!valid){
   if(previous?.type==='window')state.items=state.items.filter(x=>x!==previous);
   return
  }
  const at=time(d.time);
  if(old&&old.at>at)return;
  const sample={id,sport,arrival,at,status,wave,wind,slot};
  state.samples[slot]=sample;
  const worse=old&&(wave-old.wave>=.5||wind-old.wind>=3||old.status==='compare'&&status!=='compare'||old.status==='wait'&&status==='stop');
  const type=worse&&flags.includes('change')?'change':status==='compare'&&!restricted&&!unmatched&&flags.includes('window')?'window':null;
  if(previous?.type==='change'&&!worse&&old?.status===status&&old.wave===wave&&old.wind===wind)return;
  state.items=state.items.filter(x=>x!==previous);
  if(type&&fresh(sample,now))state.items.push({...sample,type,seen:previous?.type===type&&previous.seen})
 }
 function ingest(rows,st){
  const state=current();
  for(const row of rows){
   if(!st.screenOnly){
    latest.delete(row.a.id);latest.set(row.a.id,{row,sport:st.sport});
    if(latest.size>12)latest.delete(latest.keys().next().value)
   }
   if(!state.spots[row.a.id])continue;
   const restricted=collect(state,row.a,row.cache);
   if(!st.screenOnly)forecast(state,row,st.sport,restricted)
  }
  if(Object.keys(state.spots).length)persist(state)
 }
 function entries(state){
  if(!state.items.length)return `<div class="kwEmpty">${bi('暂无近期提醒。无提醒不代表适合下水。','No recent alerts. Always verify conditions before entering.')}</div>`;
  const unread=state.items.filter(x=>!x.seen).length;
  return `<div class="kwRow"><b>${bi('消息','Inbox')} · ${unread} ${bi('未读','unread')}</b>${unread?`<button type="button" id="kwRead">${bi('全部已读','Mark all read')}</button>`:''}</div>`+state.items.map(x=>{
   let info,action;
   if(x.arrival){
    info=bi(...rankSports[x.sport])+' · '+shoreDate(x.arrival)+' · '+bi('浪高 ','Waves ')+pVal(x.wave,'wave')+' · '+bi('风速 ','Wind ')+pVal(x.wind,'wind');
    action=`<button type="button" data-kw-rank="${esc(x.slot)}">${bi('重新比较','Recheck picks')} ↗</button>`
   }else if(x.type==='water'){
    info=x.q?'OC · '+coastLens.waterText(x.q):bi('公园关闭','Park closed');
    action=x.q?link('https://ocbeachinfo.com/',bi('核对范围','Check area')):`<button type="button" data-atlas="${esc(x.id)}">${bi('查看地点','Site details')}</button>`
   }else{
    info=(x.type==='vis'?pVal(x.visibility,'wave')+' · ':'')+(x.guest?bi('游客 · 未核实','Guest · Unverified'):bi('社区 · 未核实','Community · Unverified'));
    action=`<button type="button" data-kw-reports="${esc(x.id)}">${bi('查看实报','Read reports')} ↗</button>`
   }
   return `<article class="${x.seen?'':'kwNew'}"><strong>${esc(port(x.id)?.name)} · ${bi(...topics[x.type])}</strong><div>${esc(info)}</div><div class="kwRow"><small>${x.arrival?bi('预报获取 ','Forecast fetched '):x.type==='water'?bi('公告查询 ','Notice checked '):bi('观察 ','Observed ')}${shoreDate(x.at)}</small>${action}</div></article>`
  }).join('')
 }
 function settings(id){
  const s=current(),flags=s.spots[id],all=ids();
  const choices=[...new Set([id,...all,...ports.map(p=>p.id)])];
  return `<div class="kwRow"><select id="kwSite" aria-label="${bi('关注地点','Watch site')}">${choices.map(i=>`<option value="${esc(i)}">${all.includes(i)?'★ ':''}${esc(port(i).name)}</option>`).join('')}</select>
  <button type="button" id="kwFollow" aria-pressed="${!!flags}">${flags?bi('取消订阅','Unfollow'):bi('+ 订阅','+ Follow')}</button></div>
  ${flags?`<div class="kwTypes">${Object.entries(topics).map(([k,t])=>`<button type="button" data-kw-type="${k}" aria-pressed="${flags.includes(k)}">${bi(...t)}</button>`).join('')}</div>`:''}
  <small>${bi('本机订阅','On this device')} · ${all.length} / 12</small>`
 }
 async function refresh(){
  const request=++refreshId,feedback=$('#kwFeedback'),active=ids();
  if(!active.length)return;
  feedback.textContent=bi('查询公告与实报…','Checking notices and reports…');
  const {spots}=current();
  const [outlook,...reports]=await Promise.all([rankRead('api/outlook'),...active.map(id=>spots[id].some(t=>t==='vis'||t==='fish')?rankRead('api/reports?spot='+encodeURIComponent(id)):false)]);
  if(!feedback.isConnected||request!==refreshId)return;
  const state=current();
  active.forEach((id,i)=>collect(state,port(id),{...outlook,posts:reports[i]?.posts}));
  persist(state);
  feedback.textContent=(!outlook||reports.some(r=>r==null))?bi('部分来源暂不可用','Some sources unavailable'):''
 }
 function open(a=site){
  const id=port(a?.id)?.id||site.id;
  show(bi('我的订阅','My alerts'),`<div class="kw" translate="no">
   <div id="kwPrefs">${settings(id)}</div><small id="kwFeedback" role="status"></small>
   <p>${bi('仅站内提醒。打开时查公告和近 24 小时实报。查看周末雷达或推荐时，对比同活动、同一到达时刻的海况。候选仍需现场核实。','In-app only. Opening checks notices and the last 24h of reports. Radar and picks compare matching activities and arrival times. Verify every window locally.')}</p>
   <div class="kwInbox">${entries(current())}</div></div>`);
  refresh()
 }
 document.addEventListener('change',e=>{
  if(e.target.id==='kwSite')$('#kwPrefs').innerHTML=settings(e.target.value)
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.kwOpen!=null)return open(port(d.kwOpen));
  if(!b.closest('.kw'))return;
  const state=current(),id=$('#kwSite').value,flags=state.spots[id];
  if(d.kwReports){rtopic='';rperiod='7';visitReports(d.kwReports);return}
  if(d.kwRank){
   const x=state.items.find(v=>v.slot===d.kwRank);
   if(x)kdWeekend.openRank(port(x.id),{sport:x.sport,when:localDay(x.arrival),at:ptHour(x.arrival)})
   return
  }
  if(b.id==='kwRead'){state.items.forEach(x=>x.seen=true);persist(state);return}
  if(b.id==='kwFollow'){
   if(flags){
    delete state.spots[id];
    for(const [key,s] of Object.entries(state.samples))if(s.id===id)delete state.samples[key]
   }else{
    if(ids().length>=12){$('#kwFeedback').textContent=bi('请先取消一个订阅。','Unfollow a spot first.');return}
    state.spots[id]=Object.keys(topics)
   }
  }else if(d.kwType&&flags){
   const t=d.kwType;
   state.spots[id]=flags.includes(t)?flags.filter(k=>k!==t):flags.concat(t)
  }else return;
  persist(state);
  $('#kwFeedback').textContent='';
  $('#kwPrefs').innerHTML=settings(id);
  if(JSON.stringify(read().spots[id])!==JSON.stringify(state.spots[id])){$('#kwFeedback').textContent=bi('本机无法保存设置。','Device storage unavailable.');return}
  if(state.spots[id]){
   const sample=latest.get(id);
   if(b.id==='kwFollow'&&sample&&isFresh(sample.row.d?.time,.25))ingest([sample.row],{sport:sample.sport});
   refresh()
  }
 });
 return {button,open,ids,ingest}
})();
