import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldJobs } from '../src/countryWork.js'
import { fieldPosition } from '../src/farmRoutes.js'
import { flockPosition, herdTick, settleHerd } from '../src/herding.js'
import { Game } from '../src/game.js'
import { newRun, dist, walkable } from '../src/world.js'
import { dayPlanFor, quayDay } from '../src/daily.js'
import { credit, standing } from '../src/shipping.js'
import { portPlan } from '../src/portPlan.js'
import { surfaceHeight } from '../src/habitat.js'
import { createCause } from '../src/causes.js'

function setup(port, h = 8, worker) {
  const q = worker === undefined ? fieldJobs(port).find((a) => a.herd) : fieldJobs(port)[worker]
  const game = new Game(newRun(1, 1679)),
    s = game.s
  s.ship.day = (h - 8) / 24
  const p = fieldPosition(q, s)
  const { x, z } = flockPosition(q, p, 0, s)
  Object.assign(s, { port, country: p.country, x, z, y: p.y })
  return { game, q, s }
}
function bolt(game) {
  game.speed = 9
  herdTick(game, 1 / 60)
  game.speed = 0
  assert.ok(game.s.strays)
}
function walk(game, n) {
  for (let j = 0; j < n; j++) {
    game.s.time += 1 / 30
    game.s.ship.day += 1 / (960 * 30)
    herdTick(game, 1 / 30)
  }
}
function help(game) {
  const s = game.s
  const e = s.strays
  const stray = e.animals.find((a) => !a.home && dist(a, e.leader) > 3)
  assert.ok(stray)
  s.x = stray.x
  s.z = stray.z
  s.y = stray.y
  const a = game.action
  assert.equal(a[1], 'herd')
  game.press('e')
  assert.equal(e.lead, a[2])
  for (let j = 0; j < 250 && !e.done; j++) {
    const d = dist(e.leader, s) || 1
    s.x += (e.leader.x - s.x) * Math.min(1, 0.12 / d)
    s.z += (e.leader.z - s.z) * Math.min(1, 0.12 / d)
    walk(game, 1)
  }
  assert.ok(e.done)
}

test('Running scatters a local flock, and the shepherd pursues it over open ground', () => {
  for (const i of [2, 4, 5, 6, 10]) {
    const { game, s, q } = setup(i)
    const before = standing(s, i)
    game.speed = 2.35
    herdTick(game, 1 / 30)
    assert.ok(!s.strays)
    bolt(game)
    const first = s.strays.animals.map((a) => ({ ...a }))
    assert.equal(standing(s, i), before - 1)
    assert.equal(fieldPosition(q, s).mode, 'roundup')
    assert.equal(dayPlanFor(s).runs[q.worker].loss, 1)
    walk(game, 46)
    assert.ok(dist(q, s.strays.leader) > 1, q.name)
    assert.ok(
      s.strays.animals.some((a, n) => dist(a, first[n]) > 3),
      q.name,
    )
    for (const a of [...s.strays.animals, s.strays.leader]) {
      const y = surfaceHeight(i, a.x, a.z, s.country)
      assert.ok(i < 3 ? walkable(i, a.x, a.z, y) : portPlan(i, s.country).open(a.x, a.z), q.name)
      assert.ok(Math.abs(y - a.y) < 0.02)
      assert.ok(Number.isFinite(a.yaw + a.phase + a.pace))
    }
    help(game)
    assert.equal(standing(s, i), before)
    const r = dayPlanFor(s).runs[q.worker]
    assert.equal(r.loss, 0)
    assert.ok(r.delay > 0 && r.delay < 0.57)
    walk(game, 180)
    assert.equal(s.strays, undefined)
    game.speed = 9
    herdTick(game, 0.03)
    assert.ok(!s.strays)
  }
})

test('Only moving cargo on the same map scatters animals, and leaving costs one provision', () => {
  const { s, q, game } = setup(4)
  const before = standing(s, 4)
  const o = { kind: 'keg', x: s.x, y: s.y + 0.42, z: s.z, vx: 6, vy: 0, vz: 0, sleep: true }
  o.cause = createCause(s, true, 'cargo')
  s.x += 6
  s.waters = { i: 4, inland: [o] }
  herdTick(game, 0.03)
  assert.ok(!s.strays)
  o.sleep = false
  o.y += 4
  herdTick(game, 0.03)
  assert.ok(!s.strays)
  o.y -= 4
  o.source = 'farm'
  game.speed = 7
  herdTick(game, 0.03)
  assert.ok(!s.strays)
  delete o.source
  game.speed = 0
  herdTick(game, 0.03)
  assert.ok(s.strays)
  const arrival = dayPlanFor(s).runs[q.worker].arrive
  s.country = false
  herdTick(game, 0.03)
  assert.ok(!s.strays)
  settleHerd(game)
  s.ship.day = (arrival - 8 + 0.02) / 24
  assert.equal(quayDay(s).provisions, 1)
  assert.equal(standing(s, 4), before - 1)
})

test('A saved roundup can be finished without earning standing below the lower limit', () => {
  const { game, s } = setup(4)
  credit(s, 4, -9)
  const before = standing(s, 4)
  bolt(game)
  walk(game, 48)
  const resumed = new Game(JSON.parse(JSON.stringify(s)))
  help(resumed)
  assert.equal(standing(resumed.s, 4), before)
  assert.equal(dayPlanFor(resumed.s).runs[0].loss, 0)
})

test('Neglect in pasture costs one load without changing an earlier delivery', () => {
  const { game, s } = setup(4, 12, 2)
  const before = quayDay(s).provisions
  bolt(game)
  walk(game, 580)
  assert.equal(s.strays, undefined)
  assert.equal(quayDay(s).provisions, before - 1)
  assert.equal(dayPlanFor(s).runs[0].delay, undefined)
})

test('A flock on the road is held back until help arrives, on the right side of the gate', () => {
  const { game, s } = setup(4, 8.67)
  const before = standing(s, 4)
  assert.equal(s.country, false)
  bolt(game)
  walk(game, 52)
  help(game)
  assert.equal(standing(s, 4), before)
  assert.ok(s.strays.animals.every((a) => Number.isFinite(a.x + a.y + a.z)))
  walk(game, 180)
  assert.equal(s.strays, undefined)
})

test('Strays on a return journey reach the pass before switching maps', () => {
  const { game, s, q } = setup(10, 13.975)
  assert.equal(s.country, false)
  assert.equal(fieldPosition(q, s).mode, 'return')
  bolt(game)
  const e = s.strays
  assert.equal(e.animals.length, 2)
  walk(game, 90)
  assert.equal(fieldPosition(q, s, true).country, true)
  assert.equal(fieldPosition(q, s).country, false)
  walk(game, 540)
  assert.equal(s.strays, undefined)
  const gate = portPlan(10, false).places.find((p) => p.kind === 'pass')
  assert.ok(dist(e.leader, gate) < 1)
  assert.ok(e.animals.every((a) => dist(a, gate) < 1.7))
})
