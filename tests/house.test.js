import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { entries } from '../src/gazetteer.js'
import { stations, hitsLighter, workBoat, quayObstacle } from '../src/quay.js'
import { carried, quoteDeck, rate } from '../src/consignments.js'
import { houseLot, houseDeal, sealFee } from '../src/house.js'
import { dutyOn } from '../src/customs.js'
import { fullHold, occupied } from '../src/hold.js'

function fresh(i, seed = 1679) {
  return new Game(Object.assign(newRun(1, seed), { openVoyage: true, network: true, coins: 96, port: i }))
}

for (const { id, name } of entries)
  test(name + ' · the merchant’s own cargo can be bought once in a call and sold back', () => {
    const s = fresh(id).s
    const h = houseLot(s)
    assert.ok(h.good.name && h.to !== id && h.extra >= 15 && h.extra <= 25)
    assert.ok(houseDeal(s, 'buy'))
    assert.equal(s.coins, 96 - h.price)
    assert.equal(carried(s), h.good)
    assert.equal(occupied(s), 1)
    assert.equal(houseDeal(s, 'buy'), false)
    assert.ok(houseDeal(s, 'sell'))
    assert.equal(s.coins, 96 - h.price + rate(s, id, id))
    assert.equal(carried(s), undefined)
    // One to a call, so it cannot be bought again to sell back.
    assert.equal(houseDeal(s, 'buy'), false)
    s.ship.trade.legs++
    assert.ok(houseDeal(s, 'buy'))
  })

test('A sealed cargo costs more and pays more only at its named port on the next landing', () => {
  const s = fresh(4).s
  const h = houseLot(s)
  assert.ok(houseDeal(s, 'sealed'))
  assert.equal(s.coins, 96 - h.price - sealFee)
  assert.equal(s.destination, h.to)
  const { id, to, extra } = s.quay.lot
  const plain = rate(s, id, to)
  assert.equal(quoteDeck(s, to, true), plain + extra)
  // Arriving there directly keeps the seal.
  s.ship.trade.legs += 1
  assert.equal(quoteDeck(s, to), plain + extra)
  // A call anywhere else breaks it, and the cargo still has a buyer.
  s.ship.trade.legs += 1
  s.port = to
  const coins = s.coins
  assert.ok(houseDeal(s, 'sell'))
  assert.equal(s.coins, coins + plain - dutyOn(s, plain))
})

test('A full hold or an empty purse buys nothing', () => {
  const s = fresh(8).s
  s.coins = houseLot(s).price - 1
  assert.equal(houseDeal(s, 'buy'), false)
  s.coins = 500
  while (!fullHold(s)) s.ship.trade.lots.push({ key: 20, from: 8, cost: 1, owed: 0 })
  assert.equal(houseDeal(s, 'buy'), false)
  assert.equal(houseDeal(s, 'sell'), false)
})

test('The workboat and the stall have solid edges with a clear path down the pier', () => {
  for (const { id } of entries) {
    const s = fresh(id).s
    const { clerk, boat } = stations(s)
    const mid = clerk.x + 0.72
    Object.assign(s, clerk, { x: mid })
    assert.ok(quayObstacle(s, mid - 1.2, clerk.z))
    for (let n = 0; n <= 30; n++) assert.ok(!quayObstacle(s, mid, clerk.z + ((boat.z - clerk.z) * n) / 30))
    const h = workBoat(id)
    assert.ok(hitsLighter(id, h.x + 1, h.z, h.x + 2, h.z))
    assert.ok(!hitsLighter(id, h.x + 1.5, h.z, h.x + 1, h.z))
  }
})
