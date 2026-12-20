import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
const phone = process.argv.includes('--phone')
const safari = process.argv.includes('--webkit')
const browser = safari
  ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1320, height: 820 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  }).on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(-550))
      errors.push(m.text())
    }
  })
  p.setDefaultTimeout(45000)
  const shot = async (n) => {
    await p.waitForTimeout(540)
    await p.screenshot({ path: '/private/tmp/mon-' + (phone ? 'mob' : '') + n + '.png', scale: 'css' })
  }
  await p.goto('http://127.0.0.1:5178/', { waitUntil: 'commit' })
  const click = (a) =>
    p
      .locator('[data-a="' + a + '"]:visible')
      .last()
      .click({ timeout: 12000 })
  await click('regatta')
  await shot('orders')
  await click('yard')
  await click('dye-2')
  await click('flag')
  await click('fit-tank')
  await shot('yard')
  await click('orders')
  await click('charter-1')
  await shot('course')
  await p.keyboard.press('f')
  await p.evaluate(() => {
    const g = preview.game,
      h = g.s.ship
    if (h.mode !== 1 || !h.gear.tank || h.dye !== 2 || h.burgee !== 1) throw Error('kit')
    const r = h.run
    r.leg = 4
    Object.assign(g.s, r.points[4])
  })
  await p.waitForSelector('[data-a=take-patch]')
  await shot('tender')
  await click('take-patch')
  await p.evaluate(() => {
    const s = preview.game.s
    s.ship.run.leg = 9
    Object.assign(s, { x: -50, z: 969 })
  })
  await p.keyboard.press('e')
  await p.waitForSelector('[data-panel=receipt]:visible')
  await shot('receipt')
  await click('close')
  await p.keyboard.press('e')
  await p.evaluate(() => {
    preview.game.s.ship.food = 0.01
  })
  await p.waitForSelector('[data-panel=loss]:visible')
  await shot('loss')
  await click('close')
  for (const i of [2, 1, 0]) {
    await click('pause')
    await click('title')
    await click('trails')
    await click('inn-' + i)
    await shot('inn' + i)
    await p.evaluate(async (i) => {
      const { site, height } = await import('/src/coasts.js'),
        { bearing } = await import('/src/world.js')
      const p = site(i, 173, 7),
        yaw = bearing(p, site(i, 174, 0.23))
      Object.assign(preview.game.s, p, { yaw, heading: yaw, y: height(i, 173, 7) })
      preview.view.wasMenu = true
    }, i)
    await shot('court' + i)
    await p.evaluate(async (i) => {
      const { site, height } = await import('/src/coasts.js'),
        { bearing } = await import('/src/world.js')
      const p = site(i, 174, 4),
        yaw = bearing(p, site(i, 174, 0))
      Object.assign(preview.game.s, p, { yaw, heading: yaw, y: height(i, 174, 4) })
      preview.view.wasMenu = true
    }, i)
    await p.keyboard.press('e')
    await click('rest')
    await p.keyboard.press('e')
    await click('accept')
    await p.keyboard.press('e')
    await click('ride')
    await click('close')
    assert.equal(await p.evaluate(() => preview.game.s.ship.parcel), (i + 1) % 3)
  }
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => localStorage.getItem('monsoon.v1')), null)
  console.log('Charter, yard, tender, loss, three keepers and free outings passed')
} finally {
  await browser.close()
}
