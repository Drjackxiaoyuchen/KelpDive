// Recreational reference for general LA/OC waters. Dates never confer site permission.
(() => {
 const root='https://wildlife.ca.gov/', rules=root+'Fishing/Ocean/Regulations/', mpa=root+'Conservation/Marine/MPAs/'
 const book=page=>'https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=239985&inline=#page='+page
 const t=(zh,en)=>window.KD_EN?en:zh
 const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const link=(url,label)=>'<a href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">'+safe(label)+' ↗</a>'
 function image(id,large=false){
  const p=window.FIELD_PHOTOS?.[id]
  if(!p)return ''
  const img='<img alt="'+safe(p.title)+'" src="'+safe(p.file)+'" decoding="async" loading="'+(large||['sp44','sp45'].includes(id)?'eager':'lazy')+'">'
  const caption=link(p.url,p.credit+(p.photoId?' · iNaturalist #'+p.photoId:''))+' · '+link(p.licenseUrl,p.license)
  return '<figure>'+(large?img:'<button type="button" class="la4-photo" data-la-photo="'+id+'" aria-label="'+t('放大','Enlarge')+' '+safe(p.title)+'">'+img+'<span aria-hidden="true">＋</span></button>')+
   '<figcaption>'+caption+'</figcaption></figure>'
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest?.('button[data-la-photo]')
  if(!button)return
  const id=button.dataset.laPhoto, p=window.FIELD_PHOTOS?.[id]
  if(!p)return
  const d=document.createElement('dialog')
  d.className='la4-zoom'
  d.setAttribute('translate','no')
  d.setAttribute('aria-label',p.title)
  d.innerHTML='<form method="dialog"><strong>'+safe(button.closest('article').querySelector('strong').textContent)+'</strong><button autofocus>'+t('关闭','Close')+' ×</button></form>'+image(id,true)
  d.addEventListener('close',()=>{d.remove();button.focus({preventScroll:true})},{once:true})
  d.addEventListener('click',e=>{if(e.target===d)d.close()})
  document.body.appendChild(d)
  d.showModal()
 })
 window.laFishHTML=()=>{
  const all=t('1 月 1 日 – 12 月 31 日','Jan 1 – Dec 31')
  const bass=t('三种鲈鱼合计 5 条，条纹沙鲈最多 4 条。','5 across the three bass species, including at most 4 barred sand bass.')
  const fish=[
   ['sp22','巨藻鲈','Kelp Bass',t('褐色背部有不规则白斑','Irregular pale patches on a brown back'),14,bass],
   ['sp7','条纹沙鲈','Barred Sand Bass',t('体侧深色竖带，无密集细斑','Dark vertical bars without dense spotting'),14,bass],
   ['sp35','斑点沙鲈','Spotted Sand Bass',t('体侧密布细小黑斑','Numerous small dark spots on the flanks'),14,bass],
   ['sp116','加州比目鱼','California Halibut',t('扁平，侧线在胸鳍上方拱起','Flat body with lateral line arcing above the pectoral fin'),22,t('Point Sur 以南限 5 条。太平洋比目鱼另有规定。','5 south of Point Sur. Pacific halibut has separate rules.')],
   ['sp38','白海鲈','White Seabass',t('腹部纵脊，胸鳍内侧根部黑斑','Belly ridge and dark spot inside the pectoral fin base'),28,
    t('Point Conception 以南全年开放，春季减额。','Open all year south of Point Conception with a spring reduction.'),null,
    [[t('1 月 1 日 – 3 月 14 日','Jan 1 – Mar 14'),t('3 条','3 fish')],[t('3 月 15 日 – 6 月 15 日','Mar 15 – Jun 15'),t('限 1 条','1 fish only')],[t('6 月 16 日 – 12 月 31 日','Jun 16 – Dec 31'),t('3 条','3 fish')]]],
   ['sp18','加州羊头鱼','California Sheephead',t('白下巴，成年雄鱼黑头黑尾、红色中段','White chin. Adult males have a red midsection and black head and tail.'),12,t('限 2 条，各方式合计。','2 fish across all methods.'),null,
    [[t('岸钓','Shore angling'),all+t('。不得借助船艇捕、运或持有。','. No watercraft assistance for take, transport or possession.')],
     [t('船钓','Boat angling'),t('3 月 1 日 – 12 月 31 日开放，1 月 1 日 – 2 月 28 日关闭。','Open Mar 1 – Dec 31. Closed Jan 1 – Feb 28.')],
     [t('潜水与渔猎','Diving & spearing'),all+t('。1 月 1 日 – 2 月 28 日按此例外捕获或持有时，任何船艇上只可带鱼叉类渔具。','. Jan 1 – Feb 28, when taking or possessing under this exception, the only fishing gear allowed aboard any craft is spearfishing gear.')]]],
   ['sp56','黄尾鰤','Yellowtail',t('体形修长，黄色尾鳍深叉','Slender body and deeply forked yellow tail'),24,t('共 10 条，其中叉长不足 24 英寸的最多 5 条。','10 total, including up to 5 under 24 in fork length.')]
  ]
  const name=(zh,en)=>'<strong>'+t(zh,en)+'</strong> · '+t(en,zh)
  const protectedCard=(id,zh,en,marks)=>'<article>'+image(id)+'<div>'+name(zh,en)+'<small>'+marks+'</small></div></article>'
  return `<details class="la4" translate="no">
   <summary>${t('洛杉矶与橙县 · 识鱼与尺寸速查','LA & Orange County · Fish identification and sizes')} <span>${t('7 种鱼及 2 种禁捕鱼 · 2026','7 species and 2 protected fish · 2026')}</span></summary>
   <div class="la4-body">
    <div class="la4-stop"><b>${t('全年禁捕 · 任何尺寸均不可捕捞','No take · All sizes, all year')}</b>
     ${link(book(2),t('禁捕清单','Protected list'))}
     <div class="la4-protected">
      ${protectedCard('sp45','巨型海鲈','Giant Sea Bass',t('成鱼深灰至黑色，幼鱼可呈橙色并有大黑斑。','Adults are dark gray to black. Juveniles can be orange with large black spots.'))}
      ${protectedCard('sp44','加里波第雀鲷','Garibaldi',t('成鱼亮橙色，体高而侧扁。','Adults have a bright orange, deep, flattened body.'))}
     </div>
     ${t('仅列两种。鱼种或边界不明时不出手。点照片可放大。','Two examples only. Leave fish alone if unsure of the species or boundary. Tap any photo to enlarge.')}
    </div>
    <p>${link(rules+'Fishing-Map/Southern',t('CDFW 南区 2026 年资料','CDFW Southern Region 2026'))} · ${t('仅限洛杉矶与橙县一般开放海域休闲捕捞，含起止日。限额为每人每日捕获及持有各自上限，另受总限额约束。2027 年请先查新版，不沿用此表。另查','Recreational fishing in generally open LA and OC waters only. Dates include both endpoints. Each per-person limit applies to daily catch and possession, subject to aggregate limits. For 2027 check the new rules before use. See')} ${link(rules+'Inseason',t('季内变更','in-season changes'))}。</p>
    <p><b>${t('先核对路线和渔具。','Check boundaries and gear first.')}</b> ${link(mpa+'Casino-Point','Casino Point')} ${t('和 Point Vicente 保护区内禁止休闲采捕。相邻的 Abalone Cove 只允许鱼叉捕白海鲈及指定远洋鱼等，不能叉取巨藻鲈。','and Point Vicente reserves prohibit recreational take. At adjacent Abalone Cove, spear exceptions cover white seabass and specified pelagic fish, excluding kelp bass.')} ${link(mpa+'Point-Vicente-Abalone-Cove','Point Vicente / Abalone Cove')} · ${link(book(13),t('鱼叉规定','Spearfishing rules'))}</p>
    <p>${link(book(4),t('量法','Measurements'))} · ${t('鱼身自然平放，闭口从吻或颌最前端直量。全长 TL 到最长尾尖，叉长 FL 到尾鳍中央。仅列全长和叉长。尺寸以英寸为准。','Lay fish flat and measure from the foremost point of the closed mouth or snout to the longest tail tip (TL) or tail center (FL). Only TL and FL are listed. Inches govern.')}</p>
    <div class="la4-list">${fish.map(([id,zh,en,mark,min,limit,,periods])=>`
      <article>${image(id)}
       <div>${name(zh,en)}<small>${mark}</small>
        <b>${min} in ${id==='sp56'?'FL':'TL'}</b> · ${(min*2.54).toFixed(2)} cm
        ${id==='sp56'?'<small>'+t('有小鱼例外','Smaller fish exception')+'</small>':''}
       </div>
       <div><small>${t('2026 开放季与限额','2026 season and limits')}</small>
        ${periods?'':'<b>'+all+'</b>'}
        ${limit}
        ${periods?'<dl>'+periods.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>':''}
        ${id==='sp18'?link(book(25),'§28.26'):''}
       </div>
      </article>`).join('')}</div>
    <p>${t('常见体长和法定尺寸不同。南加州历史商业渔获中，加州比目鱼常见 25–29 英寸。休闲捕捞请按法定尺寸实量。','Typical and legal sizes differ. California halibut often measured 25–29 inches in historical Southern California commercial catches. Measure recreational catch against the legal limit.')} ${link(root+'Conservation/Marine/Nearshore',t('CDFW 近岸调查','CDFW nearshore study'))}</p>
    <p>${t('照片已缩放或转码，缩略图可能裁切，拍摄地可能在南加州以外。','Photos resized or re-encoded. Thumbnails may be cropped and photos may come from outside Southern California.')}</p>
    <nav aria-label="${t('鱼类核查资料','Fish references')}">${link(root+'OceanSportfishMap',t('保护区地图','MPA map'))}${link(root+'Fishing/Ocean/Fish-ID',t('官方识鱼资料','CDFW identification'))}${link('https://socal-fish-guide.pages.dev/',t('南加州中文鱼图鉴 · 第三方','SoCal guide in Chinese · third party'))}</nav>
   </div></details>`
 }
})()
