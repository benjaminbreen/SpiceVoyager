import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Group } from 'three'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import { contactRigs } from '../src/citizen.js'
import { paintPeople } from '../src/peoplePoses.js'
import { pedestrians, crossingTick } from '../src/crossings.js'
import { portPlan } from '../src/portPlan.js'
import { streetCast } from '../src/appearance.js'
import { crowdPose } from '../src/watch.js'

function road(port = 5, x = 24, z = 4.5) {
  const sounds = []
  const g = new Game({ ...newRun(1, 1679), port, x, y: 1.36, z, yaw: 0 }, (name, data) => {
    if (name === 'jostle') sounds.push(data)
  })
  const scene = new Scene()
  const people = [3, 6].map((slot) => {
    const actor = new Group()
    scene.add(actor)
    actor.userData.resident = port + '-street-' + slot + '-1679'
    const rig = { head: new Group(), spine: new Group(), hips: new Group(), legs: [] }
    rig.arms = [-1, 1].map((s) => ({ s, upper: new Group(), lower: new Group(), hand: new Group() }))
    contactRigs.set(actor, rig)
    return { actor, rig, slot }
  })
  const frame = (positions, paint = () => {}) => {
    for (const [j, { actor, slot }] of people.entries()) {
      const [x, z, basket, y = 1.355] = positions[j]
      actor.position.set(x, y, z)
      actor.rotation.y = j ? -Math.PI / 2 : Math.PI / 2
      const id = 'lane-' + slot
      crowdPose(g, id, actor)
      actor.userData.loaded = basket
      if (basket)
        Object.assign(g.civilians.get(id), {
          basket, key: actor.userData.resident, yaw: actor.rotation.y, pace: 0.7, phase: 2.31,
        })
    }
    paintPeople({ paint }, g, scene, null, 1, people)
  }
  return { g, s: g.s, sounds, people, frame }
}

test('On a clear road both walkers yield, keep their side and settle back on the route', () => {
  const { g, s, sounds, frame, people } = road()
  const dt = 1 / 60
  let closest = Infinity
  for (let j = 0; j < 239; j++) {
    s.time += dt
    const x = j * dt - 1.8
    frame([[25 + x, 1], [25 - x, 1]], () => {
      const [a, b] = pedestrians(g)
      closest = Math.min(closest, dist(a, b))
      assert.ok(a.z >= 1 && b.z <= 1)
      assert.equal(people[0].actor.position.z, a.z)
      assert.equal(g.civilians.get(a.lane).z, a.z)
    })
    crossingTick(g, dt)
  }
  assert.ok(closest > 0.68)
  assert.equal(sounds.length, 0)
  assert.ok(pedestrians(g).every((p) => p.z === 1))
})

test('An unassisted walk in Mocha gives one collision, the carrier drops fruit, and a free hand gestures', () => {
  for (const fps of [30, 60]) {
    const { g, s, sounds, people, frame } = road()
    const plan = portPlan(s.port, false),
      cast = streetCast(plan, 1679)
    s.time = 13.45
    let raised = 0
    for (let j = 0; j < 3 * fps; j++) {
      const poses = people.map(({ slot }) => {
        const [x, z, u, v] = plan.walks[slot]
        const phase = (s.time * 2.95) / Math.hypot(x - u, z - v) + slot * 3.43
        const f = 0.5 + 0.5 * Math.sin(phase)
        return [x + f * (u - x), z + f * (v - z), cast[slot].work === 'basket']
      })
      if (s.spill) poses[0] = [s.spill.x, s.spill.z, false]
      frame(poses, () => {
        for (const a of people[1].rig.arms) raised = Math.max(raised, -a.lower.rotation.x)
      })
      for (let n = 0; n < 60 / fps; n++) g.tick(1 / 60, { x: 0, z: 0 })
    }
    const hit = g.crossing
    assert.equal(hit.a.lane, 'lane-3')
    assert.equal(hit.b.lane, 'lane-6')
    assert.equal(hit.a.key, cast[3].key)
    assert.equal(hit.a.basket, true)
    assert.ok(dist(hit.a, hit.b) < 0.66)
    assert.ok(hit.speed > 1.55 && hit.at > 14.5 && hit.at < 14.7)
    assert.equal(s.spill?.lane, 'lane-3')
    assert.equal(s.spill?.cause?.player, false)
    assert.equal(g.shoulder, undefined)
    assert.equal(s.alarm, undefined)
    assert.equal(sounds.length, 1)
    assert.ok(sounds[0].distance > 3 && sounds[0].pan > 0)
    assert.ok(raised > 1)
    assert.ok(people[1].rig.arms.every((a) => Math.abs(a.lower.rotation.x) < 0.001))
    assert.ok(!JSON.stringify(hit).includes('actor'))
  }
})

test('Parallel walkers, a sudden shift and a different floor never start an incident', () => {
  const { g, s, frame, sounds } = road()
  const dt = 1 / 60
  for (let j = 0; j < 150; j++) {
    s.time += dt
    const x = 24 + j * dt
    frame([[x, 1], [x + 0.04, 1.28]])
    crossingTick(g, dt)
  }
  s.time += dt
  frame([[25, 1], [25.6, 1]])
  crossingTick(g, dt)
  for (let j = 0; j < 15; j++) {
    s.time += dt
    frame([[25 + j * 0.034, 1], [25.6 - j * 0.034, 1, false, 3.4]])
    crossingTick(g, dt)
  }
  assert.equal(g.crossing, undefined)
  assert.equal(sounds.length, 0)
  s.country = true
  assert.equal(pedestrians(g).length, 0)
  s.country = false
  s.time += 0.3
  assert.equal(pedestrians(g).length, 0)
})

test('A home-port Cannon walker is the same body in the street roster and receives an impulse', () => {
  const g = new Game({ ...newRun(1, 1679), port: 0, x: 4, y: 1.245, z: 10 })
  const street = g.street,
    b = street.walkers[1]
  const { x, z } = b.body.position
  const a = {
    id: 372, key: 'roamer', lane: 'lane-1', x: x - 0.59, z, y: 1.24, routeX: x - 0.59, routeZ: z,
    walkX: 2, walkZ: 0, vx: 2, vz: 0, sx: 0, sz: 0,
  }
  g.footTraffic = { at: g.s.time, port: 0, country: false, bodies: [a] }
  const p = pedestrians(g).find((q) => q.id === -2)
  assert.equal(p.key, '0-street-1')
  assert.equal(p.x, x)
  crossingTick(g, 1 / 60)
  assert.equal(g.crossing.b.id, -2)
  assert.ok(b.body.velocity.x > 0.5)
  assert.equal(b.jostle.id, -2)
  b.hired = true
  assert.ok(!pedestrians(g).includes(p))
})
