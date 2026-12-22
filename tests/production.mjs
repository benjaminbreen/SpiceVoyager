import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { port: 5198, host: '127.0.0.1', strictPort: true } })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const errors = []
  for (let mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: mobile,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.goto('http://127.0.0.1:5198')
    await page.waitForSelector('#loading', { state: 'hidden', timeout: 8500 })
    await page.waitForTimeout(450)
    assert.equal(await page.evaluate(() => window.preview), undefined)
    if (!mobile) await page.screenshot({ path: '/private/tmp/mon-final.png' })
    await page.click('[data-a=new]')
    await page.waitForTimeout(1500)
    assert.match(await page.innerText('#hud'), /Balance the cinnamon/)
    if (mobile) {
      await page.tap('[data-k=" "]')
      assert.ok(await page.isVisible('#stick'))
    } else {
      await page.keyboard.down('w')
      await page.waitForTimeout(350)
      await page.keyboard.up('w')
      await page.keyboard.press('Escape')
      await page.click('[data-a=close]')
    }
    await page.waitForTimeout(1500)
    await page.screenshot({ path: '/private/tmp/mon-' + (mobile ? 'phone' : 'start') + '.png' })
    await page.reload()
    await page.waitForSelector('[data-a=continue]', { timeout: 6000 })
    await page.locator('[data-a=botica]').click()
    await page.locator('.counter h2').waitFor()
    assert.match(await page.innerText('.counter h2'), /Isabel/)
    await page.locator('#words,.lineState').first().waitFor()
    await page.locator('.tabs [data-p=inspect]').click()
    await page.locator('[data-p=weigh]').click()
    assert.match(await page.innerText('.finding'), /on the balance/)
    assert.ok(await page.evaluate(() => localStorage.getItem('monsoon.v1')))
    assert.ok(await page.evaluate(() => localStorage.getItem('monsoon.botica0')))
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('Production build passed desktop, touch viewport, resume and asset checks')
} finally {
  await browser.close()
  server.httpServer.close()
}
