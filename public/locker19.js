'use strict';
window.kdLocker=(()=>{
 const key='kd:locker.v1';
 const kinds=()=>({
  regulator:bi('调节器','Regulator'),cylinder:bi('气瓶','Cylinder'),computer:bi('潜水电脑','Dive computer'),
  bcd:bi('浮力装置','BCD'),exposure:bi('防寒装备','Exposure gear'),other:bi('其他装备','Other gear')
 });
 const tasks=()=>({service:bi('保养','Service'),inspection:bi('气瓶目视检查','Visual inspection'),hydro:bi('气瓶水压测试','Hydrostatic test')});
 const fields=kind=>kind==='cylinder'?Object.keys(tasks()):['service'];
 const day=()=>localDay(Date.now());
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 function read(){
  try{
   const list=JSON.parse(localStorage.getItem(key)??'[]');
   if(Array.isArray(list)&&list.every(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&Object.hasOwn(kinds(),x.kind)&&
    fields(x.kind).every(k=>x[k]===''||validDate(x[k]))&&Array.isArray(x.logs)&&x.logs.every(l=>l&&typeof l.id==='string'&&typeof l.note==='string'&&validDate(l.date)&&Object.hasOwn(tasks(),l.task))))return list
  }catch{}
  return null
 }
 function schedule(x,today){
  const order=fields(x.kind).filter(k=>x[k]).sort((a,b)=>x[a].localeCompare(x[b]));
  const first=order[0],days=first?(Date.parse(x[first])-Date.parse(today))/86400000:Infinity;
  return {first,days,state:days<=0?'due':days<=30?'soon':'later'}
 }
 function counts(list,today){
  const out={total:list.length,due:0,soon:0};
  for(const x of list){const {state}=schedule(x,today);if(state!=='later')out[state]++}
  return out
 }
 const summary=()=>counts(read()||[],day());
 const action=(op,label,cls='place')=>`<button type="button" class="${cls}" data-lock="${op}">${label}</button>`;
 function card(x,today){
  const {state,days,first}=schedule(x,today);
  const status=!first?bi('未设日期','No date set'):days<0?bi('已过期 '+(-days)+' 天',(-days)+'d overdue'):days===0?bi('今天到期','Due today'):bi(days+' 天后到期','Due in '+days+'d');
  return `<article class="panel" data-item="${esc(x.id)}">
   <div class="lk-row"><small>${kinds()[x.kind]}</small><span class="lk-badge ${state}">${status}</span></div>
   <h2>${esc(x.name)}</h2>
   <dl>${fields(x.kind).map(k=>`<div class="lk-row ${first===k?'lk-next':''}"><dt>${tasks()[k]}</dt><dd>${x[k]||'—'}</dd></div>`).join('')}</dl>
   <div class="lk-buttons">${action('log',icon('plus',16)+bi('记录保养','Log work'),'primary')}${action('edit',bi('编辑','Edit'))}${action('remove',bi('删除','Delete'),'lk-danger')}</div>
   ${x.logs.length?`<details><summary>${bi('维护记录','Work history')} · ${x.logs.length}</summary>
    ${[...x.logs].sort((a,b)=>b.date.localeCompare(a.date)).map(l=>`<div class="lk-history" data-entry="${esc(l.id)}"><b>${l.date} · ${tasks()[l.task]}</b><p>${esc(l.note)}</p>
     ${action('amend',bi('修改记录','Edit entry'),'text')}${action('erase',bi('删除记录','Delete entry'),'lk-danger')}</div>`).join('')}</details>`:''}
  </article>`
 }
 function listView(list,filter){
  if(!list)return `<div class="panel" role="alert">${bi('无法读取装备记录。请检查本机存储，原记录未改动。','Unable to read gear records. Check browser storage. Existing data was left untouched.')}</div>`;
  const today=day(),n=counts(list,today);
  const shown=list.filter(x=>filter==='total'||schedule(x,today).state===filter).sort((a,b)=>schedule(a,today).days-schedule(b,today).days);
  return `<div class="lk-row"><h1>${bi('我的装备','Gear locker')}</h1>${action('add',icon('plus')+bi('添加装备','Add gear'),'primary')}</div>
   <p>${bi('日期由你填写，按加州日期提醒。请向厂家或维护机构核对周期和装备状态。','Set your own dates in Pacific time. Check intervals and equipment condition with your manufacturer or service center.')}</p>
   <div class="lk-tabs">${[['total',bi('全部装备','All gear')],['due',bi('已到期','Due now')],['soon',bi('未来 30 天','Next 30 days')]].map(([k,l])=>`<button data-lock="filter" data-view="${k}" aria-pressed="${filter===k}">${l}<b>${n[k]}</b></button>`).join('')}</div>
   ${shown.length?`<div class="lk-grid">${shown.map(x=>card(x,today)).join('')}</div>`:
   `<div class="panel lk-empty">${icon('watch',38)}<h2>${!list.length?bi('从一件常用装备开始','Start with one piece of gear'):bi('这个时段没有到期的装备','Nothing due in this window')}</h2>
    ${!list.length?bi('为调节器设置保养日期，或分别记录气瓶目视检查和水压测试日期。','Set a service date for your regulator or track cylinder visual and hydro dates separately.'):action('all',bi('查看全部','View all'))}</div>`}
   <p class="lk-note">${icon('info',16)} ${bi('仅保存在当前浏览器，清除网站数据会丢失记录。到期提醒只在站内显示。','Saved only in this browser. Clearing site data removes your records. Reminders appear on this site only.')}</p>
   <button class="text" data-go="gear">${icon('store',16)}${bi('查找潜店','Find dive shops')}</button>`
 }
 const html=()=>`<div id="locker19" class="wrap inside" translate="no">${listView(read(),'total')}</div>`;
 const options=(obj,v)=>Object.entries(obj).map(([k,l])=>`<option value="${k}" ${v===k?'selected':''}>${l}</option>`).join('');
 function editor(x,work,entry){
  const t=tasks(),task=entry?.task||schedule(x,day()).first||'service';
  const title=work?esc(x.name):x.id?bi('编辑装备','Edit gear'):bi('添加装备','Add gear');
  return `<form class="panel"><h2>${title}</h2>${work?`
   <label>${bi('维护项目','Work performed')}<select name="task">${options(Object.fromEntries(fields(x.kind).map(k=>[k,t[k]])),task)}</select></label>
   <label>${bi('完成日期','Completed')}<input type="date" name="date" required max="${day()}" value="${entry?.date||day()}"></label>
   <label>${bi('维护内容或潜店','Notes or shop')}<input name="note" maxlength="300" value="${esc(entry?.note||'')}"></label>
   <p>${bi('历史记录与提醒分开保存。如需修改下次日期，请在下方更新。','History and reminders are separate. Change the next date below if needed.')}</p>`:
   `<label>${bi('装备名称','Gear name')}<input name="name" required maxlength="72" value="${esc(x.name)}" placeholder="${bi('例如，蓝色气瓶','e.g. Blue cylinder')}"></label>
    <label>${bi('类型','Category')}<select name="kind" ${x.id?'disabled':''}>${options(kinds(),x.kind)}</select></label>`}
   <h3>${bi('下次到期日 · 可留空','Next due dates · optional')}</h3>
   ${Object.entries(t).map(([k,v])=>`<label data-task="${k}" ${fields(x.kind).includes(k)?'':'hidden'}>${v}<input name="${k}" type="date" value="${esc(x[k]||'')}"></label>`).join('')}
   <div class="lk-buttons"><button type="submit" class="primary">${bi('保存','Save')}</button>${action('cancel',bi('取消','Cancel'))}</div>
   <p role="alert"></p></form>`
 }
 function mount(){
  const root=document.getElementById('locker19');if(!root)return;
  let list=read(),filter='total';
  function draw(){list=read();root.innerHTML=listView(list,filter)}
  function message(text){
   const out=root.querySelector('[role=alert]');
   if(out)out.textContent=text;else alert(text)
  }
  function persist(next){
   if(JSON.stringify(read())!==JSON.stringify(list))return message(bi('记录已变动，请刷新后重试。','Records changed. Refresh and try again.'));
   try{localStorage.setItem(key,JSON.stringify(next))}catch{return message(bi('未能保存，请检查存储空间。','Could not save. Check available storage.'))}
   filter='total';draw()
  }
  function open(x,work,entry){
   root.innerHTML=editor(x,work,entry);
   const form=root.querySelector('form');
   form.querySelector('input,select').focus();
   form.onchange=()=>{
    const allowed=fields(form.elements.kind?.value||x.kind);
    form.querySelectorAll('[data-task]').forEach(el=>el.hidden=!allowed.includes(el.dataset.task))
   };
   form.onsubmit=e=>{
    e.preventDefault();
    const v=Object.fromEntries(new FormData(form));
    const item={...x,id:x.id||crypto.randomUUID(),kind:x.id?x.kind:v.kind};
    for(const k of fields(item.kind)){
     if(v[k]&&!validDate(v[k]))return message(bi('请核对日期','Check dates'));
     item[k]=v[k]||''
    }
    if(work){
     if(!validDate(v.date)||v.date>day())return message(bi('请核对完成日期','Check work date'));
     const log={id:entry?.id||crypto.randomUUID(),date:v.date,note:v.note.trim(),task:v.task};
     item.logs=[log,...x.logs.filter(l=>l.id!==log.id)]
    }else{
     if(!v.name.trim())return message(bi('请填写装备名称','Enter a gear name'));
     item.name=v.name.trim()
    }
    persist([item,...list.filter(r=>r.id!==item.id)])
   }
  }
  root.onclick=e=>{
   const b=e.target.closest('[data-lock]');if(!b)return;
   const op=b.dataset.lock;
   if(['filter','all','cancel'].includes(op)){filter=b.dataset.view||'total';return draw()}
   if(op==='add')return open({name:'',kind:'regulator',logs:[]},false);
   const x=list.find(r=>r.id===b.closest('[data-item]')?.dataset.item);if(!x)return;
   const log=x.logs.find(l=>l.id===b.closest('[data-entry]')?.dataset.entry);
   if(op==='remove'&&confirm(bi('删除装备及全部维护记录？','Delete this gear and all its history?')))persist(list.filter(r=>r!==x));
   if(op==='erase'&&log&&confirm(bi('删除这条记录？提醒日期将保留。','Delete this entry and keep reminder dates?')))persist(list.map(r=>r===x?{...x,logs:x.logs.filter(l=>l!==log)}:r));
   if(['edit','log','amend'].includes(op))open(x,op!=='edit',log)
  }
 }
 return {html,mount,summary}
})();
