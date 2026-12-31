/* KelpDive. Open circuit gas arithmetic for classroom comparison only. */
(() => {
'use strict';
const PSI=14.5037738, LCF=28.316846592, FT=3.280839895;
const layouts={single:'单瓶',twins:'背挂双瓶',side:'侧挂双瓶',tech:'CCR / 技术潜水'};
const example={layout:'single',mix:'air',o2:21,limit:1.4,depth:18,bottom:20,rmv:18,liters:12,rating:210,start:200,reserve:70,down:2,up:2,stop:5,hold:3,finish:1,ndl:null,name:'示例',note:'',sample:true};
const draftKey=()=> 'gas-draft-v2/'+tripSite().id+(restricted()?'/notes':''), listKey=()=> 'gas-saved-v2/'+tripSite().id+(restricted()?'/notes':'');
const draft=()=>({...example,...get(draftKey(),{})});
const saved=()=>get(listKey(),[]);
const fmt=(x,d=1)=>Number.isFinite(x)?String(+x.toFixed(d)):'—';
const press=x=>fmt(x*(metric?1:PSI),metric?1:0)+' '+(metric?'bar':'psi');
const depthText=x=>fmt(x*(metric?1:FT),1)+' '+(metric?'m':'ft');
const gasText=x=>fmt(x/(metric?1:LCF),metric?0:1)+' '+(metric?'L':'ft³');
const pKeys=['start','reserve','rating'];
const depthKeys=['depth','stop'];
const fields={
  depth:['最大深度',0,40],bottom:['底部时间',0,240],rmv:['表面 RMV',0,150],
  rating:['单瓶额定压力',0,350],liters:['单瓶水容积',0,40],start:['起始压力',0,350],reserve:['计划出水余压',0,350],
  o2:['输入氧浓度',21,40],limit:['工作氧分压上限',1,1.4],ndl:['电脑 / 表给出的 NDL',0,999],
  down:['下潜耗时',0,120],up:['升至停留层',0,120],stop:['停留深度',0,40],hold:['停留时间',0,180],finish:['末段上升',0,120]
};
const unitsFor=k=>pKeys.includes(k)?(metric?'bar':'psi'):depthKeys.includes(k)?(metric?'m':'ft'):k==='rmv'?(metric?'L/min':'ft³/min'):k==='liters'?(metric?'L':'ft³'):k==='o2'?'%':k==='limit'?'ATA':'min';
const label=k=>k==='liters'&&!metric?'单瓶额定气量':fields[k][0];
const scale=(k,x)=>metric?1:pKeys.includes(k)?PSI:depthKeys.includes(k)?FT:k==='liters'?x.rating/LCF:k==='rmv'?1/LCF:1;
function compute(x){
 if(x.layout==='tech'||restricted())return {tech:true};
 if(!['single','twins','side'].includes(x.layout)||!['air','ean32','ean36','custom'].includes(x.mix)||(x.mix!=='custom'&&x.o2!==({air:21,ean32:32,ean36:36})[x.mix]))return {errors:[bi('配置无效，请重置。','Invalid setup. Reset the inputs.')]};
 const errors=[];
 for(const [k,[n,min,max]] of Object.entries(fields)){
  if(k==='ndl'&&x[k]===null)continue;
  if(!Number.isFinite(x[k])||x[k]<min||x[k]>max||(x[k]===0&&!['ndl','hold','stop','finish'].includes(k)))errors.push(label(k)+' 缺失或超出估算范围');
 }
 if(x.start>x.rating+1e-6)errors.push('起始压力高于额定压力');
 if(x.reserve>=x.start)errors.push('出水余压必须小于起始压力');
 if(x.stop>=x.depth)errors.push('停留深度须浅于最大深度');
 if(x.stop===0&&(x.finish!==0||x.hold!==0))errors.push('无停留层时，停留时间和末段上升均应为 0');
 if(x.stop>0&&x.finish<=0)errors.push('请补全停留层到水面的时间');
 if(errors.length)return {errors};
 const bottles=x.layout==='single'?1:2;
 const capacity=bottles*x.liters, gas=x.start*capacity;
 const mod=(x.limit/(x.o2/100)-1)*10, po2=(1+x.depth/10)*x.o2/100;
 let total=0, minutes=0;
 const rows=[['下潜',x.depth/2,x.down],['底部',x.depth,x.bottom],['上升', (x.depth+x.stop)/2,x.up],['停留',x.stop,x.hold],['出水',x.stop/2,x.finish]].filter(r=>r[2]>0).map(([stage,depth,t])=>{
  const use=x.rmv*(1+depth/10)*t;
  total+=use;minutes+=t;
  return {stage,depth,t,use,remaining:(gas-total)/capacity};
 });
 const end=(gas-total)/capacity, reserve=x.reserve*capacity;
 const available=gas-reserve, descent=rows[0].use, exit=total-descent-rows[1].use;
 const budget=available-descent-exit;
 // Symmetric horizontal gas budget only. Not minimum gas or a real turnaround.
 const turn=budget>0?(gas-descent-budget/2)/capacity:null;
 const warnings=[];
 if(po2>x.limit+1e-8)warnings.push('氧分压超出输入上限，深度超过理论 MOD。');
 if(available<total-1e-6)warnings.push((end<0?'估算耗气超过起始总气量。':'无法保留输入的出水余压。')+' 距目标还差 '+gasText(total-available)+'。');
 if(x.ndl===null)warnings.push('未输入 NDL，无法核对免减压时间。');
 else if(x.down+x.bottom>=x.ndl)warnings.push('下潜加底部时间达到或超过输入的 NDL，请重新核对电脑或表。');
 if(x.layout==='side')warnings.push('侧挂显示两只等容等压气瓶的平均值。不能用于判定单瓶余量或换瓶。');
 return {rows,mod,po2,end,reserve,gas,total,minutes,turn,available,budget,warnings};
}
function field(x,k){
 const d=scale(k,x),n=x[k]===null||!d?'':fmt(x[k]*d,metric?3:4);
 const [_,min,max]=fields[k];
 return `<label>${label(k)}<span class="gBox"><input type="number" inputmode="decimal" data-gkey="${k}" step="any" min="${min*d}" max="${max*d}" value="${n}" placeholder="${k==='ndl'?'待核对':'填写'}" ${k==='o2'&&x.mix!=='custom'?'readonly':''}><small>${unitsFor(k)}</small></span></label>`;
}
function radio(x,key,list){
 return `<div class="gRadio">${Object.entries(list).map(([v,t])=>`<button data-gchoice="${key}" data-gval="${v}" aria-pressed="${x[key]===v}">${t}</button>`).join('')}</div>`;
}

const restricted=()=>trip.type!=='水肺'||/^(Tech|CCR)/.test(trip.level||'');
const profile=x=>restricted()?{...x,layout:'tech'}:x;
const translate=s=>window.KD_EN&&window.kdTranslate?kdTranslate(s):s;
const stageName=s=>bi(s,({下潜:'Descent',底部:'Bottom',上升:'Ascent',停留:'Stop',出水:'Surface'})[s]);
function dateString(){
 const part=Object.fromEntries(new Intl.DateTimeFormat('en-US',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/Los_Angeles'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 return part.year+'-'+part.month+'-'+part.day;
}
function contextIssues(x,c){
 const issues=[],a=tripSite();
 const ds=trip.date||'',stamp=Date.parse(ds+'T12:00:00Z');
 if(!ds)issues.push(bi('尚未指定行程日期。','Set the trip date.'));
 else if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==ds)issues.push(bi('行程日期无效。','Invalid trip date.'));
 else if(ds<dateString())issues.push(bi('行程日期早于今天（加州时间）。','The trip date is in the past in California.'));
 if(!trip.at||!/^([01]\d|2[0-3]):[0-5]\d$/.test(trip.at))issues.push(bi('待核对行程时间（加州时间）。','Confirm the trip time in Pacific time.'));
 if(x.checkedFor&&x.checkedFor!==[trip.date,trip.at].join(' '))issues.push(bi('行程时间已变更，需重新核对试算。','Trip date or time changed. Recheck these inputs.'));
 if(c.tech){issues.push(bi('仅供记录。仅休闲开路水肺可进行本试算。','Notes only. These calculations apply only to recreational open-circuit scuba.'));return issues}
 const required={单瓶:'single',双瓶:'twins',侧挂:'side'}[trip.config];
 if(!required||required!==x.layout)issues.push(bi('行程气瓶配置与试算不一致。','Trip and estimator cylinder configurations differ.'));
 if(x.sample)issues.push(bi('仍在使用教学示例，需逐项填写实际数据。','Example inputs are in use. Replace them with actual values.'));
 if(!a.scuba)issues.push(bi('资料库未标明此点可水肺潜水。','The directory does not list scuba for this site.'));
 if(!Number.isFinite(a.hi))issues.push(bi('潜点记录深度未知。','Site depth is unverified.'));
 const max=levelMax(trip.level||'');
 if(!max)issues.push(bi('行程级别待核实。','Verify the selected training level.'));
 else if(Number.isFinite(x.depth)&&x.depth>max+1e-6)issues.push(bi('试算深度超出所选级别在本站的筛选值 ','Depth exceeds this app’s level filter of ')+depthText(max)+bi('。','.'));
 if(Number.isFinite(x.depth)&&((Number.isFinite(a.lo)&&x.depth<a.lo-1e-6)||(Number.isFinite(a.hi)&&x.depth>a.hi+1e-6)))issues.push(bi('试算深度与潜点记录范围不符，请确认实际路线。','Depth falls outside the listed site range. Check the intended route.'));
 return issues;
}
function review(x){
 const c=compute(x),issues=[...(c.errors||c.warnings||[]).map(translate),...contextIssues(x,c)];
 const heading=[tripSite().name,trip.date,trip.at?trip.at+' PT':'',translate(trip.level||''),bi('行程 ','Trip ')+translate(trip.config||'')].filter(Boolean).join(' · ');
 const recap=c.tech?bi('仅记录，未运行开路计算。','Notes only. No gas estimate.'):c.errors?bi('输入有误，未计算。','Invalid inputs. No gas estimate.'):
  [(x.sample?bi('教学示例','Example'):bi('试算','Estimate'))+' · '+translate(layouts[x.layout]),x.o2+'% O₂',depthText(x.depth),bi('底部 ','Bottom ')+fmt(x.bottom)+' min',bi('总时长 ','Total ')+fmt(c.minutes)+' min',bi('耗气 ','Gas used ')+gasText(c.total),bi('估算出水 ','Est. exit ')+(c.end>=0?press(c.end):bi('气量不足','Insufficient gas')),bi('目标预留 ','Reserve ')+press(x.reserve),bi('输入 NDL ','Entered NDL ')+(x.ndl===null?'—':fmt(x.ndl)+' min')].join(' · ');
 return {issues,summary:[heading,recap,bi('学习比较用。未计算减压、应急气量或实际折返。','For comparison only. Decompression, emergency gas and actual turn points are not calculated.')].join('\n')};
}
window.gasReview=()=>review(profile(draft()));
function issueView(x,c){
 const issues=review(x).issues;
 const changed=trip.date&&trip.at&&x.checkedFor&&x.checkedFor!==[trip.date,trip.at].join(' ');
 if(!issues.length)return `<p class="gReview">${bi('仍需按实际装备、实测气体和潜伴方案复核。此处不作安全判定。','Check your actual equipment, analyzed gas and buddy plan. No safety determination is made.')}</p>`;
 const critical=c.errors||(!c.tech&&(c.po2>x.limit+1e-8||c.available<c.total-1e-6||x.ndl!==null&&x.down+x.bottom>=x.ndl));
 return `<section class="gReview ${critical?'gCritical':''}"><b>${icon('shield-alert',17)} ${bi('待核对','Review required')} · ${issues.length}</b><ul>${issues.map(issue=>`<li>${esc(issue)}</li>`).join('')}</ul>${changed?`<button class="text" data-gdate>${bi('已复核参数并关联当前日期','Inputs reviewed · use current trip date')}</button>`:''}</section>`
}
const phaseColor={下潜:'#79b7df',底部:'#007b84',上升:'#285a9e',停留:'#c37622',出水:'#7558a4'};
function plot(x,c){
 const pct=(n,d)=>Math.max(0,Math.min(100,n/d*100));
 const margin=c.available-c.total;
 const titles=c.rows.map(r=>stageName(r.stage)+' · '+gasText(r.use));
 return `<section class="gPlot">
 <div class="gFlex"><b>${bi('各段耗气占比','Gas use by stage')}</b><strong>${gasText(c.total)}</strong></div>
 <div class="gBand" role="img" aria-label="${esc(titles.join(' / '))}">${c.rows.map((r,i)=>`<span style="width:${pct(r.use,c.total)}%;background:${phaseColor[r.stage]}" title="${esc(titles[i])}"></span>`).join('')}</div>
 <div class="gLegend">${c.rows.map(r=>`<span><i style="background:${phaseColor[r.stage]}"></i>${stageName(r.stage)} <b>${fmt(pct(r.use,c.total),1)}%</b></span>`).join('')}</div>
 <div class="gFlex gBudget"><b>${bi('可用气量对比','Against usable gas')}</b><strong class="${margin<0?'gRed':''}">${margin<0?bi('不足 ','Short by '):bi('差额 +','Balance +')}${gasText(Math.abs(margin))}</strong></div>
 <div class="gBand"><span style="width:${pct(c.total,c.gas)}%;background:${margin<0?'#b1432d':'#087a84'}"></span><i style="width:${pct(c.reserve,c.gas)}%"></i></div>
 <div class="gFlex gLabels"><span>${bi('起始 ','Start ')}${gasText(c.gas)}</span><span>${bi('可用 ','Usable ')}${gasText(c.available)}</span><span>${bi('预留 ','Reserve ')}${gasText(c.reserve)}</span></div>
 </section>`
}
function planBar(){
 const a=tripSite(),layout=translate(trip.config||'—'),max=levelMax(trip.level||'');
 return `<div class="gTrip">
 <div><small>${bi('行程 · 加州时间','Trip · Pacific time')}</small><strong>${esc(trip.date||'—')} ${esc(trip.at||'—')}</strong></div>
 <div><small>${bi('行程级别与配置','Level & setup')}</small><strong>${esc(translate(trip.level||'—'))} · ${esc(layout)}</strong></div>
 <div><small>${bi('潜点记录范围','Listed site range')}</small><strong>${esc(translate(catDepth(a)))}</strong></div>
 <div><small>${bi('网站级别筛选参考','Directory level filter')}</small><strong>${max&&!restricted()?depthText(max):'—'}</strong></div>
 </div>`;
}


function summary(x){
 const c=compute(x),tag=(x.sample?'教学示例':'试算')+' · '+tripSite().name+' · '+layouts[x.layout];
 if(c.tech)return tag+' · 仅记录 · '+(x.note||'暂无记录');
 if(c.errors)return tag+' · 参数不完整，未计算';
 return [tag+' · '+x.o2+'% O₂','最大深度 '+depthText(x.depth)+' · 底部 '+fmt(x.bottom)+' min · 合计 '+fmt(c.minutes)+' min',
 '理论耗气 '+gasText(c.total)+' · 起始 '+press(x.start)+' · 计划出水余压 '+press(x.reserve)+' · 估算余压 '+(c.end>=0?press(c.end):'气量不足'),
 '理论 MOD '+depthText(c.mod)+' · 工作上限 '+fmt(x.limit,2)+' ATA · 输入 NDL '+(x.ndl===null?'未填':fmt(x.ndl)+' min'),
 ...c.warnings,'仅作开路耗气比较。未计算应急供气、减压或真实折返条件，不能作为潜水指令。'].join('\n');
}
window.gasSummary=()=>{const x=profile(draft()),c=compute(x);return [translate(summary(x)),...contextIssues(x,c)].join('\n')};
function info(x){
 const c=compute(x);
 if(c.tech)return issueView(x,c);
 if(c.errors)return issueView(x,c);
 const blocks=[['估算总耗气',gasText(c.total)],['出水余压 · 估算',c.end>=0?press(c.end):'气量不足'],['理论 MOD',depthText(c.mod)],['最大氧分压',fmt(c.po2,3)+' ATA']];
 return `<div class="gStats">${blocks.map(([a,b])=>`<div><small>${a}</small><strong>${b}</strong></div>`).join('')}</div>
 ${issueView(x,c)}${plot(x,c)}
 <h4>分段耗气 · ${fmt(c.minutes)} min</h4>
 <div class="gTable"><table><thead><tr><th>${bi('阶段','Stage')}</th><th>${bi('平均深度','Avg depth')}</th><th>${bi('分钟','Min')}</th><th>${bi('耗气','Gas')}</th><th>${bi('段末压力','End pressure')}</th></tr></thead><tbody>${c.rows.map(r=>`<tr><td><i style="background:${phaseColor[r.stage]}"></i>${stageName(r.stage)}</td><td>${depthText(r.depth)}</td><td>${fmt(r.t)}</td><td>${gasText(r.use)}</td><td class="${r.remaining<x.reserve?'gRed':''}">${r.remaining>=0?press(r.remaining):bi('不足','Short')}</td></tr>`).join('')}</tbody></table></div>
 <h4>对称往返的折返压力试算</h4>
 <p>${!contextIssues(x,c).length&&c.turn!==null&&c.available>=c.total&&c.po2<=x.limit&&x.layout!=='side'&&x.ndl!==null&&x.down+x.bottom<x.ndl?'<b>'+press(c.turn)+'</b> · 扣除出水余压和各垂直段后，将水平段可用气量对半分。':'当前条件不显示折返值。须有 NDL，未超出输入限值，余气覆盖所列阶段，且气源可共用。'}</p>
 <small>只表示等深、同耗气的算术分界。逆流、协助潜伴或独立气瓶都会改变结果。不能照此决定何时折返。</small>`;
}
function comparison(x){
 const list=saved();if(!list.length)return '<p>保存一次后即可对比。草稿和已保存记录均留在当前浏览器，按潜点分开。</p>';
 return [x,...list].map((v,i)=>{
  const c=compute(v);
  return `<div class="gCompare"><div><b>${i?esc(v.name||'未命名'):'当前草稿'} · ${layouts[v.layout]}</b><p>${c.tech?esc(v.note||'暂无记录'):c.errors?'参数不完整':`${v.o2}% O₂ · ${depthText(v.depth)} × ${fmt(v.bottom)} min · 耗气 ${gasText(c.total)} · 余压 ${c.end>=0?press(c.end):'不足'} · MOD ${depthText(c.mod)}`}</p></div>
  ${i?`<div class="gButtons"><button class="text" data-gload="${i-1}">载入</button><button class="text" data-gdelete="${i-1}">删除</button></div>`:''}</div>`
 }).join('');
}
window.gasPage=()=>{
 const x=profile(draft()),tech=x.layout==='tech';
 return `<div class="wrap inside gPage"><div class="pageHeading"><div><h1>水肺气量试算</h1><p>${esc(tripSite().name)} · 海平面海水 · 仅供学习和比较，不作为执行计划或入水许可。</p></div><button class="place" data-go="plan">返回行程</button></div>
 ${planBar()}<div class="gLayout">
 <section class="panel"><div class="gFlex"><h2>${icon('sliders-horizontal')}参数</h2><button data-greset class="text">载入教学示例</button></div>
 ${restricted()?'':radio(x,'layout',layouts)}
 ${tech?`<h4>${bi('文字记录','Notes')}</h4><p>此处不提供循环呼吸器、独立减压气或技术潜水的气量推算。可记录受训团队计划的来源及待确认事项。</p><textarea rows="7" data-gkey="note" maxlength="1800" aria-label="技术潜水记录">${esc(x.note)}</textarea>`:`
 <p id="gExample">${x.sample?'当前为示例参数，使用前须逐项替换。':'未改动的字段保留示例值，请逐项核对。'}</p>
 <h4>气体与剖面</h4>${radio(x,'mix',{air:'空气',ean32:'EAN32',ean36:'EAN36',custom:'自选高氧'})}
 <div class="gFields">${['o2','limit','depth','bottom','rmv','ndl'].map(k=>field(x,k)).join('')}</div>
 <small>预设为标称气体，自选可填实测氧浓度 21–40%，仅作休闲免减压比较。最大深度限定至 40 m。按电脑或训练表自行输入 NDL，留空即未核对。</small>
 <h4>气瓶与预留</h4><div class="gFields">${['rating','liters','start','reserve'].map(k=>field(x,k)).join('')}</div>
 <small>按单瓶参数填写。双瓶假定同规格、等压且均衡耗用。预留量由你输入，未计算双人应急供气。</small>
 <h4>垂直段与停留</h4><div class="gFields">${['down','up','stop','hold','finish'].map(k=>field(x,k)).join('')}</div>
 <small>输入的是各段耗时。此处不判定升降速度、停留要求或减压义务。</small>`}
 </section>
 <section class="panel"><h2>${icon('activity')} ${tech?'记录模式':'气量与压力'}</h2><div id="gResults" aria-live="polite">${info(x)}</div>
 <div class="gSave"><input data-gkey="name" placeholder="给这次试算命名" maxlength="50" value="${esc(x.name==='示例'?bi('示例','Example'):x.name)}" aria-label="试算名称"><button class="primary" data-gsave>保存对比</button></div><small id="gFeedback" role="status"></small>
 <details><summary>算式、边界与来源</summary><p>海平面海水近似 1 ATA + 深度（m）÷ 10。耗气量 ≈ 表面 RMV × 平均绝对压力倍数 × 分钟。采用匀速升降近似，瓶内气量按理想气体折算，1 bar 约作 1 个大气压。未修正温度、压缩性和负荷。</p>
 <p>氧分压 = 氧体积分数 × 绝对压力。MOD（m）≈ 10 ×（工作氧分压上限 ÷ 氧体积分数 − 1）。仅表示氧分压的理论边界，示例按 1.4 ATA。不能据此扩大认证深度。</p>
 <p>只把下潜加底部时间同输入 NDL 粗略对照。未计算残余氮、氧暴露、重复潜水或多层剖面。按实测气体、有效训练、本人电脑和潜伴计划核对。</p>
 <div class="links">${link('https://dan.org/health-medicine/health-resource/dive-medical-reference-books/decompression-sickness/contributing-factors/',bi('DAN · 氧分压','DAN · Oxygen pressure'))}${link('https://dan.org/alert-diver/article/breathing-gases/','DAN · 呼吸气体')}${link('https://dan.org/alert-diver/article/nitrox/','DAN · 高氧')}${link('https://www.bsac.com/news-and-blog/so-you-think-you-use-too-much-gas/','BSAC · 耗气')}${link('https://dan.org/alert-diver/article/lessons-in-gas-management/','DAN · 气量管理')}</div></details>
 </section></div><section class="panel gSaved"><h2>${icon('clipboard-list')}已保存的对比</h2><div id="gCompare">${comparison(x)}</div></section></div>`;
};
document.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.gkey;if(!k)return;
 const x=profile(draft());
 if(k==='name'||k==='note')x[k]=el.value;
 else{
  const raw=el.valueAsNumber,d=scale(k,x);
  x[k]=Number.isFinite(raw)&&d?raw/d:null;
  if(trip.date&&!x.checkedFor)x.checkedFor=[trip.date,trip.at].join(' ');
  if(!metric&&k==='rating'){
   const cap=document.querySelector('[data-gkey=liters]').valueAsNumber;
   x.liters=x.rating>0&&Number.isFinite(cap)?cap*LCF/x.rating:null;
  }
  if(k!=='ndl'&&k!=='name')x.sample=false;
 }
 save(draftKey(),x);
 if(document.getElementById('gExample')&&!x.sample)document.getElementById('gExample').textContent='未改动的字段保留示例值，请逐项核对。';
 document.getElementById('gResults').innerHTML=info(x);
 document.getElementById('gCompare').innerHTML=comparison(x);
 document.getElementById('gFeedback').textContent='';
});
document.addEventListener('click',e=>{
 const b=e.target.closest('.gPage button');if(!b)return;
 const d=b.dataset,x=profile(draft()),list=saved();
 if('gdate' in d){save(draftKey(),{...x,checkedFor:[trip.date,trip.at].join(' ')})}
 else if(d.gchoice){x[d.gchoice]=d.gval;if(d.gchoice==='mix')x.o2=({air:21,ean32:32,ean36:36,custom:32})[d.gval];save(draftKey(),x)}
 else if('greset'in d)save(draftKey(),example);
 else if('gsave'in d){
  if(compute(x).errors){document.getElementById('gFeedback').textContent='请先修正输入。';return}
  if(list.length>=12){document.getElementById('gFeedback').textContent='每个潜点可保存 12 项，请先删除不用的记录。';return}
  save(listKey(),[{...x,checkedFor:x.checkedFor||[trip.date,trip.at].join(' ')},...list]);
  document.getElementById('gFeedback').textContent=saved().length===list.length+1?'已保存到当前浏览器。':'保存失败，请检查浏览器本地存储。';
  document.getElementById('gCompare').innerHTML=comparison(x);return
 }
 else if('gload'in d)save(draftKey(),list[+d.gload]);
 else if('gdelete'in d){if(!confirm(bi('删除这条已保存的试算记录？','Delete this saved calculation?')))return;list.splice(+d.gdelete,1);save(listKey(),list)}
 else return;
 render();
});
})();
