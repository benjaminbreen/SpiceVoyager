// What the shore does to a ship that runs into it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { portPlan } from '../src/portPlan.js'
import { reefs } from '../src/trade.js'
import { blow } from '../src/aground.js'

function sail(i, x, z, heading, speed = 0) {
  const g = new Game(newRun(0, 140))
  Object.assign(g.s, { port: -1, y: 0, foreignSea: i >= 3 ? i : null, x, z, heading, yaw: heading })
  g.speed = speed
  g.said = []
  g.notice = (t) => g.said.push(t)
  return g
}
function run(g, seconds, z = 1) {
  for (let f = 0; f < seconds * 60 && !g.s.life.wreck; f++) {
    g.s.ship.food = g.s.ship.water = 90
    g.tick(1 / 60, { x: 0, z: typeof z === 'function' ? z(g) : z })
  }
  return g
}
// Sixty paces off the beach beside a port, heading for it.
function offBeach(i) {
  const p = allPorts[i]
  return i >= 3
    ? sail(i, 70, portPlan(i).edge(70) - 60, Math.PI)
    : sail(i, p.x + 70, p.z + p.sign * 90, p.sign > 0 ? 0 : Math.PI)
}
for (const i of [0, 5, 10])
  test(
    allPorts[i].name + ': a ship driven on to the beach is hurt and thrown back, and a gentle one is not',
    () => {
      const g = run(offBeach(i), 6)
      assert.ok(g.s.ship.hull < 95 && g.s.ship.hull > 70, 'hull ' + g.s.ship.hull)
      assert.ok(g.said.some((t) => /^Ran onto the sand · hull \d+$/.test(t)))
      assert.ok(g.jar)
      const slow = run(offBeach(i), 30, (g) => (g.speed < 3 ? 0.3 : 0))
      assert.equal(slow.s.ship.hull, 100)
    },
  )
test('a rock hurts more than sand, a boat less than a ship is hurt, and braces halve it', () => {
  const g = sail(5, 0, -90, 0)
  assert.ok(blow(g.s, 'rock', 12) > 1.5 * blow(g.s, 'sand', 12))
  assert.equal(blow(g.s, 'rock', 2), 0)
  assert.equal(blow(g.s, 'sand', 3), 0)
  assert.ok(blow(g.s, 'rock', 12, true) < blow(g.s, 'rock', 12, false))
})
test('a ship that keeps hitting a rock breaks up on it', () => {
  const q = reefs[5][0]
  const g = sail(5, q.x, q.z + q.r + 14, 0)
  let blows = 0
  g.emit = (k) => (blows += k === 'aground')
  for (let n = 0; n < 30 && !g.s.life.wreck; n++) {
    Object.assign(g.s, { x: q.x, z: q.z + q.r + 14, heading: 0 })
    g.speed = 14
    run(g, 2)
  }
  assert.ok(g.s.life.wreck)
  assert.ok(blows >= 4 && blows <= 12, blows + ' blows')
})
test('boatmen fend a ship off at a port’s own landing', () => {
  for (const i of [5, 9]) assert.equal(run(sail(i, 0, -90, Math.PI), 12).s.ship.hull, 100)
})
