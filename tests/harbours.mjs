import { actors } from '../src/factors.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { entries, overseas } from '../src/gazetteer.js'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/harbours' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5260), hmr: false },
  logLevel: 'error',
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 760 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e.stack)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 3) console.error(m.text().slice(-850))
      errors.push(m.text())
    }
  })
  await p.addInitScript((light) => {
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ quality: light ? 'Light' : 'Balanced', music: false, sound: 0 }),
    )
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    window.ms = 0
    window.advance = (n = 1) => {
      for (let j = 0; j < n; j++) draw((ms += 1000 / 60))
    }
  }, phone)
  await p.route('**/api/parley', (r) => r.fulfill({ json: { enabled: false } }))
  await p.goto(server.resolvedUrls.local[0] + '?port=melaka')
  await p.waitForFunction(() => window.preview && window.draw)
  p.setDefaultTimeout(9000)
  await p.evaluate(() => {
    advance(2)
  })
  const shot = async (name) => {
    await p.evaluate(() => advance(2))
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
  }
  const click = async (key) => {
    await p.evaluate((key) => preview.click(key), key)
    await p.waitForTimeout(470)
  }
  await shot('entry')
  assert.equal(await p.evaluate(() => localStorage.getItem('monsoon.v1')), null)
  await click('title')
  await shot('title')
  const press = async (key) => {
    const button = p.locator('[data-a="' + key + '"]:visible').first()
    if (phone) await button.tap()
    else await button.click()
    await p.waitForTimeout(420)
  }
  await press('atlas')
  await shot('begin')
  assert.ok(
    await p
      .locator('.laneBook')
      .evaluate((e) => e.clientWidth > innerWidth * 0.74 && e.scrollWidth <= e.clientWidth + 2),
  )
  await press('traveller-next')
  await press('embark-11')
  await press('start-atlas')
  assert.equal(await p.evaluate(() => preview.game.s.port), 11)
  assert.equal(await p.evaluate(() => preview.game.s.id), 1)
  assert.equal(
    await p.evaluate(() => Object.keys(preview.game.s.bourse.people).length),
    Object.keys(actors).length,
  )
  await shot('batavia')
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(() => window.preview && window.draw)
  await p.evaluate(() => advance(2))

  await press('continue')
  await shot('restored')
  assert.equal(await p.evaluate(() => preview.game.s.port), 11)
  await click('passages')
  await press('destination-10')
  assert.equal(await p.evaluate(() => preview.game.nextPort), 10)
  await shot('atlas')
  await click('close')
  await click('map')
  await shot('map')
  assert.equal(await p.evaluate(() => preview.panel), 'map')
  await click('close')
  await p.evaluate(async () => {
    const { gate } = await import('/src/trade.js')
    const { game } = preview
    game.press('e')
    Object.assign(game.s, gate(11))
    advance()
  })
  if (await p.evaluate(() => preview.panel !== 'passages')) await click('passages')
  await press('destination-10')
  await press('ocean-go')
  await shot('crossing')
  if (await p.evaluate(() => preview.panel === 'crossing')) await click('skipsea')
  await shot('landfall')
  assert.deepEqual(await p.evaluate(() => [preview.game.s.port, preview.game.s.foreignSea]), [-1, 10])
  await p.evaluate(() => {
    preview.game.s.ship.trade.approach = null
  })
  for (const { id, slug } of overseas) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(slug)) continue
    for (const mode of ['quay', 'overview', 'approach', 'street']) {
      const [result, calls, triangles] = await p.evaluate(
        async ([id, mode]) => {
          const { view, game } = preview,
            s = game.s
          const { portPlan } = await import('/src/portPlan.js')
          const plan = portPlan(id)
          const sea = mode === 'approach',
            wide = mode === 'overview' ? 0.84 : 0
          Object.assign(s, {
            port: sea ? -1 : id,
            foreignSea: sea ? id : null,
            goal: 'market',
            x: 0,
            y: sea ? 0 : 1.36,
            z: sea ? -99 : -15,
            yaw: Math.PI,
            heading: Math.PI,
          })
          Object.assign(view, {
            wasMenu: true,
            overview: wide,
            reach: wide,
            pitch: sea ? 0.092 : 0.15,
            zoom: 1,
          })
          if (mode === 'street') Object.assign(s, { x: plan.stops[1].x, z: plan.stops[1].z - 2.3 })
          advance(2)
          await new Promise((r) => setTimeout(r, 100))
          advance(2)
          const { calls, triangles } = view.r.info.render
          return [view.r.domElement.toDataURL('image/jpeg', 0.93).split(',')[1], calls, triangles]
        },
        [id, mode],
      )
      await writeFile(out + '/' + slug + '-' + mode + '.jpg', Buffer.from(result, 'base64'))
      if ((mode === 'overview' && id === 11) || (mode === 'quay' && id === 8))
        await shot(slug + '-play-' + mode)
      console.log(slug, mode, calls, triangles)
      if (phone) assert.ok(calls < 320 && triangles < 215000, slug + ' ' + mode + ' exceeds mobile budget')
    }
    await p.evaluate(() => preview.game.press('e'))
    assert.equal(await p.evaluate(() => preview.panel), 'parley')
    if (id === 10) await shot('dealer')
    await click('close')
    await p.evaluate(() => {
      const g = preview.game
      Object.assign(g.s, { x: 7, z: 7 })
      g.press('e')
    })
    assert.equal(await p.evaluate(() => preview.panel), 'market')
    if (id === 10) {
      await p.waitForTimeout(650)
      await shot('shop')
    }
    if (id === 11) {
      await click('parley')
      assert.equal(await p.evaluate(() => preview.panel), 'parley')
      await click('close')
      if (await p.evaluate(() => preview.panel !== 'market')) await p.evaluate(() => preview.game.press('e'))
    }
    // The pilot and stores at each port cost a fee, so the purse is topped up for the next lot.
    await p.evaluate(() => (preview.game.s.coins = 200))
    await click('load-' + (9 + (id - 3) * 2))
    assert.equal(await p.evaluate(() => preview.game.s.ship.trade.lots.length), 1)
    await click('unpack')
    await click('close')
    await p.evaluate(async (id) => {
      const plan = (await import('/src/portPlan.js')).portPlan(id)
      const { game: g } = preview
      Object.assign(g.s, { x: plan.stops[3].x, z: plan.stops[3].z })
      g.press('e')
    }, id)
    assert.equal(await p.evaluate(() => preview.panel), 'portVisit')
    await click('port-aid')
    assert.ok(await p.evaluate(() => preview.game.s.ship.trade.guide[preview.game.s.port]))
    await click('close')
    if (id === 10) {
      for (const k of ['bag', 'map', 'orders', 'yard', 'pause']) {
        await click(k)
        await p.evaluate(() => advance(2))
        assert.equal(await p.evaluate(() => preview.panel), k)
        await click('close')
      }
    }
  }
  await p.evaluate(() => {
    const { game, view } = preview
    Object.assign(game.s, { port: 1, x: -50, y: 1.24, z: 954, yaw: 0, heading: 0, goal: 'market' })
    Object.assign(view, { wasMenu: true, overview: 0.76, reach: 0.76 })
    advance(3)
  })
  await shot('return-goa')
  if (!process.env.ONLY) {
    for (const { id, slug } of entries) {
      await p.evaluate((id) => {
        preview.click('title')
        advance()
        preview.click('atlas')
        preview.click('embark-' + id)
        preview.click('start-atlas')
        advance(3)
      }, id)
      assert.equal(await p.evaluate(() => preview.game.s.port), id)
      if (id < 3) {
        await shot(slug + '-entry')
        await p.evaluate(() => {
          const v = preview.view
          v.reach = v.overview = 0.72
          v.wasMenu = true
          advance(3)
        })
        await shot(slug + '-overview')
      }
      const report = await p.evaluate(async () => {
        const s = preview.game.s
        const { allPorts } = await import('/src/coasts.js')
        const total = Object.values(s.bourse.stones).filter((q) => q.owner === 'you').length
        Object.assign(s, allPorts[s.port].market)
        preview.game.press('e')
        const report = [total, preview.panel]
        preview.click('close')
        return report
      })
      assert.deepEqual(report, [1, 'market'], slug)
    }
    console.log('All twelve starts have their own market and one personal specimen.')
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
