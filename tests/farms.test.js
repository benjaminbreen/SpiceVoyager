import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldAt, fieldJobs } from '../src/countryWork.js'
import { Game } from '../src/game.js'
import { newRun, walkable } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { countryPlan } from '../src/country.js'
import { portPlan } from '../src/portPlan.js'
import { surfaceHeight } from '../src/habitat.js'

test('Each district offers work suited to its landscape and a clear approach on foot', () => {
  const principal = [
    'salt',
    'rice',
    'goat',
    'orange',
    'sheep',
    'goat',
    'falaj',
    'cotton',
    'wash',
    'rice',
    'banana',
    'cane',
  ]
  for (const i of allPorts.keys()) {
    const jobs = fieldJobs(i)
    assert.equal(jobs[0].kind, principal[i])
    const g = new Game(newRun(1, 1679))
    for (const q of jobs) {
      const approach = q.kind === 'well' ? -1.52 : 1.52
      const x = q.x + approach * Math.sin(q.yaw),
        z = q.z + approach * Math.cos(q.yaw)
      const msg = i + ' ' + q.name + ' ' + q.craft
      assert.ok(q.name && q.detail && q.craft && q.task, msg)
      const y = surfaceHeight(i, x, z, i >= 3)
      assert.ok(i >= 3 ? portPlan(i, true).open(x, z) : walkable(i, x, z, y), msg)
      Object.assign(g.s, { port: i, country: i >= 3, x, y, z, heading: -q.yaw })
      assert.equal(fieldAt(g), q, msg)
      assert.equal(g.action?.[0], 'Watch ' + q.name + ' ' + q.task, msg)
      g.press('e')
      assert.equal(g.atBench, q, msg)
      g.tick(1 / 60, { x: 0, z: 0 })
      assert.equal(g.atBench, q, msg)
      assert.equal(g.action[0], 'Step back')
      g.press('e')
      assert.ok(!g.atBench)
      if (i >= 3) {
        g.s.country = false
        assert.equal(fieldAt(g), undefined)
      }
    }
  }
})

test('Farms persist across visits and leave room at riverbanks, homes and roads', () => {
  for (let i = 3; i < allPorts.length; i++) {
    const p = portPlan(i, true)
    const regenerated = countryPlan(i)
    assert.deepEqual(p.plots, regenerated.plots)
    assert.deepEqual(p.blocks, regenerated.blocks)
    const houses = p.blocks.filter((b) => b.croft)
    assert.ok(houses.length >= 3)
    assert.ok(p.plots.some((q) => q.near))
    for (const [n, q] of p.plots.entries()) {
      const message = i + ' ' + q.crop + ' at ' + q.x + ', ' + q.z
      for (const a of [-0.5, 0, 0.5])
        for (const b of [-0.5, 0, 0.5]) assert.ok(p.distance(q.x + q.w * a, q.z + q.d * b) > 3, message)
      for (const b of [...p.blocks, ...p.plots.slice(n + 1)]) {
        assert.ok(Math.abs(b.x - q.x) > (q.w + b.w) * 0.5 || Math.abs(b.z - q.z) > (q.d + b.d) * 0.5, message)
      }
      for (const [x, z] of p.roads[0]) {
        assert.ok(Math.abs(x - q.x) > q.w / 2 + 2 || Math.abs(z - q.z) > q.d / 2 + 2, message)
      }
    }
  }
})

test('Farm structures block movement and the rivers leave a clear path to the landing', () => {
  for (let i = 3; i < allPorts.length; i++) {
    const p = portPlan(i, true)
    for (const q of p.plots) {
      if (q.crop === 'well' || q.crop === 'falaj') assert.ok(!p.free(q.x, q.z))
      if (q.crop === 'wash' || q.crop === 'cloth') assert.ok(!p.free(q.x, q.z + 1))
    }
    for (const { x, z } of p.landings) {
      assert.ok(!p.free(x + 3, z))
      assert.ok(p.free(x - 4, z))
      assert.ok(p.far(z) - x > 10)
    }
  }
})

test('A field close-up ends on movement, an alarm or a change of map', () => {
  for (const cause of ['movement', 'alarm', 'return']) {
    const g = new Game(newRun(1, 1679))
    const q = fieldJobs(4)[0]
    Object.assign(g.s, { port: 4, country: true, x: q.x + 1, y: q.y, z: q.z })
    g.press('e')
    assert.equal(g.atBench, q)
    assert.ok(!('atBench' in g.s))
    if (cause === 'alarm') g.s.alarm = { until: g.s.time + 10 }
    if (cause === 'return') g.s.country = false
    g.tick(1 / 60, { x: cause === 'movement' ? 1 : 0, z: 0 })
    assert.ok(!g.atBench)
  }
})
