import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Presentation, step } from '../src/presentation.js'
import { KeelTrack } from '../src/wake.js'
for (const hz of [30, 60, 72, 90, 120, 144, 165, 240, 'mixed']) {
  test('Continuous motion with ' + hz + ' Hz presentation over fixed ticks', () => {
    const display = new Presentation()
    const s = { x: 0, y: 0, z: 0, heading: 3.14, yaw: 3.14, time: 0, ship: { day: 0 }, port: -1 }
    const game = { s, heel: 0, speed: 12 }
    let elapsed = 0,
      acc = 0
    for (let i = 0; i < 240; i++) {
      const dt = hz === 'mixed' ? [0.009, 0.016, 0.023, 0.055, 0.007][i % 5] : 1 / hz
      acc += dt
      elapsed += dt
      while (acc + 1e-10 >= step) {
        display.sample(game)
        s.x += step * 12
        s.z += step * 4
        s.time += step
        s.ship.day += step / 60
        acc -= step
      }
      const pose = display.state(game, acc)
      const expected = Math.max(0, elapsed - step)
      assert.ok(Math.abs(pose.time - expected) < 1e-7)
      assert.ok(Math.abs(pose.x - 12 * expected) < 1e-6)
      assert.ok(Math.abs(pose.z - 4 * expected) < 1e-6)
      assert.ok(Math.abs(pose.ship.day * 60 - expected) < 1e-7)
      assert.ok(Math.abs(s.x - 12 * s.time) < 1e-6)
    }
  })
}
test('Do not smear teleports, boarding or new sessions across the scene', () => {
  const display = new Presentation()
  const g = { s: { x: 0, z: 0, y: 1, time: 0, port: 0, ship: { day: 0 } } }
  display.sample(g)
  g.s.time += step
  g.s.x = 20
  assert.equal(display.state(g, 0.01), g.s)
  g.s.x = 0
  g.s.port = -1
  assert.equal(display.state(g, 0.01), g.s)
  g.s = { ...g.s, port: 0 }
  assert.equal(display.state(g, 0.01), g.s)
})
test('The wake follows a turn without pivoting the whole trail and resets after a cut', () => {
  const path = new KeelTrack()
  for (let i = 0; i <= 80; i++) path.update(i * 0.2, 0, 1, 0, i / 60, true)
  for (let i = 1; i <= 40; i++) path.update(16, i * 0.2, 0, 1, (i + 80) / 60, true)
  assert.deepEqual([...path.line.slice(0, 10)], [16, 8, 16, 4, 16, 0, 12, 0, 8, 0])
  path.update(-55, 21, -1, 0, 1, true)
  assert.deepEqual([...path.line.slice(0, 6)], [-55, 21, -51, 21, -47, 21])
})

test('Starting on land after a boat chase clears the interpolated boat and watch', () => {
  const display = new Presentation()
  const at = (port) => ({ x: 0, y: 0, z: 0, heading: 0, yaw: 0, time: 0, port, ship: { day: 0 } })
  const g = { s: { ...at(-1), skiff: { watch: {} }, foreignSea: 4 }, speed: 0 }
  display.sample(g)
  g.s.time += step
  assert.ok(display.state(g, 0.01).skiff.watch)
  g.s = at(4)
  display.sample(g)
  g.s.time += step
  const pose = display.state(g, 0.01)
  assert.equal(pose.skiff, undefined)
  assert.equal(pose.foreignSea, undefined)
})

test('Deleting s.holding clears holding from the interpolated pose immediately', () => {
  const display = new Presentation()
  const g = { s: { x: 0, y: 1, z: 0, heading: 0, yaw: 0, time: 0, port: 0, holding: 'stone', ship: { day: 0 } }, speed: 0 }
  display.sample(g)
  g.s.time += step
  assert.equal(display.state(g, 0.008).holding, 'stone')
  display.sample(g)
  delete g.s.holding
  g.s.time += step
  assert.equal(display.state(g, 0.008).holding, undefined)
})
