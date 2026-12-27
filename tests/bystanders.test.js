import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { dist, newRun } from '../src/world.js'
import { loose } from '../src/looseCargo.js'
import { cleanupTick } from '../src/cleanup.js'
import { carrierTick, putBack } from '../src/spills.js'
import { livestockTick } from '../src/livestock.js'
import { fieldPosition } from '../src/farmRoutes.js'
import { fieldJobs } from '../src/countryWork.js'
import { flockPosition } from '../src/herding.js'
import { standing } from '../src/shipping.js'
import { dayPlan, quayDay } from '../src/daily.js'
import { dockTick, slingCycle } from '../src/dockIncident.js'
import { allPorts } from '../src/coasts.js'

function street(port = 4) {
  const sounds = []
  const game = new Game({ ...newRun(1, 1679), port, x: 3.5, y: 1.36, z: 4.5, yaw: 0 }, (kind, v) =>
    sounds.push({ kind, v }),
  )
  const s = game.s
  const p = { id: 4, lane: 'lane-4', key: 'helper', x: 5.64, y: 1.355, z: 0.93, yaw: 0, phase: 0 }
  const traffic = (game.footTraffic = { at: s.time, port, country: false, bodies: [p] })
  return { g: game, s, p, sounds, traffic }
}
function accident({ g, s, p }) {
  const b = {
    key: 'seller',
    lane: 'lane-33',
    port: 4,
    country: false,
    basket: true,
    time: s.time,
    x: 4.72,
    z: 0.37,
    y: 1.355,
    yaw: Math.PI / 2,
    phase: 0,
  }
  g.civilians = new Map([[b.lane, b]])
  g.crossing = { at: s.time, port: s.port, country: false, a: p, b, nx: 1, nz: 0, speed: 1.9 }
  carrierTick(g, 1 / 60, [])
  const spill = s.spill
  assert.equal(spill.cause.player, false)
  const pieces = loose(s).filter((o) => o.incident === spill.id && o.item >= 0)
  const item = pieces[0]
  Object.assign(item, { x: 6.08, y: 1.5, z: 0.93, vx: 0, vy: 0, vz: 0 })
  return { spill, pieces, item }
}
function step(scene, seconds, hz = 60) {
  const { g, s, traffic } = scene
  for (let i = 0; i < Math.round(hz * seconds); i++) {
    traffic.at = s.time += 1 / hz
    cleanupTick(g, 1 / hz)
  }
}
test('A seated spectator sees a helper recover the same fruit without player credit, even at the reach boundary', () => {
  for (const hz of [20, 30, 60, 120]) {
    const scene = street(),
      { g, s, p } = scene
    g.sitting = true
    const before = standing(s, 4)
    const { spill, item } = accident(scene)
    step(scene, 1, hz)
    assert.equal(g.cleanup.item, item)
    assert.equal(g.cleanup.id, p.id)
    step(scene, 2, hz)
    assert.ok(item.gone && item.hand)
    assert.equal(spill.recovered, 1)
    assert.equal(spill.helped, 0)
    assert.equal(spill.assisted, 1)
    assert.equal(standing(s, 4), before)
    assert.ok(!g.cleanup)
    assert.ok(s.streetDelays.helper > 1)
    assert.doesNotThrow(() => JSON.stringify(s))
  }
})
test('A full-handed passer cannot help. An interruption or player pickup cannot duplicate a piece', () => {
  for (const interrupt of ['district', 'pickup']) {
    const scene = street(),
      { g, s, p } = scene
    p.handsFull = true
    const { spill, item } = accident(scene)
    step(scene, 1.5)
    assert.equal(g.cleanup, undefined)
    p.handsFull = false
    step(scene, 0.3)
    assert.equal(g.cleanup.item, item)
    if (interrupt === 'district') s.country = true
    else putBack(s, spill, item, true)
    step(scene, 2)
    assert.ok(!g.cleanup)
    assert.equal(spill.assisted, undefined)
    assert.equal(spill.recovered, Number(interrupt === 'pickup'))
  }
})
test('The knocked jar rises, returns to its spot, and leaves both hands free', () => {
  const scene = street(3),
    { g, s, p } = scene
  Object.assign(s, { x: 8, z: 4 })
  Object.assign(p, { x: 8.58, z: 0.93 })
  const from = { x: 8.21, y: 1.65, z: 0.397, axis: 0.3 }
  const o = { ...from, kind: 'jar', x: 7.67, z: 0.17, vx: 0, vy: 0, vz: 0, sleep: true }
  loose(s).push(o)
  const job = (g.strayLoad = { id: p.id, at: s.time, port: 3, country: false, o, from })
  const modes = new Set()
  let high = 0
  for (let j = 0; j < 360; j++) {
    step(scene, 1 / 60)
    if (g.cleanup) modes.add(g.cleanup.mode)
    if (job.hand) high = Math.max(high, job.hand.y)
  }
  assert.ok(high > s.y + 0.84)
  assert.deepEqual([...modes], ['turn', 'chase', 'reach', 'lift', 'carry', 'lower', 'rise', 'home'])
  assert.ok(!g.cleanup && !g.strayLoad)
  assert.ok(dist(o, from) < 1e-6 && o.axis === from.axis)
  assert.equal(loose(s).filter((item) => item === o).length, 1)
})
test('A distant sheep answers a single call. Its displayed head turn matches the body tracked for contact', () => {
  const { g, s, sounds } = street()
  Object.assign(s, { x: -15.88, z: 17.56, country: true, time: 0 })
  s.ship.day = 0.14395
  const q = fieldJobs(4)[0]
  let listening = false
  for (let j = 0; j < 120; j++) {
    s.time += 1 / 30
    s.ship.day += 1 / 28800
    livestockTick(g, 1 / 30)
    const a = flockPosition(q, fieldPosition(q, s), 0, s)
    if (a.listen > 0.45) listening = true
    assert.equal(dist(g.livestock[0], a), 0)
  }
  assert.ok(listening)
  for (const kind of ['flock-call', 'animal-reply']) {
    const calls = sounds.filter((e) => e.kind === kind)
    assert.equal(calls.length, 1)
    assert.ok(Math.abs(calls[0].v.pan) <= 1 && calls[0].v.distance > 0)
  }
  s.country = false
  livestockTick(g, 1 / 30)
  assert.equal(g.livestock.length, 0)
})
test('A rushing passer can scatter a flock. Its own shepherd and a gentle pass cannot', () => {
  for (const speed of [0.6, 1.47]) {
    const { g, s, p, traffic } = street()
    Object.assign(s, { x: -15.88, z: 17.56, country: true, time: 0 })
    s.ship.day = 0.14395
    const q = fieldJobs(4)[0]
    const a = flockPosition(q, fieldPosition(q, s), 0, s)
    traffic.country = true
    Object.assign(p, { x: a.x - 0.63, z: a.z, walkX: speed, walkZ: 0, worker: q.worker })
    livestockTick(g, 1 / 60)
    assert.ok(!s.strays)
    delete p.worker
    s.time += 1 / 60
    livestockTick(g, 1 / 60)
    assert.ok(p.reply?.animal && p.jostle)
    if (speed > 1) {
      assert.equal(s.strays.cause.player, false)
      assert.equal(s.strays.cause.kind, 'passer')
    } else assert.ok(!s.strays)
  }
})
test('Field strokes sound on contact while working. Leaving the district silences the worker', () => {
  const { g, s, sounds } = street(8)
  Object.assign(s, { x: -4, z: 12, country: true, time: 0 })
  s.ship.day = 0
  for (let i = 0; i < 200; i++) {
    s.time += 1 / 60
    livestockTick(g, 1 / 60)
  }
  const work = () => sounds.filter((e) => e.kind === 'field-work')
  assert.equal(work().length, 2)
  assert.ok(work().every((e) => e.v.wet))
  const splashes = g.contacts.filter((o) => o.material === 'water')
  assert.equal(splashes.length, 2)
  const first = (1.5 * Math.PI) / 3.738 - fieldJobs(8)[0].x * 0.031
  assert.ok(Math.abs(splashes[0].t - first) < 1 / 60)
  s.country = false
  for (let i = 0; i < 200; i++) {
    s.time += 1 / 60
    livestockTick(g, 1 / 60)
  }
  assert.equal(work().length, 2)
})
test('The windlass sounds once under load. A hard collision with a dockhand can release it without blaming the player', () => {
  const { g, s, sounds } = street()
  const hour = dayPlan(4).start
  for (let n = 0; n < 64; n++) {
    s.ship.day = (hour - 8 + (1.25 * n) / 300) / 24
    const { hand } = slingCycle(s, 4, quayDay(s))
    Object.assign(s, { x: allPorts[4].x, z: hand.z })
    s.time += 1 / 6
    if (n === 63)
      g.crossing = {
        at: s.time,
        port: 4,
        country: false,
        speed: 2.7,
        a: { lane: 'quay-hand' },
        b: { lane: 'lane-9' },
      }
    dockTick(g, 1 / 60, [])
  }
  assert.equal(sounds.filter((e) => e.kind === 'windlass').length, 1)
  assert.equal(s.dockFall.id, 'quay-hand')
  assert.equal(s.dockFall.cause.player, false)
})
