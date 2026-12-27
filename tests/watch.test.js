import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { callWatch, openGround } from '../src/watch.js'
import { leaveFight, wordsOf } from '../src/combat.js'
import { standing } from '../src/shipping.js'
import { allPorts } from '../src/coasts.js'
import { newRun } from '../src/world.js'
import { fightPilot } from './fightPilot.js'
const still = { x: 0, z: 0 }
// Somebody standing at the landing with the watch already called.
function caller(i, o = {}) {
  const g = new Game(newRun(3, 12)),
    p = allPorts[i]
  Object.assign(g.s, {
    port: i,
    x: p.x,
    z: p.z + p.sign * (i < 3 ? 9 : 15),
    y: i < 3 ? 1.24 : 1.36,
    foreignSea: null,
    coins: 90,
    ...o,
  })
  assert.ok(callWatch(g, { x: g.s.x + 3, z: g.s.z, y: g.s.y }))
  return g
}
const run = (g, done, pilot = () => still, most = 9000) => {
  for (let i = 0; i < most && !done(); i++) g.tick(1 / 60, pilot(g))
  assert.ok(done(), 'not reached')
}

test('In every port the watch who catch you fight as robbers do, on clear ground', () => {
  for (let i = 0; i < 12; i++) {
    const g = caller(i)
    run(g, () => g.fight, undefined, 1500)
    const c = g.fight
    assert.equal(c.kind, 'watch')
    assert.ok(c.size >= 3.9 && c.size <= 5.7, i + ' ' + c.size)
    assert.ok(c.waves.length === 2)
    // The ring stays inside the ground that was found clear.
    for (let k = 0; k < 400 && g.fight; k++) {
      g.tick(1 / 60, { x: Math.sin(k), z: 1 })
      assert.ok(Math.hypot(g.s.x - c.center.x, g.s.z - c.center.z) < c.size + 0.05)
    }
  }
})
test('Beating the watch costs standing, not silver', () => {
  const g = caller(5),
    { s } = g
  run(g, () => g.fight, undefined, 1500)
  const before = standing(s, 5),
    coins = s.coins
  run(g, () => g.fight.finished, fightPilot, 20000)
  assert.equal(g.fight.win, true)
  leaveFight(g)
  assert.equal(s.alarm, null)
  assert.equal(standing(s, 5), before - 2)
  assert.equal(s.coins, coins)
  assert.equal(g.fight, null)
})
test('Losing to the watch, or giving up, costs the fine. With no silver they take a lot', () => {
  const g = caller(5),
    { s } = g
  run(g, () => g.fight, undefined, 1500)
  const fee = s.alarm.fee
  assert.match(wordsOf(g.fight).wants, new RegExp('fine of ' + fee))
  leaveFight(g)
  assert.equal(s.coins, 90 - fee)
  assert.equal(s.alarm, null)

  const lost = caller(5)
  run(lost, () => lost.fight, undefined, 1500)
  run(lost, () => lost.fight.finished)
  assert.equal(lost.fight.win, false)
  assert.equal(lost.s.life.health, 70)
  leaveFight(lost)
  assert.equal(lost.s.coins, 90 - fee)

  const poor = caller(5, { coins: 0 })
  poor.s.ship.trade.lots = [{ key: 13, cost: 40, from: 5 }]
  run(poor, () => poor.fight, undefined, 1500)
  leaveFight(poor)
  assert.equal(poor.s.ship.trade.lots.length, 0)
})
test('A shot or a thrown spear before he arrives counts in the fight', () => {
  const g = caller(5)
  g.s.alarm.hurt = 3
  run(g, () => g.fight, undefined, 1500)
  assert.equal(g.fight.foes[0].hp, 2)
})
test('A port that knows you for trouble sends more men', () => {
  const g = caller(5)
  g.s.life.records[5] = -7
  run(g, () => g.fight, undefined, 1500)
  assert.equal(g.fight.foes.length, 2)
  assert.deepEqual(g.fight.waves[1], [2])
})
test('There is ground to fight on everywhere people walk', () => {
  for (let i = 0; i < 12; i++) {
    const p = allPorts[i],
      s = { ...newRun(0, 3), port: i }
    const q = openGround(s, { x: p.x, z: p.z + p.sign * (i < 3 ? 9 : 15) })
    assert.ok(q, 'port ' + i)
  }
})
