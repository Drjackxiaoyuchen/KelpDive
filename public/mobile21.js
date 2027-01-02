'use strict';
window.kdMobile21=(()=>{
 let installEvent;
 const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
 window.addEventListener('appinstalled',()=>{installEvent=null;document.querySelector('#m21prompt')?.remove()});
 function html(){
  return `<div class="m21prefs">
   <button id="m21order">${icon('layout-grid',17)}${bi('首页排序','Customize Today')}</button>
   <button id="m21add">${icon('download',17)}${installed()?bi('主屏幕模式','App mode'):bi('添加到主屏幕','Add to Home Screen')}</button>
  </div>`
 }
 function instructions(){
  const url=new URL('/#home',location.origin).href;
  show('KelpDive',`<div class="m21help" translate="no">
   <img width="56" height="56" src="/assets/kelp-180.png" alt="">
   <h3>${installed()?bi('已在独立窗口中','Running in app mode'):bi('从主屏幕打开「今日」','Open Today from your home screen')}</h3>
   <p>${bi('海况、公告和直播需要联网。主屏幕入口不会保存实时数据。','Conditions, notices and live video need a connection. This shortcut does not save live data.')}</p>
   ${installed()?'':`${installEvent?`<button class="primary" id="m21prompt">${bi('安装 KelpDive','Install KelpDive')}</button>`:''}
   <h4>iPhone · Safari</h4>
   <p>${bi('在 Safari 打开下方链接，点「分享」→「添加到主屏幕」。如有「作为网页 App 打开」请开启，再点「添加」。','Open the link below in Safari. Choose Share → Add to Home Screen. Enable Open as Web App if offered, then tap Add.')}</p>
   <h4>Android · Chrome</h4>
   <p>${bi('在 Chrome 打开下方链接，点 ⋮ →「添加到主屏幕」，选择安装或创建快捷方式。','Open the link below in Chrome. Select ⋮ → Add to Home screen, then install or create a shortcut.')}</p>
   <a href="${url}" target="_blank" rel="noopener">${esc(url)}</a>`}
  </div>`);
  document.querySelector('#m21prompt')?.addEventListener('click',async e=>{
   const request=installEvent;installEvent=null;e.currentTarget.remove();
   try{await request?.prompt()}catch{/* Browser instructions remain available. */}
  })
 }
 function mount(){
  document.querySelector('#m21order').onclick=()=>kdDashboard21.open();
  document.querySelector('#m21add').onclick=instructions
 }
 return {html,mount}
})();
