import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, bearing, target, dist, ports, wrap, clamp, walkable, floor } from '../src/world.js'
import { startCharter, refit, capacity, takeTender } from '../src/passage.js'
import { site, lanes } from '../src/coasts.js'
import { underSquall } from './squall-helper.js'
for (const i of [0, 1, 2]) {
  test('Keeper and pier at ' + ports[i].name, () => {
    const game = new Game(newRun(i, 7)),
      s = game.s
    s.port = i
    s.goal = 'inn' + i
    const p = target(s)
    Object.assign(s, { x: p.x, z: p.z, y: floor(i, p.x, p.z) })
    assert.equal(game.action[1], 'court')
    assert.ok(walkable(i, s.x, s.z, s.y))
    for (const [u, v] of lanes) {
      const m = site(i, u, v)
      assert.ok(!walkable(i, m.x, m.z, Infinity))
    }
  })
  for (const long of [false, true])
    test(
      'Sail from ' +
        ports[i].name +
        (long ? ' offshore' : ' coastal') +
        ' with the rudder, meet the lighter and claim pay once',
      () => {
        let g = new Game(newRun(i, 75)),
          s = g.s
        s.port = i
        startCharter(g, long)
        assert.equal(s.port, -1)
        let met = false
        for (let j = 0; j < 7800; j++) {
          let r = s.ship.run
          assert.ok(r, 'ship lost')
          if (r.choice === true) {
            assert.ok(!met)
            met = true
            g = new Game(structuredClone(s))
            s = g.s
            takeTender(s, 'stock')
            takeTender(s, 'chest')
            assert.equal(s.ship.run.choice, 'stock')
          }
          const p = target(s),
            a = wrap(bearing(s, p) - s.heading)
          if (!p.label.startsWith('Flag') && dist(s, p) < 1.5 && g.action?.[1] === 'land') break
          g.tick(1 / 60, { x: clamp(a * 5, -1, 1), z: Math.abs(a) < 0.51 ? 1 : 0 })
        }
        assert.equal(met, true)
        assert.equal(g.action?.[1], 'land')
        g.press('e')
        assert.equal(s.port, (i + 1) % 3)
        assert.equal(s.ship.runs, 1)
        assert.ok(s.ship.receipt.pay > 0)
        const cash = s.coins
        g.press('e')
        g.press('e')
        assert.equal(s.coins, cash)
      },
    )
}
for (const cause of ['water', 'food', 'hull'])
  test('Death at sea from ' + cause + ' restores the last pier and retains fittings', () => {
    const g = new Game(newRun(2, 1)),
      s = g.s
    s.port = 2
    s.coins = 146
    assert.ok(refit(s, 'tank'))
    assert.equal(capacity(s.ship), 150)
    assert.ok(!refit(s, 'tank'))
    startCharter(g, true)
    s.ship[cause] = 0
    g.tick(1 / 60, { x: 0, z: 0 })
    assert.equal(s.ship.losses, 1)
    assert.equal(s.coins, 78)
    assert.equal(s.port, 2)
    assert.equal(s.ship.run, null)
    assert.equal(s.ship.water, 150)
  })
test('Reef in a squall to catch rain and fish while preserving the hull', () => {
  const g = new Game(newRun(1, 27)),
    s = g.s
  s.coins = 36
  refit(s, 'net')
  startCharter(g, false)
  s.time = 35
  underSquall(s, true)
  s.ship.water = s.ship.food = 32
  g.press('f')
  for (let i = 0; i < 120; i++) g.tick(1 / 60, { x: 0, z: 1 })
  assert.ok(s.ship.water > 32 && s.ship.food > 32)
  assert.equal(s.ship.hull, 100)
})

test('Country jobs pay once per completed crossing and the well fills upgraded jars', () => {
  for (let i = 0; i < 3; i++) {
    const g = new Game(newRun(0, 121))
    const s = g.s
    s.port = i
    s.goal = 'job' + i
    const p = target(s)
    Object.assign(s, { x: p.x, z: p.z + 1.43, y: floor(i, p.x, p.z) })
    assert.equal(g.action[1], 'supply')
    g.press('e')
    g.press('e')
    assert.equal(s.coins, 18)
    s.ship.gear.tank = true
    Object.assign(s, site(i, 174, 9.5))
    assert.equal(g.action[1], 'well')
    g.press('e')
    assert.equal(s.ship.water, 150)
  }
})
