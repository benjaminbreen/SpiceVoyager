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
  await p.click('[data-a=atlas]', { timeout: 8500 })
  await p.click('[data-a=start-atlas]', { timeout: 8500 })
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
  const phone = await b.newPage({
    offline: true,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.goto(new URL('../release/Monsoon.html', import.meta.url).href)
  await phone.tap('[data-a=atlas]')
  await phone.tap('[data-a=start-atlas]')
  await phone.waitForSelector('#stick', { state: 'visible' })
  assert.deepEqual(errors, [])
  console.log('Offline HTML loaded the game, score, illustrations and controls without network requests.')
} finally {
  await b.close()
}
