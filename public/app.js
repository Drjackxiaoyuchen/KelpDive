'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icon=(name,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true">${ICONS[name]||''}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,text)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${text}${icon('arrow-up-right',15)}</a>`;
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem('kd:'+k))??f}catch{return f}},save=(k,v)=>{try{localStorage.setItem('kd:'+k,JSON.stringify(v))}catch{}};
Object.assign(trip,get('trip2',{}));
const routes={home:['洋流海况','waves'],surf:['冲浪','waves-ladder'],live:['直播','video'],map:['潜点库','map'],community:['社区','messages-square'],fish:[bi('图鉴与安全','Field guide'),'fish'],gear:['潜店与装备','store'],journal:['日志','notebook-pen'],about:[bi('关于与联系','About'),'info']};
const county={OC:'Orange County',LA:'Los Angeles County',SD:'San Diego County'};
const water={OC:'https://ocbeachinfo.com/',LA:'https://publichealth.lacounty.gov/phcommon/public/eh/water_quality/beach_grades.cfm',SD:'https://www.sdbeachinfo.com/'};
const shawsReport='https://beachcitiesscuba.com/pages/current-conditions', lagunaWeather='https://www.lagunabeachcity.net/government/departments/marine-safety/surf-reports-and-real-time-weather';
const CDFW='https://wildlife.ca.gov/',boundary=CDFW+'OceanSportfishMap',south=CDFW+'Fishing/Ocean/Regulations/Fishing-Map/Southern';
const PT='America/Los_Angeles', hour=3600000;
const fmt=(t,ops)=>new Intl.DateTimeFormat('zh-CN',{timeZone:PT,...ops}).format(new Date(t));
const clock=t=>fmt(t,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),date=t=>fmt(t,{month:'numeric',day:'numeric'}),day=t=>fmt(t,{year:'numeric',month:'2-digit',day:'2-digit'});
const distance=s=>kmBetween(locationOrigin(),s);
let site=SITES.find(s=>s.id===get('site',''))||SITES[0], metric=get('metric',true),favorites=get('favorites',[]);
let page='home',data=null,loading=false,request=0,series='height',offset=0,map=null,mode=get('mode','水肺'),region='全部';
const num=Number.isFinite, time=t=>Date.parse(t), signed=(x,d=1)=>num(x)?x.toFixed(d):'—';
const units=k=>({height:metric?'m':'ft',wave:metric?'m':'ft',air:metric?'°C':'°F',water:metric?'°C':'°F',wind:metric?'m/s':'mph',period:'s',km:metric?'km':'mi'})[k];
const convert=(x,k)=>!num(x)?null:metric?x:['wave','height'].includes(k)?x*3.28084:['air','water'].includes(k)?x*1.8+32:k==='wind'?x*2.23694:k==='km'?x*.621371:x;
const val=(x,k,p=1)=>signed(convert(x,k),p), dist=(x,p=0)=>val(x,'km',p)+' '+units('km');
const direction=n=>num(n)?['北','东北','东','东南','南','西南','西','西北'][Math.round(n/45)%8]:'';
const place=s=>`<button class="place" data-do="choose">${icon('map-pin',17)}${s.name}${icon('chevron-down',16)}</button>`;
const route=s=>'https://www.google.com/maps/dir/?api=1&'+(originPoint?'':'origin=Laguna+Hills%2C+CA&')+'destination='+encodeURIComponent(s.name+', '+s.city+', CA');
const report=()=>`https://forecast.weather.gov/product.php?issuedby=${site.county==='LA'?'LOX':'SGX'}&product=SRF&site=NWS`;
function mpa(s){return s.rule==='check'?boundary:CDFW+'Conservation/Marine/MPAs/'+(s.id==='jolla'?'San-Diego-Scripps-Coastal-Matlahuayl':s.zone.replaceAll(' ','-'))}
const rule=s=>({none:'禁止捕捞',limited:'有限例外',check:'需核验边界'})[s.rule];
const area=s=>s.rule==='none'?s.zone+' SMR':s.rule==='limited'?s.zone+' SMCA':'当地水域';
function restriction(s){
 return s.rule==='none'?'该保护区禁止休闲捕捞和采集。所有物种仅供观察，鱼叉、徒手捕龙虾也不例外。':s.rule==='limited'?'仅在确认属于该保护区且符合当地规定时，才有钩线或鱼叉捕合规有鳍鱼、捕刺龙虾和海胆的例外。严禁潮池采集。':'本站未判定此处的捕捞许可。先查实际水域、码头与泳区限制，无法确认时只观察。';
}
function sky(c){
 if(!num(c))return ['云量未知','cloud'];
 if(c<=3)return [['晴','大部晴朗','局部多云','阴天'][c],['sun','cloud-sun','cloud-sun','cloud'][c]];
 return c<50?['有雾','cloud-fog']:c<60?['毛毛雨','cloud-drizzle']:c<70?['有雨','cloud-rain']:c<80?['有雪','snowflake']:c<90?['阵雨','cloud-rain']:['雷暴','cloud-lightning'];
}
function isFresh(t,age){let a=Date.now()-time(t);return a>=-60000&&a<age*hour}
function clean(d){
 if(!d||d.site!==site.id||!isFresh(d.time,.5))return null;
 if(!isFresh(d.buoy?.time,2))d.buoy=null;
 if(!isFresh(d.weather?.current?.time,1))d.weather=null;
 if(!isFresh(d.surf?.time,18))d.surf=null;
 return d;
}
async function oceanData(s,early){
 let raw;
 try{
  const res=await fetch('/api/conditions/'+s.id,{cache:'no-store',signal:AbortSignal.timeout(11500)});
  if(res.ok)raw=await res.json();
 }catch{}
 if(raw?.weather&&raw.marine&&raw.tide&&raw.tide.extremes?.length&&!raw.errors?.swell)return raw;
 if(raw&&early)early(raw);
 try{
  const m=await import('./weather4.mjs');
  const d=await m.conditions(s,raw||{},early);
  if(d.weather||d.marine||d.tide)return d;
 }catch{}
 return raw
}
async function load(){
 const token=++request,id=site.id;loading=true;update();
 try{
  const d=await oceanData(site,x=>{if(token===request){data=clean(x);update()}});if(token===request)data=clean(d);
 }catch{if(token===request)data=null}
 finally{if(token===request){loading=false;update()}}
}
function select(id){
 const found=SITES.find(s=>s.id===id);if(!found)return;
 site=found;save('site',site.id);data=null;offset=0;modal.close();
 if(['map','plan','me','calendar','compare'].includes(page))location.hash='home';else render();
 load();
}
function badge(s){return `<span class="tag ${s.rule}">${icon(s.rule==='none'?'shield-ban':'shield-alert',15)}${rule(s)}</span>`}
function fav(s){
 let active=favorites.includes(s.id);
 return `<button aria-pressed="${active}" aria-label="${active?'取消收藏':'收藏'} ${s.name}" data-fav="${s.id}" class="heart ${active?'liked':''}">${icon('heart',21)}</button>`;
}
function home(){
 return kdWeekend.shell()+currentHome()+`<div class="wrap dashboard"><div id="homeLens"></div>${kdArrival.panel(site)}${kdWeekend.toolbar(site)}<section class="panel stats" id="stats"></section>
 <div class="rowline"><div id="refresh" aria-live="polite"></div><button data-do="sources">${icon('info',15)}数据来源</button></div>
 <div id="coastStrip"></div><div id="wxPanel"></div><div class="split"><section class="panel graph" id="graph"></section><section class="panel local" id="local"></section></div>
 <div id="hourlyPane"></div><div id="stationPanel"></div><div class="split lower"><section class="panel entry"><div class="panelHead"><h2>${icon('map-pinned',22)}岸潜指引</h2>${link(route(site),'驾车导航')}</div>
 <h4>到达与停车</h4><p>${site.access}</p><h4>现场留意</h4><p>${site.caution}</p><div class="links">${link(site.url,'海滩管理方与开放信息')}${site.city==='Laguna Beach'?link(lagunaWeather,'市政海况与天气')+link('https://ocbeachinfo.com/laguna/','海滩设施'):''}</div></section>
 <section class="panel local mpa"><h2>${icon('shield-ban',22)}${area(site)}</h2><p>${restriction(site)}</p><button class="text" data-go="fish">查看图鉴与渔规 ${icon('arrow-right',16)}</button></section></div>
 </div>`
}
function atNow(rows=[],k){
 const i=rows.findIndex(r=>time(r.time)>Date.now());
 if(i<1)return null;let a=rows[i-1],b=rows[i],span=time(b.time)-time(a.time);
 return num(a[k])&&num(b[k])&&span===hour?a[k]+(b[k]-a[k])*(Date.now()-time(a.time))/span:null;
}
function update(){
 if(page!=='home'||!$('#stats'))return;
 data=clean(data);
 const b=data?.buoy,w=data?.weather?.current,t=data?.tide,wx=sky(w?.code);
 const next=t?.extremes?.find(r=>time(r.time)>Date.now());
 const missing=loading?'读取中…':'暂无数据';
 const entries=[
 ['waves','有效浪高',b?.wave,'wave',b?'浮标实测'+(direction(b.dir)?' · '+direction(b.dir)+'浪':''):missing],
 ['timer','主导周期',b?.period,'period',b?'浮标实测':missing],
 ['thermometer','海水温度',b?.water,'water',b?'浮标表层':missing],
 ['wind','风速',w?.wind,'wind',w?(direction(w.dir)?direction(w.dir)+'风 · ':'')+'模型':missing],
 [wx[1],'气温',w?.air,'air',w?wx[0]+' · 模型':missing],
 ['waves-arrow-up',t?.cached?'预测潮位 · 存档':'预测潮位',atNow(t?.hourly,'height'),'height',next?(next.type==='H'?'高潮 ':'低潮 ')+clock(next.time):t?'MLLW · 插值':missing]
 ];
 $('#stats').innerHTML=entries.map(([i,label,v,k,sub])=>`<button class="stat ${k}" data-do="sources"><span>${icon(i,21)}${label}</span><strong>${val(v,k,k==='period'?0:k==='height'?2:1)} <small>${units(k)}</small></strong><label>${num(v)?sub:missing}</label>${kf.stat(data,k,v)}</button>`).join('');
 let partial=!b||!t||!w||!data?.marine||!data?.surf||entries.some(e=>!num(e[2]));
 $('#refresh').innerHTML=`<button data-do="reload" ${loading?'disabled':''} title="刷新海况" class="${partial?'warnDot':''}"><i></i>${loading?'正在更新…':!data?'海况不可用 · 点此重试':(partial?'部分缺测 · ':'')+(b?'浮标 '+b.id+' · '+dist(b.km,1)+' · '+(day(b.time)!==day(Date.now())?'昨日 ':'')+clock(b.time)+' PT':'浮标缺测')}${icon('refresh-cw',14)}</button><span>${date(Date.now())} · 加州时间</span>`;
 const sf=data?.surf,risk=sf?.risk,high=/high/i.test(risk||''),level=({High:'高',Moderate:'中等',Low:'低'})[risk]||risk||'待核实';
 const surfText=sf?translateSurf(sf.height):missing;
 $('#local').innerHTML=`<div class="panelHead"><h2>${icon('flag',21)}海滩提醒</h2>${link(report(),'NWS')}</div>
 <div class="risk ${high?'high':''}">${icon('triangle-alert',20)}<b>离岸流风险 · ${esc(level)}</b></div>${kf.nws(sf)}
 <div class="dataRow"><span>区域碎浪</span><b>${esc(surfText)}</b></div>
 <div class="dataRow" id="visRow"><span>水下能见度</span>${site.id==='shaws'?link(shawsReport,'查潜店报告日期'):'<b>现场确认</b>'}</div>
 <div class="dataRow"><span>水质与关闭</span>${link(water[site.county],'查官方公告')}</div>
 <div class="note">${sf?county[site.county]+' · '+date(sf.time)+' '+clock(sf.time)+' 发布':'区域预报暂不可用，出发前查 NWS'}<br>${high?'高风险时请远离水域，遵从救生员指示。':'浮标数据不代表入水点，请向救生员核实。'}</div>
 <button class="text" data-do="surf">查看完整海滩预报 ${icon('arrow-right',16)}</button>　<button class="text" data-zone3="${site.county==='SD'?740:655}">出海风浪 ↗</button>`;
 $('#riskTop').innerHTML=icon('flag',15)+' 离岸流 · '+esc(level);
 $('#riskTop').classList.toggle('hot',high);
 $('#hourlyPane').innerHTML=hourlyHTML();
 wxRender(); renderStrip(); renderStations(site);
 chart();
}
function translateSurf(raw){
 const match=raw.match(/^(\d+) to (\d+) feet(?: with (?:local )?sets to (\d+) feet)?$/i);
 if(!match)return raw;
 const a=match.slice(1).map(v=>v?(metric?(v*.3048).toFixed(1):v):'');
 return a[0]+'–'+a[1]+(a[2]?'，浪组达 '+a[2]:'')+' '+units('wave');
}
const kinds={height:'潮汐',wave:'浪高',period:'周期',wind:'风速',air:'气温'};
function chart(){
 const root=$('#graph'); if(!root)return;
 const k=series,tide=k==='height',sea=k==='wave'||k==='period',src=tide?data?.tide:sea?data?.marine:data?.weather;
 const target=day(Date.now()+offset*24*hour+(12-Number(clock(Date.now()).slice(0,2)))*hour);
 const all=src?.hourly||[],rows=all.filter(r=>day(r.time)===target);
 const last=rows.length&&all[all.indexOf(rows.at(-1))+1];if(last)rows.push(last);
 const extreme=(src?.extremes||[]).filter(r=>day(r.time)===target);
 root.innerHTML=`<div class="panelHead"><h2>${icon('chart-spline',23)}海况趋势</h2><div class="seg">${['今天','明天','后天'].map((s,i)=>`<button class="${i===offset?'on':''}" data-day="${i}">${s}</button>`).join('')}</div></div>
 <div class="tabs">${Object.keys(kinds).map(x=>`<button data-series="${x}" class="${x===k?'on':''}">${kinds[x]}</button>`).join('')}</div>
 <div class="kfLine">${kf.forecast(data,tide?'tide':sea?'marine':'weather')}</div><div class="plot"></div><div class="highs"></div>${tide&&extreme.length?`<div class="kfLine">${bi('高低潮','Highs & lows')} ${kf.forecast(data,'extremes')}</div>`:''}
 <div class="note">${src?(tide?'NOAA · '+esc(src.name)+' · MLLW 天文潮预测'+(src.cached?' · NOAA 存档':''):esc(src.name)+' · 模型预报')+' · '+date(rows[0]?.time||Date.now())+' PT':'缺少对应数据源'}</div>`;
 const plot=$('.plot');
 if(rows.length<23||rows.some(r=>!num(r[k]))){plot.innerHTML=`<div class="empty">${loading?'正在加载预报…':'预报缺测或时段不完整'} <button class="text" data-do="reload">重试</button></div>`;return}
 const W=Math.max(240,plot.clientWidth),H=174,x0=40,x1=W-18,base=H-26,top=25;
 const vals=rows.map(r=>convert(r[k],k)),lo=Math.min(...vals),hi=Math.max(...vals),delta=(hi-lo)||.3;
 const step=[.05,.1,.2,.25,.5,1,2,3,4,5,10,15,20,30,50,100].find(x=>x>=delta/4)||100;
 const min=Math.floor(lo/step)*step,max=Math.max(min+step*2,Math.ceil(hi/step)*step);
 const n=rows.length-1,X=i=>x0+(x1-x0)*i/n,Y=v=>base-(v-min)/(max-min)*(base-top);
 let d='M'+X(0)+','+Y(vals[0]);
 for(let i=1;i<=n;i++){
  if(!tide){d+=' L'+X(i)+','+Y(vals[i]);continue}
  const s0=(vals[i]-vals[Math.max(i-2,0)])/6,s1=(vals[Math.min(n,i+1)]-vals[i-1])/6;
  d+=` C${X(i-2/3)},${Y(vals[i-1]+s0)} ${X(i-1/3)},${Y(vals[i]-s1)} ${X(i)},${Y(vals[i])}`;
 }
 let grid='',labels='';
 for(let i=0;i<=Math.round((max-min)/step);i++){
  const value=min+i*step,y=Y(value);
  grid+=`<path stroke="#dfeaec" stroke-dasharray="3 4" d="M${x0},${y} H${x1}"/><text x="${x0-11}" y="${y+4}" text-anchor="end">${+value.toFixed(2)}</text>`;
 }
 for(let i=0;i<=n;i++)if(i===n||i%(W<460?6:3)===0&&n-i>1)labels+=`<text x="${X(i)}" y="${H-3}" text-anchor="middle">${i===n?'24:00':clock(rows[i].time)}</text>`;
 const nowIndex=(Date.now()-time(rows[0].time))/hour,here=nowIndex>0&&nowIndex<n,marker=here?X(nowIndex):0;
 const point=(x,y)=>`<circle cx="${x}" cy="${y}" r="5" fill="#079d9c" stroke="white" stroke-width="2.5"/>`;
 plot.innerHTML=`<svg role="img" aria-label="${kinds[k]}预报曲线，单位 ${units(k)}" width="100%" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient x1="0" y1="0" x2="0" y2="1" id="wash"><stop stop-color="#21c6bc" stop-opacity=".33"/><stop offset="1" stop-color="#21c6bc" stop-opacity=".03"/></linearGradient></defs>
 <text x="0" y="11">${units(k)}</text>${grid}${labels}
 <path fill="url(#wash)" d="${d} L${x1},${base} H${x0}Z"/>
 <path fill="none" stroke="#079e9b" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>
 ${here?`<path d="M${marker},19 V${base}" stroke="#138e8b" stroke-dasharray="4 3"/><text style="fill:#09817e;font-weight:700" text-anchor="middle" x="${marker}" y="12">现在</text>${point(marker,Y(convert(atNow(rows,k),k)))}`:''}<g class="cursor"></g></svg>
 <div class="tooltip" hidden></div><input aria-label="查询逐小时预报" type="range" min="0" max="${n}" value="${here?Math.floor(nowIndex):0}">`;
 function inspect(i){
  let x=X(i),y=Y(vals[i]),tip=$('.tooltip');
  $('.cursor').innerHTML=`<path d="M${x},20 V${base}" stroke="#18556f" stroke-dasharray="3 2"/>${point(x,y)}`;
  tip.hidden=false;tip.style.left=Math.min(W-60,Math.max(66,x))+'px';tip.style.top=(y-38)+'px';
  tip.textContent=(i===n?'24:00':clock(rows[i].time))+' · '+signed(vals[i],tide?2:1)+' '+units(k);
 }
 plot.onpointermove=e=>inspect(Math.min(n,Math.max(0,Math.round((e.clientX-plot.getBoundingClientRect().left-x0)/(x1-x0)*n))));
 plot.onpointerleave=()=>{$('.cursor').innerHTML='';$('.tooltip').hidden=true};
 $('.plot input').oninput=e=>inspect(+e.target.value);
 $('.plot input').onblur=plot.onpointerleave;
 $('.highs').innerHTML=tide?extreme.map(r=>`<div>${icon(r.type==='H'?'arrow-up':'arrow-down',16)}${r.type==='H'?'高潮':'低潮'} ${clock(r.time)} <b>${val(r.height,k,2)} ${units(k)}</b></div>`).join('')||'高低潮时间暂缺':[['最低',lo],['最高',hi]].map(([label,v])=>`<div>${label} ${clock(rows[vals.indexOf(v)].time)} <b>${signed(v)} ${units(k)}</b></div>`).join('');
}
function heading(title,sub){return `<div class="pageHeading"><div><h1>${title}</h1><p>${sub}</p></div>${place(site)}</div>`}
function siteRows(ss){return ss.map(s=>`<div class="siteRow ${site===s?'current':''}"><button data-site="${s.id}"><b>${s.name}</b><small>${s.city} · ${dist(distance(s))} · ${rule(s)}</small></button>${fav(s)}</div>`).join('')||'<p class="empty">没有匹配的潜点</p>'}
const photo={calico:['Paralabrax_clathratus.jpg','Steve Lonhart / MBNMS · NOAA'],sheephead:['Sheephead.JPG','Magnus Kjærgaard',1],lobster:['California_spiny_lobster.JPG','Magnus Kjærgaard',1],garibaldi:['Hypsypops_rubicundus_adult.jpg','Stan Shebs',1],halibut:['https://www.inaturalist.org/observations/124505625','Al Kordesch / iNaturalist · #211033825'],whiteseabass:['https://www.inaturalist.org/observations/132622606','Donald Davesne · iNaturalist #225839990']};
function credit(id){const [file,author,cc]=photo[id];if(id==='whiteseabass')return link(file,author)+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+bi(' · 已缩放或转码',' · Resized or converted');if(id==='halibut')return link(file,author)+' · '+link('https://creativecommons.org/publicdomain/zero/1.0/','CC0 1.0');
 return link('https://commons.wikimedia.org/wiki/File:'+file,author+' · Wikimedia Commons')+' · '+(cc?link('https://creativecommons.org/licenses/by-sa/2.5/','CC BY-SA 2.5'):'公有领域')}
function fishPage(){
 return `<div class="wrap inside">${heading('鱼类与渔规','南加州休闲潜水 · 2027 年 1 月 1 日人工核对，出发当天请查季内变更。')}
 ${laFishHTML()}<section class="panel notice"><h2>${badge(site)}${site.name} · ${area(site)}</h2><p>${restriction(site)}</p>
 <div class="links">${link(mpa(site),'当地规定')}${link(boundary,'查保护区边界')}${link(south,'CDFW 南区规则')}${link(CDFW+'Fishing/Ocean/Regulations/Inseason','季内变更')}<button class="text" data-do="license">渔证与报告卡 ${icon('chevron-right',15)}</button></div></section>
 <p class="hint">以下是区域物种资料，不代表该潜点一定能见到或获准捕捞。点击查看辨识、尺寸、季节和渔法。</p>
 <div class="cards">${FISH.map(f=>`<button data-fish="${f.id}" class="panel species"><img src="assets/${f.id}.jpg" alt="${f.en}"><div><small>${f.en}</small><h2>${f.name}${icon('chevron-right',18)}</h2><p>${f.look}</p><strong>${speciesStatus(f)}</strong></div></button>`).join('')}</div>
 <details class="panel"><summary>图像来源与许可</summary>${FISH.map(f=>`<p>${f.en} · ${credit(f.id)}</p>`).join('')}</details><div class="links"><a href="#species">${icon('book-open',18)} ${bi('浏览实拍图鉴','Browse species photos')}</a></div></div>`;
}
function speciesStatus(f){return f.status==='禁止捕捞'?'加州全年禁捕':site.rule==='none'?'此处禁捕 · 仅观察':site.rule==='check'?'此处许可未核实':'有条件 · 先核对边界、日期与证件'}
function fishDetail(f){
 show(f.name,`<img class="photo" src="assets/${f.id}.jpg" alt="${f.en}"><small>${f.en} · <i>${f.latin}</i></small>
 <div class="callout"><b>${site.name} · ${speciesStatus(f)}</b><p>${restriction(site)}</p></div>
 <h4>辨识要点</h4><p>${f.look}</p><h4>南区通则 · 仅适用于开放水域</h4><p>${f.rule}</p><p>${f.season}</p><p>${f.method}</p>
 <p class="note">2027-01-01 人工核查 · 仍须确认季内变更和合计限额。</p>
 <div class="links">${link(f.url,f.source)}${link(mpa(site),'潜点规定')}${link(boundary,'官方地图')}</div><hr><small>${credit(f.id)}</small>`)
}
const buddy='https://dan.org/safety-prevention/diver-safety/case-summaries/you-should-still-do-buddy-checks/';
function learnPage(){
 const sections=[
 ['phone','紧急情况下先联系谁？','在美国先打 911，告知潜水事故和最近可接近的海滩入口。再联系 DAN 24 小时紧急热线 +1 919 684 9111。由急救系统与医生安排合适的医院及减压治疗，勿自行寻找减压舱。','https://dan.org/alert-diver/article/who-to-call-first-dan-or-ems/','DAN 应急说明'],
 ['flag','潜水旗和水面支援怎么安排？','核对当地管理部门对潜水旗和浮球的规定。与潜伴、岸上联系人或船长确认水面识别信号、会合位置和失联预案。潜水旗不能保证过往船只看见你。','https://www.sandiego.gov/lifeguards/safety/scuba','圣迭戈救生员指南'],
 ['radar','能根据洋流图决定入水吗？','高频雷达观察的是一定范围内的表层水流，越靠近礁石和岸边，越不能从外海测点推断当地水流。无流线处也可能有强流。','https://hfradar.ndbc.noaa.gov/help.html','雷达数据说明'],
 ['map-pin',site.name+' 入水前看哪里？',site.access+' '+site.caution,site.url,'海滩管理方'],
 ['waves','浮标浪高和岸边碎浪，应该看哪个？','先用浮标看海面背景，再看 NWS 海滩预报。有效浪高描述较大三分之一波浪的平均高度，仍有更大的单浪。岸边会受地形、浪向和水深影响。到场先在高处看几组浪，再向救生员确认进出水点。','https://www.ndbc.noaa.gov/faq/measdes.shtml','NDBC 浮标字段'],
 ['timer','为什么同样的浪高，体验可能差很多？','主导周期指能量最集中的波浪周期。浪组间的平静会让人低估下一组浪。看周期和来向，也要核对当天预报里的浪组峰值，别根据单个数字决定下水。',report(),'NWS 区域预报'],
 ['life-buoy','有离岸流预警怎么办？','有高风险预报时留在岸上。岸边看起来平静的缺口也可能是离岸流。游泳时若被卷离岸边，不要逆流硬游。保持漂浮、挥手呼救，有能力时沿平行海岸方向游离水流。','https://www.weather.gov/safety/ripcurrent-faqs','NWS 离岸流指南'],
 ['droplet','下过雨还能下水吗？','雨水会把污染物带到海里，排水口和河口附近尤其需要留意。橙县提醒，雨后细菌升高可能持续至少 72 小时。不要把时间到了当成开放通知，出门前查所在县公告和现场标志。',water[site.county],'本县水质公告'],
 ['eye','怎么确认水下能见度？','水色、浮标浪高和水下能见度不能直接换算。询问同一海湾刚出水的潜友或当地救生员，记下时间、深度和水平能见度。与潜伴事先说好失散响应，条件不符就取消。',site.id==='shaws'?shawsReport:site.url,site.id==='shaws'?'潜店报告 · 先看日期':'当地海滩信息'],
 ['waves-arrow-up','高潮和低潮能告诉我什么？','MLLW 是当地平均较低低潮面。预测潮位不等于潜水深度，也不能据此判断平潮或流速。想好返程时礁石、台阶和备用出口是否仍可用。','https://tidesandcurrents.noaa.gov/','NOAA 潮汐'],
 ['clipboard-check','跟潜伴需要互相确认什么？','水肺潜水前按受训流程互检装备，商定路线、折返条件、失散程序和岸上联络。自由潜也要有经过训练、专注监护的潜伴。把取消行程当作随时可选的决定。',buddy,'DAN 潜伴互检'],
 ['fish','查鱼种之前，先查什么？',restriction(site)+' 按入水点、游动路线和出水点逐段核对边界，再查证件、季节、渔法、尺寸与合计限额。',boundary,'CDFW 官方地图']
 ];
 return `<div class="wrap inside">${heading('潜水知识','南加州岸潜常见问题 · 按现场环境和自身训练作决定')}<div class="safetyLinks"><a href="tel:911">急救 911</a><a href="tel:+19196849111">DAN +1 919 684 9111</a><button class="text" data-do="license">渔证与报告卡</button><button class="text" data-go="plan">装备清单</button><button class="text" data-go="gas">用气计划</button></div><div class="lessons">${sections.map(([i,t,p,u,l])=>`<article class="panel"><h2>${icon(i,23)}${t}</h2><p>${p}</p>${link(u,l)}</article>`).join('')}</div></div>`;
}
const modal=$('#modal');
function show(t,body){
 modal.innerHTML=`<div class="panelHead"><h2 id="dTitle">${t}</h2><button class="close" data-do="close" aria-label="关闭">${icon('x',22)}</button></div><div class="body">${body}</div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function sources(){
 data=clean(data);
 const b=data?.buoy,t=data?.tide,w=data?.weather,m=data?.marine,sf=data?.surf;
 show('数据来源与时效',`<b>${site.name} · 加州当地时间</b><p>${data?'上次请求 '+date(data.time)+' '+clock(data.time)+' PT。页面每 5 分钟请求更新，各数据源独立缓存。':'当前未取得数据。请检查网络并重试。'}</p>
 <p translate="no">${bi('实测和实报按观察时间计，公告预报按发布时间计。模型只提供适用时段时，标记显示本站获取时间。琥珀色提示数据较早，例如浮标已满 1 小时或风速预报已获取 20 分钟。','Readings and reports use observation time. Bulletins use issue time. For models without issue times we show when KelpDive fetched the data. Amber marks older data, e.g. buoy readings at least 1 hour old or wind forecasts fetched 20 minutes ago or earlier.')}</p>
 ${kf.list(data)}
 <h4>${link(b?.url||'https://www.ndbc.noaa.gov/','NOAA NDBC · 浮标实测')}</h4><p>${b?b.name+' #'+b.id+' · 距潜点 '+dist(b.km,1)+' · '+date(b.time)+' '+clock(b.time):'暂无两小时内的有效观测'}。浪高、主导周期、来向和水温来自同一参考浮标，不能代表入水点。缓存 5 分钟。</p>
 <h4>${link(report(),'NWS · 海滩分区预报')}</h4><p>${county[site.county]} · ${sf?date(sf.time)+' '+clock(sf.time)+' 发布':'当前时段缺报'}。区域碎浪与离岸流风险需结合现场判断。缓存 10 分钟。</p>
 <h4>${link(t?.url||data?.tideStation?.url||'https://tidesandcurrents.noaa.gov/','NOAA CO-OPS · 潮汐预测')}</h4><p>${t?t.name+' #'+t.id+' · 距潜点 '+dist(t.km,1):data?.tideStation?data.tideStation.name+' · '+bi('潮汐接口未响应，请点上方链接核对。','Tide feed unavailable. Check the official link above.'):'暂无预测'}。基准 MLLW，当前潮位按小时预测线性插值。高低潮时刻单独获取，风暴增水可能导致实际偏差。缓存 12 小时。${t?.cached?'正在使用 2026-12-31 获取的同站 NOAA 潮位预报存档，仅限覆盖期内。':''}</p>
 <h4>${link('https://open-meteo.com/','Open-Meteo · 气象与海浪模型')}</h4><p>${w?'NOAA/NCEP 气温及风 · '+clock(w.current.time)+' · 网格点距潜点 '+dist(w.km,1):'气象模型暂无数据'}。缓存 10 分钟。 ${m?'ECMWF WAM 海浪 · 网格点距潜点 '+dist(m.km,1):'海浪模型暂无数据'}。缓存 15 分钟。曲线的周期为峰值周期。</p>
 <p>© Open-Meteo · NOAA/NCEP · ECMWF，已整理和换算，${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}。免费接口限非商业使用。</p>
 <h4>Laguna Beach 现场信息</h4><p>${link(shawsReport,'Beach Cities Scuba')} 提供 Shaw’s Cove 潜店观察，先看报告日期和时间，不能套用到其他海湾。本站未接入水下能见度传感器。另可对照 ${link(lagunaWeather,'市政海况')} 与 ${link('https://ocbeachinfo.com/','橙县水质公告')}。</p>
 <h4>洋流和涌浪</h4><p>${link('https://hfradar.ndbc.noaa.gov/','NOAA NDBC 高频雷达')} 约 6 km 网格、上层约 2.4 m。动画仅表示测点间局部流向和相对速度，不是漂移路线。涌浪由 ${link('https://open-meteo.com/en/docs/marine-weather-api','Météo-France 海浪模型')} 单独提供，位置和分辨率不同于 ECMWF 总浪模型。</p>
 <h4>当地规则与地图</h4><p>渔规核查于 2027-01-01，未自动同步。请核实 ${link(south,'CDFW 南区通告')} 和 ${link(boundary,'法定边界')}。点位为海滩大致位置，距 Laguna Hills 市区为估算直线距离。地图 © OpenStreetMap 贡献者。首页海底地形来自 Mapzen Terrain Tiles，非导航用途。</p>
 <p>物种图像署名见图鉴。界面使用 ${link('assets/lucide-static-LICENSE.txt','Lucide')}、${link('assets/manrope-LICENSE.txt','Manrope')} 和 ${link('assets/leaflet-LICENSE.txt','Leaflet')}。</p>`);
}
function action(key){
 switch(key){
 case 'close':modal.close();break;
 case 'sources':sources();break;
 case 'reload':load();break;
 case 'choose':
  show('切换潜点',`<input type="search" id="search" placeholder="搜索潜点或城市" aria-label="搜索潜点或城市"><small>距${locationOrigin().name}的直线距离</small><div id="options"></div><button class="text" data-go="map">在地图中查看 ${icon('arrow-right',16)}</button>`);
  $('#search').oninput=e=>{let q=e.target.value.toLowerCase().replace(/['’ ]/g,'');$('#options').innerHTML=siteRows(SITES.filter(s=>(s.name+s.city+county[s.county]).toLowerCase().replace(/['’ ]/g,'').includes(q)).sort((a,b)=>Number(favorites.includes(b.id))-Number(favorites.includes(a.id))||distance(a)-distance(b)))};
  $('#search').dispatchEvent(new Event('input'));break;
 case 'surf':{
  let sf=clean(data)?.surf;
  show('海滩预报 · '+county[site.county],`<p>以下为 NWS 区域预报原文摘录，英尺为原始单位。预警可能随时变化，出发前请核对最新公告。</p>${sf?`<h4>${date(sf.time)} ${clock(sf.time)} PT 发布</h4><p>碎浪 · ${esc(sf.height)}<br>离岸流风险 · ${esc(sf.risk)}<br>雷暴可能性 · ${esc(sf.storm||'待确认')}</p>${(sf.notes||[]).map(v=>'<p>'+esc(v)+'</p>').join('')}`:'<p>当前区域数据不可用。请直接查官方预报。</p>'}${link(report(),'NWS 最新分区预报')}<p>${link(water[site.county],'本县水质与海滩关闭')}</p>`);break}
 case 'details':if(matchMedia('(max-width:700px)').matches&&atlasItem(site.id)){guideDetail(atlasItem(site.id));break}show(site.name,`${badge(site)}<p>${site.city} · ${site.terrain}</p><h4>到达与停车</h4><p>${site.access}</p><h4>现场留意</h4><p>${site.caution}</p><p>${restriction(site)}</p><div class="links">${link(route(site),'驾车导航')}${link(site.url,'海滩管理方')}${link(mpa(site),'核实保护区')}</div>`);break;
 case 'license':show('渔证与报告卡',`<p>年满 16 岁的休闲潜水捕捞者通常须有有效渔证。Point Arguello 以南海域还要核对 Ocean Enhancement Validation，一日或两日渔证可豁免该签注。</p><p>捕刺龙虾人人都需要当季报告卡，包括未满 16 岁者。2026–27 季最迟应在 2027 年 4 月 30 日报告，零渔获或未出行也要报。</p><p>日捕与持有限额不可相加。还有合计限额和地方限制。核查时间为 2027-01-01。</p>${link(CDFW+'Licensing/Fishing','CDFW 证件')}&nbsp; ${link(CDFW+'Conservation/Marine/Invertebrates/Lobster','龙虾专页')}`);break;
 }
}
function unitButtons(){
 $$('[data-unit]').forEach(b=>{const on=(b.dataset.unit==='m')===metric;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
}
function rankTabsWrap(){return `<div class="wrap n20tabs">${rankTabs()}</div>`}
function render(){
 leaveCams();
 kdField.leave();stopIntro?.();kdWeekend.reset();visClear();cleanCoast();invalidateBrief();clearRanking();
 field?.remove();field=null;map?.remove();map=null;
 page=location.hash.slice(1)||'welcome';if(page.startsWith('buddy/'))page='buddy';if(page.startsWith('calendar/'))page='calendar';document.body.classList.toggle('kdLanding',page==='welcome');document.documentElement.classList.remove('kdOpening');if(!['welcome',...Object.keys(routes),'species','learn','plan','gas','rank','rescue','field','boat','buddy','calendar','locker','me','compare'].includes(page))page='home';
 $('nav').innerHTML=kdNav.main();
 unitButtons();
 $('#app').innerHTML=kdNav.sub()+(['learn','fish','species','calendar'].includes(page)?referenceNav():'')+({welcome,compare:()=>rankTabsWrap()+kdCompare.html(),me:kdNav.me,calendar:()=>kdCalendar.html(),locker:()=>kdLocker.html(),about:aboutPage,home,surf:surfPage,community:bulletinPage,live:camHTML,map:catalogPage,species:speciesIndex,fish:fishPage,learn:learnPage,rank:rankPage,plan:tripPage,field:kdField.page,rescue:kdField.page,boat:kdField.page,buddy:kdField.page,gas:gasPage,gear:gearPage,journal:journalPage})[page]();
 kdNav.mount();kdField.mount();if(page==='welcome')mountIntro();
 if(page==='home'){window.kdDashboard21?.mount();initOcean();mountShore();visHome();kdWeekend.loadRadar();update();loadBulletin();fetchStations()}if(page==='surf'){mountSurf();mountShore()}if(page==='community')mountBulletin();if(page==='live')mountCams();if(page==='gear')initGear();if(page==='map')mountShore();guideMount();if(page==='plan')makeBrief();if(page==='rank')startRanking();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.do)action(d.do);
 if(d.locate!==undefined)locate();
 if(d.clearGeo!==undefined){originPoint=null;render()}
 if(d.map==='hour')$('#hourlyPane')?.scrollIntoView({behavior:'smooth'});
 if(d.map==='market')openMarket();
 if(d.go){modal.close();if(d.go==='plan'&&page==='home'&&trip.id!==site.id){setTrip(atlasItem(site.id));scrollTo(0,0);return}location.hash=d.go;scrollTo(0,0)}
 if(d.unit){metric=d.unit==='m';save('metric',metric);if(page==='live'){unitButtons();refreshCamUnits()}else render()}
 if(d.site)select(d.site);
 if(d.fav){favorites=favorites.includes(d.fav)?favorites.filter(s=>s!==d.fav):[...favorites,d.fav];save('favorites',favorites);
  if((page==='map'||page==='me')&&!modal.open)render();else $$('[data-fav="'+d.fav+'"]').forEach(el=>el.outerHTML=fav(ATLAS.find(s=>s.id===d.fav)||SITES.find(s=>s.id===d.fav)))}
 if(d.day){offset=+d.day;chart()}
 if(d.series){series=d.series;chart()}
 if(d.region){region=d.region;render()}
 if(d.fish)fishDetail(FISH.find(f=>f.id===d.fish));
 if(d.mode){mode=d.mode;save('mode',mode);render()}
});
modal.addEventListener("close",cleanComposer);
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
window.onhashchange=()=>{modal.close();render();if(page==='home'&&!loading&&!isFresh(data?.time,5/60))load();scrollTo(0,0)};
let resize;window.onresize=()=>{clearTimeout(resize);resize=setTimeout(chart,100)};
if(location.hash==='#rank')kdWeekend.restore();
$$('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon,18));render();if(page==='home')load();
setInterval(()=>{if(!document.hidden&&!loading&&page==='home')load()},300000);
setInterval(()=>{if(!document.hidden&&data&&(!isFresh(data.time,.5)||data.buoy&&!isFresh(data.buoy.time,2)||data.weather&&!isFresh(data.weather.current.time,1)))update()},30000);
document.onvisibilitychange=()=>{if(page==='home'&&!document.hidden&&!loading&&(!data||!isFresh(data.time,5/60)))load()};
