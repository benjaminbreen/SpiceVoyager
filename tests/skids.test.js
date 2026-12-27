import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { standing } from '../src/shipping.js'
import { dayPlan } from '../src/daily.js'
import { shoreDay } from '../src/daylight.js'
import { loose, cargoTick } from '../src/looseCargo.js'
import { surfaceHeight } from '../src/habitat.js'
import { canStep, ground } from '../src/parkour.js'
import { skidHeight, skidSite, skidTick, skidWatch } from '../src/skids.js'

const dt = 1 / 60
function start(i = 4, seed = 1679, x, z) {
  const p = allPorts[i]
  x ??= i === 4 ? -0.7 : p.market.x
  z ??= i === 4 ? 7.55 : p.market.z
  const g = new Game({ ...newRun(1, seed), port: i, x, z, y: surfaceHeight(i, x, z) })
  g.s.ship.day = 0.05
  return g
}
const body = (g) => loose(g.s).find((o) => o.source === 'skid')
function run(g, n) {
  for (let j = 0; j < n; j++) g.tick(dt, { x: 0, z: 0 })
}

test('Without player input, a cask scatters Juma’s flock and the running sheep overturn a stall', () => {
  const g = start(),
    s = g.s
  const rep = standing(s, 4)
  run(g, 30)
  const o = body(g)
  assert.equal(o.kind, 'barrel')
  assert.equal(o.sleep, true)
  run(g, 60)
  assert.ok(o.z > skidSite(4).z + 1)
  assert.ok(Math.abs(o.w[0]) > 3)
  assert.ok(o.vz > 3)
  run(g, 180)
  assert.equal(s.topple?.by, 'flock')
  assert.equal(s.topple?.cause.id, o.skid)
  assert.equal(s.strays?.cause.id, o.skid)
  assert.equal(s.topple?.cause.player, false)
  assert.equal(standing(s, 4), rep)
  assert.ok(!s.alarm)
})

test('A player can check the same rolling cask before it reaches the flock', () => {
  const g = start(4, 1679, 3.83, 0.48)
  for (let t = 0; t < 140 && g.action?.[1] !== 'brace'; t++) run(g, 1)
  assert.equal(g.action?.[1], 'brace')
  g.press('e')
  run(g, 210)
  assert.equal(body(g).sleep, true)
  assert.ok(!g.s.strays)
  assert.ok(!g.s.topple)
})

test('The skids have solid crests and feet, and their loads accelerate down the actual slope at every port', () => {
  for (const i of allPorts.keys()) {
    const p = skidSite(i),
      g = start(i),
      s = g.s
    const run = dayPlan(i).runs[i === 6 || i === 10 ? 1 : 0]
    s.ship.day = (run.arrive - 8) / 24
    const job = skidWatch(s, i)
    s.ship.day = job.at + 0.00000001
    skidTick(g, dt)
    const o = body(g)
    assert.ok(o && !o.waiting && !o.sleep, i)
    assert.equal(o.cause.player, false)
    assert.equal(o.cause.id, job.id)
    const initial = Math.hypot(o.vx, o.vz)
    for (let j = 0; j < 40; j++) cargoTick(g, dt)
    assert.ok(Math.hypot(o.vx, o.vz) > initial + 1, i + ' accelerated')
    assert.ok(o.y < p.top + 0.15)
    const toe = { x: p.x + p.dx * p.length, z: p.z + p.dz * p.length }
    assert.equal(skidHeight(i + 1, p.x, p.z), p.top)
    assert.ok(Math.abs(skidHeight(i + 1, toe.x, toe.z) - surfaceHeight(i, toe.x, toe.z)) < 0.001)
    const walk = { ...s, ...toe, y: surfaceHeight(i, toe.x, toe.z) }
    assert.ok(!canStep(walk, p.x, p.z), 'high side ' + i)
    for (let j = 19; j >= 0; j--) {
      const x = p.x + (p.dx * p.length * j) / 20,
        z = p.z + (p.dz * p.length * j) / 20
      assert.ok(canStep(walk, x, z), 'path ' + i + ' at ' + j)
      walk.y = ground(walk, x, z)
      Object.assign(walk, { x, z })
    }
    assert.ok(Math.abs(walk.y - p.top) < 0.01)
  }
})

test('Saving a waiting or moving barrel preserves the release, with no duplicate after cleanup', () => {
  let g = start()
  for (const frames of [30, 45, 30]) {
    run(g, frames)
    g = new Game(JSON.parse(JSON.stringify(g.s)))
    assert.equal(loose(g.s).filter((q) => q.source === 'skid').length, 1)
  }
  assert.ok(body(g).vz > 3)
  const id = body(g).skid
  g.s.ship.day += 32 / shoreDay
  run(g, 1)
  assert.equal(body(g), undefined)
  g.s.ship.day += 41 / shoreDay
  skidTick(g, dt)
  const next = skidWatch(g.s, 4)
  g.s.ship.day = next.at + 1e-8
  run(g, 2)
  assert.ok(body(g))
  assert.notEqual(body(g).skid, id)
})

test('Watches are seeded, limited to daytime, and never replay skipped cargo or load the wrong district', () => {
  const g = start(),
    s = g.s
  const q = skidWatch(s, 4)
  assert.notEqual(q.speed, skidWatch(start(4, 88).s, 4).speed)
  s.ship.day = q.at + 1 / shoreDay
  skidTick(g, dt)
  assert.equal(body(g), undefined)
  s.ship.day = 17 / 24
  assert.equal(skidWatch(s, 4), undefined)
  s.ship.day = q.at + 1e-8
  s.country = true
  skidTick(g, dt)
  assert.equal(body(g), undefined)
  s.country = false
  s.x += 64
  skidTick(g, dt)
  assert.equal(body(g), undefined)
})
