import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { startFight, leaveFight } from '../src/combat.js'
import { dist, newRun } from '../src/world.js'
import { fightPilot } from './fightPilot.js'
const still = { x: 0, z: 0 }
function match(seed = 12, i = 0) {
  const g = new Game(newRun(i, seed))
  g.s.port = i
  startFight(g, true)
  return g
}
function step(g, n, input = still) {
  for (let i = 0; i < n; i++) g.tick(1 / 60, input)
}
function until(g, done, pilot = () => still) {
  for (let i = 0; i < 3600 && !done(); i++) g.tick(1 / 60, pilot(g))
  assert.ok(done(), 'Condition not reached in a minute of game time')
}
test('Practice waits for movement, a moving target can be released and reacquired', () => {
  const g = match(),
    c = g.fight
  step(g, 60)
  assert.equal(c.elapsed, 0)
  g.press('q')
  assert.equal(c.lock, false)
  g.press('q')
  assert.equal(c.lock, true)
  until(g, () => c.round === 1, fightPilot)
  const e = c.target
  g.press('e')
  assert.notEqual(c.target, e)
  assert.ok(c.lock)
  g.press('e')
  assert.equal(c.target, e)
})
test('Holding guard absorbs a hit but leaves less guard. A late tap earns a counter', () => {
  const g = match(),
    c = g.fight
  until(
    g,
    () => c.meter < 1,
    () => ({ ...still, guard: true }),
  )
  assert.equal(c.hp, 8)
  assert.equal(c.parries, 0)
  until(g, () => c.target.mode === 'rest')
  until(g, () => c.target.mode === 'strike')
  g.press('r')
  until(g, () => c.parries === 1)
  assert.ok(c.counter > 0)
  g.press('f')
  until(g, () => c.target.hp < 5)
  assert.equal(c.target.hp, 2)
  assert.equal(c.hp, 8)
})
test('Repeatedly holding guard eventually breaks it', () => {
  const g = match(),
    c = g.fight
  until(
    g,
    () => c.guardLock > 0,
    () => ({ ...still, guard: true }),
  )
  assert.ok(c.stun > 0)
  until(
    g,
    () => c.hp < 8,
    () => ({ ...still, guard: true }),
  )
})
test('A timed lateral dodge creates a counter and a recovery window', () => {
  const g = match(),
    c = g.fight
  c.started = true
  until(g, () => c.target.mode === 'strike')
  g.press(' ')
  step(g, 10, { x: 1, z: 0 })
  assert.ok(c.evades === 1 && c.hp === 8 && c.slow > 0 && c.counter > 0)
  const cd = c.cool
  g.press('shift')
  step(g, 8)
  assert.ok(c.cool < cd)
})
test('No reward on defeat. Retrying preserves the original trail position and awards wool once', () => {
  const g = new Game(newRun(2, 87))
  const s = g.s,
    home = { x: s.x, y: s.y, z: s.z }
  s.hikes = [1, 0, 0]
  startFight(g)
  until(g, () => g.fight.finished)
  assert.equal(s.hikes[0], 1)
  assert.equal(s.coins, 0)
  startFight(g)
  until(g, () => g.fight.finished, fightPilot)
  assert.equal(s.hikes[0], 2)
  assert.equal(s.earned, 35)
  step(g, 100)
  assert.equal(s.earned, 35)
  leaveFight(g)
  assert.equal(dist(home, g.s), 0)
  assert.equal(s.y, home.y)
})
test('The full circuit stays on the trail and ends with all opponents down', () => {
  for (let i = 0; i < 3; i++) {
    const g = match(22 + i, i),
      c = g.fight
    until(
      g,
      () => c.finished,
      (game) => {
        for (const p of [game.s, ...c.foes]) assert.ok(dist(p, c.center) <= 5.651)
        return fightPilot(game)
      },
    )
    assert.ok(c.win && c.evades && c.parries)
    assert.ok(c.foes.every((e) => e.hp === 0))
    assert.equal(g.s.coins, 0)
    assert.ok(!g.s.hikes?.some(Boolean))
  }
})
