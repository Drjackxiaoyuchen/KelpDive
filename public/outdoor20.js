'use strict';
window.kdOutdoor=(()=>{
 const key='kd:outdoor.v1',root=document.documentElement;
 const enabled=()=>root.classList.contains('kdOutdoor');
 function apply(on){
  root.classList.toggle('kdOutdoor',on);
  document.getElementById('outdoor20')?.setAttribute('aria-checked',String(on))
 }
 try{apply(localStorage.getItem(key)==='1')}catch{}
 function html(){
  return `<div class="odSetting" translate="no">
   <button type="button" role="switch" aria-checked="${enabled()}" aria-labelledby="odLabel" aria-describedby="odHint" id="outdoor20">
    ${icon('sun',22)}<span><b id="odLabel">${bi('户外模式','Outdoor mode')}</b><small id="odHint">${bi('强光下加深文字和按钮对比','Higher contrast in bright sunlight')}</small></span><i aria-hidden="true"></i>
   </button><p id="odNotice" role="status"></p></div>`
 }
 function mount(){
  const button=document.getElementById('outdoor20');
  if(!button)return;
  button.onclick=()=>{
   apply(!enabled());
   const notice=document.getElementById('odNotice');
   try{localStorage.setItem(key,enabled()?'1':'0');notice.textContent=''}
   catch{notice.textContent=bi('浏览器无法保存设置，仅本次生效。','This browser could not save the setting. It applies for this visit only.')}
  }
 }
 return {html,mount}
})();
