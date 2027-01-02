import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = name => readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const today = '2027-01-07';
const now = Date.parse(today+'T13:00Z');
const stamp = new Date(now).toISOString();
const plan = { date:today,meet:'06:00',depart:'07:30',back:'14:25' };
function fixture(data={dana:plan}, en=true, reply){
  const listener = {}, nodes = {};
  const root = {
    dataset:{}, isConnected:true,
    addEventListener(k,fn){listener[k]=fn;},
    querySelectorAll:()=>[],
    querySelector:s=>nodes[s]??={}
  };
  const box = vm.createContext({
    window:{}, document:{getElementById:()=>root,addEventListener(){}},
    Date:class extends Date {static now(){return now;}},
    localStorage:{
      getItem:()=>JSON.stringify(data),
      setItem:(k,v)=>{data=JSON.parse(v);}
    },
    setTimeout(){},clearTimeout(){},
    esc:s=>s.replaceAll('"','&quot;').replaceAll('<','&lt;'),
    bi:(z,e)=>en?e:z,dist:n=>n+' km', num:Number.isFinite,
    time:Date.parse,isFresh:(ts,h)=>Math.abs(now-Date.parse(ts))<h*36e5,
    val:(v,k,p)=>v.toFixed(p),units:k=>k==='wind'?'m/s':'m'
  });
  vm.runInContext(code('brief.js'),box);
  const requests=[];
  box.planData=async ({id})=>{
    requests.push(id);
    const base={
      time:stamp,site:id,fetched:{weather:stamp,marine:stamp},
      weather:{km:4,hourly:[{time:today+'T15:00Z',wind:2,gust:4},{time:today+'T22:00Z',wind:3,gust:5}]},
      marine:{km:7,hourly:[{time:today+'T15:00Z',wave:0.5},{time:today+'T22:00Z',wave:1.4}]}
    };
    return {d:reply?await reply(base):base};
  };
  vm.runInContext(code('boat18.js'),box);
  return {api:box.window.kdBoat,requests,
    input:(boat,value)=>listener.input({target:{dataset:{boat},value}}),
    select:port=>listener.click({target:{dataset:{port},matches:()=>false}}),
    out:()=>nodes['[data-out]'], saved:()=>data};
}

test('boat18 · explicit OC choices, no inferred times, local plans are separate and escaped',async()=>{
  const {api,input,select,requests,saved}=fixture({},false);
  assert.match(api.html(),/Riviera 船期/);
  assert.match(api.html(),/PZZ655/);
  await api.mount();
  assert.equal(requests.length,0);
  input('dock','"><img src=x>');
  assert.doesNotMatch(api.html(),/<img/);
  select('newport');
  assert.match(api.summary(),/Balboa Pier/);
  assert.doesNotMatch(api.summary(),/img/);
  select('dana');
  assert.match(fixture(saved()).api.summary(),/img/);
});

test('boat18 · actual Pacific hour index, both legs, fetch labels and expiry filtering',async()=>{
  const f=fixture();
  await f.api.mount();
  assert.deepEqual(f.requests,['doheny']);
  assert.match(f.out().innerHTML,/07:00 PT.*2.0 m\/s.*0.5 m.*14:00 PT.*3.0 m\/s.*1.4 m/s);
  assert.match(f.out().innerHTML,/Open-Meteo.*05:00 PT/);
  assert.doesNotMatch(f.api.summary(),/ m\/s/);
  const n=fixture({port:'newport',newport:plan},true,d=>({...d,fetched:{...d.fetched,marine:'2020-01-01'}}));
  await n.api.mount();
  assert.deepEqual(n.requests,['newportpier']);
  assert.match(n.out().innerHTML,/2.0 m\/s/);
  assert.doesNotMatch(n.out().innerHTML,/1.4 m/);
});

test('boat18 · reversed legs, distant dates and wrong-site data never get a forecast',async()=>{
  for(const change of [{back:'07:00'},{date:'2028-01-01'},{meet:'08:00'}]){
    const f=fixture({dana:{...plan,...change}});
    await f.api.mount();
    assert.equal(f.requests.length,0);
  }
  const f=fixture(undefined,true,d=>({...d,site:'unexpected'}));
  await f.api.mount();
  assert.match(f.out().textContent,/No recent forecast/);
});

test('boat18 · delayed forecast cannot overwrite another port',async()=>{
  let finish;
  const f=fixture({dana:plan},true,d=>new Promise(resolve=>{finish=()=>resolve(d);}));
  const pending=f.api.mount();
  f.select('newport');
  finish();
  await pending;
  assert.match(f.out().textContent,/Enter the date/);
  assert.equal(f.out().innerHTML,undefined);
});
