'use strict';
let stopIntro;
function welcome(){
 return `<section class="kdIntro" translate="no">
 <video id="kdFilm" aria-hidden="true" playsinline disablepictureinpicture muted loop preload="none"></video>
 <div class="kdIntroHead">
 <div class="logo"><img src="/assets/mark.svg" alt="">Kelp<span>Dive</span></div>
 <div><a href="#about">${bi('关于与联系','About & contact')}</a><button id="kdLocale">${bi('EN','中文')}</button></div>
 </div>
 <div class="kdCopy">
 <div class="kdRegion">Southern California</div>
 <h1>${bi('岸线之外，<br><em>另一个世界。</em>','Where land ends,<br><em>a world begins.</em>')}</h1>
 <p>${bi('海洋覆盖了地球表面的 70% 以上。','Over 70% of Earth’s surface is ocean.')}</p>
 <a href="#home" class="kdEnter">${icon('waves',21)}${bi('探索南加州海岸','Explore the coast')}</a>
 </div>
 <div class="kdBottom"><a class="kdCredit" href="https://sanctuaries.noaa.gov/vr/channel-islands/sea-lion-encouter/" target="_blank" rel="noopener noreferrer"><span>${bi('海峡群岛','Channel Islands')}<i></i>${bi('加利福尼亚','California')}</span><small>Robert Schwemmer / NOAA</small></a>
 <button id="kdMotion"></button></div>
 </section>`
}

function mountIntro(){
 const film=$('#kdFilm'),motion=$('#kdMotion');
 $('#kdLocale').onclick=()=>$('#language').click();
 const mobile=matchMedia('(max-aspect-ratio: 4/5)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let auto=!reduce.matches&&!navigator.connection?.saveData,closed=false;
 function update(){
  const label=film.paused?bi('播放水下录像','Play film'):bi('暂停水下录像','Pause film');
  motion.title=label;motion.setAttribute('aria-label',label);
  motion.innerHTML=icon(film.paused?'play':'pause',17)
 }
 function sync(){
  if(!auto||document.hidden){film.pause();update();return}
  if(!film.getAttribute('src'))film.src=film.dataset.url;
  film.play().catch(()=>{if(!closed)update()})
 }
 function select(){
  const path='/media/channel-'+(mobile.matches?'tall':'wide');
  film.poster=path+'.jpg';film.dataset.url=path+'.mp4';
  film.muted=true;film.removeAttribute('src');film.load();sync()
 }
 film.onplay=film.onpause=update;
 film.onerror=()=>{if(!closed){film.removeAttribute('src');film.load();update()}};
 motion.onclick=()=>{auto=film.paused;sync()};
 const preference=()=>{auto=!reduce.matches;sync()};
 mobile.addEventListener('change',select);reduce.addEventListener('change',preference);document.addEventListener('visibilitychange',sync);
 select();update();
 stopIntro=()=>{
  closed=true;mobile.removeEventListener('change',select);reduce.removeEventListener('change',preference);
  document.removeEventListener('visibilitychange',sync);
  film.pause();film.removeAttribute('src');film.load();stopIntro=null
 }
}
