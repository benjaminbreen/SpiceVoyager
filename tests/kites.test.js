import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { startKites, leaveKites } from '../src/kites.js'

function race(game, threshold) {
  assert.ok(startKites(game))
  const k = game.kites
  for (let n = 0; n < 950 && !k.finished; n++) {
    if (!game.motion && k.margin < threshold) game.press(' ')
    game.tick(1 / 60, { x: 0, z: 1 })
  }
  assert.ok(k.finished)
  return k
}
test('A missed jump, a finish, a faster ghost and a retry all return to the starting spot', () => {
  for (let id = 0; id < 3; id++) {
    const game = new Game(newRun(id, 5))
    const s = game.s,
      { x, y, z, yaw, heading } = s
    const before = s.bag.pearl || 0
    assert.equal(race(game, 0).win, false)
    assert.equal(race(game, 1.5).pay, 3)
    const first = s.kiteBest
    const fast = race(game, 0.9)
    assert.equal(fast.perfect, 5)
    assert.equal(fast.pay, 1)
    assert.ok(first.time > s.kiteBest.time)
    const trace = s.kiteBest.trace
    assert.ok(trace.length > 60)
    assert.equal(race(game, 1.6).record, false)
    assert.equal(s.kiteBest.trace, trace)
    assert.equal(s.bag.pearl, before + 4)
    leaveKites(game)
    assert.deepEqual([s.x, s.y, s.z, s.yaw, s.heading], [x, y, z, yaw, heading])
    assert.equal(game.motion, null)
  }
})
test('A late jump still works after walking off a ledge', () => {
  const g = new Game(newRun(1, 5))
  g.s.y += 1.2
  for (let i = 0; i < 4; i++) g.tick(1 / 60, { x: 0, z: 0 })
  assert.equal(g.jumpCount, 1)
  g.press(' ')
  assert.ok(g.vertical > 8)
})
test('A jump buffered just before landing fires once', () => {
  const g = new Game(newRun(1, 5))
  g.s.y += 0.35
  g.vertical = -7
  g.jumpCount = 1
  g.press(' ')
  assert.ok(g.jumpBuffer > 0)
  for (let i = 0; i < 6; i++) g.tick(1 / 60, { x: 0, z: 0 })
  assert.ok(g.vertical > 5)
  assert.equal(g.jumpBuffer, 0)
})
