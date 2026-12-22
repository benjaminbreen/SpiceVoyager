import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist, bearing } from '../src/world.js'
import { welcome, leave } from '../src/work.js'

function play(port = 0) {
  const s = newRun(0, 37),
    events = []
  s.port = port
  const g = new Game(s, (k, v) => events.push([k, v])),
    st = g.street
  const step = (count, x = 0, z = 0) => {
    while (count--) g.tick(1 / 60, { x, z })
  }
  return { g, s, step, st, events }
}
test('Crates can fall, turn and settle without affecting saves', () => {
  const { st, s, step } = play()
  const crate = st.objects.find((o) => o.kind === 'crate' && o.home.y > 2)
  s.x = crate.home.x
  s.z = crate.home.z + 2
  step(40, 0, 1)
  step(120)
  assert.ok(crate.body.position.distanceTo(crate.home) > 0.4)
  assert.ok(Math.abs(crate.body.quaternion.w) < 0.998)
  assert.ok(!JSON.stringify(s).includes('quaternion'))
})
test('Pedestrians react and return to walking, indoor jars roll', () => {
  const { g, st, s, step } = play()
  const a = st.walkers[1]
  s.x = a.x + 0.07
  s.z = a.z + 1.4
  step(12, 0, 1)
  assert.ok(a.shock > 0 && st.bump > 0)
  assert.ok(dist(s, a.body.position) > 0.54)
  step(14, 0, -1)
  step(100)
  assert.equal(a.shock, 0)
  welcome(g, 0)
  const jar = g.street.objects.find((o) => o.kind === 'jar' && o.k < 1)
  s.room.z = jar.home.z
  step(55, -1, 0)
  assert.ok(jar.body.position.distanceTo(jar.home) > 0.3)
  leave(g)
  assert.equal(g.street.room, null)
})

test('A glancing approach gives Bento room to step aside', () => {
  const { g, st, s, step, events } = play(1)
  const a = st.walkers.at(-1)
  Object.assign(s, { x: a.x + 0.4, z: a.z + 1.54, y: 1.22, yaw: 0, heading: 0 })
  step(30, 0, 1)
  assert.ok(s.z < a.z - 0.9)
  assert.ok(a.body.position.x < a.x - 0.16)
  assert.ok(!events.some(([k, v]) => k === 'thud' && v === 3))
})

