import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, bearing, dist, scales } from '../src/world.js'
import { animal } from '../src/wildlife.js'
function play(x, z) {
  const g = new Game(newRun(1, 140))
  Object.assign(g.s, { x, z, yaw: 0, heading: 0, weighed: true })
  return g
}
function step(g, n, input = { x: 0, z: 0 }) {
  for (let i = 0; i < n; i++) g.tick(1 / 60, input)
}

test('Sprint has a longer jump, preserves momentum and returns to the ordinary gait', () => {
  const walk = play(0, 10),
    run = play(0, 10)
  for (const g of [walk, run]) {
    const input = { x: 0, z: 1, sprint: g === run }
    step(g, 27, input)
    assert.equal(!!g.roll, false)
    g.press(' ')
    assert.equal(!!g.bound, g === run)
    step(g, 25, input)
  }
  assert.ok(run.speed > walk.speed * 1.45)
  assert.ok(run.s.y > walk.s.y)
  const start = run.s.z
  step(run, 33)
  assert.ok(run.s.z < start - 2)
  assert.equal(run.bound, 0)
  step(run, 30)
  assert.ok(run.sprint < 0.01)
})

test('A buffered return swing can shatter a stack, with one bonus per port', () => {
  const g = play(-2.57, 9.28),
    st = g.street
  step(g, 14)
  g.press('f')
  step(g, 3)
  assert.ok(!g.attack.hit.size)
  step(g, 14)
  assert.ok(g.attack.hit.size)
  g.press('f')
  step(g, 24)
  assert.equal(g.chain, 2)
  g.press('f')
  step(g, 29)
  assert.equal(g.chain, 3)
  assert.ok(g.smash >= 3)
  assert.ok(g.s.sweeps.includes(0))
  assert.ok(g.impacts.some((p) => p.kind === 'crate'))
  assert.ok(st.objects.some((o) => o.broken && !o.body.world))
  g.s.z += 2
  step(g, 630)
  assert.ok(st.objects.every((o) => o.body.world))
})

test('An overhead swing or a swing facing away misses a jar. A forward hit breaks it', () => {
  const g = play(6.97, -4.6),
    jar = g.street.objects.find((o) => o.kind === 'jar')
  g.s.heading = Math.PI
  g.press('f')
  step(g, 55)
  assert.ok(!jar.broken)
  g.s.heading = 0
  g.s.y = 5
  g.press('f')
  step(g, 17)
  assert.ok(!jar.broken)
  step(g, 55)
  g.press('f')
  step(g, 16)
  assert.ok(jar.broken)
})
test('A thrown clay jar follows physics and breaks on impact without scoring a ball throw', () => {
  const g = play(6.97, -4.6)
  step(g, 20)
  assert.equal(g.action?.[1], 'lift')
  g.press('e')
  const st = g.street,
    item = st.carried
  assert.equal(item.kind, 'jar')
  g.s.yaw = -Math.PI / 2
  step(g, 24)
  g.press('e')
  step(g, 7)
  assert.ok(item.body.position.x < g.s.x - 1)
  step(g, 54)
  assert.ok(item.broken)
  assert.ok(!st.flying && !st.won)
})
test('Pedestrians recoil, flee and return to the square', () => {
  const g = play(4, 8.5)
  const a = g.street.walkers[1],
    home = a.body.position.clone()
  g.press('f')
  step(g, 16)
  assert.ok(a.flee > 1.5 && a.shock > 0.4)
  step(g, 55)
  assert.ok(dist(home, a.body.position) > 1)
  step(g, 450)
  assert.equal(a.flee, 0)
  assert.ok(dist(home, a.body.position) < 5)
})
test('The balance can still be adjusted without striking anyone', () => {
  const g = play(scales.x, scales.z + 1.5)
  g.s.weighed = false
  g.press('f')
  step(g, 17)
  assert.ok(g.attack.utility && g.s.weight === 1)
  assert.equal(g.attack.hit.size, 0)
})
test('An animal can be hit once per swing and recovers after leaving the encounter', () => {
  const g = play(0, 0)
  const p = animal(g.s, 0, 0, 0, 0, g.herd)
  Object.assign(g.s, { x: p.x, z: p.z + 1.15, y: p.y })
  g.s.heading = bearing(g.s, p)
  g.press('f')
  step(g, 18)
  assert.equal(g.herd[p.key]?.health, 2)
  const q = animal(g.s, 0, 0, 0, g.s.time, g.herd)
  assert.ok(q.jump > 0)
  g.s.time += 15
  assert.equal(animal(g.s, 0, 0, 0, g.s.time, g.herd).health, 3)
})
