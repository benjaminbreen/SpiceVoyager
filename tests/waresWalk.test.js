import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import {
  cargoTick,
  cargoAction,
  acceptStray,
  replaceStray,
  cancelStray,
  handleCargo,
  loose,
} from '../src/looseCargo.js'
import { stands } from '../src/rigid.js'
import { standTick } from '../src/topple.js'
import { stands as standSites } from '../src/standSites.js'

const dt = 1 / 60
function quay(port = 7, time = 8) {
  const g = new Game({
    ...newRun(1, 1679),
    port,
    x: 8,
    z: 3,
    y: 1.36,
    time,
    heading: 0,
    yaw: 0,
    weighed: true,
  })
  g.s.ship.day = 2 + time / 960
  return g
}
function pedestrian(g, p) {
  g.footTraffic = { port: g.s.port, country: !!g.s.country, at: g.s.time, elapsed: dt, count: 1, bodies: [p] }
}
function pass(more = {}) {
  const g = quay(),
    o = loose(g.s).find((q) => q.source === 'quayside')
  const p = {
    id: 411,
    lane: 'lane-1',
    key: '7-street-1-1679',
    x: o.x - 0.54,
    y: 1.36,
    z: o.z,
    vx: 1.1,
    vz: 0,
    ...more,
  }
  const start = { ...o }
  pedestrian(g, p)
  cargoTick(g, dt)
  return { g, o, p, start }
}
function settle(g) {
  for (let j = 0; j < 120; j++) {
    g.s.time += dt
    cargoTick(g, dt)
  }
}
test('An empty-handed walker knocks a jar over and can retrieve the same piece once', () => {
  const { g, o, p, start } = pass()
  assert.equal(g.strayLoad?.o, o)
  assert.equal(g.strayLoad.id, p.id)
  assert.equal(o.cause.player, false)
  assert.ok(p.jostle)
  const count = loose(g.s).length
  settle(g)
  assert.ok(o.sleep && !stands(o) && dist(o, start) > 0.3)
  assert.ok(acceptStray(g))
  assert.ok(!acceptStray(g))
  Object.assign(g.s, { x: o.x, z: o.z + 1 })
  assert.notEqual(cargoAction(g)?.[2], o)
  const saved = new Game(JSON.parse(JSON.stringify(g.s)))
  assert.equal(loose(saved.s).length, count)
  assert.equal(saved.s.holding, undefined)
  assert.equal(cargoAction(saved)?.[2]?.kind, 'jar')
  assert.ok(replaceStray(g))
  assert.equal(g.strayLoad, undefined)
  assert.ok(stands(o) && dist(o, start) < 1e-7 && !o.cause)
  assert.equal(loose(g.s).length, count)
  assert.ok(!replaceStray(g))
  g.s.time += 30
  pedestrian(g, p)
  cargoTick(g, dt)
  assert.equal(g.strayLoad, undefined)
})
test('If the player takes a loose piece first the walker cannot restore a duplicate', () => {
  const { g, o } = pass()
  settle(g)
  Object.assign(g.s, { x: o.x, z: o.z + 1 })
  handleCargo(g, ['Lift clay jar', 'pickLoad', o])
  assert.ok(o.held && g.s.holding === 'jar')
  assert.equal(g.strayLoad, undefined)
  assert.ok(!acceptStray(g) && !replaceStray(g))
})
test('Cancelling a retrieval leaves the piece on the ground, and occupied hands never volunteer', () => {
  const { g, o } = pass()
  settle(g)
  const fallen = { ...o }
  assert.ok(acceptStray(g))
  cancelStray(g)
  assert.ok(o.sleep && !o.held && dist(o, fallen) === 0)
  for (const flags of [
    { handsFull: true },
    { basket: true },
    { working: true },
    { busy: true },
    { worker: 0 },
    { lane: 'factor-1' },
    { id: -1 },
  ]) {
    const { g, o } = pass(flags)
    assert.equal(g.strayLoad, undefined)
    assert.ok(!o.gone && !o.cause)
  }
})
test('A quiet brush rocks the stall, while a hard broadside knocks it over without charging the player', () => {
  for (const speed of [1.14, 3.1]) {
    const g = quay(10),
      s = g.s,
      [p] = standSites(s.port)
    const x = Math.sin(p.yaw),
      z = Math.cos(p.yaw)
    Object.assign(s, { x: p.x - 3, z: p.z + 1 })
    const pedestrianAt = {
      id: 119,
      lane: 'lane-3',
      x: p.x + x * (p.depth / 2 + 0.29),
      y: p.y,
      z: p.z + z * (p.depth / 2 + 0.29),
      vx: -speed * x,
      vz: -speed * z,
    }
    pedestrian(g, pedestrianAt)
    standTick(g, dt, [])
    assert.ok(pedestrianAt.jostle)
    if (speed < 2) {
      assert.ok(g.trestle?.force > 0.2 && !s.topple)
      assert.ok(!s.standDay)
    } else {
      assert.equal(s.topple?.by, 'passer')
      assert.equal(s.topple.cause.player, false)
      assert.ok(!s.topple.credit)
    }
  }
})
test('Unprompted goat traffic rattles a stall, catches the opposite face on return and rolls a keg', () => {
  for (const [port, t] of [
    [10, 192],
    [10, 219],
    [6, 226],
  ]) {
    const g = quay(port, t),
      s = g.s,
      [p] = standSites(port)
    Object.assign(s, { x: p.x - 3, z: p.z + 1, y: p.y })
    const start = loose(s).map((q) => ({ ...q }))
    for (let j = 0; j < 165; j++) g.tick(1 / 30, { x: 0, z: 0 })
    if (port === 6) {
      const keg = loose(s).find((q) => q.kind === 'keg' && q.cause?.kind === 'animal')
      assert.ok(keg && !keg.cause.player && dist(keg, start[loose(s).indexOf(keg)]) > 0.15)
      assert.equal(g.strayLoad, undefined)
    } else if (t === 192) assert.ok(g.trestle && !s.topple)
    else {
      assert.equal(s.topple?.by, 'animal')
      assert.ok(!s.topple.cause.player && s.topple.spilled && !s.topple.credit)
      assert.ok(loose(s).some((q) => q.incident === s.topple.id && q.kind === 'banana'))
    }
  }
})

test('A projecting basket brushes a corner that the same passer misses on the return', () => {
  for (const handsFull of [true, false]) {
    const g = quay(10),
      [p] = standSites(g.s.port),
      x = Math.sin(p.yaw),
      z = Math.cos(p.yaw)
    Object.assign(g.s, { x: p.x - 3, z: p.z + 1 })
    pedestrian(g, {
      id: 84,
      handsFull,
      x: p.x + x * (p.depth / 2 + 0.4),
      y: p.y,
      z: p.z + z * (p.depth / 2 + 0.4),
      vx: -x * 1.3,
      vz: -z * 1.3,
    })
    standTick(g, dt, [])
    assert.equal(!!g.trestle, handsFull)
    assert.equal(g.s.topple, undefined)
    assert.equal(g.s.standDay, undefined)
  }
})
