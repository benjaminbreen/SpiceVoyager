import assert from 'node:assert/strict'
import test from 'node:test'
import { causePenalty, createCause } from '../src/causes.js'
import { fieldJobs } from '../src/countryWork.js'
import { dayPlanFor } from '../src/daily.js'
import { fieldPosition } from '../src/farmRoutes.js'
import { Game } from '../src/game.js'
import { surfaceHeight } from '../src/habitat.js'
import { flockPosition, herdTick } from '../src/herding.js'
import { cargoTick, loose } from '../src/looseCargo.js'
import { standing } from '../src/shipping.js'
import { dist, newRun } from '../src/world.js'

const step = 1 / 60
function pasture() {
  const q = fieldJobs(4)[0]
  const g = new Game({ ...newRun(1, 1679), port: 4, country: true, x: q.x + 5, z: q.z + 5, y: q.y })
  const s = g.s
  const a = flockPosition(q, fieldPosition(q, s), 0, s)
  const items = loose(s)
  items.length = 0
  function place(kind, dx, dz, vx = 0) {
    const x = a.x + dx,
      z = a.z + dz
    const item = {
      kind,
      x,
      z,
      y: surfaceHeight(4, x, z, true) + (kind === 'jar' ? 0.29 : 0.31),
      vx,
      vy: 0,
      vz: 0,
      sleep: !vx,
      country: true,
    }
    items.push(item)
    return item
  }
  const keg = place('keg', -2.18, 0, 4.5)
  return { g, s, q, keg, place, a }
}
function advance(g) {
  g.s.time += step
  g.s.ship.day += step / 960
  herdTick(g, step)
}
function help(g) {
  const s = g.s,
    e = s.strays
  for (let j = 0; j < 90; j++) advance(g)
  const a = e.animals.find((o) => !o.home && dist(o, e.leader) > 3)
  assert.ok(a)
  Object.assign(s, { x: a.x, y: a.y, z: a.z })
  assert.equal(g.action?.[1], 'herd')
  g.press('e')
  for (let j = 0; j < 350 && !e.done; j++) {
    const d = dist(s, e.leader) || 1
    s.x += (e.leader.x - s.x) * Math.min(1, 0.059 / d)
    s.z += (e.leader.z - s.z) * Math.min(1, 0.059 / d)
    advance(g)
  }
  assert.ok(e.done)
}
test('A passing keg must be on a collision course and nearby. An independent rescue earns one point.', () => {
  const { g, s, q, keg } = pasture()
  const before = standing(s, 4)
  g.atBench = q
  keg.vx = -5
  herdTick(g, step)
  assert.ok(!s.strays)
  keg.vx = 5
  keg.y += 3
  herdTick(g, step)
  assert.ok(!s.strays)
  keg.y -= 3
  keg.cause = { id: 'stale', player: true, until: s.time - 1 }
  herdTick(g, step)
  assert.ok(s.strays)
  assert.equal(s.strays.cause.player, false)
  assert.equal(standing(s, 4), before)
  const resumed = new Game(JSON.parse(JSON.stringify(s)))
  help(resumed)
  assert.equal(standing(resumed.s, 4), before + 1)
  assert.equal(dayPlanFor(resumed.s).runs[0].loss, 0)
})
test('A shared player cause cannot incur a second charge or grant a second refund', () => {
  const { g, s, keg } = pasture()
  const before = standing(s, 4)
  keg.cause = createCause(s, true, 'cargo')
  causePenalty(s, keg.cause, 4, 'Dropped another load')
  herdTick(g, step)
  assert.equal(s.strays.cause.id, keg.cause.id)
  assert.equal(standing(s, 4), before - 1)
  help(g)
  assert.equal(standing(s, 4), before - 1)
})
test('Clay breaking nearby during a spill startles a flock while the player is seated', () => {
  const { g, s, keg, a } = pasture()
  keg.sleep = true
  g.sitting = {}
  s.spill = { port: 4, country: true }
  const before = standing(s, 4)
  g.crash = { port: 4, country: false, x: a.x - 2.5, y: keg.y, z: a.z, at: s.time }
  herdTick(g, step)
  assert.ok(!s.strays)
  g.crash.country = true
  g.crash.at -= 1
  herdTick(g, step)
  assert.ok(!s.strays)
  g.crash.at = s.time
  herdTick(g, step)
  assert.ok(s.strays)
  assert.equal(s.strays.cause.player, false)
  assert.equal(standing(s, 4), before)
})
test('A bolting sheep strikes a second keg which rolls into a jar, with no impulse on cargo overhead', () => {
  const { g, s, keg, place } = pasture()
  keg.cause = createCause(s, true, 'cargo')
  const second = place('keg', 1.72, 0.22)
  const jar = place('jar', 2.5, 0.22)
  const above = place('keg', 1.22, 0.2)
  above.y += 4
  const x = jar.x
  herdTick(g, step)
  const e = s.strays
  const sheep = e.animals[0]
  for (let j = 0; j < 40; j++) {
    const ox = sheep.x,
      oz = sheep.z
    advance(g)
    assert.ok(Math.abs((sheep.x - ox) / step - sheep.vx) < 1e-6)
    assert.ok(Math.abs((sheep.z - oz) / step - sheep.vz) < 1e-6)
    if (e.kicks) break
    cargoTick(g, step)
  }
  assert.equal(e.kicks, 1)
  assert.equal(second.sleep, false)
  assert.equal(second.cause.id, keg.cause.id)
  assert.equal(second.cause.player, true)
  assert.ok(second.vx > 2 && second.vx < 5.3)
  assert.ok(Math.hypot(...second.w) > 1)
  assert.equal(above.cause, undefined)
  for (let j = 0; j < 14; j++) cargoTick(g, step)
  assert.ok(jar.x > x + 0.08)
  assert.equal(jar.cause?.id, keg.cause.id)
})

test('A scheduled barrel rolls towards Juma’s sheep with no player input or standing loss', () => {
  const g = new Game({ ...newRun(1, 1679), port: 4, x: -0.7, z: 7.55, y: 1.36 }),
    s = g.s
  s.ship.day = 0.05
  const before = standing(s, 4)
  for (let j = 0; j < 300 && !s.strays; j++) g.tick(step, { x: 0, z: 0 })
  const e = s.strays
  const barrel = loose(s).find((o) => o.source === 'skid')
  assert.ok(e && barrel)
  assert.equal(e.cause.id, barrel.cause.id)
  assert.equal(e.cause.player, false)
  assert.equal(e.animals.length, 3)
  assert.ok(e.animals.some((a) => dist(a, barrel) < 3))
  for (let j = 0; j < 45; j++) g.tick(step, { x: 0, z: 0 })
  assert.ok(e.animals.some((a) => Math.hypot(a.vx, a.vz) > 3))
  assert.equal(standing(s, 4), before)
  assert.ok(!s.alarm)
})
