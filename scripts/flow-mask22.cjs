// Extract row intervals of mapped water from the existing Mapzen relief.
// Run from repo root with Playwright and Chrome after changing bight.png.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage()
  await p.goto(require('node:url').pathToFileURL(path.resolve('public/assets/bight.png')).href)
  const rows=await p.evaluate(async()=>{
   const img=document.images[0]
   await img.decode()
   const w=img.naturalWidth,h=img.naturalHeight
   if(w!==3072||h!==2816)throw new Error('Unexpected relief dimensions')
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   const ctx=c.getContext('2d')
   ctx.drawImage(img,0,0)
   const d=ctx.getImageData(0,0,w,h).data
   return Array.from({length:h},(_,y)=>{
    const cuts=[]
    let water=false
    for(let x=0;x<w;x++){
     const i=4*(y*w+x),sea=d[i+3]>0&&d[i]<26
     if(sea!==water){cuts.push(x);water=sea}
    }
    if(water)cuts.push(w)
    return cuts
   })
  })
  fs.writeFileSync('public/assets/water-rows22.json',JSON.stringify(rows)+'\n')
 }finally{await b.close()}
})()
