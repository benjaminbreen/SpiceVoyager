import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('console', (m) => console.log(m.text().slice(0, 800))).on('pageerror', (e) => console.log(e.stack))
  await page.goto('http://127.0.0.1:5178/')
  await page.waitForTimeout(2000)
  console.log(await page.evaluate(() => [document.body.innerText, window.preview?.view.r.info.render]))
  await page.screenshot({ path: '/private/tmp/mon-title.png' })
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: '/private/tmp/mon-play.png' })
} finally {
  await browser.close()
}
