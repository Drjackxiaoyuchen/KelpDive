'use strict';
// County markers refer to monitoring locations. No match is not a water-quality reading.
const coastLens=(()=>{
 const countyURL='https://ocbeachinfo.com/';
 const labels={
  closure:['水域关闭','Closure'],warning:['细菌警告','Bacteria warning'],advisory:['水质提示','Advisory'],
  rain:['雨后提示','Rain advisory'],uncertain:['核实范围','Check boundaries'],
  clear:['未匹配到公告','No notice matched'],unknown:['暂无核实','Unverified']
 };
 const demandText={limited:['较低','Lower'],moderate:['中等','Moderate'],advanced:['较高','Higher'],unknown:['资料不足','Unrated']};
 const title=s=>bi(...s);
 const profileKey='shorePreferences';
 function preferences(){
  const p=get(profileKey,{});
  return {skill:['limited','moderate'].includes(p?.skill)?p.skill:'any',avoid:p?.avoid===true}
 }
 function profile(){
  const {skill,avoid}=preferences();
  const options=[['any','不限难度','No limit'],['limited','初次岸潜 · 仅较低难度','New to shore dives · lower only'],['moderate','有岸潜经验 · 最高中等','Some experience · up to moderate']];
  return `<div class="slProfile" translate="no">
   <label>${icon('sliders-horizontal',15)}${bi('岸潜偏好','Shore dive preferences')}
    <select id="slSkill">${options.map(([v,z,e])=>`<option value="${v}" ${v===skill?'selected':''}>${bi(z,e)}</option>`).join('')}</select>
   </label><button id="slSteps" aria-pressed="${avoid}">${icon(avoid?'check':'route',15)}${bi('避开楼梯','Avoid stairs')}</button>
   <small>${bi('仅存本机 · 未核实的条件需复核','On this device · Unconfirmed access needs review')}</small></div>`
 }
 function setProfile(steps){
  save(profileKey,{skill:$('#slSkill').value,avoid:steps?!preferences().avoid:preferences().avoid})
 }
 function quality(a,cache){
  if(gRegion(a)!=='oc'||a.access==='boat'||a.access==='view')return null;
  const feed=cache?.water,spot=feed?.spots?.[a.id],age=Date.now()-Date.parse(feed?.checkedAt);
  if(!feed?.ok||!(age>=-60000&&age<600000)||!spot||!Object.hasOwn(labels,spot.status))return {status:'unknown'};
  const status=spot.match!=='exact'&&['closure','warning','advisory'].includes(spot.status)?'uncertain':spot.status;
  return {...spot,status,checkedAt:feed.checkedAt}
 }
 function waterText(q){
  if(q.status==='uncertain'&&['closure','warning','advisory'].includes(q.notice))return bi('邻站','Nearby · ')+title(labels[q.notice])+bi(' · 核实范围',' · Check boundaries');
  return (q.match==='nearby'?bi('邻站 · ','Nearby · '):'')+title(labels[q.status])
 }
 function waterBadge(q){
  return q?`<a translate="no" class="slWater sl-${q.status}" href="${countyURL}" target="_blank" rel="noopener noreferrer">${icon('droplet',15)}OC · ${waterText(q)}${icon('arrow-up-right',12)}</a>`:''
 }
 function difficulty(a){
  const rating=KD_COVES[a.id]?.demand;
  return rating||({warrior:'advanced',experienced:'moderate',beginner:'limited'})[a.diff]||'unknown'
 }
 function fit(a,surf){
  if(a.access!=='shore'&&!surf)return [];
  const p=preferences(),d=difficulty(a),steps=KD_COVES[a.id]?.steps,items=[];
  if(!surf&&p.skill!=='any'){
   if(d==='unknown')items.push(bi('尚未核实岸潜难度。','Shore difficulty unverified.'));
   else if(d==='advanced'||p.skill==='limited'&&d==='moderate')items.push(bi('超出所选岸潜难度。','Above your shore difficulty preference.'))
  }
  if(p.avoid&&steps!==false)items.push(steps?bi('常用入口有楼梯。','Usual access includes stairs.'):bi('无法确认免楼梯路线。','Step-free route unconfirmed.'));
  return items
 }
 function pair(d,ms){
  const x=d?.compare,age=Date.now()-Date.parse(x?.fetchedAt);
  if(!num(ms)||!Array.isArray(x?.hourly)||!(age>=-60000&&age<3600000))return null;
  const v=x.hourly.find(h=>Date.parse(h.time)===ms);
  if(!v||![v.a,v.b].every(n=>num(n)&&n>=0))return null;
  return {...v,ms,delta:Math.abs(v.a-v.b)}
 }
 function spread(d,r,surf){
  if(!r)return null;
  const rows=[0,1,2].map(i=>pair(d,r.ms+i*3600000)).filter(Boolean);
  if(!rows.length)return null;
  const limit=surf?1.8:1,peak=rows.reduce((x,y)=>x.delta>=y.delta?x:y);
  const bothHigh=rows.some(v=>Math.min(v.a,v.b)>=limit);
  const above=rows.some(v=>Math.max(v.a,v.b)>=limit);
  const caution=bothHigh?bi('两套浪高预报均达到筛选值，需复核。','Both wave forecasts reach the screening limit. Review conditions.')
   :above?bi('两套浪高预报分处筛选值两侧，需复核。','Wave forecasts straddle the screening limit. Review conditions.')
   :peak.delta>=.5-1e-8?bi('同一时段浪高预报相差至少 0.5 米，需复核。','Wave models differ by at least 0.5 m. Review conditions.'):'';
  return {rows,peak,caution}
 }
 function assess(pack,r,surf,hold,review){
  const {a,cache,d}=pack,q=quality(a,cache);
  if(q&&q.status!=='clear'){
   const reason=bi('橙县水质','OC water')+' · '+waterText(q);
   if(q.status==='closure')hold.push(reason+bi('。恢复开放前请改期。',' · Postpone until reopening is confirmed.'));
   else review.push(reason+bi('。核对公告范围与开放状态。',' · Verify boundaries and access.'))
  }
  review.push(...fit(a,surf));
  const m=spread(d,r,surf);
  if(m?.caution)review.push(m.caution)
 }
 function waterDetail(q){
  if(!q)return '';
  const place=q.name?esc(q.name)+' · ':'';
  return `<div class="slCounty">${waterBadge(q)}<div>${place}${q.match==='nearby'?bi('邻近测站，范围请查县地图。','Nearby station. Check county map boundaries.'):q.status==='unknown'?bi('未取得近期对应公告，出发前请查县地图。','Recent local notice unavailable. Check county map.'):bi('当前公告，不预测未来水质。','Current notice only. Check again before going.')}
  ${q.checkedAt?kf.tag('notice','OC Beachinfo',q.checkedAt,10):''}</div></div>`
 }
 function area(a){
  const c=KD_COVES[a.id];if(!c)return '';
  return `<div class="slTerrain">
  ${[['waves','环境','Terrain',c.zone],['route','出入水','Access',c.entry],['wind','暴露与风险','Exposure',c.exposure]].map(([i,z,e,p])=>`<div><b>${icon(i,15)}${bi(z,e)}</b>${esc(title(p))}</div>`).join('')}
  </div><div class="slRefs">${bi('难度仅按常见地形估计，出入口以现场为准。','Difficulty reflects typical terrain. Recheck access on arrival.')} ${bi('现场资料','Site sources')} · ${c.urls.map((url,i)=>link(url,(i+1)+' '+esc(new URL(url).hostname.replace('www.','')))).join(' ')}</div>`
 }
 function chart(d,m){
  if(!m)return `<p class="slGap">${bi('暂无同一时刻的两套有效浪高预报。','No matched pair of recent wave forecasts for this time.')}</p>`;
  const [n1,n2]=d.compare.names;
  const high=Math.max(0.1,...m.rows.flatMap(v=>[v.a,v.b]));
  const bar=(v,i)=>`<span class="slVal"><i style="width:${v/high*100}%" class="slBar${i}"></i>${esc(pVal(v,'wave',2))}</span>`;
  return `${m.caution?`<b class="slCaution">${m.caution}</b>`:''}<div class="slChart">
    <b>PT</b><b>${esc(n1)}</b><b>${esc(n2)}</b><b>${bi('相差','Gap')}</b>
    ${m.rows.map(v=>`<time>${ptHour(v.ms)}</time>${bar(v.a,0)}${bar(v.b,1)}<strong>${pVal(v.delta,'wave',2)}</strong>`).join('')}
   </div>
   <div class="slRefs">${link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo')}${kf.tag('fc',bi('有效浪高','Significant wave height'),d.compare.fetchedAt,30)}
   ${bi('仅比较能配对的整点。区域格点不代表岸边碎浪。差值达到 0.5 m 或任一预报达到本站筛选值时提示复核，不能据此判断安全。','Matched hours only. Grid forecasts do not predict shore break. A gap of 0.5 m or either forecast reaching the site filter triggers review. Agreement cannot establish safety.')}</div>`
 }
 function panel(a,cache,d,r,surf=false){
  const q=quality(a,cache),c=KD_COVES[a.id],m=spread(d,r,surf);
  const name=m?bi('最大浪高差 ','Max wave gap ')+pVal(m.peak.delta,'wave',2)+(m.rows.length<3?bi(' · 部分',' · partial'):''):bi('双模型缺测','No model pair');
  const rating=c||a.access==='shore'?bi('难度 · ','Difficulty · ')+title(demandText[difficulty(a)]):'';
  const shared=d?.buoy?.id?'NDBC '+esc(d.buoy.id):'';
  return `<details class="slPanel" translate="no"><summary>
  ${q?`<span class="sl-${q.status}">${icon('droplet',15)}OC · ${waterText(q)}</span>`:''}
  <span class="${m?.caution?'sl-warning':''}">${icon('chart-no-axes-combined',15)}${name}</span>
  ${rating?`<span>${icon('route',15)}${rating}</span>`:''}${icon('chevron-down',15)}
  </summary><div class="slBody">
  <b class="slTitle">${esc(a.name)} · ${bi('海岸与数据','Coast & data')}</b>
  ${waterDetail(q)}
  ${area(a)}
  <b class="slTitle">${bi('逐时浪高对照','Hourly wave comparison')}${r?' · '+localDay(r.ms):''}</b>
  ${chart(d,m)}${kdWeekend.wind(a)}
  <div class="slRefs">${shared} ${d?.tide?.id?' · NOAA '+esc(d.tide.id):''} ${num(d?.marine?.km)?bi(' · 浪场格点距此 ',' · Wave grid offset ')+dist(d.marine.km,1):''}
  ${bi('邻近海湾可能共用浮标、潮站或预报格点。','Nearby coves can share buoys, tide stations or forecast cells.')}</div>
  </div></details>`
 }
 function renderBlock(target,a,cache,d,ms,surf=false){
  if(!target)return;
  const expanded=target.querySelector('details')?.open;
  target.innerHTML=panel(a,cache,d,{ms},surf);
  if(expanded)target.querySelector('details').open=true
 }
 return {profile,setProfile,fit,quality,waterText,waterBadge,spread,assess,panel,renderBlock}
})();
