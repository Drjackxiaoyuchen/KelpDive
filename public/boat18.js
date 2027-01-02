'use strict';
window.kdBoat = (() => {
  const key = 'kd.boat.v18';
  const marine = 'https://marine.weather.gov/MapClick.php?zoneid=PZZ655';
  const ports = {
    dana: {
      name: 'Dana Point Harbor', sample: 'doheny', coast: 'Doheny',
      trip: 'Riviera · Laguna Beach',
      schedules: [
        ['Riviera 船期', 'Riviera schedule', 'https://events.beachcitiesscuba.com/events/1/beach-cities-scuba-riviera-dive-charter'],
        ['潜点介绍', 'Dive sites', 'https://rivierayachtcharters.com/scuba-diving-snorkeling/']
      ],
      guide: ['潜船可能前往 Deadman’s Reef、Heisler Park 或 Treasure Island。潜点由船长当天决定，向船方确认施工期间的登船口。',
        'Possible stops include Deadman’s Reef, Heisler Park and Treasure Island. The captain chooses the sites. Verify the boarding gate during construction.'],
      parking: ['799 Harbor Way 车库。港方 2026 年公示前 4 小时免费，之后每小时 $6，每日最高 $24。装卸装备也计时，活动日与现价看现场标牌。',
        '799 Harbor Way garage. The harbor’s 2026 rates list four hours free, then $6/hour up to $24/day. Allow for loading gear. Check signs for current and event rates.'],
      parkingUrl: 'https://danapointharbor.com/plan-your-visit/parking/'
    },
    newport: {
      name: 'Newport Harbor', sample: 'newportpier', coast: 'Newport Pier',
      trip: 'Catalina Flyer · Avalon',
      schedules: [
        ['渡轮时刻', 'Ferry schedule', 'https://www.catalinainfo.com/catalina-flyer-schedules-fares.html'],
        ['岛上潜船', 'Island dive boat', 'https://www.catalinadiverssupply.com/catalina-boat-diving']
      ],
      guide: ['从 Newport Beach 的 400 Main Street 坐渡轮去 Avalon，至少提前一小时到。岛上 Scuba Cat 潜船需另订，先核对接驳与末班回程，可能要留宿。',
        'Take the ferry from 400 Main Street, Newport Beach. Arrive at least an hour early. Book Scuba Cat in Avalon separately. Check connections and the last ferry first. An overnight stay may be needed.'],
      parking: ['Balboa Pier 停车场，1 Balboa Pier。船方参考价为每 24 小时 $15–30，旺季及周末浮动。核对车位时限与现场价格。',
        'Balboa Pier lot, 1 Balboa Pier. The ferry operator estimates $15–30 per 24 hours. Check posted time limits and seasonal or weekend rates.'],
      parkingUrl: 'https://catalinainfo.com/mainland-map-parking.html'
    }
  };
  const labels = () => ({
    date: bi('出发日期', 'Trip date'), meet: bi('集合', 'Meet'),
    depart: bi('离港', 'Depart'), back: bi('预计回港', 'Back in port'),
    dock: bi('集合地点', 'Meeting point'), dest: bi('计划潜点', 'Planned dive site')
  });
  function read(){
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  const saved = read();
  let port = saved.port === 'newport' ? 'newport' : 'dana';
  function normalize(raw){
    const text = k => typeof raw?.[k] === 'string' ? raw[k].slice(0,100).replace(/[\r\n]/g,' ') : '';
    const clock = k => /^([01]\d|2[0-3]):[0-5]\d$/.test(text(k)) ? text(k) : '';
    const day = text('date');
    return {
      date: /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) &&
        new Date(day).toISOString().slice(0,10) === day ? day : '',
      meet: clock('meet'), depart: clock('depart'), back: clock('back'),
      dock: text('dock'), dest: text('dest')
    };
  }
  const trips = {dana:normalize(saved.dana), newport:normalize(saved.newport)};
  let run = 0, expiry, savedOK = true;
  const anchor = (title, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>`;
  function issue(t){
    if(t.date && t.date < localDay(Date.now())) return bi('日期已过，请更新计划。','Past date. Update the itinerary.');
    if((t.depart && t.meet > t.depart) || (t.back && (t.depart >= t.back || t.meet >= t.back)))
      return bi('请检查同一天的集合、离港和回港顺序。','Check the order of meeting, departure and return on the same day.');
    if(!t.date || !t.depart || !t.back)
      return bi('填写日期、离港和回港时间后对照两时段预报。','Enter the date, departure and return to compare forecasts.');
    if(port === 'newport' && t.meet){
      const minutes = s => +s.slice(0,2)*60 + +s.slice(3);
      if(minutes(t.depart) - minutes(t.meet) < 60)
        return bi('集合距开船不足一小时，请按渡轮要求提早到场。','Less than an hour before sailing. Move your meeting earlier per the ferry operator.');
    }
    return '';
  }
  function summary(){
    const p = ports[port], t = trips[port];
    return [
      'KelpDive · '+p.name+' · '+p.trip,
      bi('同日往返计划 · 太平洋时间 · 船期待船方确认','Same-day plan · Pacific time · Confirm with operator'),
      ...Object.entries(labels()).map(([k,l]) => l+' · '+(t[k].trim()||bi('待定','TBD'))),
      issue(t), bi(...p.guide), bi(...p.parking),
      ...p.schedules.map(([zh,en,url])=>bi(zh,en)+' · '+url),
      bi('停车','Parking')+' · '+p.parkingUrl, 'NWS PZZ655 · '+marine
    ].filter(Boolean).join('\n');
  }
  function body(){
    const p = ports[port], t = trips[port];
    const fields = Object.entries(labels()).map(([k,l])=>{
      const type = k==='date' ? 'date' : ['dest','dock'].includes(k) ? 'text' : 'time';
      return `<label>${l}<input type="${type}" data-boat="${k}" value="${esc(t[k])}" ${type==='text'?'maxlength="100"':''}></label>`;
    }).join('');
    return `<div class="bt18-trip">
      <div>
        <h3>${p.trip}</h3>
        <p>${bi(...p.guide)}</p>
        <div class="bt18-links">${p.schedules.map(([zh,en,url])=>anchor(bi(zh,en),url)).join('')}</div>
        <h4>${bi('停车','Parking')}</h4>
        <p>${bi(...p.parking)}</p>
        ${anchor(bi('停车与费率','Parking & rates'),p.parkingUrl)}
      </div>
      <div>
        <h3>${bi('当日往返 · 太平洋时间','Same-day trip · Pacific time')}</h3>
        <p>${bi('请按船方确认单填写。回港指抵达出发港。','Use your booking details. Return means arrival back at the original port.')}</p>
        <div class="bt18-fields">${fields}</div>
        <p data-save></p>
      </div>
    </div>
    <div class="bt18-model">
      <div class="bt18-top">
        <h3>${p.coast} · ${bi('近岸预报','Coastal forecast')}</h3>
        <button type="button" data-update>${bi('刷新预报','Refresh forecast')}</button>
      </div>
      <div data-out aria-live="polite"></div>
      <p>${bi('仅供出发港附近对照，无法判断航线、潜点或出航安全。请复核海区警报并听从船长安排。','Near the home port only. This cannot assess the crossing, dive site or safety. Review marine warnings and check with the captain.')}</p>
      ${anchor(bi('NWS 海区预报与警报 · PZZ655','NWS marine forecast & warnings · PZZ655'),marine)}
    </div>`;
  }
  function html(){
    return `<section class="bt18" id="kdBoat18">
      <div class="bt18-ports">${Object.entries(ports).map(([id,p])=>
        `<button type="button" data-port="${id}" aria-pressed="${id===port}">${p.name}</button>`).join('')}</div>
      <div data-itinerary>${body()}</div>
    </section>`;
  }
  function forecast(d,t){
    if(d?.site !== ports[port].sample || !isFresh(d.time,.5)) return '';
    const rows = indexPlan(d).byLocal;
    const src = ['weather','marine'].filter(k=>d[k] && isFresh(d.fetched?.[k],.5));
    const leg = name => {
      const hour = t[name].slice(0,2)+':00', row = rows.get(t.date+' '+hour);
      const w = src.includes('weather') && row?.weather, m = src.includes('marine') && row?.marine;
      return `<div><strong>${labels()[name]} · ${hour} PT</strong>
      <dl>${[[bi('风速','Wind'),w?.wind,'wind'],[bi('阵风','Gust'),w?.gust,'wind'],[bi('有效浪高','Wave height'),m?.wave,'wave']].map(
        ([label,v,k])=>`<div><dt>${label}</dt><dd>${Number.isFinite(v) && v>=0?pVal(v,k):'—'}</dd></div>`
      ).join('')}</dl></div>`;
    };
    if(!src.length) return '';
    const stamp = src.map(k=>{
      const at = Date.parse(d.fetched[k]);
      const offset = d[k].km;
      return (k==='weather'?bi('风','Wind'):bi('浪','Waves'))+' '+localDay(at)+' '+ptHour(at)+' PT'+
        (Number.isFinite(offset)?' · '+dist(offset,1):'');
    }).join(' / ');
    return `<div class="bt18-legs">${leg('depart')}${leg('back')}</div>
    <p>Open-Meteo · ${bi('获取时间与网格偏移','Retrieved and grid offset')} · ${esc(stamp)}</p>
    <p>${bi('整点模型，破折号表示数据缺失或过期。','Hourly model. Dashes indicate missing or expired data.')}</p>`;
  }
  async function paint(root,force=false){
    const token = ++run, t = trips[port];
    clearTimeout(expiry);
    const out = root.querySelector('[data-out]'), button = root.querySelector('[data-update]');
    const warning = issue(t) || (!pDays().includes(t.date) ? bi('仅支持未来七天内的预报，含今天。','Forecasts cover seven days including today.') : '');
    button.disabled = true;
    if(warning){ out.textContent = warning; return; }
    out.textContent = bi('正在获取近岸预报…','Loading coastal forecast…');
    let d, result = '';
    try {
      ({d} = await planData({id:ports[port].sample},force));
      if(token !== run || !root.isConnected) return;
      result = forecast(d,t);
    } catch {}
    if(token !== run || !root.isConnected) return;
    button.disabled = false;
    if(!result){ out.textContent = bi('暂无新近预报，请查看 NWS。','No recent forecast. Check NWS.'); return; }
    out.innerHTML = result;
    const times = [d.time,d.fetched.weather,d.fetched.marine].filter(v=>isFresh(v,.5)).map(v=>Date.parse(v));
    expiry = setTimeout(()=>{
      if(token === run && root.isConnected) out.textContent = bi('预报已过期，请刷新。','Forecast expired. Refresh to update.');
    },Math.max(0,Math.min(...times)+1800000-Date.now()));
  }
  function mount(){
    const root = document.getElementById('kdBoat18');
    if(!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    function status(){
      root.querySelector('[data-save]').textContent = savedOK
        ? bi('每个港口的计划仅保存在此浏览器。','Each port plan stays in this browser.')
        : bi('此浏览器无法保存，请先导出。','Storage unavailable. Export before leaving.');
    }
    function store(){
      try { localStorage.setItem(key,JSON.stringify({...trips,port})); savedOK = true; }
      catch { savedOK = false; }
      status();
    }
    root.addEventListener('click',e=>{
      if(e.target.matches('[data-update]')) return paint(root,true);
      const id = e.target.dataset.port;
      if(!Object.hasOwn(ports,id) || id === port) return;
      port = id;
      root.querySelectorAll('[data-port]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.port===port)));
      root.querySelector('[data-itinerary]').innerHTML = body();
      store();
      paint(root);
    });
    root.addEventListener('input',e=>{
      const k = e.target.dataset.boat;
      if(!Object.hasOwn(trips[port],k)) return;
      trips[port] = normalize({...trips[port],[k]:e.target.value});
      store();
      if(k !== 'dock' && k !== 'dest') paint(root);
    });
    status();
    return paint(root);
  }
  return {html,mount,summary};
})();
