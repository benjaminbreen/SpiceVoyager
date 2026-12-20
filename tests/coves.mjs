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
  await p.click('[data-a=visit]')
  await p.evaluate(() => Object.assign(preview.game.s.room, { x: -2.1, z: -0.48 }))
  await p.keyboard.press('e')
  await shot('mari')
  await p.click('[data-a=line]')
  await shot('coir')
  await p.keyboard.press('Escape')
  await p.evaluate(() => {
    preview.game.s.room = null
  })
  for (const [n, i, u, v, a, b, tilt] of [
    ['shallows', -1, -12, -25, -3, -13, 0.39],
    ['offshore', -1, 15, -32, -13, -79, 0.19],
    ['cloud', 1, 57, -4, 77, -6, 0.06],
    ['goats2', 2, 60, 9, 81, -7, 0.16],
    ['birds', 0, 75, 31, 85, 52, 0.25],
    ['flats', 0, 194, 6, 253, 6, 0.22],
    ['orchards', 1, 194, 6, 253, 6, 0.18],
    ['narrows', 2, 195, 6, 253, 6, 0.023],
  ]) {
    await p.evaluate(
      async ([i, u, v, a, b, tilt]) => {
        const { site, height } = await import('/src/coasts.js')
        const { bearing } = await import('/src/world.js')
        const { game: g, view } = preview,
          s = g.s
        const q = i < 0 ? { x: u, z: v } : site(i, u, v)
        const yaw = bearing(q, i < 0 ? { x: a, z: b } : site(i, a, b))
        Object.assign(s, q, { port: i, y: i < 0 ? 0 : height(i, u, v), heading: yaw, yaw })
        Object.assign(view, { wasMenu: true, pitch: tilt, zoom: 1.05 })
      },
      [i, u, v, a, b, tilt],
    )
    await shot(n)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
