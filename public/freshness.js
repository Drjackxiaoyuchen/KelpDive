// Use true observation / bulletin times where available. A fetch time is never
// a model run time. Keep the clock independent of page, camera and map lifecycles.
const kf=(()=>{
 const ms=t=>typeof t==='number'?t:typeof t==='string'&&t.includes('T')?Date.parse(t):NaN;
 const exact=t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t)+' PT';
 const names={obs:['实测','Observed'],fc:['预报','Forecast'],report:['实报','Report'],sat:['卫星','Satellite'],notice:['公告','Notice'],feed:['资讯','Feed']};
 const verbs={obs:['观测','observed'],issue:['发布','issued'],report:['观察','seen'],fetch:['获取','fetched']};
 function age(t,verb,limit,now=Date.now()){
  const min=Math.floor((now-t)/60000),v=verbs[verb];
  if(!Number.isFinite(min)||min< -1)return {label:bi('时间未知','Time unknown'),state:'unknown'};
  const n=min<120?min:min<1440?Math.floor(min/60):Math.floor(min/1440);
  const ago=min<1?bi('刚刚','just now'):n+bi(min<120?' 分钟前':min<1440?' 小时前':' 天前',min<120?'m ago':min<1440?'h ago':'d ago');
  const old=min>=limit;
  return {label:bi(ago+v[0],v[1]+' '+ago),state:old?'old':'ok'}
 }
 function tag(kind,source,t,limit,verb='fetch',valid){
  const stamp=ms(t),at=ms(valid),type=bi(...names[kind]),desc=type+' · '+source;
  const info=age(stamp,verb,limit);
  let tip=desc+' · '+(Number.isFinite(stamp)?bi(...verbs[verb])+' '+exact(stamp):info.label);
  if(Number.isFinite(at)&&verb==='fetch')tip+=' · '+bi('适用时间 ','Valid ')+exact(at);
  return '<kd-age translate="no" data-kind="'+kind+'" data-state="'+info.state+'" title="'+esc(tip)+'">'+esc(desc)+'<time'+(Number.isFinite(stamp)?' datetime="'+new Date(stamp).toISOString()+'" data-at="'+stamp+'" data-limit="'+limit+'" data-verb="'+verb+'"':'')+'>'+info.label+'</time></kd-age>'
 }
 function refresh(){
  if(document.hidden)return;
  const now=Date.now();
  for(const el of document.querySelectorAll('kd-age time[data-at]')){
   const d=el.dataset,s=age(+d.at,d.verb,+d.limit,now);
   if(el.textContent!==s.label)el.textContent=s.label;
   if(el.parentNode.dataset.state!==s.state)el.parentNode.dataset.state=s.state
  }
 }
 const obs=(s,t,limit=60)=>tag('obs',s,t,limit,'obs');
 const buoy=b=>b&&Number.isFinite(b.wave)?obs('NDBC',b.time):'';
 const nws=f=>f?tag('fc','NWS',f.time,720,'issue'):'';
 const report=o=>o?tag('report',o.guest?bi('游客','Guest'):bi('社区','Community'),o.observed,240,'report'):'';
 const flow=(field,frame)=>field.kind==='model'?tag('fc','SMOC',field.fetchedAt,150,'fetch',frame.time):obs('NOAA HF',frame.time,120);
 function forecast(d,k,plan=false,valid){
  const exists=k==='swell'?d?.marine&&!d.errors?.swell:k==='extremes'?d?.tide?.extremes?.length:d?.[k];
  if(!exists)return '';
  const source={weather:'GFS',marine:'ECMWF',tide:'NOAA',extremes:'NOAA',swell:'Météo-France',alerts:'NWS'};
  const name=plan&&['marine','weather'].includes(k)?'Open-Meteo':source[k];
  const limits={weather:20,marine:30,swell:30,tide:plan?240:1440,extremes:1440,alerts:10};
  return tag(k==='alerts'?'notice':'fc',name,d.fetched?.[k],limits[k],'fetch',valid)
 }
 function stat(d,k,v){
  if(!Number.isFinite(v))return '';
  if(k==='height')return forecast(d,'tide');
  if(k==='wind'||k==='air')return forecast(d,'weather',false,d?.weather?.current?.time);
  return d?.buoy?obs('NDBC',d.buoy.time):''
 }
 function visibility(f){
  if(!f)return '';
  const inputs=[f.fetched?.marine,f.fetched?.weather,...[f.model,f.local].filter(Boolean).map(p=>p.fetchedAt)];
  return tag('fc','KelpDive',Math.min(...inputs.map(ms)),30,'fetch',f.ms)
 }
 if(typeof document!=='undefined'){
  setInterval(refresh,30000);
  document.addEventListener('visibilitychange',refresh)
 }
 function plan(d,r){
  if(!r)return '';
  const a=d?.fetched?.weather,b=d?.fetched?.marine;
  if(a&&a===b&&r.weather&&r.marine)return tag('fc','Open-Meteo',a,20,'fetch',r.ms);
  return (r.weather?tag('fc',bi('风','Wind')+' · Open-Meteo',a,20,'fetch',r.ms):'')+
   (r.marine?tag('fc',bi('海况','Sea')+' · Open-Meteo',b,30,'fetch',r.ms):'')
 }
 const outlook=(t,url)=>!Number.isFinite(ms(t))?'':url?.includes('weather.gov/')?nws({time:t}):tag('notice',bi('公园','Park'),t,720);
 function list(d){
  if(!d)return '';
  const row=(zh,en,stamp,h)=>h?'<div translate="no">'+bi(zh,en)+h+(Number.isFinite(ms(stamp))?'<small>'+exact(ms(stamp))+'</small>':'')+'</div>':'';
  return '<div class="kfList">'+row('附近浮标','Nearby buoy',d.buoy?.time,buoy(d.buoy))+
   row('海滩提醒','Surf bulletin',d.surf?.time,nws(d.surf))+
   [['weather','风和气温','Wind & air'],['marine','浪高和周期','Wave & period'],['swell','涌浪','Swell'],['tide','潮位','Tide level'],['extremes','高低潮','Highs & lows']].map(([k,z,e])=>row(z,e,d.fetched?.[k],forecast(d,k))).join('')+'</div>'
 }
 return {list,outlook,plan,tag,age,stat,obs,buoy,forecast,nws,flow,report,visibility}
})();
