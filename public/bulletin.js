const feedKinds={all:['全部','radio'],alert:['安全与关闭','triangle-alert'],catch:['码头渔获','fish'],viz:['水下能见度','eye'],story:['海岸动态','newspaper'],mine:['我的现场记录','notebook-pen']};
let newsArea='all',newsKind='all',newsData=null,newsBusy=false,newsFail=false,loadedAt=0,newsQuery='';
function latestPosts(){
 const now=Date.now();
 return [...(newsData?.items||[]),...get('field-notes',[])].filter(x=>feedKinds[x.kind]&&(!x.expires||time(x.expires)>now)&&(!x.ends||time(x.ends)>now)&&(!x.time||time(x.time)<now+60000)&&(!newsFail||x.kind!=='alert'))
 .sort((a,b)=>postEpoch(b)-postEpoch(a))
}
function postEpoch(x){return time(x.time||x.checkedAt||(x.date?x.date+'T08:00:00Z':'1970-01-01'))}
function feedAge(x){
 if(!x)return '';
 const report=x.kind==='viz'||x.kind==='mine';
 const checked=x.checkedAt||newsData?.sources?.find(s=>s.name===x.source&&s.ok)?.checkedAt;
 return kf.tag(report?'report':x.kind==='alert'?'notice':'feed',x.source||bi('个人','Personal'),x.time||checked,report?240:1440,x.time?report?'report':'issue':'fetch')
}
function newsStamp(x){
 if(x.time)return date(x.time)+' '+clock(x.time)+' PT';
 if(x.date)return esc(x.date)+' · 日报';
 return x.checkedAt?'读取于 '+date(x.checkedAt)+' '+clock(x.checkedAt)+' PT':'时间未提供'
}
function htmlSrc(x,txt){return /^https:\/\//.test(x.url)?link(x.url,esc(txt)):esc(txt)}
function renderStrip(){
 const box=$('#coastStrip');if(!box)return;
 const items=latestPosts(),v=items.find(x=>x.kind==='viz'&&x.site===site.id),c=items.find(x=>x.kind==='catch'&&x.area===site.county),alerts=items.filter(x=>x.kind==='alert'&&x.area===site.county);
 const subtitle=newsBusy?'正在更新…':'查看社区来源';
 const stamp=v?newsStamp(v)+(isFresh(v.time,4)?' · 潜店报告':' · 历史报告'):'无本站实报 · 现场确认';
 if($('#visRow'))$('#visRow').innerHTML=`<span>水下能见度</span><button class="text" data-feed-filter="viz">${v?esc(v.vis)+' · '+stamp:'查潜店报告 ↗'}</button>`;
 box.innerHTML=`<div class="links3">
 <button data-feed-filter="viz">${icon('eye')}<span><small>水下能见度 · ${site.name}</small><b>${v?esc(v.vis):'暂无本站读数'}</b><small>${stamp}</small>${feedAge(v)}</span>${icon('chevron-right',16)}</button>
 <button data-feed-filter="alert" data-scope3="${site.county}" class="${alerts.length?'alert3':''}">${icon('triangle-alert')}<span><small>${county[site.county]} · 安全快报</small><b>${alerts.length?esc(alerts[0].title):'查安全与关闭'}</b><small>${alerts.length?alerts.length+' 条公告 · 查看适用区域':subtitle}</small>${feedAge(alerts[0])}</span>${icon('chevron-right',16)}</button>
 <button data-feed-filter="catch" data-scope3="${site.county}">${icon('fish')}<span><small>${county[site.county]} · 船钓</small><b>${c?esc(c.source):'查看码头渔获'}</b><small>${c?newsStamp(c):subtitle}</small>${feedAge(c)}</span>${icon('chevron-right',16)}</button>
 </div><div id="flowPlot"></div>`;
 if(fixedPoint)currentHistory(fixedPoint.r,fixedPoint.p,fixedPoint.i)
}
async function loadBulletin(force=false){
 if(newsBusy||(!force&&Date.now()-loadedAt<235000)){paintFeed();return}
 newsBusy=true;paintFeed();
 try{
  const res=await fetch('/api/feeds',{cache:'no-store',signal:AbortSignal.timeout(14500)});if(!res.ok)throw Error();
  const d=await res.json();if(!Array.isArray(d.items)||!Array.isArray(d.sources)||!isFresh(d.time,.5))throw Error();
  newsData=d;newsFail=false;loadedAt=Date.now();
 }catch{newsFail=true;loadedAt=Date.now()-182000}
 finally{newsBusy=false;paintFeed();renderStrip()}
}
function sourcePage(){
 return `<div class="sourceBody"><div class="cHeading"><div><h2>${bi('沿岸资讯','News & safety')}</h2></div><button class="primary" data-note-add>${icon('plus',17)}私人笔记</button></div>
 <section class="feedBand"><div><b>${icon('radio')} 公开来源</b><div id="feedClock"></div></div><button data-feed-reload>${icon('refresh-cw',16)}刷新</button></section>
 <div id="feedNav"></div><div class="feedChoices"><div class="cGroup">${[['all','全区'],['OC','橙县'],['LA','洛杉矶'],['SD','圣迭戈']].map(([k,l])=>`<button data-area3="${k}" aria-pressed="${newsArea===k}">${l}</button>`).join('')}</div><label>${icon('search',16)}<input id="feedQuery" value="${esc(newsQuery)}" placeholder="海滩、码头、物种或来源" type="search"></label></div>
 <div id="feedBlurb"></div><div class="feedLayout"><section id="bulletins"></section><aside id="sourceStatus"></aside></div></div>`
}
function mountSources(){
 $('#feedQuery').oninput=e=>{newsQuery=e.target.value;paintFeed()};
 paintFeed();loadBulletin()
}
function paintFeed(){
 if(!$('#bulletins'))return;
 const items=latestPosts().filter(x=>(newsArea==='all'||newsArea===x.area)&&[x.place,x.title,x.summary,x.source].join(' ').toLowerCase().includes(newsQuery.trim().toLowerCase()));
 const visible=items.filter(x=>newsKind==='all'||x.kind===newsKind);
 const sources=newsData?.sources||[],ok=sources.filter(s=>s.ok).length;
 $('#feedClock').innerHTML=newsBusy?'正在查询各来源…':newsFail?'更新失败 · 旧警报已隐藏，直接查官方公告':`${ok}/${sources.length} 个来源响应 · ${newsData?clock(newsData.time)+' PT 更新':''} · 浏览时每 5 分钟检查`;
 $('#feedNav').innerHTML=Object.entries(feedKinds).map(([k,[l,i]])=>`<button data-feed-filter="${k}" aria-pressed="${newsKind===k}">${icon(i,16)}${l} <small>${k==='all'?items.length:items.filter(x=>x.kind===k).length}</small></button>`).join('');
 for(let b of $$('[data-area3]'))b.setAttribute('aria-pressed',b.dataset.area3===newsArea);
 $('#feedBlurb').innerHTML=esc(({catch:'船钓按出港码头归类，实际作钓水域可能很远。渔获记录不代表岸潜点鱼况或捕捞许可。',alert:'公告包括预计生效的预警。未显示通报不代表解除。紧急情况请拨 911。',story:'选自潜水社群、冲浪媒体与安全专栏。事件发生时间请以原文为准。',mine:'仅当前浏览器可见。记录不会发送给其他人，也不会替代官方通报。',viz:'只保留来源注明的水下视距和时间。一个海湾的观测无法外推到邻近海滩。'})[newsKind]||'公告、港口日报、潜店观测与媒体消息按来源时间排列。没有通报不代表安全。');
 $('#bulletins').innerHTML=visible.map(x=>{
 const [l,i]=feedKinds[x.kind];
 let tag=x.kind==='alert'&&x.onset&&time(x.onset)>Date.now()?' · 预计生效':x.kind==='viz'&&!isFresh(x.time,4)?' · 历史报告':'';
 return `<article class="post3 p3-${x.kind}"><div class="postMeta"><span>${icon(i,16)}${l}${tag}</span><small>${newsStamp(x)}</small></div>${feedAge(x)}<h3>${esc(x.title)}</h3><p ${x.kind==="mine"?'translate="no"':""}>${esc(x.summary)}</p><div class="postEnd"><span>${icon('map-pin',14)} ${esc(x.place)}</span>${x.kind==='mine'?`<button data-remove3="${esc(x.id)}">删除记录</button>`:htmlSrc(x,x.source)}</div></article>`
 }).join('')||`<div class="empty3">${newsBusy?'正在读取快报…':'暂无符合筛选条件的消息'}<p>${newsKind==='mine'?'选择「记现场」，留下自己的观测。':'可以查看来源原页或切换到全区。'}</p><button class="text" data-clear3>重置筛选</button></div>`;
 $('#sourceStatus').innerHTML=`<div class="post3"><h3>官方查询</h3><p>${link('https://www.weather.gov/sgx/','NWS 橙县 / 圣迭戈')}<br>${link('https://www.weather.gov/lox/','NWS 洛杉矶')}<br>${link(water.OC,'橙县海滩关闭与水质')}<br>${link('https://www.news.uscg.mil/Southwest-District/','USCG 西南区救援通报')}</p><small>非实时救援调度。紧急情况拨 911。</small></div><div class="post3"><h3>来源状态</h3>${sources.map(x=>`<div class="src3">${htmlSrc(x,x.name)}<small>${x.ok?x.count+' 条':'不可用'}</small></div>`).join('')||'尚未获取来源状态'}<small>条数按整次读取计算，各来源发布和缓存频率不同。</small></div>`
}
function fieldForm(){
 show('记录现场观察',`<form id="field3"><p>仅保存到本机，不会向外发布。</p><label>地点<select name="place">${[site,...SITES.filter(x=>x!==site),...BREAKS].map(x=>`<option value="${x.id}">${x.name}</option>`).join('')}</select></label>
 <label>类型<select name="kind"><option>水下能见度</option><option>鱼群目击</option><option>浪况</option><option>安全提醒</option></select></label><label>现场情况<textarea maxlength="500" rows="4" name="detail" required placeholder="例如实测视距、观察深度或浪组变化"></textarea></label><button class="primary">保存到本机</button></form>`);
 $('#field3').onsubmit=e=>{
 e.preventDefault();const f=new FormData(e.target),spot=[...SITES,...BREAKS].find(s=>s.id===f.get('place'));const summary=f.get('detail').trim();if(!summary)return;
 const x={id:String(Date.now()),kind:'mine',title:f.get('kind'),summary,source:'个人',place:spot.name,area:spot.county,time:new Date().toISOString()};
 save('field-notes',[x,...get('field-notes',[])]);modal.close();newsQuery='';$('#feedQuery').value='';newsKind='mine';newsArea='all';paintFeed()
 }
}
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if(d.feedFilter||'clear3'in d){
  const inside=page==='community';newsKind=d.feedFilter||'all';
  if(!inside||!d.feedFilter){newsArea=d.scope3||'all';newsQuery='';if($('#feedQuery'))$('#feedQuery').value=''}
  coastMode='sources';modal.close();if(inside){if(!$('#bulletins'))render();else paintFeed()}else location.hash='community'
 }
 if(d.area3){newsArea=d.area3;paintFeed()}
 if('feedReload'in d)loadBulletin(true);
 if('noteAdd'in d)fieldForm();
 if(d.remove3&&confirm(bi('删除这条本机现场记录？','Delete this on-device note?'))){save('field-notes',get('field-notes',[]).filter(x=>x.id!==d.remove3));paintFeed()}
});
function feedWake(){if(!document.hidden&&['home','community'].includes(page)){paintFeed();renderStrip();loadBulletin()}}
setInterval(feedWake,30000);document.addEventListener('visibilitychange',feedWake);
