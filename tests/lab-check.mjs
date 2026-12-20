import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('playtests', { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5220, hmr: false },
  logLevel: 'error',
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-560))
    }
  })
  await p.addInitScript(() => {
    localStorage.setItem('monsoon.v1', '"untouched"')
  })
  await p.goto(server.resolvedUrls.local[0] + '?lab=0&seed=5')
  const wait = (fn) => p.waitForFunction(fn, null, { timeout: 30000 })
  await wait(() => window.preview?.report?.().samples.length > 15)
  await p.click('#hold')
  const time = () => p.evaluate(() => preview.game.s.time)
  const before = await time()
  await p.waitForTimeout(160)
  assert.equal(await time(), before)
  await p.click('#step')
  await wait(
    () => document.querySelector('aside#playtest').shadowRoot.querySelector('#hold').textContent === 'Resume',
  )
  await p.waitForTimeout(160)
  assert.ok(Math.abs((await time()) - before - 1 / 60) < 1e-5)
  await p.click('#hold')
  await p.waitForTimeout(1800)
  await p.screenshot({ path: 'playtests/lab.png' })
  await p.selectOption('#rate', '4')
  await wait(() => preview.panel === 'receipt')
  const report = await p.evaluate(() => preview.report())
  assert.equal(report.gates.length, 5)
  console.log('Arrived after', report.gates)
  await p.selectOption('#route', 'Sunset')
  await p.selectOption('#rate', '1')
  await wait(() => preview.game.s.ship.day > 0.3)
  await p.screenshot({ path: 'playtests/replay.png' })
  await p.click('#pilot')
  await p.click('#reset')
  await p.selectOption('#route', '1T')
  await wait(() => preview.game.s.port === 1)
  assert.equal(await p.evaluate(() => localStorage.getItem('monsoon.v1')), '"untouched"')
  assert.deepEqual(errors, [])
  console.log('Pause, step, playback, landing, trail, reset and save isolation passed')
} finally {
  await browser?.close()
  await server.close()
}
