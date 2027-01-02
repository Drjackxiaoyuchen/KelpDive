import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {waterForOC} from '../marine/ocWater.mjs'

function harness(en=true){
 const ui={reads:0,tasks:new Map(),pins:[],key:null,panel:null,zoom:null}
 const map={
  on(k,fn){assert.equal(k,'zoomend');ui.zoom=fn},
  off(k,fn){assert.equal(fn,ui.zoom);ui.zoom=null},
  latLngToContainerPoint([lat,lon]){
   assert.ok(Number.isFinite(lat)&&Number.isFinite(lon))
   return {lat,lon,distanceTo:p=>Math.hypot(p.lat-lat,p.lon-lon)*(ui.scale||1)}
  }
 }
 const root={querySelector:()=>({append:key=>ui.key=key})}
 const c={
  document:{
   createElement:()=>({remove:()=>ui.key=null}),querySelector:()=>ui.panel,addEventListener(){}
  },
  L:{
   divIcon:x=>x,
   layerGroup:()=>({addTo(){return this},remove(){ui.pins=[]},clearLayers(){ui.pins=[]}}),
   marker:(p,opts)=>({opts,addTo(){ui.pins.push(this);return this},
    getElement(){return this.el={setAttribute:(k,v)=>this.label=v}},on(k,f){this.click=f}})
  },
  getLive:id=>c.SITES.find(a=>a.id===id),atlasItem:id=>c.ATLAS.find(a=>a.id===id),
  KD_EN:en,num:Number.isFinite,bi:(zh,eng)=>en?eng:zh,esc:s=>s.replaceAll('<','&lt;'),
  show:(title,html)=>ui.panel={innerHTML:html,contains:()=>false},
  link:(url,label)=>url+label,localDay:()=> '2026-12-31',ptHour:()=> '10:09',
  rankRead:(path,force)=>{
   assert.equal(path,'api/outlook');assert.equal(force,false)
   ui.reads++;return new Promise(resolve=>ui.done=resolve)
  },
  setTimeout:(f,ms)=>{ui.tick=f;ui.tasks.set(f,ms);return f},clearTimeout:f=>{ui.tasks.delete(f);if(f===ui.tick)ui.tick=null}
 }
 c.window=c
 vm.createContext(c)
 for(const file of ['catalog','sites','breaks','pins','shops','guideData','guide','coves','coastLens','water21']){
  vm.runInContext(readFileSync('public/'+file+'.js','utf8'),c)
 }
 ui.api=c.kdWater21
 ui.api.mount(map,root)
 ui.feed=async (age=500)=>{
  ui.done({water:waterForOC([
   {address:'HEISLRz',title:'Laguna Beach - Divers Cove',categories:[{name:'closure'}]},
   {address:'OLB05',title:'Laguna Beach - Crescent Bay',categories:[{name:'good'}]},
   {address:'CLEOz',title:'<img>',categories:[{name:'warning'}]}
  ],new Date(Date.now()-age).toISOString())})
  await new Promise(resolve=>setImmediate(resolve))
 }
 return ui
}
test('OC notices cluster all 13 points, distinguish a neighboring alert from a direct closure, and link to guides',async()=>{
 const ui=harness()
 assert.equal(ui.reads,0)
 ui.api.toggle(true);ui.api.toggle(true)
 assert.equal(ui.reads,1)
 assert.equal(ui.pins.length,1)
 ui.key.onclick()
 assert.match(ui.panel.innerHTML,/Checking/)
 await ui.feed()
 assert.match(ui.pins[0].label,/Closure/)
 assert.match(ui.panel.innerHTML,/Checked 2026-12-31 10:09 PT/)
 assert.match(ui.panel.innerHTML,/On site · Closure/)
 assert.match(ui.panel.innerHTML,/Nearby · Closure · Check boundaries/)
 assert.match(ui.panel.innerHTML,/&lt;img>/)
 assert.match(ui.panel.innerHTML,/ocbeachinfo.com/)
 assert.match(ui.panel.innerHTML,/data-atlas="catalog-104"/)
 assert.match(ui.panel.innerHTML,/data-wk-break="thalia"/)
 assert.equal(ui.panel.innerHTML.match(/class="w21row/g).length,13)
 ui.scale=100000;ui.zoom()
 assert.ok(ui.pins.length>5)
 ui.pins.find(p=>p.label.includes('Thalia')).el.onkeydown({key:'Enter',preventDefault(){},stopPropagation(){}})
 assert.match(ui.panel.innerHTML,/w21picked" data-wk-break="thalia"/)
 ui.api.leave()
 assert.deepEqual(ui.pins,[])
 assert.equal(ui.tasks.size,0);assert.equal(ui.key,null);assert.equal(ui.tick,null);assert.equal(ui.zoom,null)
})
test('stale notices are never presented as active, and pending reads cannot repaint after leaving',async()=>{
 const ui=harness(false)
 ui.api.toggle(true)
 await ui.feed(600001)
 ui.key.onclick()
 assert.match(ui.panel.innerHTML,/暂无有效公告数据/)
 assert.doesNotMatch(ui.panel.innerHTML,/水域关闭|细菌警告|未匹配到公告/)
 ui.tick()
 ui.api.leave()
 await ui.feed()
 assert.equal(ui.tick,null)
 assert.deepEqual(ui.pins,[])
 assert.doesNotMatch(ui.panel.innerHTML,/水域关闭/)
})

test('a hanging refresh cannot keep expired alerts on screen',async()=>{
 const ui=harness()
 ui.api.toggle(true)
 await ui.feed(299000)
 const [expire]=[...ui.tasks.keys()].filter(job=>job!==ui.tick)
 ui.pins[0].click()
 assert.match(ui.panel.innerHTML,/On site · Closure/)
 ui.tick()
 expire()
 assert.doesNotMatch(ui.panel.innerHTML,/Closure/)
 assert.match(ui.pins[0].label,/Unverified/)
 ui.api.leave()
})
