import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, ports } from '../src/world.js'
import { asFitted, changeFit, fitBar, outfits, prepareHold } from '../src/hold.js'
import { compare, openShip, parts, reach, shipAct, shipPage } from '../src/shipPage.js'

const start = (coins = 1000) => {
  const g = new Game(newRun(1, 27))
  g.s.coins = coins
  return g
}
// Sails straight ahead for eight seconds in fair weather and returns the speed reached.
function run(k, id) {
  const g = start(),
    s = g.s
  if (id) assert.ok(changeFit(s, k, id))
  Object.assign(s, ports[s.port].dock)
  g.press('e')
  assert.equal(s.port, -1)
  s.time = 35
  for (let i = 0; i < 480; i++) g.tick(1 / 60, { x: 0, z: 1 })
  return g.speed
}

test('The speed on the ship page is the speed at sea', () => {
  const plain = run()
  for (const [k, id] of [
    ['rig', 'spread'],
    ['rig', 'handy'],
    ['deck', 'tow'],
    ['furniture', 'gun'],
  ]) {
    const s = start().s,
      said = parseInt(
        compare(s, asFitted(s, k, id))
          .find((c) => c.key === 'speed')
          .by.replace('−', '-'),
      )
    const made = (run(k, id) / plain - 1) * 100
    assert.ok(Math.abs(said - made) < 4, `${id}: the page says ${said}%, the sea says ${made.toFixed(1)}%`)
  }
})

test('Trying a fitting changes nothing until it is bought', () => {
  const g = start(),
    s = g.s,
    before = JSON.stringify(s),
    yard = openShip()
  for (const [k, list] of Object.entries(outfits)) for (const id in list) asFitted(s, k, id)
  shipAct(g, yard, 'tab-rig')
  shipAct(g, yard, 'outfit-rig-spread')
  assert.deepEqual(yard.trial, ['rig', 'spread'])
  shipPage(s, yard)
  assert.equal(JSON.stringify(s), before)
  shipAct(g, yard, 'refit')
  assert.equal(s.ship.trade.rig, 'spread')
  assert.equal(s.coins, 945)
  // What is already paid for goes on at once, and going back is free.
  shipAct(g, yard, 'outfit-rig-plain')
  assert.equal(s.ship.trade.rig, 'plain')
  shipAct(g, yard, 'outfit-rig-spread')
  assert.equal(s.ship.trade.rig, 'spread')
  assert.equal(s.coins, 945)
})

test('A button that cannot be used says why', () => {
  const s = start(20).s
  assert.equal(fitBar(s, 'rig', 'spread'), '35 silver short')
  assert.equal(fitBar(s, 'rig', 'plain'), 'Fitted')
  s.port = -1
  assert.equal(fitBar(s, 'rig', 'spread'), 'Only in port')
})

test('Every part of the ship has a page in port and at sea', () => {
  for (const port of [0, 1, -1]) {
    const s = start().s
    s.port = port
    for (const tab of [...Object.keys(parts), 'log'])
      assert.doesNotMatch(shipPage(s, { ...openShip(), tab }), /undefined|NaN|\[object/, tab)
  }
})

test('The page says how far the stores will go', () => {
  const s = start().s,
    h = s.ship
  assert.match(reach(s), /any port/)
  h.food = h.water = 4
  assert.match(reach(s), /Too little food or water to reach any port/)
  h.hull = 5
  assert.match(reach(s), /hull/)
})

test('A net and braces bought in an older save stay on the ship', () => {
  const s = start().s,
    h = s.ship
  Object.assign(h.gear, { net: true, ribs: true })
  delete h.trade.stern
  delete h.trade.frame
  prepareHold(s)
  assert.equal(h.trade.stern, 'net')
  assert.equal(h.trade.frame, 'ribs')
  assert.equal(
    fitBar({ ...s, coins: 0, ship: { ...h, trade: { ...h.trade, stern: 'bare' } } }, 'stern', 'net'),
    null,
  )
})
