// The catalogue is separate from the six reviewed regulation cards.
(function(){
const groups=['全部','鱼类','鲨与鳐','无脊椎动物','海藻与海草'];
const coasts={'South Coast':'南海岸','Central Coast':'中部海岸','North Coast':'北海岸'};
const rules={sp22:'calico',sp18:'sheephead',sp116:'halibut',sp38:'whiteseabass',sp19:'lobster',sp44:'garibaldi'};
const synonyms={sp22:'海带鲈 calico bass checkerboard bass',sp116:'加州牙鲆',sp38:'白石首鱼',sp44:'加州州鱼',sp19:'龙虾',sp57:'豹鲨',sp18:'羊头鲷',sp91:'mahi mahi dorado'};
const state={term:'',south:false,group:'全部',max:12};
const normal=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s’'().-]/g,'');
// Editorial ordering for Southern California reef and shoreline visitors, not sightings.
const feature=['sp44','sp22','sp18','sp60','sp66','sp85','sp73','sp86','sp7','sp35','sp68','sp57','sp77','sp81','sp58','sp19','sp45','sp142','sp116','sp137'];
const catalogue=[...SPECIES].sort((a,b)=>priority(a)-priority(b));
function priority(r){
 const idx=feature.indexOf(r.id);
 return idx>=0?idx:(r.regions.includes('South Coast')?100:200);
}
function portrait(r,large=false){
 const pic=FIELD_PHOTOS[r.id];
 if(!pic)return large?'':`<div class="kdsp-missing">${icon('book-open',23)}${bi('查看原站图鉴','Publisher guide')}</div>`;
 const provider=pic.photoId?' · iNaturalist #'+pic.photoId:'';
 const img=`<div class="kdsp-image${large?' kdsp-hero':''}"><img data-kdsp-img src="${esc(pic.file)}" loading="${large?'eager':'lazy'}" decoding="async" alt="${esc(pic.title)}"><span hidden>${bi('照片暂不可用','Photo unavailable')}</span></div>`;
 if(!large)return img;
 return `<figure class="kdsp-figure">${img}<figcaption>
 <div>${bi('图中物种','Pictured')} · <i>${esc(pic.title)}</i></div>
 <div translate="no">${link(pic.url,esc(pic.credit)+provider)} · ${link(pic.licenseUrl,esc(pic.license))}</div>
 <small>${bi('图片经缩放或转码，缩略图可能裁切。拍摄地点可能在南加州以外。','Resized or re-encoded. Thumbnails may be cropped. Some images were taken outside Southern California.')}</small>
 </figcaption></figure>`;
}
function speciesCard(r){
 return `<button type="button" class="kdsp-item" data-kdsp-view="${r.id}">${portrait(r)}
 <div class="kdsp-copy"><small>${esc(r.group)}</small>
 <strong translate="no">${esc(bi(r.zh,r.en))}</strong>
 <span translate="no">${esc(bi(r.en,r.zh))}</span>
 <i translate="no">${esc(FIELD_PHOTOS[r.id]?.title||r.sci)}</i>
 </div></button>`;
}
function results(){
 const q=normal(state.term),rows=catalogue.filter(r=>(!state.south||r.regions.includes('South Coast'))&&(state.group==='全部'||r.group===state.group)&&normal(r.zh+r.en+r.sci+(FIELD_PHOTOS[r.id]?.title||'')+(synonyms[r.id]||'')).includes(q));
 const n=Math.min(state.max,rows.length);
 return `<div class="kdsp-summary" aria-live="polite">显示 ${n} / ${rows.length} 条</div><div class="kdsp-grid">${rows.slice(0,n).map(speciesCard).join('')}</div>${n===0?'<div class="kdsp-empty">没有匹配的条目。试试缩短关键词或清除筛选。</div>':''}<div class="kdsp-end">${n<rows.length?`<button type="button" data-kdsp-more>再看 ${Math.min(12,rows.length-n)} 条 ${icon('chevron-down',15)}</button>`:''}${state.term||state.south||state.group!=='全部'?'<button type="button" data-kdsp-clear>清除筛选</button>':''}</div>`;
}
window.speciesIndex=function(){
 return `<section class="wrap kdsp" id="kdsp"><div class="kdsp-top"><h2>${icon('book-open',22)}${bi('加州海洋图鉴','California marine life')} <span>${SPECIES.length} ${bi('条','entries')}</span></h2><label class="kdsp-search">${icon('search',16)}<input type="search" id="kdsp-term" aria-label="搜索图鉴" placeholder="搜中文、英文名或学名" value="${esc(state.term)}"></label></div>
 <p>${bi('南加州近岸常见种优先。点开照片查看完整画面、图中物种和作者许可。海岸标签表示分布范围，不代表实时目击或允许捕捞。','Southern California coastal species appear first. Open a card for the full photo, pictured species and credits. Regional ranges do not indicate sightings or permission to harvest.')}</p>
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
  show(esc(bi(r.zh,r.en)),`${portrait(r,true)}<h4 translate="no">${esc(bi(r.en,r.zh))}</h4><i>${esc(r.sci)}</i><p>${esc(r.group)} · ${r.regions.map(c=>coasts[c]).join(bi('、',', '))}</p>
  <div class="callout"><b>${esc(site.name)} · ${esc(rule(site))}</b><p>${esc(restriction(site))}</p>${f?`<button type="button" class="text" data-kdsp-reg="${f.id}">查看物种规定 ${icon('arrow-right',15)}</button>`:'<p>此条目只供观察和辨识。捕捞限制须另查官方规定。</p>'}</div>
  <div class="links">${link(r.url,bi('查看 CDFW 图鉴','View CDFW field guide'))}${link(mpa(site),'当地规定')}</div><p class="kdsp-foot">${bi('分类资料来自 CDFW Marine Species Portal。中文名仅供参考。','Taxonomy from the CDFW Marine Species Portal. Chinese names are provided for reference.')}</p>`);
  return;
 }
 if(!b.closest('#kdsp'))return;
 if('kdspMore' in d){const first=state.max;state.max+=12;refresh();document.querySelectorAll('.kdsp-item')[first]?.focus({preventScroll:true});return}
 if(d.kdspCat)state.group=d.kdspCat;
 else if('kdspClear' in d){state.term='';state.south=false;state.group='全部';document.querySelector('#kdsp-term').value=''}
 else return;
 state.max=12;refresh();
});
})();
