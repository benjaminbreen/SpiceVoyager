import test from 'node:test'
import assert from 'node:assert/strict'
import { laneGait } from '../src/gait.js'

test('Walkers face along their route until they stop to speak', () => {
  for (const heading of [0, Math.PI / 2]) {
    const out = laneGait(0, 2.23, 0.6, heading)
    const back = laneGait(0, 2.23, -0.6, heading)
    assert.equal(out.yaw, heading)
    assert.equal(back.yaw, heading - Math.PI)
    assert.equal(out.speed, 0.6)
    assert.equal(back.speed, 0.6)
    const talk = laneGait(0, 2.23, -0.6, heading, 0)
    assert.equal(talk.yaw, 0)
    assert.equal(talk.speed, 0)
    assert.equal(talk.phase, back.phase)
  }
})

test('Footsteps track distance through a lane, including the return journey', () => {
  for (const radius of [2.23, 10, 16, 17, 18]) {
    const walk = (x, speed) => laneGait(x, radius, speed, 0)
    const start = walk(-radius, 0.01)
    const end = walk(radius, 0.01)
    const back = walk(-radius, -0.01)
    assert.ok(end.phase > start.phase)
    assert.equal(end.phase, walk(radius, -0.01).phase)
    assert.ok(Math.abs(Math.cos(back.phase) - 1) < 1e-8)
    const outward = walk(0.4, 0.5).phase - walk(0, 0.6).phase
    const returning = walk(0, -0.6).phase - walk(0.4, -0.5).phase
    assert.ok(Math.abs(outward - returning) < 1e-8)
    assert.ok(Math.abs(end.yaw - walk(radius, -0.01).yaw) < 0.4)
  }
})
