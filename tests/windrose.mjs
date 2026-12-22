// Draw a fixed set of scenes without sending player dialogue to a provider.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = 'playtests/windrose'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5297, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  for (const [kind, width, height] of [
    ['desktop', 1280, 800],
    ['portrait', 390, 844],
    ['wide', 844, 390],
    ['compact', 1024, 640],
  ]) {
    if (process.argv[2] && kind !== process.argv[2]) continue
    const mobile = kind === 'wide' || kind === 'portrait'
    const p = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
    await p.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
      if (!localStorage.getItem('monsoon.settings'))
        localStorage.setItem(
          'monsoon.settings',
          JSON.stringify({ sound: 0, music: false, quality: 'Light', layout: 'windrose', tone: 'light' }),
        )
      window.clock = 0
    })
    await p.route('**/api/parley', (r) =>
      r.fulfill({ json: { enabled: true, model: 'test', locked: false } }),
    )
    const shot = async (key) => {
      await p.evaluate(async () => {
        draw((window.clock += 33))
        await document.fonts.ready
      })
      await p.waitForTimeout(525)
      await p.screenshot({ path: dir + '/' + kind + '-' + key + '.jpg', quality: 92 })
      const issues = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '#start:not([hidden]), #overlay:not([hidden]) .panel,#overlay:not([hidden]) .scroll',
          ),
        )
          .filter((el) => el.scrollWidth > el.clientWidth + 4)
          .map((el) => el.className + ' ' + el.clientWidth + ' / ' + el.scrollWidth),
      )
      if (issues.length) errors.push([kind, key, issues])
    }
    const click = async (op) =>
      p
        .locator('[data-a="' + op + '"]:visible')
        .first()
        .click()
    const go = async (op) =>
      p
        .locator('[data-p="' + op + '"]:visible')
        .first()
        .click()
    const url = server.resolvedUrls.local[0]
    await p.goto(url)
    await p.waitForFunction(() => window.preview && window.draw)
    await shot('cover')
    await click('settings')
    await shot('settings')
    await click('tone-dark')
    await shot('night')
    await click('close')
    await shot('coverNight')
    await click('new')
    await p.mouse.move(100, 230)
    await shot('worldDark')
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(() => preview.panel), 'pause')
    await shot('wheelDark')
    await click('flip-tone')
    await shot('wheel')
    await p.keyboard.press('m')
    assert.equal(await p.evaluate(() => preview.panel), 'map')
    await shot('chart')
    await click('close')
    await shot('world')
    if (kind === 'desktop') {
      await p.keyboard.down('Tab')
      await p.waitForTimeout(260)
      await p.mouse.move(width / 2 + 240, height / 2)
      await p.keyboard.up('Tab')
      assert.equal(await p.evaluate(() => preview.panel), 'bag')
      await click('close')
      await p.keyboard.press('Escape')
      await p.keyboard.press('ArrowRight')
      await p.keyboard.press('Enter')
      assert.equal(await p.evaluate(() => preview.panel), 'map')
      await click('close')
    }
    await click('pause')
    await click('title')
    await click('botica')
    await p.waitForSelector('#words')
    await shot('talk')
    await go('inspect')
    await go('blow')
    await go('weigh')
    assert.match(await p.locator('.finding').first().innerText(), /on the balance/)
    await shot('study')
    await go('stock')
    await go('price-pearl')
    await shot('trade')
    await go('counter')
    await p.fill('#words', 'Twenty silver for the pearl?')
    await go('settings')
    await click('tone-dark')
    await click('close')
    assert.equal(await p.inputValue('#words'), 'Twenty silver for the pearl?')
    await shot('draft')
    await go('leave')
    await p.keyboard.press('r')
    await shot('goa')
    await click('pause')
    await click('settings')
    await click('tone-light')
    await click('close')
    await shot('goaDay')
    if (kind === 'desktop') {
      await click('pause')
      await click('settings')
      await click('layout-classic')
      await click('skin-imprint')
      await click('layout-calico')
      await click('layout-windrose')
      assert.equal(await p.getAttribute('body', 'data-tone'), 'light')
      await click('close')
    }
    await click('pause')
    await click('title')
    await click('trader')
    await shot('market')
    await click('close')
    await p.evaluate(() => {
      Object.assign(preview.game.s, { port: -1, z: 85, x: 20 })
      preview.click('pause')
      preview.click('close')
    })
    await shot('sea')
    await p.reload()
    await p.waitForFunction(() => window.preview && window.draw)
    assert.equal(await p.getAttribute('body', 'data-layout'), 'windrose')
    assert.equal(await p.getAttribute('body', 'data-tone'), 'light')
    await p.close()
    console.log(kind, 'complete')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
