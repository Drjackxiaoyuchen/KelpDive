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

test('Species profiles and webcam directory avoid unreviewed external media', () => {
 assert.ok(context.window.SPECIES.length>=149)
 for (const s of context.window.SPECIES) {
  assert.equal(new URL(s.url).hostname,'marinespecies.wildlife.ca.gov')
  assert.equal(s.image,undefined)
 }
 assert.doesNotMatch(read('speciesUI.js'),/blob\.core\.windows\.net|\br\.image\b/)
 assert.doesNotMatch(read('cams.js'),/relay\.ozolio|ipcamlive\.com/)
})
