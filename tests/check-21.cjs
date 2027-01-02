// Browser release check. Only changes disposable browser preferences.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8796'
async function check(browser,width,locale){
 const p=await browser.newPage({viewport:{width,height:840},isMobile:width<=700,locale,reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(15000)
 async function snap(id){
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+id+width+'.png'})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow')
 }
 try{
  await p.goto(base+'/#home',{waitUntil:'domcontentloaded'})
  const layer=name=>p.locator('[data-layer="'+name+'"]')
  await layer('water').click()
  await p.waitForSelector('.w21pin')
  assert.equal(await layer('flow').getAttribute('aria-pressed'),'true')
  assert.equal(await layer('sites').getAttribute('aria-pressed'),'false')
  await p.waitForFunction(()=>{
   const c=document.querySelector('#oceanMap canvas.flowCanvas')
   if(!c?.width||!c.height)return false
   const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   let sum=0
   for(let i=3;i<d.length;i+=16)sum+=d[i]
   if(!sum)return false
   if(!window.first21)window.first21=sum
   return sum!==window.first21
  },null,{polling:250,timeout:25000})
  await snap('overlay')
  assert(await p.evaluate(()=>{
   const sels=['.mapbar','.station','.w21key','.maptools','.scaleFlow']
   const rects=sels.map(s=>document.querySelector(s)?.getBoundingClientRect()).filter(r=>r?.width)
   return rects.every((a,i)=>rects.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))
  }),'overlapping map controls at '+width)
  const laguna=p.locator('.w21pin[aria-label*="Shaw"]').first()
  await laguna.click()
  assert(await p.locator('.w21picked[data-atlas="shaws"]').count())
  await p.keyboard.press('Escape')
  await p.click('.w21key')
  await p.waitForFunction(()=>!/Checking|正在核对/.test(document.querySelector('.w21head')?.textContent||'Checking'))
  console.log(width,locale,await p.innerText('.w21head'))
  assert.equal(await p.locator('#w21list .w21row').count(),13)
  assert.equal(await p.getAttribute('.w21head a','href'),'https://ocbeachinfo.com/')
  await snap('notices')
  await p.click('#w21list [data-atlas=shaws]')
  await p.waitForSelector('#modal[open] .gToday')
  assert.match(await p.innerText('#dTitle'),/Shaw/)
  assert.equal(await p.isVisible('.gs21bar'),width<=700)
  await p.keyboard.press('Escape')
  await layer('water').click()
  await p.waitForSelector('.pinSite')
  assert.equal(await p.locator('.w21pin').count(),0)
  assert.equal(await layer('sites').getAttribute('aria-pressed'),'true')
  assert.equal(await layer('posts').getAttribute('aria-pressed'),'true')
  await p.click('#dash21edit')
  await p.click('[data-panel=hourly][data-shift="-1"]')
  await snap('order')
  await p.click('[data-save21]')
  await p.reload({waitUntil:'domcontentloaded'})
  await p.waitForSelector('#dash21bar + #hourlyPane',{state:'attached'})
  await p.goto(base+'/#me',{waitUntil:'domcontentloaded'})
  await p.click('#m21order')
  await p.click('[data-reset21]')
  await p.click('[data-save21]')
  await p.click('#m21add')
  await snap('install')
  assert.match(await p.innerText('.m21help'),/Safari/)
  assert.match(await p.innerText('.m21help'),/Android/)
  await p.keyboard.press('Escape')
  const manifest=await p.request.get(new URL(await p.getAttribute('link[rel=manifest]','href'),base).href)
  assert.match(manifest.headers()['content-type'],/json/)
  const cfg=await manifest.json()
  assert.equal(cfg.start_url,'/#home')
  for(const src of [...cfg.icons.map(i=>i.src),await p.getAttribute('link[rel=apple-touch-icon]','href')]){
   const res=await p.request.get(new URL(src,base).href)
   assert.match(res.headers()['content-type'],/image\/png/)
   const icon=await res.body()
   for(const offset of [16,20])assert.equal(icon.readUInt32BE(offset),Number(src.match(/(\d+)\.png/)[1]))
  }
  await p.goto(base+cfg.start_url,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#dash21bar + #wxPanel',{state:'attached'})
  assert.deepEqual(errors,[])
  console.log('PASS',width,locale,'water + flow, details, layout, home screen')
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const [w,l] of [[390,'zh-CN'],[320,'en-US'],[768,'en-US'],[1360,'en-US']])await check(browser,w,l)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
