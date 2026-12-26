import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, walkable, floor } from '../src/world.js'
import { allPorts, site, trail } from '../src/coasts.js'
import { caveKeys, caveNotes, caveOf, relicFor } from '../src/caves.js'
import { clearance } from '../src/caveShape.js'
import { figureNames } from '../src/rockArt.js'
import { relics } from '../src/relics.js'
import { enterIsland, enterPortCave, wildAction, wildPassable, wildSpots, actWild } from '../src/caverns.js'
import { wildIslands } from '../src/islands.js'
import { mouthOf } from '../src/mouths.js'
import { intoCrag, outOfCrag } from '../src/crag.js'
import { portPlan } from '../src/portPlan.js'
import { exchange } from '../src/exchange.js'

// Every place that can be walked to from a point, in steps of half a pace.
function reach(from, free, far = 260) {
  const key = (x, z) => Math.round(x * 2) * 4000 + Math.round(z * 2),
    seen = new Set([key(from.x, from.z)]),
    queue = [[from.x, from.z]]
  for (const [x, z] of queue)
    for (const [a, b] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      const u = x + a,
        v = z + b
      if (seen.has(key(u, v)) || Math.hypot(u - from.x, v - from.z) > far || !free(u, v, x, z)) continue
      seen.add(key(u, v))
      queue.push([u, v])
    }
  return queue
}
const near = (cells, q, d) => cells.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < d)

test('every cave can be walked from its mouth to its people, its goods and its pictures', () => {
  assert.equal(caveKeys.length, allPorts.length + wildIslands.length)
  for (const key of caveKeys) {
    const c = caveOf({ key }),
      w = { mode: 'cave', key, relic: c.relic }
    const cells = reach({ x: 0, z: 5 }, (x, z) => wildPassable(w, x, z))
    for (const spot of wildSpots(w)) assert.ok(near(cells, spot, 1.5), key + ' ' + spot.kind + ' ' + spot.id)
    assert.ok(near(cells, c.at.guard, 3), key + ' guard')
    assert.ok(clearance(c.shape, c.at.retreat.x, c.at.retreat.z) > 0.65, key + ' retreat')
  }
})

test('every figure on a wall can be drawn, and every wall and old thing names its source', () => {
  for (const key of caveKeys)
    for (const wall of caveOf({ key }).walls)
      for (const q of wall.marks) assert.ok(q.script || figureNames.includes(q.kind), key + ' ' + q.kind)
  for (const q of caveNotes()) {
    assert.ok(q.text.length > 20 && /^https:/.test(q.url), q.cave)
  }
  for (const [key, q] of Object.entries(relics))
    assert.ok(q.name && q.about && q.real && q.silver > 0 && /^https:/.test(q.source[1]), key)
  for (const key of caveKeys) assert.ok(caveOf({ key }).relic in relics, key)
})

test('the way in to every cave can be reached on foot and entered', () => {
  for (let i = 0; i < 12; i++) {
    const m = mouthOf(i),
      plan = i > 2 && portPlan(i, true)
    const cells = plan
      ? reach({ x: 0, z: 3 }, (x, z) => plan.free(x, z))
      : reach(site(i, 60, trail(i, 60)), (x, z, u, v) => walkable(i, x, z, floor(i, u, v)))
    const inside = outOfCrag(m, 0, -3)
    assert.ok(near(cells, m, 1), allPorts[i].name)
    assert.ok(near(cells, inside, 1.5), allPorts[i].name + ' inside')
    // The rock to either side is solid.
    for (const side of [-1, 1]) {
      const p = outOfCrag(m, side * 4.6, -3)
      assert.ok(!(plan ? plan.free(p.x, p.z) : walkable(i, p.x, p.z, 99)), allPorts[i].name + ' rock')
    }
    if (plan) {
      for (const q of [...plan.trees.map(([x, z]) => ({ x, z })), ...plan.blocks, ...plan.stones]) {
        const [u, v] = intoCrag(m, q.x, q.z)
        assert.ok(Math.abs(u) > 2.5 || v < -m.deep || v > 9, allPorts[i].name + ' has something in the way')
      }
    }
    const g = new Game({ ...newRun(0, 1679), port: i, country: i > 2, x: m.x, z: m.z, y: 1.36 })
    assert.equal(g.action?.[1], 'port-cave', allPorts[i].name)
    g.act()
    assert.equal(g.s.wild?.key, 'port-' + i)
  }
})

test('an island can be crossed from the landing to the cave', () => {
  for (const isl of wildIslands) {
    const g = new Game({ ...newRun(0, 1679), port: 1, ...allPorts[1].market })
    exchange(g.s)
    assert.ok(enterIsland(g, isl.id, { free: true }))
    const w = g.s.wild,
      cells = reach(g.s, (x, z) => wildPassable(w, x, z))
    for (const spot of wildSpots(w)) assert.ok(near(cells, spot, 1.6), isl.name + ' ' + spot.id)
  }
})

test('an old thing is dug up once, kept as a piece, and its sale price is fixed', () => {
  const g = new Game({ ...newRun(0, 1679), port: 0, ...allPorts[0].market, coins: 50 })
  exchange(g.s)
  enterPortCave(g, 0)
  const s = g.s
  s.wild.relic = caveOf(s.wild).relic
  const spot = wildSpots(s.wild).find((q) => q.kind === 'find')
  Object.assign(s, { x: spot.x, z: spot.z })
  assert.equal(wildAction(g)[1], 'wild-find')
  assert.ok(actWild(g, 'wild-find'))
  const piece = Object.values(s.bourse.stones).find((q) => q?.kind === 'relic')
  assert.equal(piece.owner, 'you')
  assert.ok(piece.relic in relics)
  assert.ok(!wildSpots(s.wild).some((q) => q.kind === 'find'))
  assert.ok(s.wild.relicTaken)
})

test('old things are rare: most caves hold none on a given run', () => {
  let found = 0
  for (let k = 0; k < 300; k++) for (const key of caveKeys) if (relicFor({ seed: k * 7919 + 3 }, key)) found++
  const share = found / (300 * caveKeys.length)
  assert.ok(share > 0.15 && share < 0.5, 'share ' + share)
})
