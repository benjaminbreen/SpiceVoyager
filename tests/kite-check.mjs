// Use actual controls at a deterministic display cadence, with a fresh browser profile.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('playtests', { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5236, hmr: false },
  logLevel: 'error',
})
await server.listen()
let b
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  for (const phone of [false, true]) {
    const p = await b.newPage({
      viewport: phone ? { width: 844, height: 390 } : { width: 1160, height: 700 },
      isMobile: phone,
      hasTouch: phone,
    })
    const errors = []
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    p.setDefaultTimeout(16000)
    const select = async (name) => {
      const control = p.locator('[data-a="' + name + '"]:visible').first()
      await (phone ? control.tap() : control.click())
    }
    await p.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window)
      window.clock = 0
      window.requestAnimationFrame = (cb) => (cb.name === 'frame' ? ((window.draw = cb), 0) : raf(cb))
    })
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(() => draw(0))
    if (!phone) {
      await select('new')
      await p.keyboard.press('m')
    }
    const origin = await p.evaluate(() => [preview.game.s.x, preview.game.s.z])
    await select('trails')
    await select('kite-start')
    const step = async (n) =>
      p.evaluate((n) => {
        for (let i = 0; i < n; i++) draw((window.clock += 1000 / 30))
        const k = preview.game.kites
        return {
          panel: preview.panel,
          ready: !preview.game.motion && k?.margin < 1.01,
          done: k?.finished,
          success: k?.win,
          perfect: k?.perfect,
          ghost: !!preview.game.s.kiteBest?.trace,
        }
      }, n)
    for (let attempt = 0; attempt < 3; attempt++) {
      const start = await step(2)
      assert.equal(start.ghost, attempt === 2)
      if (phone) {
        const box = await p.locator('#stick').boundingBox()
        await p.mouse.move(box.x + box.width / 2, box.y + 7)
        await p.mouse.down()
      } else await p.keyboard.down('w')
      let status
      for (let i = 0; i < 155; i++) {
        status = await step(2)
        if (status.done) break
        if (i === 4 && attempt === 2)
          await p.screenshot({ path: 'playtests/kite-' + (phone ? 'phone' : 'desktop') + '.png' })
        if (attempt && status.ready) {
          if (phone) await p.tap('#pads [data-k=" "]')
          else await p.keyboard.press('Space')
        }
      }
      if (phone) await p.mouse.up()
      else await p.keyboard.up('w')
      console.log(phone ? 'Touch' : 'Desktop', attempt, status)
      assert.equal(status.panel, 'kiteResult')
      assert.equal(status.success, attempt !== 0)
      if (attempt) assert.equal(status.perfect, 5)
      if (attempt < 2) await select('kite-start')
    }
    await select('kite-out')
    const save = await p.evaluate(() => JSON.parse(localStorage.getItem('monsoon.v1')))
    if (phone) assert.equal(save, null)
    else {
      assert.deepEqual([save.x, save.z], origin)
      assert.equal(save.bag.pearl, 3)
      assert.ok(save.kiteBest.trace.length > 60)
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await b?.close()
  await server.close()
}
