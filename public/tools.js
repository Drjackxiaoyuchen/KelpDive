let planSettingsOpen=false;
const zones={oc:'橙县',la:'洛杉矶',sd:'圣迭戈',catalina:'Catalina',channel:'海峡群岛',ventura:'Ventura',central:'加州中部',mexico:'墨西哥',unknown:'待确认'};
const fishingAccess={shore:'岸钓',boat:'船钓'};
const accessName={view:'崖顶观景',shore:'岸潜',boat:'船潜',unknown:'方式待查'};
const experience={beginner:'基础',experienced:'有经验',warrior:'高挑战'};
let filterSet={q:'',area:'',access:'',type:'',kind:'',level:'',fav:false},limitCount=18;
const getLive=id=>SITES.find(s=>s.id===id);
const atlasItem=id=>ATLAS.find(a=>a.id===id);
const tipFor=a=>SPOT_TIPS[ATLAS.indexOf(a)]||getLive(a.id)?.caution||'具体信息待核实';
const catDepth=a=>a.hi==null?'深度待查':(a.lo===a.hi?'记录 ':'')+val(a.lo,'height',1).replace(/\.0$/,'')+(a.lo===a.hi?'':'–'+val(a.hi,'height',1).replace(/\.0$/,''))+' '+units('height');
const catArea=a=>a.zone?.join(' / ')||'边界待核实';
const notake=a=>captainRule(a).state==='closed';
const levelMax=lv=>({OW:18,AOW:30,Rescue:30,Instructor:30})[lv]||parseInt(lv.match(/\d+/)?.[0]||'0');
const techBands=[40,60,80,100],scubaLevels=['OW','AOW','Rescue','Instructor',...techBands.map(n=>'Tech OC '+n+' m')],CCRlevels=techBands.map(n=>'CCR '+n+' m');
function eligible(a,lv){if(!lv)return true;const c=lv.startsWith('CCR');return a.scuba&&(!c||a.access==='boat'&&a.hi>=30)&&(a.access==='shore'&&!lv.startsWith('Tech')||a.hi!=null&&a.hi<=levelMax(lv))}
function opts(names,current){return Object.entries(Array.isArray(names)?Object.fromEntries(names.map(n=>[n,n])):names).map(([k,n])=>`<option value="${esc(k)}" ${current===k?'selected':''}>${esc(n)}</option>`).join('')}
function catalogPage(){
 const sel=(key,o)=>`<select aria-label="${o['']}" data-filter="${key}">${opts(o,filterSet[key])}</select>`;
 return `<div class="wrap inside gDirectory"><div class="pageHeading"><div><h1>${bi("潜水与钓鱼地点","Dive & fishing spots")} <small>${ATLAS.length} SITES</small></h1><p>${bi("查看潜点实景、停车和当日海况。区域预报不能代替现场判断。","Explore access, parking and today’s conditions. Check local notices before entering.")}</p></div>${rankLink()}<button class="place" data-go="home">${icon('waves')}回到洋流地图</button></div>
 ${capBar()}<section class="gFilters"><button class="gToggle" data-expand-filters aria-expanded="false">${icon("sliders-horizontal",16)} ${bi("筛选","Filters")}</button><input type="search" placeholder="搜索潜点、地形、生物" value="${esc(filterSet.q)}" aria-label="搜索潜点" data-filter="q">
 ${sel('area',{'':'所有地区',...zones})}${sel('access',{'':'岸边 / 出海',shore:'岸边',boat:'出海',view:bi('崖顶观景','Bluff overlook'),unknown:'方式待查'})}${sel('rule',{'':'捕捞规定',limited:'限定例外',closed:'禁止捕捞',mixed:'跨区核界',verify:'捕捞待查'})}${sel('kind',{'':'所有类别',live:bi('洋流地图站点','Ocean map stations'),media:bi('有实拍或档案','Site imagery or archive'),gap:bi('待补实拍','Needs site photos'),wreck:'沉船与残骸',reef:'非沉船'})}
 ${sel('level',{'':'水肺深度档',...Object.fromEntries([...scubaLevels,...CCRlevels].map(x=>[x,x]))})}
 <button data-kd="star" class="text">${icon('heart',16)}${filterSet.fav?'仅收藏 ✓':'仅收藏'}</button><button data-kd="all">重置</button></section>
 <details class="gMore" ${filterSet.type?'open':''}><summary>${bi('行前提示与海区规则','Planning notes & regulations')}</summary><div id="capContext">${capBrief()}</div></details><div id="catOut">${catalogResults()}</div><p class="note">资料索引参考 California Dive Guide V0.2A 的 105 条公开记录，另补 5 个海滩。包含加州中部与墨西哥资料，按地区区分。深度为资料范围，不代表实际计划或获准深度。未对所有资料独立实测。</p></div>`
}
function catalogResults(){
 let f=filterSet,q=f.q.toLowerCase().replace(/[’' .]/g,'');
 const list=ATLAS.filter(a=>(!q||(a.name+gPlace(a)+tipFor(a)+(window.kdTranslate?.(tipFor(a))||'')+(gAccess(a).address||'')+zones[a.reg]+catArea(a)+(getLive(a.id)?.zone||"")).toLowerCase().replace(/[’' .]/g,'').includes(q))&&(!f.area||a.reg===f.area)&&(!f.access||a.access===f.access)&&capMatches(a,f.type)&&(!f.rule||captainRule(a).state===f.rule)&&(!f.kind||({live:getLive(a.id),media:guidePicture(a).exact||GUIDE_SHOTS[a.id],gap:!guidePicture(a).exact&&!GUIDE_SHOTS[a.id],none:notake(a),reef:!a.wreck,wreck:a.wreck})[f.kind])&&eligible(a,f.level)&&(!f.fav||favorites.includes(a.id))).sort((a,b)=>{const score=a=>{const s=gPoint(a),n=guidesFirst.indexOf(a.id);return originPoint&&s?distance(s):1000+(n<0?100:n)};return score(a)-score(b)});
 return `<div class="gResults"><b>${list.length} ${bi('个地点','spots')}</b><button data-locate>${icon('locate-fixed',16)} ${originPoint?bi('按当前位置排序','Nearest first'):bi('按距离排序','Use my location')}</button></div>
 ${!list.length?'<div class="capEmpty">当前条件没有匹配资料。<button class="text" data-kd="all">清除筛选</button></div>':''}
 <div class="gGrid">${list.slice(0,limitCount).map(gCard).join('')}</div>${list.length>limitCount?'<button class="place more" data-kd="more">加载更多</button>':''}`
}
function atlasModal(a){if(a)guideDetail(a)}
const tripDefault={type:'水肺',purpose:'观光',period:'白天',access:'shore',level:'OW',config:'单瓶',target:'鱼类',id:'',diver:'',buddy:'',date:'',at:'',notes:'',gas:false};
const trip={...tripDefault};
function setTrip(a){
 trip.id=a.id;trip.access=a.access;
 const k=page==='map'?filterSet.type:'';
 if(k==='line'&&capMatches(a,'line'))trip.type='钩线';
 else if(trip.type==='钩线'||k==='scuba')trip.type='水肺';
 if(k==='free')trip.type='自由潜';
 if(k==='ccr')trip.type='CCR';
 if(['lobster','spear'].includes(k)&&capMatches(a,k)){trip.purpose='渔猎';trip.target=k==='lobster'?'龙虾':'鱼类'}
 else if(page==='map'&&k)trip.purpose='观光';
 if(trip.type==='钩线'){syncTrip();modal.close();if(page==='plan')render();else location.hash='plan';return}
 if(trip.type==='CCR'&&(!a.scuba||a.access!=='boat'||a.hi<30)||trip.type==='自由潜'&&!a.free)trip.type='水肺';
 if(!a.scuba&&a.free)trip.type='自由潜';
 if(a.wreck)trip.purpose='沉船';else if(trip.purpose==='沉船'||trip.purpose==='渔猎'&&notake(a))trip.purpose='观光';
 syncTrip();modal.close();if(page==='plan')render();else location.hash='plan'
}
function syncTrip(){
 if(trip.type==='钩线'){trip.config='钩线';trip.level='按渔法核实';trip.purpose='钓鱼';trip.gas=false;save('trip2',trip);return}
 if(trip.purpose==='钓鱼')trip.purpose='观光';
 if(trip.type==='CCR'){trip.access='boat';trip.config='CCR'}
 else if(trip.type==='自由潜'){trip.level='按受训能力';trip.config='自由潜';if(trip.purpose==='沉船')trip.purpose='观光'}
 else if(!['单瓶','双瓶','侧挂'].includes(trip.config))trip.config='单瓶';
 let lv=trip.type==='水肺'?scubaLevels:trip.type==='CCR'?CCRlevels:[trip.level];
 if(!lv.includes(trip.level))trip.level=lv[0];
 if(trip.purpose==='沉船')trip.access='boat';
 if(trip.type!=='水肺'||trip.level.startsWith('Tech'))trip.gas=false;
 save('trip2',trip)
}
function candidates(){
 if(trip.type==='钩线')return ATLAS.filter(a=>a.access===trip.access&&capMatches(a,'line'));
 return ATLAS.filter(a=>a.access===trip.access&&!!a.wreck===(trip.purpose==='沉船')&&(trip.type==='自由潜'?a.free:eligible(a,trip.level))&&(trip.purpose!=='渔猎'||capMatches(a,trip.target==='龙虾'?'lobster':'spear')))
}
const tripSite=()=>atlasItem(trip.id)||atlasItem(site.id);
const allParts=()=>{
 if(trip.type==='钩线')return [
 ['出行与海况 · Weather',['查海况预警和水质关闭 · Advisories','确认退路、回程时间、岸上联系人 · Return plan',trip.access==='boat'?'核对出发港、船班与救生装备 · Boat briefing':'确认开放钓位、泳区及潮位变化 · Local access']],
 ['捕捞核验 · Regulations',['核实全程位置和保护区边界 · MPA','核对目标鱼种、季节、临时禁令 · Species & season','核对渔证、签注、钩具及限额 · Gear & license','量尺与鱼种识别资料 · Measure & ID','向船方或管理方确认本次允许钓鱼 · Operator policy']]
 ];
 let scuba=trip.type==='水肺',ccr=trip.type==='CCR';
 const groups=[
 ['陆上确认 · Briefing',['查看海滩警报、积雨与水质 · Advisories','确认同点水下能见度、时间和观察深度 · Visibility','确认进出水点、备用出口及关闭范围 · Exits','潜伴手势、失散与中止条件 · Buddy plan','岸上联系人、预计归来时间与救援入口 · Shore contact','急救包、应急氧气与合格支援 · First aid & O₂',...(trip.access==='shore'?['停车规定、钥匙及返程路线 · Parking']:['船期、登船点、证件和召回信号 · Boat briefing','备选潜点、返航风浪和水面接回 · Recovery','确认船方允许此次活动 · Operator policy'])]],
 ['随身装备 · Essentials',['面镜与备用带 · Mask','脚蹼及脚套 · Fins','防寒衣、头套、手套 · Exposure protection','配重和释放机构 · Weights','电脑表、电量与模式 · Computer','潜水旗、浮具与信号器 · Flag & signals','防缠绕切割工具 · Cutter']],
 [trip.type+' · '+trip.config,scuba?['浮力装置与充排气 · BCD','气瓶、气量、气体分析和标签 · Cylinder check','调节器、备用气源与压力表 · Regulators & SPG','按受训流程完成潜伴互检 · Buddy check',...(trip.config!=='单瓶'?['逐瓶确认固定、阀门和气路标识 · Cylinder rigging']:[]),...(trip.level.startsWith('Tech')?['与受训团队复核气体切换和故障预案 · Team review','备用计时、浮力与独立供气 · Redundancy']:[])]:ccr?['使用机型原厂清单与团队复核 · Manufacturer checklist','吸收剂、传感器及系统自检记录 · Preflight log','核对独立应急供气和撤退方案 · Bailout plan']:['确认受训、专注监护的潜伴 · Dedicated safety buddy','浮球、导绳及快卸 · Float & release','水面监护和救援分工 · Surface watch']],
 ['场景 · Mission',[...(trip.period==='夜间'?['主灯、备灯、电量与识别灯 · Dive lights','夜间集合信号和开放时间 · Night access']:[]),...({水摄:['相机壳、密封圈与防漏测试 · Housing','电池、存储卡和挂绳 · Camera kit'],渔猎:['逐段核实保护区、开放季和当地器具限制 · Area & season','渔证、签注、尺寸与限额 · License & limits',trip.target==='龙虾'?'实体报告卡、量尺和徒手限制 · Lobster card & gauge':'确认鱼种和当地鱼叉规则 · Species ID'],沉船:['现场运营方、结构限制与训练范围 · Wreck briefing','缠绕风险与导航冗余 · Navigation'],观光:['不触碰生物和珊瑚，避免搅动海底 · Wildlife etiquette']})[trip.purpose]]]
 ];return groups
};
const listParts=()=>allParts().slice(1);
const progressKey=()=>['prep2',tripSite().id,trip.type,trip.purpose,trip.period,trip.level,trip.config,trip.target,trip.date].join('.');
function tripSummary(){
 const a=tripSite(),all=listParts().flatMap(v=>v[1]),checked=get(progressKey(),[]);
 return {...trip,id:a.id,name:a.name,total:all.length,checked:all.filter(x=>checked.includes(x)).length}
}
function tripPage(){
 if(!trip.date)trip.date=localDay(Date.now());
 if(!trip.at){trip.at=pDefaultTime();save('trip2',trip)}
 let angling=trip.type==='钩线',a=tripSite(),s=getLive(a.id),matches=candidates(),ok=matches.includes(a),done=get(progressKey(),[]),t=tripSummary();
 const sel=(k,l,items,off=false)=>`<label>${l}<select data-tripfield="${k}" ${off?'disabled':''}>${opts(items,trip[k])}</select></label>`;
 const input=(k,l,type='text')=>`<label>${l}<input type="${type}" data-triptext="${k}" value="${esc(trip[k])}" maxlength="120"></label>`;
 return `<div class="wrap inside trip">${rankTabs()}<div class="pageHeading"><div><h1>行程规划</h1><p>${bi('选择潜点和到达时间，比较未来七天的风浪。','Choose a spot and arrival time to compare seven days of wind and waves.')}</p></div>${angling?'':`<div class="links"><button class="place" data-go="gas">${icon('calculator')}用气试算</button><button class="primary" data-kd="log">${icon('notebook-pen')}记入日志</button></div>`}</div>
 ${kdField.nav()}<div class="tripGrid"><div class="pSide"><section class="panel tripSettings">
 <h2>${bi('地点与活动','Spot & activity')}</h2>
 <button class="pImage" data-atlas="${a.id}"><img src="${esc(guidePicture(a,true).pic.file)}" alt=""><span>${guidePicture(a,true).pic.portIds?.includes(a.id)?bi('参考登船港航拍','Example departure port'):guidePicture(a).pic.entryIds?.includes(a.id)?bi('入口航拍','Access aerial'):guidePicture(a).exact?(guidePicture(a).pic.archive?bi('资料照','Archive'):bi('地点照片','Site photo')):bi('参考图','Reference')} ↗</span></button>
  ${gReal(a)}
 <select aria-label="行程潜点" data-tripfield="id">${!ok?`<option value="${a.id}">${esc(a.name)} · 未匹配</option>`:''}${opts(Object.fromEntries(matches.map(v=>[v.id,v.name])),a.id)}</select>
 ${!ok?'<p class="blocker">该点与当前目的、限制或深度档不匹配。请更换潜点或调整条件，暂不能生成行程。</p>':''}
<details class="pConfig" ${planSettingsOpen||window.matchMedia('(min-width:881px)').matches||!ok?'open':''}><summary>${esc([trip.type,trip.purpose,trip.config,accessName[a.access]].join(' · '))} · ${bi('调整','Edit')}</summary><div class="formgrid">${sel('type','类型',['水肺','自由潜','CCR','钩线'])}${angling?'':sel('level','等级 / 深度档',trip.type==='水肺'?scubaLevels:trip.type==='CCR'?CCRlevels:['按受训能力'])}
 ${angling?'':sel('purpose','目的',trip.type==='自由潜'?['观光','水摄','渔猎']:['观光','水摄','渔猎','沉船'])}${sel('period','时段',['白天','夜间'])}
 ${sel('access','进出方式',angling?fishingAccess:accessName,trip.type==='CCR'||trip.purpose==='沉船')}${angling?'':sel('config','装备配置',trip.type==='水肺'?['单瓶','双瓶','侧挂']:[trip.config])}
 ${trip.purpose==='渔猎'?sel('target','渔法与目标',{'鱼类':'鱼叉 · 鱼类','龙虾':'徒手 · 刺龙虾'}):''}</div>
 <details class="pMore"><summary>${bi('同行人和筛选说明','Team & filters')}</summary><div class="formgrid">${input('diver',angling?'钓手':'潜水员')}${input('buddy',angling?'同行人':'潜伴')}</div>
 ${angling||trip.purpose==='渔猎'?'<p class="note">仅列保护区有对应例外的资料，需另核实实际位置、季节、鱼种及岸上或船上限制。未经核实不可采捕。</p>':''}
 <p class="note" ${angling?'hidden':''}>常规水肺岸潜按经验选择。船潜筛选用资料最大深度，OW 18 m，AOW、Rescue 与 Instructor 以 30 m 筛选。CCR 只列最大深度至少 30 m 的船潜资料。筛选结果不代表资质许可或开放状态。</p>
</details></details>
  <p>${esc(tipFor(a))}</p><div class="links"><button class="text" data-atlas="${a.id}">查看档案</button>${s?`<button data-site="${s.id}" class="text">洋流与天气</button>`:''}<button data-go="gear" class="text">找潜店</button></div>
 </section></div>
 <div class="pMain">
 <section class="panel pForecast">
 <div class="pHeading"><h2>${esc(a.name)}</h2><button class="text" id="briefMake">${icon('waves',17)}${bi('刷新','Refresh')}</button></div>
 <div class="pControls"><label>${bi('出行日期','Trip date')}<input type="date" data-triptext="date" value="${esc(trip.date)}"></label>
 <label>${bi('到达时间 · 加州','Arrival · PT')}<input type="time" data-triptext="at" value="${esc(trip.at)}"></label></div>
 <div id="pWeek">${weekStrip()}</div>
 <div id="briefOut" aria-live="polite"></div></section>
 <section class="panel pFacts"> <div class="callout">${capBadge(a)}　${captainRule(a).detail} ${captainRule(a).url?link(captainRule(a).url,'查规定'):''} ${a.reg!=='mexico'?link(boundary,'核边界'):''}</div>
 ${a.access==='boat'&&capPort(a)?`<p>区域咨询 · ${capPort(a)[1]}，预约前核实目的地及活动类型。</p>${capLinks(capPort(a))}`:''}
 ${angling?'':'<button class="text" data-feed-filter="viz">查水下能见度报告</button>'}
</section>
 <section class="panel packing"><div class="panelHead"><h2>${bi('装备与任务','Gear & mission')}</h2><b id="count">${t.checked} / ${t.total}</b></div>
  ${!ok?'<p class="blocker">清单预览 · 条件未匹配</p>':''}<progress value="${t.checked}" max="${t.total}"></progress>
 <div class="checks">${listParts().map(([title,items])=>`<div><h4>${title}</h4>${items.map(x=>`<label><input type="checkbox" data-tick="${esc(x)}" ${done.includes(x)?'checked':''}>${x}</label>`).join('')}</div>`).join('')}</div>
 <textarea data-triptext="notes" placeholder="补充计划、撤退条件、接送及应急联系人" maxlength="1200">${esc(trip.notes)}</textarea>
 ${trip.type==='水肺'&&!trip.level.startsWith('Tech')?`<label><input type="checkbox" id="gasAttach" ${trip.gas?'checked':''}> 附上当前开路试算（请核实参数与潜点）</label>${trip.gas?`<pre>${esc(gasSummary())}</pre>`:''}`:''}
 <p class="note">仅供行前整理，不能替代训练、潜水电脑或潜伴复核。CCR 和技术潜水另用机型与团队专用清单。</p>
 <div class="links noPrint"><button class="primary" data-kd="card" ${!ok?'disabled':''}>${icon('camera',16)}生成行程卡</button><button class="text" data-kd="export" ${!ok?'disabled':''}>导出文本</button><button class="text" data-kd="print" ${!ok?'disabled':''}>打印 / PDF</button><button data-kd="reset">重置勾选</button></div>
 </section></div></div></div>`
}
function tripFile(kind){
 if(!candidates().includes(tripSite()))return;
 if(kind==='print')return print();
 const t=tripSummary(),a=tripSite(),done=get(progressKey(),[]);
 let lines=[t.name,[trip.date,trip.diver,trip.buddy].filter(Boolean).join('  /  '),[trip.type,trip.level,trip.config,trip.period,trip.purpose,trip.purpose==='渔猎'?trip.target:'',(trip.type==='钩线'?fishingAccess:accessName)[trip.access]].filter(Boolean).join(' · '),catDepth(a)+' · '+(notake(a)?'禁止捕捞':catArea(a)),captainRule(a).detail,tipFor(a),'',...listParts().flatMap(([g,arr])=>[g,...arr.map(x=>(done.includes(x)?'☑  ':'□  ')+x),'']),trip.notes,trip.gas?gasSummary():'','仅供行前整理 · 需按训练及当日海况复核'];
 if(KD_EN)lines=lines.map(line=>window.kdTranslate?.(line)||line);
 if(briefCopy&&briefKey===briefInputs()&&isFresh(activePack?.d?.time,.5))lines.splice(1,0,...briefCopy.split('\n'));
 else lines.splice(1,0,bi('未附最新海况核对，仅为清单。','Checklist only. Conditions not checked.'));
 const dl=document.createElement('a');dl.download='KelpDive-'+a.id+(kind==='card'?'.png':'.txt');
 if(kind==='export'){dl.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));dl.click();setTimeout(()=>URL.revokeObjectURL(dl.href),2000);return}
 const c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=1120;
 const wrapped=[];ctx.font='26px sans-serif';for(let line of lines.join('\n').split('\n')){let row='';for(const ch of line){if(ctx.measureText(row+ch).width>950){wrapped.push(row);row=''}row+=ch}wrapped.push(row)}
 c.height=210+wrapped.length*43;ctx.fillStyle='#09273c';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#65ead2';ctx.font='bold 32px sans-serif';ctx.fillText('KelpDive    /    SOUTHERN CALIFORNIA',65,79);
 wrapped.forEach((line,i)=>{ctx.fillStyle=i===0?'white':line.includes(' · ')&&!line.startsWith('□')?'#72e2d5':'#deebf2';ctx.font=i===0?'bold 36px sans-serif':'26px sans-serif';ctx.fillText(line,65,157+i*43,980)});
 dl.href=c.toDataURL();dl.click()
}
document.addEventListener('input',e=>{
 let d=e.target.dataset;if(['date','at'].includes(d.triptext))return;if(d.triptext){trip[d.triptext]=e.target.value;save('trip2',trip)}
 if(d.filter){filterSet[d.filter]=e.target.value;if(d.filter==='access')$('#capContext').innerHTML=capBrief();limitCount=18;$('#catOut').innerHTML=catalogResults()}
});
document.addEventListener('change',e=>{
 let d=e.target.dataset;if(d.tripfield){planSettingsOpen=$('.pConfig')?.open;trip[d.tripfield]=e.target.value;if(d.tripfield==='period')trip.at=trip.period==='白天'?'08:00':'20:00';syncTrip();if(d.tripfield!=='id'&&!candidates().includes(tripSite())&&candidates().length){trip.id=candidates()[0].id;save('trip2',trip)}render()}
 if(e.target.id==='gasAttach'){trip.gas=e.target.checked;save('trip2',trip);render()}
 if(d.tick){let arr=$$('[data-tick]:checked').map(x=>x.dataset.tick);save(progressKey(),arr);$('.packing progress').value=arr.length;$('#count').textContent=arr.length+' / '+tripSummary().total}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,k=d.kd;if(d.trip&&atlasItem(d.trip)?.access!=='view')setTrip(atlasItem(d.trip));if(d.atlas)atlasModal(atlasItem(d.atlas));
 if(k==='star'){filterSet.fav=!filterSet.fav;render()}
 if(k==='more'){limitCount+=24;$('#catOut').innerHTML=catalogResults()}
 if(k==='all'){capReset();render()}
 if(k==='log')addDive();
 if(['card','print','export'].includes(k))tripFile(k);
 if(k==='reset')show('清空本行程的勾选？','<button class="primary" data-kd="clear">确认重置</button>　<button data-do="close">取消</button>');
 if(k==='clear'){save(progressKey(),[]);modal.close();render()}
});

