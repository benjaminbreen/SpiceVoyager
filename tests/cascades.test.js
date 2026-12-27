import { skidSite, skidWatch } from '../src/skids.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { beginSwing } from '../src/action.js'
import { cargoTick, loose } from '../src/looseCargo.js'
import { standing } from '../src/shipping.js'
import { dayPlan, dayPlanFor, quayDay, spoilLot, shipped, drawLot, restoreLot } from '../src/daily.js'
import { settleStand, standTick } from '../src/topple.js'
import { stands } from '../src/standSites.js'
import { movers } from '../src/impacts.js'
import { aidCredit, createCause } from '../src/causes.js'
import { dockTick, dockPress, dockAction, settleDock, slingCycle } from '../src/dockIncident.js'
import { resolveSpill, settleSpill } from '../src/spills.js'
import { weather } from '../src/squalls.js'

const idle = { x: 0, z: 0 }
function town(x = -0.29, z = 6.58, port = 4) {
  const g = new Game({ ...newRun(1, 1679), port, x, z, y: 1.36, coins: 49 })
  g.s.ship.day = 0.05
  return g
}
function wait(g, t, hz = 60) {
  for (let j = 0; j < Math.round(t * hz); j++) g.tick(1 / hz, idle)
}
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)))
const fallen = (s) => loose(s).filter((o) => o.incident === s.topple?.id && o.source === 'farm')
const cask = (s) => loose(s).find((o) => o.source === 'skid')

test('A cask spooks three sheep and one overturns a trestle without player input at different frame rates', () => {
  for (const hz of [20, 30, 60]) {
    const g = town(),
      s = g.s,
      before = standing(s, 4)
    wait(g, 3.4, hz)
    assert.equal(s.strays.animals.length, 3)
    assert.equal(s.topple.by, 'flock')
    assert.equal(s.topple.cause.id, cask(s).skid)
    assert.equal(s.strays.cause.id, s.topple.cause.id)
    assert.ok(Math.abs(Math.hypot(s.topple.dx, s.topple.dz) - 1) < 1e-6)
    assert.equal(fallen(s).length, 7)
    assert.ok(fallen(s).some((o) => o.y > 1.86 && o.vy < 0))
    assert.equal(standing(s, 4), before)
    assert.ok(!s.alarm)
    assert.equal(s.coins, 49)
  }
})

test('The same saved fall can be helped, left to the seller or settled immediately by travelling', () => {
  const state = town()
  wait(state, 3.55)
  const before = standing(state.s, 4)
  const g = reload(state)
  assert.equal(g.action[1], 'right-stall')
  g.press('e')
  const saved = reload(g)
  wait(saved, 2.28)
  assert.equal(saved.s.topple, undefined)
  assert.equal(fallen(saved.s).length, 0)
  assert.equal(standing(saved.s, 4), before + 1)
  assert.equal(aidCredit(saved.s, saved.s.strays.cause, 4, 'Same rescue'), 0)
  assert.equal(aidCredit(saved.s, createCause(saved.s, false, 'wind'), 4, 'Same day'), 0)
  const abandoned = reload(state)
  wait(abandoned, 11.2)
  assert.equal(abandoned.s.ship.trade.quays[4].used, 1)
  assert.ok(!abandoned.s.topple)
  assert.equal(standing(abandoned.s, 4), before)
  const early = reload(state)
  early.settleStreet()
  early.settleStreet()
  assert.equal(early.s.ship.trade.quays[4].used, 1)
  for (const h of [early, abandoned, saved]) {
    h.settleStreet()
    h.s.ship.day = 0.35
    assert.equal(quayDay(h.s).provisions, h === saved ? 3 : 2)
    assert.equal(h.s.coins, 49)
    assert.ok(!h.s.alarm)
  }
})

test('Stopping the actual cask at the foot of the ramp breaks the chain and preserves the scheduled delivery', () => {
  const g = town(4.51, 0.61),
    s = g.s
  wait(g, 1.88)
  assert.equal(g.action[1], 'brace')
  g.press('e')
  assert.equal(cask(s).sleep, true)
  wait(g, 5)
  assert.ok(!s.strays && !s.topple && !s.spill)
  assert.equal(quayDay(s).provisions, 2)
  assert.ok(!dayPlanFor(s).runs[0].delay)
})

test('One swing reaching a flock and a market stand is charged just once', () => {
  const g = town(0.857915, 4.782724),
    s = g.s
  s.yaw = s.heading = 2.73
  const before = standing(s, 4)
  beginSwing(g)
  wait(g, 0.42)
  assert.equal(s.topple.cause.id, s.strays.cause.id)
  assert.equal(standing(s, 4), before - 1)
  const h = reload(g)
  wait(h, 0.45)
  assert.equal(h.action[1], 'right-stall')
  h.press('e')
  assert.equal(standing(h.s, 4), before - 1)
  assert.equal(h.s.strays.credit, 1)
})

function incident(i, day) {
  const p = stands(i)[0]
  const g = town(p.x + 1.54, p.z, i),
    s = g.s
  s.ship.day = day
  const dx = Math.sin(p.yaw),
    dz = Math.cos(p.yaw)
  const o = {
    kind: 'keg',
    x: p.x + dx * 0.76,
    y: p.y + 0.32,
    z: p.z + dz * 0.76,
    vx: -dx * 5,
    vy: 0,
    vz: -dz * 5,
  }
  loose(s).push(o)
  return { g, s, o }
}

test('A near miss, a high pass and a light bump leave a stand upright. Spoilage only debits stock on land', () => {
  const { g, s, o } = incident(7, 0.15)
  const tick = () => standTick(g, 1 / 30, movers(g))
  o.vx *= -1
  o.vz *= -1
  tick()
  assert.ok(!s.topple)
  o.vx *= -1
  o.vz *= -1
  o.y += 2
  tick()
  assert.ok(!s.topple)
  o.y -= 2
  o.vx *= 0.41
  o.vz *= 0.41
  tick()
  assert.ok(!s.topple)
  o.vx *= 2.5
  o.vz *= 2.5
  tick()
  assert.ok(s.topple)
  const q = quayDay(s)
  settleStand(g)
  assert.equal(quayDay(s).stock, q.stock - 1)
  assert.ok(quayDay(s).price > q.price)
  const lot = { key: q.key }
  drawLot(s, lot)
  restoreLot(s, lot)
  assert.equal(quayDay(s).stock, q.stock - 1)
  s.ship.day = 0.59
  const loaded = quayDay(s).loaded
  while (quayDay(s).stock > 0) assert.ok(spoilLot(s, 7))
  assert.equal(spoilLot(s, 7), false)
  assert.equal(shipped(s, 7, 0), loaded)
})

test('The change of log date at 08:00 preserves the rescue window and the new day’s stores', () => {
  const { g, s } = incident(4, 954 / 960)
  const tick = () => standTick(g, 1 / 60, movers(g))
  tick()
  s.time += 6.5
  s.ship.day += 6.5 / 960
  tick()
  assert.equal(g.action[1], 'right-stall')
  s.time += 3
  s.ship.day += 3 / 960
  tick()
  assert.equal(s.ship.trade.quays[4].used, 1)
  settleStand(g)
  assert.equal(s.ship.trade.quays[4].used, 1)
})

test('An oncoming keg reaches a basket before a generic crowd reaction can swallow the hit', () => {
  const g = town(0, 2),
    s = g.s
  s.ship.day = 0.16
  const items = loose(s)
  items.length = 0
  items.push({ kind: 'keg', x: -1.35, y: 1.68, z: 0, vx: 5, vy: 0, vz: 0 })
  const before = standing(s, 4)
  g.civilians = new Map()
  for (let j = 0; j < 27 && !s.spill; j++) {
    g.civilians.set('lane', {
      port: 4,
      country: false,
      x: 0,
      z: 0,
      y: 1.36,
      yaw: 0,
      phase: 0,
      time: s.time,
      basket: true,
      key: 'fruit',
    })
    g.tick(1 / 60, idle)
  }
  assert.equal(s.spill?.lane, 'lane')
  assert.ok(!g.fleeing?.lane)
  assert.ok(!g.hit && !s.alarm)
  s.time += 0.51
  resolveSpill(g, 'pay')
  assert.equal(s.coins, 49)
  assert.equal(standing(s, 4), before)
  settleSpill(g)
  assert.equal(quayDay(s).provisions, 1)
})

test('A loose keg can interrupt an actual hoist. Saving its line earns credit, a lost sling costs the port', () => {
  const g = town(0, 0, 7),
    s = g.s
  s.ship.day = (dayPlan(7).start - 8 + 1.25 * 0.17) / 24
  const { hand } = slingCycle(s, 7, quayDay(s))
  Object.assign(s, { x: hand.x + 1, z: hand.z })
  const o = { kind: 'keg', x: hand.x - 0.57, z: hand.z, y: 1.69, vx: 4.6, vy: 0, vz: 0 }
  loose(s).push(o)
  const before = standing(s, 7),
    q = quayDay(s)
  dockTick(g, 1 / 60)
  assert.ok(!s.alarm && !g.hit)
  assert.equal(s.dockFall.cause.player, false)
  assert.equal(o.vx < 0, true)
  const h = reload(g)
  assert.ok(dockPress(h, dockAction(h)))
  assert.equal(standing(h.s, 7), before + 1)
  assert.equal(quayDay(h.s).stock, q.stock)
  settleDock(g)
  assert.equal(standing(s, 7), before)
  assert.equal(quayDay(s).stock, q.stock - 1)
})

test('A wet squall can bring down one coconut at a time and make a loaded line slip', () => {
  function squall(s, cross = false) {
    for (s.time = 0; s.time < 3000; s.time += 2) {
      const a = weather(s)
      if (a.force * (cross ? Math.abs(Math.sin(a.angle)) : 1) > 1.7 && a.wet > 0.5) return
    }
    assert.fail('Missing test squall')
  }
  const g = town(0, 0, 3),
    s = g.s
  const trees = loose(s).filter((o) => o.stem)
  s.x = trees[0].x
  s.z = trees[0].z
  squall(s)
  cargoTick(g, 1 / 60)
  cargoTick(g, 1 / 60)
  const detached = trees.filter((o) => !o.stem)
  assert.equal(detached.length, 1)
  assert.equal(detached[0].cause.kind, 'wind')
  assert.ok(detached[0].vy < 0)
  s.ship.day = (dayPlan(3).start - 8 + 1.25 * 0.17) / 24
  Object.assign(s, slingCycle(s, 3, quayDay(s)).winch)
  squall(s, true)
  dockTick(g, 1 / 60)
  assert.equal(s.dockFall?.cause.kind, 'wind')
  assert.ok(!s.alarm)
})

test('An idle morning can end in a clear road, a fright or a topple as the delivery times vary', () => {
  const outcomes = new Set()
  for (const seed of [1679, 1680, 1682]) {
    const g = new Game({ ...newRun(1, seed), port: 4, x: 1.44, z: 0.22, y: 1.36 })
    wait(g, 24, 30)
    assert.ok(g.sitting)
    outcomes.add(g.s.topple ? 'stall' : g.s.herdDay ? 'flock' : 'clear')
    assert.ok(!g.s.alarm)
  }
  assert.equal(outcomes.size, 3)
})

test('The same cargo physics can reach a rice stall in Goa, goats in Melaka or a cane delivery in Batavia', () => {
  for (const [port, seed, target] of [
    [1, 1681, 'barrel'],
    [10, 1684, 'flock'],
    [11, 1679, 'cane'],
  ]) {
    const p = skidSite(port)
    const g = new Game({ ...newRun(1, seed), port, x: p.x - 3, z: p.z + 5, y: port < 3 ? 1.24 : 1.36 }),
      s = g.s
    const before = standing(s, port)
    const run = dayPlan(port).runs[port === 10 ? 1 : 0]
    s.ship.day = (run.arrive - 8) / 24
    const job = skidWatch(s, port)
    s.ship.day = job.at - 0.08 / 960
    wait(g, 7, 30)
    assert.equal(s.topple?.by ?? s.spill?.cargo, target)
    assert.equal((s.topple ?? s.spill).cause.id, job.id)
    assert.equal(standing(s, port), before)
    assert.ok(!s.alarm)
    if (target === 'cane') assert.ok(dayPlanFor(s).runs[0].delay > 0)
  }
})
