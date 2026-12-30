const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs=require('node:fs')
const base = new URL(process.env.BIOGRID_URL || 'http://127.0.0.1:8765')

async function run() {
  const browser = await chromium.launch({channel: 'chrome', headless: true})
  try {
    fs.mkdirSync('docs/screens/connect',{recursive:true})
    for (const width of [360, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: width===390?'reduce':'no-preference'})
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      // No external imagery is saved in the screenshot suite.
      await page.route('https://tiles.maps.eox.at/**',route=>route.abort())
      await page.goto(new URL('/connect?dataset=bangka', base).href)
      await page.waitForFunction(() => /kandidat/.test(document.querySelector('#count')?.textContent || ''))
      await page.locator('#map .leaflet-overlay-pane path').first().waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.locator('#satellite[aria-pressed="false"]').waitFor()
      await page.screenshot({path:'docs/screens/connect/map-'+width+'.png'})
      await page.locator('#inspectOrigin').click()
      await page.locator('#detail[open] [data-close]').first().click()
      await page.locator('#detail[open]').waitFor({state:'hidden'})
      if (width <= 800) await page.locator('#listToggle').click()
      await page.locator('.result[data-site="BG05"] button').click()
      await page.locator('#detail[open]').waitFor()
      assert.match(await page.locator('#journey').innerText(),/Tengkalat/)
      await page.locator('#detail').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))))
      await page.screenshot({path:'docs/screens/connect/site-'+width+'.png'})
      await page.locator('#plan').click()
      await page.locator('#example').click()
      await page.locator('#consent').check()
      const pending = page.waitForResponse(response => new URL(response.url()).pathname === '/pair')
      await page.locator('#cost button[type="submit"]').click()
      assert.equal((await pending).status(), 200)
      await page.locator('#outcome').getByText('Nilai bersih pemasok').waitFor()
      await page.locator('#send').click()
      await page.waitForURL(/pair=1/)
      await page.waitForFunction(() => document.querySelector('#preset')?.selectedOptions[0]?.textContent.includes('Connect'))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert.deepEqual(errors, [])
      await page.close()
      console.log('Connect browser flow', width, 'px passed')
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error.message); process.exitCode = 1 })
