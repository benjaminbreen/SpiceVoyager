import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { orchard } from '../src/farmPlan.js'
import { mason } from '../src/portArt.js'
import { Solids, setSolids, GIRTH, surveyor, solidsAt, stands as staticRoot } from '../src/solids.js'
import { actionStep, beginSwing, cutting, intersects, sweep } from '../src/action.js'
import { brace, bracePose, puff, onStage } from '../src/contact.js'
import { stepInside } from '../src/work.js'
import { stands } from '../src/standSites.js'
import { standTick } from '../src/topple.js'
import { portPlan } from '../src/portPlan.js'
import { enterIsland, descendCave, wildPassable, wildHeight } from '../src/caverns.js'
import { mount, recordPart, rattle } from '../src/fittings.js'
import { BufferAttribute, Group, Scene } from 'three'

const site = (port = 7) => new Game({ ...newRun(2, 1679), port, x: 0, y: 1.36, z: 0, yaw: 0, heading: 0 })
function board(z, material = 'wood') {
  const grid = new Solids()
  grid.face(-2, 1, z, 2, 1, z, 2, 3, z, material)
  grid.face(-2, 1, z, 2, 3, z, -2, 3, z, material)
  return grid
}

test('A fast roll meets either side of a thin board and keeps the part of the step along it', () => {
  const grid = board(0)
  for (const sign of [-1, 1]) {
    const p = grid.slide(0, sign * 0.7, 0.34, -sign * 0.65, 1.36)
    assert.ok(p.z * sign >= GIRTH)
    assert.ok(Math.abs(p.x - 0.34) < 0.01)
    assert.ok(p.hit.z * sign > 0.99)
    assert.equal(p.hit.point.z, 0)
  }
  assert.equal(grid.strike(0, 3.2, 0.7, 0, 0, -1, 1), null)
  assert.equal(grid.strike(2.2, 1.7, 0.7, 0, 0, -1, 1), null)
  assert.ok(grid.strike(2.02, 1.7, 0.7, 0, 0, -1, 1))
})

function swing(g, hz = 60) {
  beginSwing(g)
  const a = g.attack
  while (g.swing > 1 / hz) {
    g.swing -= 1 / hz
    g.s.time += 1 / hz
    actionStep(g, 1 / hz)
  }
  return a
}

test('The pestle catches the struck face once and draws back without striking through it', () => {
  for (const material of ['wood', 'stone', 'metal', 'jar'])
    for (const hz of [30, 60, 120]) {
      const g = site()
      setSolids(7, false, board(-1.04, material))
      try {
        const a = swing(g, hz)
        const f = a.aim.rebound
        const p = sweep(a.n, f, a.aim, a.tool)
        assert.ok(f >= 0.21 && f < 0.56 && Math.abs(1.04 - p.tz) < 0.14)
        const q = sweep(a.n, f + 0.2, a.aim, a.tool)
        assert.ok(q.tz < p.tz)
        assert.equal(g.contacts.length, 1)
        assert.equal(g.contacts[0].material, material)
        assert.equal(g.contacts[0].z, -1.04)
        a.phase = 0.58
        assert.ok(!cutting(a))
        assert.ok(!intersects(g.s, a, { x: 0, y: 2, z: -1.1 }, 0.55, 0.6))
      } finally {
        setSolids(7, false, null)
      }
    }
})

test('An ordinary swing through air makes neither dust nor recoil', () => {
  const g = site()
  setSolids(7, false, board(-2))
  try {
    const a = swing(g)
    assert.equal(a.aim?.rebound, undefined)
    assert.equal(g.contacts?.length ?? 0, 0)
    assert.ok(!g.impacts.some((p) => p.kind === 'dust'))
  } finally {
    setSolids(7, false, null)
  }
})

test('An island cave uses its carved wall even when the last port has a different collision mesh', () => {
  const g = site(1),
    s = g.s
  enterIsland(g, 0, { free: true })
  descendCave(g)
  const w = s.wild
  s.z = 4
  while (s.x < 16 && wildPassable(w, s.x + 0.05, s.z, s)) s.x += 0.05
  assert.ok(s.x < 16)
  s.x -= 0.27
  s.y = wildHeight(w, s.x, s.z)
  s.heading = Math.PI / 2
  setSolids(1, false, board(s.z, 'wood'))
  try {
    const a = swing(g)
    assert.ok(a.aim?.rebound)
    assert.equal(g.contacts[0].material, 'stone')
    assert.ok(g.contacts[0].x > s.x)
  } finally {
    setSolids(1, false, null)
  }
})

test('The walker can approach the actual front edge of each overseas counter', () => {
  for (let i = 3; i < 12; i++) {
    const plan = portPlan(i)
    for (const q of plan.stops.slice(0, 3)) {
      assert.ok(plan.free(q.x, q.z + 2.05, true), i + ' ' + q.label)
      assert.ok(!plan.free(q.x, q.z + 2.27, true))
    }
  }
})

test('A worktop stops the walker and repeated pressure gives one knock. The player recovers', () => {
  const g = site(),
    s = g.s
  s.room = { id: 1, side: 1, x: -2.86, z: -0.4, yaw: 0, heading: 0 }
  let first
  for (let i = 0; i < 70; i++) {
    s.time += 1 / 60
    stepInside(g, 1 / 60, { x: 0, z: 1 })
    if (g.brace && !first) first = bracePose(g)
  }
  assert.ok(s.room.z > -1.021 && s.room.z < -0.94)
  assert.equal(g.speed, 0)
  assert.equal(g.contacts.length, 1)
  assert.equal(g.contacts[0].material, 'wood')
  assert.ok(first.z < 0)
  assert.ok(!bracePose(g))
  delete s.room
  assert.ok(!onStage(s, g.contacts[0]))
})

test('A walking nudge rocks a trestle without a spill. A charge knocks it down', () => {
  for (const speed of [3.8, 7.7]) {
    const g = site(),
      s = g.s,
      q = stands(s.port)[0]
    const x = Math.sin(q.yaw),
      z = Math.cos(q.yaw)
    Object.assign(s, { x: q.x + 0.64 * x, z: q.z + 0.64 * z, y: q.y })
    Object.assign(g, { vx: -speed * x, vz: -speed * z, sprint: speed > 6 ? 1 : 0 })
    standTick(g, 1 / 60, [])
    if (speed > 6) assert.equal(s.topple.by, 'runner')
    else {
      assert.equal(g.trestle.q, q)
      assert.ok(!s.topple && !s.standDay)
      assert.ok(g.vx * x + g.vz * z > 0)
      assert.equal(g.contacts[0].material, 'wood')
    }
  }
})

test('Moving a hanging pan leaves the rest of the batched mesh fixed and restores the exact pose', () => {
  const g = site(),
    root = {},
    bin = { p: [2, 3, 0] }
  const pan = mount(root, 0, 3, 0, 'hang')
  recordPart(pan, bin)
  bin.p.push(0, 3, 0, 0, 2.2, 0, 0, 2.2, 0.2, 0, 3, 0.2, 9, 8, 7)
  const pos = (pan.parts[0].position = new BufferAttribute(new Float32Array(bin.p), 3))
  const rest = pos.array.slice()
  puff(g, { x: 0, y: 2, z: 0.32 }, 'wood', 1, 0)
  g.s.time += 0.09
  rattle(root, g)
  assert.ok(pos.getX(2) < -0.02)
  assert.equal(pos.getX(0), 2)
  assert.equal(pos.getX(5), 9)
  g.s.time += 2
  rattle(root, g)
  assert.deepEqual(pos.array, rest)
})

test('Contact feedback is bounded, local and stays out of saved game state', () => {
  const g = site()
  brace(g, g.s, 1, 0, 6, 'wood')
  for (let i = 0; i < 50; i++) puff(g, { x: 0, y: 1, z: i % 12 }, 'jar')
  puff(g, { x: 110, y: 1, z: 0 }, 'metal')
  assert.equal(g.contacts.length, 16)
  assert.notEqual(g.contacts.at(-1).material, 'metal')
  assert.ok(!('contacts' in g.s) && !('brace' in g.s))
})

test('A banana stalk uses the same round trunk before and after surveying its batched scenery', () => {
  const port = 10,
    plan = portPlan(port, true)
  const p = orchard(plan.plots.find((q) => q.crop === 'banana')).at(-1)
  const g = site(port),
    s = g.s
  Object.assign(s, { x: p.x, y: 1.36, z: p.z + 1.42, country: true })
  assert.ok(plan.free(p.x + 0.4, p.z + 0.4, true))
  assert.ok(!plan.free(p.x + 0.28, p.z + 0.28, true))
  const scene = new Scene(),
    root = staticRoot(new Group())
  scene.add(root)
  const m = mason(root)
  // Both walls and both trees belong to the same material batch.
  const box = (x) => m.box('#688d47', p.x + x, 1.31, p.z, 0.31, 2, 0.31)
  for (const x of [0, 3]) {
    m.grove(() => box(x))
    box(x + 1.5)
  }
  m.flush()
  try {
    const survey = surveyor()
    survey(scene, s)
    const grid = solidsAt(s)
    assert.ok(survey.idle())
    for (const x of [0, 3]) {
      assert.ok(!grid.touch(p.x + x, s.y, p.z + 0.22))
      assert.ok(grid.touch(p.x + x + 1.5, s.y, p.z + 0.22))
    }
    for (let i = 0; i < 40; i++) g.tick(1 / 60, { x: 0, z: 1 })
    assert.ok(s.z > p.z + 0.48)
    assert.ok(g.contacts.some((e) => e.material === 'leaf'))
    assert.ok(!g.contacts.some((e) => e.material === 'stone'))
  } finally {
    setSolids(port, true, null)
  }
})
