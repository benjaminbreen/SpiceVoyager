import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { doors, walkable, newRun, dist, spawns, windAngle, squall, target } from '../src/world.js'
import { complete, hint, puzzle, playMove, startDive, stepDive, leave, indoorPress } from '../src/work.js'
import { freeSpace, indoors } from '../src/households.js'
import { underSquall } from './squall-helper.js'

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
  assert.equal(s.coins, 150)
})
test('2,000 generated workshop orders are playable, including recovery after mistakes', () => {
  for (let seed = 0; seed < 1000; seed++) {
    for (let port of [1, 2]) {
      let s = newRun(seed % 3, seed)
      s.port = port
      s.room = { id: seed % doors[port].length }
      s.work[2] = seed % 4
      const p = puzzle(s)
      assert.deepEqual(p, puzzle(s))
      assert.ok(p.rings || p.pattern.some(Boolean))
      let won = playMove(p, port === 1 ? 1 : seed % 16)
      while (!won && p.moves < 21) {
        let [k, d] = hint(p)
        assert.ok(Number.isInteger(k))
        won = playMove(p, k, d)
      }
      assert.ok(won)
    }
  }
})
test('Dive failure, chained catches, dispatch, early arrival and no duplicate payment', () => {
  const g = new Game(newRun(1, 2)),
    s = g.s
  Object.assign(s, doors[0][0])
  g.press('e')
  startDive(g)
  stepDive(g, 25, 0, 0)
  assert.equal(g.dive, null)
  assert.equal(s.coins, 0)
  startDive(g)
  for (let b of g.dive.beds.slice(0, 4)) {
    Object.assign(g.dive, { x: b.x, z: b.z })
    stepDive(g, 0.1, 0, 0)
  }
  assert.equal(g.dive.bonus, 1)
  g.press('r')
  assert.ok(s.bag.pearl >= 2)
  const o = structuredClone(s.order)
  complete(g, true)
  assert.deepEqual(s.order, o)
  leave(g)
  assert.equal(target(s).label, 'Board for ' + ['Mannar', 'Goa', 'Sindh'][o.to[0]])
  s.port = o.to[0]
  const { x, z } = doors[s.port][o.to[1]]
  Object.assign(s, { x, z })
  g.press('e')
  Object.assign(s.room, { x: -2.4, z: -0.67 })
  const cash = s.coins
  g.press('e')
  g.press('e')
  assert.equal(s.order, null)
  assert.equal(s.deliveries, 1)
  assert.equal(s.coins, cash + o.pay + 40)
})
test('A squall rewards running downwind once per delivery', () => {
  const g = new Game(newRun(1, 27)),
    s = g.s
  Object.assign(s, { time: 35, port: -1, order: { pay: 50 } })
  underSquall(s)
  assert.equal(squall(s), 1)
  s.heading = windAngle(s)
  g.press(' ')
  g.cool = 0
  g.press(' ')
  assert.equal(s.order.pay, 70)
  assert.ok(g.cool < 2)
})
