import test from 'node:test'
import assert from 'node:assert/strict'
import { habitat, bankObstacle, reedClumps } from '../src/habitat.js'
import {
  plantContact,
  brushMotion,
  brushStrike,
  knockPlant,
  foliageTick,
  rustlingGrass,
} from '../src/plantContact.js'
import { crossingTick } from '../src/crossings.js'
import { moveLeaves, treeShader, plantShader } from '../src/plantMotion.js'
import { vegetation } from '../src/field.js'
import { orchard } from '../src/farmPlan.js'
import { PlantGrid } from '../src/roots.js'
import { portPlan } from '../src/portPlan.js'
import { isleOf } from '../src/isle.js'
import { wildIslands } from '../src/islands.js'
import { canStep } from '../src/parkour.js'
import { moorings } from '../src/smallboats.js'
import { fieldJobs } from '../src/countryWork.js'
import { deliveryRoute } from '../src/farmRoutes.js'

test('Every visible bank or garden stem is solid and the delivery lanes remain open', () => {
  for (let port = 0; port < 12; port++) {
    for (const country of port < 3 ? [false] : [false, true]) {
      const env = habitat(port, country)
      for (const p of [...env.gardens, ...env.edges]) {
        if (p.type === 'reed') continue
        assert.ok(bankObstacle(port, country, p.x, p.z), port + ' ' + p.type)
        const s = { port, country, x: p.x + 1, y: p.y, z: p.z }
        assert.equal(canStep(s, p.x, p.z), false)
      }
      if (!country) for (const { beach } of moorings(port)) assert.ok(!env.roots.blocks(beach.x, beach.z))
      for (const worker of fieldJobs(port).slice(0, 2)) {
        const lane = country ? deliveryRoute(worker).field : deliveryRoute(worker).town
        for (const q of lane.legs)
          for (let t = 0; t < q.end - q.start; t += 0.25)
            assert.ok(!env.roots.blocks(q.x + t * q.dx, q.z + t * q.dz), port + ' ' + worker.name)
      }
    }
  }
})

test('Nearby stems share a bin without hiding each other, and old saves can step out', () => {
  const roots = new PlantGrid()
  roots.add(0, 0, 0.47, 2)
  roots.add(1, 0, 0.36, 2)
  assert.ok(roots.blocks(0.19, 0))
  assert.ok(roots.blocks(0.86, 0))
  assert.ok(!roots.blocks(0.2, 0, { x: 0.15, z: 0, y: 1 }))
  assert.ok(roots.blocks(0.2, 0, { x: 0.25, z: 0, y: 1 }))
  assert.ok(!roots.blocks(0.2, 0, { x: 0.25, z: 0, y: 2.3 }))
  assert.ok(!roots.blocks(0.3, 0, { y: 1, edge: true }))
  assert.ok(roots.blocks(0.16, 0, { y: 1, edge: true }))
})

function walker(port, country, p) {
  const sounds = []
  const s = { port, country, x: p.x, y: p.y, z: p.z, heading: 0, yaw: 0, time: 2 }
  return { s, emit: (k) => sounds.push(k), sounds }
}
test('Soft reeds give underfoot, rustle once and recover behind a walker. A swing follows its actual tip', () => {
  const plant = habitat(7).edges.find((q) => q.type === 'reed')
  const clumps = []
  reedClumps(plant, (x, z, h) => clumps.push({ x, z, h, y: plant.y }))
  assert.equal(clumps.length, 3)
  const p = clumps[1],
    g = walker(7, false, p),
    s = g.s
  plantContact(g, p.x - 0.1, p.z, 1 / 60)
  assert.ok(s.x < p.x && s.x > p.x - 0.06)
  assert.ok(brushMotion(s).x < s.x)
  for (let j = 0; j < 60; j++) {
    s.time += 1 / 60
    plantContact(g, s.x, s.z, 1 / 60)
  }
  assert.ok(Math.abs(brushMotion(s).x - s.x) < 0.001)
  assert.deepEqual(g.sounds, ['cloth'])
  g.attack = { tool: { reach: 1 } }
  s.z += 1
  brushStrike(g, { x: 0.1, y: 0.45, z: 0.25, dx: 0, dy: 0, dz: 1 })
  const swipe = brushMotion(s)
  assert.ok(Math.abs(swipe.u - (p.x - 0.1)) < 0.05)
  assert.ok(Math.abs(swipe.v - p.z) < 0.05)
  assert.equal(swipe.swipe, s.time)
  s.x = p.x
  s.z = p.z
  s.y += 4
  plantContact(g, p.x - 0.1, p.z, 1 / 60)
  assert.equal(s.x, p.x)
})

test('A fast roll cannot pass through a plantain or an island shrub', () => {
  const p = habitat(4).gardens.find((q) => q.type === 'banana')
  const g = walker(4, false, p)
  g.s.x = p.x + 1
  plantContact(g, p.x - 1, p.z, 0.1)
  assert.ok(g.s.x < p.x)
  for (const w of wildIslands) {
    const isle = isleOf(w)
    for (const q of isle.plants) assert.ok(isle.blocks(q.x, q.z))
    const q = isle.plants.find((p) => p.kind === 'shrub')
    const g = walker(0, false, q)
    g.s.wild = { ...w, mode: 'island' }
    g.s.x = q.x + 1
    plantContact(g, q.x - 1, q.z, 0.1)
    assert.ok(g.s.x < q.x)
    assert.ok(!isle.roots.blocks(q.x, q.z, { x: q.x - 1, z: q.z, y: q.y + 1.3 }))
  }
})

test('Batavia cane resists a stride inside a row and leaves its turning space open', () => {
  const p = portPlan(11, true).plots.find((q) => q.crop === 'cane' && q.near)
  const g = walker(11, true, { ...p, y: 1.36 })
  plantContact(g, p.x - 0.1, p.z, 1 / 60)
  assert.ok(g.s.x < p.x - 0.02)
  const gap = p.x - p.side * (p.w / 2 - 1.42)
  g.s.x = gap
  plantContact(g, gap - 0.1, p.z, 1 / 60)
  assert.equal(g.s.x, gap)
})

test('A stopped stride sends one impulse into the stem and its crown moves after the player leaves', () => {
  const q = habitat(4).gardens.find((p) => p.type === 'banana')
  const g = walker(4, false, q),
    s = g.s
  const r = habitat(4)
    .roots.at(q.x, q.z)
    .find((p) => p.plant === q)
  s.x = r.x - r.r - 0.012
  s.z = r.z
  g.vx = 5
  const before = JSON.stringify(s)
  plantContact(g, s.x, s.z, 1 / 60)
  const m = brushMotion(s)
  assert.equal(m.shakes.length, 1)
  assert.equal(m.shakes[0].plant, q)
  assert.ok(m.shakes[0].dx > 0.99)
  assert.equal(JSON.stringify(s), before)
  const hit = m.shakes[0]
  for (let j = 0; j < 20; j++) {
    s.time += 1 / 60
    plantContact(g, s.x, s.z, 1 / 60)
  }
  assert.equal(m.shakes[0], hit, 'holding a direction into bark does not hammer it repeatedly')
  assert.deepEqual(g.sounds, ['thud', 'cloth'])
  assert.ok(g.brace.force > 0.4 && g.brace.nx < -0.99)
  const uniforms = {}
  treeShader({ uniforms })
  s.x -= 1.9
  s.time = hit.t + 0.09
  moveLeaves(s, s)
  const k = uniforms.shakeK.value[0]
  assert.equal(uniforms.shakeCount.value, 1)
  assert.ok(k.y > 0.2)
  assert.equal(uniforms.shakeAt.value[0].x, q.x)
  s.time = hit.t + 0.31
  moveLeaves(s, s)
  assert.ok(k.y < -0.1, 'the crown recoils past its resting position')
  s.time = hit.t + 2
  moveLeaves(s, s)
  assert.equal(uniforms.shakeCount.value, 0)
})

test('A single blow shakes the struck plant only, from home groves to valley orchards and islands', () => {
  const q = portPlan(6).trees.find(
    ([x, z, k]) => Math.abs(x) < 74 && k < 0.87 && portPlan(6).free(x, z + 1),
  )
  const plot = portPlan(10, true).plots.find((b) => b.crop === 'banana')
  const w = wildIslands.find((w) => w.biome === 'dragon')
  const plants = [
    [0, false, vegetation(0).find((q) => q.type === 'coconut')],
    [1, false, vegetation(1).find((q) => q.type === 'mango')],
    [4, false, habitat(4).gardens.find((q) => q.type === 'banana')],
    [6, false, { x: q[0], z: q[1], y: 1.32 }],
    [10, true, { ...orchard(plot)[0], y: 1.31 }],
    [0, false, isleOf(w).plants.find((p) => p.kind === 'dragon'), w],
  ]
  for (const [i, country, p, wild] of plants) {
    const g = walker(i, country, p)
    if (wild) g.s.wild = { ...wild, mode: 'island' }
    g.s.z += 1.15
    g.attack = { tool: { reach: 1.27 }, hit: new Set(), phase: 0.43 }
    const pose = { x: 0, y: 0.61, z: 0.19, dx: 0, dy: 0.02, dz: 1 }
    const hit = brushStrike(g, pose)
    assert.ok(hit, 'trunk contact at ' + i)
    assert.equal(g.attack.aim.rebound, 0.43)
    assert.deepEqual(g.attack.trunk, { x: p.x, z: p.z })
    brushStrike(g, pose)
    const m = brushMotion(g.s)
    assert.equal(m.shakes.length, 1)
    assert.equal(m.shakes[0].plant.x, p.x)
    assert.equal(g.contacts.filter((p) => p.material === 'wood').length, 1)
    assert.ok(g.contacts.some((p) => p.material === 'leaf'))
    assert.equal(g.sounds.filter((k) => k === 'thud').length, 1)
  }
})

test('A moving load pushes a clump at the impact point. Its trail fades independently of the player', () => {
  const p = habitat(7).edges.find((p) => p.type === 'reed')
  const g = walker(7, false, p),
    s = g.s
  s.x += 2.7
  assert.ok(!knockPlant(g, p.x, p.y + 0.2, p.z, 0, 0))
  assert.ok(knockPlant(g, p.x, p.y + 0.2, p.z, -5, 0, 0.85))
  const uniforms = {}
  plantShader({ uniforms })
  s.time += 0.1
  moveLeaves(s, s)
  const pushed = uniforms.brushAt.value[0]
  assert.equal(pushed.x, p.x)
  assert.ok(pushed.z < -0.4)
  s.time += 0.18
  moveLeaves(s, s)
  assert.ok(pushed.z > 0.16)
  s.time += 1
  moveLeaves(s, s)
  assert.equal(pushed.z, 0)
  for (let i = 0; i < 36; i++) {
    s.time += 0.13
    knockPlant(g, p.x, p.y + 0.2, p.z, 0, 3)
  }
  assert.equal(brushMotion(s).trails.length, 3)
  s.port = 6
  plantContact(g, s.x, s.z, 1 / 60)
  assert.equal(brushMotion(s).trails.length, 0)
})

test('A passing flock parts the actual pasture. Pauses, jumps and a change of scene leave no phantom trail', () => {
  const plan = portPlan(4, true)
  const q = plan.plots.find((q) => q.crop === 'pasture')
  rustlingGrass(plan, [[q.x, 1.304, q.z, 0.39]])
  const g = walker(4, true, { x: q.x - 3, z: q.z, y: 1.36 })
  const { s } = g
  const a = { x: q.x - 0.56, y: 1.36, z: q.z, id: 'lamb', jump: 0.83 }
  g.livestock = [a]
  g.emit = (kind, detail) => g.sounds.push({ kind, ...detail })
  const uniforms = {}
  plantShader({ uniforms })
  const sample = (step) => {
    a.x += step
    a.vx = step / 0.05
    a.vz = 0
    s.time += 0.05
    foliageTick(g)
    moveLeaves(s, s)
    return uniforms.passCount.value
  }
  assert.equal(sample(0), 0)
  assert.equal(sample(0.14), 0)
  a.jump = 0
  assert.equal(sample(0), 0)
  assert.equal(sample(0.04), 1)
  const k = uniforms.passK.value[0]
  const slow = k.z
  assert.ok(slow > 0.25)
  assert.equal(sample(0.18), 1)
  assert.ok(k.z > slow)
  assert.ok(uniforms.passAt.value[0].z > 0.99)
  assert.equal(g.contacts.length, 1)
  assert.equal(g.contacts[0].material, 'leaf')
  assert.ok(g.contacts[0].nx < -0.95)
  assert.equal(g.sounds.length, 1)
  assert.ok(g.sounds[0].passive && g.sounds[0].leaf && g.sounds[0].pan > 0)
  for (let t = 0; t < 6; t++) sample(0)
  assert.ok(k.z < 0, 'stalks rebound behind the last step')
  for (let t = 0; t < 20; t++) sample(0)
  assert.equal(sample(0), 0)
  assert.equal(g.sounds.length, 1)
  assert.equal(sample(6), 0, 'a repositioned animal does not sweep the field')
  s.country = false
  g.livestock.length = 0
  assert.equal(sample(0), 0)
  assert.equal(brushMotion(s).passers.wakes.length, 0)
})

test('Pedestrian pressure leaves the player and cargo slots free even in a crowded stand of cane', () => {
  const q = portPlan(11, true).plots.find((p) => p.crop === 'cane' && p.near)
  const g = walker(11, true, { x: q.x, y: 1.36, z: q.z })
  const { s } = g
  const f = (g.footTraffic = { port: 11, country: true, bodies: [], at: s.time })
  for (let j = 1; j <= 12; j++)
    f.bodies.push({ id: j, x: q.x + j * 0.15, y: 1.36, z: q.z, vx: 0, vz: -2.7 })
  const before = JSON.stringify(s)
  foliageTick(g)
  const m = brushMotion(s)
  assert.equal(m.passers.wakes.length, 3)
  assert.equal(m.trails.length, 0)
  assert.equal(m.shakes.length, 0)
  assert.equal(g.sounds.length, 1)
  assert.equal(g.contacts.length, 1)
  assert.equal(JSON.stringify(s), before)
  const uniforms = {}
  plantShader({ uniforms })
  for (let n = 0; n < 3; n++) {
    s.time += 0.15
    f.at = s.time
    knockPlant(g, q.x, 1.87, q.z, 2, 0)
    foliageTick(g)
  }
  assert.equal(g.sounds.length, 2, 'a crowd cannot mute the player')
  moveLeaves(s, s)
  assert.equal(uniforms.passCount.value, 3)
  assert.equal(uniforms.brushCount.value, 3)
  assert.ok(uniforms.passAt.value[0].w < -0.99)
  s.time += 2
  foliageTick(g)
  moveLeaves(s, s)
  assert.equal(uniforms.passCount.value, 0, 'a stale pose cannot refresh the trail')
})

test('A walker on a Mombasa lane avoids the plantain stem but still brushes its leaves', () => {
  const [x, z] = portPlan(4).walks[7]
  const q = habitat(4).edges.find((q) => q.type === 'banana' && Math.abs(q.x - x) < 0.5 && q.z > z)
  const g = walker(4, false, { x: x + 3, z: q.z, y: 1.36 })
  const { s } = g
  const p = { id: 1, routeX: x, y: 1.355, vx: 0, vz: 1.1, walkX: 0, walkZ: 1.1, sx: 0, sz: 0 }
  const f = (g.footTraffic = { port: 4, country: false, bodies: [p] })
  for (let j = 0; j < 160; j++) {
    f.at = s.time += 1 / 60
    p.routeZ = q.z - 1.36 + (p.vz * j) / 60
    p.x = p.routeX + p.sx
    p.z = p.routeZ + p.sz
    crossingTick(g, 1 / 60)
    assert.ok(!habitat(4).roots.blocks(p.x, p.z))
    foliageTick(g)
  }
  const m = brushMotion(s)
  assert.equal(m.shakes.length, 0)
  assert.equal(m.passers.shakes[0].plant, q)
  assert.ok(g.sounds.includes('cloth'))
  assert.ok(!g.brace)
})
