import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, ports, dist, target } from '../src/world.js'
import { Game } from '../src/game.js'
import { steer, walkTo } from './tradePilot.js'
import { building, lots, monuments, precincts } from '../src/velha.js'
import { vegetation } from '../src/field.js'
import { bank } from '../src/coasts.js'
import { channel, gate } from '../src/trade.js'

test('The Mandovi fairway approaches from the west and the city lies south of the river', () => {
  const p = ports[1]
  for (const a of [gate(1), channel(1, 0, 206)]) {
    assert.ok(a.x > p.x && a.z > p.z && bank(1, a.x, a.z) < -8)
  }
  assert.ok(lots.length > 350)
  assert.equal(precincts.length, 7)
  for (const m of [...monuments, ...lots]) {
    assert.ok(bank(1, p.x + m.x, p.z + m.z) > 0)
    assert.ok(building(m.x, m.z))
  }
  for (const q of vegetation(1)) assert.ok(!building(-q.u, q.v, 0.2), JSON.stringify(q))
})
test('Sail from the preview, land, walk through the arch and down Rua Direita, and return to the boat', () => {
  const s = { ...newRun(0, 17), port: -1, x: 24, z: 1042, y: 0, heading: -0.68, yaw: -0.48, goal: 'market' }
  const g = new Game(s)
  s.ship.from = 1
  for (let j = 0; j < 1500 && s.port < 0; j++) {
    if (g.action?.[1] === 'land' && dist(s, ports[1]) < 25) {
      g.press('e')
      break
    }
    g.tick(1 / 60, steer(s, target(s)))
  }
  assert.equal(s.port, 1)
  for (const z of [12, 0, -38, -96, -147, -12, 12, 20]) {
    const p = { x: -50, z: 945 + z }
    for (let j = 0; j < 1750 && dist(s, p) > 0.32; j++) g.tick(1 / 60, walkTo(s, p))
    assert.ok(dist(s, p) < 0.32, 'blocked near ' + (s.z - 945))
  }
  g.press('e')
  assert.equal(s.port, -1)
})

test('A pre-city save with the boat inland resumes in the river with the same cargo', () => {
  const s = { ...newRun(0, 1), port: -1, x: 1, z: 820, y: 0 }
  new Game(s)
  s.atlas = 2
  s.ship.trade.lots.push({ key: 0, cost: 42, from: 0, owed: 0, id: 1 })
  assert.ok(bank(1, s.x, s.z) > 0)
  const restored = new Game(structuredClone(s)).s
  assert.ok(bank(1, restored.x, restored.z) < -8)
  assert.deepEqual(restored.ship.trade.lots, s.ship.trade.lots)
  const again = new Game(structuredClone(restored)).s
  assert.equal(dist(restored, again), 0)
})
