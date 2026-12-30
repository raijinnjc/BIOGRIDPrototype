const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.BIOGRID_URL||'http://127.0.0.1:8765'
async function test(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const width of [360,390,768,1280,1440]){
      const page=await browser.newPage({viewport:{width,height:width<400?800:900},reducedMotion:width===360?'reduce':'no-preference'})
      page.setDefaultTimeout(8000)
      const errors=[]
      page.on('pageerror',err=>errors.push(err.message))
      await page.goto(base+'/allocation.html#demo')
      await page.waitForSelector('#illustration:not([aria-busy]) h2')
      await page.keyboard.press('ArrowRight')
      await page.waitForSelector('#illustration:not([aria-busy]) dl')
      assert.match(await page.textContent('#illustration dd:last-child'),/120.000/)
      await page.route('**/allocate',route=>route.abort(),{times:1})
      await page.click('#forward')
      await page.click('#illustration button')
      await page.waitForSelector('#illustration:not([aria-busy]) dl')
      assert.match(await page.textContent('#illustration dd:last-child'),/206.500/)
      await page.evaluate(()=>{const b=document.querySelectorAll('#stepsGuide button');b[1].click();b[3].click();b[4].click()})
      await page.waitForSelector('#illustration:not([aria-busy]) h2')
      assert.equal(await page.textContent('#illustration h2'),'Tanpa pengiriman')
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
      if(width===360)assert.equal(await page.evaluate(()=>document.querySelector('#lessonCopy').getAnimations().length),0)
      await page.click('#forward')
      await page.waitForSelector('#output:not([inert]) h2')
      await page.click('#switch')
      await page.waitForSelector('#output:not([inert]) .balance')
      if(width<=860)await page.click('#editToggle')
      await page.click('#quick button:last-child')
      await page.waitForSelector('#output:not([inert]) .balance')
      assert.equal(await page.textContent('#output h2'),'Tanpa pengiriman')
      assert.deepEqual(errors,[])
      console.log(width,'OK')
      await page.close()
    }
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
