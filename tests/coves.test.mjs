import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const browser = vm.createContext({window:{}})
for (const f of ['catalog','breaks','coves']){
  vm.runInContext(readFileSync(new URL('../public/'+f+'.js',import.meta.url),'utf8'),browser)
}
const profiles = vm.runInContext('KD_COVES',browser)

test('all OC shore sites and surf breaks have sourced bilingual terrain and access guidance',()=>{
  const {ATLAS,BREAKS} = browser.window
  const points = [
    ...ATLAS.filter(s=>s.reg==='oc' && s.access==='shore'),
    ...BREAKS.filter(s=>s.county==='OC')
  ]
  assert.ok(points.length>=13)
  for(const {id} of points){
    const p=profiles[id]
    assert.ok(p,id)
    for(const field of ['entry','zone','exposure']){
      assert.match(p[field][0],/\p{Script=Han}/u,id)
      assert.match(p[field][1],/[a-z]+/i,id)
      assert.doesNotMatch(p[field][1],/\p{Script=Han}/u,id)
    }
    assert.ok(p.urls.length && p.urls.every(url=>new URL(url).protocol==='https:'),id)
    assert.ok([true,false,null].includes(p.steps),id)
    assert.ok(['limited','moderate','advanced','unknown'].includes(p.demand),id)
  }
})

test('different approaches retain local hazards despite shared regional sources',()=>{
  assert.equal(profiles.shaws.steps,true)
  assert.match(profiles.shaws.entry[1],/Fairview/)
  assert.equal(profiles.crescent.steps,false)
  assert.match(profiles.crescent.entry[1],/ramp/i)
  assert.match(profiles.salt.entry[1],/steep/i)
  assert.match(profiles.divers.exposure[1],/south/i)
  assert.match(profiles.thalia.exposure[1],/rip/i)
  assert.match(profiles.doheny.exposure[1],/runoff/i)
  assert.match(profiles.doheny.zone[1],/San Juan Creek/)
})

test('the Emerald City shore reference is not presented as the reef or a routine cove dive',()=>{
  const reef=profiles['catalog-104']
  assert.equal(reef.demand,'advanced')
  assert.match(reef.zone[0],/未核实/)
  assert.match(reef.zone[1],/unverified/i)
  assert.match(reef.entry[1],/shore reference/i)
})
