// Release test. Synthetic OC vectors are confined to disposable browser contexts.
// No real reports, forecasts or user preferences are modified.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8796'

function radar(){
 const points=[],dLat=.05394,dLon=.062465
 for(let y=0;y<14;y++)for(let x=0;x<14;x++)points.push([33.18+y*dLat,-118.24+x*dLon,.3,.4])
 return {source:'NOAA NDBC · HF Radar',kind:'observation',km:6,depth:2.4,dLat,dLon,
  fetchedAt:Date.now(),cached:false,error:null,
  frames:[65,5].map(minutes=>({time:new Date(Date.now()-60000*minutes).toISOString(),points}))}
}
async function verify(browser,view,fault){
 const home=view==='home',data=fault==='timeout'
 const width=data?390:320,locale=data?'zh-CN':'en-US'
 const page=await browser.newPage({viewport:{width,height:840},isMobile:true,locale,reducedMotion:'no-preference'})
 const errors=[]
 let requests=0,images=0,masks=0
 page.on('response',res=>{if(/\/assets\/water-rows22\.json(?:\?|$)/.test(res.url())&&res.ok())masks++})
 const label=[view,width,locale,fault].join(' ')
 page.on('pageerror',e=>errors.push(e.message))
 try{
  // Ensure a successful alternate model cannot conceal a failed recovery.
  await page.route('https://marine-api.open-meteo.com/**',route=>route.abort('failed'))
  await page.route(/\/api\/currents(?:\?|$)/,route=>{
   requests++
   if(data&&requests===1)return route.abort('timedout')
   return route.fulfill({json:radar()})
  })
  await page.route(/\/assets\/bight\.png(?:\?|$)/,route=>{
   images++
   if(fault==='offline-relief'||(!data&&images===1))return route.abort('failed')
   return route.continue()
  })
  await page.goto(new URL('/#'+view,base).href,{waitUntil:'domcontentloaded'})
  if(home)await page.click('[data-layer=water]',{timeout:10000})
  const reading=page.locator(home?'#reading':'.sfFlowBtn')
  await page.waitForFunction(sel=>/0\.97\s*kn/.test(document.querySelector(sel)?.textContent||''),home?'#reading':'.sfFlowBtn',{timeout:19000})
  const canvas=page.locator((home?'#oceanMap':'#surfMap')+' canvas.flowCanvas')
  await canvas.scrollIntoViewIfNeeded({timeout:4000})
  const frames=new Set()
  for(let i=0;i<40&&frames.size<2;i++){
   const sum=await canvas.evaluate(c=>{
    if(!c.width||!c.height||getComputedStyle(c).visibility==='hidden')return 0
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let s=0
    for(let j=3;j<d.length;j+=16)s+=d[j]
    return s
   })
   if(sum)frames.add(sum)
   if(frames.size<2)await page.waitForTimeout(250)
  }
  assert.equal(frames.size,2,'expected two different nonempty flow frames')
  if(!data){
   for(let i=0;i<40&&images<2;i++)await page.waitForTimeout(100)
   if(fault==='offline-relief')assert(masks>0,'the independent water mask must be available')
   else await page.waitForFunction(sel=>document.querySelector(sel)?.naturalWidth>0,
    (home?'#oceanMap':'#surfMap')+' .leaflet-image-layer',{timeout:14000})
  }
  assert((data?requests:images)>=2,'expected automatic recovery without manual retry')
  assert.match(await reading.textContent(),/0\.97\s*kn/)
  assert.deepEqual(errors,[])
  console.log('PASS',label,'requests',requests,'images',images,'masks',masks,'frames',frames.size)
 }catch(error){
  console.error('FAIL',label,{requests,images,masks,errors})
  throw error
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const fault of ['timeout','image','offline-relief']){
   const runs=await Promise.allSettled(['home','surf'].map(view=>verify(browser,view,fault)))
   for(const run of runs)if(run.status==='rejected'){console.error(run.reason);process.exitCode=1}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
