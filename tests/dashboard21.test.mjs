import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const code=readFileSync(new URL('../public/dashboard21.js',import.meta.url),'utf8');
const fixed=['#homeLens','#arPanel','#wkTools','#stats','.rowline','#coastStrip','.split','#dash21bar'];
const panels=['#wxPanel','#hourlyPane','#stationPanel','.split.lower'];
function fixture(saved=null,blocked=false){
 const nodes=Object.fromEntries([...fixed,...panels,'#dash21edit'].map(id=>[id,{id}]));
 let children=[...fixed.slice(0,6),panels[0],'.split',...panels.slice(1)].map(k=>nodes[k]);
 const root={
  querySelector:q=>q==='#dash21bar'&&!children.includes(nodes[q])?null:nodes[q.replace(':scope > ','')],
  insertAdjacentHTML:()=>children.push(nodes['#dash21bar']),
  append(...els){children=[...children.filter(n=>!els.includes(n)),...els]}
 };
 let focus,atHome=true;
 const controls={
  ol:{querySelector:q=>({focus(){focus=q}})},
  '[data-save21]':{},'[data-reset21]':{},'[role=status]':{}
 };
 const window={},modal={close(){this.open=false}};
 runInNewContext(code,{
  window,modal,icon:()=>'',bi:(zh,en)=>en,show(){modal.open=true},
  document:{querySelector:q=>q==='.dashboard'?(atHome?root:null):{querySelector:q=>controls[q]}},
  localStorage:{
   getItem(){if(blocked)throw Error();return saved},
   setItem(k,v){if(blocked)throw Error();saved=v}
  }
 });
 return {
  ...window.kdDashboard21,nodes,modal,controls,saved:()=>saved,children:()=>children,focus:()=>focus,
  atHome:b=>atHome=b,
  move(panel,shift){controls.ol.onclick({target:{closest:()=>({dataset:{panel,shift:String(shift)}})}})},
  save:()=>controls['[data-save21]'].onclick(),reset:()=>controls['[data-reset21]'].onclick()
 };
}

test('Home keeps alert nodes in place and preserves actual forecast nodes across repeated mounts',()=>{
 const f=fixture('["stations","unknown","stations"]');
 f.mount();f.mount();
 const expected=[...fixed,panels[2],panels[0],panels[1],panels[3]];
 assert.deepEqual(f.children().map(x=>x.id),expected);
 f.children().forEach((node,i)=>assert.equal(node,f.nodes[expected[i]]));
});

test('Reordering is a draft until saved, with focus following the same panel at the boundary',()=>{
 const f=fixture('invalid JSON');
 f.mount();
 f.nodes['#dash21edit'].onclick();
 f.move('hourly',-1);
 assert.equal(f.focus(),'[data-panel="hourly"][data-shift="1"]');
 assert.equal(f.saved(),'invalid JSON');
 assert.deepEqual(f.children().slice(-4).map(n=>n.id),panels);
 f.modal.close();f.open();f.save();
 assert.deepEqual(JSON.parse(f.saved()),['weather','hourly','stations','access']);
 f.open();f.move('hourly',-1);f.save();
 assert.equal(f.modal.open,false);
 assert.equal(f.children().at(-4).id,'#hourlyPane');
 const again=fixture(f.saved());
 again.mount();
 assert.equal(again.children().at(-4).id,'#hourlyPane');
 again.open();again.reset();again.save();
 assert.deepEqual(again.children().slice(-4).map(n=>n.id),panels);
});

test('Settings works away from home and handles denied browser storage',()=>{
 const f=fixture(null,true);
 f.atHome(false);f.open();f.move('stations',1);f.save();
 assert.match(f.controls['[role=status]'].textContent,/session/);
 assert.equal(f.saved(),null);
 f.atHome(true);f.mount();
 assert.equal(f.children().at(-1).id,'#stationPanel');
});
