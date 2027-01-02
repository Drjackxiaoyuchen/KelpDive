'use strict';
// Local summaries only. No uploads, third-party parsers, telemetry or automatic archive requests.
const kdImport18=(()=>{
 const example='date,time,site,type,depth_m,duration_min,temp_c,visibility_m\r\n2025-06-01,08:30,Shaw’s Cove,scuba,12.5,42,17,6\r\n';
 const pt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const check=(ok,zh,en)=>{if(!ok)throw Error(bi(zh,en))};
 const invalid=()=>{throw Error(bi('请检查数值和单位','Check values and units'))};
 const maxBytes=3*1024*1024;
 function csvTable(s){
  const rows=[];let row=[],cell='',quoted=false,closed=false;
  const bad=()=>{throw Error(bi('CSV 格式有误，请使用模板','Invalid CSV. Use the template.'))};
  for(let i=0;i<=s.length;i++){
   const c=s[i]??'\n';
   if(quoted){
    if(c!=='"')cell+=c;
    else if(s[i+1]==='"'){cell+='"';i++}
    else {quoted=false;closed=true}
   }else if(c===','||c==='\r'||c==='\n'){
    row.push(cell.trim());cell='';closed=false;
    if(row.length>60)bad();
    if(c!==','){
     if(row.some(Boolean))rows.push(row);
     if(rows.length>251)break;
     row=[];
    }
   }else if(c==='"'&&!cell&&!closed)quoted=true;
   else if(c==='"'||closed)bad();
   else cell+=c;
  }
  if(quoted)bad();
  return rows;
 }
 function csv(s){
  const [headers=[],...rows]=csvTable(s);
  const fields=headers.map(h=>({
   '日期 PT':'date','入水时间 PT':'time','潜点':'site','类型':'type','目的':'purpose','时段':'period',
   '最大深度 m':'depth_m','最大深度 ft':'depth_ft','时长 min':'duration_min','水温 °C':'temp_c','水温 °F':'temp_f',
   '能见度 m':'visibility_m','能见度 ft':'visibility_ft','潜伴':'buddy','观察物种':'seen','清单快照':'checks','备注':'note'
  })[h]||h.toLowerCase());
  check(['date','time','site'].every(x=>fields.includes(x))&&new Set(fields).size===fields.length&&
   ![['depth_m','depth_ft'],['temp_c','temp_f'],['visibility_m','visibility_ft']].some(pair=>pair.every(x=>fields.includes(x)))&&
   fields.every(k=>/^(date|time|site|type|purpose|period|depth_m|depth_ft|duration_min|temp_c|temp_f|visibility_m|visibility_ft|buddy|seen|checks|note)$/.test(k)),
   '请用模板或日志导出的 CSV，检查表头和单位','Use the template or journal export. Check headers and units.');
  return {fixed:headers.includes('日期 PT'),rows:rows.map(row=>row.length!==fields.length?{bad:true}:Object.fromEntries(fields.map((k,i)=>[k,row[i]])))};
 }
 // Subsurface uncompressed XML. Read the first computer, never profiles, GPS or serial numbers.
 function xml(s){
  const bad=bi('仅支持未压缩的 Subsurface XML','Expected uncompressed Subsurface XML');
  if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(s))throw Error(bad);
  const doc=new DOMParser().parseFromString(s,'application/xml');
  if(doc.querySelector('parsererror')||!['divelog','dives'].includes(doc.documentElement.nodeName))throw Error(bad);
  const sites=new Map(Array.from(doc.querySelectorAll('divesites > site[uuid]'),el=>[el.getAttribute('uuid').trim(),el.getAttribute('name')]));
  const dives=doc.querySelectorAll('dives dive');
  if(dives.length>250)throw Error(bi('请分批导入，每次最多 250 条','Split into batches of up to 250 dives'));
  return {fixed:false,rows:Array.from(dives,d=>{
   const dc=d.querySelector('divecomputer')||d;
   const attr=(node,key)=>node?.getAttribute(key)?.trim()||'';
   const unit=(v,u)=>!v?'':v.endsWith(' '+u)?v.slice(0,-2):'?';
   const duration=attr(d,'duration')||attr(dc,'duration');
   const match=duration.match(/^(\d+):([0-5]\d) min$/);
   return {bad:attr(d,'invalid')==='1'||/planned dive/i.test(attr(dc,'model')),
    date:attr(d,'date'),time:attr(d,'time'),site:sites.get(attr(d,'divesiteid'))||d.querySelector('location')?.textContent||'',
    type:attr(dc,'dctype')||'oc',depth_m:unit(attr(dc.querySelector('depth'),'max'),'m'),
    temp_c:unit(attr(d.querySelector('divetemperature'),'water')||attr(dc.querySelector('temperature'),'water'),'C'),
    duration_min:match?String(+match[1]+match[2]/60):duration?'?':''};
  })};
 }
 function parse(s){
  s=s.replace(/^\uFEFF/,'').trim();
  check(s.length<=maxBytes&&!s.includes('\0'),'请选择 UTF-8 XML 或 CSV，最大 3 MB','Choose UTF-8 XML or CSV up to 3 MB');
  const data=s.startsWith('<')?xml(s):csv(s);
  check(data.rows.length&&data.rows.length<=250,'每次请导入 1–250 条记录','Import 1–250 dives per file');
  return data;
 }
 function convert(r,utc,now){
  check(!r.bad,'无效记录或计划潜水','Invalid row or planned dive');
  const time=r.time?.match(/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/);
  const ms=Date.parse(r.date+'T'+r.time+'Z');
  check(time&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date>='1900-01-01'&&Number.isFinite(ms)&&new Date(ms).toISOString().startsWith(r.date),
   '请检查日期与时间','Check date and time');
  const local=utc?pt.format(ms):r.date+' '+r.time.slice(0,5);
  const candidates=[7,8].map(h=>ms+h*3600000).filter(t=>pt.format(t)===local);
  check(utc||candidates.length===1,'夏令时切换时刻，请手动记录','Ambiguous or missing PT hour. Log manually.');
  check((utc?ms:candidates[0])<=now,'未来时间','Future time');
  const [date,start]=local.split(' ');
  function num(v,lo,hi,scale=1,offset=0){
   if(!v)return null;
   if(!/^-?\d+(?:\.\d+)?$/.test(v))invalid();
   const x=(Number(v)-offset)*scale;
   if(!Number.isFinite(x)||x<lo||x>hi)invalid();
   return x;
  }
  const depth=num(r.depth_m,0,1200)??num(r.depth_ft,0,1200,.3048);
  const temp=num(r.temp_c,-5,50)??num(r.temp_f,-5,50,1/1.8,32);
  const vis=num(r.visibility_m,0,1000)??num(r.visibility_ft,0,1000,.3048);
  const minutes=num(r.duration_min,Number.MIN_VALUE,1440);
  const type=new Map([['oc','水肺'],['scuba','水肺'],['水肺','水肺'],['freedive','自由潜'],['freediving','自由潜'],['自由潜','自由潜'],['ccr','CCR']]).get(r.type?.toLowerCase())||'';
  const text=(k,max)=>{
   const val=(r[k]||'').trim();
   check(val.length<=max,'文字过长，请缩短后重试','Text too long. Shorten and retry.');
   return val;
  };
  return {date,start,name:text('site',100),type,depth,temp,vis,minutes:minutes===null?null:Math.max(1,Math.round(minutes)),
   purpose:text('purpose',50),period:text('period',50),buddy:text('buddy',100),seen:text('seen',500),checks:text('checks',500),note:text('note',1800)};
 }
 const stamp=r=>r.date+' '+r.start;
 function preview(data,utc,existing,now=Date.now()){
  const seen=new Set(existing.map(stamp));
  return data.rows.map(raw=>{
   try{
    const r=convert(raw,utc&&!data.fixed,now);
    check(!seen.has(stamp(r)),stamp(r)+' PT · 同一分钟已有记录',stamp(r)+' PT · Duplicate minute');
    seen.add(stamp(r));
    return {r};
   }catch(error){return {error:error.message}}
  });
 }
 function open({sites,current,persist,done,fmtValue,canCompare}){
  show(bi('导入潜水日志','Import dive logs'),`<div class="jl-import" translate="no">
   <div class="jl-import-intro"><b>Subsurface XML · KelpDive CSV</b>
    <button class="text" id="jli-example">${bi('下载 CSV 示例','Download sample CSV')} ↓</button></div>
   <small>${bi('仅在本机读取摘要，不上传、不发布。XML 读取首台潜水电脑，不保存曲线、序列号或 GPS。','Local summaries only. Nothing uploaded or posted. XML uses the first computer and excludes profiles, serial numbers and GPS.')}</small>
   <label>${bi('未压缩文件 · 最多 250 潜次','Uncompressed file · Up to 250 dives')} · 3 MB
    <input id="jli-file" type="file" accept=".xml,.csv,text/csv,application/xml"></label>
   <label>${bi('原始时间','Source clock')}<select id="jli-zone"><option value="pt">${bi('加州时间','California')} (PT)</option><option value="utc">UTC</option></select></label>
   <small>${bi('日志统一保存为加州时间。入水时间取到分钟，时长四舍五入，最短 1 分钟。相同入水分钟只保留第一条。','Saved in California time. Start times truncate to the minute. Durations round to the nearest minute, minimum 1. Only the first entry per start minute is kept.')}</small>
   <datalist id="jli-sites">${sites.map(s=>`<option value="${esc(s.name)}"></option>`).join('')}</datalist>
   <div id="jli-error" role="alert"></div><div id="jli-status" role="status"></div>
   <div id="jli-preview"></div>
   <div class="jl-actions"><button data-do="close">${bi('取消','Cancel')}</button><button id="jli-save" class="primary" disabled></button></div>
  </div>`);
  const root=document.querySelector('.jl-import'),el=k=>root.querySelector('#jli-'+k);
  const file=el('file'),zone=el('zone'),box=el('preview'),saveBtn=el('save'),error=el('error'),status=el('status');
  let data=null,seq=0,valid=[];
  const selected=()=>valid.filter(item=>item.use.checked);
  const update=()=>{
   const list=selected();
   saveBtn.textContent=bi('保存到本机','Save locally')+' · '+list.length;
   saveBtn.disabled=!list.length||list.some(x=>!x.r.name);
  };
  const reset=()=>{valid=[];error.textContent=status.textContent='';box.replaceChildren();update()};
  el('example').onclick=()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob(['\ufeff',example],{type:'text/csv;charset=utf-8'}));
   a.download='KelpDive-example.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  function renderPreview(){
   reset();
   if(!data)return;
   if(data.fixed)zone.value='pt';
   zone.disabled=data.fixed;
   const items=preview(data,zone.value==='utc',current());
   items.forEach(({r,error:reason},i)=>{
    const line=document.createElement('div');box.append(line);
    if(reason){line.className='jli-skip';line.textContent='#'+(i+1)+' · '+reason;return}
    line.className='jli-entry';
    const kind=({'水肺':'Scuba','自由潜':'Freedive','CCR':'CCR'})[r.type];
    const detail=[kind&&bi(r.type,kind),r.depth!=null&&fmtValue(r.depth,'depth'),r.minutes&&r.minutes+' min',
     r.temp!=null&&fmtValue(r.temp,'temp'),r.vis!=null&&bi('能见度 ','Vis ')+fmtValue(r.vis,'vis')].filter(Boolean);
    line.innerHTML=`<label><input type="checkbox" checked> ${esc(stamp(r))} PT</label>
     <small>${esc(detail.join(' · '))}</small>
     <input type="text" list="jli-sites" maxlength="100" aria-label="${bi('潜点','Site')} ${i+1}" placeholder="${bi('选择或输入潜点','Select or enter site')}"><small></small>`;
    const [use,spot]=line.querySelectorAll('input');
    valid.push({use,r});
    spot.value=r.name;use.onchange=update;
    spot.oninput=()=>{
     r.name=spot.value.trim();
     line.lastElementChild.textContent=!r.name?bi('请补充潜点','Add a site'):canCompare(r)?bi('保存后可手动对照历史预报','Archive lookup available after saving'):bi('仅保存日志','Journal only');
     update();
    };
    spot.oninput();
   });
   status.textContent=bi('可预览 '+valid.length+' 条 · 跳过 '+(items.length-valid.length)+' 条',valid.length+' to review · '+(items.length-valid.length)+' skipped');
  }
  reset();
  zone.onchange=()=>{try{renderPreview()}catch(e){error.textContent=e.message}};
  file.onchange=async()=>{
   const token=++seq;data=null;reset();zone.disabled=false;
   const f=file.files[0];if(!f)return;
   try{
    check(f.size<=maxBytes,'文件超过 3 MB','File exceeds 3 MB');
    const bytes=await f.arrayBuffer();
    if(seq!==token||!root.isConnected)return;
    data=parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));renderPreview();
   }catch(e){if(seq===token)error.textContent=e.message}
  };
  saveBtn.onclick=()=>{
   if(saveBtn.disabled)return;
   try{
    const before=current(),seen=new Set(before.map(stamp));
    const additions=selected().map(({r})=>{
     check(r.name&&r.name.length<=100&&!seen.has(stamp(r)),'记录已变更，请重新选择文件','Journal changed. Reselect your file.');
     seen.add(stamp(r));
     return {...r,id:crypto.randomUUID()};
    });
    if(!additions.length)return;
    check(persist([...before,...additions]),'保存失败，请检查本机存储空间','Could not save. Check local storage.');
    saveBtn.disabled=true;done();
   }catch(e){error.textContent=e.message}
  };
 }
 return {open,parse,preview,example};
})();
