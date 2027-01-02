import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const src=readFileSync(new URL('../public/outdoor20.js',import.meta.url),'utf8')
function open(storage,en=true){
 const classes=new Set(),button={setAttribute(k,v){this[k]=v}},notice={}
 const document={documentElement:{classList:{contains:key=>classes.has(key),toggle:(key,on)=>on?classes.add(key):classes.delete(key)}},
  getElementById:id=>id==='outdoor20'?button:notice}
 const window={}
 runInNewContext(src,{window,document,localStorage:storage,icon:()=>'',bi:(z,e)=>en?e:z})
 const mode=window.kdOutdoor
 mode.mount()
 return {mode,button,notice}
}

test('Outdoor mode is opt-in and persists through a reload and language change',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 const a=open(storage)
 assert.match(a.mode.html(),/Outdoor mode/)
 assert.match(a.mode.html(),/aria-checked="false"/)
 a.button.onclick()
 assert.equal(a.button['aria-checked'],'true')
 const b=open(storage,false)
 assert.match(b.mode.html(),/户外模式/)
 assert.match(b.mode.html(),/aria-checked="true"/)
 b.button.onclick()
 assert.match(open(storage).mode.html(),/aria-checked="false"/)
})

test('Without browser storage, outdoor mode still works and explains its lifetime',()=>{
 const denied=()=>{throw new Error('Blocked')}
 const {button,notice}=open({getItem:denied,setItem:denied})
 button.onclick()
 assert.equal(button['aria-checked'],'true')
 assert.match(notice.textContent,/this visit only/)
 button.onclick()
 assert.equal(button['aria-checked'],'false')
})
