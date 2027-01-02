'use strict';
// Notices apply to county monitoring stations. Pins are guide locations (including shared approaches).
window.kdWater21=(()=>{
 let map,stage,group,key,cache,timer,expiry,epoch=0,loading=false,focus=[];
 const colors={closure:'alert',warning:'alert',advisory:'watch',rain:'watch',uncertain:'watch',unknown:'missing',clear:'quiet'};
 const symbols={alert:'!',watch:'△',missing:'?',quiet:'–'};
 function rows(){
  return Object.keys(KD_COVES).flatMap(id=>{
   const atlas=atlasItem(id),a=atlas||BREAKS.find(b=>b.id===id)||getLive(id);
   const p=a&&gPoint(a);
   if(!p)return [];
   const q=coastLens.quality(a,cache)||{status:'unknown'};
   return [{id,name:a.name,atlas,latlng:[p.lat,p.lon],q,tone:colors[q.status]}]
  })
 }
 function stamp(items){
  const t=items.find(item=>item.q.checkedAt)?.q.checkedAt;
  return t?bi('核对于 ','Checked ')+localDay(Date.parse(t))+' '+ptHour(Date.parse(t))+' PT':
   loading?bi('正在核对…','Checking…'):bi('暂无有效公告数据','No current feed')
 }
 function dot(tone){
  return `<span aria-hidden="true" class="w21dot w21-${tone}">${symbols[tone]}</span>`
 }
 function legend(){return `${dot('alert')}${bi('警告/关闭','Alert')} ${dot('watch')}${bi('核查','Check')} ${dot('missing')}${bi('未知','Unknown')} ${dot('quiet')}${bi('未匹配','No match')}`}
 function list(items){
  const head=`<div class="w21head">${link('https://ocbeachinfo.com/','OC Beachinfo')} · ${stamp(items)}</div>
   <div class="w21legend">${legend()}</div>
   <p>${bi('仅显示当前公告，不随洋流时间变化。标记是地点或入口，数字为合并地点数。邻站公告不代表本站，未匹配公告也不代表安全。','Current notices only, independent of the current timeline. Pins mark sites or access points. Numbers count grouped sites. Nearby notices may not apply here. No match does not imply safety.')}</p>`;
  const sorted=items.slice().sort((a,b)=>Number(focus.includes(b.id))-Number(focus.includes(a.id)));
  return head+sorted.map(({id,name,atlas,q,tone})=>`
   <button type="button" class="w21row${focus.includes(id)?' w21picked':''}" ${atlas?'data-atlas':'data-wk-break'}="${esc(id)}">
    ${dot(tone)}<span><b>${esc(name)}</b><span>${q.match==='exact'?bi('本站 · ','On site · '):''}${esc(coastLens.waterText(q))}</span>
    ${q.name?`<small>${esc(q.name)}</small>`:''}</span><span aria-hidden="true">›</span>
   </button>`).join('')
 }
 function open(ids=[]){
  focus=ids;
  show(bi('橙县水质公告','OC water notices'),`<div id="w21list" translate="no">${list(rows())}</div>`)
 }
 function render(){
  if(!group)return;
  const items=rows(),clusters=[];
  for(const item of items){
   const point=map.latLngToContainerPoint(item.latlng);
   const cluster=clusters.find(c=>point.distanceTo(c.point)<36);
   if(cluster)cluster.items.push(item);
   else clusters.push({point,items:[item]})
  }
  group.clearLayers();
  for(const c of clusters){
   const tone=Object.keys(symbols).find(t=>c.items.some(item=>item.tone===t));
   const label=c.items.map(item=>item.name+' · '+coastLens.waterText(item.q)).join(' / ');
   const html=`<span aria-hidden="true" class="w21-${tone}">${c.items.length>1?c.items.length:symbols[tone]}</span>`;
   const marker=L.marker(c.items[0].latlng,{title:label,keyboard:true,zIndexOffset:1200,
    icon:L.divIcon({className:'w21pin',html,iconSize:[34,34]})}).addTo(group);
   const activate=()=>open(c.items.map(item=>item.id));
   const el=marker.getElement();
   el.setAttribute('aria-label',label);
   el.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();activate()}
   };
   marker.on('click',activate)
  }
  key.innerHTML=`<b>${bi('橙县水质','OC water')} · ${items.length} ›</b><span>${legend()}</span>`;
  key.title='OC Beachinfo · '+stamp(items)
 }
 function draw(){
  render();
  const panel=document.querySelector('#w21list');
  if(panel){
   const active=panel.contains(document.activeElement)?[...panel.querySelectorAll('button')].indexOf(document.activeElement):-1;
   panel.innerHTML=list(rows());
   if(active>=0)panel.querySelectorAll('button')[active]?.focus({preventScroll:true})
  }
 }
 async function refresh(token){
  let next;
  try{next=await rankRead('api/outlook',false)}catch{}
  if(token!==epoch||!group)return;
  clearTimeout(expiry);
  cache=next;loading=false;draw();
  const age=Date.now()-Date.parse(next?.water?.checkedAt);
  const remaining=next?.water?.ok&&age>=-60000&&age<600000?600000-age:0;
  // Drop stale markers even if a new request is still pending.
  if(remaining)expiry=setTimeout(()=>{
   if(token!==epoch)return;
   cache=null;draw()
  },remaining);
  timer=setTimeout(()=>refresh(token),remaining?Math.max(60000,Math.min(300000,remaining)):60000)
 }
 function toggle(on){
  if(!on){
   epoch++;clearTimeout(timer);clearTimeout(expiry);
   if(group){map.off('zoomend',render);group.remove();key.remove()}
   group=key=cache=null;focus=[];
   return
  }
  if(!map||group)return;
  key=document.createElement('button');
  key.className='w21key glass';key.type='button';key.translate=false;
  key.onclick=()=>open();
  stage.querySelector('.scope').append(key);
  group=L.layerGroup().addTo(map);
  map.on('zoomend',render);
  loading=true;render();refresh(++epoch)
 }
 function leave(){toggle(false);map=stage=null}
 function mount(ocean,root){leave();map=ocean;stage=root}
 return {mount,toggle,leave}
})();
