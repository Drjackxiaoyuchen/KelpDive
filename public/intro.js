'use strict';
function filmSources(){
 return `<p>${bi('太平洋野生动物 · 加州圣巴巴拉岛与夏威夷西北群岛实拍。','Pacific wildlife filmed around Santa Barbara Island, California, and the Northwestern Hawaiian Islands.')}</p>
 <p><strong>Footage courtesy of NOAA Fisheries</strong></p>
 <ul><li>${link('https://videos.fisheries.noaa.gov/detail/videos/b-roll-packages---all/video/4084857759001/b-roll%3A-california-sea-lions',bi('圣巴巴拉岛 · 加州海狮','Santa Barbara Island · California sea lions'))}</li>
 <li>${link('https://videos.fisheries.noaa.gov/detail/video/5211554378001/b-roll%3A-spinner-dolphins-in-nw-hawaiian-islands',bi('库雷环礁 · 飞旋海豚','Kure Atoll · Spinner dolphins'))}</li>
 <li>${link('https://videos.fisheries.noaa.gov/detail/video/897665702001/b-roll%3A-northwestern-hawaiian-islands-research-and-wildlife',bi('夏威夷西北群岛 · 礁鱼与海龟','Northwestern Hawaiian Islands · Reef fish and turtle'))}</li></ul>
 <p>${bi('原始素材包标注为美国公有领域。KelpDive 对画面做了剪辑、调色与裁切，制成静音循环和封面。画面不代表实时海况。NOAA 未为本站背书。','The original B-roll packages are marked public domain in the US. KelpDive edited, graded and cropped the footage for the silent loop and posters. The footage does not show live conditions. No NOAA endorsement is implied.')}</p>`
}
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
 <p>${bi('海洋覆盖了地球表面的 70%。','The ocean covers 70% of Earth’s surface.')}</p>
 <h1>${bi('为什么我们要潜水？<br><em>因为海就在那里。</em>','Why do we dive?<br><em>Because it’s there.</em>')}</h1>
 <a href="#home" class="kdEnter">${icon('waves',21)}${bi('探索南加州海岸','Explore the coast')}</a>
 </div>
 <div class="kdBottom"><button type="button" class="kdCredit" aria-haspopup="dialog"><span>${bi('太平洋','Pacific')}<i></i>${bi('加州与夏威夷','California & Hawaiʻi')}</span><small>NOAA Fisheries · ${bi('影像来源','Film credits')}</small></button>
 <button id="kdMotion"></button></div>
 </section>`
}

function mountIntro(){
 const film=$('#kdFilm'),motion=$('#kdMotion');
 $('.kdCredit').onclick=()=>show(bi('首页影像来源','Opening film credits'),filmSources());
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
  const path='/media/pacific-'+(mobile.matches?'tall':'wide');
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
