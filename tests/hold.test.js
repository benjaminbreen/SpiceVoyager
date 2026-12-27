import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { catalog } from '../src/goods.js'
import { accounts } from '../src/commerce.js'
import { schedule } from '../src/trade.js'
import { packing } from '../src/holdArt.js'
import { bestPort, holdAct, holdPage, offers, openHold, stowed } from '../src/holdPage.js'

function laden(keys = [17, 7]) {
  const g = new Game({ ...newRun(0, 21), port: 7, ...allPorts[7].market, coins: 200 })
  Object.assign(g.s.ship, { food: 100, water: 100, hull: 100 })
  g.s.ship.trade.lots = keys.map((key, i) => ({ key, from: 9, cost: 40, owed: 0, id: i + 1 }))
  return g
}
test('every good has a package to be stowed in', () => {
  assert.equal(packing.length, catalog.length)
})
test('the price shown for a lot is the price that port pays', () => {
  const { s } = laden([13])
  const [item] = stowed(s)
  for (const o of offers(s, item).filter((o) => o.to !== 7)) {
    const row = accounts(s, o.to, null).rows.find((r) => r.lot.id === item.lot.id)
    assert.equal(o.value, row.amount, allPorts[o.to].name)
  }
})
test('the best port is the one that leaves most in the purse', () => {
  const { s } = laden(),
    best = bestPort(s)
  for (const to of allPorts.keys())
    if (to !== 7) assert.ok(schedule(s, to, false).profit <= best.gain, allPorts[to].name)
})
test('choosing a port from the page sets the course for it', () => {
  const g = laden(),
    h = openHold(g.s),
    best = bestPort(g.s)
  assert.ok(holdAct(g, h, 'bound-' + best.to))
  assert.equal(g.s.course?.to ?? g.s.destination, best.to)
  assert.match(holdPage(g.s, h), new RegExp(allPorts[best.to].name))
})
test('an empty hold says so and points to a merchant', () => {
  const { s } = laden([])
  assert.match(holdPage(s, openHold(s)), /Your hold is empty/)
})
