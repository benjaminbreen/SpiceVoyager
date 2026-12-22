import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, floor } from '../src/world.js'
import { portPlan } from '../src/portPlan.js'
import { roofs, tile, surfaceAt, canStep, ground } from '../src/parkour.js'
import { districtRoofs } from '../src/roofline.js'
import { Solids, ROCK, setSolids } from '../src/solids.js'
import { enter, fall, foresee, heightOf, needs, recovery, collapse, waterAt } from '../src/drop.js'
import { skidding } from '../src/footwork.js'

const at = (port, x, z, y, more = {}) => new Game({ ...newRun(1, 1679), port, x, z, y, coins: 96, ...more })
const speedFor = (h) => Math.sqrt(44 * h)
const street = () => {
  const g = at(10, -88, 24, 1.36)
  g.jumpCount = 1
  return g
}

test('a fall costs more the further it is, and a timed roll takes most of it off', () => {
  const loss = (h, rolled) => {
    const g = street()
    fall(g, speedFor(h), rolled)
    return 100 - g.s.life.health
  }
  assert.equal(loss(4), 0, 'a drop from a low roof is free')
  assert.ok(loss(7) > 15 && loss(7) < loss(9), 'a higher drop hurts more')
  assert.ok(loss(9, true) < loss(9) * 0.6, 'a roll helps')
  assert.equal(loss(14), 100)
})

test('a bad landing leaves a limp that slows the captain and then passes', () => {
  const g = street()
  fall(g, speedFor(8))
  assert.ok(g.s.life.limp > 0)
  assert.ok(g.landed)
  const before = g.s.life.limp
  for (let i = 0; i < 120; i++) recovery(g, 1 / 60)
  assert.ok(g.s.life.limp < before)
  for (let i = 0; i < 60 * 60; i++) recovery(g, 1 / 60)
  assert.equal(g.s.life.limp, 0)
})

test('a fatal fall shows the body before the game over page', () => {
  const g = street()
  fall(g, speedFor(18))
  assert.ok(g.fallen)
  assert.ok(!g.s.life.over)
  for (let i = 0; i < 110; i++) collapse(g, 1 / 60)
  assert.match(g.s.life.over.cause, /18 metres/)
})

test('how a diver meets the water decides what it costs', () => {
  const loss = (style, angle, h, depth) => {
    const g = at(10, -20, 60, 0)
    g.air = { t: 1, top: h, from: h, style, angle, end: Math.PI * 0.95, eta: 0 }
    enter(g, speedFor(h), depth)
    return 100 - g.s.life.health
  }
  assert.equal(loss('dive', Math.PI * 0.95, 10, 5), 0, 'a clean dive is safe')
  assert.equal(loss('feet', 0, 12, 5), 0)
  assert.ok(loss('open', Math.PI / 2, 10, 5) > 30, 'a flat landing hurts')
  assert.ok(loss('dive', Math.PI * 0.95, 10, 1) > 60, 'so does the bottom')
  assert.ok(loss('dive', Math.PI * 0.95, 24, 9) > loss('dive', Math.PI * 0.95, 15, 9))
  assert.ok(needs.head(10) > needs.feet(10))
})

test('no unseen wall runs along the edge of a roof', () => {
  let edges = 0,
    held = 0
  for (const i of [3, 4, 5, 6, 10])
    for (const r of [...roofs(i), ...districtRoofs(i).all].filter((_, k) => k % 5 === 0))
      for (const [u, v, nu, nv] of [
        [r.w, 0, 1, 0],
        [-r.w, 0, -1, 0],
        [0, r.d, 0, 1],
        [0, -r.d, 0, -1],
      ]) {
        const p = tile(r, u, v),
          nx = nu * r.c + nv * r.s,
          nz = -nu * r.s + nv * r.c,
          y = p.y + 1
        if (y < 4) continue
        const x = p.x + nx * 0.4,
          z = p.z + nz * 0.4
        if (surfaceAt(i, x, z) || portPlan(i).distance(x, z) < 1.1) continue
        edges++
        if (!canStep({ port: i, x: p.x, z: p.z, y }, x, z)) held++
      }
  assert.ok(edges > 200)
  assert.ok(held / edges < 0.05, held + ' of ' + edges)
})

test('the shore of an outer port slopes into the water', () => {
  const plan = portPlan(3),
    s = { port: 3, x: -108, z: 92, y: 1.36, country: false }
  let last = 2,
    wet = false
  for (let x = -104; x > -118; x -= 0.5) {
    const depth = waterAt(s, x, 92)
    if (depth) wet = true
    else {
      assert.ok(!wet, 'dry sand never lies beyond the water')
      const y = ground(s, x, 92)
      assert.ok(y <= last + 0.12)
      last = y
    }
  }
  assert.ok(wet && last < 0.4)
  assert.ok(waterAt(s, -111, 92) < waterAt(s, -114, 92), 'and it gets deeper')
  assert.equal(plan.strand(-60, 92), null)
})

test('the forecast from a roof agrees with the jump itself', () => {
  const g = at(3, -101.9, 92, 5, { heading: -Math.PI / 2, yaw: -Math.PI / 2 })
  const q = foresee(g.s, -9.5, 0, 8.65)
  assert.ok(q.water && q.depth > 0.3)
  assert.ok(Math.abs(heightOf(-q.vy) - q.height) < 0.6)
})

test('stopping from a sprint skids, and never over an edge', () => {
  const g = street()
  g.jumpCount = 0
  g.speed = 9.5
  g.vx = 9.5
  assert.ok(skidding(g, 1 / 60, 0, 0))
  assert.equal(g.skid.kind, 'stop')
  let n = 0
  while (skidding(g, 1 / 60, 0, 0) && n++ < 90);
  assert.ok(n > 10 && n < 60)
  const fast = street()
  fast.jumpCount = 0
  fast.speed = fast.vx = 12
  assert.ok(skidding(fast, 1 / 60, 0, 0))
  assert.equal(fast.skid.kind, 'slide')
  // Running west along a roof in Mozambique, with the edge a metre off.
  const up = at(3, -101, 92, 5)
  up.speed = 9.5
  up.vx = -9.5
  assert.ok(!skidding(up, 1 / 60, 0, 0))
})

test('a body is kept outside a rock and can stand on it', () => {
  const s = new Solids()
  // A block two metres wide and three high.
  const c = (x, y, z) => [x, y, z]
  const quad = (a, b, d, e) => {
    s.face(...a, ...b, ...d, ROCK)
    s.face(...a, ...d, ...e, ROCK)
  }
  quad(c(-1, 0, 1), c(1, 0, 1), c(1, 3, 1), c(-1, 3, 1))
  quad(c(1, 0, -1), c(-1, 0, -1), c(-1, 3, -1), c(1, 3, -1))
  quad(c(1, 0, 1), c(1, 0, -1), c(1, 3, -1), c(1, 3, 1))
  quad(c(-1, 0, -1), c(-1, 0, 1), c(-1, 3, 1), c(-1, 3, -1))
  quad(c(-1, 3, 1), c(1, 3, 1), c(1, 3, -1), c(-1, 3, -1))
  assert.ok(s.touch(1.1, 0, 0), 'a shoulder in the wall is a touch')
  assert.ok(!s.touch(1.6, 0, 0))
  const walk = s.slide(2, 0, 1.05, 0.2, 0)
  assert.ok(walk.hit && walk.x > 1.2, 'the walker is pushed clear')
  assert.ok(Math.abs(s.top(0, 0, 3) - 3) < 0.01)
  assert.equal(s.top(0, 0, 0), -Infinity, 'the top is out of reach from below')
  assert.ok(s.under(0, 1, 0))
  assert.ok(!s.under(3, 1, 0))
  assert.ok(s.reach(4, 1, 0, -1, 0, 0, 6) < 3)
})

test('paving does not lift a walker, and a low rock does', () => {
  const sheet = (h) => {
    const s = new Solids(),
      y = floor(0, 0, 9) + h
    s.face(-2, y, 11, 2, y, 11, 2, y, 7, ROCK)
    s.face(-2, y, 11, 2, y, 7, -2, y, 7, ROCK)
    setSolids(0, false, s)
    return ground({ port: 0, x: 0, z: 9, y: floor(0, 0, 9), country: false }) - floor(0, 0, 9)
  }
  assert.equal(sheet(0.011), 0)
  assert.ok(Math.abs(sheet(0.3) - 0.3) < 0.01)
  setSolids(0, false, null)
})
