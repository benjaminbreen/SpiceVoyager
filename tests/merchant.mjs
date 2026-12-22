import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const phone = process.argv.includes('--phone')
const out = 'playtests/' + (phone ? 'market-phone' : 'market')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5286, hmr: false },
  logLevel: 'error',
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await browser.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, isMobile: true, deviceScaleFactor: 2, hasTouch: true }
      : { viewport: { width: 1260, height: 740 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 3) console.log(m.text().slice(-700))
      errors.push(m.text().slice(-120))
    }
  })
  p.setDefaultTimeout(16000)
  await p.addInitScript((phone) => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ sound: 0, quality: phone ? 'Light' : 'Balanced' }),
    )
    window.clock = 0
  }, phone)
  const shot = async (name) => {
    await p.evaluate(() => draw((window.clock += 33)))
    await p.waitForTimeout(230)
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 91 })
  }
  const click = async (action) => {
    const item = p.locator('[data-a="' + action + '"]:visible').first()
    if (phone) await item.tap()
    else await item.click()
  }
  const setup = async () => {
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(async () => {
      window.pilot = (await import('/tests/tradePilot.js')).runPilot
      draw(0)
    })
  }
  await p.goto(server.resolvedUrls.local[0])
  await setup()
  await shot('title')
  await click('trader')
  await shot('opening')
  const travel = async (leg, target) => {
    const r = await p.evaluate(
      ({ leg, target }) => {
        const g = preview.game,
          s = g.s
        for (let j = 0; j < 2700; j++) {
          const op = pilot(g, leg)
          if (typeof op === 'string') return op
          if (s.port < 0 && g.speed > 5 && !g.cool) g.press(' ')
          g.tick(1 / 60, op)
          if (target === 'approach' && s.ship.trade.approach?.marks === 1) return target
          if (target === 'outside' && Math.abs(s.z - [0, 945, -1125][s.ship.from]) > 74) return target
          if (preview.panel) return preview.panel
        }
        return [s.x, s.z, s.goal, s.port, g.action]
      },
      { leg, target },
    )
    console.log('Pilot', leg, r)
    assert.equal(r, target)
  }
  for (let i = 0; i < 2; i++) {
    await click('load-' + i * 2)
    await click('load-' + (i * 2 + 1))
    await click('depart')
    await travel('out', 'board')
    if (phone) await p.tap('[data-k=e]')
    else await p.keyboard.press('e')
    await travel('out', 'outside')
    await shot('ocean' + i)
    await travel('out', 'passages')
    await click('destination-' + (1 - i))
    await click('mode-' + (1 - i))
    await shot('passages' + i)
    await click('ocean-go')
    await p.evaluate(() => {
      for (let j = 0; j < 13; j++) draw((window.clock += 100))
    })
    await shot('watch' + i)
    if (!i) {
      await click('skipsea')
      await shot('incident')
      await p.reload()
      await setup()
      await click('trader')
      assert.equal(await p.evaluate(() => preview.panel), 'crossing')
      await click('risk-race')
    }
    if (i && !phone)
      await p.evaluate(() => {
        // The middle watch stops for the star until you take it or leave it to the pilot.
        for (let j = 0; j < 160 && preview.panel === 'crossing'; j++) {
          draw((window.clock += 100))
          if (preview.game.sight) document.querySelector('.sightSkip').click()
        }
      })
    else await click('skipsea')
    await shot('landfall' + i)
    await travel('in', 'approach')
    await shot('channel' + i)
    await travel('in', 'land')
    if (phone) await p.tap('[data-k=e]')
    else await p.keyboard.press('e')
    await shot('pier' + i)
    await travel('in', 'trade')
    if (phone) await p.tap('[data-k=e]')
    else await p.keyboard.press('e')
    await shot('bid' + i)
    await click('unload')
    await shot('settled' + i)
  }
  const result = await p.evaluate(() => ({
    coins: preview.game.s.coins,
    trips: preview.game.s.ship.trade.lifetime,
    profit: preview.game.s.ship.trade.profit,
    main: localStorage.getItem('monsoon.v1'),
  }))
  console.log(result)
  assert.ok(result.coins > 96 && result.profit > 0 && result.trips === 1 && result.main === null)
  await click('close')
  await p.evaluate(() => preview.click('map'))
  await shot('chart')
  await click('close')
  // Inspect every settlement from its footpath after the two ordinary sailing legs.
  await p.evaluate(async () => {
    window.stops = (await import('/src/trade.js')).outposts.flat()
  })
  for (let j = 0; j < 6; j++) {
    await p.evaluate((j) => {
      const q = stops[j],
        s = preview.game.s
      Object.assign(s, { x: q.x, z: q.z + 3.45, port: q.i, y: 1.34, yaw: 0, heading: 0 })
      document.getElementById('area').style.opacity = 0
      document.getElementById('msg').style.opacity = 0
      s.goal = 'anchorage'
      s.ship.trade.stop = q.j + 1
      preview.view.wasMenu = true
    }, j)
    await shot('call' + j)
    if (j === 0) {
      await p.evaluate(() => preview.game.press('e'))
      await click('dive-camp')
      await shot('dive')
      await p.evaluate(async () => {
        const { closestShell } = await import('/src/work.js')
        const g = preview.game
        for (let n = 0; n < 1200 && g.dive.count < 5; n++) {
          const d = g.dive,
            b = closestShell(d)
          d.yaw = Math.atan2(b.x - d.x, d.z - b.z)
          g.tick(1 / 60, { x: 0, z: 1 })
        }
        g.press('r')
        g.press('e')
      })
      await click('collect-call')
      assert.equal(await p.evaluate(() => preview.game.s.ship.trade.guide[0]), true)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
