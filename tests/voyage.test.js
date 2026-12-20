import { gate, castOff, advancePassage } from '../src/trade.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import {
  newRun,
  scales,
  dist,
  pt,
  bearing,
  wrap,
  ports,
  priest,
  waves,
  tracks,
  goat,
  vanes,
  solved,
  qualifies,
  allSold,
  whale,
  target,
  walkable,
} from '../src/world.js'

function pilot(g) {
  let s = g.s
  function tick(x = 0, z = 0, slow = false) {
    g.tick(1 / 60, { x, z, slow })
  }
  function wait(f = 64) {
    for (let i = 0; i < f; i++) tick()
  }
  function walk(p, r = 1.65, slow = false) {
    for (let j = 0; j < 480 && dist(s, p) > r; j++) {
      let ang = bearing(s, p) - s.yaw
      tick(Math.sin(ang), Math.cos(ang), slow)
    }
    assert.ok(dist(s, p) <= r + 0.05, 'walk from ' + s.x + ',' + s.z + ' to ' + p.x + ',' + p.z)
    wait(40)
  }
  function sail(p, r = 5) {
    for (let i = 0; i < 2200 && dist(s, p) > r; i++) {
      let d = wrap(bearing(s, p) - s.heading)
      tick(Math.max(-1, Math.min(1, d * 15)), Math.abs(d) < 0.32 ? 1 : 0)
    }
    assert.ok(dist(s, p) <= r + 0.1, 'sail from ' + s.x + ',' + s.z + ' to ' + p.x + ',' + p.z)
  }
  function act(k) {
    assert.equal(g.action?.[1], k, 'expected ' + k + ' at ' + s.x + ',' + s.z)
    g.press('e')
  }
  function grapple() {
    assert.ok(g.canHook)
    g.press('r')
    wait()
    assert.equal(s.y, 4.8)
  }
  function hit() {
    g.press('f')
    wait(28)
  }
  return { tick, wait, walk, sail, act, grapple, hit }
}
for (let id = 0; id < 3; id++)
  test('Complete a crossing on foot and by sea as traveler ' + id, () => {
    let events = [],
      g = new Game(newRun(id, 139 + id), (k) => events.push(k)),
      s = g.s
    let { walk, sail, wait, act, hit, grapple, tick } = pilot(g)
    walk(scales)
    assert.ok(!g.canHook)
    act('weigh')
    assert.ok(!s.weighed)
    for (let i = 0; i < s.mass; i++) hit()
    act('weigh')
    assert.ok(s.weighed)
    walk(pt(-6, -3))
    grapple()
    act('cinnamon')
    walk(pt(0, -1))
    walk(ports[0].market, 2.8)
    act('market')
    g.sell('cinnamon')
    walk(pt(0, -4))
    walk(ports[0].dock, 4)
    act('sail')
    sail(waves[0], 3)
    for (let j = 0; j < 2700 && s.trail < 4; j++) {
      let w = whale(s),
        d = wrap(bearing(s, w) - s.heading)
      tick(Math.max(-1, Math.min(1, d * 8)), Math.abs(d) < 0.45 && dist(s, w) > 6 ? 0.86 : 0)
    }
    assert.equal(s.trail, 4)
    sail(waves[4], 4.5)
    act('ambergris')
    sail(gate(0), 4)
    assert.ok(castOff(g, 1, false))
    assert.ok(advancePassage(g))
    sail(ports[1], 25)
    act('land')
    walk(pt(-50, 954))
    walk(priest)
    act('priest')
    g.talk()
    assert.equal(g.canHook, false)
    for (let [j, v] of vanes.entries()) {
      walk(v)
      for (let k = 0; k < 4 && s.mirrors[j] !== 1 - j; k++) hit()
    }
    assert.ok(solved(s))
    grapple()
    act('letter')
    walk(priest)
    act('priest')
    g.talk()
    assert.ok(s.bag.bark)
    walk(pt(-50, 955))
    walk(ports[1].dock, 4)
    act('sail')
    sail(gate(1), 4)
    assert.ok(castOff(g, 2, false))
    assert.ok(advancePassage(g))
    sail(ports[2], 24)
    act('land')
    walk(tracks[0])
    act('track')
    walk(tracks[1])
    act('track')
    walk(pt(-20, -1122))
    grapple()
    act('track')
    walk(pt(-24, -1135))
    walk(goat, 3, true)
    wait()
    act('hunt')
    walk(pt(-25, -1134))
    walk(pt(-23, -1124))
    walk(ports[2].market, 2.6)
    act('market')
    for (let k of ['ambergris', 'bezoar', 'bark']) {
      g.sell(k)
      g.finish()
    }
    assert.ok(qualifies(s))
    assert.ok(allSold(s))
    assert.ok(s.record > 0)
    assert.equal(events.filter((e) => e === 'record').length, 1)
  })
test('Seed variations have consistent reachable mirror and scale puzzles', () => {
  let orders = new Set()
  for (let j = 0; j < 250; j++) {
    let s = newRun(0, j)
    assert.deepEqual(s, newRun(0, j))
    assert.ok(s.mass >= 2 && s.mass <= 6)
    assert.ok(!solved(s))
    orders.add(s.mass)
    for (let p of [scales]) assert.ok(walkable(0, p.x, p.z, 1.22))
    for (let p of vanes) assert.ok(walkable(1, p.x, p.z, 1.22))
  }
  assert.ok(orders.size > 1)
})
test('Kit vaults twice. Other travelers have one jump.', () => {
  for (let id = 0; id < 3; id++) {
    let g = new Game(newRun(id, 42))
    g.press(' ')
    g.press(' ')
    g.press(' ')
    assert.equal(g.jumpCount, id === 0 ? 2 : 1)
    pilot(g).wait(100)
    assert.equal(g.jumpCount, 0)
  }
})
test('Selling one item cannot pay twice', () => {
  let g = new Game(newRun(2, 3))
  g.reward('pearl')
  g.sell('pearl')
  let value = g.s.coins
  g.sell('pearl')
  assert.equal(g.s.coins, value)
  assert.ok(value >= 30)
})

import { steps, runGate } from '../src/world.js'
for (let id of [0, 1, 2])
  test('Five jumps and pearl reward ' + id, () => {
    let s = newRun(id, 891),
      g = new Game(s),
      { tick, wait, hit } = pilot(g)
    Object.assign(s, runGate)
    hit()
    for (let q of steps) {
      assert.ok(s.trial)
      g.press(' ')
      for (let i = 0; i < 56; i++) {
        let a = bearing(s, q) - s.yaw
        if (dist(s, q) < 0.13) tick()
        else tick(Math.sin(a), Math.cos(a))
      }
    }
    assert.ok(s.bestRun < 22)
    assert.equal(s.bag.pearl, 4)
    assert.equal(s.trial, null)
  })

import { Pad } from '../src/pad.js'
test('Controller input is edge triggered and cleared on disconnect', () => {
  let pad = new Pad(),
    events = []
  let device = {
    axes: [-0.7, 1, 0.1, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 2 })),
  }
  for (let j = 0; j < 3; j++)
    pad.sample(
      'play',
      (k) => events.push(k),
      () => {},
      device,
    )
  assert.deepEqual(events, ['f'])
  assert.equal(pad.turn, 0)
  assert.ok(pad.x < 0)
  pad.clear()
  assert.equal(pad.z, 0)
})

test('One timed pearl per port, with retries after a miss', () => {
  const game = new Game(newRun(1, 1)),
    s = game.s
  const { wait } = pilot(game)
  s.weighed = true
  for (let [frames, count] of [
    [4, 0],
    [31, 1],
    [31, 1],
  ]) {
    Object.assign(s, { x: -6, z: -3, y: 1.22 })
    game.press('r')
    wait(frames)
    game.press(' ')
    wait()
    assert.equal(s.bag.pearl || 0, count)
    assert.equal(s.y, 4.8)
  }
})
