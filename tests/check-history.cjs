// Playwright smoke test. Production paths are read-only.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8796'
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const [width,locale] of [[390,'zh-CN'],[1360,'en-US']]){
   const p=await browser.newPage({viewport:{width,height:860},locale,isMobile:width<600})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(12000)
   const check=async name=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow')
    if(process.env.HISTORY_SHOTS)await p.screenshot({path:process.env.HISTORY_SHOTS+name+width+'.png'})
   }
   await p.goto(base+'/#community',{waitUntil:'domcontentloaded'})
   await p.click('[data-rmode=accuracy]')
   await p.waitForSelector('.vaGrid article')
   assert.equal(await p.locator('.vaGrid article').count(),6)
   await check('audit')
   await p.click('.vaAdd[data-compose=shaws]')
   await p.waitForSelector('#rForm')
   assert.equal(await p.inputValue('#rForm [name=spot]'),'shaws')
   await p.selectOption('#rForm [name=elapsed]','custom')
   assert.ok(await p.inputValue('#rObserved'))
   await p.click('.rDetails summary')
   await p.fill('#rDepth','9')
   await p.selectOption('#rzone','kelp')
   await check('composer')
   await p.keyboard.press('Escape')
   await p.goto(base+'/#fish',{waitUntil:'domcontentloaded'})
   await p.click('.la4>summary')
   assert.equal(await p.locator('.la4 img').count(),9)
   await p.locator('.la4').evaluate(el=>el.scrollIntoView())
   await p.locator('.la4-protected img').evaluateAll(ims=>Promise.all(ims.map(i=>i.decode())))
   await check('fish')
   for(const btn of await p.locator('button[data-la-photo]').all()){
    await btn.click()
    await p.locator('.la4-zoom img').evaluate(im=>im.decode())
    await p.keyboard.press('Escape')
   }
   assert.match(await p.innerText('.la4'),width===390?/限 1 条/:/1 fish only/)
   assert.deepEqual(errors,[])
   console.log(width,'PASS')
   await p.close()
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
