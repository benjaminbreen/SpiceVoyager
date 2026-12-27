import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { dist, newRun } from '../src/world.js'
import { cargoRock, cargoTick, loose } from '../src/looseCargo.js'
import { Heap, gap, onEnd, shapes } from '../src/rigid.js'

const dt = 1 / 60
function atQuay(kind) {
  const g = new Game({ ...newRun(1, 1679), port: 8, x: 0, y: 1.36, z: 4, yaw: 0, heading: 0, weighed: true })
  const o = {
    kind,
    x: 0,
    y: 1.36 + shapes[kind].half[1],
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    sleep: true,
    source: 'quay',
  }
  loose(g.s).splice(0, Infinity, o)
  return { g, o }
}

test('The gap follows the rim, narrow neck, tapered heads and rounded corners after a turn', () => {
  const pot = { kind: 'pot', x: 0, y: 0, z: 0 }
  assert.ok(gap(pot, 0.48, 0.06, 0).d < 1e-6)
  const edge = gap(pot, 0.4, 0.5, 0)
  assert.ok(edge.d > 0.11 && edge.d < 0.13)
  assert.ok(Math.abs(gap({ ...pot, q: onEnd }, -0.5, 0.4, 0).d - edge.d) < 1e-6)
  assert.ok(gap({ ...pot, kind: 'keg' }, 0.36, 0.31, 0).d > 0.05)
  assert.ok(gap({ ...pot, kind: 'bale' }, 0.72, 0, 0.57).d > 0.04)
})

test('A bale meets the wall with its long edge first when turned across a lane', () => {
  function run(axis) {
    const o = { kind: 'bale', x: 0.77, y: 2, z: 0, vx: 4, vy: 0, vz: 0, sleep: false, axis }
    let wall
    new Heap().step([o], 1 / 120, {
      height: () => 0,
      blocked: (_, x) => x >= 1.5,
      wall: (_, x, y, z, vx, vz, nx) => (wall = { x, nx }),
      hit() {},
      met() {},
    })
    return { vx: o.vx, wall }
  }
  const long = run(0),
    short = run(Math.PI / 2)
  assert.ok(long.vx < 0 && long.wall.x >= 1.5 && long.wall.nx === -1)
  assert.ok(short.vx > 0 && !short.wall)
})

test('A passing sleeve rocks a planted jar more than a filled pot, leaving stock intact', () => {
  const angles = []
  for (const kind of ['jar', 'pot']) {
    const { g, o } = atQuay(kind)
    const saved = JSON.stringify(o)
    g.s.z = shapes[kind].half[2] + (kind === 'pot' ? 0.305 : 0.26)
    g.vx = 2.5
    g.vz = -1.25
    cargoTick(g, dt)
    const r = cargoRock(o, g.s.time)
    assert.ok(r && r.z < -0.98 && r.amplitude > 0.04)
    angles.push(r.amplitude)
    assert.equal(JSON.stringify(o), saved)
    assert.equal(g.runningHit, undefined)
    assert.equal(g.contacts?.[0].material, 'jar')
    assert.ok(g.contacts[0].z > shapes[kind].half[2] - 0.02)
    assert.equal(cargoRock(o, g.s.time + 1.3), undefined)
    assert.equal(cargoRock(JSON.parse(saved), g.s.time), undefined)
  }
  assert.ok(angles[0] > angles[1])
})

test('A walking foot rolls a coconut a short distance, without an extra running shove', () => {
  const { g, o } = atQuay('coconut')
  g.s.z = 0.395
  g.vz = -2.35
  cargoTick(g, dt)
  assert.ok(!o.sleep && o.vz < -0.24 && o.vz > -1.35 && Math.abs(o.w[0]) > 1)
  g.s.z = 4
  g.vz = 0
  for (let j = 0; j < 120; j++) {
    g.s.time += dt
    cargoTick(g, dt)
  }
  assert.ok(o.sleep && -o.z > 0.12 && -o.z < 1.25)
  assert.ok(!o.cause && !o.gone && !o.cracked)
})

test('Only a moving passer in this district stirs stock, never a scheduled load or fallen delivery', () => {
  for (const [source, country, vz, moves] of [
    ['quay', false, -1.9, true],
    ['quay', false, 0, false],
    ['quay', true, -1.9, false],
    ['farm', false, -2, false],
    ['skid', false, -2, false],
  ]) {
    const { g, o } = atQuay('keg')
    Object.assign(o, { source, waiting: source === 'skid' })
    g.footTraffic = {
      at: g.s.time,
      elapsed: dt,
      port: 8,
      country,
      count: 1,
      bodies: [{ x: 0, y: 1.36, z: 0.53, vx: 0, vz, radius: 0.58 }],
    }
    const from = { ...o }
    cargoTick(g, dt)
    assert.equal(!o.sleep, moves)
    assert.equal(dist(from, o) > 0, moves)
    assert.ok(!o.cause && !o.cracked && !o.gone)
  }
})

test('A hard shoulder into a heavy pot braces the player, preserving travel along the rim', () => {
  const { g, o } = atQuay('pot')
  g.s.z = 0.72
  g.speed = 8
  g.vx = 1.6
  g.vz = -7.7
  cargoTick(g, dt)
  assert.ok(g.brace?.force > 0.6 && g.brace.nz > 0.99)
  assert.equal(g.vx, 1.6)
  assert.ok(g.vz > -6 && g.vz < 0)
  assert.ok(o.cause?.player && o.vz < -3)
  assert.ok(g.contacts.some((p) => p.material === 'jar' && p.nz > 0.99))
})
