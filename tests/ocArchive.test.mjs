import test from 'node:test'
import assert from 'node:assert/strict'
import {validRun} from '../marine/ocArchive.mjs'
import {version} from '../marine/history.mjs'
const H=3600000,now=Math.floor(Date.now()/H)*H
const stamp=new Date(now-3000).toISOString()
const row={target:now+2*H,grade:0,score:.12,wave:1.4,wind:4,sst:18,
 inputs:{kd:{value:.1,fetchedAt:now-1000},rain:0,waveMax:1.8,weatherAt:stamp,marineAt:stamp}}
const sample=(r=row)=>({version,generated:now,sites:{shaws:[r]}})
test('OC import bounds provider age, site, versions and time',()=>{
 const data=sample()
 assert.equal(validRun(data,'shaws',now+H/2).length,1)
 for(const t of [now-1,now+H+1])assert.deepEqual(validRun(data,'shaws',t),[])
 assert.deepEqual(validRun({...data,version:'old'},'shaws',now),[])
 assert.deepEqual(validRun(data,'area-oc',now),[])
})
test('OC import rejects invalid or contradictory data as a whole',()=>{
 for(const change of [{target:now+1},{grade:1},{score:0.7},{wave:NaN},{wind:'bad'},{inputs:{}},{inputs:{...row.inputs,kd:null}},{inputs:{...row.inputs,marineAt:'2021-01-01'}}]){
  assert.deepEqual(validRun(sample({...row,...change}),'shaws',now),[])
 }
 const data=sample()
 data.sites.shaws.push(row)
 assert.deepEqual(validRun(data,'shaws',now),[])
})
