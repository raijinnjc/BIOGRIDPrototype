const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.env.BIOGRID_URL||pathToFileURL('public/index.html').href
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const output='docs/screens/'+(process.env.BIOGRID_URL?'local':'portable')
    fs.mkdirSync(output,{recursive:true})
    for(const width of [360,768,1024,1440]){
      const page=await browser.newPage({viewport:{width,height:920},reducedMotion:width===360?'reduce':'no-preference'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(url)
      const shot=async label=>{
        await page.waitForTimeout(360)
        assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
        await page.screenshot({path:output+'/'+width+'-'+label+'.png',fullPage:true})
      }
      const check=async n=>{
        await page.waitForFunction(n=>document.querySelector('#purchase').textContent===n&&!document.querySelector('#export').disabled,n,{timeout:6000})
        assert.equal(await page.locator('tbody tr').count(),4)
      }
      await check('38.854,47')
      await page.waitForSelector('#tools:visible')
      await page.waitForSelector('#begin:visible')
      assert.equal(await page.getAttribute('body','data-screen'),'story')
      assert.equal(await page.evaluate(()=>typeof window.Motion?.animate),'function')
      assert(await page.locator('#export').isHidden())
      assert(await page.evaluate(()=>{
        const items=[...document.querySelectorAll('.mast .brand,.mast nav :is(a,button),.mast .mastActions')]
          .map(el=>el.getBoundingClientRect())
        return items.every((r,i)=>r.left>=0&&r.right<=innerWidth&&items.slice(i+1).every(s=>
          r.right<=s.left+1||s.right<=r.left+1||r.bottom<=s.top+1||s.bottom<=r.top+1))
      }))
      await shot('awal')
      await page.click('#footStudy')
      assert(await page.locator('#sources').isVisible())
      await page.click('#evidence [data-close]')
      await page.click('#toTop')
      await page.waitForFunction(()=>window.scrollY<2)
      const model=page.locator('#world')
      // Compare camera frames directly. Page pixels can change with font rendering.
      const frame=()=>model.evaluate(canvas=>{
        const gl=canvas.getContext('webgl2')||canvas.getContext('webgl')
        if(!gl)throw Error('WebGL unavailable')
        return new Promise(resolve=>{
          const original=gl.drawElements
          const arrays=gl.drawArrays
          let drew=false
          function read(){
            gl.drawElements=original;gl.drawArrays=arrays
            resolve(drew)
          }
          gl.drawElements=function(...args){drew=true;return original.apply(this,args)}
          gl.drawArrays=function(...args){drew=true;return arrays.apply(this,args)}
          setTimeout(read,300)
        })
      })
      await model.scrollIntoViewIfNeeded()
      if(width===360||width===1440){
        await page.waitForTimeout(400)
        assert.equal(await page.locator('#orbit').count(),0)
        assert.equal(await frame(),width!==360,'Only reduced motion should suppress initial orbit here')
      }
      await page.click('[data-view="left"]')
      await page.click('#steps [data-stage="digester"]')
      await page.click('#cut')
      await page.waitForTimeout(1250)
      if(width===1440){
        await page.waitForTimeout(400)
        await page.waitForTimeout(5000)
        assert(!(await frame()),'Inspection must suspend automatic rotation')
      }
      await shot('kubah')
      await page.click('[data-view="home"]')
      await page.waitForTimeout(1250)
      await page.click('#startTour')
      await page.waitForSelector('#tourNext:enabled')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      assert.match(await page.innerText('#tourData'),/38.854,47/)
      await shot('demo')
      await page.click('#tourExit')
      await page.click('#begin')
      await page.click('#boundary')
      await page.waitForSelector('#samples button')
      await shot('biaya')
      await page.click('#economics [data-close]')
      if(process.env.BIOGRID_URL){
        await page.click('#library')
        await page.fill('#scenarioName','Uji juri')
        await page.click('#saveCase')
        await page.waitForSelector('#savedRows label')
        await page.click('#saved [data-close]')
      }
      await page.waitForSelector('#lab:not([inert])')
      await shot('simulasi')
      await page.click('#below')
      await page.waitForFunction(()=>document.querySelector('#changed').textContent.includes('421'))
      await check('38.854,47')
      await page.click('#above')
      await check('62.388')
      assert.match(await page.innerText('#changed'),/naik 23.533,53/)
      await shot('ambang')
      await page.click('#try')
      await check('62.388')
      await shot('surplus')
      await page.selectOption('#preset','3')
      await check('31.194')
      await page.click('#analyse')
      await page.waitForSelector('#analysis:visible')
      await page.selectOption('#metric','1')
      const metric=page.locator('#metric')
      await metric.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      const style=await metric.evaluate(el=>{
        const css=getComputedStyle(el)
        return [el===document.activeElement,css.appearance,css.outlineOffset,css.paddingRight,css.backgroundImage.includes('svg')]
      })
      assert.deepEqual(style,[true,'none','-2px','44px',true])
      await shot('select-focus')
      await page.selectOption('#metric','2')
      assert.match(await page.innerText('#ranking'),/Tidak layak/)
      await shot('grafik')
      await page.click('#dataTable summary')
      if(width<=1120){
        assert.equal(await page.locator('#rows .chosen:visible').count(),4)
        assert.match(await page.locator('#rows .chosen').last().innerText(),/507.828/)
      }
      assert.match(await page.innerText('#rows'),/Tidak layak/)
      assert.match(await page.innerText('#inputChanges'),/Kapasitas proses tambahan/)
      await shot('batas')
      await page.click('#back')
      await check('31.194')
      await page.selectOption('#preset','4')
      await check('0')
      assert.match(await page.innerText('#why'),/Kapasitas mesin nol/)
      await shot('nol')
      await page.selectOption('#preset','6')
      await page.waitForFunction(()=>document.querySelector('#why').textContent.includes('biaya peluang donor'))
      await check('0')
      await shot('donor')
      await page.click('#reset');await check('38.854,47')
      assert(await page.locator('#changes').isHidden())
      await page.focus('#price')
      await page.keyboard.press('End');await check('62.388')
      if(process.env.BIOGRID_URL){
        await page.route('**/simulate',route=>route.abort(),{times:1})
        await page.click('#zero')
        await check('38.854,47')
        assert(await page.isHidden('#retry'))
        await page.click('#edit')
        await page.click('#advanced summary')
        await page.route('**/simulate',route=>route.abort(),{times:1})
        await page.fill('#sale_cap_kwh','5000000')
        await shot('parameter')
        await page.keyboard.press('Escape')
        await page.waitForSelector('#retry:visible')
        assert(await page.isDisabled('#export'))
        await page.click('#retry')
        await check('0')
      }
      await page.click('#info')
      await shot('bukti')
      await page.click('[data-study="assumptions"]')
      await page.selectOption('#fieldChoice','yield_kwh_m3')
      assert.match(await page.innerText('#register'),/Tabel 3/)
      await shot('asumsi')
      await page.click('[data-study="sources"]')
      assert(await page.isVisible('#citation'))
      await page.keyboard.press('Escape')
      await page.click('#export')
      const [download]=await Promise.all([page.waitForEvent('download'),page.click('#json')])
      require('node:child_process').execFileSync('python3',['-B','replay.py',await download.path()])
      await page.keyboard.press('Escape')
      await page.click('#toggle')
      await page.waitForSelector('#flat:visible')
      await shot('skema')
      if(width===1440){
        await page.addInitScript(()=>{
          const context=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return /webgl/.test(type)?null:context.call(this,type,...args)
          }
        })
        await page.reload()
        await page.waitForSelector('#flat:visible')
        await page.click('#try')
        await check('62.388')
      }
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,'passed')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
