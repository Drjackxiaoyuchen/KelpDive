'use strict';
// Local logbook. Record wall times in California and measurements in SI.
function journalPage(){return jlBook.view()}
function addDive(){jlBook.add()}
const jlBook=(()=>{
 const key='journal.v1',pt='America/Los_Angeles';
 const ptDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:pt,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const ptClock=()=>new Intl.DateTimeFormat('en-GB',{timeZone:pt,hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).format(new Date());
 const shift=(dt,n)=>new Date(Date.parse(dt+'T12:00Z')+86400000*n).toISOString().slice(0,10);
 const rows=()=>{const r=get(key,[]);return Array.isArray(r)?r.filter(a=>a&&typeof a.id==='string'&&typeof a.date==='string'&&typeof a.start==='string').sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start)):[]};
 const persist=(r)=>{save(key,r);if(JSON.stringify(get(key,null))===JSON.stringify(r))return true;
 const alert=document.getElementById('jl-error');if(alert)alert.textContent='未能保存，请检查浏览器本地存储或可用空间。';return false};
 const sites=()=>window.ATLAS?.length?window.ATLAS:SITES;
 const summary=()=>window.tripSummary?.()||{name:site.name,type:'水肺',purpose:'观光',period:'白天'};
 const distUnit=()=>metric?'m':'ft',tempUnit=()=>metric?'°C':'°F';
 function measure(x,k,si=metric){return Number.isFinite(x)?+((si?x:k==='temp'?x*1.8+32:x/.3048).toFixed(1)):''}
 function fmtValue(x,k){return Number.isFinite(x)?measure(x,k)+' '+(k==='temp'?tempUnit():distUnit()):'—'}
 let focusDay=null;
 function card(r){
  const vals=[['最大深度',fmtValue(r.depth,'depth')],['时长',r.minutes?r.minutes+' min':'—'],['水温',fmtValue(r.temp,'temp')],['能见度',fmtValue(r.vis,'vis')]];
  return `<article class="panel jl-card"><div class="jl-top"><div><small>${esc(r.date)}　${esc(r.start)} PT</small><h2>${esc(r.name)}</h2></div><div class="jl-actions"><button data-jl="edit" data-jlid="${esc(r.id)}">编辑</button><button data-jl="delete" data-jlid="${esc(r.id)}">删除</button></div></div>
   <div class="jl-tags">${[r.type,r.purpose,r.period].map(t=>`<span>${esc(t)}</span>`).join('')}</div>
   <dl>${vals.map(([n,v])=>`<div><dt>${n}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
   ${[['fish','观察物种',r.seen],['heart','潜伴',r.buddy],['clipboard-check','清单快照',r.checks],['book-open','备注',r.note]].filter(a=>a[2]).map(([i,t,v])=>`<div class="jl-detail"><span>${icon(i,15)}${t}</span><div>${esc(v)}</div></div>`).join('')}
  </article>`
 }
 function view(){
  const entries=rows(),list=entries.filter(r=>!focusDay||r.date===focusDay),today=ptDay();
  const depths=entries.map(r=>r.depth).filter(Number.isFinite),minutes=entries.filter(r=>Number.isFinite(r.minutes));
  return `<div class="wrap inside jl">
  ${heading('潜水日志','加州时间 · 日志仅保存在本浏览器，可导出全部记录备份。')}
  <section class="panel jl-intro"><div class="jl-summary">
   ${[['累计潜次',entries.length],['记录时长',minutes.length?minutes.reduce((a,r)=>a+r.minutes,0)+' min':'—'],['最大深度',depths.length?fmtValue(Math.max(...depths),'depth'):'—']].map(([lbl,v])=>`<div><small>${lbl}</small><strong>${v}</strong></div>`).join('')}
   </div><div class="jl-actions"><button data-jl="csv" class="jl-secondary" ${entries.length?'':'disabled'}>${icon('arrow-down',16)}导出 CSV</button><button class="primary" data-jl="add">${icon('book-open',17)}记录潜水</button></div></section>
  <div class="jl-tools"><div class="jl-picker"><button data-jl="prev" aria-label="前一天">${icon('chevron-left',17)}</button>
   <input aria-label="日志日期" id="jl-day" type="date" value="${focusDay||today}" min="1900-01-01" max="${today}">
   <button data-jl="next" aria-label="后一天" ${!focusDay||focusDay>=today?'disabled':''}>${icon('chevron-right',17)}</button></div>
   <div class="seg"><button data-jl="today" class="${focusDay===today?'on':''}">今天</button><button data-jl="all" class="${!focusDay?'on':''}">全部</button></div></div>
  <div class="jl-grid">${list.map(card).join('')}</div>
  ${list.length?'':`<section class="panel jl-blank">${icon('book-open-text',34)}<h2>${focusDay?'这一天还没有记录':'还没有潜水日志'}</h2><p>记录潜点、水下能见度和遇到的生物，也可以补录之前的潜水。</p><button class="text" data-jl="add">${focusDay&&focusDay!==today?'补录当天潜水':'添加记录'} ${icon('arrow-right',16)}</button></section>`}
  </div>`;
 }
 function selectField(n,title,options,value){
  return `<label>${title}<select name="${n}">${options.map(o=>`<option${value===o?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`
 }
 function editor(old){
  const plan=summary(),si=metric,origin=old||plan;
  const d=old?.date||(page==='journal'&&focusDay)||ptDay();
  const initial={depth:measure(old?.depth,'depth'),vis:measure(old?.vis,'vis'),temp:measure(old?.temp,'temp')};
  const snapshot=old?old.checks:Number.isInteger(plan.checked)&&plan.total>0?plan.checked+' / '+plan.total+' 项已勾选':'';
  const species=(window.SPECIES?.length?window.SPECIES:window.FISH||[]).map(x=>[x.zh||x.name,x.en].filter(Boolean).join(' · '));
  const sel=(name,title,ops)=>selectField(name,title,ops,origin[name]);
  const field=(label,name,val,attrs='')=>`<label>${label}<input name="${name}" value="${esc(val)}" ${attrs}></label>`;
  const value=(k,l,limits='')=>field(l,k,initial[k],`type="number" step="0.1" ${limits}`);
  show(old?'编辑潜水日志':'记录潜水',`<form id="jl-edit" class="jl-form">
   ${field('日期 · PT','date',d,'type="date" required min="1900-01-01" max="'+ptDay()+'"')}
   ${field('入水时间 · PT','start',old?.start||(d===ptDay()?ptClock():''),'type="time" required')}
   <label class="jl-wide">潜点<input name="spot" value="${esc(origin.name)}" required list="jl-sites" maxlength="100" placeholder="选择或输入潜点"><datalist id="jl-sites">${sites().map(s=>`<option value="${esc(s.name)}"></option>`).join('')}</datalist></label>
   ${sel('type','潜水类型',['水肺','自由潜','CCR'])}${sel('purpose','目的',['观光','渔猎','沉船','水摄'])}
   ${sel('period','时段',['白天','夜间'])}${field('潜伴','buddy',old?.buddy,'maxlength="100"')}
   ${value('depth','最大深度 · '+distUnit(),'min="0"')}${field('时长 · min','minutes',old?.minutes,'type="number" min="1" step="1" max="1440"')}
   ${value('temp','水温 · '+tempUnit(),si?'min="-5" max="50"':'min="23" max="122"')}${value('vis','能见度 · '+distUnit(),'min="0"')}
   <div class="jl-wide"><label>观察物种<input name="seen" maxlength="500" placeholder="多种生物可用逗号分隔" value="${esc(old?.seen)}"></label>
    ${species.length?`<select aria-label="添加图鉴物种" id="jl-species"><option value="">从图鉴中添加…</option>${species.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`:''}</div>
   <label class="jl-wide">备注<textarea name="note" rows="3" maxlength="1800" placeholder="海流、进出水路线、装备感受…">${esc(old?.note)}</textarea></label>
   ${snapshot?`<label class="jl-wide jl-keep"><input type="checkbox" name="keep" ${old||d===ptDay()?'checked':''}><span>附上${old?'原':'当前'}清单快照 · ${esc(snapshot)}</span></label>`:''}
   <div class="jl-wide" id="jl-error" role="alert"></div>
   <div class="jl-wide jl-actions"><button type="button" data-do="close">取消</button><button class="primary" type="submit">保存日志</button></div>
  </form>`);
  const form=document.getElementById('jl-edit'),selSpecies=form.querySelector('#jl-species');
  if(selSpecies)selSpecies.onchange=()=>{const box=form.elements.seen;if(selSpecies.value){
   const values=[...new Set([...box.value.split(/[，,]/).map(x=>x.trim()).filter(Boolean),selSpecies.value])].join('，');
   if(values.length<=box.maxLength)box.value=values;else box.reportValidity();
   selSpecies.value='';
  }};
  const isSame=()=>['spot','type','purpose','period'].every(k=>form.elements[k].value.trim()===origin[k==='spot'?'name':k]);
  form.oninput=()=>{const box=form.elements.keep;if(!box)return;box.disabled=!isSame();if(box.disabled||form.elements.date.value!==d)box.checked=false};
  form.onsubmit=e=>{
   e.preventDefault();
   const fd=new FormData(form),txt=k=>String(fd.get(k)||'').trim();
   const err=msg=>{form.querySelector('#jl-error').textContent=msg};
   if(!txt('spot'))return err('请填写潜点名称。');
   if(txt('date')>ptDay()||txt('date')===ptDay()&&txt('start')>ptClock())return err('日志只能记录已发生的潜水，请检查加州日期和时间。');
   const parse=k=>{if(!txt(k))return null;const x=Number(txt(k));if(old&&x===initial[k])return old[k];return si?x:k==='temp'?(x-32)/1.8:x*.3048};
   const record={id:old?.id||crypto.randomUUID(),date:txt('date'),start:txt('start'),name:txt('spot'),type:txt('type'),purpose:txt('purpose'),period:txt('period'),buddy:txt('buddy'),minutes:txt('minutes')?Number(txt('minutes')):null,depth:parse('depth'),temp:parse('temp'),vis:parse('vis'),seen:txt('seen'),note:txt('note'),checks:txt('keep')&&isSame()?snapshot:''};
   const before=rows();if(old&&!before.some(r=>r.id===old.id))return err('该记录已在其他页面删除。');
   if(!persist([...before.filter(x=>x.id!==record.id),record]))return;
   modal.close();focusDay=record.date;
   if(page==='journal')render();else location.hash='journal';
  }
 }
 function download(){
  const quote=x=>{let s=String(x??'');if(typeof x==='string'&&/^[\s\u0000-\u001f]*[=+@\-＝＋－＠]/u.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
  const lines=[['日期 PT','入水时间 PT','潜点','类型','目的','时段','最大深度 '+distUnit(),'时长 min','水温 '+tempUnit(),'能见度 '+distUnit(),'潜伴','观察物种','清单快照','备注'],...rows().map(r=>[r.date,r.start,r.name,r.type,r.purpose,r.period,measure(r.depth,'depth'),r.minutes,measure(r.temp,'temp'),measure(r.vis,'vis'),r.buddy,r.seen,r.checks,r.note])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',lines.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='KelpDive-'+ptDay()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-jl]');if(!btn)return;
  const op=btn.dataset.jl,id=btn.dataset.jlid,rec=id?rows().find(a=>a.id===id):null;
  if(op==='add')return editor();
  if(op==='csv')return download();
  if(op==='edit'&&rec)return editor(rec);
  if(op==='delete'&&rec)return show('删除这条日志？',`<p>${esc(rec.date)} · ${esc(rec.start)} PT<br>${esc(rec.name)}</p><p>删除后无法恢复。</p><div id="jl-error" role="alert"></div><div class="jl-actions"><button data-do="close">取消</button><button data-jl="confirm" class="primary" data-jlid="${esc(id)}">确认删除</button></div>`);
  if(op==='confirm'){if(!persist(rows().filter(r=>r.id!==id)))return;modal.close()}
  else if(op==='all')focusDay=null;
  else if(op==='today')focusDay=ptDay();
  else if(op==='prev'||op==='next'){const next=shift(focusDay||ptDay(),op==='prev'?-1:1);if(next<'1900-01-01'||next>ptDay())return;focusDay=next}
  render();
 });
 document.addEventListener('change',e=>{if(e.target.id==='jl-day'&&e.target.validity.valid){focusDay=e.target.value||null;render()}});
 return {view,add:()=>editor()};
})();
