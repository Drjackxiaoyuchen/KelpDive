// Optional release smoke test. Requires Playwright and Chrome, with network access.
const {chromium}=require('playwright')
const base=process.argv[2] || 'http://127.0.0.1:8796'
async function progress(page,id){
 const iframe=await page.waitForSelector('.kdc-frame iframe')
 const frame=await iframe.contentFrame()
 await frame.waitForURL(await iframe.getAttribute('src'),{waitUntil:'domcontentloaded',timeout:15000})
 if(id==='newport'||id==='newpier'){
  await frame.waitForSelector('body')
  await page.waitForTimeout(3300)
  if(!await frame.evaluate(()=>[...document.querySelectorAll('video')].some(v=>!v.paused && v.videoWidth))){
   const box=await iframe.boundingBox()
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  }
 }
 const started=await frame.waitForFunction(()=>{
  const v=document.querySelector('video')
  return v?.videoWidth && !v.paused && v.readyState>=2 ? {time:v.currentTime}:null
 },null,{timeout:18000})
 const {time}=await started.jsonValue()
 await frame.waitForFunction(t=>{
  const v=document.querySelector('video')
  return v?.videoWidth && !v.paused && v.currentTime>t+1
 },time,{timeout:9000})
}
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try {
  const page=await browser.newPage({viewport:{width:1300,height:840}})
  await page.goto(new URL('/#live',base).href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('.kdc-frame iframe')
  for(const id of ['laguna','newport','newpier','sanc','scripps','smp']){
   try {
    const camera=page.locator('[data-kdc-select="'+id+'"]')
    if(await camera.getAttribute('aria-pressed')!=='true')await camera.click()
    try{await progress(page,id);console.log(id,'playing')}
    catch(error){
     if(id!=='laguna')throw error
     console.warn('laguna first load stalled, starting assisted recovery')
     const control=page.locator('[data-kdc-rescue]')
     await control.click()
     const end=Date.now()+45500
     let last
     while(Date.now()<end){
      try{await progress(page,id);last=null;break}
      catch(e){last=e;if(!/detached|Timeout|destroyed/i.test(e.message))throw e}
     }
     if(last)throw last
     if(await control.getAttribute('aria-pressed')==='true')await control.click()
     await progress(page,id)
     console.log('laguna playing after assisted recovery')
    }
   }catch(e){
    process.exitCode=1
    console.error(id,'playback unconfirmed',e.message.split('\n')[0])
   }
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
