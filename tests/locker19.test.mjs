import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const src=readFileSync(new URL('../public/locker19.js',import.meta.url),'utf8')
function page(rows,en=true){
 let state=JSON.stringify(rows)
 const root={innerHTML:'',querySelector:()=>form}
 const form={querySelector:()=>({focus(){}})}
 const context={window:{},document:{getElementById:()=>root},FormData:class {constructor(){return Object.entries(form.values)}},
  localStorage:{getItem:()=>state,setItem:(_,v)=>{state=v}},bi:(z,e)=>en?e:z,icon:()=>'',localDay:()=> '2027-01-01',
  esc:x=>String(x).replaceAll('<','&lt;'),confirm:()=>true,crypto}
 runInNewContext(src,context)
 const app=context.window.kdLocker
 app.mount()
 const click=(lock,item,entry)=>root.onclick({target:{closest:()=>({dataset:{lock},closest:()=>({dataset:{item,entry}})})}})
 const submit=values=>{form.values=values;form.onsubmit({preventDefault(){}})}
 return {app,click,submit,read:()=>JSON.parse(state)}
}
const tank={kind:'cylinder',id:'t',name:'Blue tank',inspection:'2026-12-31',hydro:'2027-01-20',service:'',logs:[]}
test('A cylinder counts once by earliest deadline. Include today and day 30, exclude day 31.',()=>{
 const {app}=page([tank,...['','2027-01-01','2027-01-31','2027-02-01'].map(service=>({kind:'computer',name:'Dive computer',id:'id'+service,service,logs:[]}))])
 assert.deepEqual({...app.summary()},{total:5,due:2,soon:1})
 assert.match(app.html(),/1d overdue/)
 assert.match(app.html(),/Due today/)
})
test('Equipment and maintenance lifecycle retains user dates and never infers an interval',()=>{
 const {app,click,submit,read}=page([])
 click('add');submit({...tank,name:'<Test>'})
 assert.match(app.html(),/&lt;Test>/)
 const id=read()[0].id
 click('log',id);submit({...tank,inspection:'',note:'inspect',task:'inspection',date:'2026-11-28'})
 assert.deepEqual({...app.summary()},{total:1,due:0,soon:1})
 const log=read()[0].logs[0].id
 click('amend',id,log);submit({...tank,inspection:'',note:'Rechecked',task:'inspection',date:'2026-11-29'})
 assert.equal(read()[0].logs.length,1)
 assert.match(app.html(),/Rechecked/)
 click('erase',id,log)
 assert.doesNotMatch(app.html(),/Rechecked/)
 assert.equal(read()[0].hydro,tank.hydro)
 click('edit',id);submit({...tank,name:'Renamed',inspection:'',hydro:''})
 assert.match(app.html(),/Renamed/)
 assert.deepEqual({...app.summary()},{total:1,due:0,soon:0})
 click('remove',id)
 assert.deepEqual(read(),[])
})
test('Bilingual reminders and invalid stored records',()=>{
 assert.match(page([tank],false).app.html(),/气瓶水压测试/)
 assert.match(page([{...tank,inspection:'2027-02-29'}]).app.html(),/Unable to read/)
})
