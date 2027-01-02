'use strict';
const kdNav=(()=>{
 const coves=['shaws','divers','crescent','woods','salt','crystal'];
 const groups=[
  ['home','surf','live'],['map','species','fish','calendar','learn','gear'],
  ['plan','rank','compare','field','gas','boat','buddy','rescue'],['community'],['me','journal','locker','about']
 ];
 const active=()=>groups.findIndex(g=>g.includes(page));
 const item=(k,i,t,current)=>`<a href="#${k}"${current?' class="active" aria-current="page"':''}>${icon(i,19)}${t}</a>`;
 function main(){
  const phone=[['home','waves',bi('今日','Today')],['map','compass',bi('探索','Explore')],['plan','route',bi('计划','Plan')],['community','messages-square',bi('社区','Community')],['me','circle-user-round',bi('我的','Me')]];
  const mobile=phone.map(([k,i,t],idx)=>item(k,i,t,idx===active())).join('');
  const desktop=Object.entries(routes).map(([key,[name,i]])=>{
   if(key==='journal')return item('me','circle-user-round',bi('我的','Me'),['me','journal','locker'].includes(page));
   return item(key==='fish'?'species':key,i,name,page===key||key==='fish'&&['learn','species','calendar'].includes(page))
  }).join('');
  return `<div class="n19wide">${desktop}</div><div class="n19mobile" translate="no">${mobile}</div>`
 }
 function sub(){
  const strips=[
   [['home','waves',bi('洋流','Currents')],['surf','waves-ladder',bi('冲浪','Surf')],['live','video',bi('直播','Live')],['rescue','life-buoy',bi('紧急','SOS')]],
   [['map','map-pin',bi('潜点库','Spots')],['species','fish',bi('图鉴','Guide')],['calendar','calendar-days',bi('生物日历','Sea life')],['gear','store',bi('潜店','Shops')]],
   [['me','circle-user-round',bi('我的','Me')],['journal','notebook-pen',bi('日志','Logbook')],['locker','watch',bi('装备库','Locker')],['about','info',bi('关于','About')]]
  ];
  const slot=active()===0?0:['map','gear'].includes(page)?1:active()===4?2:-1;
  if(slot<0)return '';
  return `<div translate="no" class="n19sub n19s${slot}"><div class="wrap">${strips[slot].map(([k,i,t])=>item(k,i,t,page===k)).join('')}</div></div>`
 }
 function spot(a){
  const p=GUIDE_PHOTOS.find(x=>x.aerial&&x.license==='Public domain'&&x.entryIds?.includes(a.id));
  const star=favorites.includes(a.id);
  return `<article class="n19spot">
   <button class="n19place" data-atlas="${esc(a.id)}">
   ${p?`<img alt="${esc(p.title)}" src="${esc(p.file)}" loading="lazy">`:icon('map-pin',25)}
   <span><strong>${esc(a.name)}</strong><small>${esc(gPlace(a))}</small></span></button>
   <button class="n19fav" data-fav="${esc(a.id)}" aria-pressed="${star}" aria-label="${bi(star?'取消收藏':'收藏',star?'Unsave':'Save')} ${esc(a.name)}">${icon('heart')}</button>
   <div class="n19actions">
    ${getLive(a.id)?`<button data-site="${a.id}">${bi('洋流海况','Currents')}</button>`:''}
    <button data-atlas="${a.id}">${bi('地点详情','Details')}</button>
    ${coves.includes(a.id)?`<a href="#calendar/${a.id}">${bi('生物日历','Sea life')}</a>`:''}
   </div></article>`
 }
 function tile(k,i,label,sub,warn=false){
  return `<a class="n19tile" href="#${k}">${icon(i,22)}<span><b>${label}</b><small class="${warn?'n19due':''}">${sub}</small></span>${icon('chevron-right',16)}</a>`
 }
 function me(){
  const gear=kdLocker.summary(),count=jlBook.count();
  const saved=favorites.map(atlasItem).filter(Boolean);
  const collection=saved.length?saved:coves.map(atlasItem);
  const due=gear.due?bi(gear.due+' 件到期',gear.due+' due now'):gear.soon?bi(gear.soon+' 件将在 30 天内到期',gear.soon+' due within 30 days'):bi(gear.total+' 件装备',gear.total+' items');
  return `<div class="wrap inside n19" translate="no">
   <div class="n19head"><h1>${bi('我的海岸','My coast')}</h1>${kdWatch.button(site)}</div>
   ${kdOutdoor.html()}
   ${window.kdTheme22?.html()||''}
   ${window.kdMobile21?.html()||''}
   <div class="n19tiles">
    ${tile('journal','notebook-pen',bi('潜水日志','Dive log'),bi('本机记录 '+count+' 潜',count+' dives on this device'))}
    ${tile('locker','watch',bi('装备库','Gear locker'),due,gear.due||gear.soon)}
    ${tile('buddy','users-round',bi('潜伴同行','Buddy trips'),bi('创建与管理','Create & manage'))}
    ${tile('rescue','life-buoy',bi('紧急信息','Emergency'),bi('定位与求助','Location & contacts'))}
   </div>
   <section class="n19prefs">${coastLens.profile()}<button class="place" data-go="rank">${bi('按偏好找点','Find a spot')}${icon('chevron-right',15)}</button></section>
   <div class="n19head"><h2>${saved.length?bi('收藏的潜点','Saved spots')+' · '+saved.length:bi('橙县精选','Orange County picks')}</h2><a class="n20compare" href="#compare">${icon('layers-2',16)}${bi('潜点对比','Compare spots')}</a><a href="#map">${bi('全部地点','All spots')}${icon('chevron-right',15)}</a></div>
   ${saved.length?'':`<p>${bi('点击爱心，把常去的潜点放在这里。','Tap a heart to save your favorite spots here.')}</p>`}
   <div class="n19spots">${collection.map(spot).join('')}</div>
   <p class="n19credit">${bi('入口航拍','Access aerials')} · USGS / USDA · ${link('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer','NAIP')} · Public domain · WebP</p>
   </div>`
 }
 function mount(){
  if(page==='me'){kdOutdoor.mount();window.kdTheme22?.mount();window.kdMobile21?.mount()}
  if(page==='compare')kdCompare.mount();
  if(page==='calendar')kdCalendar.mount();
  if(page==='locker')kdLocker.mount();
  if(page==='plan'){
   const {due,soon}=kdLocker.summary();
   $('.f18bar').insertAdjacentHTML('beforeend',`<button data-go="locker">${icon('watch')}${bi('装备库','Gear locker')}${due||soon?`<span class="n19dot">${due+soon}</span>`:''}</button>`)
  }
 }
 return {main,sub,me,mount,coves}
})();
