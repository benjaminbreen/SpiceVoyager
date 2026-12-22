// Helm interface: settings, sea instruments and feedback, at four screen sizes.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = 'playtests/helm'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5298, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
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
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    })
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
            layout: 'windrose',
            tone: 'dark',
          }),
        )
      window.clock = 0
    })
    await p.route('**/api/parley', (r) =>
      r.fulfill({ json: { enabled: true, model: 'test', locked: false } }),
    )
    const step = (n = 1) =>
      p.evaluate(async (n) => {
        for (let i = 0; i < n; i++) draw((window.clock += 33))
        await document.fonts.ready
      }, n)
    const shot = async (key, wait = 525) => {
      await step()
      await p.waitForTimeout(wait)
      await p.screenshot({
        path: dir + '/' + kind + '-' + key + '.jpg',
        quality: 92,
      })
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
    const click = (op) =>
      p
        .locator('[data-a="' + op + '"]:visible')
        .first()
        .click()
    const body = () => p.evaluate(() => ({ ...document.body.dataset }))
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('monsoon.settings')))
    const shown = (sel) =>
      p.evaluate((sel) => {
        const el = document.querySelector(sel)
        return !!el && el.checkVisibility({ visibilityProperty: true })
      }, sel)
    // Put the swell on a crest, as the game tests it, then press Space.
    const ride = () =>
      p.evaluate(() => {
        const g = preview.game,
          s = g.s
        g.speed = 8
        g.cool = 0
        for (let i = 0; i < 400; i++) {
          s.time += 0.02
          if ((1 + Math.cos((s.x * 0.8 + s.z * 0.6) * 0.69 - s.time * 1.68 - Math.PI * 0.5)) * 0.5 > 0.9)
            break
        }
        g.press(' ')
      })

    await p.goto(server.resolvedUrls.local[0])
    await p.waitForFunction(() => window.preview && window.draw)

    // Settings: a fourth interface with its own options.
    await click('settings')
    assert.equal(await p.locator('.chooseLayout .settingChoice').count(), 4)
    assert.equal(await shown('.hxOptions'), false)
    await click('layout-helm')
    assert.deepEqual(await body(), {
      layout: 'windrose',
      hud: 'helm',
      gauge: 'dials',
      face: 'rutter',
      fx: 'lively',
      tone: 'dark',
      theme: 'windrose',
    })
    assert.equal(await shown('.hxOptions'), true)
    assert.equal((await saved()).layout, 'helm')
    await p.waitForTimeout(1700)
    await shot('settings')
    await click('helm-gauge-bars')
    await click('helm-face-signal')
    await click('helm-feedback-calm')
    assert.deepEqual(
      await p.evaluate(() =>
        Array.from(document.querySelectorAll('.hxSeg [aria-pressed="true"]'), (b) => b.dataset.a),
      ),
      ['helm-gauge-bars', 'helm-feedback-calm', 'helm-face-signal'],
    )
    const kept = await saved()
    assert.deepEqual([kept.gauge, kept.face, kept.feedback], ['bars', 'signal', 'calm'])
    assert.equal((await body()).gauge, 'bars')
    await p.waitForTimeout(1700)
    await shot('settingsBars')
    await click('helm-face-rutter')
    await click('helm-feedback-lively')
    await click('close')
    await shot('cover')

    // Ashore: notices become ribbons and the place announces itself.
    await click('atlas')
    await click('start-atlas')
    await step(20)
    assert.equal(await shown('.hxLand'), true)
    assert.equal(await shown('.hxSea'), false)
    await shot('landfall', 700)
    await p.evaluate(() => preview.game.notice('Return to your ship for ocean passages'))
    await step(2)
    assert.equal(await p.locator('.hxRibbon').first().textContent(), 'Return to your ship for ocean passages')
    assert.equal(await shown('#msg'), false)
    await p.evaluate(() => (preview.game.s.coins += 25))
    await step(2)
    assert.equal(await p.locator('.hxChip').count(), 1)
    await shot('ashore', 300)
    await p.waitForTimeout(1500)
    await step(2)
    assert.match(await p.locator('.landName .coinMark').textContent(), /121 silver/)

    // At sea: the stock cluster gives way to the shelf, the crest meter and the vane.
    await p.evaluate(async () => {
      const { squalls } = await import('/src/squalls.js')
      const s = preview.game.s
      Object.assign(s, { port: -1, z: 85, x: 20 })
      // Squalls are places. Start under a clear sky so the vane reads the breeze.
      Object.assign(s, { seed: 27, wind: 0.9 })
      for (let n = 0; n < 600 && squalls(s).some((c) => c.d < 300); n++) s.time += 1
      preview.click('pause')
      preview.click('close')
    })
    await step(60)
    assert.equal(await shown('.hxSea'), true)
    assert.equal(await shown('#status .bridge'), false)
    assert.equal(await shown('#tools'), false)
    const stores = () =>
      p.evaluate(() =>
        Array.from(document.querySelectorAll('.hxSea .hxGauge'), (g) => [
          g.dataset.k,
          g.querySelector('b span').textContent,
          g.dataset.level,
        ]),
      )
    assert.deepEqual(await stores(), [
      ['water', '100', 'ok'],
      ['food', '100', 'ok'],
      ['hull', '100', 'ok'],
    ])
    assert.equal(await shown('.hxBar'), true)
    assert.equal(await shown('.hxRing'), false)
    assert.match(await p.locator('.hxVane strong').textContent(), /wind$/i)
    await p.waitForTimeout(2800)
    await shot('sea')

    await ride()
    await step(3)
    assert.match(await p.locator('.hxSplat .word').textContent(), /^Crest ×1/)
    assert.equal(await p.locator('.hxChain').textContent(), '×1')
    assert.equal(await p.locator('.hxSwell').getAttribute('data-s'), 'cool')
    await shot('crest', 420)

    await p.evaluate(() => (preview.game.s.ship.hull -= 14))
    await step(3)
    await p.waitForTimeout(800)
    assert.equal((await stores())[2][1], '86')
    assert.equal(await p.locator('.hxGauge[data-k=hull] .hxDelta').textContent(), '−14')
    await p.evaluate(() => (preview.game.s.ship.water = 19))
    await step(3)
    assert.equal((await stores())[0][2], 'crit')
    assert.match(await p.locator('.hxRibbon.warn').first().textContent(), /^Water is low/)
    await shot('low', 700)

    // Dials are the same gauges drawn another way. The switch needs no reload.
    await p.evaluate(() => preview.click('helm-gauge-dials'))
    await step(2)
    assert.equal(await shown('.hxRing'), true)
    assert.equal(await shown('.hxBar'), false)
    await p.evaluate(() => (preview.game.s.ship.water = 100))
    await p.locator('.hxTrim').click()
    await step(3)
    assert.equal(await p.evaluate(() => preview.game.s.ship.mode), 1)
    assert.equal(await p.locator('.hxTrim span').textContent(), 'Reefed')
    assert.equal(await p.locator('.hxSwell').getAttribute('data-s'), 'cool')
    await shot('dials', 900)

    // Calm feedback keeps notices and drops the seal.
    await p.evaluate(() => {
      preview.game.s.ship.mode = 0
      preview.click('helm-feedback-calm')
    })
    await p.waitForTimeout(1700)
    await ride()
    await step(3)
    assert.equal(await p.locator('.hxSplat').count(), 0)
    assert.match(await p.locator('.hxRibbon').last().textContent(), /^Caught the crest/)

    // The other interfaces are untouched.
    await p.evaluate(() => preview.click('layout-windrose'))
    await p.evaluate(() => preview.click('close'))
    await step(3)
    assert.deepEqual(await body(), {
      layout: 'windrose',
      tone: 'dark',
      theme: 'windrose',
    })
    assert.equal(await shown('.helmHUD'), false)
    assert.equal(await shown('#status .bridge'), true)
    assert.equal(await shown('#tools .wind'), true)
    await shot('windrose')
    await p.evaluate(() => preview.click('layout-classic'))
    await p.evaluate(() => preview.click('close'))
    await step(3)
    assert.equal((await body()).layout, 'classic')
    assert.equal(await shown('.helmHUD'), false)
    await p.evaluate(() => preview.click('layout-helm'))
    await p.evaluate(() => preview.click('close'))
    await step(3)
    assert.equal(await shown('.hxSea'), true)
    assert.equal((await body()).fx, 'calm')
    await p.close()
  }
} finally {
  await browser.close()
  await server.close()
}
assert.deepEqual(errors, [])
console.log('helm ok')
