const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const base = process.env.BIOGRID_URL || 'http://127.0.0.1:8765'
const artifacts = process.env.BIOGRID_ARTIFACTS

async function contains(locator, pattern) {
  await locator.getByText(pattern).first().waitFor()
}
async function noOverflow(page) {
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth ? [] :
    [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1)
      .map(el => el.tagName + '#' + el.id + '.' + el.className).slice(0, 12))
  assert.deepEqual(overflows, [])
}
async function settle(page) {
  await page.locator('#analysis[aria-busy="false"]').waitFor()
}
async function checkCore(page, width, height) {
  await page.goto(base + '/analytical')
  await settle(page)
  await contains(page.locator('#compatible'), /lot dievaluasi 100 m³/)
  await contains(page.locator('#frontier-alt'), /4 rit.*Rp100\.000/)
  await contains(page.locator('#negotiation'), /Rp12\.000 sampai Rp13\.000/)
  await noOverflow(page)
  await page.locator('#lot').focus()
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'billing')
  assert.notEqual(await page.locator('#billing').evaluate(el => getComputedStyle(el).outlineStyle), 'none')
  if (artifacts) await page.screenshot({path:path.join(artifacts, 'analytical-' + width + 'x' + height + '.png'), fullPage:true})
  await page.locator('#misaligned').click()
  await settle(page)
  await contains(page.locator('#compatible'), /alternatif eksplisit 0 m³/i)
  await contains(page.locator('#timeline').last(), /dapat dilepas 125 m³/)
  await page.locator('#aligned').click()
  await settle(page)
  await contains(page.locator('#timeline').first(), /dapat dilepas 125 m³/)
  await page.locator('#lot').fill('101')
  await settle(page)
  await contains(page.locator('#frontier-alt'), /5 rit.*Rp-475\.000/)
  await page.locator('#lot').fill('100')
  await settle(page)
  await page.locator('#offer').fill('11000')
  await settle(page)
  await contains(page.locator('#negotiation'), 'Rp-100.000')
  await contains(page.locator('#negotiation'), 'Rp200.000')
  await page.locator('#offer').fill('')
  await settle(page)
  await contains(page.locator('#negotiation'), /Rp12\.000 sampai Rp13\.000.*belum tersedia/)
  await page.locator('#billing').fill('5700')
  await settle(page)
  await contains(page.locator('#energy-flow'), '6.000 kWh')
  await contains(page.locator('#energy-flow'), '5.700 kWh')
  await contains(page.locator('#frontier-alt'), 'Rp-125.000')
  await noOverflow(page)
}
async function connectRoundTrip(page) {
  await page.route('https://tiles.maps.eox.at/**', route => route.abort())
  await page.goto(base + '/connect?dataset=bangka')
  await contains(page.locator('#count'), /kandidat/)
  if (await page.locator('#listToggle').isVisible()) await page.locator('#listToggle').click()
  await page.locator('.result[data-site="BG05"] button').click()
  await page.locator('#plan').click()
  await page.locator('#example').click()
  await page.locator('#capacity summary').click()
  await page.locator('#p-machine').fill('0')
  await page.locator('#consent').check()
  await page.locator('#cost button[type=submit]').click()
  await page.locator('#send').waitFor()
  await page.locator('#analyticalPair').click()
  await page.waitForURL('**/analytical?pair=1')
  await settle(page)
  await contains(page.locator('#status'), /Setujui asumsi/)
  const downloadPromise = page.waitForEvent('download')
  await page.locator('#export-case').click()
  const download = await downloadPromise
  const exportedPath = await download.path()
  const first = JSON.parse(await fs.readFile(exportedPath, 'utf-8'))
  assert.equal(first.scenario.scenario_type, 'facility_context')
  assert.equal(first.scenario.profiles.donor.id, 'BG05')
  assert.equal(first.scenario.parameters.fixed_trip_cost, '280000')
  assert.equal(first.scenario.profiles.logistics.road_km, null)
  assert.equal(first.scenario.parameters.generator_headroom_gross[1], null)
  assert.equal(first.scenario.context_annual_plan.machine, 0)
  assert.equal(first.scenario.parameters.transfer_price, 5000)
  // Import in the analytical page discards drawn/exported results and recomputes.
  first.derived_results.route.status = 'FABRICATED_EXPORT_RESULT'
  const imported = page.waitForResponse(r => r.url().endsWith('/evaluate-route') && r.ok())
  await page.locator('#import-case').setInputFiles({
    name:'scenario.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(first))
  })
  await imported
  await settle(page)
  await contains(page.locator('#status'), /Setujui asumsi/)
  const secondPromise = page.waitForEvent('download')
  await page.locator('#export-case').click()
  const second = JSON.parse(await fs.readFile(await (await secondPromise).path(), 'utf-8'))
  assert.deepEqual(second.scenario, first.scenario)
  assert.equal(second.derived_results.route.status, 'ASSUMPTION_CONSENT_REQUIRED')
  if (artifacts) await fs.writeFile(path.join(artifacts, 'connect-round-trip.json'), JSON.stringify(second, null, 2))
}
async function recover(page) {
  await page.locator('#reset-case').click()
  await settle(page)
  await page.route('**/evaluate-route', route => route.fulfill({status:503, json:{}}))
  await page.locator('#lot').fill('101')
  await settle(page)
  await contains(page.locator('#status'), /Input tersimpan/)
  assert.equal(await page.locator('#frontier-alt').textContent(), '')
  assert.equal(await page.locator('#lot').inputValue(), '101')
  await page.unroute('**/evaluate-route')
  await page.locator('#compute').click()
  await settle(page)
  await contains(page.locator('#frontier-alt'), /5 rit.*Rp-475\.000/)
  if (artifacts) {
    const waiting = page.waitForEvent('download')
    await page.locator('#export-case').click()
    await (await waiting).saveAs(path.join(artifacts, 'analytical-101m3.json'))
  }
}

async function main() {
  if (artifacts) await fs.mkdir(artifacts, {recursive:true})
  const browser = await chromium.launch({channel:'chrome', headless:true})
  try {
    for (const [width,height] of [[1280,900], [1440,900], [360,800], [390,844]]) {
      const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'})
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await checkCore(page,width,height)
      if (width === 1280) {
        await connectRoundTrip(page)
        await recover(page)
      }
      assert.deepEqual(errors, [])
      await page.close()
      console.log('Analytical browser flow', width + '×' + height, 'passed')
    }
  } finally { await browser.close() }
}
main().catch(error => {console.error(error); process.exitCode = 1})
