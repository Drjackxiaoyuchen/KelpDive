'use strict';
const kdField=(()=>{
 const labels=()=>({
  field:[bi('离线行程','Offline pack'),'file-down'],buddy:[bi('潜伴同行','Buddy trip'),'users-round'],
  boat:[bi('船潜计划','Boat trips'),'ship'],rescue:[bi('紧急信息','Emergency'),'life-buoy']
 });
 const links=keys=>keys.map(k=>`<button data-go="${k}">${icon(labels()[k][1])}${labels()[k][0]}</button>`).join('');
 const nav=()=>`<div class="f18bar noPrint" translate="no">${links(Object.keys(labels()))}<button data-jl="import">${icon('watch')}${bi('电脑表导入','Import dives')}</button></div>`;
 const more=()=>links(['rescue','field']);
 const now=t=>localDay(t)+' · '+ptHour(t)+' PT';
 const activity=()=>trip.purpose==='渔猎'?'渔猎':trip.type;
 const title=x=>KD_EN?({'水肺':'Scuba','自由潜':'Freediving','钩线':'Angling','渔猎':'Hunting',CCR:'CCR'}[x]||x):x;
 const tel=(n,label)=>`<a href="tel:${n.replace(/[^0-9+]/g,'')}">${label} <strong>${n}</strong></a>`;
 const picked=a=>GUIDE_PORTS[a.id]||gAccess(a);
 const air=a=>GUIDE_PHOTOS.find(p=>p.aerial&&p.entryIds?.includes(a.id)&&p.license==='Public domain');
 const landmark=a=>kdArrival.access(a.id)?.finish||picked(a).address||bi('入口尚未核实','Access unverified');
 const dan='https://dan.org/alert-diver/article/dan-emergency-hotline/';
 function emergency(a){
  const local=kdArrival.access(a.id)?.laguna?['949-497-0310','Laguna Beach · '+bi('海滩救生部门','Marine Safety'),'https://www.lagunabeachcity.net/government/departments/marine-safety/marine-safety-staff-directory']:
  a.id==='crystal'?['949-494-3539','Crystal Cove State Park','https://www.parks.ca.gov/?page_id=644']:
  a.id==='salt'?['949-923-2280','Salt Creek · OC Parks','https://www.ocparks.com/beaches/salt-creek-beach']:null;
  return `<section class="f18box"><h2>${bi('美国紧急求助','US emergency')}</h2><div class="f18calls">${tel('911',bi('先呼叫当地急救','Local EMS first'))}${tel('+1 919 684 9111',bi('再联系 DAN 潜水急救','Then call DAN'))}</div>
   <p>${bi('向调度员说明实际位置、发生了什么及涉及人数。通知救生员或船长，按现场应急计划行动。','Give dispatch your actual location, what happened and how many people need help. Alert lifeguards or the captain and follow the emergency plan.')}</p>
   <p><b>${esc(a.name)} · ${bi('计划地标','Planned landmark')}</b><br>${esc(landmark(a))}</p>
   <p class="f18warn">${bi('这不是当前位置。救援车入口未经确认，听从调度员指引。','This is a planning reference. Confirm actual position and emergency vehicle access with dispatch.')}</p>
   ${local?`<p>${bi('非紧急咨询','Non-emergency')} · ${tel(local[0],local[1])}</p>`:''}<small>${link(dan,'DAN')} ${local?link(local[2],bi('当地机构','Local agency')):''}</small></section>`
 }
 function access(a){
  const g=picked(a),r=kdArrival.access(a.id),c=KD_COVES[a.id],pic=air(a);
  const texts=[g.address,gText(c?.entry),gText(g.parking),gParkingLine(a),gText(g.hours),gText(r?.backup),gText(r?.amenities)];
  return `<section class="f18box"><h2>${bi('到达与停车','Access & parking')}</h2>
   ${pic?`<img class="f18air" src="${esc(pic.file)}" alt="${esc(pic.title)}"><small>${link(pic.url,esc(pic.title))} · ${esc(pic.credit)} · Public domain · WebP</small>`:''}
   <p>${bi('地标示意，不可用于导航。以现场标牌和封闭通告为准。','Orientation only. Check signs and closures on site.')}</p>
   ${texts.filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('')}
   <small>${g.checked||''} ${g.url?link(g.url,bi('地点资料','Access source')):''} ${r?link(r.source,bi('到达资料','Local reference')):''}</small></section>`
 }
 let snapshot=null,poll;
 function capture(){
  snapshot=briefCopy&&briefKey===briefInputs()&&isFresh(activePack?.d?.time,.5)?
   {id:tripSite().id,key:briefKey,stamp:activePack.d.time,copy:briefCopy,en:KD_EN,metric}:null
 }
 function leave(){
  clearInterval(poll);
  if(page==='plan')capture()
 }
 function ready(){
  const out=$('#f18pack .f18copy');if(!out)return;
  capture();
  out.textContent=snapshot?.copy||bi('最新海况不可用。','Current conditions unavailable.');
  $('#f18status').textContent=snapshot?bi('已附简报，断网后可打开下载的文件。','Brief attached. Open your downloaded file offline.'):bi('仅有地点资料，未附海况。','Access notes only. No conditions included.')
 }
 function pack(a){
  const s=snapshot,ok=s&&s.id===a.id&&s.key===briefInputs()&&s.en===KD_EN&&s.metric===metric&&isFresh(s.stamp,.5);
  if(!ok)snapshot=null;
  return `<div id="f18pack"><section class="f18box"><small>KelpDive · ${bi('离线副本','Offline copy')} · <span data-saved>${now(Date.now())}</span></small>
    <h2>${esc(a.name)}</h2><b>${esc(trip.date)} · ${esc(trip.at)} PT · ${esc(title(activity()))}</b>
    <p class="f18warn">${bi('不会更新。出发前重新检查海况、水质和封闭通告。','Static copy. Recheck sea conditions, water quality and closures before you leave.')}</p>
    <p>${bi('随身装备','Equipment')} · ${listParts().flatMap(x=>x[1]).map(x=>esc(x.split(' · ')[KD_EN?1:0]||x)).join(' / ')}</p></section>
   ${emergency(a)}${access(a)}<section class="f18box"><h2>${bi('行前简报快照','Briefing snapshot')}</h2><div class="f18copy" ${ok?'':'id="briefOut"'}>${ok?esc(s.copy):bi('未附海况。回到行程规划，等待简报加载后再打开此页。','Conditions not included. Open the planner and let the briefing load before returning here.')}</div></section></div>`
 }
 function saveFile(name,body,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 async function download(btn){
  const siteId=tripSite().id, planDate=trip.date, siteName=tripSite().name;
  const dest=$('#f18status'),doc=$('#f18pack').cloneNode(true),pic=doc.querySelector('img');
  btn.disabled=true;
  try{
   if(doc.querySelector('#briefOut')&&!snapshot){
    doc.querySelector('#briefOut').textContent=bi('未附海况，出发前请联网核对。','Conditions unavailable. Check online before leaving.')
   }
   if(pic){
    const r=await fetch(pic.src,{cache:'force-cache'});
    if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error();
    const blob=await r.blob();
    pic.src=await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(blob)})
   }
   doc.querySelector('[data-saved]').textContent=now(Date.now());
   saveFile('KelpDive-'+siteId+'-'+planDate+'.html',`<!doctype html><html lang="${KD_EN?'en':'zh-CN'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>KelpDive · ${esc(siteName)}</title>
    <style>body{max-width:680px;margin:auto;padding:20px;font:16px/1.55 system-ui;color:#112d40;overflow-wrap:anywhere}section{border-bottom:1px solid #abc;padding:14px 0}img{width:100%}a{color:#007579}svg{display:none}.f18warn{color:#963920}.f18calls a{display:block;font-size:20px}.f18copy{white-space:pre-line}</style><body>${doc.outerHTML}</body></html>`,'text/html;charset=utf-8');
   dest.textContent=bi('请在「下载」中打开并确认文件可用。','Check that the file opens from Downloads.')
  }catch{dest.textContent=bi('航拍图未能保存，请联网重试或打印。','Could not save the aerial map. Reconnect and retry, or print.')}
  finally{btn.disabled=false}
 }
 function contact(){
  const c=get('emergency18',null);
  return `<section class="f18box"><h2>${bi('紧急联系人','Emergency contact')}</h2><p>${bi('仅保存在本机浏览器。共用设备请勿填写。不会加入下载或共享链接。','Stored only in this browser. Avoid shared devices. Excluded from exports and shared links.')}</p>
   ${c?`<p>${tel(esc(c.phone),esc(c.name))}</p><button class="place" data-f18="remove">${bi('删除联系人','Remove contact')}</button>`:`<form id="f18contact"><label>${bi('姓名','Name')}<input required name="person" maxlength="40"></label><label>${bi('电话','Phone')}<input required name="phone" type="tel" maxlength="25"></label><button class="primary">${bi('保存到本机','Save on device')}</button></form>`}</section>`
 }
 function fieldPage(){
  const a=tripSite();
  const head=`<div class="f18head"><button class="place" data-go="plan">${icon('chevron-left',15)}${bi('行程规划','Planner')}</button><h1>${labels()[page][0]}</h1></div>`;
  const pageBody=page==='boat'?kdBoat.html()+`<button class="place" data-f18="boat">${icon('download')}${bi('保存船潜计划','Save boat itinerary')}</button>`:
   page==='rescue'?`<div class="f18grid">${emergency(a)}<div><section class="f18box"><h2>${bi('我在哪里','My location')}</h2><p id="f18gps" role="status">${bi('仅当次显示，不保存或发送定位。','Shown once. Your position is never saved or shared by this tool.')}</p><button class="primary" data-f18="gps">${icon('locate')}${bi('获取手机坐标','Get coordinates')}</button></section><div id="f18local">${contact()}</div></div></div>`:
   page==='buddy'?'<div id="f18buddy" aria-live="polite"></div>':
   !trip.date||!trip.at||!candidates().includes(a)?`<p>${bi('请先在行程规划选择匹配的潜点与时间。','Choose a matching site and time in Planner first.')}</p>`:
   `<div class="f18actions noPrint"><button class="primary" data-f18="save">${icon('download')}${bi('下载离线网页','Download offline HTML')}</button><button class="place" data-f18="print">${icon('printer')}${bi('打印 / PDF','Print / PDF')}</button><span role="status" id="f18status">${bi('导出下方资料，断网后直接打开文件。','Save the notes below and open the file offline.')}</span></div>${pack(a)}`;
  return `<div class="wrap inside f18" translate="no">${head}${pageBody}</div>`
 }
 function gps(btn){
  const out=$('#f18gps');btn.disabled=true;out.textContent=bi('定位中…','Locating…');
  const fail=()=>{btn.disabled=false;out.textContent=bi('未能定位，请直接描述地标。','Location unavailable. Describe landmarks directly.')};
  if(!navigator.geolocation)return fail();
  navigator.geolocation.getCurrentPosition(({coords:c,timestamp:t})=>{
   out.textContent=`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)} · ±${Math.ceil(c.accuracy)} m · ${now(t)}`;btn.disabled=false
  },fail,{maximumAge:0,enableHighAccuracy:true,timeout:10000})
 }

 async function request(b){
  const res=await fetch('/api/buddy',{method:'POST',headers:{'Content-Type':'application/json','X-Kelp-Buddy':'1'},body:JSON.stringify(b),cache:'no-store'});
  if(!res.ok)throw res.status;
  return res.json()
 }
 function form(r){
  const a=tripSite(),days=pDays(),x=r||{spot:a.id,date:trip.date||days[0],at:trip.at,back:'',meet:'',activity:activity()};
  const reset=!r&&(!days.includes(x.date)||x.date===days[0]&&x.at&&x.at<ptHour(Date.now()));
  if(reset)x.date=days[1];
  const spots=r?ATLAS.filter(y=>y.id===r.spot):[a];
  if(!r&&!candidates().includes(a))return `<p>${bi('请回规划页选择匹配的潜点。','Pick a compatible site in Planner first.')}</p>`;
  return `<form id="f18form"><h2>${bi('集合计划','Meetup')} · ${esc(spots[0]?.name||x.spot)}</h2>
  <input type="hidden" name="spot" value="${esc(x.spot)}"><input type="hidden" name="activity" value="${esc(x.activity)}">
  ${reset?`<p class="f18warn">${bi('原计划已过或超出七天范围，暂选明天。创建前请确认集合日期和时间。','The original plan is past or outside the seven-day window. Tomorrow is preselected. Confirm the date and time before creating a link.')}</p>`:''}
  <label>${bi('加州日期','Date · PT')} · ${esc(title(x.activity))}<input required name="date" type="date" min="${days[0]}" max="${days[6]}" value="${esc(x.date)}"></label>
  <div class="f18times">${[['at',bi('集合','Meet')],['back',bi('当日预计返回','Return same day')]].map(([k,l])=>`<label>${l} · PT<input required type="time" name="${k}" value="${esc(x[k])}"></label>`).join('')}</div>
  <label>${bi('公共集合地点','Public meeting point')}<input name="meet" required maxlength="100" placeholder="${bi('例如，海滩楼梯上方','e.g. Top of the beach stairs')}" value="${esc(x.meet)}"></label>
  <p>${bi('持链接者可查看以上内容。请勿填住址、电话或个人资料。链接创建 7 天后失效。','Anyone with the link can read these fields. Omit home addresses, phone numbers and private details. Links expire seven days after creation.')}</p>
  <button class="primary">${r?bi('发布变更','Publish changes'):bi('创建共享行程','Create trip link')}</button>
  ${r?`<button type="button" class="place" id="f18discard">${bi('放弃修改','Discard changes')}</button>`:''}</form>`
 }
 function message(e){
  return ({400:bi('请核对日期、集合地点和当日返回时间。','Check the date, meeting point and same-day return time.'),401:bi('请重新登录。','Sign in again.'),404:bi('链接无效或已到期。','Link invalid or expired.'),409:bi('行程已变更或无权编辑，请刷新。','Plan changed or access denied. Refresh first.'),429:bi('24 小时内最多创建 10 份行程。','Limit of 10 new trips in 24 hours.')})[e]||bi('无法同步，请先联系潜伴确认。','Unable to sync. Confirm with your buddy.')
 }
 function meetForecast(x,a,{d,sample}={}){
  const day=localDay(Date.now()),hour=x.at.slice(0,2)+':00';
  if(x.date<day||x.date===day&&x.at<ptHour(Date.now()))return ['past',bi('集合时间已过，不显示当前预报。','Meeting time has passed. Forecast hidden.')];
  const missing=['missing',bi('暂无该潜点、该时段的有效网格预报。','No fresh grid forecast for this site and hour.')];
  if(!a||a.id!==x.spot||sample?.kind!=='site'||sample.id!==a.id||!isFresh(d?.time,.5)||!pDays().includes(x.date))return missing;
  const r=briefDateRows(d,a,x.date,x.at)?.r;
  if(!r)return missing;
  const w=isFresh(d.fetched?.weather,.5)&&r.weather,m=isFresh(d.fetched?.marine,.5)&&r.marine;
  const items=[[bi('风速','Wind'),w?.wind,'wind'],[bi('阵风','Gust'),w?.gust,'wind'],[bi('有效浪高','Wave height'),m?.wave,'wave']];
  const valid=v=>Number.isFinite(v)&&v>=0;
  if(!items.some(([,v])=>valid(v)))return missing;
  const stamps=[[w,'weather',bi('风','Wind')],[m,'marine',bi('浪','Waves')]].filter(([row])=>row).map(([,k,label])=>
   label+' '+now(Date.parse(d.fetched[k]))+(Number.isFinite(d[k].km)?' · '+dist(d[k].km,1):''));
  return ['ready',`<b>${bi('集合时段预报','Meetup forecast')} · ${hour} PT</b>
   <dl>${items.map(([label,v,k])=>`<div><dt>${label}</dt><dd>${valid(v)?pVal(v,k):'—'}</dd></div>`).join('')}</dl>
   <small>Open-Meteo · ${bi('获取时间与网格偏移','Retrieved and grid offset')}<br>${stamps.map(esc).join('<br>')}</small>
   <small>${bi('整点模型，— 表示缺测或过期。请另查预警和现场状况。','Hourly model. Dashes mean missing or stale data. Check alerts and local conditions separately.')}</small>`]
 }
 async function buddy(root){
  const key=location.hash.slice(7),single=location.hash.startsWith('#buddy/');
  let record,editing=false,writing=false,readSeq=0,weatherSeq=0;
  function clear(){
   main.innerHTML='';record=null;editing=false;++weatherSeq;
   const mine=root.querySelector('#f18mine');if(mine)mine.innerHTML=''
  }
  async function conditions(x){
   const node=main.querySelector('#f19conditions'),a=atlasItem(x.spot),seq=++weatherSeq;
   if(!node||!a)return;
   const apply=result=>{
    if(seq!==weatherSeq||!node.isConnected||record!==x)return;
    node.dataset.state=result[0];node.innerHTML=result[1]
   };
   const fallback=meetForecast(x,a);
   if(fallback[0]==='past')return apply(fallback);
   try{apply(meetForecast(x,a,await planData(a)))}catch{apply(fallback)}
  }
  const name=x=>esc(atlasItem(x.spot)?.name||x.spot);
  const status=t=>{root.querySelector('[role=status]').textContent=t};
  root.innerHTML=`<div class="f18grid"><section id="f18main" class="f18box"></section><section class="f18box"><h2>${bi('行程同步','Trip updates')}</h2>
  <p>${bi('同一链接显示最新版本，停留在共享页时每分钟检查一次。变更请主动通知潜伴，网页不会报警或自动发消息。','The link checks for updates every minute while open. Contact your buddy about changes. No push notifications or emergency monitoring.')}</p>
  <p role="status">${bi('正在同步…','Syncing…')}</p><button class="place" id="f18refresh">${icon('refresh-cw',15)}${bi('刷新','Refresh')}</button>
  ${single?`<button class="place" data-go="buddy">${bi('我的行程','My trips')}</button>`:'<div id="f18mine"></div>'}</section></div>`;
  const main=root.querySelector('#f18main');
  function showRecord(x){
   record=x;editing=false;
   const a=!x.cancelled&&atlasItem(x.spot);
   main.innerHTML=`<small>${bi('版本','Revision')} ${x.revision} · ${now(x.updated)}</small>
   ${x.cancelled?`<h2 class="f18warn">${bi('行程已取消','Trip cancelled')}</h2>`:
    `<h2>${name(x)}</h2><p>${esc(title(x.activity))} · ${x.date} PT</p><div class="f18meet">${x.at} – ${x.back}</div><p>${bi('集合至预计返回','Meet to planned return')}</p>
     <h3>${bi('集合地点','Meet at')}</h3><p>${esc(x.meet)}</p><small>${bi('链接到期','Expires')} · ${now(x.expires)}</small>
     <input aria-label="${bi('共享链接','Trip link')}" readonly value="${esc(location.origin+'/#buddy/'+x.id)}">
     <button class="primary" id="f18copy">${icon('copy',16)}${bi('复制链接','Copy link')}</button>
     ${x.mine?`<button class="place" id="f18edit">${bi('更改计划','Edit')}</button><button class="place" id="f18cancel">${bi('取消行程','Cancel trip')}</button>`:''}`}`;
   if(x.cancelled)return;
   if(a){
    main.insertAdjacentHTML('beforeend',`<div id="f19conditions" data-state="loading">${bi('正在核对集合时段预报…','Checking meetup forecast…')}</div>
     <details id="f19parking"><summary>${bi('入口与停车','Access & parking')} · ${esc(gParkingLine(a))}</summary>${access(a)}</details>`);
    conditions(x)
   }
   main.querySelector('#f18copy').onclick=async()=>{
    const input=main.querySelector('input');input.select();
    try{await navigator.clipboard.writeText(input.value);status(bi('已复制','Copied'))}catch{status(bi('请手动复制选中的链接。','Copy the selected link manually.'))}
   };
   if(!x.mine)return;
   main.querySelector('#f18edit').onclick=()=>{if(writing)return;++readSeq;editing=true;main.innerHTML=form(x);main.querySelector('#f18discard').onclick=()=>{if(!writing)showRecord(x)}};
   main.querySelector('#f18cancel').onclick=()=>{if(confirm(bi('取消后无法恢复，链接将显示取消状态。','Cancel permanently? The link will show a cancellation.')))write({op:'cancel'})}
  }
  async function write(data){
   if(writing)return;writing=true;++readSeq;
   try{
    const x=await request({...data,id:record?.id,revision:record?.revision});
    if(!root.isConnected)return;
    if(!single)location.hash='buddy/'+x.id;
    else{showRecord(x);status(bi('行程已更新','Trip updated'))}
   }catch(e){
    if([401,404,409].includes(e))clear();
    status(message(e));root.querySelector('[role=status]').scrollIntoView({block:'center'})
   }finally{writing=false}
  }
  main.onsubmit=e=>{
   e.preventDefault();const data=Object.fromEntries(new FormData(e.target));
   if(!data.meet.trim()||data.back<=data.at){status(message(400));root.querySelector('[role=status]').scrollIntoView({block:'center'});return}
   write({...data,op:single?'update':'create'})
  };
  async function read(){
   if(writing||editing||!root.isConnected)return;
   const seq=++readSeq;
   try{
    const x=await request(single?{op:'read',id:key}:{op:'mine'});
    if(seq!==readSeq||!root.isConnected||editing)return;
    if(single){if(x.revision!==record?.revision||x.mine!==record?.mine||x.cancelled!==record?.cancelled)showRecord(x);else if(!x.cancelled)conditions(record)}
    else if(x.login){clear();main.innerHTML=`<p>${bi('登录后可创建和管理行程。查看链接无需账号。','Sign in to create and manage plans. Guests can read shared links.')}</p><a target="_top" class="primary" href="${esc(x.login)}">${bi('使用 ChatGPT 登录','Sign in with ChatGPT')}</a>`}
    else{
     if(!main.querySelector('form'))main.innerHTML=form();
     root.querySelector('#f18mine').innerHTML=`<h3>${bi('我的行程','My trips')}</h3>`+x.trips.map(y=>`<p><a href="#buddy/${y.id}">${y.cancelled?bi('已取消','Cancelled')+' · '+now(y.updated):name(y)+' · '+y.date+' '+y.at}</a></p>`).join('')
    }
    status(x.login?bi('登录后可查看自己的行程。','Sign in to see your trips.'):bi('已同步','Synced')+' · '+now(Date.now()))
   }catch(e){if(seq===readSeq&&root.isConnected){if(single||[401,404].includes(e))clear();status(message(e))}}
  }
  root.querySelector('#f18refresh').onclick=()=>{if(writing)return;if(!editing||confirm(bi('刷新会放弃修改，继续吗？','Discard edits and refresh?'))){if(editing)clear();read()}};
  if(single)poll=setInterval(()=>{if(!document.hidden)read()},60000);
  read()
 }
 function mount(){
  if(page==='field'&&$('#briefOut')){
   $('#f18status').textContent=bi('正在补充简报，立即下载仅含静态资料。','Loading brief. Download now for access notes only.');
   makeBrief().then(()=>{
    if(page==='field'&&!activePack&&$('#f18status'))$('#f18status').textContent=bi('简报加载失败，仅有静态资料。','Brief unavailable. Access notes only.')
   })
  }
  if(page==='boat')kdBoat.mount();
  if(page==='buddy')buddy($('#f18buddy'))
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-f18]');if(!btn)return;
  switch(btn.dataset.f18){
   case 'save':download(btn);break;
   case 'boat':saveFile('KelpDive-boat.txt',kdBoat.summary(),'text/plain;charset=utf-8');break;
   case 'print':window.print();break;
   case 'gps':gps(btn);break;
   case 'remove':save('emergency18',null);$('#f18local').innerHTML=contact();break
  }
 });
 document.addEventListener('submit',e=>{
  if(e.target.id!=='f18contact')return;e.preventDefault();
  const {person,phone}=Object.fromEntries(new FormData(e.target));
  if(!person.trim()||!/^[+\d ()-]+$/.test(phone)||phone.replace(/\D/g,'').length<7)return alert(bi('请检查姓名与号码。','Check the name and number.'));
  save('emergency18',{name:person.trim(),phone});$('#f18local').innerHTML=contact()
 });
 return {page:fieldPage,nav,more,mount,leave,ready}
})();
