import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import { portPlan } from '../src/portPlan.js'
import { surfaceHeight } from '../src/habitat.js'
import { loose } from '../src/looseCargo.js'
import { shapes, stands } from '../src/rigid.js'
import { waresOf } from '../src/wares.js'

const still = { x: 0, z: 0 }
function ashore(port, at, more) {
  const g = new Game({ ...newRun(1, 1679), port, y: 1.36, yaw: 0, heading: 0, weighed: true, ...at, ...more })
  g.s.y = surfaceHeight(port, g.s.x, g.s.z, g.s.country)
  return g
}
const step = (g, n, move = still) => {
  for (let k = 0; k < n; k++) g.tick(1 / 60, move)
}
const potsAt = (g) => loose(g.s).filter((q) => q.kind === 'pot' && q.z < -5)

test('Everything a port sets out can be moved, and stays where it was set until it is', () => {
  for (let i = 3; i < 12; i++) {
    const g = ashore(i, { x: 0, z: 3 }),
      set = waresOf(portPlan(i)),
      goods = loose(g.s).filter((q) => q.source === 'quay')
    assert.equal(goods.length, set.length)
    assert.ok(goods.length > 12, 'port ' + i)
    // Woken all together, no pile falls down.
    const near = goods.filter((q) => q.z < 40 && Math.abs(q.x) < 40),
      from = near.map((q) => ({ ...q }))
    for (const q of near) q.sleep = false
    step(g, 70)
    near.forEach((q, n) => {
      assert.ok(
        dist(q, from[n]) < 0.16 && Math.abs(q.y - from[n].y) < 0.06,
        `${i} ${q.kind} ${dist(q, from[n])}`,
      )
      assert.ok(q.sleep, `${i} ${q.kind} still moving`)
    })
  }
})
test('A swing at the pots on the Madras quay knocks them over, and a second breaks one', () => {
  const g = ashore(8, { x: 6.14, z: -4.75 }),
    [pot] = potsAt(g).sort((a, b) => dist(a, g.s) - dist(b, g.s)),
    from = { ...pot }
  assert.ok(stands(pot))
  g.press('f')
  step(g, 80)
  assert.ok(!stands(pot) && dist(pot, from) > 0.5 && !pot.gone)
  const g2 = new Game(JSON.parse(JSON.stringify(g.s))),
    again = loose(g2.s)[loose(g.s).indexOf(pot)]
  Object.assign(g2.s, { x: again.x, z: again.z + 1.4 })
  g2.press('f')
  step(g2, 60)
  assert.ok(again.gone)
  const pieces = loose(g2.s).filter((q) => q.kind === 'sherd')
  assert.ok(pieces.length >= 11)
  step(g2, 120)
  for (const q of pieces) assert.ok(q.y > 1.36 && q.y < 1.8)
})
test('A swing at a street seller’s mat upsets the baskets, and what was in them stays on the ground', () => {
  for (let i = 3; i < 12; i++) {
    const { pitches } = portPlan(i)
    assert.ok(pitches.length)
    const [q] = pitches,
      out = -1.75 * Math.cos(q.turn)
    const g = ashore(i, { x: q.x, z: q.z + out, yaw: Math.PI - q.turn, heading: Math.PI - q.turn }),
      laid = loose(g.s).filter((o) => o.source === 'quay' && dist(o, q) < 1.5)
    assert.ok(laid.length >= 4)
    const from = laid.map((o) => ({ ...o }))
    g.press('f')
    step(g, 90)
    const moved = laid.filter((o, n) => o.gone || dist(o, from[n]) > 0.3)
    assert.ok(moved.length > 1, 'port ' + i)
    const spilt = laid.filter((o) => o.kind === 'heap' && o.gone).length
    for (const kind of ['tray', 'spill'])
      assert.equal(loose(g.s).filter((o) => o.kind === kind).length, spilt)
    // It is safe to save with half of it still in the air.
    assert.ok(new Game(JSON.parse(JSON.stringify(g.s))).s)
  }
})
test('Running into a tall pot moves it, and strolling into one does not', () => {
  const run = ashore(8, { x: 6.14, z: -2.4 }),
    walk = ashore(8, { x: 6.14, z: -4.9 }),
    of = (g) => potsAt(g).sort((a, b) => Math.abs(a.x - 6.14) - Math.abs(b.x - 6.14))[0]
  const a = of(run),
    b = of(walk),
    from = { ...a }
  step(run, 60, { x: 0, z: 1, sprint: true })
  assert.ok(a.gone || (!stands(a) && dist(a, from) > 0.5))
  step(walk, 20, { x: 0, z: 0.4 })
  assert.ok(!b.gone && stands(b) && dist(b, from) < 0.5)
  assert.ok(dist(walk.s, b) > 0.6)
})
test('A bale is pulled out from under a pile, and the one above comes down', () => {
  const g = ashore(7, { x: 0, z: 3 }),
    pile = loose(g.s).filter((q) => q.kind === 'bale' && q.x > 0),
    top = pile.find((q) => q.y > 1.9),
    y = top.y
  for (const q of pile) if (q !== top && (q.x > top.x || q.z > top.z)) q.gone = true
  top.sleep = false
  step(g, 120)
  assert.ok(top.y < y - 0.1)
})
test('A visit saved before the quays were loose is stocked again once', () => {
  const g = ashore(8, { x: 0, z: 3 }),
    s = g.s,
    before = loose(s).length
  s.waters.loose = loose(s).filter((q) => q.source !== 'quay')
  delete s.waters.stocked
  assert.equal(loose(s).length, before)
  loose(s)[0].gone = true
  assert.ok(loose(s)[0].gone)
})
test('Every kind of loose thing has a size, a weight and a grip', () => {
  for (const [kind, q] of Object.entries(shapes)) {
    assert.ok(q.mass > 0 && q.grip > 0 && q.half.every((v) => v > 0), kind)
    assert.ok(!q.breaks || (q.fragile && shapes[q.breaks[0]].litter), kind)
  }
})
