// Draw a fixed set of scenes without sending player dialogue to a provider.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = 'playtests/calico'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5296, hmr: false },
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
          JSON.stringify({ sound: 0, music: false, quality: 'Light', layout: 'calico', tone: 'light' }),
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
      await p.waitForTimeout(310)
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
    await click('layout-classic')
    for (const theme of ['paper', 'imprint', 'jade', 'lagoon', 'indigo']) {
      await click('skin-' + theme)
      assert.equal(await p.getAttribute('body', 'data-theme'), theme)
    }
    await click('close')
    await p.reload()
    await p.waitForFunction(() => window.preview && window.draw)
    assert.equal(await p.getAttribute('body', 'data-theme'), 'indigo')
    await click('settings')
    await click('layout-calico')
    await click('close')
    assert.equal(await p.getAttribute('body', 'data-layout'), 'calico')
    await click('botica')
    await p.waitForSelector('#words')
    await shot('talk')
    if (kind === 'desktop') {
      await p.fill('#words', 'Offer a pearl in exchange')
      await go('settings')
      await click('layout-classic')
      await click('close')
      assert.equal(await p.inputValue('#words'), 'Offer a pearl in exchange')
      assert.equal(await p.getAttribute('body', 'data-theme'), 'indigo')
      await go('settings')
      await click('layout-calico')
      await click('close')
      assert.equal(await p.inputValue('#words'), 'Offer a pearl in exchange')
      await p.fill('#words', '')
    }
    await go('inspect')
    await go('blow')
    await go('weigh')
    assert.match(await p.locator('.finding').first().innerText(), /on the balance/)
    await shot('examine')
    await go('stock')
    await shot('trade')
    await go('price-pearl')
    await shot('terms')
    await go('counter')
    assert.equal(await p.evaluate(() => document.activeElement.id), 'words')
    await p.keyboard.type('1234 silver')
    assert.equal(await p.inputValue('#words'), '1234 silver')
    await p.locator('#words').blur()
    await p.keyboard.press('2')
    assert.equal(await p.getAttribute('.counter', 'data-leaf'), 'inspect')
    await p.keyboard.press('3')
    assert.equal(await p.getAttribute('.counter', 'data-leaf'), 'stock')
    await go('decline')
    await go('book')
    await shot('record')
    await go('leave')
    await p.keyboard.press('r')
    await shot('street')
    await p.keyboard.press('Escape')
    await shot('pause')
    await click('title')
    await click('trader')
    await shot('market')
    await click('close')
    await p.evaluate(() => {
      const s = preview.game.s
      Object.assign(s, { port: -1, z: 85, x: 20 })
      preview.click('pause')
      preview.click('close')
    })
    await shot('sea')
    await p.close()
    console.log(kind, 'complete')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
