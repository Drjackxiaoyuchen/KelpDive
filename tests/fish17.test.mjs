import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
const context={window:{},document:{addEventListener(){}}}
for(const path of ['fieldPhotos.js','lafish4.js'])vm.runInNewContext(read('public/'+path,'utf8'),context)
const win=context.window
for(const en of [false,true])test('LA/OC guide renders nine credited photos and seasonal exceptions '+(en?'EN':'ZH'),()=>{
 win.KD_EN=en
 const html=win.laFishHTML()
 assert.equal(html.match(/data-la-photo=/g)?.length,9)
 for(const id of [45,44,22,7,35,116,38,18,56]){
  const photo=win.FIELD_PHOTOS['sp'+id]
  for(const term of [photo.credit,photo.file,photo.url,photo.licenseUrl,photo.license])assert.ok(html.includes(term),term)
 }
 assert.ok(html.indexOf('Giant Sea Bass')<html.indexOf('Kelp Bass'))
 for(const term of en?['No take','Mar 15 – Jun 15','Jun 16 – Dec 31','Jan 1 – Feb 28','Mar 1 – Dec 31','1 fish only','at most 4 barred','under 24 in']:['全年禁捕','3 月 15 日 – 6 月 15 日','6 月 16 日 – 12 月 31 日','1 月 1 日 – 2 月 28 日','3 月 1 日 – 12 月 31 日','限 1 条','条纹沙鲈最多 4 条','叉长不足 24 英寸'])assert.ok(html.includes(term),term)
 assert.ok(html.includes('§28.26'))
 assert.ok(html.includes('2026'))
})
