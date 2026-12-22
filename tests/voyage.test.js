import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist, bearing, wrap } from '../src/world.js'

function pilot(g) {
  let s = g.s
  function tick(x = 0, z = 0, slow = false) {
    g.tick(1 / 60, { x, z, slow })
  }
  function wait(f = 64) {
    for (let i = 0; i < f; i++) tick()
  }
  function walk(p, r = 1.65, slow = false) {
    for (let j = 0; j < 480 && dist(s, p) > r; j++) {
      let ang = bearing(s, p) - s.yaw
      tick(Math.sin(ang), Math.cos(ang), slow)
    }
    assert.ok(dist(s, p) <= r + 0.05, 'walk from ' + s.x + ',' + s.z + ' to ' + p.x + ',' + p.z)
    wait(40)
  }
  function sail(p, r = 5) {
    for (let i = 0; i < 2200 && dist(s, p) > r; i++) {
      let d = wrap(bearing(s, p) - s.heading)
      tick(Math.max(-1, Math.min(1, d * 15)), Math.abs(d) < 0.32 ? 1 : 0)
    }
    assert.ok(dist(s, p) <= r + 0.1, 'sail from ' + s.x + ',' + s.z + ' to ' + p.x + ',' + p.z)
  }
  function act(k) {
    assert.equal(g.action?.[1], k, 'expected ' + k + ' at ' + s.x + ',' + s.z)
    g.press('e')
  }
  function grapple() {
    assert.ok(g.canHook)
    g.press('r')
    wait()
    assert.equal(s.y, 4.8)
  }
  function hit() {
    g.press('f')
    wait(28)
  }
  return { tick, wait, walk, sail, act, grapple, hit }
}
test('Kit vaults twice. Other travelers have one jump.', () => {
  for (let id = 0; id < 3; id++) {
    let g = new Game(newRun(id, 42))
    g.press(' ')
    g.press(' ')
    g.press(' ')
    assert.equal(g.jumpCount, id === 0 ? 2 : 1)
    pilot(g).wait(100)
    assert.equal(g.jumpCount, 0)
  }
})
import { Pad } from '../src/pad.js'
test('Controller input is edge triggered and cleared on disconnect', () => {
  let pad = new Pad(),
    events = []
  let device = {
    axes: [-0.7, 1, 0.1, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 2 })),
  }
  for (let j = 0; j < 3; j++)
    pad.sample(
      'play',
      (k) => events.push(k),
      () => {},
      device,
    )
  assert.deepEqual(events, ['f'])
  assert.equal(pad.turn, 0)
  assert.ok(pad.x < 0)
  pad.clear()
  assert.equal(pad.z, 0)
})
