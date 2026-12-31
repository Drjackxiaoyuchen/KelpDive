// KelpDive · public webcam directory. Only publisher players are framed.
// Positions refer to the observed stretch of coast, not a camera or put-in.
(() => {
const oz=id=>'https://relay.ozolio.com/pub.api?cmd=embed&oid='+id;
const blackies='https://blackiesbar.com/pages/surf-cams';
const ip=n=>'https://g1.ipcamlive.com/player/player.php?alias=blackiessurfcam'+n+'&skin=white';
const cams=[
 ['laguna','OC','Laguna Beach','Surf & Sand',33.5296,-117.7742,'Surf & Sand Resort','https://www.surfandsandresort.com/live-laguna-beach-cam',oz('EMB_WQYS000009DA'),'酒店沿岸视角，观察礁石附近的白浪和岸边浪组。Shaw’s Cove 在另一处海湾。'],
 ['newport','OC','Newport Beach','Blackie’s · 海滩',33.6092,-117.9305,'Blackie’s By The Sea',blackies,ip(1),'正对沙滩与外海。点画面中央播放后再核对左上角时间，封面可能较旧。'],
 ['newpier','OC','Newport Beach','Blackie’s · 码头',33.6089,-117.9306,'Blackie’s By The Sea',blackies,ip(2),'以 Newport Pier 为参照观察浪线。点画面中央播放，核对左上角时间。'],
 ['sanc','OC','San Clemente','市政沙滩镜头',33.4197,-117.6225,'City of San Clemente','https://www.sanclemente.gov/322/Beach-Camera-Live-Weather-Links','https://www.youtube.com/embed/2c7NV66YzKA?autoplay=1&mute=1&playsinline=1','市政府发布的海滩镜头，视角会转动。若视频结束，前往市政页面寻找新直播。'],
 ['monarch','OC','Dana Point','Monarch Bay',33.4828,-117.7321,'Monarch Bay Beach Club · HDOnTap','https://hdontap.com/stream/621213/monarch-bay-beach-club-live-webcam/','','海湾与沙滩全景，靠近 Salt Creek。来源页可能需要播放广告或手动启动。'],
 ['dana','OC','Dana Point','Dana Point Harbor',33.4625,-117.69,'Laguna Cliffs Resort · HDOnTap','https://hdontap.com/stream/994481/dana-point-harbor-laguna-cliffs-resort-live-webcam/','','可观察港湾、岸线和天空。港内水面有遮挡，不能据此推断外海状况。'],
 ['hbn','OC','Huntington Beach','码头北侧',33.6552,-118.003,'HBcams · Kite Connection','https://hbcams.com/webcams-huntington-beach-north-of-pier/','','在原站点播放键看码头以北的海面。留意画面内时间及镜头水雾。'],
 ['hbs','OC','Huntington Beach','码头南侧',33.6545,-118.0021,'HBcams','https://hbcams.com/webcams-huntington-beach-south-of-pier/','','在原站点播放键查看码头南侧，可与北侧视角对照。'],
 ['scripps','SD','La Jolla','Scripps Inn',32.843,-117.2809,'Scripps Inn','https://www.scrippsinn.com/live-webcam',oz('EMB_UFJR00000F0C'),'从旅馆看 La Jolla 岩岸。这是岸上全景，无法判断水下能见度。'],
 ['shores','SD','La Jolla','La Jolla Shores',32.8575,-117.2574,'HDOnTap','https://hdontap.com/stream/532541/la-jolla-shores-live-surf-cam/','','沙滩与近岸浪线。此处与 La Jolla Cove 的朝向和遮挡不同。'],
 ['smp','LA','Santa Monica','Pacific Park · 码头',34.0086,-118.4972,'Pacific Park','https://pacpark.com/santa-monica-pier-live-cams/pier/',oz('EMB_DDLQ00000228'),'码头和海岸全景，可核对沿岸天气。视角可能在游乐场与外海之间切换。']
].map(([id,county,city,title,lat,lon,source,url,player,note])=>({id,county,city,title,lat,lon,source,url,player,note}));
let active='',mode='all',sortBy='site',lastSite='',stars=[];
const regions={all:'全部',OC:'橙县',LA:'洛杉矶',SD:'圣迭戈',saved:'已收藏'};
const camDist=c=>sortBy==='site'?kmBetween(site,c):distance(c);
const sorted=()=>cams.filter(c=>mode==='saved'?stars.includes(c.id):mode==='all'||c.county===mode).sort((a,b)=>camDist(a)-camDist(b));
const getStar=c=>`<button type="button" class="kdc-star" data-kdc-star="${c.id}" title="收藏 ${esc(c.city+' '+c.title)}" aria-label="收藏 ${esc(c.city+' '+c.title)}" aria-pressed="${stars.includes(c.id)}">${icon('heart',18)}</button>`;
const nearSite=c=>dist(kmBetween(site,c),1);
const frame=c=>`<iframe allowfullscreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" title="${esc(c.city+' · '+c.title)}" src="${esc(c.player)}"></iframe>`;
function player(c){
 if(!c)return `<div class="kdc-empty">${icon('heart',32)}<h2>还没有收藏的镜头</h2><button data-kdc-group="all">去看所有海滩 ${icon('arrow-right',16)}</button></div>`;
 return `<div class="kdc-title"><div><small>${icon('map-pin',14)} ${county[c.county]} · ${c.title}</small><h2>${c.city}</h2></div>${getStar(c)}</div>
 <div class="kdc-frame">${c.player?frame(c):`<div class="kdc-external">${icon('camera',34)}<strong>${c.city} · ${c.title}</strong><span>此镜头由 ${c.source} 提供</span>${link(c.url,'前往原站播放')}</div>`}</div>
 <div class="kdc-support"><span>${icon(c.player?'radio':'square-arrow-out-up-right',16)} ${esc(c.source)}</span><div>${c.player?`<button type="button" data-kdc-reload>${icon('refresh-cw',14)}重载</button>`:''}${link(c.url,'打开原站')}</div></div>
 <div id="camWeather3" data-cam="${c.id}"></div><div class="kdc-context"><b>${icon('navigation',15)}距 ${esc(site.name)} 约 ${nearSite(c)}</b><p>${c.note}</p></div>`;
}
function list(items){
 return items.map(c=>`<div class="kdc-row ${c.id===active?'kdc-selected':''}"><button type="button" data-kdc-select="${c.id}" aria-pressed="${c.id===active}">
 <span class="kdc-type" title="${c.player?'站内播放':'原站播放'}">${icon(c.player?'play':'square-arrow-out-up-right',16)}</span>
 <span class="kdc-label"><b>${c.city}</b><small>${c.title} · ${c.player?'站内':'外链'}</small></span><span class="kdc-distance">${dist(camDist(c),1)}</span></button>${getStar(c)}</div>`).join('')||'<p>点镜头旁的爱心即可收藏。</p>';
}
window.pickCoastCam=function(id){
 lastSite=site.id;mode='all';sortBy='site';
 active=cams.some(c=>c.id===id)?id:'';
 if(location.hash==='#live'){render();scrollTo(0,0)}else location.hash='live';
};
window.camTeaser=()=>`<a href="#live" class="kdc-teaser">${icon('camera',17)}海滩实况${icon('chevron-right',15)}</a>`;
window.camHTML=function(){
 stars=get('cameraStars',[]);
 if(!Array.isArray(stars))stars=[];
 if(site.id!==lastSite){lastSite=site.id;mode='all';active='';sortBy='site'}
 const embedded=cams.filter(c=>c.player).length;
 const options=sorted();if(!options.some(c=>c.id===active))active=(options.find(c=>c.player)||options[0])?.id||'';
 return `<div class="wrap kdc" id="kdc"><div class="kdc-head"><div><h1>海滩实况</h1><p>${bi('南加州沿岸 · '+embedded+' 个站内播放 · '+(cams.length-embedded)+' 个原站播放','Southern California · '+embedded+' embedded cams · '+(cams.length-embedded)+' publisher links')}</p></div>${place(site)}</div>
 <div class="kdc-grid"><section class="kdc-spot">${player(cams.find(c=>c.id===active))}</section>
 <section class="kdc-list"><div class="kdc-filter">${Object.entries(regions).map(([k,t])=>`<button type="button" data-kdc-group="${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}</div>
 <div class="kdc-sort"><label>按直线距离排列<select aria-label="距离起点" id="kdc-origin"><option value="site">当前潜点</option><option value="me"${sortBy==='me'?' selected':''}>${esc(locationOrigin().name)}</option></select></label>
 <button type="button" data-locate title="按我的位置重新排序">${icon('locate-fixed',15)}定位</button></div>
 <div class="kdc-rows">${list(options)}</div></section></div>
 <div class="kdc-foot">${icon('info',16)}<span>镜头位置按海岸区域估算。第三方播放器可能延迟、暂停或出现广告，请核对画面时间。岸上画面无法确认水下洋流和能见度，出发前另查当地公告。</span></div></div>`;
};
window.mountCams=function(){
 const root=document.getElementById('kdc');if(!root)return;
 const refresh=(reset=false)=>{
  const options=sorted(),prior=active;
  if(reset||!options.some(c=>c.id===active))active=(options.find(c=>c.player)||options[0])?.id||'';
  root.querySelectorAll('[data-kdc-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kdcGroup===mode)));
  root.querySelector('.kdc-rows').innerHTML=list(options);
  if(prior!==active)root.querySelector('.kdc-spot').innerHTML=player(cams.find(c=>c.id===active));
  if(active)root.querySelector('.kdc-title .kdc-star').outerHTML=getStar(cams.find(c=>c.id===active));
 };
 camWeather();
 root.querySelector('#kdc-origin').onchange=e=>{sortBy=e.target.value;refresh();root.querySelector('.kdc-rows').scrollTop=0};
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;let d=b.dataset;
  if(d.kdcStar){const id=d.kdcStar;stars=stars.includes(id)?stars.filter(x=>x!==id):stars.concat(id);save('cameraStars',stars);refresh()}
  if(d.kdcGroup){mode=d.kdcGroup;refresh(true);root.querySelector('.kdc-rows').scrollTop=0}
  if(d.kdcSelect){
   active=d.kdcSelect;
   root.querySelector('.kdc-spot').innerHTML=player(cams.find(c=>c.id===active));
   refresh();if(window.innerWidth<920)root.querySelector('.kdc-spot').scrollIntoView({block:'start'});
  }
  if('kdcReload' in d)root.querySelector('.kdc-frame').innerHTML=frame(cams.find(c=>c.id===active));
  if('locate' in d)sortBy='me';camWeather();
 };
};
})();
