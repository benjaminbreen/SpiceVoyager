import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, bearing, dist } from '../src/world.js'
import { Game } from '../src/game.js'
import { sweep, intersects } from '../src/action.js'
import { startFight } from '../src/combat.js'
import { readAim, flick } from '../src/mouseAim.js'
import { fightPilot } from './fightPilot.js'

test('Aim follows a projected silhouette with stable boundaries and an assisted center', () => {
  for (const size of [70, 145, 268]) {
    const top = { x: 420, y: 90 },
      base = { x: 450, y: 90 + size }
    const pick = (h, x = 0, last) => readAim(450 - 30 * h + x * size, base.y - size * h, top, base, last)
    assert.deepEqual(pick(0.5), { zone: 'mid', dir: 0 })
    assert.deepEqual(pick(0.86, -0.22), { zone: 'high', dir: -1 })
    assert.deepEqual(pick(0.18, 0.26), { zone: 'low', dir: 1 })
    assert.equal(pick(0.68, 0, pick(0.85)).zone, 'high')
    assert.equal(pick(0.68).zone, 'mid')
    assert.equal(pick(0, 2), null)
  }
})
test('Flicks steer a release but tiny or slow mouse movements keep the selected arc', () => {
  const mid = { zone: 'mid', dir: 0 }
  assert.deepEqual(flick(mid, -64, -6, 83, 114), { zone: 'mid', dir: -1 })
  assert.equal(flick(mid, 4, -67, 50, 120).zone, 'high')
  assert.equal(flick(mid, 3, 68, 55, 120).zone, 'low')
  assert.equal(flick(mid, 2, 9, 21, 110), mid)
  assert.equal(flick(mid, 65, 15, 220, 110), mid)
})
test('Left and right mirror the sweep. The hit tests separate high cargo from low fruit', () => {
  assert.equal(sweep(1, 0.32, { zone: 'mid', dir: 1 }).dx, -sweep(1, 0.32, { zone: 'mid', dir: -1 }).dx)
  const hit = (zone, y) => {
    const s = { x: 0, y: 0, z: 0, heading: 0 }
    for (let i = 6; i <= 20; i++)
      if (
        intersects(
          s,
          { aim: { zone, dir: 1 }, n: 1, before: (i - 1) / 27, phase: i / 27 },
          { x: 0, z: -1.22, y },
          0.15,
          0.16,
        )
      )
        return true
    return false
  }
  assert.ok(hit('low', 0.21) && !hit('high', 0.21))
  assert.ok(hit('high', 1.64) && !hit('low', 1.64))
})
function duel(i = 0) {
  const g = new Game(newRun(0, 66))
  g.s.port = i
  startFight(g)
  const { s, fight: c } = g
  const e = c.target
  c.next = 4
  e.x = s.x + Math.sin(s.yaw) * 1.4
  e.z = s.z - Math.cos(s.yaw) * 1.4
  e.y = s.y
  e.heading = bearing(e, s)
  return g
}
function walk(g, n) {
  while (n--) g.tick(1 / 60, { x: 0, z: 0 })
}
test('Two high hits open a raised shield. A single charged swing can break through', () => {
  const g = duel(1),
    e = g.fight.target
  g.press('f', { zone: 'high', dir: -1 })
  walk(g, 23)
  assert.ok(e.crack > 0 && e.hp === 7)
  g.press('f', { zone: 'high', dir: 1 })
  walk(g, 24)
  assert.equal(e.hp, 5)
  assert.equal(e.mode, 'stagger')
  const h = duel(1)
  h.press('f', { zone: 'mid', dir: 1, charged: true })
  walk(h, 25)
  assert.equal(h.fight.target.hp, 5)
})
test('A low sweep briefly staggers. Assisted F does not inherit the cursor preview', () => {
  const g = duel()
  g.previewAim = { zone: 'high', dir: 1 }
  g.press('f', { zone: 'low', dir: -1 })
  walk(g, 16)
  assert.equal(g.fight.target.mode, 'stagger')
  walk(g, 15)
  g.press('f')
  walk(g, 2)
  assert.ok(g.swing && !g.attack.aim)
})
test('Counter and combo inputs keep their selected aim until the queued attack starts', () => {
  const g = duel()
  g.press('f', { zone: 'low', dir: -1 })
  walk(g, 19)
  const high = { zone: 'high', dir: 1 }
  g.press('f', high)
  walk(g, 11)
  assert.deepEqual(g.attack.aim, high)
  assert.equal(g.chain, 2)
})
test('Aimed and assisted playthroughs remain completable on each coast', () => {
  for (const style of ['assisted', 'mid', 'high', 'low', 'mix']) {
    for (let i = 0; i < 3; i++) {
      const g = new Game(newRun(i, 13 + i * 7))
      g.s.port = i
      startFight(g, true)
      const c = g.fight,
        press = g.press.bind(g)
      let count = 0
      g.press = (k) => {
        if (k !== 'f' || style === 'assisted') return press(k)
        const zone = style === 'mix' ? ['high', 'low', 'mid'][count % 3] : style
        press(k, { zone, dir: count++ % 2 ? 1 : -1 })
      }
      for (let frame = 0; frame < 3600 && !c.finished; frame++) g.tick(1 / 60, fightPilot(g))
      assert.ok(c.win && c.finished, style + ' failed in port ' + i)
      assert.ok(dist(g.s, c.center) < 5.66)
    }
  }
})
