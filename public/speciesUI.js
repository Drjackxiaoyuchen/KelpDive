// The catalogue is separate from the six reviewed regulation cards.
(function(){
const groups=['全部','鱼类','鲨与鳐','无脊椎动物','海藻与海草'];
const coasts={'South Coast':'南海岸','Central Coast':'中部海岸','North Coast':'北海岸'};
const rules={sp22:'calico',sp18:'sheephead',sp116:'halibut',sp38:'whiteseabass',sp19:'lobster',sp44:'garibaldi'};
const synonyms={sp22:'海带鲈 calico bass checkerboard bass',sp116:'加州牙鲆',sp38:'白石首鱼',sp44:'加州州鱼',sp19:'龙虾',sp57:'豹鲨',sp18:'羊头鲷',sp91:'mahi mahi dorado'};
const state={term:'',south:false,group:'全部',max:12};
const normal=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s’'().-]/g,'');
const fieldPhotos={
 "sp57": {
  "id": "sp57",
  "credit": "Yellowbluetofu",
  "url": "https://www.inaturalist.org/observations/328130482",
  "photoId": 594533135,
  "license": "CC0 1.0",
  "title": "Triakis semifasciata"
 },
 "sp45": {
  "id": "sp45",
  "credit": "laiet17",
  "url": "https://www.inaturalist.org/observations/307220521",
  "photoId": 554112942,
  "license": "CC0 1.0",
  "title": "Stereolepis gigas"
 },
 "sp142": {
  "id": "sp142",
  "credit": "Jon Eilers",
  "url": "https://www.inaturalist.org/observations/300416217",
  "photoId": 541287949,
  "license": "CC0 1.0",
  "title": "Gymnothorax mordax"
 },
 "sp146": {
  "id": "sp146",
  "credit": "Yellowbluetofu",
  "url": "https://www.inaturalist.org/observations/328131027",
  "photoId": 594534141,
  "license": "CC0 1.0",
  "title": "Octopus bimaculoides"
 },
 "sp58": {
  "id": "sp58",
  "credit": "Yellowbluetofu",
  "url": "https://www.inaturalist.org/observations/328269510",
  "photoId": 594811019,
  "license": "CC0 1.0",
  "title": "Myliobatis californica"
 },
 "sp137": {
  "id": "sp137",
  "credit": "Ben Sims",
  "url": "https://www.inaturalist.org/observations/296326755",
  "photoId": 533557870,
  "license": "CC0 1.0",
  "title": "Macrocystis pyrifera"
 },
 "sp67": {
  "id": "sp67",
  "credit": "Amanda Whitmire",
  "url": "https://www.inaturalist.org/observations/351909480",
  "photoId": 642257781,
  "license": "CC0 1.0",
  "title": "Mytilus californianus"
 }
};
function portrait(r,large=false){
 const species=rules[r.id],pic=fieldPhotos[r.id];
 if(!species&&!pic)return '';
 const src=species?'assets/'+species+'.jpg':'assets/'+r.id+'.webp';
 const caption=species?credit(species):link(pic.url,esc(pic.credit)+' · iNaturalist #'+pic.photoId)+' · '+link('https://creativecommons.org/publicdomain/zero/1.0/',pic.license);
 return `<div class="kdsp-image${large?' kdsp-hero':''}"><img data-kdsp-img src="${src}" loading="${large?'eager':'lazy'}" alt="${esc(pic?.title||r.en)}"><span hidden>${bi('照片暂不可用','Photo unavailable')}</span></div>${large?`<small>${esc(pic?.title||r.en)} · ${caption}</small>`:''}`;
}
function results(){
 const q=normal(state.term),rows=window.SPECIES.filter(r=>(!state.south||r.regions.includes('South Coast'))&&(state.group==='全部'||r.group===state.group)&&normal(r.zh+r.en+r.sci+(synonyms[r.id]||'')).includes(q));
 const n=Math.min(state.max,rows.length);
 return `<div class="kdsp-summary" aria-live="polite">显示 ${n} / ${rows.length} 条</div><div class="kdsp-grid">${rows.slice(0,n).map(r=>`<button type="button" class="kdsp-item" data-kdsp-view="${r.id}">${portrait(r)}<div class="kdsp-copy"><small>${esc(r.group)}</small><strong>${esc(r.zh)}</strong><span>${esc(r.en)}</span><i>${esc(r.sci)}</i></div></button>`).join('')}</div>${n===0?'<div class="kdsp-empty">没有匹配的条目。试试缩短关键词或清除筛选。</div>':''}<div class="kdsp-end">${n<rows.length?`<button type="button" data-kdsp-more>再看 ${Math.min(12,rows.length-n)} 条 ${icon('chevron-down',15)}</button>`:''}${state.term||state.south||state.group!=='全部'?'<button type="button" data-kdsp-clear>清除筛选</button>':''}</div>`;
}
window.speciesIndex=function(){
 return `<section class="kdsp" id="kdsp"><div class="kdsp-top"><h2>${icon('book-open',22)}加州海洋图鉴 <span>${SPECIES.length} 条</span></h2><label class="kdsp-search">${icon('search',16)}<input type="search" id="kdsp-term" aria-label="搜索图鉴" placeholder="搜中文、英文名或学名" value="${esc(state.term)}"></label></div>
 <p>收录加州海洋物种及类群。海岸标签来自 CDFW，不代表该潜点有目击记录或允许捕捞。</p>
 <div class="kdsp-filters">${groups.map(g=>`<button type="button" data-kdsp-cat="${g}" aria-pressed="${g===state.group}">${g}</button>`).join('')}<label><input type="checkbox" id="kdsp-south" ${state.south?'checked':''}>仅南海岸</label></div>
 <div id="kdsp-list">${results()}</div><div class="kdsp-foot">${bi('分类资料','Taxonomy')} · ${link('https://marinespecies.wildlife.ca.gov/','CDFW Marine Species Portal')} · ${bi('点选条目查阅原站图鉴。本站照片署名见详情。','Open a profile for the original field guide. Photo credits appear in the details.')}</div></section>`;
};
function refresh(){
 const el=document.querySelector('#kdsp-list');if(!el)return;
 el.innerHTML=results();document.querySelector('#kdsp-south').checked=state.south;
 document.querySelectorAll('[data-kdsp-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kdspCat===state.group)));
}
document.addEventListener('input',e=>{
 if(e.target.id==='kdsp-term')state.term=e.target.value;
 else if(e.target.id==='kdsp-south')state.south=e.target.checked;else return;
 state.max=12;refresh();
});
document.addEventListener('error',e=>{if(e.target?.matches?.('img[data-kdsp-img]')){e.target.hidden=true;e.target.nextElementSibling.hidden=false}},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.kdspReg){const f=(window.FISH||[]).find(f=>f.id===d.kdspReg);if(f)fishDetail(f);return}
 if(d.kdspView){
  const r=SPECIES.find(r=>r.id===d.kdspView);if(!r)return;
  const f=(window.FISH||[]).find(f=>f.id===rules[r.id]);
  show(esc(r.zh),`${portrait(r,true)}<h4>${esc(r.en)}</h4><i>${esc(r.sci)}</i><p>${esc(r.group)} · ${r.regions.map(c=>coasts[c]).join('、')}</p>
  <div class="callout"><b>${esc(site.name)} · ${esc(rule(site))}</b><p>${esc(restriction(site))}</p>${f?`<button type="button" class="text" data-kdsp-reg="${f.id}">查看物种规定 ${icon('arrow-right',15)}</button>`:'<p>此条目只供观察和辨识。捕捞限制须另查官方规定。</p>'}</div>
  <div class="links">${link(r.url,bi('查看 CDFW 图鉴','View CDFW field guide'))}${link(mpa(site),'当地规定')}</div><p class="kdsp-foot">${bi('分类资料来自 CDFW Marine Species Portal。中文名仅供参考。','Taxonomy from the CDFW Marine Species Portal. Chinese names are provided for reference.')}</p>`);
  return;
 }
 if(!b.closest('#kdsp'))return;
 if('kdspMore' in d){state.max+=12;refresh();return}
 if(d.kdspCat)state.group=d.kdspCat;
 else if('kdspClear' in d){state.term='';state.south=false;state.group='全部';document.querySelector('#kdsp-term').value=''}
 else return;
 state.max=12;refresh();
});
})();
