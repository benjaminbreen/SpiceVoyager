import { fightPilot } from './fightPilot.js'
import { leaveFight } from '../src/combat.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { site, ports, inland, bank, trail, camp, cave, heights } from '../src/coasts.js'
import { vegetation, location, lookout, trunk } from '../src/field.js'
import { newRun, walkable, dist, clearOfBuildings, doors, homes } from '../src/world.js'
// A pace towards deeper water.
const seaward = (i, q) =>
  Array.from({ length: 16 }, (_, k) => ({
    x: q.x + Math.sin((k * Math.PI) / 8),
    z: q.z - Math.cos((k * Math.PI) / 8),
  })).sort((a, b) => bank(i, a.x, a.z) - bank(i, b.x, b.z))[0]
// Row straight for a place until something can be done there.
function row(g, what, to) {
  for (let f = 0; f < 1800 && g.action?.[1] !== what; f++) {
    const q = to()
    g.s.heading = Math.atan2(q.x - g.s.x, g.s.z - q.z)
    g.tick(1 / 60, { x: 0, z: 0.55 })
  }
  assert.equal(g.action?.[1], what)
}
for (const [i, port] of ports.entries()) {
  const open = (uv) => new Game({ ...newRun(0, 42), port: i, goal: 'hike' + i, ...location(i, uv) })
  test(port.name + ' keeps roofs and cargo clear of neighbouring buildings', () => {
    const footprints = homes[i].map(([x, z, width, depth, r]) => ({ x, z, width, depth, r }))
    const span = (q, angle) =>
      Math.abs(Math.cos(angle - q.r)) * (q.width / 2 + 0.62) +
      Math.abs(Math.sin(angle - q.r)) * (q.depth / 2 + 0.62)
    for (const [j, q] of footprints.entries()) {
      for (const p of footprints.slice(0, j)) {
        assert.ok(
          [p.r, q.r, p.r + Math.PI / 2, q.r + Math.PI / 2].some(
            (a) => Math.abs((p.x - q.x) * Math.cos(a) - (p.z - q.z) * Math.sin(a)) > span(p, a) + span(q, a),
          ),
        )
      }
      for (const o of open([0, 0]).street.objects) {
        const dx = o.home.x - port.x - q.x,
          dz = o.home.z - port.z - q.z
        assert.ok(
          Math.abs(dx * Math.cos(q.r) - dz * Math.sin(q.r)) > q.width / 2 + 0.37 ||
            Math.abs(dx * Math.sin(q.r) + dz * Math.cos(q.r)) > q.depth / 2 + 0.37,
        )
      }
    }
  })
  test(port.name + ' has extensive dry terrain and clear thresholds', () => {
    const land = heights[i].filter((h) => h > 0.16)
    assert.ok(land.length > 14500)
    for (const q of vegetation(i)) {
      assert.ok(clearOfBuildings(i, q.x, q.z, q.space))
      assert.ok(doors[i].every((p) => dist(p, q) > q.space + 1.3))
      assert.ok(trunk(i, q.x, q.z))
    }
  })
  test(port.name + ' remote landing and embarkation', () => {
    const g = open([19, 0]),
      s = g.s
    let tried = 0
    for (let u = 50; u < 193; u += 17) {
      // Goa's old southern beaches are now streets. Probe the river bank instead.
      const direction = i === 1 ? -1 : 1
      let v = direction * -77
      for (let j = 0; j < 1550; j++) {
        const q = site(i, u, v)
        if (bank(i, q.x, q.z) >= -2.4) break
        v += direction * 0.1
      }
      const p = site(i, u, v)
      Object.assign(s, p, { port: -1, y: 0 })
      // The probe stops in the shallows. The ship anchors a little farther out.
      for (let r = 0; r < 60 && g.action?.[1] !== 'anchor'; r++) Object.assign(s, seaward(i, s))
      // Too close to a ship at anchor to lie here.
      if (g.action?.[1] === 'hailShip') continue
      tried++
      assert.equal(g.action?.[1], 'anchor', 'expected a beach near ' + [u, v])
      const at = { x: s.x, z: s.z }
      g.press('e')
      assert.ok(s.skiff?.own && s.moor)
      row(g, 'beachTender', () => s.skiff.beach)
      g.press('e')
      assert.equal(s.port, i)
      assert.ok(walkable(i, s.x, s.z, s.y))
      assert.equal(g.action?.[1], 'takeTender')
      g.press('e')
      row(g, 'boardShip', () => s.moor)
      g.press('e')
      assert.equal(s.port, -1)
      assert.equal(s.moor, null)
      assert.equal(dist(s, at), 0)
    }
    assert.ok(tried >= 7, tried + ' beaches')
  })
}
