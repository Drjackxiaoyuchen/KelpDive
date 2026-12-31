import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const oz='https://relay.ozolio.com/pub.api?cmd=embed&oid='
const ip='https://g1.ipcamlive.com/player/player.php?alias=blackiessurfcam'
const players={
 laguna:oz+'EMB_WQYS000009DA',
 newport:ip+'1&skin=white',
 newpier:ip+'2&skin=white',
 sanc:'https://www.youtube.com/embed/2c7NV66YzKA?autoplay=1&mute=1&playsinline=1',
 scripps:oz+'EMB_UFJR00000F0C',
 smp:oz+'EMB_DDLQ00000228'
}
const links={monarch:'hdontap.com',dana:'hdontap.com',hbn:'hbcams.com',hbs:'hbcams.com',shores:'hdontap.com'}
const load=()=>{
 const ctx={window:{},location:{},site:{id:'test',name:'Test'},county:{},
  kmBetween:(_,c)=>c.id==='dana'?0:1,dist:String,get:(_,v)=>v,icon:()=>'',bi:s=>s,
  link:url=>'<a href="'+url+'"></a>',esc:s=>String(s).replaceAll('&','&amp;'),place:()=>'',locationOrigin:()=>({name:'Test'})}
 vm.runInNewContext(readFileSync('public/cams.js','utf8'),ctx)
 return ctx.window
}

test('Live starts on an embedded feed even if a link-only camera is closer',()=>{
 const html=load().camHTML()
 assert.equal((html.match(/data-kdc-select=/g)||[]).length,11)
 assert.match(html,/<iframe /)
 assert.match(html,/6 个站内播放 · 5 个原站播放/)
})
test('Six publisher players keep their individual feeds, reload and original-site links',()=>{
 for(const [id,url] of Object.entries(players)){
  const app=load()
  app.pickCoastCam(id)
  const html=app.camHTML().replaceAll('&amp;','&')
  assert.deepEqual([...html.matchAll(/<iframe [^>]*src="([^"]+)"/g)].map(m=>m[1]),[url],id)
  assert.match(html,/data-kdc-reload/)
  assert.match(html,/class="kdc-support".*<a href="https:..[^"]+"/)
  assert.doesNotMatch(html,/\.m3u8|\.mpd\b/)
 }
})
test('Five publisher-only cameras retain direct links',()=>{
 for(const [id,domain] of Object.entries(links)){
  const app=load()
  app.pickCoastCam(id)
  const html=app.camHTML()
  assert.doesNotMatch(html,/<iframe|data-kdc-reload/)
  assert.ok(html.includes('href="https://'+domain+'/'),id)
 }
})
