// Self-contained supplement. Only static editorial text and fixed URLs enter this HTML.
(() => {
  const official = 'https://wildlife.ca.gov/';
  const rules = official + 'Fishing/Ocean/Regulations/';
  const mpa = official + 'Conservation/Marine/MPAs/';
  const link = (url, label) => '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + ' ↗</a>';
  const fish = [
    ['巨藻鲈', 'Kelp Bass', '褐色背上有不规则白斑', 14, '全年，三种鲈鱼合计 5 条'],
    ['条纹沙鲈', 'Barred Sand Bass', '身侧深色竖带，体侧无密集小斑点', 14, '全年，三鲈合计 5 条中最多占 4 条'],
    ['斑点沙鲈', 'Spotted Sand Bass', '身侧密布细小黑斑', 14, '全年，三种鲈鱼合计 5 条'],
    ['加州比目鱼', 'California Halibut', '身体扁平，胸鳍上方的侧线明显拱起', 22, '全年，5 条。太平洋比目鱼另查'],
    ['白海鲈', 'White Seabass', '腹部有纵脊，胸鳍内侧根部有黑斑', 28, '全年，3 条。3 月 15 日至 6 月 15 日降至 1 条'],
    ['加州羊头鱼', 'California Sheephead', '白下巴，成年雄鱼黑头黑尾、红色中段', 12, '2 条。潜水和岸钓全年，2026 年船钓仅 3 至 12 月。潜水例外另查船上渔具限制'],
    ['黄尾鰤', 'Yellowtail', '体形修长，黄色尾鳍深叉', 24, '全年，10 条中最多 5 条可低于 24 in 叉长', 'FL']
  ];
  window.laFishHTML = () => `<details class="la4">
    <summary>洛杉矶海域 · 识鱼与尺寸速查 <span>7 种鱼及禁捕提醒</span></summary>
    <div class="la4-body">
      <p><b>先核对潜水路线。</b> ${link(mpa+'Casino-Point','Casino Point')} 和 Point Vicente 保护区内禁止休闲采捕。${link(mpa+'Point-Vicente-Abalone-Cove','Point Vicente 与 Abalone Cove')} 相邻，后者对鱼叉仅有白海鲈和清单内远洋鱼等限定例外，不能叉取巨藻鲈。岸上通行及下水限制另查。</p>
      <p class="la4-stop"><b>全年禁捕</b>　巨型海鲈 Giant Sea Bass 和加里波第雀鲷 Garibaldi，无论大小都只观察。鱼种或边界不明时不出手。</p>
      <p>下表摘自 ${link(rules+'Fishing-Map/Southern','CDFW 南区 2026 年资料')}，仅供洛杉矶县一般开放海域休闲行程参考。日捕与持有各受同一上限约束，另有总限额。跨年须重查，表格不判断今天能否采捕。</p>
      <p><b>量法</b>　鱼身自然平放，闭口从吻端或颌端最前点直量。全长 TL 到最长尾尖，叉长 FL 到尾鳍中央。英寸为准，厘米仅供换算。这里仅列 TL 或 FL。</p>
      <ul class="la4-list">${fish.map(([zh,en,mark,min,season,unit='TL']) => `
        <li><div><strong>${zh}</strong> · ${en}<small>${mark}</small></div>
          <div><small>法定尺寸${unit==='FL'?' · 有例外':''}</small><b>${min} in ${unit}</b><small>${(min*2.54).toFixed(2)} cm</small></div>
          <div><small>开放季与限额</small>${season}</div></li>`).join('')}</ul>
      <p><b>常见体长与法定下限有何不同？</b> ${link(official+'Conservation/Marine/Nearshore','CDFW 近岸调查')}提到南加州历史商业渔获中的加州比目鱼常见 25–29 英寸。休闲捕捞看上表的 22 英寸全长，水下目测不能代替实量。</p>
      <nav aria-label="洛杉矶鱼类核查资料">${link(official+'OceanSportfishMap','保护区地图')}${link(rules+'Inseason','季内变更')}${link('https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=247915&amp;inline=#page=1','§1.62 量法')}${link(official+'Fishing/Ocean/Fish-ID','官方识鱼资料')}${link('https://socal-fish-guide.pages.dev/','南加州中文鱼图鉴 · 第三方')}</nav>
    </div>
  </details>`;
})();
