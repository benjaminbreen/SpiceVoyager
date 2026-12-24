// Draw a fixed set of scenes without sending player dialogue to a provider.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = 'playtests/astrolabe'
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
          JSON.stringify({
            sound: 0,
            music: false,
            quality: 'Light',
            layout: 'astrolabe',
            tone: 'light',
            astrolabeFirst: 1,
          }),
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
    await click('atlas')
    await click('start-atlas')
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
    // The bearing strip names the place and how far it is. Nothing covers it.
    const strip = p.locator('.bearingRail')
    assert.match(await strip.innerText(), /\d+ paces/)
    assert.deepEqual(
      await p.evaluate(() => {
        const box = (el) => el.getBoundingClientRect(),
          a = box(document.querySelector('.bearingRail .course'))
        return ['.asLedger', '.asOrbit', '.asPortraitWrap', '#papersCall'].filter((k) => {
          const el = document.querySelector(k),
            b = el?.checkVisibility() && box(el)
          return b && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        })
      }),
      [],
    )
    // The ship page: each label keeps its line on the ship, and no label covers another.
    await p.evaluate(() => preview.click('ship'))
    await p.waitForTimeout(500)
    await shot('ship')
    assert.deepEqual(
      await p.evaluate(() => {
        const wrong = [...document.querySelectorAll('.pins circle')].filter((c) => {
          const x = +c.getAttribute('cx'),
            y = +c.getAttribute('cy')
          return !(x > 0 && x < innerWidth && y > 0 && y < innerHeight)
        })
        const all = [...document.querySelectorAll('.shipPage .slot')].map((el) => el.getBoundingClientRect())
        const over = all.some((a, i) =>
          all.some(
            (b, j) => j > i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
          ),
        )
        return [wrong.length, over]
      }),
      [0, false],
    )
    await click('close')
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
    await click('menu')
    await click('settings')
    await click('tone-light')
    await click('close')
    await shot('day')
    if (kind === 'desktop') {
      await click('menu')
      await click('settings')
      await click('layout-helm')
      await click('layout-astrolabe')
      assert.equal(await p.getAttribute('body', 'data-tone'), 'light')
      await click('close')
    }
    await p.evaluate(() => {
      Object.assign(preview.game.s, { port: -1, z: 85, x: 20 })
      preview.click('pause')
      preview.click('close')
    })
    await shot('sea')
    // A level is earned, a skill learned on the traveler's page, and both are saved.
    await p.evaluate(async () => {
      const { earn } = await import('/src/skills.js')
      Object.assign(preview.game.s, { port: 0, x: 0, z: 4 })
      earn(preview.game.s, 40, 'Sale')
      draw((window.clock += 33))
    })
    await p.locator('.youLevel').click()
    assert.equal(await p.evaluate(() => preview.panel), 'kit')
    await click('star-swim')
    await click('learn')
    await shot('learned')
    await click('tab-clothes')
    await shot('clothes')
    await click('tab-carried')
    await shot('carried')
    await click('close')
    assert.ok(await p.evaluate(() => preview.game.s.craft.got.includes('swim')))
    await p.reload()
    await p.waitForFunction(() => window.preview && window.draw)
    assert.equal(await p.getAttribute('body', 'data-hud'), 'astrolabe')
    assert.equal(await p.getAttribute('body', 'data-tone'), 'light')
    await click('continue')
    assert.ok(await p.evaluate(() => preview.game.s.craft.got.includes('swim')), kind + ' keeps the skill')
    await p.close()
    console.log(kind, 'complete')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
