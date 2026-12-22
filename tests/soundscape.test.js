import test from 'node:test'
import assert from 'node:assert/strict'
import { falls, ports, site } from '../src/coasts.js'
import { roofs, tile } from '../src/parkour.js'
import { soundScene } from '../src/soundscape.js'
import { newRun, whale } from '../src/world.js'
import { underSquall } from './squall-helper.js'

const run = () => ({ s: newRun(0, 1), speed: 0 })

test('A squall is heard where it stands, and a pause is heard as a pause', () => {
  const g = run()
  g.s.time = 24
  assert.equal(soundScene(g).storm, 0)
  underSquall(g.s)
  assert.equal(soundScene(g, true).storm, 0)
  assert.equal(soundScene(g).storm, 1)
  assert.equal(soundScene(g, false, 'pause').paused, true)
})

test('Port sounds follow the pier, roof and room', () => {
  const g = run()
  assert.equal(soundScene(g).surface, 'sand')
  for (const [i, p] of ports.entries()) {
    Object.assign(g.s, { port: i, x: p.x, z: p.z + p.sign * 21, y: 1.24 })
    assert.equal(soundScene(g).surface, 'wood')
    assert.equal(soundScene(g).shore, 1)
    Object.assign(g.s, tile(roofs(i)[0], 0, 0))
    assert.ok(soundScene(g).roof)
    g.s.room = { id: 0 }
    assert.equal(soundScene(g).roof, false)
    assert.equal(soundScene(g).surface, i === 0 ? 'wood' : 'stone')
    g.s.room = null
  }
})

test('The nearest coast controls surf while sailing', () => {
  const g = run()
  Object.assign(g.s, { port: -1, x: 0, z: -130 })
  assert.equal(soundScene(g).shore, 0)
  g.speed = -3
  g.boost = 1.2
  for (const [i, p] of ports.entries()) {
    Object.assign(g.s, p.dock)
    const scene = soundScene(g)
    assert.ok(scene.sea && scene.gust)
    assert.equal(scene.speed, 3)
    assert.equal(scene.port, i)
    assert.ok(scene.shore > 0.99)
  }
})

test('Pool splashes and the roar of each waterfall fade into the forest', () => {
  const g = run()
  g.s.port = 1
  for (const [x, z] of falls) {
    Object.assign(g.s, site(1, x - 6, z))
    assert.equal(soundScene(g).surface, 'water')
    assert.equal(soundScene(g).falls, 1)
  }
  Object.assign(g.s, site(1, 80, 17))
  assert.equal(soundScene(g).surface, 'grass')
  assert.ok(soundScene(g).falls < 0.5)
  Object.assign(g.s, site(1, 0, 0))
  assert.equal(soundScene(g).falls, 0)
})

test('The whale’s spout follows the view clock and pans with camera yaw', () => {
  const g = run()
  g.s.time = 3
  const w = whale(g.s)
  Object.assign(g.s, { port: -1, x: w.x - 10, z: w.z })
  assert.equal(soundScene(g).whale, 0)
  const spray = () => soundScene(g, false, '', 4.5)
  assert.equal(spray().whale, 1 - 10 / 38)
  assert.equal(spray().whalePan, 1)
  g.s.yaw = Math.PI
  assert.equal(spray().whalePan, -1)
  assert.equal(spray().chase, false)
})
