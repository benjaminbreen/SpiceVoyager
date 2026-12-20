import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/game.js'
import { ports, newRun, dist, target } from '../src/world.js'
import { outposts, taskMarker, callAt, offshore } from '../src/trade.js'
import { steer, walkTo } from './tradePilot.js'
for (const q of outposts.flat())
  test('Pier to ' + q.name + ', work and sail to deep water', () => {
    const i = q.i,
      p = ports[i]
    const s = { ...newRun(0, 5), port: i, x: p.x, z: p.z + p.sign * 21, y: 1.24, goal: 'anchorage' }
    const g = new Game(s),
      t = s.ship.trade
    t.stop = q.j + 1
    function move(to, until, label) {
      let sidestep = 0,
        ox = s.x,
        oz = s.z
      for (let j = 0; j < 3400; j++) {
        if (until()) return
        const m = to()
        const op = s.port < 0 ? steer(s, m) : walkTo(s, m)
        if (j % 25 === 0) {
          if (j && Math.hypot(ox - s.x, oz - s.z) < 0.75) sidestep = 28
          ox = s.x
          oz = s.z
        }
        if (sidestep > 0 && s.port >= 0) {
          const x = op.x
          op.x = op.z
          op.z = -x
          sidestep--
        }

        g.tick(1 / 60, op)
      }
      assert.fail(JSON.stringify({ label, x: s.x, z: s.z, y: s.y, aim: to(), act: g.action }))
    }
    g.press('e')
    assert.equal(s.port, -1)
    move(
      () => target(s),
      () => g.action?.[1] === 'land' && dist(s, q) < 78,
      'sea',
    )
    g.press('e')
    assert.ok(s.moor, JSON.stringify([s.x, s.z, g.action]))
    move(
      () => target(s),
      () => g.action?.[1] === 'station',
      'shore',
    )
    t.work = { key: q.key, mask: 0 }
    for (let j = 0; j < 3; j++) {
      move(
        () => taskMarker(s),
        () => g.action?.[1] === 'shoreWork',
        'task ' + j,
      )
      for (let f = 0; f < 120 && g.action?.[0]?.startsWith('Flood'); f++) g.tick(1 / 60, { x: 0, z: 0 })
      g.press('e')
      assert.equal(t.work.mask, (1 << (j + 1)) - 1)
    }
    move(
      () => target(s),
      () => g.action?.[1] === 'station',
      'claim',
    )
    assert.ok(callAt(g))
    assert.equal(callAt(g), false)
    move(
      () => target(s),
      () => g.action?.[1] === 'sail',
      'board',
    )
    g.press('e')
    move(
      () => target(s),
      () => offshore(s),
      'leave',
    )
    assert.ok(s.ship.hull > 92, 'hull ' + s.ship.hull)
  })
