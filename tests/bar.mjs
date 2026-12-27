import { actors } from '../src/factors.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { entries, overseas } from '../src/gazetteer.js'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/bar' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5297, hmr: false },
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
  await p.goto(server.resolvedUrls.local[0] + '?port=madras&stall=0')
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
  const press = async (key) => {
    const b = p.locator('[data-a="' + key + '"]:visible').first()
    if (phone) await b.tap()
    else await b.click()
    await p.waitForTimeout(340)
  }
  const key = async (k) => {
    if (phone)
      await p
        .locator('#pads [data-k="' + k + '"]:visible')
        .first()
        .tap()
    else await p.keyboard.press(k)
    await p.evaluate(() => advance(2))
    await p.waitForTimeout(415)
  }
  await p.evaluate(async () => {
    const { walkTo, steer } = await import('/tests/tradePilot.js')
    const { gate, approachMark } = await import('/src/trade.js')
    const { allPorts, regionOf } = await import('/src/coasts.js')
    window.sail = (stage) => {
      const { game: g } = preview,
        s = g.s
      const p = allPorts[regionOf(s)]
      for (let j = 0; j < 3400; j++) {
        if (stage === g.action?.[1] || stage === preview.panel || (stage === 'cast' && s.z >= -148)) break
        if (preview.panel) break
        const dir =
          stage === 'market'
            ? walkTo(s, s.z < 2 ? { x: 0, z: 4 } : p.market)
            : stage === 'launch'
              ? walkTo(s, Math.abs(s.x) > 0.32 ? { x: 0, z: 3 } : p.dock)
              : steer(
                  s,
                  stage === 'crossing' ? gate(regionOf(s)) : (approachMark(s.ship.trade.approach) ?? p.dock),
                )
        g.tick(1 / 60, dir)
      }
      advance(2)
      return { stage, port: s.port, pos: [s.x, s.z], now: preview.panel || g.action?.[1], cash: s.coins }
    }
  })
  const play = async (stage) => {
    const f = await p.evaluate((stage) => sail(stage), stage)
    console.log(f)
    if (stage !== 'cast' && stage !== f.now) {
      await shot('miss-' + stage)
      throw Error(stage + ' stalled')
    }
    await p.waitForTimeout(355)
  }
  // A first voyage gets a kind tide at Aceh. This one needs the bar in the way.
  await p.evaluate(() => delete preview.game.s.novice)
  await key('e')
  await shot('01-market')
  await press('book-carry-9')
  await press('load-20')
  await press('load-20')
  await shot('02-loaded')
  await press('depart')
  await shot('03-chart')
  await press('ocean-go')
  await play('launch')
  await key('e')
  await play('crossing')
  await press('skipsea')
  await play('cast')
  await key('r')
  assert.ok(await p.evaluate(() => preview.game.s.ship.trade.approach.cast))
  await shot('04-river')
  await play('sandbar')
  await key('e')
  await shot('05-crews')
  await press('bar-boats')
  await shot('05a-transfer')
  await play('arrival')
  await key('e')
  await play('market')
  await key('e')
  const race = await p.evaluate(() => {
    const a = preview.game.s.ship.trade.arrival
    return { elapsed: a.elapsed, rival: a.rival.eta, sold: a.rival.sold ?? false }
  })
  console.log('Race at the scales', race)
  await shot('06-bids')
  assert.ok(!race.sold && race.rival - race.elapsed >= 5, 'Leave time to find the scales after landing')
  await press('unload')
  assert.deepEqual(await p.evaluate(() => preview.game.s.ship.trade.lots.map((l) => l.id)), [1])
  await press('book-sell-1')
  // Both sales, the cargo, duty, passage and landing boats must reconcile.
  const landed = await p.evaluate(() => ({
    silver: preview.game.s.coins,
    profit: preview.game.s.ship.trade.cleared.legProfit,
  }))
  assert.equal(landed.profit, landed.silver - 96)
  assert.ok(landed.profit > 0)
  await press('load-22')
  await press('book-rub-4')
  await shot('07-resin')
  await press('book-witness-4')
  // The outgoing delivery opens a share in Nur's pepper. Play the two
  // return arrangements through the same buttons as the player.
  assert.ok(await p.locator('[data-a="book-share-8"]').count())
  await press(phone ? 'book-share-8' : 'book-carry-8')
  if (phone) {
    assert.equal(await p.evaluate(() => preview.game.s.ship.trade.lots.at(-1).owner), 'Nur')
    const short = await p.evaluate(
      async () => !(await import('/src/trade.js')).schedule(preview.game.s, 8, false).ok,
    )
    if (short) await press('provision')
    await shot('07a-parcel')
  }
  await press('depart')
  await press('ocean-go')
  await play('launch')
  await key('e')
  await play('crossing')
  await press('skipsea')
  await play('arrival')
  await key('e')
  await play('market')
  await key('e')
  await press('book-sell-5')
  const split = await p.evaluate(() => preview.game.s.ship.trade.cleared.lines[0].share)
  assert.equal(!!split, phone)
  await press('book-sell-4')
  await shot('08-return')
  assert.equal(await p.evaluate(() => preview.game.s.ship.trade.lifetime), 1)
  // Trying a fitting shows it on the ship and costs nothing until it is bought.
  await press('ship')
  const purse = await p.evaluate(() => (preview.game.s.coins += 60))
  await press('outfit-rig-handy')
  await shot('09-try')
  assert.equal(await p.evaluate(() => preview.game.s.coins), purse)
  assert.match(await p.locator('.shipStats').innerText(), /Turning\s+\+27%/)
  await press('refit')
  await shot('09-refit')
  assert.equal(await p.evaluate(() => preview.game.s.coins), purse - 38)
  assert.equal(await p.evaluate(() => preview.game.s.ship.trade.rig), 'handy')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
