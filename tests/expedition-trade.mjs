import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Exercise the actual quay, accounting, and market controls. The individual
// assignments and sailing are covered separately, so stage their endpoints.
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const errors = []
  const phone = process.argv.includes('--phone')
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    isMobile: phone,
    hasTouch: phone,
  })
  page.setDefaultTimeout(22000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID_OPERATION')) errors.push(m.text().slice(0, 200))
  })
  const act = (id) =>
    page
      .locator('[data-a="' + id + '"]:visible')
      .first()
      [phone ? 'tap' : 'click']()
  const key = (k) => (phone ? page.tap('[data-k="' + k + '"]') : page.keyboard.press(k))
  const shot = async (n) => {
    await page.waitForTimeout(570)
    await page.screenshot({ path: 'screenshots/expeditions-' + (phone ? 'phone-' : '') + n + '.png' })
  }
  await page.routeWebSocket('ws://127.0.0.1:5178/**', () => {})
  await page.goto('http://127.0.0.1:5178/')
  await act('new')
  for (const port of [0, 1, 2]) {
    await page.evaluate(async (port) => {
      const { approachDesk } = await import('/src/caves.js')
      const { floor } = await import('/src/world.js')
      const q = approachDesk(port)
      const g = preview.game
      Object.assign(g.s, q, { port, y: floor(port, q.x, q.z) })
      g.jumpCount = g.speed = g.vx = g.vz = 0
    }, port)
    await page.waitForFunction(() => preview.game.action?.[1] === 'descend')
    await shot('quay-' + port)
    await key('e')
    await page.waitForFunction(() => !!preview.game.s.below)
    await page.waitForTimeout(2460)
    await shot('port-' + port)
    await key('m')
    await act('caveTalk')
    await shot('watch-' + port)
    await act('caveChart')
    await act('close')
    await page.evaluate(async () => {
      const { trials, winTrial } = await import('/src/caves.js')
      const g = preview.game
      for (const r of g.cavern.rooms.filter((r) => trials.includes(r.kind))) winTrial(g, r.id)
    })
    await key('q')
    await page.evaluate(() => {
      const g = preview.game
      for (let j = 0; g.guided && j < 3700; j++) g.tick(1 / 60, { x: 0, z: 0 })
      if (g.guided || g.action?.[2] !== g.cavern.vault) throw Error('Guide missed the counting desk')
    })
    await key('e')
    await act('caveBargain')
    await shot('packing-' + port)
    await page.locator('button[data-a^=packing-]').last().click()
    if (await page.locator('[data-a^=packing-]').count())
      await page.locator('[data-a^=packing-]').first().click()
    await act('surface')
    // Kit can earn his fare during this test. Keep sailing after his ending.
    if (await page.evaluate(() => preview.panel === 'ending')) await act('close')
    async function market(port) {
      await page.evaluate(async (port) => {
        const { ports } = await import('/src/world.js')
        const spot = ports[port].market
        Object.assign(preview.game.s, spot, { x: spot.x + 1.95, y: 1.22, port })
      }, port)
      await page.waitForFunction(() => preview.game.action?.[1] === 'market')
      await key('e')
    }
    await market(port)
    await shot('market-' + port)
    const silver = () => page.evaluate(() => preview.game.s.coins)
    const before = await silver()
    await act('load-' + (port + 6))
    assert.equal(await silver(), before)
    await act('unpack')
    await act('load-' + (port + 6))
    await act('close')
    await market((port + 1) % 3)
    await act('unload')
    assert.ok((await silver()) > before)
    await act('close')
    console.log('Port', port, 'delivery credited')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
