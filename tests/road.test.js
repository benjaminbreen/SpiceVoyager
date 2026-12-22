// Robbers on the inland road: who they stop, where, and what a fight settles.
import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from './script.js'
import { fightPilot } from './fightPilot.js'
import { province } from '../src/neighbours.js'
import { portPlan } from '../src/portPlan.js'
import { buyFromMaker } from '../src/makers.js'
import { homePage } from '../src/homes.js'
import { robbersOut, roadWatched, ambush, roadTick, passGate, inlandMaker } from '../src/road.js'
import { leaveFight } from '../src/combat.js'

const still = { x: 0, z: 0 }
// In the country at `port`, having just bought a workshop's lot, on a call
// when robbers are out or not as asked.
function bought(port, out = true) {
  const g = start(port)
  const s = g.s
  while (robbersOut(s) !== out) s.ship.trade.legs++
  s.country = true
  s.room = { id: inlandMaker(port).id, x: 0, z: 1.85, yaw: 0, heading: 0, side: 1 }
  const page = homePage(s, 'host')[2]
  assert.equal(page.includes('Robbers have been seen on the road'), out)
  assert.ok(buyFromMaker(s))
  s.room = null
  return g
}
const onRoad = (g) => Object.assign(g.s, ambush(g.s.port), { y: 1.36 })

test('robbers wait only where someone in the country sells a lot', () => {
  for (let port = 0; port < 12; port++) {
    const s = start(port).s
    for (let call = 0; call < 12; call++, s.ship.trade.legs++)
      if (!inlandMaker(port)) assert.ok(!robbersOut(s), 'robbers at port ' + port)
  }
  // Aceh's valley grows rice and Batavia's mills belong to others: no lot is sold at the door there.
  assert.deepEqual(
    [...Array(12).keys()].filter((i) => inlandMaker(i)),
    [3, 4, 5, 6, 7, 8, 10],
  )
})
for (const port of [3, 4, 5, 6, 7, 8, 10])
  test(province(port).name + ' · robbers wait on clear ground on the road to the gate', () => {
    const at = ambush(port)
    assert.ok(at)
    const plan = portPlan(port, true)
    for (let k = 0; k < 24; k++)
      assert.ok(plan.free(at.x + 5.2 * Math.sin(k * 0.26), at.z + 5.2 * Math.cos(k * 0.26)))
    const gate = plan.places.find((q) => q.kind === 'pass')
    const d = Math.hypot(at.x - gate.x, at.z - gate.z)
    assert.ok(d > 12 && d < 90, 'the ambush is ' + d + ' from the gate')
    const g = bought(port)
    onRoad(g)
    roadTick(g)
    assert.ok(g.fight)
    assert.equal(g.fight.stake.lots.length, 1)
    for (const e of g.fight.foes) assert.ok(Number.isFinite(e.y))
  })
test('they stop only a merchant carrying goods bought inland, once in a call', () => {
  // Nothing bought.
  const empty = start(7)
  while (!robbersOut(empty.s)) empty.s.ship.trade.legs++
  empty.s.country = true
  onRoad(empty)
  roadTick(empty)
  assert.equal(empty.fight, undefined)
  // Bought on a call when the road is quiet.
  const quiet = bought(7, false)
  onRoad(quiet)
  roadTick(quiet)
  assert.equal(quiet.fight, undefined)
  // Away from the road they are not met.
  const wide = bought(7)
  const at = ambush(7)
  Object.assign(wide.s, { x: at.x + 9, z: at.z })
  roadTick(wide)
  assert.equal(wide.fight, undefined)
  // Met once.
  const g = bought(7)
  assert.ok(roadWatched(g.s))
  onRoad(g)
  roadTick(g)
  assert.ok(g.fight)
  assert.ok(!roadWatched(g.s))
  leaveFight(g)
  onRoad(g)
  roadTick(g)
  assert.equal(g.fight, null)
})
test('goods carried through the gate are out of their reach', () => {
  const g = bought(7)
  passGate(g.s)
  g.s.country = true
  onRoad(g)
  roadTick(g)
  assert.equal(g.fight, undefined)
  assert.equal(g.s.ship.trade.lots.length, 1)
})
test('driving them off keeps the goods, and movement pays nothing', () => {
  const g = bought(7)
  const s = g.s
  const coins = s.coins
  onRoad(g)
  roadTick(g)
  for (let i = 0; i < 7200 && !g.fight.finished; i++) g.tick(1 / 60, fightPilot(g))
  assert.ok(g.fight.finished && g.fight.win)
  leaveFight(g)
  assert.equal(s.ship.trade.lots.length, 1)
  assert.equal(s.coins, coins)
})
test('losing the fight loses the goods and hurts, and handing them over only loses the goods', () => {
  const lost = bought(7)
  onRoad(lost)
  roadTick(lost)
  const life = lost.s.life.health
  for (let i = 0; i < 7200 && !lost.fight.finished; i++) lost.tick(1 / 60, still)
  assert.ok(lost.fight.finished && !lost.fight.win)
  assert.equal(lost.s.ship.trade.lots.length, 0)
  assert.ok(lost.s.life.health < life)
  assert.ok(!lost.s.life.over)

  const given = bought(7)
  onRoad(given)
  roadTick(given)
  const before = given.s.life.health
  leaveFight(given)
  assert.equal(given.s.ship.trade.lots.length, 0)
  assert.equal(given.s.life.health, before)
})
