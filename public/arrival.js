'use strict';
const kdArrival=(()=>{
 const lagunaApp='https://www.lagunabeachcity.net/live-here/parking-and-transportation/parking/mobile-parking-app';
 const coastal=id=>'https://api.coastal.ca.gov/access/v1/locations/id/'+id;
 const laguna=(start,finish,backup,amenities,source)=>({
  start:start+', Laguna Beach',finish:finish+', Laguna Beach',backup,amenities,source,laguna:true
 });
 const ramp=laguna('Cliff Dr & N Coast Hwy','Cliff Dr & Circle Way',
  ['沿 N Coast Hwy 查看 F 区表位，也可查支路的合法车位。','Check Zone F along N Coast Hwy and signed side streets.'],
  ['海滩有洗手间及室外冲淋。','Beach restrooms and outdoor showers.'],coastal(1306));
 const places={
  shaws:laguna('Fairview St & N Coast Hwy','Cliff Dr & Fairview St',
   ['Fairview 附近没位可查 N Coast Hwy 沿线表位，注意各车位时限。','If Fairview is full, check meters along N Coast Hwy. Time limits vary.'],
   ['可在附近的 Heisler Park 找洗手间。','Restrooms are available at nearby Heisler Park.'],'https://www.visitlagunabeach.com/directory/heisler-park'),
  divers:laguna('Heisler Park, Cliff Dr','Divers Cove Beach, Cliff Dr',
   ['Cliff Dr 车位满时，查看 N Coast Hwy 的 F 区表位。','If Cliff Dr fills up, check Zone F meters along N Coast Hwy.'],
   ['市府列有室外冲淋。','The city lists outdoor showers.'],'https://www.lagunabeachcity.net/Home/Components/FacilityDirectory/FacilityDirectory/57/319'),
  crescent:ramp,'catalog-104':ramp,
  woods:laguna('S Coast Hwy & Diamond St','Diamond St & Ocean Way',
   ['沿 S Coast Hwy 向 Pearl St 查找 D 区表位。','Check Zone D along S Coast Hwy toward Pearl St.'],
   ['洗手间和冲淋待确认，带好冲洗水。','Restrooms and showers unverified. Bring rinse water.'],coastal(1318)),
  thalia:laguna('S Coast Hwy & Thalia St','Thalia Street Beach',
   ['可查 501 Glenneyre St 的 6 号车库，回程较远。','Try garage 6 at 501 Glenneyre St. Expect a longer walk back.'],
   ['冲淋待确认，带好冲洗水。','Showers unverified. Bring rinse water.'],'https://www.lagunabeachcity.net/Home/Components/FacilityDirectory/FacilityDirectory/110/'),
  crystal:{
   start:'Newport Coast Dr & Pacific Coast Hwy, Newport Coast',finish:'Pelican Point Parking Lot 2, Crystal Cove State Park, Newport Coast',
   backup:['向入口工作人员询问其他 Pelican 停车场。Los Trancos 服务历史街区，入口不同。','Ask at the kiosk about other Pelican lots. Los Trancos serves the Historic District via a different entrance.'],
   amenities:['确认 P-2 当日设施，备好冲洗水。','Check facilities at P-2 and bring rinse water.'],source:'https://www.crystalcovestatepark.org/faq-tidepool/'
  },
  salt:{
   start:'Salt Creek Beach Parking Lot, Ritz Carlton Dr, Dana Point',finish:'Salt Creek Beach Park, Dana Point',
   backup:['停车场满位时请向管理员查询。禁止在下滩通道装卸装备。','Ask staff if the lot is full. Loading or unloading gear on the beach access road is prohibited.'],
   amenities:['停车场有洗手间，小吃店旁有冲淋和洗手间。','Restrooms at the lot. Showers and restrooms by the snack bar.'],source:'https://parks.oc.gov/beaches/salt-creek-beach/park-amenities'
  },
  doheny:{
   start:'25300 Dana Point Harbor Dr, Dana Point',finish:'Doheny State Beach North Day Use, Dana Point',
   backup:['先查北区其他日用停车场，南区为营地。','Check other north day-use lots. The campground is to the south.'],
   amenities:['北区有洗手间和室外冲淋。','North day use has restrooms and outdoor showers.'],source:'https://www.parks.ca.gov/AccessibleFeatures/Details/645'
  },
  hbpier:{
   start:'Huntington Beach Pier Plaza Parking, Huntington Beach',finish:'Main St & Pacific Coast Hwy, Huntington Beach',
   backup:['Main Promenade 车库在 200 Main St，另计费。','Main Promenade garage at 200 Main St has separate rates.'],
   amenities:['先确认码头设施开放情况。','Check pier facilities on arrival.'],source:'https://www.surfcityusa.com/listing/main-promenade-parking-structure/383/'
  },
  hbstate:{
   start:'Magnolia St & Pacific Coast Hwy, Huntington Beach',finish:'Huntington State Beach, Huntington Beach',
   backup:['入口满位时会关闭。码头附近是另一片市属海滩。','The gate closes at capacity. The city pier lots serve a different beach.'],
   amenities:['1 号场南端、7 号场两端有洗手间。','Restrooms at the south end of lot 1 and both ends of lot 7.'],source:'https://www.parks.ca.gov/AccessibleFeatures/Details/643'
  },
  sanc:{
   start:'Parque Del Mar Parking, San Clemente',finish:'San Clemente Pier, San Clemente',
   backup:['另查 Linda Lane 市属车位，预留步行时间。','Try city parking at Linda Lane. Allow extra walking time.'],
   amenities:['记下车位号再付款。','Note your space number before paying.'],source:'https://www.sanclemente.gov/224/Parking-Information'
  },
  newportpier:{
   start:'2100 W Oceanfront, Newport Beach',finish:'Newport Pier, Newport Beach',
   backup:['查看周边合法表位。East Ocean Front 在 Balboa Pier。','Check posted street meters nearby. East Ocean Front serves Balboa Pier.'],
   amenities:['码头区有洗手间。按车牌付费。','Pier area restrooms. Pay by license plate.'],source:coastal(1266)
  }
 };
 function parking(a){
  if(!Object.hasOwn(places,a.id))return '';
  return places[a.id].start
 }
 const key='parkUntil',minute=60000;
 let timer,tick;
 function valid(t){
  return t&&typeof t.name==='string'&&Object.hasOwn(places,t.id)&&Number.isFinite(t.end)&&t.end>Date.now()-24*60*minute&&t.end<=Date.now()+24*60*minute
 }
 function plainRemaining(){
  const count=Math.ceil((timer.end-Date.now())/minute);
  const time=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit'}).format(timer.end);
  return String(timer.name)+' · '+time+' PT · '+(count>0?bi('剩 '+count+' 分钟',count+' min left'):bi('计时已到','Time up'))
 }
 function status(id){
  const running=valid(timer);
  return (running?'<span class="arLeft">'+esc(plainRemaining())+'</span><button type="button" data-ar-stop>'+bi('取消计时','Stop timer')+'</button>':
   '<label>'+bi('剩余分钟','Minutes left')+' <input type="number" inputmode="numeric" min="1" max="1440" step="1" value="60" required></label><button type="button" data-ar-start="'+id+'">'+bi('开始计时','Start timer')+'</button>')
 }
 function refresh(){
  clearTimeout(tick);
  const on=valid(timer);
  document.querySelectorAll('.arClock').forEach(el=>{
   if(on&&el.querySelector('.arLeft'))el.querySelector('.arLeft').textContent=plainRemaining();
   else if(on||el.querySelector('.arLeft'))el.innerHTML=status(el.dataset.arId)
  });
  const notice=document.getElementById('arNotice');
  const left=on?timer.end-Date.now():Infinity;
  if(left<=10*minute){
   const box=notice||document.createElement('aside');
   box.id='arNotice';box.setAttribute('translate','no');box.setAttribute('role','status');
   if(!notice){
    box.innerHTML='<span></span><button type="button" data-ar-stop>'+bi('结束提醒','Dismiss')+'</button>';
    document.body.append(box)
   }
   box.querySelector('span').textContent=plainRemaining()
  }else notice?.remove();
  if(on&&left>0)tick=setTimeout(refresh,(left-1)%minute+1)
 }
 function persist(value){
  timer=value;
  save(key,timer);
  refresh()
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-ar-start],[data-ar-stop]');
  if(!button)return;
  const id=button.dataset.arStart;
  if(!id){persist(null);return}
  const field=button.closest('.arClock').querySelector('input');
  if(!field.reportValidity()||!Object.hasOwn(places,id))return;
  const name=button.closest('.arPanel').dataset.arName;
  persist({name,id,end:Date.now()+field.valueAsNumber*minute})
 });
 window.addEventListener('storage',e=>{
  if(e.key==='kd:'+key||e.key===null){timer=get(key,null);refresh()}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 document.addEventListener('DOMContentLoaded',()=>{timer=get(key,null);if(valid(timer))refresh()});
 function panel(a){
  if(!Object.hasOwn(places,a.id))return '';
  const r=places[a.id],c=KD_COVES[a.id],g=GUIDE_ACCESS[a.id];
  const maps=(to,mode)=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(to+', CA')+'&travelmode='+mode;
  return `<details class="arPanel" translate="no" data-ar-name="${esc(a.name)}"><summary>${icon('car',16)}${bi('停车与到达','Parking & arrival')}${icon('chevron-down',15)}</summary>
   <div class="arBody">
   <div class="arDirections">${link(maps(r.start,'driving'),bi('驾车找位','Find parking'))}${link(maps(r.finish,'walking'),bi('步行至入口','Walk to access'))}</div>
   <b>${esc(r.start)}</b><div>${esc(bi(...g.rate))}</div>
   <p>${esc(bi(...c.entry))} ${esc(bi(...r.amenities))}</p>
   <p><strong>${bi('满位时','If full')}</strong> · ${esc(bi(...r.backup))}</p>
   <small>${bi('导航至停车区域或入口，余位和步行路线以现场为准。','Directions target a parking area or access landmark. Check spaces and paths on site.')}</small>
   <div class="arSources">${link(g.url,bi('地点资料','Site'))}${link(r.source,bi('到达资料','Access'))}${r.laguna?link(lagunaApp,'Laguna Beach Parking'):''}</div>
   <div class="arClock" data-ar-id="${a.id}">${status(a.id)}</div>
   <small>${bi('仅本设备。页面打开时，剩 10 分钟和到期时提醒。不会续费，请另设手机闹钟。','This device only. Reminders appear on the open site at 10 minutes and at expiry. No meter extension. Set a phone alarm too.')}</small>
   </div></details>`
 }
 return {panel,parking,access:id=>places[id]}
})();
