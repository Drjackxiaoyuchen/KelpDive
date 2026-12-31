
window.KD_EN=false;
try{KD_EN=(localStorage.getItem('kd:lang')||navigator.language).startsWith('en')}catch{}
document.getElementById('language').textContent=KD_EN?'中文':'EN';
document.getElementById('language').onclick=()=>{localStorage.setItem('kd:lang',KD_EN?'zh':'en');location.reload()};
if(KD_EN){
document.documentElement.lang='en';
document.title='KelpDive · Southern California dive & surf map';
const dict=Object.assign(Object.create(null),window.EN_TEXT,{
'南加州潜水地图':'Southern California dive map','实报':'Reports','洋流海况':'Ocean','潜点库':'Spots','冲浪':'Surf','社区':'Community','直播':'Live','图鉴与渔规':'Fish & rules','潜店与装备':'Gear','安全知识':'Safety','日志':'Log','行程规划':'Planner','更多':'More','英制':'US','公制':'Metric','我的位置':'My location','潜友实报':'Field reports','发布实报':'Post report','查看实报':'View reports','北':'N','南':'S','东':'E','西':'W','高':'High','低':'Low','无':'None','晴':'Clear','和':'and','与':'and','请选择地点':'Choose a location','请填写至少一项现场信息':'Please enter at least one observation','发布太频繁，请稍后再试':'Please wait before posting again','能见度或浪高超出范围':'Check the visibility or wave height','照片格式不支持，请换一张 JPEG 或 PNG 再试':'Please try a different JPEG or PNG photo','暂时无法发布，请重试':'Posting unavailable. Try again.','仅接受过去 7 天内的观察':'Please choose an observation in the past week','登录':'Sign in','潜店':'Shops','潜点':'Sites','沿岸快报':'Coastal news','当前位置':'Current location','实测':'Stations','地图':'Map','今日':'Today','全部':'All'
});
Object.assign(dict,{'崖顶观景':'Bluff overlook','岩礁':'Reef','长板':'Longboard','码头':'Pier','沙滩':'Beach','当前未取得数据。请检查网络并重试。':'Data unavailable. Check your connection and retry.','发布观察':'Post observation','能见度与鱼讯':'Visibility & fish','查看潜友实报':'View reports'})
const keys=Object.keys(dict).filter(k=>k.length>1&&/[\u3400-\u9fff]/.test(k)).sort((a,b)=>b.length-a.length);
const matcher=new RegExp(keys.map(k=>k.replace(/[.*+?^`{}()|[\]\\$]/g,'\\$&')).join('|'),'g');
const tr=txt=>{
if(!txt||!/[\u3400-\u9fff]/.test(txt))return txt;
const t=txt.trim();
if(t in dict)return txt.replace(t,()=>dict[t]);
return txt.replace(matcher,k=>' '+dict[k]+' ').replace(/(\d+)\s*条/g,'$1 records').replace(/(\d+)月(\d+)日/g,'$1/$2').replace(/(\d+)时/g,'$1:00').replace(/(\d+)个/g,'$1 ').replace(/([东南西北])(?=\s*\d)/g,k=>dict[k]+' ').replace(/，/g,', ').replace(/。/g,'. ').replace(/：/g,': ').replace(/ +/g,' ').trim()
};
window.kdTranslate=tr;
function walk(n){
if(n.nodeType===3){const s=tr(n.data);if(n.data!==s)n.data=s;return}
if(n.nodeType!==1||n.matches('script,style,textarea,[translate=no]'))return;
if(n.tagName==='OPTION'&&!n.hasAttribute('value'))n.value=n.textContent;
for(const attr of ['placeholder','aria-label','title','alt'])if(n.hasAttribute(attr)){const s=n.getAttribute(attr),t=tr(s);if(t!==s)n.setAttribute(attr,t)}
for(const c of n.childNodes)walk(c)
}
walk(document.body);
new MutationObserver(events=>{for(const e of events){
if(e.target.parentElement?.closest('[translate=no],textarea,style,script'))continue;
if(e.type==='childList'){if(e.target.closest?.('[translate=no],textarea,style,script'))continue;for(const el of e.addedNodes)walk(el)}
else walk(e.target)
}}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']})
}

