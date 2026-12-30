const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [390,1440]){
  const viewport={width,height:width===1440?900:844}
  const dir=process.env.BIOGRID_VIDEO
  const page=await browser.newPage({viewport,...dir&&{recordVideo:{dir,size:viewport}}})
  await page.route('https://**/*',r=>r.abort())
  await page.route('**/riau.json',async route=>{
   await new Promise(done=>setTimeout(done,750))
   await route.continue()
  })
  await page.addInitScript(()=>{
   window.samples=[]
   addEventListener('pagereveal',e=>e.viewTransition?.ready.then(()=>{
    const start=performance.now()
    function frame(){
     const css=getComputedStyle(document.documentElement,'::view-transition-group(mast)')
     const tab=document.querySelector('.mast nav [aria-current]')
     const line=getComputedStyle(document.documentElement,'::view-transition-group(active-tab)')
     // The snapshot scales around its center. Recover its visible left edge.
     const matrix=new DOMMatrix(line.transform)
     samples.push([css.animationName,css.transform,tab?.textContent,matrix.e+(1-matrix.a)*parseFloat(line.width)/2,matrix.a*parseFloat(line.width)])
     if(performance.now()-start<475)requestAnimationFrame(frame)
    }
    frame()
   }))
  })
  await page.goto('http://127.0.0.1:8765/')
  await page.waitForSelector('#steps button')
  await page.waitForTimeout(500)
  const activeBounds=()=>page.locator('.mast nav [aria-current]').boundingBox()
  for(const [selector,url,title] of [
   ['#simTab','**/allocation.html#sim','Simulator'],
   ['.mast nav a[href="/#kasus"]','**/#kasus','Studi Kasus'],
   ['#connectLink','**/connect','Connect'],
   ['.mast nav a[href$="#strategi"]','**/allocation.html#strategi','Strategi'],
   ['.mast nav a[href="/connect"]','**/connect','Connect']
  ]){
   const origin=await activeBounds()
   await page.click(selector)
   await page.waitForURL(url)
   await page.waitForTimeout(1200)
   const samples=await page.evaluate(()=>samples)
   console.log(width,title,samples.length,samples[0],samples.at(-1))
   const destination=await activeBounds()
   const direction=Math.sign(destination.x-origin.x)
   assert.ok(samples.some(row=>(row[3]-origin.x)*direction>1&&(destination.x-row[3])*direction>1),'missing intermediate frame')
   assert.ok(samples.every((row,i)=>!i||(row[3]-samples[i-1][3])*direction>=-1),'indicator reversed')
   assert.ok(Math.abs(samples.at(-1)[3]-destination.x)<2,'indicator position')
   assert.ok(Math.abs(samples.at(-1)[4]-destination.width)<2,'indicator width')
   assert.ok(samples.every(([name,transform,active])=>name==='none'&&transform===samples[0][1]&&active===title))
  }
  const video=page.video()
  await page.close()
  if(dir)await video.saveAs(dir+'/header-'+width+'.webm')
 }
 }finally{await browser.close()}
})()
