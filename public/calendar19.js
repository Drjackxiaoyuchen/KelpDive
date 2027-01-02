'use strict';
window.kdCalendar=(()=>{
 // Source: iNaturalist contributors. See scripts/calendar19.mjs for the reproducible snapshot.
 // Counts are January through December across years. Each site is queried separately.
 const retrieved='2027-01-01';
 const taxa={sp44:53693,sp22:108547,sp18:1439813,sp106:47638,sp65:105388,sp66:81963,sp19:61371,sp68:102710,sp28:153981,sp59:117572};
 const historyCounts={
  shaws:{"sp44":[3,2,14,0,1,2,1,4,4,3,5,15],"sp22":[0,1,14,0,0,1,0,2,11,3,3,8],"sp18":[0,0,0,0,0,0,0,0,0,0,0,0],"sp106":[0,0,0,0,0,2,0,0,0,0,0,0],"sp65":[0,0,1,0,0,0,1,0,3,0,1,1],"sp66":[0,0,0,2,0,3,1,1,6,3,5,11],"sp19":[2,1,12,1,0,0,0,0,4,0,2,2],"sp68":[0,0,0,0,1,1,0,1,0,0,1,2],"sp28":[1,0,0,0,0,0,0,0,0,0,0,0],"sp59":[0,0,0,0,0,0,0,0,0,0,0,0]},
  divers:{"sp44":[0,1,0,2,1,0,0,2,1,0,3,20],"sp22":[0,0,2,5,0,0,0,2,1,0,8,15],"sp18":[0,0,0,0,0,0,0,0,0,0,0,0],"sp106":[0,0,0,0,0,0,0,0,0,0,0,0],"sp65":[0,0,0,0,0,0,0,0,0,0,1,1],"sp66":[1,0,0,0,0,1,1,0,0,0,3,3],"sp19":[0,1,0,3,0,1,1,0,0,0,0,1],"sp68":[0,0,0,0,0,0,0,0,0,0,0,0],"sp28":[0,0,0,0,0,0,0,0,0,0,0,0],"sp59":[0,0,0,0,0,0,0,0,0,0,0,0]},
  crescent:{"sp44":[0,0,0,0,0,0,0,0,0,0,0,0],"sp22":[0,0,0,0,0,0,0,1,0,0,0,0],"sp18":[0,0,0,0,0,0,0,0,0,0,0,0],"sp106":[0,0,0,0,0,0,0,0,0,0,0,0],"sp65":[0,0,0,0,0,0,0,0,0,0,0,0],"sp66":[1,0,1,0,0,1,0,0,3,0,0,1],"sp19":[0,0,0,0,0,0,0,0,0,0,0,2],"sp68":[0,0,0,0,0,0,0,1,0,0,0,0],"sp28":[0,0,0,0,0,0,0,0,0,0,0,0],"sp59":[0,0,0,0,0,0,0,0,0,0,0,0]},
  woods:{"sp44":[0,0,0,0,0,6,0,0,0,0,2,0],"sp22":[0,0,1,0,0,7,1,0,0,0,4,0],"sp18":[0,0,0,0,0,0,0,0,0,0,0,0],"sp106":[0,0,0,0,0,0,0,0,0,0,0,0],"sp65":[0,0,0,0,0,0,0,0,0,0,1,0],"sp66":[1,0,0,0,0,0,0,0,0,0,2,0],"sp19":[0,0,1,0,0,3,0,4,0,0,1,0],"sp68":[0,0,0,0,0,0,0,0,0,0,0,0],"sp28":[0,0,0,0,0,0,0,0,0,0,0,0],"sp59":[0,0,0,0,0,0,0,0,0,0,0,0]},
  salt:{"sp44":[0,0,0,0,0,0,0,0,0,0,0,0],"sp22":[0,0,0,0,0,0,0,0,0,0,0,0],"sp18":[0,0,0,0,0,0,0,0,0,0,0,0],"sp106":[0,0,0,0,0,0,0,0,0,0,0,0],"sp65":[0,0,0,0,0,0,0,0,0,0,0,0],"sp66":[0,0,0,0,0,0,0,0,0,0,0,0],"sp19":[0,0,0,0,0,2,1,0,1,0,0,2],"sp68":[0,0,0,0,0,0,0,0,0,0,0,0],"sp28":[0,0,0,0,1,0,0,0,0,0,0,0],"sp59":[0,0,1,0,0,0,0,0,0,0,0,0]},
  crystal:{"sp44":[0,0,0,0,0,0,0,0,0,0,0,0],"sp22":[0,0,0,0,0,0,0,0,0,0,0,0],"sp18":[0,0,0,0,0,0,0,0,0,0,0,0],"sp106":[0,0,0,0,0,0,0,1,0,0,0,0],"sp65":[0,0,0,0,0,0,0,0,0,0,0,0],"sp66":[0,0,0,1,0,3,0,3,1,0,4,0],"sp19":[4,0,1,3,0,4,2,1,1,0,1,10],"sp68":[0,0,0,0,0,0,0,0,0,0,0,0],"sp28":[0,0,0,0,0,0,0,0,0,0,0,0],"sp59":[0,0,0,0,1,0,0,0,0,0,0,0]}
 };
 const aq='https://www.aquariumofpacific.org/', ca='https://marinespecies.wildlife.ca.gov/';
 const profiles=[
  ['sp44',3,7,'3–7 月雄鱼在礁石上照料红藻巢。留出护巢空间。','Mar–Jul · Males tend red algal nests on reefs. Give them room.',aq+'reportcard/info/garibaldi'],
  ['sp22',6,8,'6–8 月繁殖期，巨藻林周围可能有鱼群聚集。','Jun–Aug · Watch for summer spawning groups around kelp beds.',aq+'reportcard/info/kelp_bass'],
  ['sp18',6,8,'6–8 月留意雄鱼守护的繁殖领地，傍晚雌鱼会来访。','Jun–Aug · Females may visit male spawning territories in the evening.',aq+'onlinelearningcenter/species/california_sheephead'],
  ['sp106',10,3,'10 月至次年 3 月产卵，1 月为高峰。留意礁石和藻床。','Oct–Mar · Spawning peaks in January. Look along reefs and kelp beds.',ca+'cabezon/'],
  ['sp65',7,10,'7–10 月通常在水层中产卵。南加州全年都可能看到。','Jul–Oct · Spawning in the water column. Present year-round off SoCal.',aq+'onlinelearningcenter/species/halfmoon'],
  ['sp66',4,6,'4–6 月曾记录到成熟鱼卵。繁殖时会在浅水聚群。','Apr–Jun · Mature eggs have been recorded. Spawning schools gather in shallows.',ca+'opaleye/'],
  ['sp19',6,11,'夏秋多在浅礁活动，冬季风浪到来时可能移往深处。','Summer–fall · Often on shallow reefs before winter swells push them deeper.',ca+'california-spiny-lobster/the-species/'],
  ['sp68',2,4,'2–4 月产卵。螺旋形卵鞘请留在原处。','Feb–Apr · Egg laying. Leave the spiral-shaped cases where you find them.','https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/horn-shark/'],
  ['sp28',10,5,'南加州产卵期通常从 10 月延续至次年 4 月或 5 月。','Southern California spawning typically runs from October into April or May.','https://www.fisheries.noaa.gov/species/california-market-squid'],
  ['sp59',3,8,'3–8 月的部分夜晚会在高潮后上沙滩产卵，留在远处观察。','Mar–Aug · On certain nights after high tide they spawn on sand. Watch from a distance.','https://wildlife.ca.gov/Fishing/Ocean/Grunion']
 ];
 const month=t=>Number(new Intl.DateTimeFormat('en-US',{month:'numeric',timeZone:'America/Los_Angeles'}).format(t));
 const months=m=>bi(m+' 月','Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m-1]);
 const area=id=>Object.hasOwn(historyCounts,id);
 const spot=id=>SITES.find(s=>s.id===id);
 let selected,when,publicReports,token=0;
 function html(){
  const key=location.hash.split('/')[1];
  selected=area(key)?key:area(site.id)?site.id:'shaws';
  when=month(Date.now());
  publicReports=null;
  return `<section id="kdCal19" class="wrap inside" translate="no">
   <div class="cal19head"><div><small>ORANGE COUNTY · 06</small><h1>${bi('海洋生物日历','Marine life calendar')}</h1></div>
    <label>${bi('观察地点','Observation area')}<select id="cal19spot">${Object.keys(historyCounts).map(id=>`<option value="${id}" ${id===selected?'selected':''}>${esc(spot(id).name)}</option>`).join('')}</select></label>
   </div>
   <div class="cal19band"><div class="cal19label"><strong>${bi('历年同月观察记录','Observations by month')}</strong> <span>iNaturalist · 2021–2026</span></div>
    <div class="cal19months" role="group" aria-label="${bi('月份与记录数','Month and record count')}"></div>
    <details><summary>${bi('10 个物种 · 附近 200 米 · 统计口径','10 species · Within 200 m · How we count')}</summary>
     <p>${bi('来源为 iNaturalist 贡献者。各点以图钉为中心，按观察月份汇总六年内公开位置的研究级记录。相邻范围可能重叠。零记录不代表没有生物。观察者人数、能见度和位置误差都会影响数量，不能换算遇见概率。','Source: iNaturalist contributors. Monthly totals pool six years of research-grade observations with open locations around each pin. Circles can overlap. Counts depend on observer effort, visibility and location accuracy. Zero records do not establish absence or predict your odds.')}</p>
     <p>${bi('快照日期','Snapshot')} · ${retrieved} · ${bi('物种卡片链接可查原始筛选，后续鉴定可能改变数量。','Species links reopen the filters. Later identifications can change totals.')}</p>
    </details></div>
   <div class="cal19tools"></div><div id="cal19reports" aria-live="polite"></div>
   <div id="cal19cards"></div></section>`
 }
 function cards(root){
  const p=spot(selected),counts=historyCounts[selected];
  const totals=counts.sp44.map((_,i)=>Object.values(counts).reduce((n,series)=>n+series[i],0));
  const max=Math.max(1,...totals);
  const row=root.querySelector('.cal19months');
  if(!row.children.length)row.innerHTML=totals.map((n,i)=>`<button data-cal19-month="${i+1}"><span>${months(i+1)}</span><strong></strong><i></i></button>`).join('');
  Array.from(row.children).forEach((button,i)=>{
   button.setAttribute('aria-pressed',String(i+1===when));
   button.querySelector('strong').textContent=totals[i];
   button.querySelector('i').style.width=(100*totals[i]/max)+'%'
  });
  root.querySelector('.cal19tools').innerHTML=`<h2>${esc(p.name)} · ${months(when)}</h2><div>
   <button class="place" data-atlas="${p.id}">${bi('潜点详情','Site guide')}</button>
   <button class="primary" data-compose="${p.id}">${bi('分享实报','Share a report')}</button></div>`;
  const items=profiles.map(([id,start,end,zh,en,url])=>({
   id,source:url,caption:bi(zh,en),num:counts[id][when-1],
   season:start<=end?when>=start&&when<=end:when>=start||when<=end
  })).sort((a,b)=>b.num-a.num||Number(b.season)-Number(a.season));
  const card=({id,num,source,caption,season})=>{
   const s=SPECIES.find(r=>r.id===id),pic=FIELD_PHOTOS[id];
   const query=`https://www.inaturalist.org/observations?lat=${p.lat}&lng=${p.lon}&radius=0.2&quality_grade=research&d1=2021-01-01&d2=2026-12-31&geoprivacy=open&taxon_id=${taxa[id]}&month=${when}`;
   return `<article class="cal19card"><img loading="lazy" src="${esc(pic.file)}" alt="${esc(pic.title)}">
    <div><h3>${esc(bi(s.zh,s.en))}</h3><small>${esc(bi(s.en,s.zh))}</small>
    <div class="cal19meta">${link(query,num?bi(num+' 条记录',num+(num===1?' record':' records')):bi('同月暂无记录','No records this month'))}
    ${season?`<span>${bi('区域季节看点','Regional highlight')}</span>`:''}</div>
    <p>${caption}</p>
    ${link(source,bi('季节资料','Season source'))} · ${link(s.url,bi('物种图鉴','CDFW profile'))}
    <small class="cal19credit">${link(pic.url,esc(pic.credit)+(pic.photoId?' · iNaturalist #'+pic.photoId:''))} · ${link(pic.licenseUrl,esc(pic.license))}</small>
   </div></article>`
  };
  const extras=items.filter(x=>!x.num&&!x.season);
  root.querySelector('#cal19cards').innerHTML=`<p>${bi('先列附近有记录的物种，再列南加州当月生态看点。季节资料仅供观察，不表示采捕许可。配图可能裁切或摄于其他地区。','Local records first, followed by regional seasonal notes. These describe wildlife activity, not harvest rules. Photos may be cropped or taken elsewhere.')}</p>
   <div class="cal19list">${items.filter(x=>x.num||x.season).map(card).join('')}</div>
   ${extras.length?`<details><summary>${bi('其他物种','Other species')} · ${extras.length}</summary><div class="cal19list">${extras.map(card).join('')}</div></details>`:''}`
 }
 function reports(root){
  const panel=root.querySelector('#cal19reports');
  const rows=publicReports?.posts?.filter(p=>p.spot===selected&&!p.hidden&&Number.isFinite(p.observed)&&p.observed<=Date.now()&&month(p.observed)===when&&typeof p.fish==='string'&&p.fish.trim());
  const status=publicReports===null?bi('正在读取实报…','Checking reports…'):!rows?bi('社区暂时不可用','Community unavailable'):rows.length?bi(rows.length+' 条鱼讯',rows.length+' reports'):bi('暂无同月鱼讯','No matching reports');
  panel.innerHTML=`<div class="cal19label"><strong>KelpDive · ${status}</strong>
   <button class="text" data-reports-at="${selected}">${bi('查看社区','Community')}</button></div>
   <small>${bi('同点最近 100 条公开实报中，同月填写鱼讯的记录。可能含渔获，未经核实。','Same calendar month in the latest 100 public reports at this site. Unverified, may include catches.')}</small>
   ${rows?.slice(0,3).map(p=>`<p>${localDay(p.observed)} · ${esc(p.fish)}</p>`).join('')||''}`
 }
 async function read(root){
  const run=++token;
  publicReports=null;reports(root);
  try{
   const res=await fetch('/api/reports?spot='+selected,{cache:'no-store',signal:AbortSignal.timeout(12000)});
   const data=res.ok?await res.json():null;
   if(run!==token||!root.isConnected)return;
   publicReports=Array.isArray(data?.posts)?data:false
  }catch{if(run!==token||!root.isConnected)return;publicReports=false}
  reports(root)
 }
 function mount(){
  const root=document.querySelector('#kdCal19');
  root.querySelector('#cal19spot').onchange=e=>{
   if(!area(e.target.value))return;
   selected=e.target.value;
   history.replaceState(history.state,'','#calendar/'+selected);
   cards(root);read(root)
  };
  root.querySelector('.cal19months').onclick=e=>{
   const b=e.target.closest('button[data-cal19-month]');
   if(!b)return;
   when=Number(b.dataset.cal19Month);cards(root);reports(root)
  };
  cards(root);read(root)
 }
 return {html,mount};
})();
