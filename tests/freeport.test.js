import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { bearing, dist, newRun, target } from '../src/world.js'
import { allPorts, regionOf } from '../src/coasts.js'
import { offshore } from '../src/trade.js'
import { link, lip, roofStart, underfoot, surfaceAt, tile } from '../src/parkour.js'
import { districtRoofs } from '../src/roofline.js'
import { moored, moorings, hulls } from '../src/smallboats.js'
const step = (g, n, x = 0, z = 0, sprint = false) => {
  for (let j = 0; j < n; j++) g.tick(1 / 60, { x, z, sprint })
}
function at(i, q) {
  return new Game(Object.assign(newRun(1, 1679), { port: i, coins: 96, ...q }))
}
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)))
for (const [i, p] of allPorts.entries()) {
  test(p.name + ' · grab the eaves, climb, jump, land and reload', () => {
    const entry = roofStart(i)
    assert.ok(entry)
    const g = at(i, entry),
      s = g.s
    g.press(' ')
    step(g, 145)
    assert.equal(g.motion?.kind, 'hang')
    assert.equal(g.action, null)
    g.press(' ')
    step(g, 40)
    const next = link(s, true, true)
    assert.ok(next)
    s.yaw = next.aim
    g.roofAim = s.time + 2.5
    g.press(' ')
    assert.equal(g.motion?.kind, 'leap')
    step(g, 78)
    assert.equal(g.jumpCount, 0)
    assert.equal(underfoot(s)?.r, next.r)
    const again = reload(g)
    step(again, 20)
    assert.equal(underfoot(again.s)?.r, next.r)
    assert.equal(again.action, null)
    assert.equal(g.roofChain, 1)
  })
  test(p.name + ' · leave every mooring under power, preserve the ship, resume on the water', () => {
    const berths = moorings(i)
    assert.ok(berths.length >= 3)
    assert.equal(new Set(berths.map((b) => b.type)).size, berths.length)
    for (const b of berths) {
      const g = at(i, b.beach),
        ship = structuredClone(g.s.ship)
      assert.equal(g.action?.[1], 'takeTender', b.id)
      g.press('e')
      assert.equal(g.s.skiff.id, b.id)
      assert.ok(g.s.skiff.watch)
      step(g, 165, 0, 1)
      assert.equal(regionOf(g.s), i)
      assert.ok(dist(b, g.s) > 13, b.id)
      assert.equal(g.s.port, -1)
      assert.deepEqual(g.s.ship, ship)
      const restored = reload(g)
      assert.equal(restored.s.skiff.id, b.id)
      assert.equal(offshore({ ...restored.s, z: p.z + p.sign * 420 }), false)
      assert.equal(target(restored.s).goal, 'mooring')
      step(restored, 2, 0, 1)
      assert.ok(Number.isFinite(restored.s.x))
    }
  })
}
test('Rotated Goa houses and country cottages share their roof cut with the collider', () => {
  let checked = 0
  for (let i = 1; i < 12; i++)
    for (const country of i >= 3 ? [true, false] : [false]) {
      for (const r of districtRoofs(i, country).all) {
        const pt = tile(r, 0.24 * r.w, 0.15 * r.d)
        assert.ok(Number.isFinite(pt.y))
        assert.ok(surfaceAt(i, pt.x, pt.z, country).y >= pt.y - 1e-6)
        checked++
      }
    }
  assert.ok(checked > 1800)
})
test('Sprint into a wall, turn a corner while hanging, spring away and drop', () => {
  const g = at(4, roofStart(4)),
    s = g.s
  step(g, 13, 0, 1, true)
  assert.equal(g.motion?.kind, 'climb')
  step(g, 115)
  const wall = g.motion.side,
    yaw = s.yaw
  step(g, 84, 1, 0, true)
  assert.notEqual(g.motion.side, wall)
  assert.equal(g.motion.kind, 'hang')
  assert.ok(Math.abs(Math.cos(s.yaw - yaw)) < 0.02)
  step(g, 2, 0, -1)
  const start = { ...s }
  g.press(' ')
  step(g, 14)
  assert.ok(dist(s, start) > 1.55)
  assert.ok(s.y > start.y)
  const drop = at(4, roofStart(4))
  drop.press(' ')
  step(drop, 126)
  drop.press('shift')
  step(drop, 52)
  assert.equal(drop.motion, null)
  assert.equal(drop.jumpCount, 0)
  assert.equal(drop.s.y, 1.36)
})
test('A falling runner can grab a lip and let go without immediately grabbing it again', () => {
  const g = at(4, roofStart(4))
  g.press(' ')
  const wall = lip(g.motion.r, g.motion.side, 0)
  g.motion = null
  Object.assign(g.s, {
    x: wall.edge.x + 0.48 * wall.nx,
    z: wall.edge.z + 0.48 * wall.nz,
    y: wall.edge.y - 1.2,
    heading: wall.yaw,
  })
  g.jumpCount = 1
  g.vertical = -3
  step(g, 1, 0, 1)
  assert.equal(g.motion?.catching, true)
  step(g, 11)
  assert.equal(g.motion?.kind, 'hang')
  g.press('shift')
  step(g, 4, 0, 1)
  assert.equal(g.motion, null)
})
test('Watch catches an idle thief. A timed stroke and pivot let a second boat escape and return.', () => {
  const berth = moorings(4)[0]
  const idle = at(4, berth.beach)
  idle.press('e')
  step(idle, 420)
  assert.equal(idle.s.port, 4)
  assert.equal(idle.s.coins, 88)
  assert.ok(!idle.s.skiff)
  const g = at(4, berth.beach),
    s = g.s
  g.press('e')
  for (let j = 0; j < 24 && s.skiff.watch; j++) {
    g.press(' ')
    step(g, 48, 0, 1)
  }
  assert.ok(s.skiff.streak >= 2)
  assert.equal(s.skiff.watch, null)
  assert.equal(g.action, null)
  const speed = g.speed
  g.press('f')
  step(g, 21, 1, 0)
  assert.ok(g.speed < speed * 0.35)
  s.heading = bearing(s, berth.beach)
  for (let j = 0; j < 1400 && !g.action; j++) step(g, 1, 0, 1)
  assert.equal(g.action?.[1], 'beachTender')
  const q = { ...s }
  g.press('e')
  assert.equal(s.port, 4)
  assert.equal(s.coins, 96)
  const back = reload(g)
  const b = moored(back.s, 4)[0]
  assert.ok(dist(b, q) < 0.01)
  assert.ok(b.taken)
  back.press('e')
  assert.equal(back.s.skiff.watch, null)
})
test('All supported hull types have a berth and an immediate landing', () => {
  const types = new Set()
  for (let i = 0; i < 12; i++)
    for (const b of moorings(i)) {
      const g = at(i, b.beach)
      types.add(b.type)
      g.press('e')
      g.press('e')
      assert.equal(g.s.port, i, b.id)
    }
  assert.deepEqual(types, new Set(Object.keys(hulls)))
})
