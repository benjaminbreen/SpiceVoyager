import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, ports } from '../src/world.js'
import {
  gate,
  bid,
  slots,
  returnLot,
  invoice,
  buy,
  sellLots,
  schedule,
  castOff,
  advancePassage,
  passageChoice,
  drift,
  landed,
} from '../src/trade.js'
import { stock } from '../src/passage.js'
import { steer } from './tradePilot.js'

const start = () => new Game({ ...newRun(1, 2), coins: 96, ...ports[0].market })
test('Quotes, unlocked space and accounting across two return voyages', () => {
  let g = start(),
    s = g.s
  for (let leg = 0; leg < 4; leg++) {
    const i = leg % 2,
      to = 1 - i,
      h = s.ship,
      t = h.trade
    stock(h)
    assert.equal(slots(t), leg >= 2 ? 4 : 3)
    const before = s.coins
    for (let j = 0; j < slots(t); j++) {
      const key = 2 * i + ((j + 1) % 2)
      const expected = bid(s, key, to)
      const old = invoice(s, to).gross
      assert.ok(buy(s, key))
      assert.equal(invoice(s, to).gross, old + expected)
      assert.ok(bid(s, key, to) < expected)
    }
    assert.ok(!buy(s, i * 2))
    Object.assign(s, gate(i), { port: -1 })
    const quote = schedule(s, to, true)
    assert.ok(castOff(g, to, true))
    assert.ok(advancePassage(g))
    assert.ok(passageChoice(g, 'race'))
    assert.ok(!passageChoice(g, 'wait'))
    assert.ok(advancePassage(g))
    assert.ok(!advancePassage(g))
    assert.equal(h.water, 100 - quote.water)
    Object.assign(s, { port: to, ...ports[to].market })
    Object.assign(t.approach, { marks: 2, elapsed: 17 })
    landed(g)
    assert.ok(sellLots(s))
    assert.equal(s.coins - before, quote.profit + 6)
    assert.ok(!sellLots(s))
    assert.equal(t.lifetime, Math.floor((leg + 1) / 2))
  }
})
test('Consignment, return, no duplicate refunds, reserve and pilot', () => {
  const g = start(),
    s = g.s,
    h = s.ship
  assert.ok(buy(s, 0))
  assert.ok(returnLot(s))
  assert.ok(!returnLot(s))
  assert.equal(s.coins, 96)
  s.coins = 0
  assert.ok(buy(s, 1))
  assert.ok(returnLot(s))
  assert.equal(s.coins, 0)
  assert.ok(buy(s, 1))
  assert.equal(invoice(s, 1).debt, 23)
  assert.ok(!castOff(g, 1, true))
  Object.assign(s, gate(0), { port: -1 })
  h.water = 2
  assert.ok(!castOff(g, 1, true))
  stock(h)
  h.trade.guide[0] = true
  assert.ok(castOff(g, 1, true))
  advancePassage(g)
  const copy = new Game(structuredClone(s))
  assert.ok(passageChoice(copy, 'pilot'))
  assert.ok(!copy.s.ship.trade.guide[0])
  advancePassage(copy)
  assert.ok(copy.s.ship.trade.lock.bonus > 0)
})
test('Ship can catch all three drifting casks by steering alone', () => {
  for (const i of [0, 1]) {
    const g = start(),
      s = g.s,
      p = ports[i]
    Object.assign(s, { port: i, goal: 'outward', x: p.x, z: p.z + p.sign * 21 })
    g.press('e')
    for (let j = 0; j < 3; j++) {
      for (let f = 0; f < 1050 && !(s.ship.trade.salvage & (1 << j)); f++)
        g.tick(1 / 60, steer(s, drift(s, i, j)))
      assert.ok(s.ship.trade.salvage & (1 << j))
    }
    assert.equal(s.coins, 114)
  }
})
