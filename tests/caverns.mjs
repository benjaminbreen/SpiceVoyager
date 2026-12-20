import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pepperLots, pilotChart, safeMark, salvage } from '../src/trials.js'

const phone = process.argv.includes('--phone')
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1200, height: 800 },
    deviceScaleFactor: 1.5,
    isMobile: phone,
    hasTouch: phone,
  })
  const errors = []
  // Keep the practice trip alive if Vite broadcasts an edit during the run.
  await page.routeWebSocket('ws://127.0.0.1:5178/**', () => {})
  page.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.stack)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 480))
  })
  page.setDefaultTimeout(19000)
  const tap = (sel) => (phone ? page.tap(sel) : page.click(sel))
  const act = (name) => tap(`[data-a="${name}"]:visible`)
  const key = (name) => page.keyboard.press(name)
  const state = () => page.evaluate(() => preview.game.s)
  const shot = async (kind) => {
    if (!phone) await page.mouse.move(15, 18)
    await page.waitForTimeout(350)
    await page.screenshot({ path: `screenshots/expeditions-${phone ? 'phone-' : ''}${kind}.png` })
  }
  await page.goto('http://127.0.0.1:5178/')
  await act('caves')
  await act('delve-0')
  await page.waitForFunction(() => preview.game.s.below)
  const start = await state()
  const seed = await page.evaluate(() => preview.game.cavern.seed)
  assert.equal(start.port, 0)

  // Skip walks between assignments. Play each one with ordinary inputs.
  async function interact(kind) {
    const station = await page.evaluate((kind) => {
      const { game } = preview
      const r = game.cavern.rooms.find((r) => r.kind === kind)
      Object.assign(game.s.below, { x: r.x, z: r.z + 2.85, yaw: 0, heading: 0 })
      return r
    }, kind)
    await page.waitForFunction((id) => preview.game.progress.seen.includes(id), station.id)
    await key('e')
    if (kind !== 'vault') await page.waitForFunction(() => preview.panel === 'caveTrial')
    return station
  }
  async function solved(station) {
    await page.waitForFunction(
      (id) => !preview.panel && preview.game.progress.solved.includes(id),
      station.id,
    )
    console.log(station.name, 'passed')
  }

  const pepper = await interact('echo')
  await tap('[data-trial=hint]')
  await tap('[data-trial=retry]')
  for (const lot of pepperLots(pepper.seed)) {
    await tap('[data-trial=go]')
    if (lot.kind === 'grit') await shot('pepper')
    if (phone) await tap(lot.accept ? '[data-trial=go]' : '[data-return]')
    else await key(lot.accept ? 'ArrowUp' : 'ArrowDown')
  }
  await solved(pepper)

  const pilot = await interact('prism')
  const chart = pilotChart(pilot.seed)
  for (const [i, leg] of chart.entries()) {
    const choice = safeMark(leg)
    if (phone || i === 1) await tap(`[data-mark="${choice}"]`)
    else if (choice !== 1) await key(choice === 2 ? 'ArrowDown' : 'ArrowUp')
    if (i === 2) await shot('chart')
    if (phone) await tap('[data-trial=go]')
    else await key('Space')
  }
  await solved(pilot)

  const dive = await interact('tide')
  const { parcels } = salvage(dive.seed)
  const canvas = page.locator('.trialArt canvas')
  for (const [run, targets] of [
    [1, 0],
    [2, 3],
  ].entries()) {
    for (const [index, id] of targets.entries()) {
      const rect = await canvas.boundingBox()
      const x = rect.x + (parcels[id].x / 680) * rect.width
      const y = rect.y + (parcels[id].y / 328) * rect.height
      if (phone) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      await page.waitForFunction(
        (n) => Number(document.querySelector('.trialArt canvas')?.dataset.carried) === n,
        index + 1,
      )
      if (!run && !index) await shot('dive')
    }
    if (phone) await tap('[data-trial=go]')
    else await key('Space')
    if (!run) await page.waitForSelector('canvas[data-aboard="2"]')
  }
  await solved(dive)
  const done = await state()
  assert.equal(done.caves[0].solved.length, 3)
  assert.equal(done.coins, start.coins + 45)

  await interact('vault')
  await page.waitForFunction(() => preview.panel === 'caveReceipt')
  await shot('receipt')
  const opened = await state()
  assert.equal(opened.caves[0].open, true)
  assert.equal(opened.coins, done.coins + 80)
  assert.equal(opened.ship.trade.warrants[0], 1)
  if (phone) await act('caveDepth')
  else {
    await key('Escape')
    await key('e')
  }
  await act('deeper')
  const next = await state()
  assert.equal(next.caves[0].level, 1)
  assert.deepEqual(next.caves[0].solved, [])
  assert.notEqual(await page.evaluate(() => preview.game.cavern.seed), seed)
  await key('r')
  await act('surface')
  const end = await state()
  assert.ok(!end.below)
  assert.equal(end.caves[0].level, 1)
  assert.equal(end.coins, opened.coins)
  assert.equal(end.ship.trade.warrants[0], 1)
  assert.equal(await page.evaluate(() => localStorage.getItem('monsoon.v1')), null)
  assert.deepEqual(errors, [])
  console.log(
    'Settlement, trade warrant, next commission, returning to port and practice save isolation passed',
  )
} finally {
  await browser.close()
}
