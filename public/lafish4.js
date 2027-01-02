// Recreational reference for general LA/OC waters. Dates never confer site permission.
(() => {
 const root='https://wildlife.ca.gov/', rules=root+'Fishing/Ocean/Regulations/', mpa=root+'Conservation/Marine/MPAs/'
 // FGC sport fishing package, adopted Aug 13, 2026, effective Jan 1, 2027.
 // The 2026 CDFW booklet is retained for unchanged sections only.
 const approved=page=>'https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=247915&inline=#page='+page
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
    t('Point Conception 以南全年开放，春季减额。另有尺寸提案尚未生效。','Open all year south of Point Conception with a spring reduction. A separate size proposal is not in force.'),null,
    [[t('1 月 1 日 – 3 月 14 日','Jan 1 – Mar 14'),t('3 条','3 fish')],[t('3 月 15 日 – 6 月 15 日','Mar 15 – Jun 15'),t('限 1 条','1 fish only')],[t('6 月 16 日 – 12 月 31 日','Jun 16 – Dec 31'),t('3 条','3 fish')]]],
   ['sp18','加州羊头鱼','California Sheephead',t('白下巴，成年雄鱼黑头黑尾、红色中段','White chin. Adult males have a red midsection and black head and tail.'),12,t('限 2 条，各方式合计。','2 fish across all methods.'),null,
    [[t('岸钓','Shore angling'),all+t('。不得借助船艇捕、运或持有。','. No watercraft assistance for take, transport or possession.')],
     [t('船钓','Boat angling'),t('常规 3 月 1 日 – 12 月 31 日开放，1 月 1 日 – 2 月 28 日关闭。2027 船钓日期待南区新通告确认。','Regular dates Mar 1 – Dec 31. Closed Jan 1 – Feb 28. Reconfirm 2027 boat dates with CDFW.')],
     [t('潜水与渔猎','Diving & spearing'),all+t('。1 月 1 日 – 2 月 28 日按此例外捕获或持有时，任何船艇上只可带鱼叉类渔具。','. Jan 1 – Feb 28, when taking or possessing under this exception, the only fishing gear allowed aboard any craft is spearfishing gear.')]]],
   ['sp56','黄尾鰤','Yellowtail',t('体形修长，黄色尾鳍深叉','Slender body and deeply forked yellow tail'),24,t('共 10 条，其中叉长不足 24 英寸的最多 5 条。','10 total, including up to 5 under 24 in fork length.')]
  ]
  const name=(zh,en)=>'<strong>'+t(zh,en)+'</strong> · '+t(en,zh)
  const protectedCard=(id,zh,en,marks)=>'<article>'+image(id)+'<div>'+name(zh,en)+'<small>'+marks+'</small></div></article>'
  return `<details class="la4" translate="no">
   <summary>${t('洛杉矶与橙县 · 识鱼与尺寸速查','LA & Orange County · Fish identification and sizes')} <span>${t('2027 · 7 种鱼及 2 种禁捕鱼','2027 · 7 species and 2 protected fish')}</span></summary>
   <div class="la4-body">
    <div class="la4-stop"><b>${t('全年禁捕 · 任何尺寸均不可捕捞','No take · All sizes, all year')}</b>
     ${link(book(2),t('2026 手册 · 禁捕清单','2026 booklet · Protected list'))}
     <div class="la4-protected">
      ${protectedCard('sp45','巨型海鲈','Giant Sea Bass',t('成鱼深灰至黑色，幼鱼可呈橙色并有大黑斑。','Adults are dark gray to black. Juveniles can be orange with large black spots.'))}
      ${protectedCard('sp44','加里波第雀鲷','Garibaldi',t('成鱼亮橙色，体高而侧扁。','Adults have a bright orange, deep, flattened body.'))}
     </div>
     ${t('仅列两种。鱼种或边界不明时不出手。点照片可放大。','Two examples only. Leave fish alone if unsure of the species or boundary. Tap any photo to enlarge.')}
    </div>
    <section class="la4-local">
     <b>${t('橙县 · 先查保护区边界','Orange County · Check the boundary first')}</b>
     <p>${link(mpa+'Laguna-Beach','Laguna Beach')} · ${t('SMR 和禁采 SMCA 均禁止休闲采捕，包括鱼和龙虾。即使达到尺寸、正值开放季也不能捕。','No recreational take in the SMR or no-take SMCA. This includes fish and lobster, even in season and above minimum size.')}</p>
     <p>${link(mpa+'Crystal-Cove','Crystal Cove')} · ${link(mpa+'Dana-Point','Dana Point')} · ${t('这两个 SMCA 仅对钩线或鱼叉捕合规鳍鱼，以及采捕合规刺龙虾、海胆设休闲例外。禁止从潮池采集生物。','These SMCAs make recreational exceptions for eligible finfish by hook and line or spear, plus spiny lobster and sea urchins. No taking living resources from tidepools.')}</p>
     ${link(root+'OceanSportfishMap',t('核对入水点与全程路线','Check your entry and route'))}
    </section>
    <p><b>${t('2027 年 1 月 1 日起','Effective Jan 1, 2027')}</b> · ${t('巨藻鲈、条纹沙鲈、斑点沙鲈和白海鲈整鱼只量全长 TL，取消从背鳍起量的替代长度。黄尾鰤仍量叉长 FL。','For whole kelp bass, barred sand bass, spotted sand bass and white seabass, use total length only. The alternate measurement from the dorsal fin no longer applies. Yellowtail still uses fork length.')} ${link('https://fgc.ca.gov/Regulations/2026-New-and-Proposed',t('生效记录','Effective date'))} · ${link(approved(81),'§28.30')} · ${link(approved(83),'§28.35')}</p>
    <p>${t('仅列洛杉矶与橙县一般开放海域的休闲通则，含起止日。日捕与持有限额不可相加，另受总限额约束。1 月 1 日核查时，南区摘要仍为 2026 版，量法按上述已生效修订。出行当天复查。','General recreational limits in open LA and OC waters. Dates are inclusive. Daily bag and possession limits do not stack. Aggregate limits also apply. At our Jan 1, 2027 review, the regional summary still showed 2026 rules. Use the amendments above for measurements. Recheck before each trip.')} ${link(rules+'Fishing-Map/Southern',t('CDFW 南区','CDFW Southern Region'))} · ${link(rules+'Inseason',t('季内变更','In-season changes'))}</p>
    <p><b>${t('洛杉矶县 · 保护区与渔具','LA County · Boundaries and gear')}</b> ${link(mpa+'Casino-Point','Casino Point')} ${t('和 Point Vicente 保护区内禁止休闲采捕。相邻的 Abalone Cove 只允许鱼叉捕白海鲈及指定远洋鱼等，不能叉取巨藻鲈。','and Point Vicente reserves prohibit recreational take. At adjacent Abalone Cove, spear exceptions cover white seabass and specified pelagic fish, excluding kelp bass.')} ${link(mpa+'Point-Vicente-Abalone-Cove','Point Vicente / Abalone Cove')} · ${link(book(13),t('鱼叉规定','Spearfishing rules'))}</p>
    <p>${link(approved(1),t('§1.62 量法','§1.62 Measurements'))} · ${t('鱼身自然平放，闭口从吻或颌最前端直量。全长 TL 到最长尾尖，量全长时可摆动、捏合或展开尾鳍，不可拉伸鱼身。叉长 FL 到尾鳍中央。以英寸为准。','Lay fish flat and measure from the foremost point of the closed mouth or snout to the longest tail tip (TL) or tail center (FL). For TL, you may swing, pinch or fan the tail. Do not stretch the body. Inches govern.')}</p>
    <div class="la4-list">${fish.map(([id,zh,en,mark,min,limit,,periods])=>`
      <article>${image(id)}
       <div>${name(zh,en)}<small>${mark}</small>
        <b>${min} in ${id==='sp56'?'FL':'TL'}</b> · ${(min*2.54).toFixed(2)} cm
        ${id==='sp56'?'<small>'+t('有小鱼例外','Smaller fish exception')+'</small>':''}
       </div>
       <div><small>${t('常规开放季与限额','Regular season and limits')}</small>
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
