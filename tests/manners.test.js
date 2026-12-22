import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist, walkable, target } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { portPlan } from '../src/portPlan.js'
import { streetRoute } from '../src/portWalk.js'
import { credit, standing } from '../src/shipping.js'
import { visit, regard } from '../src/goodname.js'
import { placeMark } from '../src/landmarks.js'
import { stations } from '../src/quay.js'
import { manner, caller, callSpot, callAction, answerCall, word } from '../src/manners.js'

function start(port, more = {}) {
  const said = []
  const g = new Game(
    {
      ...newRun(1, 1679),
      openVoyage: true,
      network: true,
      coins: 96,
      port,
      x: allPorts[port].x,
      z: allPorts[port].z + (port < 3 ? 9 * allPorts[port].sign : -15),
      goal: 'auto',
      ...more,
    },
    (k, v) => said.push([k, v]),
  )
  g.said = said
  g.s.ship.water = g.s.ship.food = 100
  return g
}
const name = (s, n) => credit(s, s.port, n - standing(s, s.port))
const wait = (g, seconds, input = { x: 0, z: 0 }) => {
  for (let j = 0; j < seconds * 60; j++) g.tick(1 / 60, input)
}
const stand = (g, q) => Object.assign(g.s, { x: q.x, z: q.z, y: q.y ?? g.s.y })
// Find a call of the kind a test needs. The seed decides the favour.
function calling(port, kind) {
  for (let seed = 1; seed < 40; seed++) {
    const g = start(port, { seed })
    name(g.s, 1)
    if (kind === 'stores') g.s.ship.water = 20
    if (caller(g.s)?.kind === kind) return g
  }
}

test('Each name has its own greeting, given once', () => {
  const seen = [-2, 0, 2, 4, 6].map((n) => {
    const g = start(8)
    name(g.s, n)
    const near = manner(g, 'a', g.s.x + 3, g.s.z, 0)
    const first = near[0].name
    g.s.time += 1.8
    const then = manner(g, 'a', g.s.x + 3, g.s.z, 0)?.[0].name
    g.s.time += 20
    const later = manner(g, 'a', g.s.x + 3, g.s.z, 0)?.[0].name
    return [first, then, later].join(' ')
  })
  assert.deepEqual(seen, [
    'shun shun shun',
    'glance glance glance',
    'nod glance glance',
    'wave glance glance',
    'salaam wave glance',
  ])
})
test('Nobody greets from across the square', () => {
  const g = start(8)
  name(g.s, 6)
  assert.equal(manner(g, 'a', g.s.x + 14, g.s.z, 0), null)
})

test('Low jars bring water and rice. Otherwise a caller may pass on a price', () => {
  const dry = calling(8, 'stores')
  stand(dry, callSpot(dry.s))
  dry.press('e')
  assert.equal(dry.s.ship.water, 50)
  assert.equal(caller(dry.s), null)
  const g = calling(8, 'word')
  stand(g, callSpot(g.s))
  g.press('e')
  const w = word(g.s)
  assert.deepEqual([regard(g.s).tip.key, regard(g.s).tip.to], [w.key, w.to])
  assert.ok(w.price > w.cost)
})
test('Rest heals, brings one rumour in a call, and ends when you move', () => {
  const g = start(8),
    s = g.s
  name(s, 1)
  s.life.health = 40
  g.press('t')
  wait(g, 0.1)
  assert.ok(g.sitting)
  wait(g, 6)
  assert.ok(s.life.health > 70)
  assert.ok(visit(s).heard)
  assert.equal(g.said.filter(([k]) => k === 'call').length, 1)
  const rumours = () => g.said.filter(([k]) => k === 'call').length
  wait(g, 8)
  assert.equal(rumours(), 1)
  assert.equal(s.life.health, 100)
  wait(g, 0.2, { x: 0, z: 1 })
  assert.equal(g.sitting, null)
  // Standing still sits you down again after a while.
  wait(g, 9)
  assert.ok(!g.sitting)
  wait(g, 2)
  assert.ok(g.sitting)
})
for (const { id, name } of entries)
  test(name + ' · one press climbs the ladder to the roofs', () => {
    const g = start(id),
      s = g.s,
      { climb, roof } = stations(s)
    Object.assign(s, { x: climb.x + 0.9, z: climb.z, y: climb.y, yaw: 1 })
    assert.equal(g.action?.[1], 'ladder')
    g.press('e')
    wait(g, 3)
    assert.ok(
      s.y > 3 && Math.hypot(s.x - roof.x, s.z - roof.z) < 1.4,
      [s.x - roof.x, s.y, s.z - roof.z].join(),
    )
  })
test('Nothing ashore reaches a ship at sea', () => {
  const g = start(8)
  Object.assign(g.s, { port: -1, x: 0, z: 40, y: 0 })
  assert.equal(callAction(g.s), undefined)
  assert.equal(caller(g.s), null)
  assert.doesNotThrow(() => g.action)
})

for (const { id, name: port } of entries)
  test(port + ' · someone who knows you calls from a clear spot, and a stranger is left alone', () => {
    const stranger = start(id)
    name(stranger.s, 0)
    assert.equal(caller(stranger.s), null)
    const g = calling(id, 'word'),
      s = g.s,
      spot = callSpot(s)
    assert.ok(id < 3 ? walkable(id, spot.x, spot.z, 1.2) : portPlan(id).free(spot.x, spot.z))
    s.goal = 'caller'
    assert.equal(placeMark(s).point, placeMark(s).point)
    assert.ok(dist(target(s), spot) < 0.1)
    stand(g, spot)
    assert.equal(callAction(s)[1], 'caller')
    g.press('e')
    assert.equal(caller(s), null)
    assert.equal(g.said.filter(([k]) => k === 'call').length, 1)
  })
