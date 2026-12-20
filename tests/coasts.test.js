import { fightPilot } from './fightPilot.js'
import { leaveFight } from '../src/combat.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { site, ports, inland, landHeight, bank, trail, camp, cave, heights } from '../src/coasts.js'
import { vegetation, rings, shells, location, lookout, trunk, stage, thief } from '../src/field.js'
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
  test(
    port.name +
      ' walk from the outskirts, pursue the thief and take the trail through the cache to the lookout',
    () => {
      const g = open([22, trail(i, 22)]),
        s = g.s
      function walk(p, r = 0.32) {
        for (let j = 0; j < 600; j++) {
          let q = typeof p === 'function' ? p() : p
          if (dist(s, q) < r) return
          s.yaw = bearing(s, q)
          g.tick(1 / 60, { x: 0, z: 1 })
        }
        assert.fail('Stuck at ' + inland(i, s.x, s.z) + ' approaching ' + JSON.stringify(p))
      }
      function follow(a, b) {
        for (let u = a; u <= b; u++) {
          let v = trail(i, u)

          walk(site(i, u, v))
        }
      }
      function act(k) {
        assert.equal(g.action?.[1], 'trek')
        g.press('e')
        assert.equal(stage(s), k)
      }
      follow(23, camp[i][0])
      act(1)
      walk(() => thief(i, s.time), 2.3)
      assert.equal(g.action?.[1], 'trek')
      g.press('e')
      assert.ok(g.fight)
      assert.equal(stage(s), 1)
      for (let j = 0; j < 3600 && !g.fight.finished; j++) g.tick(1 / 60, fightPilot(g))
      assert.ok(g.fight.finished && g.fight.win)
      leaveFight(g)
      assert.equal(stage(s), 2)
      walk(site(i, ...camp[i]), 0.9)
      act(3)
      follow(camp[i][0], cave[i][0])
      act(4)
      follow(cave[i][0], lookout[i][0])
      walk(site(i, ...lookout[i]))
      act(5)
      assert.equal(s.bag.pearl, 2)
      assert.equal(s.earned, 65)
      assert.equal(g.action, null)
    },
  )
  test(port.name + ' remote landing, shell count and embarkation', () => {
    const g = open([19, 0]),
      s = g.s
    for (const p of shells(i).slice(0, 5)) {
      Object.assign(s, p)
      for (let k = 0; k < 4; k++) g.tick(1 / 60, { x: 0, z: 0 })
    }
    assert.equal(s.shells.length, 5)
    assert.equal(s.bag.pearl, 1)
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
