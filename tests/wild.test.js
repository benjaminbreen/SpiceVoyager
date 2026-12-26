import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, homes } from '../src/world.js'
import { surfaceAt } from '../src/parkour.js'
import { allPorts, cave, camp, site } from '../src/coasts.js'
import { wildIslands, islandSchedule } from '../src/islands.js'
import {
  enterIsland,
  descendCave,
  exitWild,
  actWild,
  wildAction,
  wildPassable,
  wildSpots,
} from '../src/caverns.js'
import { leaveFight } from '../src/combat.js'
import { exchange } from '../src/exchange.js'
import { stoneIds } from '../src/factors.js'
import { callWatch } from '../src/watch.js'
import { routePage } from '../src/routeUI.js'
import { die, recover } from '../src/survival.js'
import { victual } from '../src/passage.js'
import { invoice } from '../src/trade.js'
import { harbourBook } from '../src/portBook.js'
import { caveName } from '../src/caves.js'

function start(port = 1) {
  const g = new Game({ ...newRun(0, 1679), port, ...allPorts[port].market, coins: 120 })
  exchange(g.s)
  return g
}

test('Five wild desert islands appear on the sea chart and can be sailed to, fought on, and descended into caves', () => {
  assert.equal(wildIslands.length, 5)
  const g = start(1),
    s = g.s
  g.nextIsland = 0
  const [title, , body] = routePage(g, 'passages', true)
  assert.match(title, /Lantern Reef/)
  assert.ok(body.includes('sail-island-0'))

  const q = islandSchedule(s, 0)
  assert.ok(q.ok && q.days >= 2)
  assert.ok(enterIsland(g, 0))
  assert.equal(s.wild.mode, 'island')
  assert.equal(s.wild.name, 'Lantern Reef')
  assert.ok(wildPassable(s.wild, 0, 0))

  // Forage a wild cache on the island
  Object.assign(s, { x: 12.5, z: 2 })
  const cacheAct = wildAction(g)
  assert.equal(cacheAct[1], 'wild-cache')
  assert.ok(actWild(g, cacheAct[1], cacheAct[2]))

  // The corsairs by the fire
  Object.assign(s, { x: 0, z: -2 })
  const fightAct = wildAction(g)
  assert.equal(fightAct[1], 'wild-fight')
  assert.ok(actWild(g, 'wild-fight'))
  assert.ok(g.fight)
  g.fight.win = true
  leaveFight(g)
  assert.equal(s.wild.fought, true)

  // Into the cave in the rock at the north end
  const way = wildSpots(s.wild).find((q) => q.kind === 'descend')
  Object.assign(s, { x: way.x, z: way.z })
  assert.equal(wildAction(g)[1], 'wild-descend')
  assert.ok(descendCave(g))
  assert.equal(s.wild.mode, 'cave')

  // The goods cannot be searched while the smugglers' men are there
  const stash = wildSpots(s.wild).find((q) => q.kind === 'stash')
  Object.assign(s, { x: stash.x, z: stash.z })
  assert.equal(wildAction(g)[1], 'wild-near')
  assert.ok(actWild(g, 'wild-fight'))
  g.fight.win = true
  leaveFight(g)
  assert.equal(s.wild.caveFought, true)

  const beforeCoins = s.coins
  const beforeStones = stoneIds.filter((k) => s.bourse.stones[k]?.owner === 'you').length
  Object.assign(s, { x: stash.x, z: stash.z })
  assert.equal(wildAction(g)[1], 'wild-stash')
  assert.ok(actWild(g, 'wild-stash'))
  assert.ok(s.coins > beforeCoins + 50)
  const afterStones = stoneIds.filter((k) => s.bourse.stones[k]?.owner === 'you').length
  assert.equal(afterStones, beforeStones + 1)

  // Surface back to island, then return to port
  assert.ok(exitWild(g))
  assert.equal(s.wild.mode, 'island')
  assert.ok(exitWild(g))
  assert.equal(s.wild, null)
  assert.equal(s.port, 1)
})

test('The country near a port has a cave to go into and a bandit camp', () => {
  const g = start(0),
    s = g.s
  Object.assign(s, site(0, cave[0][0], cave[0][1]))
  assert.equal(g.action?.[1], 'port-cave')
  g.act()
  assert.equal(s.wild?.mode, 'cave')
  assert.equal(s.wild.name, caveName('port-0'))
  exitWild(g)

  Object.assign(s, site(0, camp[0][0], camp[0][1]))
  assert.equal(g.action?.[1], 'bandit-camp')
  g.act()
  assert.ok(g.fight)
  g.fight.win = true
  leaveFight(g)
  assert.equal(s.campCleared[0], s.ship.trade.legs)
})

test('Climbing to a roof shakes off the harbour watch faster without fake gimmicks', () => {
  const g = start(1),
    s = g.s
  assert.ok(callWatch(g, s, { fee: 15, seize: true }))
  s.time = s.alarm.called + 0.1
  const initialUntil = s.alarm.until
  // Perched on an actual Goa house roof above the watch
  const p = allPorts[1],
    [hx, hz] = homes[1][0]
  s.x = p.x + hx
  s.z = p.z + hz
  const roof = surfaceAt(1, s.x, s.z)
  s.y = roof ? roof.y : s.alarm.y + 5.6
  for (let i = 0; i < 60; i++) g.tick(1 / 60, { x: 0, z: 0 })
  assert.ok(
    s.alarm && s.alarm.until < initialUntil - 2.0,
    'until=' + s.alarm?.until + ' init=' + initialUntil,
  )
  assert.equal(s.alarm.mode, 'search')
})

test('Wild island from open sea returns to ship at sea, recovery clears s.wild, and loot sells for full value', () => {
  const g = start(1),
    s = g.s
  Object.assign(s, { port: -1, foreignSea: null, x: -120, y: 0, z: 110 })
  // harbourBook must never crash when opened at sea off ports 0..2
  assert.ok(harbourBook(s, 'map')[0])
  assert.equal(victual(s), false)

  assert.ok(enterIsland(g, 0))
  // Forage cargo cache and verify full resale value (not clamped to 1 silver)
  Object.assign(s, { x: 12.5, z: 2 })
  const cacheAct = wildAction(g)
  assert.ok(actWild(g, cacheAct[1], cacheAct[2]))
  assert.ok(s.ship.trade.lots.length === 1)
  assert.ok(invoice(s, 1).cash > 10)

  // Retreating from corsairs must not immediately re-trigger combat on the next tick
  Object.assign(s, { x: 0, z: -2 })
  assert.ok(actWild(g, 'wild-fight'))
  assert.ok(g.fight)
  leaveFight(g)
  assert.equal(g.fight, null)
  g.tick(1 / 60, { x: 0, z: 0 })
  assert.equal(g.fight, null)

  // Exiting restores ship-at-sea mode (port === -1)
  assert.ok(exitWild(g))
  assert.equal(s.wild, null)
  assert.equal(s.port, -1)

  // Dying in a wild island and recovering clears s.wild cleanly
  assert.ok(enterIsland(g, 0))
  die(g, 'Test loss')
  recover(s)
  assert.equal(s.wild, null)
  assert.ok(s.port >= 0)
})
