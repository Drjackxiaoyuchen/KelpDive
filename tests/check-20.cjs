// Integration checks with fresh browser storage. No public reports or accounts modified.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8796'
async function screen(b,width,locale){
 const p=await b.newPage({viewport:{width,height:850},isMobile:width<700,locale})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
 p.setDefaultTimeout(9000)
 const snap=async name=>{
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+width+'.png'})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow')
 }
 await p.goto(base+'/#me',{waitUntil:'domcontentloaded'})
 await p.click('.n19fav[data-fav=crystal]')
 await p.click('#outdoor20')
 await p.reload({waitUntil:'domcontentloaded'})
 await p.waitForSelector('#outdoor20[aria-checked=true]')
 await snap('me20')
 await p.click('.n20compare')
 assert.equal(await p.inputValue('[data-cmp20="0"]'),'crystal')
 await p.click('#cmp20toggle')
 await p.selectOption('[data-cmp20="2"]','crescent')
 const date=await p.inputValue('#cmp20day')
 await p.selectOption('#cmp20hour','09:00')
 await p.waitForSelector('#cmp20matrix[data-state=ready]',{timeout:50000})
 await snap('cmp20')
 const text=await p.innerText('#cmp20matrix')
 assert.doesNotMatch(text,/undefined|NaN|\[object Object\]/)
 assert.equal(await p.locator('[data-cmp-plan]').count(),3)
 assert.match(await p.innerText('#cmp20status'),/09:00 PT/)
 console.log(width,locale,'comparison',text.slice(0,240).replaceAll('\n',' '))
 await p.click('[data-cmp-plan=crescent]')
 await p.waitForSelector('[data-triptext=at]')
 assert.equal(await p.inputValue('[data-triptext=at]'),'09:00')
 assert.equal(await p.inputValue('[data-triptext=date]'),date)
 assert.equal(await p.inputValue('[data-tripfield=id]'),'crescent')
 await snap('plan20')
 await p.click('.rkTabs [data-go=compare]')
 await p.fill('#cmp20day','')
 await p.waitForSelector('#cmp20matrix[data-state=invalid]')
 assert.equal(await p.locator('[data-cmp-plan]').count(),0)
 await p.click('.cp20title a[href="#me"]')
 await p.click('#outdoor20')
 await p.waitForSelector('#outdoor20[aria-checked=false]')
 assert.deepEqual(errors,[])
 console.log(width,locale,'PASS compare, trip, display')
 await p.close()
}
async function recovery(b){
 // Use a synthetic cross-origin document. Real video progression is checked separately.
 const p=await b.newPage({viewport:{width:360,height:850},locale:'en-US',isMobile:true})
 p.setDefaultTimeout(6000)
 let loads=0,hang=false
 await p.route('https://relay.ozolio.com/**',async route=>{
  loads++
  if(!hang)await route.fulfill({contentType:'text/html',body:'<p>Fixture</p>'})
 })
 await p.clock.install()
 await p.goto(base+'/#live',{waitUntil:'domcontentloaded'})
 const click=s=>p.locator(s).first().click()
 const loaded=async n=>{
  await p.frameLocator('.kdc-frame iframe').getByText('Fixture').waitFor()
  assert.equal(loads,n)
 }
 await loaded(1)
 await click('[data-kdc-select=laguna]')
 await click('[data-unit=ft]')
 await click('[data-kdc-star=laguna]')
 await p.clock.fastForward(20000)
 await loaded(1)
 await click('[data-kdc-rescue]')
 await loaded(2)
 await p.clock.fastForward(16000)
 await loaded(3)
 await click('[data-kdc-rescue]')
 await p.clock.fastForward(30000)
 await loaded(3)
 await p.context().setOffline(true)
 await p.waitForSelector('.kdc-recovery small:has-text("Offline")')
 await p.context().setOffline(false)
 await loaded(4)
 await click('[data-kdc-rescue]')
 await loaded(5)
 for(const count of [6,7,7,7]){
  await p.clock.fastForward(16000)
  await loaded(count)
 }
 assert.equal(await p.getAttribute('[data-kdc-rescue]','aria-pressed'),'false')
 hang=true
 await Promise.all([p.waitForRequest('https://relay.ozolio.com/**'),click('[data-kdc-reload]')])
 assert.equal(loads,8)
 hang=false
 await p.clock.fastForward(16000)
 await loaded(9)
 await click('[data-kdc-rescue]')
 await loaded(10)
 await click('[data-kdc-select=scripps]')
 await loaded(11)
 await p.clock.fastForward(30000)
 await loaded(11)
 assert.equal(await p.locator('[data-kdc-rescue]').count(),0)
 assert.match(await p.innerText('.kdc-title'),/La Jolla/)
 console.log('PASS simulated slow load, reconnect, stop, cap, camera isolation, units')
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  if(process.argv[3]!=='screen')await recovery(b)
  if(process.argv[3]!=='recovery')for(const [w,l] of [[390,'zh-CN'],[1360,'en-US'],[320,'en-US']])await screen(b,w,l)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
