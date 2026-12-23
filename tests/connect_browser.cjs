const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const base = new URL(process.env.BIOGRID_URL || 'http://127.0.0.1:8765')

async function run() {
  const browser = await chromium.launch({channel: 'chrome', headless: true})
  try {
    for (const width of [360, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'})
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(new URL('/connect/', base).href)
      await page.locator('#count').getByText(/kandidat/).waitFor()
      await page.locator('#map .leaflet-overlay-pane path').first().waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.locator('#inspectOrigin').click()
      await page.locator('#detail[open] [data-close]').first().click()
      if (await page.locator('#listToggle').isVisible()) await page.locator('#listToggle').click()
      await page.locator('.result[data-site="BG05"] button').click()
      await page.locator('#detail[open]').waitFor()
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
