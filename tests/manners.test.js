import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist, walkable, target } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { portPlan } from '../src/portPlan.js'
import { streetRoute } from '../src/portWalk.js'
import { credit, standing } from '../src/shipping.js'
import { visit, vouch, smudge, regard } from '../src/goodname.js'
import { lead, follow, leadMark } from '../src/leads.js'
import { stations, quayDeal } from '../src/quay.js'
import {
  manner,
  caller,
  callSpot,
  callAction,
  answerCall,
  parcelOf,
  parcelTime,
  parcelPay,
  taker,
  word,
} from '../src/manners.js'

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
    vouch(g.s, 'roof')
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
test('Nobody greets from across the square, or outside Twelve ports', () => {
  const g = start(8)
  name(g.s, 6)
  assert.equal(manner(g, 'a', g.s.x + 14, g.s.z, 0), null)
  g.s.openVoyage = false
  assert.equal(manner(g, 'a', g.s.x + 2, g.s.z, 0), null)
})

for (const { id, name: port } of entries)
  test(port + ' · a caller, a clear way to the door and time enough to earn the tip', () => {
    const stranger = start(id)
    name(stranger.s, 0)
    assert.equal(caller(stranger.s), null)
    const g = calling(id, 'carry'),
      s = g.s,
      spot = callSpot(s)
    assert.ok(id < 3 ? walkable(id, spot.x, spot.z, 1.2) : portPlan(id).free(spot.x, spot.z))
    // The mark keeps one object, so the way there is worked out once.
    s.goal = 'caller'
    assert.equal(leadMark(s).point, leadMark(s).point)
    assert.ok(dist(target(s), spot) < 0.1)
    stand(g, spot)
    assert.equal(callAction(s)[1], 'caller')
    assert.equal(g.action[1], 'caller')
    g.press('e')
    const p = parcelOf(s)
    assert.ok(p && p.sound === 3)
    assert.ok(taker(p).scale)
    assert.equal(s.goal, 'parcel')
    assert.equal(lead(s).goal, 'parcel')
    assert.equal(caller(s), null)
    if (id > 2) {
      const way = [s, ...streetRoute(s)]
      const length = way.slice(1).reduce((n, q, j) => n + dist(q, way[j]), 0)
      assert.ok(length / 5.9 < p.par, `${length.toFixed(0)} m in ${p.par} s`)
    }
    const { coins } = s
    const { pay, tip } = parcelPay(s)
    assert.equal(tip, 6)
    stand(g, { x: p.x, z: p.z, y: id < 3 ? s.y : 1.36 })
    assert.equal(g.action[1], 'parcel')
    g.press('e')
    assert.equal(parcelOf(s), null)
    assert.equal(s.coins, coins + pay)
    assert.ok(visit(s).seals.some((q) => q.kind === 'errand'))
    assert.equal(caller(s), null)
  })

test('Knocks cost the bundle, time costs the tip, and it always has a taker', () => {
  const g = calling(8, 'carry'),
    s = g.s
  stand(g, callSpot(s))
  g.press('e')
  const whole = parcelPay(s).pay
  s.time += 200
  assert.ok(parcelTime(s) < 0)
  assert.equal(parcelPay(s).pay, whole - 6)
  for (let n = 0; n < 5; n++) {
    g.hit = 1
    wait(g, 0.1)
    g.hit = 0
    wait(g, 1.2)
  }
  assert.equal(parcelOf(s).sound, 0)
  assert.ok(parcelPay(s).pay >= 3)
  assert.equal(g.said.filter(([k]) => k === 'thud').length, 3)
})
test('An ordinary jump is safe with a bundle. A roll is not', () => {
  const g = calling(8, 'carry'),
    s = g.s
  stand(g, callSpot(s))
  g.press('e')
  g.press(' ')
  wait(g, 1.5)
  assert.equal(parcelOf(s).sound, 3)
  g.roll = 0.36
  wait(g, 0.5)
  assert.equal(parcelOf(s).sound, 2)
  g.press('f')
  wait(g, 0.1)
  assert.equal(g.swing > 0, false)
})
test('Sailing sends the bundle back, and a saved game keeps it', () => {
  const g = calling(8, 'carry')
  stand(g, callSpot(g.s))
  g.press('e')
  const again = new Game(JSON.parse(JSON.stringify(g.s)))
  assert.equal(parcelOf(again.s).name, parcelOf(g.s).name)
  g.s.ship.trade.legs++
  wait(g, 0.1)
  assert.equal(g.s.parcel, null)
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
test('A sealed letter is cheered once and followed by a gift', () => {
  const g = start(8),
    s = g.s
  wait(g, 0.1)
  vouch(s, 'roof')
  wait(g, 0.1)
  assert.equal(g.emotion.name, 'salaam')
  vouch(s, 'quay')
  vouch(s, 'sight')
  wait(g, 0.1)
  assert.equal(g.emotion.name, 'cheer')
  wait(g, 0.5)
  assert.equal(manner(g, 'a', s.x + 6, s.z, 0)[0].name, 'cheer')
  wait(g, 4)
  assert.ok(!g.emotion)
  const again = new Game(JSON.parse(JSON.stringify(s)))
  wait(again, 0.3)
  assert.ok(!again.emotion && !again.party)
  s.ship.water = 40
  assert.equal(caller(s).kind, 'gift')
  stand(g, callSpot(s))
  g.press('e')
  assert.equal(s.ship.water, 70)
  assert.equal(caller(s), null)
})
test('Losing a seal drops your shoulders', () => {
  const g = start(8)
  wait(g, 0.1)
  vouch(g.s, 'roof')
  wait(g, 0.1)
  smudge(g.s)
  wait(g, 0.1)
  assert.equal(g.emotion.name, 'slump')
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
test('Another seal never takes the marker off a job already started', () => {
  const g = start(8),
    s = g.s
  const { clerk } = stations(s)
  Object.assign(s, { x: clerk.x, z: clerk.z, y: 1.36 })
  assert.ok(quayDeal(s, 'roof'))
  vouch(s, 'roof')
  follow(s)
  assert.equal(s.goal, 'quay')
  assert.equal(lead(s).label, 'Find the sorter on the roof')
  s.quay.job.roof = true
  s.quay.job.track = 'clerk'
  assert.equal(lead(s).label, 'Report to the clerk')
})
for (const { id, name } of entries)
  test(name + ' · one press climbs the ladder to the sorter', () => {
    const g = start(id),
      s = g.s,
      { climb, roof, clerk } = stations(s)
    Object.assign(s, { x: clerk.x, z: clerk.z, y: clerk.y })
    quayDeal(s, 'roof')
    Object.assign(s, { x: climb.x + 0.9, z: climb.z, y: climb.y, yaw: 1 })
    assert.equal(g.action?.[1], 'ladder')
    g.press('e')
    wait(g, 3)
    assert.ok(
      s.y > 3 && Math.hypot(s.x - roof.x, s.z - roof.z) < 1.4,
      [s.x - roof.x, s.y, s.z - roof.z].join(),
    )
    assert.equal(g.action?.[1], 'quay')
  })
test('Nothing ashore reaches a ship at sea, and other modes have no callers', () => {
  const g = start(8)
  Object.assign(g.s, { port: -1, x: 0, z: 40, y: 0 })
  assert.equal(callAction(g.s), undefined)
  assert.equal(caller(g.s), null)
  assert.equal(parcelOf(g.s), null)
  assert.doesNotThrow(() => g.action)
  const story = new Game(newRun(1, 1679))
  assert.equal(callAction(story.s), undefined)
  wait(story, 0.5)
  assert.ok(!story.emotion)
})
