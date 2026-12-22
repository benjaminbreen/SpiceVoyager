import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { roofs, link, surfaceAt } from '../src/parkour.js'
import { scatter } from '../src/field.js'
import { newRun, bearing, doors, dist, floor, price } from '../src/world.js'
import { equip, learn, unlocked } from '../src/kit.js'
import { welcome, startDive } from '../src/work.js'

function step(g, n, x = 0, z = 0) {
  for (let i = 0; i < n; i++) g.tick(1 / 60, { x, z })
}
function climb(r) {
  const { x, z } = doors[r.i][r.id]
  const g = new Game({ ...newRun(0, 1), port: r.i, x, z, y: 1.22, yaw: bearing({ x, z }, r) })
  g.press(' ')
  return g
}
test('Climb from every eligible doorway, traverse the eave, pull up and reload', () => {
  const all = [0, 1, 2].flatMap(roofs)
  assert.equal(all.length, 13)
  for (const r of all) {
    const g = climb(r)
    step(g, 90)
    assert.equal(g.motion.kind, 'hang')
    const start = { ...g.s }
    step(g, 22, 1)
    assert.ok(dist(g.s, start) > 0.6)
    step(g, 60, 0, 0.35)
    assert.equal(g.motion, null)
    assert.equal(surfaceAt(r.i, g.s.x, g.s.z)?.r, r)
    const loaded = new Game(structuredClone(g.s))
    step(loaded, 8)
    assert.equal(loaded.s.y, surfaceAt(r.i, loaded.s.x, loaded.s.z).y)
    assert.deepEqual(loaded.s.roofs, [r.i + '-' + r.id])
  }
})
test('One reward per roof, shoes after the second, no payment for a return visit', () => {
  const g = climb(roofs(0)[4]),
    s = g.s
  step(g, 90)
  g.press(' ')
  step(g, 50)
  assert.equal(s.coins, 12)
  assert.equal(equip(s, 'runner'), false)
  const a = { ...s }
  const second = link(s, true)
  s.yaw = second.aim
  g.press(' ')
  assert.equal(g.motion.kind, 'leap')
  step(g, 70)
  assert.equal(equip(s, 'runner'), true)
  assert.equal(s.coins, 24)
  s.yaw = bearing(s, a)
  g.press(' ')
  assert.equal(g.motion.r.id, 4)
  step(g, 70)
  assert.equal(s.coins, 24)
})
test('Release an eave and break a fall, or spring away from the wall', () => {
  const g = climb(roofs(0)[4])
  step(g, 84)
  g.press('shift')
  step(g, 17)
  g.press('shift')
  step(g, 11)
  assert.ok(g.roll > 0)
  assert.equal(g.s.roofs?.length || 0, 0)
  const h = climb(roofs(0)[4])
  step(h, 85)
  const p = { ...h.s }
  h.s.yaw += Math.PI
  h.press(' ')
  step(h, 16)
  assert.ok(h.s.y > p.y && dist(p, h.s) > 1.5)
})
test('A run into the Mannar boulder recoils once, then a vault clears it', () => {
  const b = scatter(0).rocks.find((o) => o.w > 1.8 && o.x < 22 && o.x > 21)
  const x = b.x,
    z = b.z + 4
  const g = new Game({ ...newRun(2, 1), port: 0, x, z, y: floor(0, x, z), yaw: 0, heading: 0 })
  step(g, 26, 0, 1)
  assert.ok(g.hit > 0.85)
  step(g, 60, 0, 1)
  assert.equal(g.hit, 0)
  g.press(' ')
  assert.equal(g.motion.kind, 'vault')
  step(g, 56)
  assert.ok(g.s.z < b.z - b.w)
  assert.equal(g.motion, null)
})
test('Money, wear, household reward, trade and dive time carry through a save', () => {
  const g = new Game(newRun(1, 11)),
    s = g.s
  const before = price(s, 'bark'),
    reach = g.range
  assert.equal(equip(s, 'gourd'), false)
  s.coins = 94
  assert.ok(equip(s, 'broker'))
  assert.ok(price(s, 'bark') > before)
  assert.ok(equip(s, 'home'))
  assert.ok(equip(s, 'broker'))
  assert.equal(s.coins, 32)
  learn(g)
  assert.ok(!unlocked(s, 'coil'))
  welcome(g, 0)
  learn(g)
  assert.equal(g.range, reach + 4)
  assert.ok(equip(s, 'gourd'))
  assert.equal(g.range, reach)
  const loaded = new Game(structuredClone(s))
  startDive(loaded)
  assert.equal(loaded.dive.air, 34)
  assert.equal(loaded.s.coins, 0)
  assert.ok(unlocked(loaded.s, 'coil'))
})

test('A late roll press chains a roof leap into a faster stride', () => {
  const g = climb(roofs(0)[4])
  step(g, 90)
  g.press(' ')
  step(g, 50)
  g.s.yaw = link(g.s, true).aim
  g.press(' ')
  for (let i = 0; i < 80 && !(g.motion?.f > 0.91); i++) step(g, 1)
  g.press('shift')
  for (let i = 0; i < 12 && g.motion; i++) step(g, 1)
  assert.ok(g.roll > 0.3 && g.dash > 0.9)
  assert.equal(g.rollBuffer, 0)
})
