import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Group } from 'three'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import { markWorker, paintPeople } from '../src/peoplePoses.js'
import { peopleContact } from '../src/peopleContact.js'
import { passing } from '../src/citizen.js'
import { dayPlan, quayDay } from '../src/daily.js'
import { slingCycle } from '../src/dockIncident.js'

const dt = 1 / 60
const forward = { x: 0, z: 1, sprint: true }
const view = { paint() {} }
function square(x = 0, z = 1.6) {
  const g = new Game({ ...newRun(1, 1679), port: 4, x, y: 1.36, z, yaw: 0, heading: 0 })
  const scene = new Scene(),
    actor = new Group()
  scene.add(actor)
  actor.position.y = 1.36
  const frame = (v = view) => paintPeople(v, g, scene, null, 1, [{ actor }])
  return { g, s: g.s, scene, actor, frame }
}

test('A direct sprint stops at a shoulder, glancing steps slide past, and no actor enters the save', () => {
  const { g, s, actor, frame } = square()
  for (let j = 0; j < 60; j++) {
    frame()
    g.tick(dt, forward)
  }
  assert.ok(Math.abs(s.z - 0.58) < 1e-6)
  assert.equal(g.shoulder.id, actor.id)
  assert.ok(g.shoulder.at < 0.5)
  assert.ok(!JSON.stringify(s).includes('footTraffic'))
  assert.equal(s.alarm, undefined)
  for (let j = 0; j < 39; j++) {
    frame()
    g.tick(dt, { x: 0.53, z: 1 })
    assert.ok(dist(actor.position, s) > 0.579)
  }
  assert.ok(s.z < 0)
})

test('An entire swept step cannot tunnel through someone, but feet above their head clear them', () => {
  const { g, s, actor, frame } = square()
  s.z = -0.7
  frame()
  peopleContact(g, 0, 0.7, 0.1)
  assert.ok(s.z > 0.57)
  const original = actor.quaternion.clone()
  s.time += 0.085
  frame({
    paint() {
      assert.ok(original.angleTo(actor.quaternion) > 0.05)
    },
  })
  assert.ok(actor.quaternion.equals(original))
  s.z = -0.7
  s.y += 1.7
  peopleContact(g, 0, 0.7, 0.1)
  assert.equal(s.z, -0.7)
})

test('A shared performance supplies one contact per person in world space and none when hidden', () => {
  const { g, scene, actor, frame } = square()
  actor.visible = false
  const troupe = new Group(),
    a = new Group(),
    b = new Group()
  troupe.position.set(1, 1.36, 0)
  troupe.rotation.y = Math.PI / 2
  scene.add(troupe)
  troupe.add(a, b)
  a.position.z = -1
  b.position.z = 1
  markWorker(troupe, a)
  markWorker(troupe, b)
  passing.add(troupe)
  try {
    frame()
    const f = g.footTraffic
    assert.equal(f.count, 2)
    assert.ok(Math.abs(f.bodies[0].x) < 1e-6)
    assert.equal(f.bodies[1].x, 2)
    troupe.visible = false
    frame()
    assert.equal(f.count, 0)
  } finally {
    passing.delete(troupe)
  }
})

test('A moving carrier nudges a bystander, old poses cannot block a different road', () => {
  const { g, s, actor, frame } = square(0, 0.65)
  actor.position.z = 0.09
  frame()
  g.tick(dt, { x: 0, z: 0 })
  assert.ok(s.z > 0.66)
  s.z = 0.49
  s.country = true
  peopleContact(g, 0, 0.66, dt)
  assert.equal(s.z, 0.49)
  s.country = false
  s.time += 0.25
  peopleContact(g, 0, 0.66, dt)
  assert.equal(s.z, 0.49)
})

test('A porter passes a stationary player without carrying them along his whole route', () => {
  const { g, s, actor, frame } = square(0, 0.76)
  for (let n = 0; n < 115; n++) {
    actor.position.z = n * 0.026
    frame()
    peopleContact(g, s.x, s.z, dt)
    assert.ok(dist(actor.position, s) > 0.579)
  }
  assert.ok(Math.abs(s.x) > 0.579)
  assert.ok(s.z < 1.4)
})

test('Solid pedestrians still spill fruit on a hard hit and let the player catch a slipping line', () => {
  const { g, s, actor, frame } = square()
  s.ship.day = 0.12
  g.civilians = new Map()
  for (let n = 0; n < 24 && !s.spill; n++) {
    frame()
    g.civilians.set('lane-1', {
      x: 0,
      y: 1.36,
      z: 0,
      basket: true,
      country: false,
      time: s.time,
      port: 4,
      yaw: Math.PI,
      phase: 0,
      pace: 0.4,
      key: 'test',
      name: 'Aisha',
    })
    g.tick(dt, forward)
  }
  assert.equal(s.spill?.lane, 'lane-1')
  assert.ok(dist(actor.position, s) > 0.57)
  const quay = square(),
    q = quay.s
  q.port = 7
  q.ship.day = (dayPlan(7).start - 8 + (1.25 * 0.53) / 3) / 24
  const { hand } = slingCycle(q, 7, quayDay(q))
  Object.assign(q, { x: hand.x, z: hand.z + 1.34 })
  quay.actor.userData.contactRadius = 0.43
  for (let n = 0; n < 35 && !q.dockFall; n++) {
    const p = slingCycle(q, 7, quayDay(q)).hand
    quay.actor.position.set(p.x, 1.36, p.z)
    quay.frame()
    quay.g.tick(dt, forward)
  }
  assert.equal(quay.g.action?.[1], 'dock-catch')
})

test('A recruit leaves no invisible body in the home square', () => {
  const g = new Game(newRun(0, 37)),
    s = g.s
  s.port = 0
  const street = g.street,
    actor = street.walkers[1]
  s.x = actor.x
  s.z = actor.z + 1.1
  s.company.crew.push({ key: '0-street-1' })
  street.step(g, dt)
  assert.equal(street.world.bodies.includes(actor.body), false)
  s.company.crew.pop()
  street.step(g, dt)
  assert.equal(street.world.bodies.includes(actor.body), true)
})

test('A close sleeve pass keeps forward momentum, displaces both sides and recovers without chatter', () => {
  const { g, s, actor, frame } = square(0.61, 1.67)
  const path = []
  for (let i = 0; i < 32 && !g.shoulder; i++) {
    frame()
    g.tick(dt, forward)
  }
  assert.equal(g.shoulder?.sleeve, true)
  assert.ok(g.vz < -6 && g.vx > 0)
  assert.ok(g.shoulder.force < 0.56)
  for (let n = 0; n < 58; n++) {
    frame({
      paint() {
        path.push(actor.position.x)
      },
    })
    g.tick(dt, { x: 0, z: 0 })
  }
  assert.ok(Math.min(...path) < -0.07)
  assert.equal(path.at(-1), 0)
  assert.equal(actor.position.x, 0)
  assert.deepEqual(g.contacts?.filter((e) => e.material === 'cloth').length, 1)
  assert.ok(!g.contacts.some((e) => e.material === 'dust'))
  assert.equal(s.alarm, undefined)
})

test('A sleeve clips the same fast stride at 30, 60 and 120 frames per second', () => {
  const strengths = []
  for (const hz of [30, 60, 120]) {
    const { g, frame } = square(0.66, 1.67)
    for (let i = 0; i < hz / 2 && !g.shoulder; i++) {
      frame()
      g.tick(1 / hz, forward)
    }
    assert.equal(g.shoulder?.sleeve, true)
    assert.ok(g.vz < -6 && g.vx > 0)
    strengths.push(g.shoulder.force)
  }
  assert.ok(Math.max(...strengths) - Math.min(...strengths) < 0.04)
})

test('A rush moves a solid actor and their registered position together and reverses player velocity', () => {
  const { g, s, actor, frame } = square(0, 1.67)
  for (let i = 0; i < 32 && !g.shoulder; i++) {
    frame()
    g.tick(dt, forward)
  }
  assert.equal(g.shoulder?.sleeve, false)
  assert.ok(g.vz > 1.6)
  assert.ok(g.shoulder.force > 0.75)
  assert.ok(g.contacts.some((e) => e.material === 'cloth'))
  assert.ok(g.contacts.some((e) => e.material === 'dust'))
  actor.userData.crowd = 'walker'
  s.time += 0.15
  const witness = { x: 0, z: 0, time: s.time }
  g.civilians = new Map([['walker', witness]])
  frame({
    paint() {
      assert.ok(actor.position.z < -0.18)
      assert.equal(actor.position.z, witness.z)
      assert.equal(g.footTraffic.bodies[0].z, witness.z)
    },
  })
  s.time += 1
  frame()
  assert.equal(g.footTraffic.bodies[0].z, 0)
  assert.equal(g.footTraffic.bodies[0].vz, 0)
  assert.equal(actor.position.z, 0)
})

test('Only relative approach speed can cause recoil. Matching pace, a teleport and a near miss are quiet', () => {
  for (const [dx, dz, nz, v] of [
    [0, 0.03, 0.5, 0.03],
    [0, -0.035, 0.5, 0],
    [0, 1, 0.5, 0],
    [0.76, 0, 0.04, -0.25],
  ]) {
    const { g, s, actor, frame } = square(dx, nz - v)
    actor.position.z = -dz
    frame()
    actor.position.z = 0
    s.time += dt
    frame()
    s.z = nz
    peopleContact(g, s.x, nz - v, dt)
    assert.equal(g.shoulder, undefined)
    assert.ok(!g.contacts?.length)
  }
})

test('An approaching worker can jostle a stationary player', () => {
  const { g, s, actor, frame } = square(0, 0.57)
  actor.position.z = -0.046
  frame()
  actor.position.z = 0
  s.time += dt
  frame()
  peopleContact(g, s.x, s.z, dt)
  assert.ok(g.shoulder?.force > 0.32)
  assert.ok(g.vz > 0.5)
  assert.ok(s.z > 0.57)
})

test('A head-on sprint transfers momentum between the player and a Cannon walker in each home port', () => {
  for (const port of [0, 1, 2]) {
    const g = new Game({ ...newRun(1, 1679), port })
    const { s } = g,
      st = g.street,
      a = st.walkers[1]
    Object.assign(s, { x: a.x + 0.02, z: a.z + 1.48, y: 1.24, heading: 0, yaw: 0 })
    for (let i = 0; i < 24 && !g.shoulder; i++) g.tick(dt, forward)
    assert.equal(g.shoulder?.id, -2)
    assert.ok(a.shock > 0.3)
    assert.ok(g.vz > 0.8)
    assert.ok(a.body.velocity.z < -1)
    assert.ok(g.contacts.some((e) => e.material === 'cloth'))
    assert.equal(s.alarm, undefined)
  }
})
