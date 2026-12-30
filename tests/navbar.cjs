const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try {
 const page=await browser.newPage()
 page.setDefaultTimeout(5000)
 for(const width of [1558,1024,961,801,768,390,360,320]){
  await page.setViewportSize({width,height:940})
  for(const path of ['/allocation.html#sim','/connect','/']){
   await page.goto('http://127.0.0.1:8765'+path,{waitUntil:'domcontentloaded'})
   await page.evaluate(()=>document.fonts.ready)
   const issues=await page.evaluate(()=>{
    const links=[...document.querySelectorAll('.mast a,.mast button')].filter(el=>el.offsetWidth)
    return links.filter((a,i)=>{
     const r=a.getBoundingClientRect()
     return r.left<0||r.right>innerWidth+1||links.slice(i+1).some(b=>{
      const s=b.getBoundingClientRect()
      return s.left<r.right-1&&s.right>r.left+1&&s.top<r.bottom-1&&s.bottom>r.top+1
     })
    }).map(el=>el.textContent)
   })
   if(issues.length){console.error(width,path,issues);process.exitCode=1}
   if(width===1558&&path.includes('sim')){
    await page.click('#switch')
    await page.waitForSelector('.balance')
    await page.locator('#breakdown summary').first().evaluate(el=>el.click())
    await page.evaluate(()=>window.scrollTo(0,480))
    await page.waitForTimeout(850)
    const [mast,form,detail,workspace]=await page.evaluate(()=>['.mast','#form','#breakdown','#workspace'].map(k=>document.querySelector(k).getBoundingClientRect().toJSON()))
    console.log(mast.top,form.bottom,detail.width,workspace.width)
    await page.screenshot({path:'docs/screens/r07/scroll1558.png'})
    assert.equal(mast.top,0)
    assert.equal(detail.width,workspace.width)
    assert.ok(form.bottom>470)
   }
  }
 }
 }finally{await browser.close()}
})()
