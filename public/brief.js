'use strict';
const localDay=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);
const ptHour=ms=>new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ms);
let briefRun=0,briefCopy='',briefKey='';
const briefInputs=()=>JSON.stringify([trip,trip.type==='水肺'?gasSummary():null,get(progressKey(),[])]);
function invalidateBrief(){
 ++briefRun;briefCopy='';briefKey='';
 const out=$('#briefOut');if(out)out.innerHTML='';
 const btn=$('#briefMake');if(btn)btn.disabled=!candidates().includes(tripSite())
}
function briefPanel(ok){
 return `<div class="briefPanel"><h3>${bi('生成行前方案','Build a trip brief')}</h3>
 <p>${bi('按加州当地时间对照预报、关闭信息和同点实报。不会自动批准下水。','Compare your Pacific time with forecasts, closures and reports. Always make a separate on-site decision.')}</p>
 <label>${bi('计划到达 · PT','Arrival · PT')}<input type="time" data-triptext="at" value="${esc(trip.at||'')}"></label>
 <button class="primary" id="briefMake" ${ok?'':'disabled'}>${icon('clipboard-check',17)}${bi('生成方案并核对海况','Build brief & check conditions')}</button>
 <div id="briefOut" aria-live="polite"></div></div>`
}
function briefDateRows(d,a,when,at){
 const list=d?.weather?.hourly||[],waves=d?.marine?.hourly||[],tide=d?.tide?.hourly||[];
 const stamp=at.slice(0,2)+':00';
 const find=rows=>rows.filter(r=>localDay(time(r.time))===when&&ptHour(time(r.time))===stamp);
 const w=find(list),m=find(waves),t=find(tide);
 if(!a||a.access==='boat'||!at||[w,m,t].some(v=>v.length>1)||!(w.length||m.length||t.length))return null;
 const entry=(r,k,key,digits=1)=>num(r?.[k])?val(r[k],key,digits)+' '+units(key):'—';
 return {title:when+' · '+stamp+' PT',rows:[
 [bi('风 / 阵风','Wind / gust'),entry(w[0],'wind','wind')+' / '+entry(w[0],'gust','wind')],
 [bi('预报浪高','Forecast wave'),entry(m[0],'wave','wave')],
 [bi('涌浪 / 周期','Swell / period'),entry(m[0],'swell','wave')+' / '+entry(m[0],'swellPeriod','period')],
 [bi('预测潮位 MLLW','Tide MLLW'),entry(t[0],'height','height',2)] ]}
}
async function makeBrief(){
 const a=tripSite(),s=getLive(a.id),btn=$('#briefMake'),out=$('#briefOut');
 if(!candidates().includes(a)||!out)return;
 if(!trip.date||!trip.at){out.textContent=bi('请先选择日期与到达时间。','Select a date and arrival time.');return}
 const run=++briefRun,key=briefInputs();btn.disabled=true;
 briefCopy='';out.textContent=bi('正在核对潜点、海区和实报…','Checking forecasts, notices and reports…');
 const read=async path=>{try{const res=await fetch('/api/'+path,{signal:AbortSignal.timeout(13000),cache:'no-store'});if(res.ok)return await res.json()}catch{}};
 const [d,alerts,sea,posts,flow]=await Promise.all([s?oceanData(s).catch(()=>null):null,read('outlook'),a.access==='boat'?read('passage'):null,read('reports?spot='+encodeURIComponent(a.id)),s?read('currents'):null]);
 if(run!==briefRun||!out.isConnected||key!==briefInputs())return;
 btn.disabled=false;
 const now=Date.now(),when=trip.date,at=trip.at,same=localDay(now)===when,past=when<localDay(now)||(same&&at<ptHour(now));
 const cache={...alerts,seas:sea};
 if(!cache.regions?.[a.reg.toUpperCase()]&&d?.surf)cache.regions={...cache.regions,[a.reg.toUpperCase()]:d.surf};
 const [status,label,note,url,stamp]=gVerdict(a,cache);
 const readings=briefDateRows(d,a,when,at),problems=[];
 const latest=posts?.posts?.find(x=>x.spot===a.id&&!x.hidden&&num(x.visibility)&&localDay(x.observed)===localDay(now));
 const gas=trip.type==='水肺'?window.gasReview?.():null;
 if(past)problems.push(bi('到达时间已过。请重新选择。','Arrival has passed. Choose a new time.'));
 if(!same)problems.push(bi('今日通报不代表出行日的开放与风险。当天须重查。','Today’s notices do not cover your trip date. Check again on the day.'));
 if(status==='unknown')problems.push(bi('没有可用的区域预报。','Regional outlook unavailable.'));
 if(a.access==='boat')problems.push(bi('未核实航次和海上目标坐标，请向船方确认。','Confirm departure, destination and return conditions with the crew.'));
 else if(!readings||readings.rows.some(x=>x[1].includes('—')))problems.push(bi('该时段风浪或潮位数据不完整，请另查。','Incomplete wind, wave or tide coverage for this hour.'));
 if(!trip.buddy.trim())problems.push(bi('同行人未填写。','No buddy listed.'));
 if(trip.type!=='钩线'&&!latest)problems.push(bi('没有今日同一地点的水下能见度实报。','No underwater visibility report here today.'));
 if(trip.type==='钩线'||trip.purpose==='渔猎')problems.push(bi('逐项确认保护区、公告、目标物种、装备和渔证。','Verify boundary, closures, species, method and license.'));
 if(gas)problems.push(...gas.issues);
 const r=tripSummary();
 const nowRows=[];
 if(s){
  const f=flow?.frames?.at(-1);
  let point,km=Infinity;
  if(f&&isFresh(f.time,4))for(const q of f.points){
    const distKm=kmBetween(s,{lat:q[0],lon:q[1]});
    if(distKm<km){point=q;km=distKm}
  }
  if(point&&km<=40){
   const speed=Math.hypot(point[2],point[3])*1.94384;
   const bearing=Math.round((Math.atan2(point[2],point[3])*180/Math.PI+360)%360)%360;
   nowRows.push([bi('表层流 · 附近网格','Surface grid')+' · '+(flow.kind==='model'?bi('模型','Model'):'HF'),speed.toFixed(2)+' kn '+(speed?bi('向 ','toward ')+bearing+'°':'')+' · '+dist(km,1)+' · '+shoreDate(time(f.time))]);
  }else problems.push(bi('暂无近期附近表层流数据。','No recent surface current grid nearby.'));
  const b=d?.buoy;
  if(num(b?.wave)&&isFresh(b.time,2))nowRows.push(['NDBC #'+b.id,val(b.wave,'wave')+' '+units('wave')+' · '+dist(b.km,1)+' · '+shoreDate(time(b.time))]);
 }
 if(r.checked<r.total)problems.push(bi('未勾选行前项目 ','Outstanding checklist items ')+(r.total-r.checked));
 const warning=past||same&&status==='stop'||!!(trip.gas&&gas?.issues?.length);
 if(trip.type==='水肺'&&!trip.gas)problems.push(bi('当前未附气量试算。请核对个人与团队气源。','No gas worksheet attached. Review individual and team gas needs.'));
 if(trip.type==='水肺'&&trip.gas&&gas) dataRows.push([bi('用气试算','Gas worksheet'),gas.summary]);
 const title=warning?bi('暂停计划 · 先处理冲突','Hold · Resolve conflicts'):bi('待现场确认','On-site checks required');
 const port=guidePorts[a.reg];
 const destination=a.access==='boat'?(port?.[1]||bi('集合点待确认','Confirm boarding point')):(gAccess(a).address||a.address||a.name);
 const dataRows=[
 [bi('地点','Location'),a.name],[bi('到达','Arrival'),when+' · '+at+' PT'],
 [bi('配置','Setup'),[trip.type,trip.purpose,trip.level,trip.config].join(' · ')],
 [a.access==='boat'?bi('参考集合港','Example departure'):bi('入口','Access'),destination],
 [bi('停车 / 船方','Parking / charter'),gParkingLine(a)],
 [bi('今日现场实报','Today’s observation'),latest?val(latest.visibility,'height')+' '+units('height')+' · '+shoreDate(latest.observed):'—']];
 const issueDate=gAge(stamp),checked=shoreDate(now);
 const liveLabel=bi('当前区域与开放信息','Current notices');
 const advisory=label+' · '+note+' '+issueDate;
 const safety=bi('到场后核对警旗、水质、退路和潜伴。出发前重新查询。','Check flags, water quality, exits and buddy readiness on site. Refresh before leaving.');
 const block=(rows)=>`<dl>${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
 out.innerHTML=`<div class="briefSheet"><h3 class="${warning?'bad':''}">${esc(title)}</h3><small>${bi('查询于','Checked')} ${checked}</small>
 ${block(dataRows)}${nowRows.length?`<h4>${bi("近期海况 · 不代表到达时刻","Recent data · Not arrival forecast")}</h4>${block(nowRows)}`:""}<h4>${liveLabel}</h4><p>${esc(advisory)} ${url?link(url,bi('查看来源','Source')):''}</p>
 ${readings?`<h4>${readings.title} · ${bi('整点模型与潮站','Hourly forecast & tide station')}</h4>${block(readings.rows)}`:''}
 <h4>${bi('待处理事项','Open items')}</h4><ul>${[...new Set(problems)].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <p>${safety}</p>${gas?`<button class="text" data-go="gas">${bi('核对气量计划','Review gas plan')} ↗</button>`:''}
 <button class="text" data-atlas="${a.id}">${bi('查看现场与交通','Access & conditions')} ↗</button>
 <button class="primary" data-kd="export">${bi('下载方案与清单','Download brief & checklist')}</button></div>`;
 briefKey=key;briefCopy=[title,checked,...dataRows.concat(nowRows).map(x=>x.join('  ')),liveLabel,advisory,url||'',readings?.title||'',...(readings?.rows||[]).map(x=>x.join('  ')),...problems,safety].join('\n');
}
document.addEventListener('click',e=>{if(e.target.closest('#briefMake'))makeBrief().catch(()=>{invalidateBrief();if($('#briefOut'))$('#briefOut').textContent=bi('暂时无法核对，请重试。','Could not verify. Try again.')})});
document.addEventListener('input',e=>{if(page==='plan'&&e.target.matches('input,textarea,select'))invalidateBrief()});
function referenceNav(){
 return `<div class="wrap kTabs"><a href="#fish" class="${page==='fish'?'active':''}">${bi('物种与渔规','Fish & rules')}</a><a href="#learn" class="${page==='learn'?'active':''}">${bi('行前安全','Trip safety')}</a></div>`
}
function aboutPage(){
 return `<div class="wrap inside gAbout"><div class="rHead"><div><small>KELPDIVE / SOUTHERN CALIFORNIA</small><h1>${bi('关于与联系','About & contact')}</h1></div>${icon('waves',42)}</div>
 <section class="panel"><h2>${bi('从 Laguna Hills 出发','Based near Laguna Hills')}</h2>
 <p>${bi('这是给南加州潜水、冲浪和钓鱼伙伴的行前工具。你可以查看沿岸实报，比较地点，补充停车和能见度信息。','A trip-planning guide for Southern California divers, anglers and surfers. Compare spots, check observations and share parking or visibility updates.')}</p>
 <div class="links"><button data-go="community" class="primary">${bi('发布现场观察','Share an observation')}</button>${link(guideBase,'GitHub')} ${link(guideBase+'/issues/new',bi('纠错或联系','Contact / correction'))}</div></section>
 <section class="panel rednoteCard">
 <div><small>${bi('小红书 · 联系站长','REDNOTE · CONTACT THE CREATOR')}</small>
 <h2>崽崽的虎虎</h2>
 <div class="rednoteId">${bi('小红书号','Rednote ID')} <strong>1076232571</strong></div>
 <div class="rednoteActions"><button class="primary" type="button" data-copy-rednote aria-live="polite">${bi('复制小红书号','Copy ID')}</button>
 <a href="https://r.rednote.com/m/6njGMBke031" target="_blank" rel="noopener noreferrer">${bi('打开小红书','Open Rednote')} ↗</a></div>
 <p>${bi('扫码或在小红书搜索账号，分享潜点照片、停车变化和出行建议。','Scan or search the ID in Rednote to share spot photos, parking updates or trip tips.')}</p></div>
 <a class="rednoteQR" href="rednote.svg" target="_blank" rel="noopener"><img src="rednote.svg" width="148" height="148" alt="${bi('放大小红书二维码','Enlarge Rednote QR code')}"></a></section>
 <section class="panel"><h2>${bi('参考资料与隐私','Sources & privacy')}</h2>
 <p>${bi('地点索引参考 James 的 California Dive Guide。点击照片查看地点详情及作者许可。摄于周边或历史时期的照片均标出。','The location index draws on James’s California Dive Guide. Open a spot for photo credits. Regional and historical images are labeled.')}</p>
 <p>${bi('行程与日志保存在本浏览器。发布到社区的昵称、照片、地点和文字公开可见。请勿公开住址或潜伴的联系方式。','Trip plans and logs stay in this browser. Published names, photos, locations and reports are public. Keep home addresses and buddy contact details private.')}</p>
 <button class="text" data-do="sources">${bi('数据来源与时效','Sources & freshness')} ↗</button>　${link(guideBase+'/blob/main/CONTRIBUTING.md',bi('参与开发','Contribute'))}</section></div>`
}

document.addEventListener('click', async event => {
 const button = event.target.closest('[data-copy-rednote]');
 if (!button) return;
 const id = button.closest('.rednoteCard').querySelector('.rednoteId strong');
 try {
  await navigator.clipboard.writeText(id.textContent);
  button.textContent = bi('已复制','Copied');
 } catch {
  const selection = window.getSelection();
  selection?.selectAllChildren(id);
  button.textContent = bi('请手动复制号码','Copy manually');
 }
 setTimeout(()=>{ button.textContent = bi('复制小红书号','Copy ID') },2600);
});
