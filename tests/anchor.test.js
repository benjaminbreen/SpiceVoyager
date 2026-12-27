// Anchoring off a beach, going in by boat, and what the wind may do meanwhile.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist, target } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import {
  anchorage,
  anchorTick,
  cargoToLand,
  besideShip,
  dropAnchor,
  exposure,
  inDanger,
  lying,
} from '../src/anchor.js'
import { landUnseen, landedUnseen, seenLanding } from '../src/customs.js'
import { damagePlayer } from '../src/shipping.js'
import { portPlan } from '../src/portPlan.js'
import { invoice } from '../src/trade.js'

// A ship close to the beach `dx` paces along from a port, where she can anchor.
function off(i, dx, more = {}) {
  const p = allPorts[i],
    g = new Game({ ...newRun(0, 140 + i), ...more }),
    s = g.s
  const z = p.z - p.sign * 20
  Object.assign(s, { port: -1, y: 0, foreignSea: i >= 3 ? i : null, x: p.x + dx, z, heading: 0.4, yaw: 0.4 })
  for (let n = 0; n < 160 && g.action?.[1] !== 'anchor'; n++) s.z += p.sign
  g.said = []
  g.notice = (t) => g.said.push(t)
  return g
}
function row(g, what, to) {
  for (let f = 0; f < 1800 && g.action?.[1] !== what; f++) {
    g.s.heading = Math.atan2(to.x - g.s.x, g.s.z - to.z)
    g.tick(1 / 60, { x: 0, z: 0.55 })
  }
  assert.equal(g.action?.[1], what)
}
function goAshore(g) {
  g.press('e')
  row(g, 'beachTender', g.s.skiff.beach)
  g.press('e')
}
for (const [i, p] of allPorts.entries())
  test(p.name + ': anchor off a beach, row in, row out and sail on', () => {
    const dx = [44, 66, -44, 66, 66, 66, 66, 66, 66, 66, 88, 66][i]
    const g = off(i, dx),
      s = g.s,
      at = { x: s.x, z: s.z }
    assert.equal(g.action?.[1], 'anchor')
    goAshore(g)
    assert.equal(s.port, i)
    assert.ok(s.visited.includes(i))
    assert.equal(s.skiff, null)
    assert.deepEqual([lying(s).x, lying(s).z], [at.x, at.z])
    // A save taken here comes back with the ship and the boat where they were.
    const again = new Game(JSON.parse(JSON.stringify(s)))
    assert.equal(again.action?.[1], 'takeTender')
    assert.match(again.action[0], /^Row out to your ship/)
    again.press('e')
    row(again, 'boardShip', at)
    again.press('e')
    assert.equal(again.s.port, -1)
    assert.equal(again.s.moor, null)
    assert.deepEqual([again.s.x, again.s.z], [at.x, at.z])
  })
test('a player who swims back to the ship at a foreign port sails off from that port', () => {
  const g = off(9, 66)
  const s = g.s
  goAshore(g)
  // Swimming, she is found by her side and does not let the swimmer through it.
  for (let f = 0; f < 2400 && g.action?.[1] !== 'boardShip'; f++) {
    s.yaw = s.heading = Math.atan2(s.moor.x - s.x, s.z - s.moor.z)
    g.tick(1 / 60, { x: 0, z: 1 })
  }
  assert.ok(g.swimming)
  assert.equal(g.action?.[1], 'boardShip')
  assert.ok(besideShip(s, 9, s.x, s.z) >= 1)
  g.press('e')
  assert.equal(s.foreignSea, 9)
  assert.equal(s.moor, null)
  s.heading = s.yaw = 0
  for (let f = 0; f < 300; f++) g.tick(1 / 60, { x: 0, z: 1 })
  assert.ok(s.ship.hull > 99.9)
})
test('if the boat is lost on the way in, the crew bring the ship round once the player is ashore', () => {
  for (const i of [0, 9]) {
    const g = off(i, 66)
    const s = g.s
    g.press('e')
    s.skiff.hull = 1
    damagePlayer(g, 5, 'Stove in')
    assert.ok(s.life.wreck && s.moor)
    assert.ok(new Game(JSON.parse(JSON.stringify(s))).s.moor)
    for (let f = 0; f < 3600 && s.life.wreck; f++) {
      const { shore } = s.life.wreck
      s.yaw = s.heading = Math.atan2(shore.x - s.x, s.z - shore.z)
      g.tick(1 / 60, { x: 0, z: 1 })
    }
    assert.equal(s.port, i)
    assert.equal(s.moor, null)
    assert.ok(s.visited.includes(i))
    s.goal = 'outward'
    assert.ok(Number.isFinite(target(s).x))
  }
})
test('a passage ends on the beach as it does at the landing', () => {
  const g = off(9, 66)
  const s = g.s
  s.ship.trade.approach = { to: 9, risk: 1 }
  s.course = 9
  goAshore(g)
  assert.equal(s.ship.trade.approach, null)
  assert.equal(s.port, 9)
})
test('with dutiable cargo the player is asked first, and goods landed unseen pay nothing', () => {
  const g = off(9, 190)
  const s = g.s
  s.ship.trade.lots.push({ key: 20, cost: 30, owed: 0, from: 8, id: 91, sailed: true })
  let asked = 0
  g.emit = (k) => (asked += k === 'anchor')
  g.press('e')
  assert.equal(asked, 1)
  assert.equal(s.skiff ?? null, null)
  g.emit = () => {}
  while (seenLanding(s, 9, anchorage(s))) s.ship.trade.legs++
  const beach = anchorage(s)
  assert.ok(dropAnchor(g, true))
  row(g, 'beachTender', beach)
  g.press('e')
  assert.ok(landedUnseen(s))
  assert.equal(invoice(s, 9).duty, 0)
  assert.ok(g.said.some((t) => /nobody saw it/.test(t)))
})
test('once the watch has listed the cargo, a second boat cannot land it unseen', () => {
  const g = off(4, 66),
    s = g.s
  s.ship.trade.lots = [{ id: 1, key: 1, from: 0, cost: 12 }]
  assert.ok(cargoToLand(s))
  const at = { x: s.x, z: s.z, port: s.port }
  Object.assign(s, allPorts[4].market, { port: 4 })
  landUnseen(s, 50, allPorts[4].dock)
  s.customs.inspected = true
  Object.assign(s, at)
  assert.ok(!landedUnseen(s, 4))
  assert.ok(!cargoToLand(s))
})
test('the wind can only drag a ship towards land it blows on to', () => {
  const g = off(11, 66)
  const s = g.s
  goAshore(g)
  const m = s.moor
  // Put a fixed wind over her, first off the land and then on to it.
  const blow = (force, lee, seconds) => {
    for (let t = 0; t < seconds; t += 0.1) {
      s.time += 0.1
      g.air = { force, angle: exposure(s, 11, m.x, m.z).angle, lee, of: m, at: s.time }
      anchorTick(g, 0.1)
    }
  }
  blow(2, Infinity, 90)
  assert.ok(!inDanger(s))
  const before = { x: m.x, z: m.z }
  blow(1.1, 20, 90)
  assert.ok(!inDanger(s))
  assert.equal(dist(before, m), 0)
  blow(2, 20, 20)
  assert.ok(m.dragging)
  assert.ok(g.said.some((t) => /straining/.test(t)))
  assert.ok(g.said.some((t) => /dragging/.test(t)))
  assert.match(target(s).label, /Row out to your ship/)
  blow(2, 20, 600)
  assert.ok(m.aground)
  assert.equal(s.ship.hull, 6)
  assert.ok(!s.life.wreck)
  // The wind drops. She floats, and can be boarded.
  blow(1, Infinity, 2)
  assert.ok(!inDanger(s))
})
test('the crew bring the ship round to the landing, but not while she drags in a gale', () => {
  const g = off(11, 66)
  const s = g.s
  goAshore(g)
  const landing = portPlan(11).stops.find((q) => q.n === 4)
  Object.assign(s, { x: landing.x, z: landing.z, y: 1.36 })
  assert.equal(g.action?.[1], 'sendShip')
  const day = s.ship.day
  g.press('e')
  assert.equal(s.moor, null)
  assert.ok(s.ship.day > day && s.ship.day < day + 0.2)
  assert.equal(g.action?.[1], 'launch')
})
