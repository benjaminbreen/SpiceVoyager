import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
const safari = process.argv.includes('--webkit')
const b = safari
  ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  }).on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(-580))
      errors.push(m.text())
    }
  })
  p.setDefaultTimeout(45000)
  const tap = (a) => p.tap('[data-a="' + a + '"]:visible')
  const shot = async (n) => {
    await p.waitForTimeout(550)
    await p.screenshot({ path: '/private/tmp/mon-' + n + '.png', scale: 'css' })
  }
  await p.goto('http://127.0.0.1:5178/', { waitUntil: 'commit' })
  await tap('trails')
  await tap('outer-2')
  await p.waitForFunction(() => preview.game.s.goal === 'outer2')
  const quality = await p.evaluate(() => JSON.parse(localStorage.getItem('monsoon.settings')).quality)
  console.log('Preset', quality)
  assert.equal(quality, 'Light')
  await shot('portrait')
  await p.setViewportSize({ width: 844, height: 390 })
  await shot('sideways')
  const box = await p.locator('#stick').boundingBox()
  await p.tap('#run')
  assert.equal(await p.getAttribute('#run', 'aria-pressed'), 'true')
  const start = await p.evaluate(() => preview.game.s.z)
  await p.mouse.move(box.x + box.width / 2, box.y + 13)
  await p.mouse.down()
  await p.waitForFunction((z) => preview.game.s.z < z - 1, start)
  assert.ok(await p.evaluate(() => preview.game.sprint > 0.5 && !preview.game.roll))
  await p.mouse.up()
  await p.tap('#run')
  const turn = await p.evaluate(() => preview.game.s.yaw)
  await p.mouse.move(414, 193)
  await p.mouse.down()
  await p.mouse.move(492, 192, { steps: 3 })
  await p.mouse.up()
  assert.ok(Math.abs((await p.evaluate(() => preview.game.s.yaw)) - turn) > 0.1)
  await p.tap('[data-k="q"]')
  await tap('pause')
  await tap('title')
  await tap('trails')
  await tap('practice')
  await p.tap('[data-k=" "]')
  await p.waitForFunction(() => preview.game.motion?.kind === 'hang')
  await p.tap('[data-k=" "]')
  await p.waitForFunction(() => preview.game.s.roofs?.length === 1)
  await tap('pause')
  await tap('title')
  await tap('new')
  await p.tap('[data-k="e"]')
  await p.waitForFunction(() => preview.game.street?.held)
  await p.waitForFunction(() => /Look.*Act/i.test(document.querySelector('#hint').textContent))
  await p.tap('[data-k="q"]')
  await p.tap('[data-k="e"]')
  await p.waitForFunction(() => preview.game.s.pots?.[0])
  assert.deepEqual(errors, [])
  console.log('Phone rotation, virtual stick, camera drag, taps, climb, square throw OK')
} finally {
  await b.close()
}
