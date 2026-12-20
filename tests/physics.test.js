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
for (const i of [0, 1, 2])
  test('Coir ball, pot reset, single pearl and best throw in port ' + i, () => {
    const { g, s, step, st, events } = play(i)
    if (i) Object.assign(s, { x: st.goal.x, z: st.goal.z + 7 })
    step(90)
    for (let n = 0; n < 2; n++) {
      events.length = 0
      assert.equal(g.action?.[1], 'lift')
      g.press('e')
      s.heading = bearing(s, st.goal)
      // Look across the throw in opposite directions on the two attempts.
      s.yaw = s.heading + (n ? Math.PI / 2 : -Math.PI / 2)
      step(33)
      assert.equal(g.action?.[1], 'throw')
      assert.equal(st.ball.body.world, null)
      g.press('e')
      step(130)
      assert.ok(st.won)
      const cues = events.filter(([k]) => ['catch', 'throw', 'clatter', 'thud'].includes(k))
      assert.deepEqual(
        cues.slice(0, 3).map(([k]) => k),
        ['catch', 'throw', 'clatter'],
      )
      const [, hit] = cues[2]
      assert.equal(hit.kind, 'tin')
      assert.ok(hit.force > 2.1 && hit.distance > 6 && hit.distance < 8)
      assert.ok(n ? hit.pan < -0.9 : hit.pan > 0.9)
      assert.equal(s.bag.pearl, 1)
      assert.ok(s.pots[i] >= 7)
      step(95)
      assert.ok(st.tins.every((o) => dist(o.home, o.body.position) < 0.1))
    }
  })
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
  step(10, 0, 1)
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

test('A quick lift and immediate aimed throw clears a fresh stack in each port', () => {
  for (let i = 0; i < 3; i++) {
    const { g, s, step, st } = play(i)
    if (i) Object.assign(s, { x: st.goal.x, z: st.goal.z + 7 })
    step(1)
    g.press('e')
    step(3)
    s.yaw = s.heading = bearing(s, st.goal)
    g.press('e')
    step(130)
    assert.ok(st.won, 'Quick throw in port ' + i)
  }
})
