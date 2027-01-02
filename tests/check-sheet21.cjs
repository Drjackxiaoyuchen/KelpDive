// Fresh local profiles. No reports published.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8796'
async function check(browser,width,locale){
 const mobile=width<=700,height=width===320?568:844
 const p=await browser.newPage({viewport:{width,height},locale,isMobile:mobile})
 p.setDefaultTimeout(7500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 try{
  await p.goto(base+'/#me',{waitUntil:'domcontentloaded'})
  await p.click('.n19place[data-atlas=shaws]')
  await p.waitForSelector('#modal[open] .gToday')
  assert.equal(await p.isVisible('#gs21expand'),mobile)
  assert.equal(await p.isVisible('.gs21bar'),mobile)
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/sheet'+width+locale+'.png'})
  if(mobile){
   const box=s=>p.locator(s).boundingBox()
   const bar=await box('.gs21bar'),start=await box('#modal')
   assert(Math.abs(bar.y+bar.height-height)<2)
   assert(await p.evaluate(()=>gs21body.scrollWidth<=gs21body.clientWidth+1),'horizontal overflow')
   assert((await box('.gStatus')).y<bar.y,'status above actions')
   await p.click('#gs21expand')
   assert((await box('#modal')).height>start.height)
   await p.click('#gs21expand')
   await p.click('.gs21bar [data-gs21=".gArrival"]')
   assert((await box('.gArrival')).y<bar.y,'parking visible')
   assert.match(await p.getAttribute('.gArrival .gAddress a','href'),/google/)
   await p.click('.gs21bar [data-gs21="#pSpot"]')
   assert((await box('#pSpot')).y>=0&&(await box('#pSpot')).y<bar.y)
   await p.click('.gs21bar [data-do="close"]')
  }else await p.keyboard.press('Escape')
  await p.waitForSelector('#modal',{state:'hidden'})
  await p.click('.n19place[data-atlas=crystal]')
  await p.click((mobile?'.gs21bar':'.gActions')+' [data-trip=crystal]')
  await p.waitForURL('**/#plan')
  assert.equal(await p.inputValue('[data-tripfield=id]'),'crystal')
  await p.goto(base+'/#home')
  await p.click(mobile?'.pinSite':'.stationButtons [data-do=details]')
  await p.waitForSelector('#modal[open]')
  assert.equal(await p.isVisible('.gs21bar'),mobile)
  if(mobile){
   await p.click('.gs21parking')
   await p.waitForSelector('#gs21expand[aria-expanded=true]')
  }
  await p.click('#modal .panelHead .close')
  await p.waitForSelector('#modal',{state:'hidden'})
  assert.deepEqual(errors,[])
  console.log('PASS',width,locale)
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const width of [320,390,1360])await Promise.all(['zh-CN','en-US'].map(l=>check(browser,width,l)))}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
