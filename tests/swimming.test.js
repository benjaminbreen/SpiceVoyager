import { berth } from '../src/hulls.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { ports, bank } from '../src/coasts.js'
import { newRun, floor, dist } from '../src/world.js'
import { waveHeight } from '../src/tide.js'
import { bed, nearBoat } from '../src/swimming.js'

function walk(g, n, z = 1, sprint = false) {
  for (let i = 0; i < n; i++) g.tick(1 / 60, { x: 0, z, sprint })
}
function beach(i = 0) {
  const p = ports[i],
    yaw = i ? (Math.PI * 7) / 6 : -Math.PI / 6
  const s = { ...newRun(i, 77), port: i, x: p.x - 8, z: p.z + p.sign * 13.856, yaw, heading: yaw }
  s.y = floor(i, s.x, s.z)
  const events = []
  const g = new Game(s, (k, v) => events.push([k, v]))
  return { g, s, events }
}
for (const [i, p] of ports.entries()) {
  test(p.name + ' wade, swim, tread through waves, resume and walk out', () => {
    const { g, s, events } = beach(i)
    walk(g, 190)
    assert.ok(g.swimming)
    for (const kind of ['entry', 'step', 'stroke'])
      assert.ok(
        events.some(([k, e]) => k === 'splash' && e.kind === kind),
        kind,
      )
    assert.ok(!g.dive && !g.jumpCount && !g.roll)
    assert.ok(g.prints.length > 0)
    const resume = new Game(structuredClone(s))
    assert.ok(resume.swimming && dist(resume.s, s) === 0)
    walk(g, 95, 0)
    const rest = { ...s }
    for (let n = 0; n < 250; n++) {
      walk(g, 1, 0)
      assert.ok(g.swimming && Math.abs(s.y - waveHeight(s.x, s.z, s.time) + 1.28) < 0.044)
    }
    assert.ok(dist(s, rest) < 0.01)
    assert.ok(g.splashes.length <= 8)
    walk(g, 220, -1)
    assert.ok(!g.swimming && !g.wading && s.y > 0)
    assert.equal(events.filter(([key]) => key === 'swimMode').length, 2)
    g.press(' ')
    assert.equal(g.jumpCount, 1)
  })
}
test('A running jump has one large entry splash and no sand landing', () => {
  const s = { ...newRun(0, 70), x: 40, z: 44.75, yaw: 3.42, heading: 3.42 }
  s.y = bed(s)
  const effects = []
  const g = new Game(s, (key, v) => effects.push([key, v]))
  walk(g, 16, 1, true)
  g.press(' ')
  walk(g, 100, 1, true)
  assert.ok(g.swimming)
  assert.equal(effects.filter(([k, v]) => k === 'splash' && v.kind === 'plunge' && v.power > 1.35).length, 1)
  assert.ok(!effects.some(([k]) => k === 'land'))
})
test('Kicks accelerate a swimmer and cannot be spammed. Offshore limit leaves a way back.', () => {
  const { g, s } = beach()
  walk(g, 200)
  const old = g.speed
  g.press(' ')
  walk(g, 14)
  assert.ok(g.speed > old + 2)
  const remaining = g.kick
  g.press(' ')
  g.press('f')
  assert.equal(remaining, g.kick)
  assert.ok(!g.attack && !g.swing)
  walk(g, 200, 1, true)
  assert.ok(bank(0, s.x, s.z) >= -18 && g.swimming)
  walk(g, 350, -1, true)
  assert.ok(!g.swimming)
})
test('Swim around the dock, board the actual hull and clear water input', () => {
  const s = { ...newRun(1, 11), x: 4.6, z: -30.9, y: -1.2 }
  const g = new Game(s)
  assert.ok(g.swimming && nearBoat(s) > 1)
  assert.equal(g.action?.[1], 'sail')
  g.press('e')
  assert.equal(s.port, -1)
  assert.equal(s.x, berth(s, 0))
  assert.ok(!g.swimming && !g.wading && !g.kick && g.splashes.length === 0)
})
