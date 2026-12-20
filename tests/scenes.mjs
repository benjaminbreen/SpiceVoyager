import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  let page = await b.newPage({ viewport: { width: 1180, height: 720 } })
  page
    .on('pageerror', (e) => console.log(e.message))
    .on('console', (m) => {
      if (m.type() === 'error') console.log(m.text())
    })
  await page.goto('http://127.0.0.1:5178')
  await page.waitForFunction(() => !!window.preview)
  async function shot(label, stage) {
    if (stage) await page.evaluate((d) => Object.assign(preview.game.s, d), stage)
    await page.waitForTimeout(700)
    await page.screenshot({ path: '/private/tmp/mon-' + label + '.png' })
  }
  await page.keyboard.press('ArrowRight')
  await shot('dewi')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2250)
  await shot('harbour')
  await shot('sea', { port: -1, x: 15, z: -21, y: 0, yaw: 0.45, heading: 0.45 })
  await page.keyboard.down('w')
  await page.keyboard.press('Space')
  await page.waitForTimeout(75)
  await shot('wake')
  await page.keyboard.up('w')
  await page.evaluate(() => {
    preview.game.speed = 0
    preview.game.boost = 0
  })
  await shot('sail', { x: -22, z: -40, heading: -1.2, yaw: -2.15 })

  await shot('goa', { port: 1, x: -50, z: 955, y: 1.22, yaw: 0, heading: 0 })
  await shot('sindh', { port: 2, x: -19, z: -114, y: 1.22, yaw: 0, heading: 0 })
  await page.keyboard.press('m')
  await shot('chart')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.keyboard.press('Escape')
  await page.click('[data-a=title]')
  await shot('portrait')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.keyboard.press('ArrowRight')
  await page.click('[data-a=settings]:visible')
  await page.click('[data-a=skin-imprint]')
  await page.selectOption('[data-field=style]', { label: 'Cel print' })
  await page.click('[data-a=close]')
  await shot('woodcut')
} finally {
  await b.close()
}
