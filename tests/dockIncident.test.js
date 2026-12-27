import test from 'node:test'
import assert from 'node:assert/strict'
import { allPorts } from '../src/coasts.js'
import { dayPlan, quayDay, shipped } from '../src/daily.js'
import { shoreDay } from '../src/daylight.js'
import { dockAction, dockDrop, dockPress, dockTick, settleDock, slingCycle } from '../src/dockIncident.js'
import { Game } from '../src/game.js'
import { workBoat } from '../src/quay.js'
import { standing } from '../src/shipping.js'
import { newRun } from '../src/world.js'

function atPier(i, pulse = 0, morning = false, windlass = false) {
  const p = allPorts[i],
    g = new Game({ ...newRun(1, 1679), port: i, ...p.market, coins: 47 })
  const s = g.s
  s.ship.day = morning ? 0 : (dayPlan(i).start - 8 + (1.25 * (pulse + 0.53)) / 3) / 24
  const c = slingCycle(s, i, quayDay(s, i))
  const { x, z } = windlass ? c.winch : c.hand
  Object.assign(s, { x, z, y: i < 3 ? 1.24 : 1.36, yaw: p.sign < 0 ? 0 : Math.PI })
  Object.assign(g, { speed: 8, vx: 0, vz: p.sign * 8, sprint: 0.7 })
  return g
}
function pass(g, seconds) {
  g.s.time += seconds
  g.s.ship.day += seconds / shoreDay
  dockTick(g, 1 / 60)
}
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)))

test('Losing a sling debits exactly the interrupted lot at every quay, even after reloading', () => {
  for (const i of allPorts.keys()) {
    const pulse = i % 3
    let g = atPier(i, pulse, false, i % 2)
    const q = quayDay(g.s),
      before = standing(g.s, i)
    dockTick(g, 1 / 60)
    assert.equal(dockAction(g)?.[1], 'dock-catch')
    pass(g, 1.5)
    g = reload(g)
    pass(g, 0.96)
    const d = quayDay(g.s),
      f = g.s.dockFall
    assert.equal(d.lostMask, 1 << pulse)
    assert.equal(d.loaded, pulse)
    assert.equal(d.stock, q.stock - 1)
    assert.equal(standing(g.s, i), before - 1)
    assert.ok(!dockAction(g))
    assert.equal(settleDock(g), false)
    assert.equal(shipped(g.s, i, 0), 2)
    pass(g, 0.78)
    const splash = g.splashes.at(-1),
      b = workBoat(i)
    assert.equal(splash?.kind, 'plunge')
    assert.ok(splash.x < b.x - 1.5 && splash.x > b.x - 2)
    assert.ok(Math.abs(dockDrop(g.s, f).loadY) < 1e-8)
    pass(g, 0.04)
    assert.equal(g.splashes.length, 1)
    g = reload(g)
    pass(g, 1)
    assert.equal(g.splashes.length, 0)
    g.s.ship.day = (dayPlan(i).end - 8 + 0.01) / 24
    assert.equal(quayDay(g.s).loaded, 2)
    assert.equal(quayDay(g.s).stock, q.stock + pulse - 3)
    assert.equal(slingCycle(g.s, i, quayDay(g.s)).lost, false)
    g.s.ship.day++
    assert.equal(quayDay(g.s).loaded, 3)
  }
})

test('Catching a line is local, saves the cargo and can never earn standing', () => {
  const g = atPier(7),
    s = g.s
  const before = standing(s, 7),
    q = quayDay(s)
  dockTick(g, 1 / 60)
  const action = dockAction(g)
  s.x += 6
  assert.ok(!dockPress(g, action))
  s.x -= 6
  pass(g, 2.22)
  assert.ok(dockPress(g, action))
  assert.ok(!dockPress(g, action))
  const h = reload(g)
  h.speed = 8
  h.sprint = 0.95
  dockTick(h, 1 / 60)
  assert.equal(h.s.dockFall.result, 'caught')
  assert.ok(!settleDock(h))
  pass(h, 2.12)
  assert.equal(quayDay(h.s).stock, q.stock)
  assert.equal(standing(h.s, 7), before)
  assert.equal(shipped(h.s, 7, 0), 3)
  assert.equal(h.splashes.length, 0)
})

test('A morning loss spoils a provision without reducing exports, even before delivery', () => {
  const g = atPier(0, 0, true),
    s = g.s
  dockTick(g, 1 / 60)
  assert.ok(settleDock(g))
  assert.equal(quayDay(s).stock, 3)
  pass(g, 16)
  const c = slingCycle(s, 0, quayDay(s))
  assert.equal(c.pulse, 4)
  assert.equal(c.landed, 3)
  s.ship.day = (dayPlan(0).runs[0].arrive - 8 + 0.02) / 24
  assert.equal(quayDay(s).provisions, 1)
  assert.equal(shipped(s, 0, 0), 3)
})

test('Damage to a case without a provision delivery never overdraws a purse', () => {
  const g = atPier(7, 0, true)
  g.s.coins = 1
  dockTick(g, 1 / 60)
  pass(g, 2.42)
  assert.equal(g.s.coins, 0)
  assert.equal(quayDay(g.s).provisions, 0)
  assert.equal(shipped(g.s, 7, 0), 3)
})

test('Walking, a straight sprint down the middle, or touching an empty hoist leaves no incident', () => {
  const g = atPier(7)
  g.speed = 6.3
  dockTick(g, 1 / 60)
  g.speed = 9.42
  g.s.x = allPorts[7].x
  dockTick(g, 1 / 60)
  g.s.x -= 0.504
  g.s.ship.day = (dayPlan(7).start - 8 + 0.02) / 24
  dockTick(g, 1 / 60)
  g.s.ship.day = (dayPlan(7).end - 8 + 0.1) / 24
  dockTick(g, 1 / 60)
  assert.equal(g.s.dockFall, undefined)
})

test('An assault already seen by the watch incurs no second standing loss', () => {
  const g = atPier(4)
  const { s } = g
  g.reportAssault({ x: s.x, y: s.y, z: s.z })
  const after = standing(s, 4)
  g.attack = { hit: new Set(['quay-hand']), phase: 0.46 }
  dockTick(g, 1 / 60)
  assert.equal(g.s.dockFall.assault, true)
  settleDock(g)
  assert.equal(standing(s, 4), after)
  assert.equal(shipped(s, 4, 0), 2)
})

test('An actual sprint into the quay handler gives E priority over boarding', () => {
  const g = atPier(7)
  g.s.z -= allPorts[7].sign * 1.34
  g.speed = g.vx = g.vz = g.sprint = 0
  for (let j = 0; j < 35 && !g.s.dockFall; j++) g.tick(1 / 60, { x: 0, z: 1, sprint: true })
  assert.equal(g.action?.[1], 'dock-catch')
  g.press('e')
  assert.equal(g.s.dockFall.result, 'caught')
  assert.equal(g.s.port, 7)
  assert.equal(shipped(g.s, 7, 0), 3)
})

test('Boarding settles a slipping sling immediately', () => {
  const g = atPier(0)
  dockTick(g, 1 / 60)
  Object.assign(g.s, allPorts[0].dock)
  assert.equal(g.action?.[1], 'sail')
  g.press('e')
  assert.equal(g.s.port, -1)
  assert.equal(shipped(g.s, 0, 0), 2)
})
