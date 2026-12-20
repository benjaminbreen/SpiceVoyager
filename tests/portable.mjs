import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.text().startsWith('Audio unavailable')) errors.push(m.text())
  })
  await p.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 200) window.heardInstrument = true
      return start.apply(this, args)
    }
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await p.goto(new URL('../release/Monsoon.html', import.meta.url).href)
  await p.click('[data-a=new]', { timeout: 8500 })
  await p.waitForFunction(() => window.heardInstrument, null, { timeout: 8000 })
  await p.keyboard.press('b')
  await p.waitForFunction(
    () => Array.from(document.images).filter((i) => i.naturalWidth > 10).length >= 4,
    null,
    { timeout: 5000 },
  )
  await p.keyboard.press('Escape')
  await p.keyboard.down('w')
  await p.waitForTimeout(500)
  await p.keyboard.up('w')
  await p.screenshot({ path: '/private/tmp/mon-offline.png' })
  await p.keyboard.press('m')
  await p.click('[data-a=caves]:visible')
  await p.click('[data-a=delve-0]:visible')
  await p.waitForSelector('body.below', { state: 'attached' })
  await p.keyboard.press('m')
  assert.ok(await p.isVisible('.rockChart'))
  assert.equal(await p.locator('.request').count(), 3)
  await p.keyboard.press('m')
  await p.keyboard.press('q')
  await p.waitForFunction(() => /Begin the/.test(document.getElementById('hint').textContent))
  await p.keyboard.press('e')
  await p.waitForSelector('.panel.caveTrial')
  assert.ok(await p.locator('.trialArt').evaluate((el) => el.offsetHeight > 100))
  await p.keyboard.press('Escape')
  await p.keyboard.press('r')
  await p.click('[data-a=surface]:visible')
  await p.waitForSelector('body:not(.below)', { state: 'attached' })
  const phone = await b.newPage({
    offline: true,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.goto(new URL('../release/Monsoon.html', import.meta.url).href)
  await phone.tap('[data-a=caves]')
  await phone.tap('[data-a=delve-2]')
  await phone.tap('[data-k=q]')
  await phone.waitForFunction(() => /Begin the/.test(document.getElementById('hint').textContent))
  await phone.tap('[data-k=e]')
  await phone.waitForSelector('.panel.caveTrial')
  await phone.tap('[data-trial=close]')
  await phone.tap('[data-k=r]')
  await phone.tap('[data-a=surface]')
  await phone.waitForSelector('body:not(.below)', { state: 'attached' })
  await p.goto(new URL('../release/Monsoon.html?practice=botica', import.meta.url).href)
  await p.locator('.counter .lineState').waitFor()
  assert.match(await p.innerText('.lineState'), /hosted/)
  assert.equal(await p.locator('#words').count(), 0)
  await p.locator('[data-p=stock]').click()
  await p.locator('[data-p=price-pearl]').click()
  await p.locator('[data-p=settle]').click()
  assert.match(await p.innerText('.counterNotice'), /Exchanged/)
  assert.deepEqual(errors, [])
  console.log('Offline HTML loaded the game, score, illustrations and controls without network requests.')
} finally {
  await b.close()
}
