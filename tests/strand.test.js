import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { clipMirror } from '../src/ocean.js'
import { sandBank } from '../src/tide.js'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import { loose } from '../src/looseCargo.js'
import { portPlan } from '../src/portPlan.js'

test('The reflection camera clips submerged ground without shifting the image', () => {
  for (const height of [0.65, 2.8, 9, 55])
    for (const aspect of [0.55, 1.3, 2.06]) {
      const c = new PerspectiveCamera(54, aspect, 0.06, 1350)
      c.position.set(4, -height, 8)
      c.lookAt(-13, 0, 0)
      c.updateMatrixWorld()
      const bank = new Vector3(-13, 1, 0)
      const before = bank.clone().project(c)
      clipMirror(c)
      const visible = bank.clone().project(c)
      assert.ok(Math.abs(visible.x - before.x) + Math.abs(visible.y - before.y) < 1e-7)
      assert.ok(visible.z > -1 && visible.z < 1)
      assert.ok(new Vector3(-13, -0.3, 0).project(c).z < -1)
      assert.ok(bank.distanceTo(visible.unproject(c)) < 1e-6)
    }
})
test('Sand detail leaves the walkable bank and open sea fixed and tapers smoothly', () => {
  for (let x = -180; x <= 180; x += 1.37) {
    const z = portPlan(4).edge(x)
    assert.equal(sandBank(1.1, x, z), 1.1)
    assert.equal(sandBank(-6, x, z), -6)
    let last = -6
    for (let n = 1; n <= 71; n++) {
      const d = sandBank(-6 + n / 10, x, z)
      assert.ok(d > last && d - last < 0.17)
      last = d
    }
  }
})
test('Mombasa has fixed racks and movable goods on clear ground beside the quay', () => {
  const plan = portPlan(4)
  assert.ok(plan.free(-46, 5.4))
  assert.ok(plan.strandGoods.length > 2)
  const s = new Game({ ...newRun(1, 1679), port: 4 }).s
  const props = loose(s)
  for (const b of plan.strandGoods) {
    assert.equal(plan.free(b.x, b.z), !b.rack)
    if (!b.rack) assert.ok(props.some((o) => o.source === 'warehouse' && dist(o, b) < 0.15))
  }
})
