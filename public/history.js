// Public, observation-independent forecast audit. No location permission needed.
const kdHistory=(()=>{
 const ids=['shaws','divers','crescent','woods','salt','crystal']
 const label=grade=>visLabel({grade})
 function link(id){
  return ids.includes(id)?`<button class="text" data-audit="${id}">${bi('查看本站预报复盘','See this site’s history')} ↗</button>`:''
 }
 document.addEventListener('click',e=>{
  const id=e.target.closest('[data-audit]')?.dataset.audit
  if(!ids.includes(id))return
  rspot=id;coastMode='accuracy'
  if(page==='community')render()
  else location.hash='community'
 })
 function badges(p){
  if(p.guest)return ''
  const tags=[]
  if(p.role==='shop')tags.push(bi('已核实潜店','Verified dive shop'))
  if(p.role==='guide')tags.push(bi('潜点资料贡献者','Site guide contributor'))
  if(p.regular)tags.push(bi('本地贡献者','Local contributor'))
  if(p.photos)tags.push(bi('现场摄影','Field photo'))
  let d
  try{d=JSON.parse(p.details)}catch{}
  if(d?.horizontal&&num(d.depth))tags.push(bi('海况观察 · 含深度','Observer · Depth noted'))
  return tags.length?`<div class="vaBadges">${tags.map(t=>`<span>${t}</span>`).join('')}</div>`:''
 }
 function html(){
  return `<section class="va" translate="no"><div class="vaTop"><div><small>ORANGE COUNTY　 /　 90 DAYS</small>
   <h2>${bi('水下能见度复盘','Underwater visibility history')}</h2>
   <p>${bi('近 90 天，逐点对照预报和潜友实报。','Compare forecasts with diver reports at each site over the past 90 days.')}</p></div>
   <button class="text" id="vaRefresh">${icon('refresh-cw',16)} ${bi('更新','Refresh')}</button></div>
   <div id="vaResults" aria-live="polite"></div>
   <details><summary>${bi('样本怎么算？哪些实报会用到？','How do we count and match observations?')}</summary>
    <p>${bi('KelpDive · oc-vis-1。每 6 小时定时采集，查询行程也会触发。每 3 小时最多保存一版未来 36 小时的估计，保留 180 天。缺少光学、浪高或降水资料时可能断档，不事后补算。','KelpDive · oc-vis-1. Scheduled every six hours and on planning requests. One 36-hour outlook per three-hour cycle is retained for 180 days. Missing optical, rain or wave inputs may leave gaps. No backfilling.')}</p>
    <p>${bi('仅用登录用户公开的水肺、自由潜、浮潜和渔猎水平视距。游客、仅标县、隐藏和私人日志都不参与。按加州同日最近整点配对，最多相差 30 分钟。采用比该组首次观察和预报时刻都早至少 1 小时的最新存档。','Only public horizontal readings from signed-in scuba divers, freedivers, snorkelers and spearfishers. Excludes guests, county-only reports, hidden posts and private logs. We use the nearest hour on the same Pacific day (±30 min) and the latest forecast saved at least an hour before both that hour and the first observation.')}</p>
    <p>${bi('每人每点每小时只取首次观察，再取中位数。偏浑 < 3 米，一般 3 至不足 8 米，较清 ≥ 8 米。命中率是预报和实报同档的时段占比，至少 10 个时段才展示。高估指预报比实报更清。','First reading per person per site-hour, then the median. Murky < 3 m, mixed 3 to under 8 m, clearer ≥ 8 m. Agreement is the share of matching bands, displayed from 10 site-hours. Overestimates predict clearer water than reported.')}</p>
    <p>${bi('资料来自 Copernicus、天气与海浪模型和社区自报。深度、潮流和投稿偏差都可能影响结果，不代表水质或下水安全。','Sources include Copernicus, weather and wave models and community reports. Depth, currents and reporting bias can affect results. This does not establish water quality or safety.')}</p>
   </details></section>`
 }
 function slice(name,s){
  if(!s||s.n<10)return ''
  return `<p>${name} · ${s.n} ${bi('时段','hours')} · ${bi('高估','Over')} ${s.over} / ${bi('低估','Under')} ${s.under}</p>`
 }
 function card(s,data){
  const enough=s.n>=10
  const last=s.issued?shoreDate(s.issued):bi('等待首份存档','Awaiting first outlook')
  const fc=Number.isInteger(s.grade)?`<div class="vaFc">${bi('已存预报','Archived outlook')} · ${shoreDate(data.target)} ${visStamp({grade:s.grade})}</div>`:''
  return `<article class="rBox ${s.id===rspot?'vaHere':''}"><div class="rLine"><h3>${esc(port(s.id).name)}</h3><button class="text" data-reports-at="${s.id}">${bi('实报','Reports')} ↗</button></div>
   <small>${bi('最近存档','Latest save')} · ${last}</small>${fc}
   <div class="vaCount"><strong>${enough?Math.round(s.hit/s.n*100)+'%':s.n+' / 10'}</strong>
   <span>${enough?bi('同档率 · '+s.n+' 个时段','Agreement · '+s.n+' hours'):bi('可比时段 · 满 10 个显示同档率','Matched hours · 10 to show agreement')}</span></div>
   ${s.n?`<div class="vaBar"><i style="width:${s.hit/s.n*100}%"></i><i style="width:${s.over/s.n*100}%"></i></div>
   <div class="vaLegend"><span>${bi('同档','Matched')} ${s.hit}</span><span>${bi('高估','Over')} ${s.over}</span><span>${bi('低估','Under')} ${s.under}</span></div>
   ${slice(bi('26 小时降水 ≥ 1 mm','26 h rain ≥ 1 mm'),s.rain)}${slice(bi('午后 12–18 时','Noon–6 pm'),s.pm)}
   <details><summary>${bi('近期对照 · 预报 → 实报','Recent · forecast → report')}</summary>
   ${s.recent.map(r=>`<div class="rLine"><small>${shoreDate(r.target)}</small><b>${label(r.grade)} → ${label(r.actual)}</b></div>`).join('')}</details>`:
   `<p>${bi('暂无匹配。下水后可以补充观察时间、深度和水平视距。','No matches yet. After diving, add the time, depth and horizontal range.')}</p>`}
   <button class="vaAdd" data-compose="${s.id}">＋ ${bi('分享本站观察','Report here')}</button></article>`
 }
 async function mount(){
  const box=$('#vaResults'),refresh=$('#vaRefresh')
  if(!box||!refresh)return
  refresh.onclick=mount;refresh.disabled=true
  box.textContent=bi('正在核对存档…','Matching reports…')
  try{
   const res=await fetch('/api/visibility',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(!res.ok)throw Error()
   const data=await res.json()
   const sites=data.sites.filter(s=>ids.includes(s.id)).sort((a,b)=>Number(b.id===rspot)-Number(a.id===rspot))
   box.innerHTML=(data.truncated?bi('仅含最新 2,000 条符合条件的实报','Most recent 2,000 eligible reports only'):'')+`<div class="vaGrid">${sites.map(s=>card(s,data)).join('')}</div>`
  }catch{box.textContent=bi('暂时无法读取存档，请点击更新重试。','Archive unavailable. Tap Refresh to retry.')}
  finally{refresh.disabled=false}
 }
 return {html,mount,link,badges}
})()
