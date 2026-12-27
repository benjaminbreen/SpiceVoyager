import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
const dir = 'playtests/upsets'
await mkdir(dir, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-spill-ui',
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1', port: 5558, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const layout of ['helm', 'astrolabe']) {
    const phone = layout === 'helm'
    const p = await browser.newPage(
      phone
        ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
        : { viewport: { width: 1280, height: 720 } },
    )
    const errors = []
    p.on('pageerror', (e) => errors.push(e.stack))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-360))
    })
    await p.route('**/api/parley**', (r) => r.fulfill({ json: { enabled: false } }))
    await p.addInitScript(
      ({ layout, phone }) => {
        localStorage.setItem(
          'monsoon.settings',
          JSON.stringify({
            quality: phone ? 'Light' : 'Balanced',
            layout,
            astrolabeFirst: true,
            music: false,
            sound: 0,
          }),
        )
        const raf = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
        let now = 0
        window.advance = () => {
          for (let i = 0; i < 3; i++) draw((now += 1000 / 60))
        }
      },
      { layout, phone },
    )
    await p.goto(server.resolvedUrls.local[0] + '?port=madras', { timeout: 90000 })
    await p.waitForFunction(() => window.preview && window.draw)
    const active = await p.evaluate(async () => {
      advance()
      const { game: g, view: v } = preview,
        s = g.s
      const { fieldJobs } = await import('/src/countryWork.js')
      const { fieldPosition } = await import('/src/farmRoutes.js')
      const { bearing } = await import('/src/world.js')
      const { standing } = await import('/src/shipping.js')
      const { dayPlan } = await import('/src/daily.js')
      Object.assign(s, { port: 3, time: 9.7, y: 1.36, country: false, coins: 45 })
      s.ship.food = 40
      s.ship.day = (dayPlan(3).runs[0].arrive - 0.18 - 8) / 24
      const q = fieldJobs(3)[0],
        p = fieldPosition(q, s)
      Object.assign(s, {
        x: p.x + Math.sin(p.yaw) * 2.8,
        z: p.z + Math.cos(p.yaw) * 2.8,
        y: p.y,
        country: p.country,
      })
      s.yaw = s.heading = bearing(s, p)
      Object.assign(v, { wasMenu: true, overview: 0, reach: 0, pitch: 0.16, zoom: 1 })
      const before = standing(s, 3)
      advance()
      for (let i = 0; i < 42 && !s.spill; i++) g.tick(1 / 60, { x: 0, z: 1, sprint: true })
      for (let i = 0; i < 11; i++) advance()
      const { calls, triangles } = v.r.info.render
      return { before, now: standing(s, 3), count: s.spill?.count, action: g.action?.[1], calls, triangles }
    })
    console.log(layout, JSON.stringify(active))
    assert.equal(active.count, 6)
    assert.equal(active.before - active.now, 1)
    assert.equal(active.action, 'spill')
    await p.screenshot({ path: dir + '/' + layout + '-impact.jpg', quality: 91 })
    if (phone) await p.locator('#pads [data-k="e"]').tap()
    else await p.keyboard.press('e')
    await p.evaluate(() => advance())
    const help = p.locator('[data-a="spill-help"]')
    await help.waitFor({ state: 'visible', timeout: 3000 })
    await p.waitForTimeout(400)
    await p.screenshot({ path: dir + '/' + layout + '-choices.jpg', quality: 91 })
    if (phone) await help.tap()
    else await p.locator('[data-a="spill-pay"]').click()
    const next = await p.evaluate(async () => {
      advance()
      const { standing } = await import('/src/shipping.js')
      const s = preview.game.s
      return {
        standing: standing(s, 3),
        coins: s.coins,
        paid: s.spill?.paid,
        help: s.spill?.helping,
        open: preview.panel,
      }
    })
    console.log(layout, JSON.stringify(next), errors)
    assert.ok(next.help)
    assert.equal(next.coins, phone ? 45 : 41)
    if (!phone) assert.equal(next.standing, active.before)
    assert.ok(!next.open)
    if (phone) {
      assert.ok(active.calls <= 320)
      assert.ok(active.triangles <= 215000)
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
  await server.close()
}
