import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Keep the real guide and wall collisions. Tick at 60 Hz between rendered frames
// so a full tour of the district can run quickly on software WebGL.
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 840 } })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  const act = (id) =>
    page
      .locator('[data-a="' + id + '"]:visible')
      .first()
      .click()
  const key = (k) => page.keyboard.press(k)
  const shot = async (name) => {
    await page.waitForTimeout(520)
    await page.screenshot({ path: 'screenshots/expeditions-' + name + '.png' })
  }
  const status = () => page.evaluate(() => preview.game.s)
  const travel = async () => {
    const { arrived, id, focus } = await page.evaluate(() => {
      const g = preview.game
      for (let i = 0; i < 3600 && g.guided; i++) g.tick(1 / 60, { x: 0, z: 0 })
      return { arrived: !g.guided, id: g.action?.[2], focus: g.progress.focus }
    })
    assert.ok(arrived)
    assert.equal(id, focus)
    await key('e')
  }
  await page.routeWebSocket('ws://127.0.0.1:5178/**', () => {})
  await page.goto('http://127.0.0.1:5178')
  await act('new')
  const before = await status()
  await key('m')
  await act('caves')
  await shot('choose')
  await act('delve-' + before.port)
  await page.waitForFunction(() => preview.game.s.below)
  await page.waitForTimeout(2450)
  await shot('entrance')
  await key('m')
  await shot('requests')
  await act('job-0')
  await travel()
  await act('detour')
  assert.ok((await status()).caves[before.port].detour)
  await page.reload()
  await act('continue')
  await page.waitForFunction(() => preview.game.s.below)
  assert.ok((await status()).caves[before.port].detour)
  await key('q')
  await travel()
  await key('q')
  await travel()
  await page.waitForFunction(() => preview.panel === 'jobDone')
  await act('close')
  for (const job of [2, 1]) {
    await key('m')
    await act('job-' + job)
    await travel()
    if (job === 2) {
      await key('q')
      await travel()
    } else {
      assert.ok((await status()).caves[before.port].timeLeft > 0)
    }
    await key('q')
    await travel()
    if (job === 2) {
      await page.waitForFunction(() => preview.panel === 'caveHearing')
      await shot('hearing')
      const { answer, wrong } = await page.evaluate(() => preview.game.cavern.jobs[2])
      await act('offer-bill-' + wrong[0])
      assert.match(await page.innerText('#overlay'), /sends the bill back/)
      await act('offer-bill-' + answer)
    }
    await page.waitForFunction(() => preview.panel === 'jobDone')
    await act('close')
  }
  const won = await status()
  assert.ok(won.ship.trade.guide[before.port])
  assert.deepEqual(won.caves[before.port].stages, [3, 2, 3])
  await key('m')
  await act('pin-0')
  await page.evaluate(() => {
    const g = preview.game
    for (let i = 0; g.guided && i < 3600; i++) g.tick(1 / 60, { x: 0, z: 0 })
  })
  await page.waitForTimeout(3300)
  await shot('desk')
  await key('r')
  await act('surface')
  const after = await status()
  assert.ok(!after.below)
  assert.equal(after.x, before.x)
  assert.equal(after.z, before.z)
  assert.equal(after.coins, won.coins)
  await page.reload()
  await act('continue')
  assert.ok((await status()).ship.trade.guide[before.port])
  await page.waitForTimeout(350)
  assert.deepEqual(errors, [])
  console.log('All three requests, guided walks, detour, pilot introduction and voyage return passed')
} finally {
  await browser.close()
}
