/* Region-specific recreational take summaries. Always confirm actual position. */
const capModes={
 all:['全部','map'],scuba:['水肺','life-buoy'],free:['自由潜','waves'],spear:['鱼叉渔猎','compass'],line:['钩线钓鱼','fish'],lobster:['徒手捕虾','moon'],boat:['船潜','sailboat'],wreck:['沉船','anchor'],ccr:['CCR','activity']
};
const capBase='https://wildlife.ca.gov/Conservation/Marine/MPAs/';
const capLob='https://wildlife.ca.gov/Conservation/Marine/Invertebrates/Lobster';
const capGear=['spear','line','lobster'];
const capIndex={};
function capRecord(ids,state,slug,detail,methods=[]){
 for(const id of ids.split(' '))capIndex[id]={state,detail,url:capBase+slug,methods,label:({limited:'限定例外',closed:'禁止捕捞',mixed:'跨区核界'})[state]};
}
const capClosed='保护区内禁止休闲捕捞和采集。鱼叉、钩线和徒手捕虾均不适用。';
const capLimited='保护区内有钩线或鱼叉捕合规有鳍鱼、捕刺龙虾及海胆的限定例外，禁止从潮池采集。';
const capOff='仅限外海区。指定中上层有鳍鱼有钩线或鱼叉例外，白海鲈仅列鱼叉例外。龙虾不在例外内。逐种核对清单。';
const capLa='San-Diego-Scripps-Coastal-Matlahuayl';
capRecord('shaws divers woods crescent','closed','Laguna-Beach','Laguna Beach SMR 及禁捕 SMCA 均不允许休闲捕捞，出发前核对保护区起止位置。');
capRecord('jolla','closed',capLa,capClosed);
capRecord('catalog-7','closed','Casino-Point',capClosed);
capRecord('catalog-35','closed','Long-Point',capClosed);
capRecord('crystal','limited','Crystal-Cove','Crystal Cove SMCA · '+capLimited+' 南侧邻接 Laguna Beach 禁捕区。',capGear);
capRecord('salt','limited','Dana-Point','Dana Point SMCA · '+capLimited+' 北侧邻接 Laguna Beach 禁捕区。',capGear);
capRecord('catalog-31','limited','Arrow-Point-to-Lion-Head-Point','仅核对 Arrow Point 至 Lion Head Point SMCA。合规有鳍鱼有钩线和鱼叉例外，龙虾等无脊椎动物禁捕。',['spear','line']);
capRecord('catalog-33','limited','Cat-Harbor','Cat Harbor SMCA 内，鱼叉及钩线可按规定取有鳍鱼，鱿鱼例外仅列钩线。龙虾、海胆有例外。另查港内活动限制。',capGear);
capRecord('catalog-34','limited','Farnsworth','Farnsworth Offshore SMCA · '+capOff,['spear','line']);
capRecord('catalog-102','limited','Blue-Cavern','Blue Cavern Offshore SMCA · '+capOff+' 相邻 Onshore 区禁捕。',['spear','line']);
capRecord('catalog-32','mixed','Blue-Cavern','Blue Cavern Onshore 禁捕，Offshore 仅部分鱼种与渔法有例外。核实全程位置前只观察。');
capRecord('shores catalog-88','mixed',capLa,'Matlahuayl SMR 禁捕。San Diego–Scripps Coastal SMCA 仅为指定四种沿海中上层鱼类提供休闲钩线例外。两区均不可鱼叉渔猎或捕龙虾。');
function captainRule(a){
 if(capIndex[a.id])return capIndex[a.id];
 if(a.reg==='mexico')return {state:'foreign',label:'墨西哥水域',methods:[],detail:'不适用加州规定。证照、入境和保护区规则请向船方和主管部门确认。',url:null};
 const mixed=a.zone?.length>1;
 return {state:mixed?'mixed':'verify',label:mixed?'跨区核界':'捕捞待查',url:a.urls?.find(v=>v.startsWith(capBase))||boundary,methods:[],detail:a.id==='catalog-9'?'Riviera 船方不鼓励在此渔猎或捕龙虾。船方建议与法定禁捕分开核实。':'尚未确认实际边界、鱼种和渔法。只按观察行程规划。'};
}
window.captainRule=captainRule;
function capMatches(a,key){
 return !key||key==='all'||(capGear.includes(key)?captainRule(a).methods.includes(key):key==='ccr'?a.scuba&&a.access==='boat'&&a.hi>=30:key==='boat'?a.access==='boat':a[key])
}
function capReset(){
 filterSet={q:'',area:'',access:'',type:'',kind:'',level:'',fav:false};limitCount=18
}
window.openDiscipline=function(key){
 capReset();filterSet.type=key==='all'||!Object.hasOwn(capModes,key)?'':key;
 if(page==='map'){render();scrollTo(0,0)}else location.hash='map'
};
const capPorts=[
 ['oc','Dana Point Harbor','橙县近岸 · Riviera','A.C.E. Wreck','catalog-9','https://rivierayachtcharters.com/','https://rivierayachtcharters.com/info/'],
 ['catalina','Long Beach','Catalina · Sundiver','Farnsworth Bank','catalog-34','https://sundiverinternational.com/dive-boats/','https://sundiverinternational.com/contact-us/'],
 ['sd','Mission Bay','圣迭戈 · Marissa','HMCS Yukon','catalog-15','https://marissacharters.com/trip-types','https://marissacharters.com/contact-us'],
 ['channel','Ventura / Oxnard','海峡群岛 · Spectre','季节性换港，请核对登船通知',null,'https://www.spectreboat.com/','https://www.spectreboat.com/what-to-expect']
];
function capPort(a){return capPorts.find(p=>p[0]===a.reg)}
const capLinks=p=>`<div class="links">${link(p[5],'查船方')}${link(p[6],'登船信息')}</div>`;
function capBrief(){
 const k=filterSet.type||'all',ship=['boat','ccr','wreck'].includes(k)||filterSet.access==='boat',hunt=capGear.includes(k);
 const desc={
 all:'先选水肺或自由潜，再分岸潜与船潜。海滩能见度仅供该处参考，出海需另问船方。',
 scuba:'看清登船港、最大深度和出水方式。请向潜导确认上一潜的水下水平能见度和报告时间。',
 free:'确认下潜线、船只活动、专职潜伴和水面监护安排。水下能见度影响目视跟踪，需现场确认。',
 spear:'仅列保护区规则中有鱼叉例外的地点。逐种核对，先确认水下视野与周边人员。不能以“有鱼”推断允许渔猎。',
 lobster:'仅列保护区内有刺龙虾例外的地点。潜水捕捉限徒手，需另核对开放季、报告卡、量尺与临时禁令。',
 line:'仅列有休闲钩线例外的水域。核对岸钓或船钓限制、目标鱼种和季节。潜点入口不一定是开放钓位。',
 boat:'先查集合地，再问当日主备潜点、上一潜能见度、流向、接回方式与返港风浪。',
 wreck:'残骸名录含历史线索及搜索区。核对潜点开放、缠绕风险、水平能见度及深度。名录不提供穿越路线。',
 ccr:'筛选最大深度不少于 30 米的水肺船潜资料。另确认船方接纳机型、保障气源、团队和应急安排。'
 };
 return `<section class="capBrief"><div class="capIntro"><span>${icon(ship?'anchor':hunt?'shield-check':'eye',22)}</span><div><b>${hunt?'先查区域，再查渔法':ship?'船长简报':'水下能见度'}</b><p>${desc[k]}</p></div><button data-feed-filter="viz">能见度报告 ${icon('arrow-right',15)}</button></div>
 ${hunt?`<div class="capHint">例外只说明保护区这一层规则，未核实实际位置、当日开放、渔证和地方限制。 ${link(boundary,'核对边界')}　${link(k==='lobster'?capLob:south,'当季渔规')}</div>`:''}
 ${ship?`<div class="capPorts">${capPorts.map(p=>`<article><small>${p[2]}</small><b>${p[1]}</b>${p[4]?`<button class="text" data-atlas="${p[4]}">区域例点 · ${p[3]}</button>`:`<span>${p[3]}</span>`}${capLinks(p)}<button class="zoneBtn" data-zone3="${p[0]==='sd'?740:p[0]==='channel'?650:655}">${icon('wind',14)}航区风浪</button></article>`).join('')}</div><div class="capHint">出发港与区域例点分别列出，不保证船方前往例点。以订位确认和当日船长简报为准。</div>`:''}</section>`
}
function capBar(){
 return `<div class="capBar" role="group" aria-label="选择活动">${Object.entries(capModes).map(([key,[label,svg]])=>`<button data-cap="${key}" aria-pressed="${(filterSet.type||'all')===key}">${icon(svg,17)}${label}</button>`).join('')}</div>`
}
function capBadge(a){
 const r=captainRule(a);
 return `<span class="capTag cap-${r.state}">${r.label}</span>`
}
function capDetail(a){
 const r=captainRule(a),p=a.access==='boat'&&capPort(a);
 return `<h4>${capBadge(a)}　${esc(a.zone?.join(' / ')||getLive(a.id)?.zone||'当地水域')}</h4>
 <p>${r.detail} ${r.url?link(r.url,'核对规定'):''}</p>
 ${r.methods.length?`<p>区域例外 · ${r.methods.map(m=>capModes[m][0]).join(' / ')}。还需核对实际位置、日期、鱼种、尺寸、限额、证照和地方管制。${link(boundary,'查边界')}　${link(south,'当季规定')}</p>`:''}
 <h4>水下能见度</h4><p>${a.access==='boat'?'询问上一潜的时刻、水深和水平能见度。港口及岸边数据不代表离岸潜点。':'只参考同一地点、相近时刻和深度的水下报告。浪高和空气能见度不能换算为水下视距。'}</p>
 <button data-do="close" data-feed-filter="viz" class="text">查能见度报告 ${icon('arrow-right',15)}</button>
 ${p?`<h4>区域出发港 · ${p[1]}</h4><p>${p[2]} · 仅作区域咨询，先确认船方是否前往此点。</p>${capLinks(p)}`:''}`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-cap]');if(!b)return;
 const k=b.dataset.cap;filterSet.type=k==='all'?'':k;filterSet.level='';filterSet.kind='';
 if(['boat','ccr'].includes(k))filterSet.access='';
 limitCount=18;render()
});
