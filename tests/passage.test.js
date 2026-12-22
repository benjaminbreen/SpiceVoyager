import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, bearing, target, dist, ports, wrap, clamp, walkable, floor } from '../src/world.js'
import { refit } from '../src/passage.js'
import { site, lanes } from '../src/coasts.js'
import { underSquall } from './squall-helper.js'
test('Reef in a squall to catch rain and fish while preserving the hull', () => {
  const g = new Game(newRun(1, 27)),
    s = g.s
  s.coins = 36
  refit(s, 'net')
  Object.assign(s, ports[s.port].dock)
  g.press('e')
  assert.equal(s.port, -1)
  s.time = 35
  underSquall(s, true)
  s.ship.water = s.ship.food = 32
  g.press('f')
  for (let i = 0; i < 120; i++) g.tick(1 / 60, { x: 0, z: 1 })
  assert.ok(s.ship.water > 32 && s.ship.food > 32)
  assert.equal(s.ship.hull, 100)
})

