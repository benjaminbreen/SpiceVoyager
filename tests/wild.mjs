import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page
    .on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 480))
    })
    .on('pageerror', (e) => errors.push(e.stack))
  await page.goto('http://127.0.0.1:5178/')
  async function shot(name) {
    await page.waitForTimeout(name === 'falls' ? 3150 : 1040)
    console.log(name, await page.evaluate(() => [preview.view.r.info.render, preview.game.s.y]), errors)
    await page.screenshot({ path: '/private/tmp/mon-' + name + '.png' })
  }
  await page.click('[data-a=new]')
  await page.keyboard.press('Escape')
  await page.click('[data-a=title]')
  const saved = await page.evaluate(() => localStorage.getItem('monsoon.v1'))
  assert.ok(saved)
  await page.click('[data-a=trails]')
  await page.click('[data-a=hike-1]')
  await page.mouse.move(30, 770)
  await shot('falls')
  const point = await page.evaluate(() => {
    const view = preview.view
    for (let y = 165; y < 500; y += 45)
      for (let x = 120; x < 1150; x += 67) if (view.country.identify(view.cam, x, y)) return [x, y]
  })
  if (point) {
    await page.mouse.move(...point)
    await page.waitForTimeout(650)
    console.log('botany', await page.locator('#botany').innerText())
    await page.mouse.move(20, 790)
  }
  async function stage(name, ...coords) {
    await page.evaluate(async ([i, u, v, a, b]) => {
      const { site, height } = await import('/src/coasts.js')
      const p = site(i, u, v),
        q = site(i, a, b)
      const yaw = Math.atan2(q.x - p.x, p.z - q.z)
      Object.assign(preview.game.s, {
        port: i,
        ...p,
        y: height(i, u, v),
        yaw,
        heading: yaw,
        goal: 'hike' + i,
      })
      preview.view.wasMenu = true
      preview.view.pitch = i === 2 ? 0.05 : 0.19
    }, coords)
    await shot(name)
  }
  await stage('orchard', 1, 24, 1, 32, -5)
  await stage('pool', 1, 66, -5, 77, -6)
  await stage('cave', 1, 98, 13, 112, 13)
  await stage('pass', 1, 111, 13, 120, 13)
  await stage('goats', 2, 60, 9, 76, -3)
  await stage('coast', 0, 83, 28, 89, 50)
  await stage('lagoon', 0, 74, 32, 85, 36)
  await stage('camp', 0, 36, 3, 49, 9)
  await stage('fire', 0, 47, 10, 49, 9)
  await page.keyboard.press('e')
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => preview.game.s.hikes?.[0]), 1)
  await stage('bookkeeper', 0, -5.1, 10.32, -5.55, 14.2)
  assert.match(await page.locator('#hint').innerText(), /bookkeeper/i)
  await page.keyboard.press('m')
  await shot('map')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.click('[data-a=title]', { timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('monsoon.v1')), saved)
  assert.ok(point)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
