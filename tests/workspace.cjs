const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [1440,1280,1024,768,390,360]){
 const page=await browser.newPage({viewport:{width,height:900}})
 page.setDefaultTimeout(5000)
 await page.goto('http://127.0.0.1:8765/allocation.html#sim')
 await page.waitForSelector('#output h2')
 const initial=await bounds()
 await page.click('.mast a[href$="#strategi"]')
 assert.deepEqual(await bounds(),initial)
 await page.click('.mast a[href$="#sim"]')
 await page.click('#switch')
 await page.waitForSelector('.balance')
 async function bounds(){
  await page.waitForTimeout(650)
  return page.evaluate(()=>['#heading','#workspace','#output','#output h2','.mast nav'].map(id=>{
   const el=document.querySelector(id),r=el.getBoundingClientRect()
   return [Math.round(r.x),Math.round(r.y),Math.round(r.width),parseInt(getComputedStyle(el).fontSize)]
  }))
 }
 const sim=await bounds()
 await page.click('.mast a[href$="#strategi"]')
 await page.waitForSelector('.comparison')
 const strategy=await bounds()
 console.log(width,'sim/strategy',sim[3],strategy[3])

 assert.deepEqual(strategy,sim)
 assert.equal(await page.evaluate(()=>document.querySelector('main').scrollWidth>innerWidth),false)
 await page.close()
 }
 }finally{await browser.close()}
})()
