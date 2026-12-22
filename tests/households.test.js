import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { doors, walkable, newRun, dist, pt } from '../src/world.js'
import { freeSpace, indoors } from '../src/households.js'

// A point on open ground in each of the three western ports.
const spawns = [pt(0, 9), pt(-50, 956), pt(-19, -1114)]
test('All 14 thresholds connect to walkable streets, interior stations and saves', () => {
  const game = new Game(newRun(0, 128)),
    s = game.s
  for (let [i, hs] of doors.entries()) {
    let pts = [spawns[i]],
      seen = new Set()
    for (let p of pts) {
      for (let [u, v] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ]) {
        let x = p.x + u,
          z = p.z + v,
          k = x + ',' + z
        if (!seen.has(k) && walkable(i, x, z, 1.22)) {
          seen.add(k)
          pts.push({ x, z })
        }
      }
    }
    for (let h of hs) {
      let pos = pts.find((p) => dist(p, h) < 0.56)
      assert.ok(pos, h.title)
      Object.assign(s, pos, { port: i, y: 1.22 })
      assert.equal(game.action[1], 'door')
      game.press('e')
      assert.equal(s.room.id, h.id)
      const copy = new Game(JSON.parse(JSON.stringify(s)))
      assert.deepEqual(copy.s.room, s.room)
      for (const [x, kind] of [
        [-2.65, 'host'],
        [3.25, 'shelf'],
      ]) {
        assert.ok(freeSpace(x, -0.65, s.room.side))
        Object.assign(s.room, { x, z: -0.65 })
        assert.equal(indoors(s.room), kind)
        game.press('e')
        game.press('e')
      }
      game.press('r')
      assert.ok(!s.room)
      assert.ok(walkable(s.port, s.x, s.z, 1.22))
    }
  }
  assert.equal(s.visits.length, 14)
  assert.equal(s.notes.length, 14)
  // Recording an object pays nothing.
  assert.equal(s.coins, 0)
})
