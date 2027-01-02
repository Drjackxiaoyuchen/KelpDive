// Uses fresh, isolated browser storage. No account or location needed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:8796'

async function verify(browser,width,locale){
 const p=await browser.newPage({viewport:{width,height:844},isMobile:width<700,locale,colorScheme:'dark'})
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 p.setDefaultTimeout(15000)
 const go=id=>p.goto(base+'/#'+id,{waitUntil:'domcontentloaded'})
 const expectDark=async enabled=>p.waitForFunction(want=>getComputedStyle(document.body).colorScheme.includes('dark')===want,enabled)
 const controls=p.locator('#theme22')
 async function surface(selector){
  const target=p.locator(selector).first()
  await target.waitFor()
  const color=await target.evaluate(el=>getComputedStyle(el).backgroundColor)
  assert.match(color,/^rgb\(/,selector+' opaque surface')
  assert(Math.max(...color.match(/\d+/g).map(Number))<125,selector+' dark surface')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),selector+' overflow')
 }
 try{
  await go('me')
  assert.equal(await controls.inputValue(),'light')
  await expectDark(false)
  await controls.selectOption('system')
  await expectDark(true)
  await p.emulateMedia({colorScheme:'light'})
  await expectDark(false)
  await controls.selectOption('dark')
  await p.reload({waitUntil:'domcontentloaded'})
  assert.equal(await controls.inputValue(),'dark')
  await expectDark(true)
  await surface('.n19tile')
  await p.click('#outdoor20')
  await expectDark(false)
  assert(await controls.isDisabled())
  await p.click('#outdoor20')
  await expectDark(true)
  assert(await controls.isEnabled())
  await p.click('.n19place[data-atlas=shaws]')
  await surface('#modal .panelHead')
  await p.keyboard.press('Escape')
  for(const [id,selector] of [['home','.wkHead button'],['compare','.cp20box'],['community','.rBox'],['plan','.f18bar']]){
   await go(id)
   await surface(selector)
   await expectDark(true)
  }
  await go('me')
  await controls.selectOption('light')
  await expectDark(false)
  assert.deepEqual(errors,[])
  console.log('PASS',width,locale,'light, system, dark, saved preference, outdoor, sheet, home, compare, community, plan')
 }finally{await p.close()}
}

;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const [w,l] of [[390,'zh-CN'],[1360,'en-US']])await verify(browser,w,l)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
