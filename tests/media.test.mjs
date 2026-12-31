import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import vm from 'node:vm'

const read = f => readFileSync('public/' + f, 'utf8')
const ledger = read('PHOTOS.md')
const context = { window:{} }
vm.runInNewContext(read('guideData.js'), context)
vm.runInNewContext(read('species.js'), context)

test('Each published raster and video appears in the media ledger and vice versa', () => {
 const files = readdirSync('public', {recursive:true}).filter(f => /\.(?:jpe?g|png|avif|webp|gif|mp4|mov|webm)$/i.test(f))
 const documented = Array.from(ledger.matchAll(/\]\(((?:media|assets)\/[^)]+)\)/g), m => m[1])
 assert.deepEqual(files.sort(),documented.sort())
 for (const p of context.window.GUIDE_PHOTOS) {
  const row = ledger.split('\n').find(line => line.includes(']('+p.file+')'))
  for(const field of ['credit','url','license','licenseUrl']) assert.ok(row?.includes(p[field]), p.file+' '+field)
 }
})

test('Opening media, posters and individual agency credits stay aligned', () => {
 const source = read('intro.js')
 assert.ok(read('index.html').includes('/media/pacific-'))
 assert.ok(source.includes('/media/pacific-') && source.includes('NOAA Fisheries'))
 for(const id of ['4084857759001','5211554378001','897665702001']){
  assert.ok(source.includes(id) && ledger.includes(id))
 }
 for (const layout of ['wide','tall']) for(const ext of ['mp4','jpg'])
  assert.ok(ledger.includes('pacific-'+layout+'.'+ext))
})

test('All 149 field guide entries have local photos with individual credits and reusable licenses', () => {
 assert.ok(context.window.SPECIES.length>=149)
 for (const s of context.window.SPECIES) {
  assert.equal(new URL(s.url).hostname,'marinespecies.wildlife.ca.gov')
  assert.equal(s.image,undefined)
 }
 assert.doesNotMatch(read('speciesUI.js'),/blob\.core\.windows\.net|\br\.image\b/)
 vm.runInNewContext(read('fieldPhotos.js'),context)
 const {FIELD_PHOTOS:photos,SPECIES:species}=context.window
 assert.deepEqual(Object.keys(photos).sort(),Array.from(species,s=>s.id).sort())
 assert.equal(new Set(Object.values(photos).map(p=>p.file)).size,species.length)
 for(const p of Object.values(photos)){
  assert.match(p.file,/^assets\/[a-z0-9]+\.(webp|jpg)$/)
  const row=ledger.split('\n').find(line=>line.includes(']('+p.file+')'))
  for(const key of ['title','credit','url','license','licenseUrl']){
   assert.ok(p[key]?.trim() && row?.includes(p[key]),p.file+' '+key)
  }
  assert.match(p.license,/^(CC0 1\.0|CC BY(-SA)? (2\.0|2\.5|4\.0)|Public domain \(US\)|Public domain per Commons)$/)
  if(p.url.includes('inaturalist.org')) assert.ok(p.photoId && row.includes('#'+p.photoId))
 }
})
