import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { fieldJobs } from '../src/countryWork.js'
import {
  dayPlan,
  dayPlanFor,
  nextEvent,
  quayDay,
  shipped,
  loseSling,
  loseStores,
  takeStores,
} from '../src/daily.js'
import { fieldPosition } from '../src/farmRoutes.js'
import { newRun, bearing } from '../src/world.js'
import { createCause } from '../src/causes.js'
import { loose } from '../src/looseCargo.js'
import { credit, standing } from '../src/shipping.js'
import { resolveSpill, spillChoices, carrierTick } from '../src/spills.js'
import { allPorts } from '../src/coasts.js'
import { buy, returnLot } from '../src/trade.js'

const dt = 1 / 60
const rest = { x: 0, z: 0 }
const rush = { x: 0, z: 1, sprint: true }
function approach(offset = 0.18, port = 3, worker = 0) {
  const g = new Game({ ...newRun(1, 1679), port, x: 7, z: 7, y: 1.36 }),
    s = g.s
  s.ship.day = (dayPlan(port).runs[worker].arrive - offset - 8) / 24
  const p = fieldPosition(fieldJobs(port)[worker], s)
  Object.assign(s, {
    x: p.x + Math.sin(p.yaw) * 2.5,
    z: p.z + Math.cos(p.yaw) * 2.5,
    y: p.y,
    country: p.country,
    coins: 64,
  })
  s.yaw = s.heading = bearing(s, p)
  return g
}
function step(g, n, input = rest) {
  for (let j = 0; j < n; j++) g.tick(dt, input)
}
function spill(g) {
  for (let j = 0; j < 55 && !g.s.spill; j++) g.tick(dt, rush)
  assert.ok(g.s.spill)
  step(g, 36)
}
function parcel(s) {
  return loose(s).filter((o) => o.incident === s.spill.id && o.item >= 0 && !o.gone)
}
function closeTo(s, o) {
  s.x = o.x + 0.33
  s.z = o.z
}
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)))

test('Three head-on runs into Halima drop the basket. Lost fruit changes the actual sale.', () => {
  for (const offset of [0.18, 0.1, 0.06]) {
    const g = approach(offset),
      s = g.s,
      who = fieldJobs(3)[0]
    const before = standing(s, 3)
    step(g, 65, rush)
    assert.equal(fieldPosition(who, s).mode, 'spilled')
    assert.equal(standing(s, 3), before - 1)
    assert.equal(parcel(s).length, 6)
    assert.ok(loose(s).some((o) => o.kind === 'farmBasket'))
    assert.ok(nextEvent(s).hour > dayPlan(3).runs[0].arrive)
    step(g, 550)
    assert.ok(s.spill.recovered > 0)
    assert.equal(quayDay(s).provisions, 0)
    step(g, 1040)
    assert.ok(!s.spill)
    assert.equal(quayDay(s).provisions, 1)
    assert.equal(standing(s, 3), before - 1)
    step(g, 1590)
    assert.ok(!loose(s).some((o) => o.source === 'farm'))
  }
})
test('A walk steadies the basket without delaying the carrier or fining the player', () => {
  const g = approach(),
    s = g.s,
    initial = standing(s, 3)
  step(g, 56, { x: 0, z: 1, slow: true })
  assert.equal(g.brush?.worker, 0)
  assert.ok(!s.spill)
  assert.equal(standing(s, 3), initial)
  assert.equal(dayPlanFor(s), dayPlan(3))
})
test('Return each piece with the action button. Save mid-spill and finish the delivery without duplicate credit.', () => {
  let g = approach(),
    s = g.s
  const initial = standing(s, 3)
  spill(g)
  step(g, 42)
  closeTo(s, parcel(s)[0])
  assert.equal(g.action[1], 'spill')
  resolveSpill(g, 'help')
  assert.equal(s.spill.helped, 1)
  g = reload(g)
  s = g.s
  assert.equal(s.spill.recovered, 1)
  for (let j = 0; j < 6 && parcel(s).length; j++) {
    step(g, 23)
    const item = parcel(s)[0]
    if (!item) break
    closeTo(s, item)
    assert.equal(g.action[1], 'gather')
    const n = s.spill.recovered
    g.press('e')
    g.press('e')
    assert.equal(s.spill.recovered, n + 1)
  }
  assert.equal(s.spill.recovered, 6)
  assert.equal(standing(s, 3), initial)
  step(g, 720)
  assert.ok(!s.spill)
  const run = dayPlanFor(s).runs[0]
  assert.ok(run.delay > 0 && run.delay < 0.8)
  assert.equal(run.loss, 0)
  assert.equal(quayDay(s).provisions, 2)
  assert.equal(standing(s, 3), initial)
  assert.equal(s.coins, 64)
})
test('Compensation buys back only the standing actually lost, never the missing produce', () => {
  for (const lowerLimit of [true, false]) {
    const g = approach(),
      s = g.s
    if (lowerLimit) credit(s, 3, -40)
    const before = standing(s, 3)
    spill(g)
    resolveSpill(g, 'pay')
    resolveSpill(g, 'pay')
    assert.equal(s.coins, 60)
    assert.equal(standing(s, 3), before)
    g.settleStreet()
    assert.ok(dayPlanFor(s).runs[0].loss > 0)
    assert.equal(standing(s, 3), before)
  }
})
test('Stealing food calls the watch and transfers one portion only', () => {
  const g = approach(),
    s = g.s,
    initial = standing(s, 3)
  s.ship.food = 52
  spill(g)
  closeTo(s, parcel(s)[0])
  assert.ok(spillChoices(g).canSteal)
  resolveSpill(g, 'steal')
  resolveSpill(g, 'steal')
  resolveSpill(g, 'pay')
  assert.equal(s.ship.food, 58)
  assert.equal(s.coins, 64)
  assert.equal(standing(s, 3), initial - 3)
  assert.equal(parcel(s).length, 5)
  assert.ok(s.alarm.seize)
  g.settleStreet()
  assert.ok(dayPlanFor(s).runs[0].loss > 0)
})
test('A stolen cotton lot is real cargo but the market never refunds its value', () => {
  const g = approach(0.12, 7),
    s = g.s
  spill(g)
  closeTo(s, s.spill.origin)
  assert.ok(spillChoices(g).canSteal)
  resolveSpill(g, 'steal')
  assert.equal(s.ship.trade.lots.length, 1)
  assert.equal(s.ship.trade.lots[0].key, dayPlan(7).key)
  assert.ok(s.ship.trade.lots[0].stolen)
  g.settleStreet()
  Object.assign(s, allPorts[7].market)
  const before = s.coins
  assert.ok(returnLot(s))
  assert.equal(s.coins, before)
  s.ship.day = (dayPlanFor(s).runs[0].arrive - 8) / 24
  assert.equal(quayDay(s).stock, 4)
})
test('A fast heavy object knocks a load loose, while a sleeping object and an overhead sprint do not', () => {
  const g = approach(),
    s = g.s,
    p = fieldPosition(fieldJobs(3)[0], s)
  const stone = { kind: 'stone', x: p.x - 0.33, y: p.y + 0.88, z: p.z, vx: 9, vy: 0, vz: 0, sleep: true }
  stone.cause = createCause(s, true, 'throw')
  loose(s).push(stone)
  closeTo(s, p)
  s.y += 2.2
  g.vx = -10
  g.sprint = 1
  carrierTick(g, dt)
  assert.ok(!s.spill)
  stone.sleep = false
  carrierTick(g, dt)
  assert.equal(s.spill.count, 6)
  assert.ok(s.alarm)
  assert.ok(stone.vx < 0)
})
test('Trading after a night at the counter preserves yesterday’s manifest until the fleet sails', () => {
  const g = approach(0.18, 6),
    s = g.s
  Object.assign(s, allPorts[6].market, { coins: 1200 })
  s.ship.trade.stowage = 4
  s.ship.day = (dayPlan(6).start - 8) / 24
  for (let j = 0; j < 4; j++) assert.ok(buy(s, 16))
  assert.ok(loseSling(s, 6, 0))
  assert.equal(shipped(s, 6, 0), 0)
  s.ship.day = 1
  assert.ok(buy(s, 16))
  assert.equal(shipped(s, 6, 0), 0)
})

test('The morning watch charges the coming shift even before the 08:00 log rollover', () => {
  const s = approach().s
  s.ship.day = (24 + 7.5 - 8) / 24
  assert.ok(loseStores(s, 3))
  const next = reload({ s }).s
  next.ship.day = 1 + (dayPlan(3).runs[0].arrive - 8) / 24
  assert.equal(quayDay(next).provisions, 1)
  assert.ok(takeStores(next))
  assert.equal(quayDay(next).provisions, 0)
  assert.ok(!takeStores(next))
  next.ship.day += 1
  assert.equal(quayDay(next).provisions, 2)
})

test('A street seller can drop fruit once a day without displacing a scheduled grower', () => {
  const g = approach(),
    s = g.s
  s.ship.day = 0.12
  const q = fieldJobs(3)[0]
  s.time = 3.5
  Object.assign(g, { vx: 9, vz: 0, sprint: 1 })
  const key = '3-street-12-1679'
  const person = {
    port: 3,
    country: false,
    basket: true,
    time: s.time,
    phase: 0,
    pace: 0.5,
    x: s.x + 0.44,
    y: s.y,
    z: s.z,
    yaw: 0,
    key,
    name: 'Aisha',
  }
  g.civilians = new Map([['lane-12', person]])
  carrierTick(g, dt)
  assert.equal(s.spill.lane, 'lane-12')
  assert.equal(s.spill.name, 'Aisha')
  assert.equal(parcel(s).length, 6)
  assert.ok(!fieldPosition(q, s)?.spill)
  s.time += 0.5
  g.settleStreet()
  assert.equal(s.streetDelays[key], 0.5)
  assert.equal(quayDay(s).provisions, 1)
  assert.equal(dayPlanFor(s), dayPlan(3))
  person.time = s.time
  Object.assign(g, { vx: 9, vz: 0, sprint: 1 })
  carrierTick(g, dt)
  assert.ok(!s.spill)
})
