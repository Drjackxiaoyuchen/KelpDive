import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {setImmediate} from 'node:timers/promises'

function calendar(id,en=true,fetch=async()=>({ok:false})){
 const fields={}
 const root={isConnected:true,querySelector(key){return fields[key]??={}}}
 const months=root.querySelector('.cal19months')
 months.children=Array.from({length:12},()=>({
  setAttribute(k,v){this[k]=v},querySelector(k){return this[k]??={style:{}}}
 }))
 const location={hash:'#calendar/'+id}
 const ctx={window:{},location,history:{replaceState:(_,__,hash)=>location.hash=hash},fetch,AbortSignal,
  bi:(zh,us)=>en?us:zh,esc:t=>String(t).replaceAll('<','&lt;'),link:(u,t)=>'<a href="'+u+'">'+t+'</a>',
  document:{querySelector:()=>root},localDay:t=>new Date(t).toISOString().slice(0,10)}
 for(const name of ['sites','species','fieldPhotos','calendar19'])runInNewContext(readFileSync('public/'+name+'.js','utf8'),ctx)
 Object.assign(ctx,ctx.window,{site:ctx.window.SITES[0]})
 const html=ctx.kdCalendar.html()
 ctx.kdCalendar.mount()
 const select=n=>months.onclick({target:{closest:()=>({dataset:{cal19Month:String(n)}})}})
 const change=id=>fields['#cal19spot'].onchange({target:{value:id}})
 return {html,fields,months,location,select,change,cards:()=>fields['#cal19cards'].innerHTML,posts:()=>fields['#cal19reports'].innerHTML}
}
test('OC calendar credits all ten photos, links exact site and month filters and displays regional cues even at zero counts',()=>{
 const c=calendar('salt')
 assert.match(c.html,/value="salt" selected/)
 c.select(1)
 assert.equal(c.months.children[0].strong.textContent,0)
 assert.match(c.cards(),/Spawning peaks in January/)
 assert.match(c.cards(),/No records this month/)
 assert.equal((c.cards().match(/creativecommons.org|Public domain per Commons/g)||[]).length,10)
 c.change('shaws')
 assert.equal(c.location.hash,'#calendar/shaws')
 c.select(12)
 assert.match(c.cards(),/lat=33.5462&lng=-117.7984&radius=0.2.*taxon_id=53693&month=12/)
 assert.match(c.cards(),/>15 records</)
 assert.equal(c.months.children[11]['aria-pressed'],'true')
})
test('Unlisted IDs fall back to the current OC site. All 72 site and month views have photos and Chinese source links',()=>{
 const c=calendar('constructor',false)
 assert.match(c.html,/value="shaws" selected/)
 for(const id of ['shaws','divers','crescent','woods','salt','crystal']){
  c.change(id)
  for(let i=1;i<=12;i++){
   c.select(i)
   assert.equal((c.cards().match(/季节资料<\/a>/g)||[]).length,10)
   assert.doesNotMatch(c.cards(),/undefined/)
  }
 }
})
test('Only public site-matched reports from the selected Pacific month are shown and observations stay text',async()=>{
 const obs={observed:Date.parse('2026-02-01T01:00:00Z'),spot:'woods',fish:'<test>'}
 const c=calendar('woods',true,async()=>({ok:true,json:async()=>({posts:[obs,{...obs,spot:'area-oc',fish:'regional'},{...obs,hidden:1,fish:'hidden'}]})}))
 await setImmediate()
 c.select(1)
 assert.match(c.posts(),/&lt;test>/)
 assert.doesNotMatch(c.posts(),/regional|hidden|<test>/)
 c.select(2)
 assert.match(c.posts(),/No matching reports/)
})
test('Failed reporting endpoint is distinct from empty results',async()=>{
 const c=calendar('crystal')
 await setImmediate()
 assert.match(c.posts(),/Community unavailable/)
})
