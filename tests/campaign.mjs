// One pass through the game in a real browser: start from the title, deal
// with a merchant, pay duty, land a cargo unseen, buy from an inland workshop
// and meet the robbers on the road. `--phone` runs it at a phone's size.
// Any page error fails the run. Pictures go to playtests/campaign.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'

const phone = process.argv.includes('--phone')
const out = 'playtests/campaign' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5311, hmr: false },
  logLevel: 'error',
})
await server.listen()
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 760 } },
  )
  const errors = []
  p.on('pageerror', (e) => errors.push(e.stack ?? e.message))
  p.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()))
  await p.addInitScript((light) => {
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ quality: light ? 'Light' : 'Balanced', music: false, sound: 0 }),
    )
    // Drive the frame loop by hand so the run does not depend on the clock.
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    window.ms = 0
    window.advance = (n = 1) => {
      for (let j = 0; j < n; j++) window.draw((window.ms += 1000 / 60))
    }
  }, phone)
  await p.route('**/api/parley', (r) => r.fulfill({ json: { enabled: false } }))
  p.setDefaultTimeout(12000)
  const open = async (query) => {
    await p.goto(base + query)
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(() => window.advance(3))
  }
  const click = (key) => p.evaluate((key) => window.preview.click(key), key)
  const text = () => p.evaluate(() => document.querySelector('#overlay').innerText)
  const state = (f) => p.evaluate(f)
  const shot = async (name) => {
    await p.evaluate(() => window.advance(2))
    // Panels fade in on the real clock.
    await p.waitForTimeout(500)
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 85 })
  }

  // From the title to a first purchase.
  await open('')
  await shot('01-title')
  // Enter on the title opens the chart of ports.
  await p.keyboard.press('Enter')
  assert.equal(await state(() => window.preview.panel), 'atlas')
  await click('start-atlas')
  await p.evaluate(() => window.advance(30))
  assert.equal(await state(() => window.preview.game.s.coins), 96)
  assert.ok(await state(() => window.preview.game.s.port >= 0))
  await shot('02-ashore')
  // Walked to the merchant's stall.
  await state(async () => {
    const { portPlan } = await import('/src/portPlan.js')
    const s = window.preview.game.s
    const q = portPlan(s.port).stops[0]
    Object.assign(s, { x: q.x, z: q.z - 2.3, yaw: Math.PI, heading: Math.PI })
  })
  await p.evaluate(() => window.advance(10))
  assert.equal(await state(() => window.preview.game.action?.[1]), 'market')
  // The pause menu's pages and the ship have something on them.
  for (const [key, words] of [
    ['help', /merchant with one small ship/],
    ['sources', /fictional/],
    ['ship', /Coastal rig/],
  ]) {
    await click(key)
    assert.match(await text(), words, key)
    await click('close')
  }
  await click('market')
  const market = await text()
  assert.match(market, /Buy for /)
  assert.match(market, /^Carry$/m)
  await shot('03-merchant')
  const buy = await p.locator('[data-a^="load-"]').first().getAttribute('data-a')
  await click(buy)
  assert.equal(await state(() => window.preview.game.s.ship.trade.lots.length), 1)
  assert.ok((await state(() => window.preview.game.s.coins)) < 96)
  await click('close')
  await p.evaluate(() => window.advance(120))

  // A cargo from Madras landed at Aceh: duty, then the other way.
  await open('?port=aceh&stall=0')
  await state(() => {
    const t = window.preview.game.s.ship.trade
    t.lots.push({ key: 20, cost: 30, owed: 0, from: 8, id: 91, sailed: true })
    t.lots.push({ key: 19, cost: 22, owed: 0, from: 8, id: 92, sailed: true })
  })
  await click('market')
  const sale = await text()
  assert.match(sale, /less \d+ duty/)
  // The rate is in a fold under the goods.
  assert.doesNotMatch(sale, /in every hundred/)
  await state(() =>
    [...document.querySelectorAll('#overlay summary')].find((e) => /^Duty/.test(e.textContent)).click(),
  )
  assert.match(await text(), /takes 6 in every hundred as duty/)
  await shot('04-duty')

  // The same merchant in conversation, and a single piece to examine. Nothing is sent.
  await click('parley')
  await p.evaluate(() => window.advance(20))
  assert.equal(await state(() => window.preview.panel), 'parley')
  assert.match(await text(), /Nur/)
  const page = (name) => p.evaluate((n) => document.querySelector('[data-p="' + n + '"]').click(), name)
  await page('inspect')
  await p.evaluate(() => window.advance(20))
  assert.match(await text(), /Bezoar/)
  // The piece is shown solid, and weighing it puts it on the balance.
  const solid = () =>
    p.evaluate(() => {
      const c = document.querySelector('.pieceStand canvas')
      return c ? [c.width, c.height, c.clientWidth] : null
    })
  await p.waitForTimeout(600)
  const stand = await solid()
  assert.ok(stand && stand[0] === stand[1] && stand[2] >= 100, 'the solid piece is on the page: ' + stand)
  await shot('04a-piece')
  // The page says what the piece comes to and what it fetches here, and every
  // trial is a button in view, large enough for a finger.
  const assay = () =>
    p.evaluate(() => {
      const area = document.querySelector('.stage .scroll').getBoundingClientRect()
      return {
        head: document.querySelector('.assay .verdict strong')?.textContent,
        price: document.querySelector('.assay .worth strong')?.textContent,
        trials: [...document.querySelectorAll('.assay button.trial')].map((b) => {
          const r = b.getBoundingClientRect()
          return [b.dataset.p, r.height >= 44, r.bottom <= area.bottom + 1]
        }),
        found: [...document.querySelectorAll('.assay .trial.done p')].map((e) => e.textContent),
      }
    })
  const untried = await assay()
  assert.equal(untried.head, 'Unproved')
  assert.match(untried.price, /^\d+silver$/)
  assert.deepEqual(
    untried.trials,
    ['weigh', 'blow', 'steep', 'iron'].map((k) => [k, true, true]),
  )
  await page('weigh')
  await p.waitForTimeout(3800)
  // The trial that was made is now its finding, and the others are still offered.
  const weighed = await assay()
  assert.match(weighed.found[0], /on the balance/)
  assert.deepEqual(
    weighed.trials.map((t) => t[0]),
    ['blow', 'steep', 'iron'],
  )
  assert.match(await text(), /on the balance/)
  assert.ok(await solid(), 'the solid piece is still on the page after a trial')
  await shot('04b-weighed')
  await page('leave')
  await p.evaluate(() => window.advance(20))
  await click('market')
  const coins = await state(() => window.preview.game.s.coins)
  await click('close')
  // Back to sea, and down the coast to a beach the officer cannot see so well.
  await state(async () => {
    const { anchorage } = await import('/src/anchor.js')
    const { waterline } = await import('/src/smallboats.js')
    const g = window.preview.game,
      s = g.s
    let z = 40
    while (waterline(9, 88, z) > -3.4) z -= 0.5
    Object.assign(s, { port: -1, foreignSea: 9, y: 0, x: 88, z, heading: 0, yaw: 0 })
    for (let n = 0; n < 60 && !anchorage(s); n++) s.z -= 1
    g.press('e')
  })
  await p.waitForTimeout(300)
  assert.equal(await state(() => window.preview.panel), 'anchor')
  assert.match(await text(), /paces from the customs house/)
  await shot('04c-anchor')
  await click('anchor-cargo')
  await p.evaluate(() => window.advance(30))
  await shot('04d-boat')
  await state(() => {
    const g = window.preview.game,
      s = g.s
    for (let f = 0; f < 1800 && g.action?.[1] !== 'beachTender'; f++) {
      s.heading = Math.atan2(s.skiff.beach.x - s.x, s.z - s.skiff.beach.z)
      g.tick(1 / 60, { x: 0, z: 0.55 })
    }
    g.press('e')
  })
  await p.evaluate(() => window.advance(4))
  await shot('04e-ashore')
  const landed = await state(() => ({
    customs: !!window.preview.game.s.customs,
    alarm: !!window.preview.game.s.alarm,
    panel: window.preview.panel,
  }))
  assert.ok(landed.customs)
  if (landed.alarm) {
    // Seen: stand still and be fined.
    await p.evaluate(() => window.advance(600))
    assert.equal(await state(() => window.preview.game.s.alarm), null)
    assert.ok((await state(() => window.preview.game.s.coins)) < coins)
    await shot('05-fined')
  }
  await state(async () => {
    const { allPorts } = await import('/src/coasts.js')
    Object.assign(window.preview.game.s, allPorts[9].market, { y: 1.36 })
  })
  await click('market')
  assert.match(await text(), /came ashore unseen/)
  await click('unload')
  assert.equal(await state(() => window.preview.game.s.ship.trade.cleared.duty), 0)
  await click('close')

  // An inland workshop at Surat, and the road back.
  await open('?port=surat&visit=5')
  const road = await state(async () => {
    const R = await import('/src/road.js')
    const g = window.preview.game,
      s = g.s
    while (!R.robbersOut(s)) s.ship.trade.legs++
    s.room = { id: 5, x: 0, z: 1.85, yaw: 0, heading: 0, side: 1 }
    window.preview.click('host')
    const page = document.querySelector('#overlay').innerText
    window.preview.click('maker-buy')
    window.preview.click('close')
    s.room = null
    const at = R.ambush(7)
    Object.assign(s, { x: at.x + 1, z: at.z + 9, y: 1.36 })
    for (let i = 0; i < 900 && !g.fight; i++) {
      s.yaw = Math.atan2(at.x - s.x, s.z - at.z)
      g.tick(1 / 60, { x: 0, z: 1 })
    }
    return { page, fight: !!g.fight, want: g.fight?.stake?.names, lots: s.ship.trade.lots.length }
  })
  assert.match(road.page, /Robbers have been seen on the road/)
  assert.ok(road.fight)
  assert.equal(road.lots, 1)
  await p.evaluate(() => window.advance(40))
  await shot('06-robbers')
  await p.keyboard.press('Escape')
  assert.match(await text(), /They want the Gujarat calico/)
  await shot('07-robbers-paused')
  await click('road-out')
  assert.deepEqual(
    await state(() => [!!window.preview.game.fight, window.preview.game.s.ship.trade.lots.length]),
    [false, 0],
  )
  await p.evaluate(() => window.advance(60))
  assert.deepEqual(errors, [])
  console.log('campaign' + (phone ? ' (phone)' : '') + ' ok · pictures in ' + out)
} finally {
  await browser.close()
  await server.close()
}
