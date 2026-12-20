import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('playtests/controls', { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5248, hmr: false },
  logLevel: 'error',
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      viewport: phone ? { width: 844, height: 390 } : { width: 1200, height: 720 },
      hasTouch: phone,
      isMobile: phone,
    })
    p.setDefaultTimeout(14000)
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.stack)
    })
    await p.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (fn) => (fn.name === 'frame' ? ((window.draw = fn), 0) : raf(fn))
      window.clock = 0
    })
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForFunction(() => window.preview && window.draw)
    const button = async (name) => {
      const loc = p.locator('[data-a="' + name + '"]:visible').first()
      await (phone ? loc.tap() : loc.click())
    }
    const advance = (n) =>
      p.evaluate((n) => {
        for (let i = 0; i < n; i++) draw((window.clock += 1000 / 30))
        const c = preview.game.fight
        return (
          c && {
            hp: c.hp,
            time: c.elapsed,
            lock: c.lock,
            guard: c.guarding,
            dodge: c.dodge,
            win: c.win,
            panel: preview.panel,
          }
        )
      }, n)
    await p.evaluate(() => draw(0))
    const press = (k) =>
      phone ? p.tap('#pads [data-k="' + k + '"]') : p.keyboard.press(k === ' ' ? 'Space' : k)
    await button('new')
    await advance(2)
    await button('pause')
    await button('title')
    const saved = await p.evaluate(() => localStorage.getItem('monsoon.v1'))
    assert.ok(saved)
    await button('bandits')
    await advance(3)
    const image = (name) =>
      p.screenshot({ path: 'playtests/controls/' + (phone ? 'phone' : 'desk') + name + '.jpg' })
    await image('Start')
    await press('q')
    assert.equal((await advance(2)).lock, false)
    await press('e')
    assert.equal((await advance(2)).lock, true)
    if (phone) {
      const rect = await p.locator('#pads [data-k=r]').boundingBox()
      await p.mouse.move(rect.x + 20, rect.y + 20)
      await p.mouse.down()
    } else await p.keyboard.down('r')
    assert.ok((await advance(12)).guard)
    if (phone) await p.mouse.up()
    else await p.keyboard.up('r')
    assert.ok(!(await advance(5)).guard)
    await press(' ')
    assert.ok((await advance(4)).dodge)
    await advance(10)
    await press('f')
    await advance(3)
    assert.ok(await p.evaluate(() => preview.game.swing > 0))
    await button('pause')
    const paused = await advance(4)
    assert.equal(paused.panel, 'fightPause')
    assert.equal((await advance(4)).time, paused.time)
    await button('close')
    const lost = await p.evaluate(() => {
      for (let i = 0; i < 450 && !preview.game.fight.finished; i++) draw((window.clock += 100))
      return preview.panel
    })
    assert.equal(lost, 'fightResult')
    await button('road-retry')
    assert.equal((await advance(2)).hp, 8)
    if (phone) {
      await p.setViewportSize({ width: 390, height: 844 })
      await p.waitForFunction(() => Math.abs(preview.view.cam.aspect - 390 / 844) < 0.001)
      await advance(4)
      await image('Portrait')
    }
    await button('pause')
    await button('road-out')
    assert.equal(await p.evaluate(() => localStorage.getItem('monsoon.v1')), saved)
    assert.equal(await p.evaluate(() => !!preview.game.fight), false)
    assert.deepEqual(errors, [])
    console.log(
      phone ? 'Touch' : 'Keys',
      'guard/release, dodge, strike, lock/relock, pause, loss, retry and save isolation passed',
    )
    await p.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
