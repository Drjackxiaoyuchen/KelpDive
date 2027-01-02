'use strict';
window.kdDashboard21=(()=>{
 const key='kd:dashboard.v1';
 const modules={
  weather:['#wxPanel','wind','风浪对照','Wind & waves'],
  hourly:['#hourlyPane','clock-3','逐小时预报','Hourly forecast'],
  stations:['#stationPanel','radio-tower','附近实测','Nearby observations'],
  access:['.split.lower','map-pinned','岸潜指引与保护区','Shore access & restrictions']
 };
 const defaults=Object.keys(modules);
 let temporary;
 function read(){
  if(temporary)return temporary.slice();
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(Array.isArray(saved))return [...new Set([...saved.filter(k=>defaults.includes(k)),...defaults])];
  }catch{}
  return defaults.slice();
 }
 function mount(){
  const root=document.querySelector('.dashboard');
  if(!root)return;
  // Only move the four existing panel roots. Map, safety and alert nodes stay mounted.
  const panels=read().map(k=>root.querySelector(':scope > '+modules[k][0]));
  if(panels.some(p=>!p))return;
  if(!root.querySelector('#dash21bar')){
   root.insertAdjacentHTML('beforeend',`<div id="dash21bar" translate="no"><strong>${bi('海况与到达','Conditions & access')}</strong><button type="button" id="dash21edit" aria-haspopup="dialog">${icon('arrow-down-up',16)}${bi('调整顺序','Customize')}</button></div>`);
  }
  root.querySelector('#dash21edit').onclick=open;
  root.append(...panels);
 }
 function open(){
  let order=read();
  show(bi('今日版面','Today layout'),`<div id="dashboard21" translate="no">
   <p>${bi('地图、海况摘要与安全提醒固定在上方。下方板块的顺序仅保存在此浏览器。','Map, summary and safety alerts stay at the top. The order below is saved in this browser only.')}</p>
   <ol></ol><div role="status"></div>
   <div class="dash21Actions"><button type="button" data-reset21>${bi('恢复默认','Restore default')}</button><button type="button" class="primary" data-save21>${bi('保存顺序','Save order')}</button></div>
  </div>`);
  const box=document.querySelector('#dashboard21'), list=box.querySelector('ol'), status=box.querySelector('[role=status]');
  function draw(){
   list.innerHTML=order.map((k,i)=>{
    const [,symbol,zh,en]=modules[k];
    const shift=delta=>{
     const up=delta<0;
     const desc=bi((up?'上移':'下移')+zh,`Move ${en} ${up?'up':'down'}`);
     return `<button type="button" data-shift="${delta}" data-panel="${k}" aria-label="${desc}" ${order[i+delta]?'':'disabled'}>${icon(up?'arrow-up':'arrow-down',18)}</button>`;
    };
    return `<li><span>${i+1}</span>${icon(symbol,18)}<b>${bi(zh,en)}</b>${shift(-1)}${shift(1)}</li>`;
   }).join('');
  }
  draw();
  list.onclick=e=>{
   const button=e.target.closest('button[data-shift]');
   if(!button||button.disabled)return;
   const k=button.dataset.panel,i=order.indexOf(k),d=Number(button.dataset.shift),j=i+d;
   if(i<0||!order[j]||Math.abs(d)!==1)return;
   [order[i],order[j]]=[order[j],order[i]];
   draw();
   const [, ,zh,en]=modules[k];
   status.textContent=`${bi(zh,en)} · ${j+1}/${order.length}`;
   const next=order[j+d]?d:-d;
   list.querySelector(`[data-panel="${k}"][data-shift="${next}"]`).focus();
  };
  box.querySelector('[data-reset21]').onclick=()=>{
   order=defaults.slice();
   draw();
   status.textContent=bi('默认顺序待保存','Default order ready to save');
  };
  box.querySelector('[data-save21]').onclick=()=>{
   try{
    localStorage.setItem(key,JSON.stringify(order));
    temporary=undefined;
   }catch{
    temporary=order.slice();
    mount();
    status.textContent=bi('存储不可用，顺序仅本次生效。可关闭此窗口。','Storage unavailable. Order applied for this session. You can close this window.');
    return;
   }
   mount();
   modal.close();
  };
 }
 return {mount,open};
})();
