const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.env.BIOGRID_URL||'http://127.0.0.1:8765'
const dir=process.env.BIOGRID_VIDEO
async function test(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const width of [1440,390,360]){
      const viewport={width,height:width===1440?900:844}
      const page=await browser.newPage({viewport,reducedMotion:width===360?'reduce':'no-preference',
        ...(dir?{recordVideo:{dir,size:viewport}}:{})})
      page.setDefaultTimeout(8500)
      const errors=[]
      await page.route('https://**/*',r=>r.abort())
      page.on('pageerror',e=>errors.push(e.message))
      page.on('requestfailed',req=>{
        if(req.url().startsWith(base)&&req.failure().errorText!=='net::ERR_ABORTED')errors.push(req.url())
      })
      await page.addInitScript(()=>{
        window.documentTransition=false
        addEventListener('pagereveal',event=>{window.documentTransition=Boolean(event.viewTransition)})
      })
      await page.goto(base+'/')
      await page.waitForSelector('#steps button')
      let anchor
      for(const [link,target] of [
        [null,'#begin'],['#simTab','#output h2'],['#switch','.balance'],
        ['.mast a[href$="#strategi"]','.comparison'],['.mast .library','#study'],
        ['.mast a[href="/connect"]','#map .pin'],['.mast .library','#study'],
        ['#study details:has(.caseIndex) summary','.caseIndex'],
        ['#study a[href="#demo"]','#illustration svg'],['#forward','#illustration dl']
      ]){
        if(link)await page.click(link)
        await page.waitForSelector(target,{state:target==='#map .pin'?'attached':'visible'})
        await page.evaluate(()=>document.fonts.ready)
        await page.waitForTimeout(dir?1100:650)
        const position=await page.evaluate(()=>{
          const r=document.querySelector('.mast nav').getBoundingClientRect()
          // Sticky navigation stays fixed in viewport space while opening research details.
          const sticky=getComputedStyle(document.querySelector('.mast')).position==='sticky'
          return [Math.round(r.x),Math.round(sticky?r.y:r.y+scrollY)]
        })
        anchor??=position
        assert.deepEqual(position,anchor,link||'home')
        if(width===360)assert.equal(await page.evaluate(()=>window.documentTransition),false)
        if(target==='#study')assert.equal(new URL(page.url()).hash,'#riset')
      }
      await page.evaluate(()=>{
        for(const hash of ['sim','riset','strategi','sim'])location.hash=hash
      })
      await page.waitForSelector('#output:not([inert]) .balance')
      await page.waitForTimeout(650)
      assert.equal(await page.locator('.mast nav [aria-current]').textContent(),'Cortex')
      assert.equal(await page.evaluate(()=>document.querySelector('#workspace').getAnimations().length),0)
      const scenario=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('r07')))
      let calls=0
      page.on('request',req=>{if(req.url()===base+'/allocate')calls++})
      const response=page.waitForResponse(r=>r.url()===base+'/allocate')
      await page.setInputFiles('#import',{name:'audit.json',mimeType:'application/json',
        buffer:Buffer.from(JSON.stringify({scenario,result:{preferred:999}}))})
      await (await response).finished()
      await page.waitForTimeout(200)
      assert.equal(calls,1)
      assert.match(await page.textContent('#output h2'),/40 m³/)
      assert.deepEqual(errors,[])
      console.log('PASS',width,anchor)
      const video=page.video()
      await page.close()
      if(video)await video.saveAs(dir+'/motion-'+width+'.webm')
    }
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
