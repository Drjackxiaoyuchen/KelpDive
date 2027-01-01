import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {waterForOC} from '../marine/ocWater.mjs'
import {notices} from '../marine/notices.mjs'
import {feeds} from '../marine/feeds4.mjs'

const checked='2026-12-31T15:40:00Z'
const station=(address,title,...names)=>({address,title,categories:names.map(name=>({name}))})
const divers=(...names)=>station('HEISLRz','Laguna Beach - Divers Cove',...names)
const crescent=(...names)=>station('OLB05','Laguna Beach - Crescent Bay',...names)

test('Only an exact station and site designation can transfer an OC closure',()=>{
  const {spots}=waterForOC([divers('Rain Advisory','Closure'),crescent('Good')],checked)
  assert.equal(spots.divers.status,'closure')
  assert.equal(spots.divers.match,'exact')
  assert.equal(spots.shaws.status,'uncertain')
  assert.equal(spots.shaws.match,'nearby')
  assert.equal(spots.shaws.notice,'closure')
  assert.equal(spots.crescent.status,'uncertain')
  assert.equal(spots.woods.status,'unknown')
  assert.equal(waterForOC([crescent('Closure')],checked).spots['catalog-104'].status,'uncertain')
  const moved=station('HEISLRz','Laguna Beach - a different station','Closure')
  assert.equal(waterForOC([moved],checked).spots.divers.status,'uncertain')
})

test('Rain context remains regional and a neighboring clear marker cannot confer a result',()=>{
  const {spots}=waterForOC([divers('Rain Advisory'),station('PEARLz','Laguna Beach - Pearl Street Beach','Good')],checked)
  assert.deepEqual(spots.shaws,{status:'rain',match:'nearby',name:'Laguna Beach - Divers Cove'})
  assert.equal(spots.woods.status,'unknown')
  assert.equal(waterForOC([divers('Good')],checked).spots.divers.status,'clear')
  for(const name of ['No recent data','Unexpected category','']){
    assert.equal(waterForOC([divers(name)],checked).spots.divers.status,'unknown')
  }
})

test('Missing source data leaves every OC shore and surf point unverified',()=>{
  const {spots,ok,checkedAt}=waterForOC()
  const places=JSON.parse(readFileSync(new URL('../marine/places.json',import.meta.url)))
  assert.deepEqual(Object.keys(spots).sort(),places.filter(a=>a.county==='OC').map(a=>a.id).sort())
  assert.equal(ok,false)
  assert.equal(checkedAt,null)
  assert.ok(Object.values(spots).every(s=>s.status==='unknown'))
})

test('Outlook and feed share one county check; stale markers clear when the source fails',async t=>{
  let now=Date.parse(checked),reads=0
  t.mock.method(Date,'now',()=>now)
  t.mock.method(globalThis,'fetch',async url=>{
    if(String(url)!=='https://ocbeachinfo.com/')return new Response('',{status:503})
    reads++
    return reads===1?new Response('m.maps('+JSON.stringify({places:[divers('Warning'),crescent('Advisory')]})+');'):new Response('layout changed')
  })
  const {water}=await notices()
  assert.equal(water.ok,true)
  assert.equal(water.spots.divers.status,'warning')
  assert.equal(water.spots.crescent.status,'advisory')
  now+=60000
  const feed=await feeds()
  assert.equal(feed.sources.find(s=>s.name==='OC Beachinfo').checkedAt,water.checkedAt)
  assert.equal(feed.items.filter(s=>s.source==='OC Beachinfo').length,2)
  assert.equal(reads,1)
  now+=121000
  const retry=await notices()
  assert.equal(reads,2)
  assert.equal(retry.water.ok,false)
  assert.equal(retry.water.spots.divers.status,'unknown')
})
