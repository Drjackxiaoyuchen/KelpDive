// Run only against the loopback development adapter. Creates and cancels one local buddy trip.
'use strict'
const assert = require('node:assert/strict')
const {randomUUID} = require('node:crypto')
const origin = 'http://127.0.0.1:8796'
const guest = 'guest', owner = 'buddy', other = 'developer'
let requests = 0

async function call(actor, body, expected = 200, headers = {}) {
  const res = await fetch(origin + '/api/buddy', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: {
      origin, 'Content-Type': 'application/json', 'X-Kelp-Buddy': '1',
      cookie: 'kdLocal=' + actor, ...headers
    },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  })
  requests++
  const statuses = Array.isArray(expected) ? expected : [expected]
  assert.ok(statuses.includes(res.status), actor + ' ' + (body?.op || 'validation') + ' expected ' + expected + ', got ' + res.status)
  // Cross-origin requests are rejected by local.ts before the JSON handler runs.
  if (headers.origin && headers.origin !== origin) {
    await res.body?.cancel()
    return
  }
  assert.match(res.headers.get('cache-control') || '', /private, no-store/)
  assert.match(res.headers.get('vary') || '', /Cookie/i)
  const data = await res.json()
  if (!res.ok) assert.deepEqual(data, {error: res.status})
  return data
}

const day = 86400000
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format()
const shifted = n => new Date(Date.parse(today) + day * n).toISOString().slice(0,10)
const input = {
  spot:'shaws', date:shifted(1), at:'08:30', back:'11:15',
  activity:'水肺', meet:'  Local regression · 集合点  '
}
const allowed = ['id','mine','updated','revision','expires','cancelled','spot','date','at','back','activity','meet'].sort()

async function main() {
  // Verify the local simulated accounts before writing anything.
  const mine = {op:'mine'}
  assert.deepEqual(await call(guest,mine), {login:'/#community'})
  const before = await call(owner,mine)
  assert.ok(Array.isArray(before.trips))
  assert.ok(before.trips.filter(t=>t.expires > Date.now()+6*day).length < 10, 'Local buddy quota exhausted')
  const missing = randomUUID()
  await call(guest, {op:'read',id:missing}, 404)
  await call(guest, {op:'create',...input}, 401)
  await call(owner, mine, 403, {origin:'https://example.invalid'})
  await call(owner, mine, 403, {'X-Kelp-Buddy':''})
  await call(owner, mine, 400, {'Content-Type':'text/plain'})
  await call(owner, '{', 400)
  await call(owner, [], 400)
  await call(owner, {op:'read',id:'shaws'}, 400)
  await call(owner, {op:'mine',extra:'x'.repeat(2500)}, 400)

  const created = await call(owner, {
    op:'create',...input, owner:'ignore', email:'private@example.invalid', phone:'ignore',
    note:'local-only', contacts:['private'], gps:[0,0], revision:9, cancelled:true
  }, 201)
  const {id} = created
  const read = {op:'read',id}
  const cancel = revision => ({op:'cancel',id,revision})
  try {
    assert.deepEqual(Object.keys(created).sort(),allowed)
    assert.equal(created.mine,true)
    assert.equal(created.cancelled,false)
    assert.equal(created.revision,1)
    assert.equal(created.expires-created.updated,7*day)
    assert.equal(created.meet,input.meet.trim())
    assert.ok((await call(owner,mine)).trips.some(t=>t.id===id))
    assert.equal((await call(other,mine)).trips.some(t=>t.id===id),false)
    for (const actor of [guest,other]) {
      assert.deepEqual(await call(actor,read),{...created,mine:false})
      await call(actor, {op:'update',id,revision:1,...input}, actor===guest?401:409)
      await call(actor, cancel(1), actor===guest?401:409)
    }

    const change = {op:'update',id,revision:1,...input}
    for (const bad of [
      {spot:'no-such-spot'}, {activity:'other'}, {date:shifted(-1)}, {date:shifted(7)}, {date:'2027-02-30'},
      {at:'24:00'}, {at:'8:00'}, {back:'08:30'}, {back:'07:00'}, {meet:' '}, {meet:101},
      {meet:'x'.repeat(101)}, {meet:'<tag>'}, {meet:'a\nb'}, {meet:'a\u202eb'},
      {revision:0}, {revision:1.1}, {revision:'1'}, {op:'publish'}
    ]) await call(owner, {...change,...bad}, 400)
    assert.deepEqual(await call(owner,read),created)

    // Two tabs save the same revision. Exactly one may change the stored trip.
    const race = await Promise.all(['A','B'].map(meet=>call(owner, {
      ...change,meet,spot:'crystal',date:shifted(6),activity:'自由潜'
    }, [200,409])))
    assert.equal(race.filter(r=>r.error===409).length,1)
    const latest = race.find(r=>r.revision===2)
    assert.ok(latest)
    assert.equal(latest.expires,created.expires)
    assert.equal(latest.spot,'crystal')
    assert.equal(latest.activity,'自由潜')
    assert.deepEqual(await call(guest,read),{...latest,mine:false})
    await call(owner,cancel(1),409)
    const ended = await call(owner,cancel(2))
    assert.equal(ended.cancelled,true)
    assert.equal(ended.revision,3)
    await call(owner,{...change,revision:3},409)
    await call(owner,cancel(3),409)
    const tombstone = ['id','mine','updated','revision','expires','cancelled'].sort()
    assert.deepEqual(Object.keys(ended).sort(),tombstone)
    for (const actor of [guest,other,owner]) {
      assert.deepEqual(await call(actor,read),{...ended,mine:actor===owner})
    }
    assert.deepEqual((await call(owner,mine)).trips.find(t=>t.id===id),ended)
  } finally {
    const final = await call(owner,read)
    if (!final.cancelled) await call(owner,cancel(final.revision))
  }
  console.log('PASS · buddy API · '+requests+' local requests · 1 local trip created and cancelled')
}
main().catch(error=>{console.error(error);process.exitCode=1})
