import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
const dir = 'playtests/tideclock'
await mkdir(dir, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-hours',
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1', port: 5547, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const layout of ['helm', 'astrolabe']) {
    const phone = layout === 'helm'
    const p = await browser.newPage(
      phone
        ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
        : { viewport: { width: 1280, height: 720 } },
    )
    const errors = []
    p.on('pageerror', (e) => errors.push(e.stack))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-360))
    })
    await p.route('**/api/parley**', (r) => r.fulfill({ json: { enabled: false } }))
    await p.addInitScript(
      ({ layout, phone }) => {
        localStorage.setItem(
          'monsoon.settings',
          JSON.stringify({
            quality: phone ? 'Light' : 'Balanced',
            layout,
            astrolabeFirst: true,
            music: false,
            sound: 0,
          }),
        )
        const raf = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
        let now = 0
        window.advance = () => {
          for (let i = 0; i < 3; i++) draw((now += 1000 / 60))
        }
      },
      { layout, phone },
    )
    await p.goto(server.resolvedUrls.local[0] + '?port=muscat', { timeout: 90000 })
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(() => {
      advance()
      const { game } = preview,
        s = game.s
      Object.assign(s, { x: 7, z: 7, coins: 100 })
      s.ship.food = 25
      s.ship.water = 50
      advance()
      game.press('e')
      if (game.counter) game.counter.clock = 1.2
      preview.view.staging = 1
      advance()
    })
    const read = async (name) => {
      await p.waitForTimeout(450)
      await p.evaluate(() => advance())
      await p.screenshot({ path: dir + '/' + layout + '-' + name + '.jpg', quality: 91 })
      const data = await p.evaluate(() => {
        const panel = document.querySelector('.quayLedger')
        if (!panel) throw Error('Missing market hours in ' + preview.panel)
        const { s } = preview.game
        return {
          hud: document.body.dataset.hud,
          text: panel.innerText,
          overflow: panel.scrollWidth - panel.clientWidth,
          coins: s.coins,
          food: s.ship.food,
        }
      })
      console.log(layout, name, JSON.stringify(data))
      assert.equal(data.hud, layout)
      assert.ok(data.overflow <= 2)
      return data
    }
    const act = async (a) => {
      const b = p.locator('[data-a="' + a + '"]:visible').first()
      if (phone) await b.tap()
      else await b.click()
    }
    assert.match((await read('open')).text, /3 lots · 16 silver/i)
    await act('wait-quay')
    assert.match((await read('delivery')).text, /5 lots · 13 silver/i)
    await act('load-16')
    const result = await read('purchase')
    assert.equal(result.coins, 87)
    assert.match(result.text, /4 lots · 14 silver/i)
    await act('wait-quay')
    await read('stores')
    await act('basket')
    assert.equal((await read('meal')).food, 53)
    await act('wait-quay')
    await act('wait-quay')
    const a = await read('loading')
    assert.match(a.text, /1 aboard/i)
    assert.equal(a.coins, 85)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
  await server.close()
}
