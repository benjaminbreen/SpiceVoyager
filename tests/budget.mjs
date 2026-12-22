import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  })
  const errors = []
  page
    .on('pageerror', (e) => {
      console.log(e.stack)
      errors.push(e.message)
    })
    .on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(-550))
        errors.push(m.text())
      }
    })
  await page.goto('http://127.0.0.1:5178')
  await page.click('[data-a=atlas]')
  await page.click('[data-a=start-atlas]')
  await page.waitForTimeout(350)
  const report = await page.evaluate(async () => {
    const { view, game } = preview,
      { site, height } = await import('/src/coasts.js')
    const { bearing } = await import('/src/world.js')
    const s = game.s,
      config = JSON.parse(localStorage.getItem('monsoon.settings'))
    const report = []
    for (const [name, i, u, v, a, b] of [
      ['square', 0, 0, 8, 0, -3],
      ['falls', 1, 57, -4, 77, -6],
      ['pass', 2, 60, 9, 74, 3],
      ['sail', -1, 0, 0, 0, 0],
    ]) {
      if (i === -1) Object.assign(s, { port: -1, y: 0, x: 14, z: -30, yaw: -0.71, heading: -0.36 })
      else {
        const p = site(i, u, v),
          yaw = bearing(p, site(i, a, b))
        Object.assign(s, p, { port: i, y: height(i, u, v), yaw, heading: yaw })
      }
      const r = view.r
      view.pitch = 0.23
      view.wasMenu = true
      view.render(game, 1 / 30, false, config)
      view.render(game, 1 / 30, false, config)
      const { triangles, calls } = r.info.render
      report.push({
        name,
        quality: config.quality,
        width: r.domElement.width,
        height: r.domElement.height,
        triangles,
        calls,
      })
    }
    return report
  })
  console.table(report)
  for (const { name, quality, width, height, triangles, calls } of report) {
    assert.equal(quality, 'Light')
    assert.ok(width * height <= 350000, name + ' pixel budget')
    assert.ok(triangles > 0 && triangles < 215000, name + ' triangle budget')
    assert.ok(calls > 0 && calls < 320, name + ' draw call budget')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
