// The canvas counters measure UI work independently of GPU speed.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'playtests/local-map'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5298, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  for (const [kind, width, height, touch] of [
    ['desktop', 1340, 850, false],
    ['astrolabe', 1340, 850, false],
    ['wide', 844, 390, true],
    ['portrait', 390, 844, true],
    ['compact', 960, 620, false],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch })
    p.setDefaultTimeout(13000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(
      ({ kind }) => {
        const raf = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
        window.ms = 0
        window.step = (n = 1) => {
          while (n--) draw((ms += 1000 / 60))
        }
        if (!localStorage.getItem('monsoon.settings'))
          localStorage.setItem(
            'monsoon.settings',
            JSON.stringify({
              layout: kind === 'astrolabe' ? 'astrolabe' : 'helm',
              helmFirst: 1,
              astrolabeFirst: 1,
              localMap: false,
              quality: 'Light',
              tone: kind === 'desktop' ? 'dark' : 'light',
              music: false,
              sound: 0,
            }),
          )
      },
      { kind },
    )
    await p.goto(
      server.resolvedUrls.local[0] +
        (kind === 'compact'
          ? '?port=mannar'
          : '?port=' + (kind === 'desktop' ? 'aceh' : 'madras') + '&stall=0'),
    )
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(async () => {
      step(3)
      await document.fonts.ready
    })
    if (kind === 'desktop' || kind === 'astrolabe') {
      const stats = await p.evaluate(async () => {
        const { drawChart } = await import('/src/chart.js')
        const { Game } = await import('/src/game.js'),
          { newRun } = await import('/src/world.js')
        const { allPorts } = await import('/src/coasts.js')
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 300
        const times = []
        for (const port of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
          const s = new Game({
            ...newRun(0, 1679),
            ...allPorts[port].market,
            port,
            goal: 'market',
          }).s
          const t = performance.now()
          drawChart(canvas, s)
          times.push(+(performance.now() - t).toFixed(1))
        }
        const { view } = preview,
          c = document.querySelector('#compass').getContext('2d'),
          clear = c.clearRect.bind(c),
          render = view.render
        let draws = 0
        c.clearRect = (...args) => {
          draws++
          return clear(...args)
        }
        view.render = () => {}
        step(2)
        draws = 0
        const t = performance.now()
        step(120)
        const idle = draws,
          ms = performance.now() - t
        draws = 0
        const s = preview.game.s
        for (let i = 0; i < 120; i++) {
          s.yaw += 0.015
          step()
        }
        s.yaw -= 1.8
        c.clearRect = clear
        view.render = render
        step(3)
        return { firstMapMs: times, idleDraws: idle, idleMs: ms, turnDraws: draws }
      })
      console.log(stats)
      assert.ok(stats.idleDraws <= 5)
      assert.ok(stats.turnDraws >= 40 && stats.turnDraws <= 61)
    }
    if (kind === 'astrolabe') {
      await p.close()
      continue
    }
    await p.waitForTimeout(330)
    await p.screenshot({ path: dir + '/' + kind + '.jpg', quality: 92 })
    const geometry = await p.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect().toJSON()
      const map = box('#compass')
      const clashes = ['#hint span', '#stick', '#run', '.landDetails', '.landName strong'].filter((sel) => {
        const node = document.querySelector(sel)
        if (!node || !node.offsetWidth) return false
        const b = box(sel)
        return b.left < map.right && b.right > map.left && b.top < map.bottom && b.bottom > map.top
      })
      const day = box('.landName small'),
        art = box('.landName button'),
        name = box('.landName strong')
      return { clashes, map, day, art, name }
    })
    const { clashes, map, day, art, name } = geometry
    assert.ok(
      map.width > 70 &&
        Math.abs(map.width - map.height) < 1 &&
        map.left >= 0 &&
        map.right < width / 2 &&
        map.bottom <= height &&
        map.bottom > height / 2,
      kind + ' minimap',
    )
    assert.deepEqual(clashes, [], kind + ' map overlaps ' + clashes)
    assert.ok(art.right <= day.left && day.top >= name.bottom - 1, kind + ' drawing and day')
    const press = (selector) => (touch ? p.tap(selector) : p.click(selector))
    await press('.landName button')
    assert.equal(await p.evaluate(() => preview.view.reach), 1, kind + ' lookout')
    await press('.landName button')
    assert.equal(await p.evaluate(() => preview.view.reach), 0)
    await press('#compass')
    assert.equal(await p.evaluate(() => preview.panel), 'map')
    if (kind === 'desktop') {
      const calls = await p.evaluate(() => {
        const { view } = preview,
          draw = view.render
        let n = 0
        view.render = function (...args) {
          n++
          return draw.apply(view, args)
        }
        step(12)
        const paused = n
        preview.click('close')
        step(2)
        view.render = draw
        return { paused, resumed: n - paused }
      })
      assert.deepEqual(calls, { paused: 1, resumed: 2 })
      await p.evaluate(() => preview.click('settings'))
      const setting = p.locator('[data-field="localMap"]')
      assert.ok(await setting.isChecked())
      await setting.uncheck()
      await p.evaluate(() => {
        preview.click('close')
        step()
      })
      assert.ok(await p.isHidden('#compass'))
      await p.reload()
      await p.waitForFunction(() => window.preview && window.draw)
      await p.evaluate(() => step(3))
      assert.ok(await p.isHidden('#compass'))
    }
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
