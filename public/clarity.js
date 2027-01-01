'use strict';
// Copernicus daily UTC water optics. Public coastal points only, never a user's coordinates.
const visData={
 kd:'GLOBAL_ANALYSISFORECAST_BGC_001_028/cmems_mod_glo_bgc-optics_anfc_0.25deg_P1D-m_202311',
 ZSD:'OCEANCOLOUR_GLO_BGC_L4_NRT_009_102/cmems_obs-oc_glo_bgc-transp_nrt_l4-gapfree-multi-4km_P1D_202311'
};
const visBase='https://wmts.marine.copernicus.eu/teroWmts',visJobs=new Map();
const visDay=ms=>new Date(ms).toISOString().slice(0,10);
function opticRequest(url,parse){
 const hit=visJobs.get(url);
 if(hit&&hit.exp>Date.now())return hit.promise;
 for(const [key,req] of visJobs)if(req.exp<Date.now())visJobs.delete(key);
 const item={exp:Date.now()+1800000};
 item.promise=fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4600)})
 .then(res=>{if(!res.ok)throw Error('optics');return parse(res)})
 .catch(()=>{item.exp=Date.now()+90000;return null});
 visJobs.set(url,item);
 return item.promise
}
function opticDates(type){
 return opticRequest(visBase+'/'+visData[type]+'?request=GetCapabilities&service=WMTS',async res=>{
  const xml=await res.text(),segment=xml.split('/'+type+'</ows:Identifier>')[1]?.split('</Layer>')[0];
  const range=segment?.split('>time</ows:Identifier>')[1]?.match(/<Value>(\d{4}-\d\d-\d\d)T[^/]+\/(\d{4}-\d\d-\d\d)T[^/]+\/P1D<\/Value>/);
  return range?{start:range[1],end:range[2]}:null
 })
}
// Use the centres of source cells so nearby coves reuse the same request.
function opticCell(type,lat,lon){
 const n=type==='kd'?4:24,offset=type==='kd'?0:.5;
 const round=x=>(Math.round(n*x-offset)+offset)/n;
 return {lat:round(lat),lon:round(lon)}
}
async function opticPoint(type,dayKey,cell){
 const dates=await opticDates(type);
 if(!dates||dayKey<dates.start||dayKey>dates.end)return null;
 const x=Math.floor((cell.lon+180)/360*262144),y=Math.floor((1-Math.asinh(Math.tan(cell.lat*Math.PI/180))/Math.PI)*131072);
 const url=visBase+'?service=WMTS&request=GetFeatureInfo&layer='+visData[type]+'/'+type+
 '&tilematrixset=EPSG:3857&tilematrix=10&tilerow='+(y>>8)+'&tilecol='+(x>>8)+'&i='+x%256+'&j='+y%256+
 '&INFOFORMAT=application/json'+(type==='kd'?'&elevation=-0.4940253794193268':'')+'&time='+dayKey+'T00:00:00Z';
 return opticRequest(url,async res=>{
  const p=(await res.json())?.features?.[0]?.properties;
  if(p?.datasetId!==visData[type]||p.variableId!==type||p.units!==(type==='kd'?'m-1':'m')||!num(p.value)||p.value<=0||p.value>(type==='kd'?5:100)||!num(p.lat)||!num(p.lon)||kmBetween(p,cell)>1)return null;
  return {value:p.value,lat:p.lat,lon:p.lon,day:dayKey,fetchedAt:Date.now()}
 })
}
async function localOptics(point,ms,type){
 if(!point||!num(point.lat)||!num(point.lon)||!num(ms))return null;
 const dates=await opticDates(type);if(!dates)return null;
 const sat=type==='ZSD',key=sat?dates.end:visDay(ms);
 if(sat&&(key>visDay(Date.now())||key<visDay(Date.now()-3*86400000)||key>visDay(ms)||key<visDay(ms-3*86400000)))return null;
 const oc=point.lat>=33.4&&point.lat<=33.61&&point.lon>=-117.94&&point.lon<=-117.68;
 const cell=opticCell(type,point.lat,point.lon);
 const targets=sat?[cell,opticCell(type,point.lat-.026,point.lon-.027),opticCell(type,point.lat-.015,point.lon-.051)]:
 oc?[{lat:33.5,lon:-118},{lat:33.25,lon:-117.75}]:[cell,{...cell,lon:cell.lon-.25},{...cell,lat:cell.lat-.25}];
 for(const dest of targets){
  if(kmBetween(point,dest)>(sat?7:33))continue;
  const p=await opticPoint(type,key,dest);
  if(p)return {...p,km:kmBetween(point,p)}
 }
 return null
}
async function visOptics(point,ms){
 if(!num(ms))return Promise.resolve({});
 const result={};
 const job=Promise.all(['kd','ZSD'].map(type=>localOptics(point,ms,type).then(v=>{result[type==='kd'?'kd':'sat']=v}).catch(()=>{})));
 let deadline;
 await Promise.race([job,new Promise(resolve=>{deadline=setTimeout(resolve,6500)})]);
 clearTimeout(deadline);return {...result}
}
const visClamp=x=>Math.min(1,Math.max(0,x));
function visForecast(pack,r){
 if(!r||!num(r.ms)||pack.sample?.kind!=='site'||!isFresh(pack.d?.time,.5))return null;
 const {kd,sat}=pack.optics||{},date=visDay(r.ms);
 const model=kd?.day===date&&kd.km<=33&&kd.value>0?kd:null;
 const local=sat?.day<=date&&sat.day>=visDay(r.ms-3*86400000)&&sat.km<=7&&sat.value>0?sat:null;
 // No estimate from wind/wave conditions alone. These are uncalibrated ranking preferences.
 if(!model&&!local)return null;
 const history=Array.from({length:26},(_,i)=>pack.index.byUTC.get(r.ms+(2-i)*3600000));
 const waves=history.slice(0,9).map(v=>v?.marine?.wave),precip=history.map(v=>v?.weather?.precip);
 if(!waves.every(num)||!precip.every(num))return null;
 const wave=Math.max(...waves),rain=precip.reduce((a,b)=>a+b,0);
 const k=model?visClamp((.15-model.value)/.11):null,z=local?visClamp((local.value-4)/16):null;
 const prior=model&&local?k*.45+z*.55:model?k:z;
 const score=visClamp(prior-.45*visClamp((wave-.45)/1.05)-.35*visClamp(rain/10));
 const grade=score<.34?0:score<.67?1:2;
 return {score,grade,model,local,wave,rain,ms:r.ms,fetched:pack.d?.fetched,limited:!local||!model||r.ms-Date.now()>48*3600000}
}
function visBlend(f,observation,recent){
 const observed=recent?visClamp(observation.visibility/12):0;
 if(!f)return observed;
 const weight=f.limited ? .30 : .50;
 return recent?observed*.8+f.score*.2:f.score*weight
}
function visMatch(f,report,arrival=f?.ms){
 if(!f||!report||!num(arrival)||Math.abs(report.observed-arrival)>3600000||visDay(report.observed)!==visDay(f.ms))return '';
 const observed=report.visibility<3?0:report.visibility<8?1:2;
 return observed===f.grade?bi('档位相近','Similar band'):observed<f.grade?bi('实报比预期更浑','Reported murkier'):bi('实报比预期更清','Reported clearer')
}
function visLabel(f){
 return f?bi(['偏浑','一般','较清'],['Murky','Mixed','Clearer'])[f.grade]:bi('缺测','No estimate')
}
function visStamp(f){
 return f?'<b class="viTag vi'+f.grade+'">'+visLabel(f)+'</b>':'<b class="viTag">'+visLabel(null)+'</b>'
}


function visDetails(f,a){
 const model=f?.model,sat=f?.local,oc=a.county==='OC'||SITES.some(s=>s.id===a.id&&s.county==='OC')||a.reg==='oc';
 const sources=oc?link('https://nauticalnick.net/locations/california/orange','Nautical Nick · OC')+' '+link('https://www.marla.blue/diving/california/orange-county','Marla · OC')+(a.id==='shaws'?' '+link(shawsReport,'Beach Cities Scuba · Shaw’s Cove'):''):'';
 return `<details class="viDetail"><summary>${bi('预报依据与当地参考','Forecast details & local sources')}</summary>
 ${kdHistory.link(a.id)}
 <div>${bi('区域光衰减 Kd','Regional attenuation Kd')} · ${model?model.value.toFixed(3)+' m⁻¹ · '+model.day+' UTC · '+dist(model.km,1):'—'}${model?kf.tag('fc','Copernicus',model.fetchedAt,60):''}</div>
 <div>${bi('卫星垂直透明度 ZSD','Satellite Secchi depth')} · ${sat?pVal(sat.value,'height')+' · '+sat.day+' UTC · '+dist(sat.km,1):'—'}${sat?kf.tag('sat','Copernicus',sat.fetchedAt,60):''}</div>
 ${f?`<div>${bi('前 6 小时至后 2 小时最大浪高','Peak waves (−6 to +2 h)')} ${pVal(f.wave,'wave')} · ${bi('26 小时降水','26 h rain')} ${f.rain.toFixed(1)} mm${kf.plan({fetched:f.fetched},{weather:true,marine:true,ms:f.ms})}</div><p translate="no">${bi('预期标记取各项输入中最早的获取时间。卫星日期为产品对应日。','Outlook age uses the oldest input fetch. The satellite date is the product day.')}</p>`:''}
 <p>${bi('KelpDive 实验性分档，未经本地校准。采用约 25 km 的日均光衰减预报和约 4 km 的卫星插值产品，距离为格点至潜点。光衰减越低或垂直透明度越大，背景水体越清。浪和降雨会下调预期。无光学数据或浪高降雨记录不全时不估算。','Experimental, uncalibrated bands. Daily regional attenuation (~25 km) and interpolated satellite data (~4 km) can cover multiple coves. Distances are to grid centers. Less attenuation or deeper Secchi depth favors clarity. Waves and rain lower the estimate. Requires optical data and complete wave and rain inputs.')}</p>
 <p>${bi('垂直透明度不能换算成潜水员的水平视距。仅对照相差不超过一小时的同点数据，不作准确率验证。实报按低于 3 米、3 至不足 8 米、8 米及以上分档，仅在同点相近时段作定性对照，不表示安全或水质合格。','Secchi depth is not a diver’s horizontal range. Reports are grouped below 3 m, 3 to under 8 m and 8 m or more. This is a same-site comparison within one hour, not a forecast accuracy test. This does not establish safety or water quality.')}</p>
 <div>Generated using E.U. Copernicus Marine Service Information · ${link('https://doi.org/10.48670/moi-00015','Kd')} · ${link('https://doi.org/10.48670/moi-00279','ZSD')} · ${link('https://open-meteo.com/en/docs/marine-weather-api','Open-Meteo')}</div>
 ${sources?`<div class="viOut">${bi('独立核对','Cross-check')} · ${sources}</div>`:''}</details>`
}
function visPair(f,obs,posts,weighted,arrival){
 const match=visMatch(f,obs,arrival);
 const note=match||(!obs||!f?'':bi('时段不同','Different times'));
 const state=posts?bi('24 小时内暂无','None in 24 h'):bi('暂不可用','Unavailable');
 const observed=obs?`<strong>${pVal(obs.visibility,'height')}</strong><small>${obs.guest?bi('游客 · ','Guest · '):''}${shoreDate(obs.observed)}${weighted===true?bi(' · 计入排序',' · Weighted'):weighted===false?bi(' · 仅回顾',' · History'):''}</small>`:`<span>${state}</span>`;
 return `<div class="viPair"><div><small>${bi('水下能见度预期','Visibility outlook')}</small>${visStamp(f)} <small>${f?bi(f.limited?'低把握':'实验预报',f.limited?'Low confidence':'Experimental'):bi('数据不全','Data gap')}</small>${kf.visibility(f)}</div><div><small>${bi('同点实报','Site report')}${note?' · '+note:''}</small>${observed}${kf.report(obs)}</div></div>`
}
let viLive=null,viTimer,viSeq=0,viSlot=0;
function visClear(){clearTimeout(viTimer);viSeq++;viLive=null}
function visPin(s){
 if(s.id!==viLive?.id||!viLive.ready)return '';
 const {f,obs,ms}=viLive;
 return `<small class="viPin" data-vipin>${icon('eye',13)} ${bi('预期','Vis')} ${visLabel(f)} · ${localDay(ms)===localDay(Date.now())?'':localDay(ms).slice(5)+' '}${ptHour(ms)} PT${obs?' / '+(obs.guest?bi('游客 ','Guest '):bi('实报 ','Report '))+pVal(obs.visibility,'height'):''}</small>`
}
function visTimes(now){
 const h=Math.floor(now/hour)*hour,days=pDays();
 function morning(d){
  return [7,8].map(n=>time(d+'T08:00Z')+n*hour).find(ms=>ptHour(ms)==='08:00')
 }
 return [h,h+3*hour,morning(days[1]),morning(days[2])]
}
function visHomePaint(){
 const box=$('#viHome');if(!box||!viLive)return;
 const {ms,ready,f,obs,posts,slots}=viLive;
 const expanded=!!box.querySelector('details[open]');
 box.innerHTML=`<div class="viHead"><h2>${icon('eye',19)} ${bi('水下能见度','Underwater visibility')}</h2><button class="text" data-vrank>${bi('按此时段排名','Rank this time')} ↗</button></div>
 <div class="viHomeBody"><div class="viSlots">${slots.map((t,i)=>`<button data-vslot="${i}" aria-pressed="${i===viSlot}">${i===0?bi('现在','Now'):i===1?'+3 h':localDay(t).slice(5).replace('-','/')}<small>${ptHour(t)} PT</small></button>`).join('')}</div>
 ${ready?visPair(f,obs,posts,null,ms):`<span class="viWait">${bi('正在核对卫星和海况…','Checking optics and seas…')}</span>`}</div>
 <div class="viBase">${visDetails(f,site)}<button class="text" data-vreload aria-label="${bi('更新能见度','Refresh visibility')}">${icon('refresh-cw',15)}</button></div>`;
 if(expanded)box.querySelector('details').open=true
}
function visHomeReports(){
 if(page!=='home'||!viLive?.ready||viLive.id!==site.id)return;
 const extra=rdata?.posts;
 if(!extra)return;
 const merged=[...extra,...(viLive.posts||[])];
 const obs=rankViz(merged,site.id,Date.now(),true);
 if(obs?.observed!==viLive.obs?.observed||obs?.visibility!==viLive.obs?.visibility){
  viLive.obs=obs;visHomePaint();field?.drawSites()
 }
}
async function visHome(force=false){
 if(page!=='home')return;
 visClear();const run=viSeq,a=site,slots=visTimes(Date.now()),ms=slots[viSlot];
 viLive={id:a.id,slots,ms};visHomePaint();field?.drawSites();
 const lens=$('#homeLens');
 if(lens)lens.textContent=bi('正在核对当地公告与浪高模型…','Checking local notices and wave forecasts…');
 const plan=planData(a,force);
 Promise.all([plan,rankRead('api/outlook',force)]).then(([{d},cache])=>{
  if(viSeq===run&&page==='home'&&site===a)coastLens.renderBlock(lens,a,cache,d,ms)
 });
 const [optics,{sample,d},reports]=await Promise.all([visOptics(a,ms),plan,rankRead('api/reports?spot='+encodeURIComponent(a.id),force)]);
 if(run!==viSeq||page!=='home'||site!==a)return;
 const index=indexPlan(d),f=visForecast({optics,d,sample,index},index.byUTC.get(ms));
 const posts=reports?.posts,obs=rankViz(posts,a.id,Date.now(),true);
 Object.assign(viLive,{ready:true,f,obs,posts});visHomePaint();field?.drawSites();
 viTimer=setTimeout(()=>visHome(true),Math.min(300000,hour-Date.now()%hour+500))
}
document.addEventListener('click',e=>{
 if(page!=='home')return;
 const b=e.target.closest('button')?.dataset;if(!b)return;
 if(b.vslot!==undefined){viSlot=+b.vslot;visHome()}
 if('vreload' in b)visHome(true);
 if('vrank' in b&&viLive){
  kdWeekend.clear();
  const ms=viSlot?viLive.ms:Math.ceil(Date.now()/60000)*60000;
  Object.assign(rankState,{when:localDay(ms),at:ptHour(ms),sport:rankState.sport==='surf'?'scuba':rankState.sport});
  location.hash='rank'
 }
})
