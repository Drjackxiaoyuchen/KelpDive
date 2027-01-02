'use strict';
window.kdTheme22=(()=>{
 const key='kd:theme.v1', root=document.documentElement;
 const system=matchMedia('(prefers-color-scheme: dark)');
 const choices=['light','dark','system'];
 let mode='light';
 try{const saved=localStorage.getItem(key);if(choices.includes(saved))mode=saved}catch{}
 const outside=()=>root.classList.contains('kdOutdoor');
 function apply(){
  root.classList.toggle('kdDark',!outside()&&(mode==='dark'||(mode==='system'&&system.matches)));
  const select=document.getElementById('theme22');
  if(select){
   select.value=mode;
   select.disabled=outside();
   document.getElementById('theme22hint').textContent=outside()?
    bi('关闭户外模式后恢复外观设置','Turn off Outdoor mode to restore this setting'):
    bi('保存在此浏览器','Saved in this browser');
  }
 }
 system.addEventListener?.('change',apply);
 apply();
 function html(){
  return `<div class="theme22" translate="no">
   <label for="theme22">${icon('moon',21)}<span>${bi('外观','Appearance')}<small id="theme22hint"></small></span></label>
   <select id="theme22" aria-describedby="theme22hint">
   ${choices.map((value,i)=>`<option value="${value}">${bi(['浅色','深色','跟随系统'][i],['Light','Dark','System'][i])}</option>`).join('')}
   </select>
  </div>`
 }
 function mount(){
  const select=document.getElementById('theme22');
  if(!select)return;
  apply();
  document.getElementById('outdoor20')?.addEventListener('click',apply);
  select.onchange=()=>{
   mode=select.value;apply();
   try{localStorage.setItem(key,mode)}catch{
    document.getElementById('theme22hint').textContent=bi('仅本次生效','For this visit only');
   }
  }
 }
 return {html,mount}
})();
