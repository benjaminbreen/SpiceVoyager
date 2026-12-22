import { fightPilot } from './fightPilot.js'
import { leaveFight } from '../src/combat.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { site, ports, inland, landHeight, bank, trail, camp, cave, heights } from '../src/coasts.js'
import { vegetation, rings, location, lookout, trunk } from '../src/field.js'
import { newRun, walkable, dist, bearing, clearOfBuildings, doors, homes } from '../src/world.js'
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
    for (const p of rings[i]) {
      const q = location(i, p)
      assert.ok(walkable(i, q.x, q.z, q.y))
    }
  })
  test(port.name + ' remote landing and embarkation', () => {
    const g = open([19, 0]),
      s = g.s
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
      assert.equal(g.action?.[1], 'land')
      g.press('e')
      assert.ok(s.moor, 'expected a beach at ' + [u, v])
      assert.ok(walkable(i, s.x, s.z, s.y))
      g.press('e')
      assert.equal(s.port, -1)
      assert.equal(dist(s, p), 0)
    }
  })
  test(port.name + ' rope swing lands on the terrain even before a tower unlock', () => {
    const [x, z] = rings[i][0]
    const g = open([x - 12, z]),
      s = g.s,
      q = location(i, [x, z])
    s.yaw = bearing(s, q)
    g.press('r')
    assert.ok(g.reel)
    for (let j = 0; j < 60; j++) {
      g.tick(1 / 60, { x: 0, z: 0 })
      assert.ok(s.y >= landHeight(i, s.x, s.z) - 0.1)
    }
    assert.equal(dist(s, q), 0)
    assert.equal(s.y, q.y)
  })
}
