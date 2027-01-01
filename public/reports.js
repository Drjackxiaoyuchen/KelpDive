
'use strict';
let coastMode='reports',rspot='',rtopic='',rperiod='7',rmap,rmarkers,rpicker,rjob,rgen=0,rdata=null,rphotos=[],rloading=false;
const bi=(zh,en)=>window.KD_EN?en:zh;
const ports=[...USER_SPOTS,...SITES,...BREAKS,...ATLAS].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
for(const p of ports){
 const access=GUIDE_ACCESS[p.id];if(!p.lat&&access?.lat&&access?.lon){p.lat=access.lat;p.lon=access.lon}
}
const rAreas=[
 {id:'area-oc',name:bi('仅橙县','Orange County only')},
 {id:'area-la',name:bi('仅洛杉矶县','Los Angeles County only')},
 {id:'area-sd',name:bi('仅圣迭戈县','San Diego County only')}
];
const rArea=id=>rAreas.find(p=>p.id===id);
const port=id=>rArea(id)||ports.find(x=>x.id===id);
const requestedSpot=new URLSearchParams(location.search).get('spot');if(port(requestedSpot))rspot=requestedSpot;
const isPin=s=>USER_SPOTS.includes(s);
const siteOptions=id=>[...rAreas,...ports].map(x=>`<option value="${x.id}" ${id===x.id?'selected':''}>${isPin(x)?'⚑ ':''}${esc(x.name)}${x.id==='cabrillo'?bi(' · 海况站',' · Forecast'):''}</option>`).join('');
const words={水肺:'Scuba',自由潜:'Freediving',浮潜:'Snorkeling',渔猎:'Spearfishing',钓鱼:'Fishing',冲浪:'Surfing',岸边观察:'From shore',平静:'Calm',小浪:'Small',中浪:'Moderate',大浪:'Large',涌动强:'Strong surge'};
const choice=w=>bi(w,words[w]||w);
const shoreDate=t=>new Intl.DateTimeFormat(KD_EN?'en-US':'zh-CN',{timeZone:PT,month:'short',day:'numeric'}).format(t)+' · '+clock(t)+' PT';
function cleanCoast(){stopBreakFlow?.();rgen++;clearInterval(rjob);rmap?.remove();rmap=null;rmarkers=null;rloading=false}
function cleanComposer(){if(modal.open&&$('#rForm'))return;rpicker?.remove();rpicker=null;rphotos.forEach(x=>URL.revokeObjectURL(x.url));rphotos=[]}
function bulletinPage(){
return `<div class="wrap inside rpt"><div class="rHead"><div><small>KELPDIVE &nbsp; / &nbsp; SOCAL</small><h1>${bi('海岸社区','Coast community')}</h1></div><button class="primary" data-compose="${rspot||site.id}">${icon('plus')}${bi('发布实报','Post report')}</button></div>
<div id="rAccount"></div><div class="rBar"><button data-rmode="reports" aria-pressed="${coastMode==='reports'}">${bi('潜友实报','Field reports')}</button><button data-rmode="accuracy" aria-pressed="${coastMode==='accuracy'}">${bi('预报复盘','Vis history')}</button><button data-rmode="sources"  aria-pressed="${coastMode==='sources'}">${bi('沿岸快报','Coastal news')}</button></div>
${coastMode==='accuracy'?kdHistory.html():coastMode==='sources'?sourcePage():`<div class="rCols"><section><div class="rBox rGeo"><div id="rMap"></div>
<div class="rKey"><span>● ${bi('潜点与浪点','Dive & surf')}</span><b>⚑ ${bi('潜友标点','Shared pins')}</b><strong>● ${bi('有实报','Reports')}</strong></div>
<div class="rPins">${USER_SPOTS.map(s=>`<button data-reports-at="${s.id}">${icon('map-pin',17)} ${s.name} ${icon('arrow-right',16)}</button>`).join('')}</div>
<small>${bi('标点仅供定位，不代表安全入口或允许采捕。','Reference pins only. Check access and fishing restrictions locally.')}</small></div></section>
<section><div class="rFilters"><select id="rSpot" aria-label="Location"><option value="">${bi('全部地点','All locations')}</option>${siteOptions(rspot)}</select><select id="rPeriod" aria-label="Time"><option value="0">${bi('今天 PT','Today PT')}</option><option value="7">${bi('近 7 天','7 days')}</option><option value="all">${bi('全部','All time')}</option></select></div>
<div class="rBar rTopics">${[['','全部','All'],['vis','能见度','Visibility'],['fish','鱼讯','Fish'],['wave','浪况','Waves']].map(([id,z,e])=>`<button data-rtopic="${id}" aria-pressed="${id===rtopic}">${bi(z,e)}</button>`).join('')}</div>
<div id="rInfo"></div><div id="rPosts" aria-live="polite">${bi('正在获取现场实报…','Loading reports…')}</div>
<div id="rAuth"></div></section></div>`}</div>`}
function reportMap(id,center,zoom){
const m=L.map(id,{scrollWheelZoom:false}).setView(center,zoom);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(m);
return m}
function mountBulletin(){
if(coastMode==='accuracy'){kdHistory.mount();return}
if(coastMode==='sources'){mountSources();return}
rmap=reportMap('rMap',[33.60,-118.20],8);rmarkers=L.layerGroup().addTo(rmap);
$('#rSpot').onchange=e=>chooseReport(e.target.value);
$('#rPeriod').value=rperiod;$('#rPeriod').onchange=e=>{rperiod=e.target.value;drawReports()};
chooseReport(rspot)}
function chooseReport(id){
rspot=id;const url=new URL(location.href);if(id)url.searchParams.set('spot',id);else url.searchParams.delete('spot');history.replaceState(null,'',url);$('#rSpot').value=id;const s=port(id);
if(s?.lat)rmap.setView([s.lat,s.lon],13);else if(!s||rArea(id))rmap.setView([33.60,-118.20],8);
$('[data-compose]').dataset.compose=id||site.id;
mountShore()}
function mountShore(){
clearInterval(rjob);rdata=null;rloading=false;rgen++;
if(page==='map')return;
if(page==='community'&&$('#rPosts')){$('#rPosts').textContent=bi('正在获取现场实报…','Loading reports…');$('#rInfo').textContent=''}
fetchReports();rjob=setInterval(()=>{if(!document.hidden&&!rloading&&!modal.open&&!rdata?.expanded)fetchReports()},60000)}
async function fetchReports(more=false){
const gen=rgen;const key=page==='community'?rspot:page==='surf'?pickedBreak().id:'';
const param=new URLSearchParams({spot:key});
if(more&&rdata?.posts.length)param.set('before',rdata.posts.at(-1).observed);
rloading=true;
try{
const res=await fetch('/api/reports?'+param,{cache:'no-store'});if(!res.ok)throw Error();
const d=await res.json();if(gen!==rgen)return;
if(more){d.posts=[...rdata.posts,...d.posts];d.expanded=true}
rdata=d;
if(page==='community'){
if(key&&!rArea(key)&&!port(key)?.lat&&d.posts.length&&!more)rmap.setView([d.posts[0].lat,d.posts[0].lon],11);
rAccountLinks(d);drawReports();
if(location.search.includes('compose=1')){
history.replaceState(null,'','/#community');
if(d.signedIn)openReport(get('postingAt',site.id))}
}else{visHomeReports();field?.drawSites();renderSpotReports()}
}catch(e){if(gen===rgen){const out=$('#rPosts')||$('#spotNews');if(out)out.innerHTML=`<button class="text" data-rrefresh>${bi('实报读取失败，点此重试','Reports unavailable · Retry')}</button>`;console.warn(e)}}
finally{if(gen===rgen)rloading=false}}
function groupReports(rows){
const groups=new Map();for(const row of rows){if(row.hidden||rArea(row.spot))continue;const a=groups.get(row.spot)||[];a.push(row);groups.set(row.spot,a)}return groups}
function markReports(mark,ocean){
const groups=groupReports((rdata?.posts||[]).filter(x=>Date.now()-x.observed<168*hour));
for(const s of USER_SPOTS)if(!groups.has(s.id))groups.set(s.id,[]);
for(const [id,a] of groups){const s=a[0]||port(id);mark(s.lat,s.lon,'rMarker',`<span class="${a.length?'':'pin'}">${a.length?icon('messages-square',14)+a.length:'⚑'}</span>`,()=>visitReports(id),850,port(id)?.name)}}
function reportStats(p){
 let horizontal=false;try{horizontal=(typeof p.details==='string'?JSON.parse(p.details):p.details)?.horizontal===true}catch{}
 return `<div class="rStats">${num(p.visibility)?`<strong>${icon('eye',17)} ${horizontal?bi('水平能见度','Horizontal vis'):bi('水下能见度','Underwater vis')} ${val(p.visibility,'wave')} ${units('wave')}</strong>`:''}${p.sea||num(p.swell)?`<strong>${icon('waves',17)} ${choice(p.sea)} ${num(p.swell)?val(p.swell,'wave')+' '+units('wave'):''}</strong>`:''}${p.fish?`<strong>${icon('fish',17)} <span translate="no">${esc(p.fish)}</span></strong>`:''}</div>${reportDetails(p)}`}
function renderSpotReports(){
const box=$('#spotNews');if(!box)return;
const s=page==='surf'?pickedBreak():site;
const a=rdata.posts.filter(x=>x.spot===s.id&&!x.hidden&&day(x.observed)===day(Date.now()));
box.innerHTML=`<div class="rBox rMini"><div><b>${s.name} · ${bi('今日实报','Today’s reports')} (${a.length})</b>${a.length?(a[0].guest?bi('游客实报 · 未核实','Guest · Unverified'):'')+reportStats(a[0])+`<small>${shoreDate(a[0].observed)}</small>${kf.report(a[0])}`:`<small>${bi('尚无今日水下能见度或现场观察','No observations here today')}</small>`}</div><div>${page==='home'?`<button class="text" data-atlas="${s.id}">${bi('照片与停车','Photos & parking')}</button>`:''}<button class="text" data-reports-at="${s.id}">${bi('查看实报','All reports')} ↗</button><button class="primary" data-compose="${s.id}">+ ${bi('发布','Post')}</button></div></div>`}
function drawReports(){
if(!rdata||!rmap)return;
const rows=rdata.posts.filter(p=>(rperiod==='all'||(rperiod==='0'?day(p.observed)===day(Date.now()):Date.now()-p.observed<168*hour))&&(!rtopic||(rtopic==='fish'?p.fish:rtopic==='vis'?num(p.visibility):p.sea||num(p.swell))));
const groups=groupReports(rows);rmarkers.clearLayers();
for(const p of ports){
const a=groups.get(p.id)||[],point=a[0]||p;if(!point.lat)continue;
const on=rspot===p.id;
const dot=L.circleMarker([point.lat,point.lon],{radius:on?11:a.length?9:isPin(p)?7:5,color:on?'#073753':'white',weight:on?3:2,fillColor:a.length?'#009583':isPin(p)?'#ed8b32':'#2874a6',fillOpacity:1}).bindTooltip(esc(p.name)+(a.length?' · '+a.length:'' )).on('click',()=>chooseReport(p.id)).addTo(rmarkers);
if(on)dot.bringToFront().openTooltip()}
const selected=port(rspot);
$('#rInfo').innerHTML=`<div class="rLine"><span>${rows.length} ${bi('条 · 现场自报，未经核实',(rows.length===1?'report':'reports')+' · Unverified observations')}</span><button data-rrefresh>${icon('refresh-cw',15)} ${bi('刷新','Refresh')}</button></div>${selected?.lat?`<small>${selected.lat.toFixed(6)}, ${selected.lon.toFixed(6)} · ${link('https://www.google.com/maps?q='+selected.lat+','+selected.lon,'Google Maps')}</small>`:''}`;
$('#rPosts').innerHTML=(rows.map(p=>`<article class="rBox rPost">
<div class="rLine"><button class="text" data-reports-at="${p.spot}">${icon('map-pin',16)}${esc(port(p.spot)?.name)}</button><small>${p.guest?bi('游客实报 · 未核实','Guest · Unverified'):choice(p.activity)}</small></div>
<small><b translate="no">${esc(p.nickname)}</b> · ${shoreDate(p.observed)} ${p.hidden?bi('已隐藏','Hidden'):''}</small>${kdHistory.badges(p)}${reportStats(p)}${kf.report(p)}
<p translate="no">${esc(p.body)}</p><div class="rPhotos">${Array.from({length:p.photos},(_,i)=>`<button data-enlarge><img loading="lazy" src="/api/photo?id=${p.id}&n=${i}" alt="${esc(port(p.spot)?.name)} · ${i+1}"></button>`).join('')}</div>
<div class="rLine"><small>${bi('发布于','Posted')} ${shoreDate(p.created)}</small>${p.mine?`<button data-rdelete="${p.id}">${bi('删除','Delete')}</button>`:rdata.signedIn?`<button data-rflag="${p.id}">${bi('举报','Flag')}</button>`:''}</div></article>`).join('')||`<div class="rBox rEmpty">${icon('waves',36)}<h3>${bi('暂无符合条件的实报','No matching reports')}</h3><p>${bi('在这里分享水下能见度、鱼种、浪高和现场照片。','Share visibility, fish sightings, waves and photos.')}</p><button class="primary" data-compose="${rspot||site.id}">${bi('发布实报','Post a report')}</button></div>`)+(rdata.more?`<button class="text" data-rmore>${bi('加载更早实报','Load older reports')}</button>`:'');
$('#rAuth').innerHTML=`<a href="${esc(rdata.signedIn?rdata.logout:rdata.login)}">${rdata.signedIn?bi('本地开发账号','Local development identity'):bi('登录 ChatGPT 上传照片和管理实报','Sign in with ChatGPT for photos and history')}</a>`}


async function rwrite(form){
const res=await fetch('/api/reports',{method:'POST',referrerPolicy:'no-referrer',headers:{'X-Kelp-Write':'report','X-Kelp-Lang':KD_EN?'en':'zh'},body:form});
const result=await res.json();if(!res.ok)throw Error(result.error||bi('请重试','Please retry'));return result}
async function asJpeg(file){
const url=URL.createObjectURL(file);try{
const img=new Image();img.src=url;await img.decode();
const ratio=Math.min(1,1600/Math.max(img.width,img.height));
const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.81));
if(!blob||blob.size>1450000)throw Error();return {blob,url:URL.createObjectURL(blob)}
}finally{URL.revokeObjectURL(url)}}
async function openReport(id){
if(!port(id))id=site.id;
save('postingAt',id);
let auth=rdata;
if(!auth)try{auth=await (await fetch('/api/reports')).json()}catch{}
if(!auth?.login){show('Community',bi('暂时无法连接，请稍后重试','Could not connect. Please try again.'));return}
if(!auth.signedIn)return guestComposer(id,auth);
const opts=a=>a.map(x=>`<option value="${x}">${choice(x)}</option>`).join(''),u=units('wave');
show(bi('发布现场实报','New field report'),`<form id="rForm">
<label>${bi('地点','Location')}<select name="spot">${siteOptions(id)}</select></label>
<small id="rPrivacy"></small><div id="rLocate" hidden><small>${bi('在地图轻点标记大致位置，精度约 1 公里。','Tap to mark the approximate site, rounded to about 1 km.')}</small><div id="rPicker"></div></div>
<div class="rPair"><label>${bi('公开昵称','Public nickname')}<input name="nickname" required maxlength="30" value="${esc(get('nickname',''))}" autocomplete="off"></label>
<label>${bi('观察时间','Observed')}<select name="elapsed">${[0,.5,1,2,3,4,6,8,12,18,24,36,48,72,96,120,144].map(n=>`<option value="${n}">${n?n===.5?bi('30 分钟前','30 min ago'):n+bi(' 小时前',' h ago'):bi('刚刚','Just now')}</option>`).join('')}</select></label>
<label>${bi('活动','Activity')}<select name="activity">${opts(Object.keys(words).slice(0,7))}</select></label>
<label>${bi('浪况','Surf')}<select name="sea"><option value="">—</option>${opts(Object.keys(words).slice(7))}</select></label>
<label>${bi('水平能见度','Horizontal vis')} (${u})<input type="number" min="0" max="${convert(100,'wave')}" step="any" inputmode="decimal" name="visibility" placeholder="—"></label>
<label>${bi('浪高','Wave height')} (${u})<input type="number" min="0" max="${convert(30,'wave')}" step="any" inputmode="decimal" name="swell" placeholder="—"></label></div>
${rObservationFields()}
<label>${bi('鱼种与数量','Fish & count')}<input name="fish" maxlength="120" placeholder="${bi('看到或钓到了什么？','What did you see or catch?')}"></label>
<label>${bi('现场记录','Field notes')}<textarea maxlength="800" rows="3" name="body" placeholder="${bi('水深、潮流、出入水情况或现场提醒…','Depth, currents, shore access or hazards…')}"></textarea></label>
<label class="rAdd">${icon('camera',18)} ${bi('添加照片 · 最多 3 张','Photos · Up to 3')}<input type="file" accept="image/*" multiple id="rFiles"></label>
<div class="rPhotos" id="rPreview"></div>
<small>${bi('内容和地点将公开。请只上传有权公开分享的照片，避开人脸与私人信息。发布即允许 KelpDive 存储、压缩、移除定位信息并在本站公开展示照片。你可删除自己的实报。','Public post and location. Share only photos you have the right to publish. Avoid faces and private details. By posting, you allow KelpDive to store, compress, strip location metadata from and publicly display these images on this site. You can delete your report.')}</small>
<div role="alert" id="rError"></div><button type="submit" class="primary">${bi('公开发布','Publish publicly')} ${icon('arrow-right',16)}</button></form>`);
const f=$('#rForm'),err=$('#rError'),send=f.querySelector('[type="submit"]'),upload=$('#rFiles');
const pin=setupPin(f);
function preview(){$('#rPreview').innerHTML=rphotos.map((x,i)=>`<button type="button" aria-label="Remove photo" data-drop="${i}"><img src="${x.url}" alt=""><b>×</b></button>`).join('')}
$('#rPreview').onclick=e=>{const b=e.target.closest('[data-drop]');if(!b)return;URL.revokeObjectURL(rphotos.splice(+b.dataset.drop,1)[0].url);preview()};
upload.onchange=async()=>{
const files=[...upload.files];upload.value='';
if(rphotos.length+files.length>3){err.textContent=bi('最多 3 张照片','Maximum 3 photos');return}
err.textContent=bi('正在压缩…','Processing…');send.disabled=upload.disabled=true;
try{for(const file of files){const pic=await asJpeg(file);if(!f.isConnected||!modal.open){URL.revokeObjectURL(pic.url);return}rphotos.push(pic);preview()}err.textContent=''}
catch{err.textContent=bi('无法处理图片，请试试 JPEG 或 PNG','Could not process photo. Try JPEG or PNG.')}
finally{send.disabled=upload.disabled=false}};
f.onsubmit=async e=>{
e.preventDefault();const fd=new FormData(f),id=fd.get('spot'),coords=pin();
if(!rArea(id)&&!port(id).lat&&!coords){err.textContent=bi('请在地图上标点','Tap the map to mark the site');return}
if(!rSetDetails(fd,err))return;
  if(coords&&!rArea(fd.get('spot'))){fd.set('lat',coords[0]);fd.set('lon',coords[1])}
for(const name of ['visibility','swell'])if(fd.get(name)!=='')fd.set(name,+fd.get(name)/(metric?1:3.28084));
if(!fd.has('observed'))fd.set('observed',Date.now()-fd.get('elapsed')*hour);
fd.set('action','publish');
rphotos.forEach(p=>fd.append('photo',p.blob,'photo.jpg'));send.disabled=true;err.textContent=bi('发布中…','Publishing…');
try{await rwrite(fd);save('nickname',fd.get('nickname'));modal.close();rtopic='';rperiod='7';visitReports(id)}
catch(error){err.textContent=error.message;send.disabled=false}}}
function visitReports(id){
modal.close();coastMode='reports';rspot=id;
if(page!=='community'){location.hash='community';return}
if(!rmap||!$('#rSpot')||$('#rPeriod').value!==rperiod||$('[data-rtopic][aria-pressed=true]')?.dataset.rtopic!==rtopic)render();else chooseReport(id);
scrollTo(0,0)}
document.addEventListener('click',async e=>{
const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.library)return reportLibrary(d.library);
if(d.rmode){coastMode=d.rmode;render();return}
if(d.reportsAt!=null)visitReports(d.reportsAt);
if(d.compose!=null)openReport(d.compose);
if(d.rtopic!=null){rtopic=d.rtopic;$$('[data-rtopic]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.rtopic===rtopic)));drawReports()}
if(d.rrefresh!=null||d.rmore!=null){if(!rloading)fetchReports(d.rmore!=null)}
if(d.enlarge!=null)show(bi('现场照片','Field photo'),`<img style="width:100%" src="${esc(b.querySelector('img').src)}" alt="">`);
if(d.rdelete||d.rflag){
if(!confirm(d.rdelete?bi('永久删除这条实报和照片？','Delete this report and photos permanently?'):bi('举报这条不当实报？','Flag this report as inappropriate?')))return;
const fd=new FormData();fd.set('action',d.rdelete?'remove':'flag');fd.set('id',d.rdelete||d.rflag);
try{await rwrite(fd);if(d.rflag)alert(bi('已收到举报','Flag received'));mountShore()}catch(error){alert(error.message)}}
})


function setupPin(f){
const elapsed=f.elements.elapsed,observed=$('#rObserved');
elapsed.add(new Option(bi('指定时间 · 加州','Set time · PT'),'custom'));
elapsed.onchange=()=>{
 const custom=elapsed.value==='custom';
 $('#rCustomTime').hidden=!custom;observed.required=custom;observed.disabled=!custom;
 if(custom){observed.max=rLocalTime(Date.now());observed.min=rLocalTime(Date.now()-(f.elements.activity?168:24)*hour);observed.value=observed.max}
};
elapsed.onchange();
f.querySelector('#rDepth').oninvalid=()=>{f.querySelector('details').open=true};
let coords=null;
function changePoint(){
const p=port(f.elements.spot.value);
coords=null;rpicker?.remove();rpicker=null;
const privacy=$('#rPrivacy'),area=rArea(p.id);
$('#rLocate').hidden=!!(area||p.lat);
if(area){
 save('postingAt',area.id);
 privacy.textContent=bi('仅公开县名，不标点，不参与潜点预报验证。请避免文字或照片暴露位置。','County only. No map pin or site scoring. Avoid identifying text or photos.');
 return
}
const code=(p.county||p.reg||'').toLowerCase();
const region=rArea('area-'+code);
privacy.innerHTML=region?`<button type="button">${bi('隐藏潜点，','Hide spot · ')}${esc(region.name)}</button>`:bi('隐藏地点可在列表顶部选择县。','Choose a county at the top of the list to hide your spot.');
if(region)privacy.querySelector('button').onclick=()=>{f.elements.spot.value=region.id;changePoint()};
if(!p.lat){
const base=({la:[33.84,-118.52],sd:[32.88,-117.25],oc:[33.52,-117.78],catalina:[33.38,-118.45],ventura:[34.12,-119.15],channel:[34,-119.65],mexico:[31.9,-116.7]})[p.reg]||[33.55,-118.2];
rpicker=reportMap('rPicker',base,9);
let marker;rpicker.on('click',e=>{coords=[e.latlng.lat,e.latlng.lng].map(v=>v.toFixed(2));marker?.remove();marker=L.circleMarker(coords,{radius:9}).addTo(rpicker)})}}
f.elements.spot.onchange=changePoint;changePoint();
return ()=>coords;
}
function rAccountLinks(auth){
 const bar=$('#rAccount');if(!bar)return;
 bar.innerHTML=auth.signedIn?
  `<button data-library="mine">${bi('我的实报','My reports')}</button><button data-library="dives">${bi('私人潜水记录','Saved dives')}</button><button data-library="review">${bi('审核游客实报','Review guests')}</button>`:
  `<span>${bi('免登录分享能见度和浪况','Share visibility and surf without signing in')}</span><a target="_top" href="${esc(auth.login)}">${bi('登录发照片','Sign in for photos')}</a>`
}
async function reportLibrary(view,offset=0){
 const title={mine:bi('我的实报','My reports'),dives:bi('私人潜水记录','Saved dives'),review:bi('审核游客实报','Review guest reports')}[view];
 show(title,'<div id="reportShelf" aria-live="polite">…</div>');
 const box=$('#reportShelf');
 try{
 const res=await fetch('/api/reports?view='+view+'&offset='+offset,{cache:'no-store'});
 if(!res.ok)throw Error(bi('请重新登录或稍后再试','Sign in again or retry later'));
 const data=await res.json();if(!box.isConnected||!modal.open)return;
 if(!data.posts.length&&offset)return reportLibrary(view,Math.max(0,offset-20));
 const note={
  mine:bi('选择实报，单独保存一份潜水记录。删除原帖会一并删除公开照片，已保存的私人记录会保留。','Save a private copy of a dive. Deleting a report removes its photos but keeps your saved copy.'),
  dives:bi('从「我的实报」保存的文字和海况，仅本人可见，登录后可跨设备查看。照片不复制，原有设备日志不上传。','Private text and conditions saved from My reports, available on your signed-in devices. Photos and local logbooks stay separate.'),
  review:bi('请检查是否有广告、冒充或明显不合理的数据。通过后会公开，审核不代表核实海况。拿不准可跳过，24 小时内未通过的实报会过期。','Screen for spam, impersonation and implausible data. Approval publishes the report without verifying conditions. Skip if unsure. Pending reports expire after 24 hours.')
 }[view];
 const labels={edit:bi('修改文字','Edit notes'),saveDive:bi('存为私人记录','Save dive'),forgetDive:bi('删除记录','Delete record'),remove:bi('删除实报','Delete post'),approve:bi('通过并公开','Approve & publish'),reject:bi('不通过','Reject')};
 function button(p,action){return `<button type="button" data-decision="${action}" data-report="${p.id}">${labels[action]}</button>`}
 box.innerHTML=`<div class="rShelfTabs">${[['mine',bi('我的实报','My reports')],['dives',bi('私人记录','Saved dives')],['review',bi('待审核','Review')]].map(([k,l])=>`<button data-library="${k}" aria-pressed="${k===view}">${l}</button>`).join('')}</div><p class="rHint">${note}</p>`+
 (data.posts.map(p=>`<article class="rBox"><div class="rLine"><strong>${esc(port(p.spot)?.name)}</strong><small>${p.guest?bi('游客实报','Guest report'):choice(p.activity)}</small></div>
 <small translate="no">${p.nickname?esc(p.nickname)+' · ':''}${new Date(p.observed).toLocaleString(KD_EN?'en-US':'zh-CN',{timeZone:PT,year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})} PT</small>
 ${reportStats(p)}${p.body?'<p translate="no">'+esc(p.body)+'</p>':''}
 ${view==='mine'&&p.hidden?bi('已隐藏','Hidden'):''}
 ${view==='mine'&&!p.hidden&&p.photos?`<div class="rPhotos">${Array.from({length:p.photos},(_,i)=>`<img alt="" src="/api/photo?id=${p.id}&n=${i}">`).join('')}</div>`:''}
 <div class="rCommands">${view==='review'?button(p,'approve')+button(p,'reject'):view==='dives'?button(p,'forgetDive'):(!p.hidden?button(p,'edit'):'')+(p.saved?bi('已保存','Saved'):button(p,'saveDive'))+button(p,'remove')}</div></article>`).join('')||
 `<p class="rEmpty">${view==='review'?bi('暂无待审实报','Queue is clear'):view==='dives'?bi('到「我的实报」选择一条潜水实报保存。','Save a dive from My reports.'):bi('还没有发布实报','No reports yet')}</p>`)+
 `<div class="rCommands">${offset?'<button data-previous>'+bi('上一页','Previous')+'</button>':''}${data.more?'<button data-next>'+bi('下一页','Next')+'</button>':''}</div>`;
 box.onclick=async e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.hasAttribute('data-next'))return reportLibrary(view,offset+20);
  if(btn.hasAttribute('data-previous'))return reportLibrary(view,offset-20);
  const {decision,report}=btn.dataset;if(!decision)return;
  if(decision==='edit')return editReport(data.posts.find(p=>p.id===report),offset);
  if(decision!=='saveDive'&&!confirm(labels[decision]+'?'))return;
  const fd=new FormData();fd.set('action',decision);fd.set('id',report);
  btn.disabled=true;
  try{await rwrite(fd);if(page==='community'&&coastMode==='reports')mountShore();
   if(modal.open&&box.isConnected)reportLibrary(view,offset)
  }catch(err){btn.disabled=false;alert(err.message)}
 }
 }catch(err){box.textContent=err.message}
}
function guestComposer(id,auth){
 const u=units('wave');
 show(bi('游客快速实报','Quick guest report'),`<form id="rForm">
 <p class="rHint">${bi('无需登录。请填写亲眼观察到的海况，潜友审核通过后会公开显示昵称和实报。','No sign-in needed. Share firsthand conditions. Your nickname and report become public after community review.')}</p>
 <label>${bi('潜点','Spot')}<select name="spot">${siteOptions(id)}</select></label>
 <small id="rPrivacy"></small><div id="rLocate" hidden><small>${bi('轻点地图标记大致位置，精度约 1 公里。','Tap the map for an approximate position, rounded to about 1 km.')}</small><div id="rPicker"></div></div>
 <div class="rPair">
 <label>${bi('公开昵称','Nickname')}<input required name="nickname" autocomplete="off" maxlength="20" placeholder="${bi('中英文开头','Start with a letter')}" value="${esc(get('quickName',''))}"></label>
 <label>${bi('观察时间','Observed')}<select name="elapsed">${[0,.5,1,2,3,4,6,8,12,18,24].map(h=>`<option value="${h}">${!h?bi('刚刚','Just now'):h===.5?bi('半小时前','30 min ago'):h+bi(' 小时前',' h ago')}</option>`).join('')}</select></label>
 <label>${bi('水平能见度','Horizontal vis')} (${u})<input type="number" min="0" max="${metric?100:328.08}" step="any" inputmode="decimal" name="visibility" placeholder="—" required></label>
 <label>${bi('浪况','Surf')}<select name="sea" required><option value="">${bi('请选择','Choose')}</option>${Object.keys(words).slice(7).map(w=>`<option value="${w}">${choice(w)}</option>`).join('')}</select></label>
 </div>
 ${rObservationFields()}<input type="hidden" name="website" tabindex="-1" autocomplete="off">
 <small>${bi('待审信息仅登录用户可见，24 小时后过期。为防刷，系统用每天更换的网络标识限频。请勿填写联系方式。','Signed-in members can review pending reports for 24 hours. A rotating network ID limits spam. Keep contact details private.')}</small>
 <div role="alert" id="rError"></div><button type="submit" class="primary">${bi('提交审核','Submit for review')}</button>
 <a target="_top" class="rLogin" href="${esc(auth.login)}">${bi('登录 ChatGPT 传照片、写鱼讯和管理记录','Sign in with ChatGPT for photos, sightings and history')}</a></form>`);
 const f=$('#rForm'),send=f.querySelector('[type=submit]'),err=$('#rError'),pin=setupPin(f);
 f.onsubmit=async e=>{
  e.preventDefault();if(send.disabled)return;
  const fd=new FormData(f),spot=fd.get('spot'),coords=pin();
  if(!rArea(spot)&&!port(spot).lat&&!coords){err.textContent=bi('请在地图上标点','Tap the map to mark the site');return}
  if(!rSetDetails(fd,err))return;
  if(coords&&!rArea(fd.get('spot'))){fd.set('lat',coords[0]);fd.set('lon',coords[1])}
  fd.set('action','guest');fd.set('visibility',String(+fd.get('visibility')/(metric?1:3.28084)));
  send.disabled=true;err.textContent=bi('提交中…','Submitting…');
  try{
   await rwrite(fd);save('quickName',fd.get('nickname'));
   if(f.isConnected&&modal.open){
    show(bi('已提交，等待审核','Submitted for review'),`<h3>${esc(port(spot).name)}</h3><p>${rArea(spot)?bi('审核通过后仅在社区展示县名，不公开标点。','After review, the feed shows only the county, with no map pin.'):bi('审核通过后会显示在社区和地图上。24 小时内未通过的实报自动过期。','Approved reports appear on the map and community feed. Unapproved reports expire after 24 hours.')}</p><button class="primary" data-do="close">${bi('知道了','Done')}</button>`);
    cleanComposer()
   }
  }catch(error){err.textContent=error.message;send.disabled=false}
 }
}

// Compact, translated field vocabulary. No free text in guest details.
const rFields={
 zone:[['生境','Habitat'],{reef:['礁区','Reef'],kelp:['海藻林','Kelp'],sand:['沙底','Sand'],wreck:['沉船','Wreck'],open:['开放水域','Open water']}],
 surge:[['水下涌动','Surge'],{none:['无','None'],light:['轻','Light'],moderate:['中','Moderate'],strong:['强','Strong']}],
 clarity:[['水色与颗粒','Clarity'],{clear:['清澈','Clear'],particles:['悬浮颗粒','Particles'],cloudy:['浑浊','Cloudy'],green:['偏绿','Green'],sand:['扬沙','Stirred sand'],algae:['可见藻类','Visible algae']}],
 access:[['入水口状况','Entry conditions'],{easy:['平静','Calm'],breaking:['有碎浪','Breakers'],slippery:['湿滑','Slippery'],blocked:['受阻','Blocked']}],
 entry:[['入水方式','Entry'],{shore:['岸潜','Shore'],boat:['船潜','Boat'],kayak:['皮划艇','Kayak'],pier:['码头','Pier']}]
};
function reportDetails(p){
 let d;try{d=typeof p.details==='string'?JSON.parse(p.details):p.details}catch{return ''}
 if(!d)return '';
 const lines=[];
 if(num(d.depth))lines.push(bi('观察深度','Depth')+' '+val(d.depth,'wave')+' '+units('wave'));
 for(const [name,[title,values]] of Object.entries(rFields)){
  if(Object.hasOwn(values,d[name]))lines.push(bi(...title)+' · '+bi(...values[d[name]]));
 }
 return lines.length?`<div class="rReadings">${lines.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''
}
function rObservationFields(){
 return `<label id="rCustomTime" hidden>${bi('当地时间 · 加州','California time · PT')}<input type="datetime-local" id="rObserved"></label>
 <details class="rDetails"><summary>${bi('补充深度、涌动和水色等','Add depth, surge & water clarity')} <small>${bi('选填','Optional')}</small></summary>
 <div class="rPair"><label>${bi('观察深度','Observation depth')} (${units('wave')})<input type="number" id="rDepth" min="0" max="${metric?150:492.12}" step="any" inputmode="decimal" placeholder="—"></label>
 ${Object.entries(rFields).map(([name,[title,values]])=>`<label>${bi(...title)}<select id="r${name}"><option value="">—</option>${Object.entries(values).map(([key,local])=>`<option value="${key}">${bi(...local)}</option>`).join('')}</select></label>`).join('')}</div></details>`
}
function rLocalTime(t){
 return day(t).replaceAll('/','-')+'T'+clock(t)
}
function rSetDetails(fd,err){
 const d={};
 if(fd.get('visibility')!=='')d.horizontal=true;
 if($('#rDepth').value)d.depth=+$('#rDepth').value/(metric?1:3.28084);
 for(const key of Object.keys(rFields))if($('#r'+key).value)d[key]=$('#r'+key).value;
 fd.set('details',JSON.stringify(d));
 if(fd.get('elapsed')==='custom'){
  const local=$('#rObserved').value;
  // Reject missing or ambiguous California times around DST transitions.
  const matches=['-07:00','-08:00'].map(off=>Date.parse(local+off)).filter(t=>num(t)&&rLocalTime(t)===local);
  if(matches.length!==1||matches[0]>Date.now()){
   err.textContent=bi('请选择有效的加州观察时间，夏令时切换时可改选几小时前。','Choose a valid past California time. Use hours ago for a DST overlap.');
   return false
  }
  fd.delete('elapsed');fd.set('observed',String(matches[0]))
 }
 if(rArea(fd.get('spot'))){fd.delete('lat');fd.delete('lon')}
 return true
}
function editReport(p,offset){
 show(bi('修改文字','Edit notes'),`<form id="rForm">
 <p class="rHint">${esc(port(p.spot)?.name)} · ${shoreDate(p.observed)}<br>${bi('如需更正地点、时间或读数，请删除后重新发布。已存私人记录保持原样。','To correct the site, time or readings, delete and repost. Saved copies stay unchanged.')}</p>
 <label>${bi('鱼种与数量','Fish & count')}<input name="fish" maxlength="120" value="${esc(p.fish)}"></label>
 <label>${bi('现场记录','Field notes')}<textarea name="body" maxlength="800" rows="4">${esc(p.body)}</textarea></label>
 <div role="alert" id="rError"></div><button class="primary" type="submit">${bi('保存公开修改','Save public changes')}</button></form>`);
 const f=$('#rForm'),send=f.querySelector('button'),err=$('#rError');
 f.onsubmit=async e=>{
  e.preventDefault();if(send.disabled)return;
  const fd=new FormData(f);fd.set('action','edit');fd.set('id',p.id);send.disabled=true;
  try{await rwrite(fd);mountShore();if(f.isConnected&&modal.open)reportLibrary('mine',offset)}
  catch(error){err.textContent=error.message;send.disabled=false}
 }
}
