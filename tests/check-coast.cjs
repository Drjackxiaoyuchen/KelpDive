// Optional field check against a running KelpDive. No accounts or posts created.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:8796'
async function moving(page,selector){
 const canvas=page.locator(selector+' canvas.flowCanvas')
 await canvas.waitFor()
 const sums=new Set()
 for(let i=0;i<60&&sums.size<2;i++){
  const count=await canvas.evaluate(c=>{
   if(!c.width||!c.height)return 0
   const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   let n=0
   for(let j=3;j<data.length;j+=16)n+=data[j]
   return n
  })
  if(count)sums.add(count)
  await page.waitForTimeout(230)
 }
 assert.equal(sums.size,2,selector+' must draw two different nonempty flow frames')
}
async function verify(browser,width,locale){
 const p=await browser.newPage({viewport:{width,height:860},locale,isMobile:width<600,reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(60000)
 const go=id=>p.goto(new URL('/#'+id,base).href,{waitUntil:'domcontentloaded'})
 const check=async name=>{
  assert(await p.evaluate(()=>document.body.scrollWidth<=window.innerWidth+1),name+' overflow')
  if(process.env.COAST_SHOTS)await p.screenshot({path:process.env.COAST_SHOTS+name+width+'.png'})
 }
 await go('home')
 await p.locator('#reading kd-age').waitFor()
 await moving(p,'#oceanStage')
 const home=p.locator('#homeLens')
 await home.locator('summary').click()
 await home.locator('.slTerrain').waitFor()
 await home.evaluate(el=>el.scrollIntoView({block:'center'}))
 await check('home')
 assert.match(await home.locator('.slCounty a').getAttribute('href'),/^https:\/\/ocbeachinfo\.com\//)
 const paired=await home.locator('.slChart').count()
 if(paired){
  assert.match(await home.innerText(),/ECMWF WAM/)
  assert.match(await home.innerText(),/NOAA GFS Wave/)
 }else await home.locator('.slGap').waitFor()
 console.log(width,'Shaw’s Cove',await home.locator('summary').innerText(),paired?'paired':'unavailable')
 await go('surf')
 await p.locator('.sfFlowBtn[data-ready=yes]').waitFor()
 await moving(p,'#surfMap')
 await p.locator('#surfLens summary').click()
 await p.locator('#surfLens .slTerrain').waitFor()
 await check('surf')
 await go('rank')
 await p.locator('.rkCard').first().waitFor()
 await p.selectOption('#slSkill','limited')
 await p.locator('.rkCard').first().waitFor()
 await p.locator('#slSteps').click()
 await p.locator('.rkCard').first().waitFor()
 assert.equal(await p.locator('#slSteps').getAttribute('aria-pressed'),'true')
 await check('profile')
 await p.reload({waitUntil:'domcontentloaded'})
 assert.equal(await p.locator('#slSkill').inputValue(),'limited')
 assert.equal(await p.locator('#slSteps').getAttribute('aria-pressed'),'true')
 const card=p.locator('.rkCard').first()
 await card.locator('.slPanel summary').click()
 await card.evaluate(el=>el.scrollIntoView({block:'center'}))
 await check('rank')
 assert.equal(await p.locator('.rkCard').count(),await p.locator('.rkPin').count())
 await card.locator('[data-rplan]').click()
 await p.locator('#briefOut .slPanel summary').click()
 await check('plan')
 assert.deepEqual(errors,[])
 console.log(width,'PASS')
 await p.close()
}
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{await Promise.all([verify(browser,390,'zh-CN'),verify(browser,1360,'en-US')])}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
