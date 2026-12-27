import test from 'node:test'
import assert from 'node:assert/strict'
import { handoff } from '../src/quayMotion.js'

test('The porter steps forward around the parcel and on both trips along either pier', () => {
  for (const dir of [-1, 1]) {
    const start = handoff(0, dir)
    let prev = start
    for (let frame = 1; frame < 26 * 60; frame++) {
      const p = handoff(frame / 60, dir)
      const dx = p.x - prev.x
      const dz = p.z - prev.z - dir * (p.travel - prev.travel)
      const forward = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)
      assert.ok(forward >= 0.95 * Math.hypot(dx, dz))
      assert.ok(Math.hypot(dx, dz) < 0.04 && Math.abs(p.yaw - prev.yaw) < 0.1)
      assert.ok(p.phase >= prev.phase)
      if (p.travel !== prev.travel) assert.ok(p.grip === 1 && p.loose === 1)
      if (p.loose > 0 && p.grip < 1) assert.equal(p.down, 1)
      prev = p
    }
    assert.equal(handoff(13, dir).travel, 4.74)
    assert.ok(Math.abs(Math.cos(prev.phase) - 1) < 1e-8)
    assert.deepEqual({ ...prev, phase: 0 }, start)
  }
})
