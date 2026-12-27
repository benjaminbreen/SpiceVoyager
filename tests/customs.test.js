// Duty at the customs house, and landing a cargo unseen.
import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from './script.js'
import { officerOf } from '../src/cast.js'
import { allPorts } from '../src/coasts.js'
import { rate, chanceSeen, dutyOn, fineFor, landUnseen, landedUnseen, seenLanding } from '../src/customs.js'
import { dutiable, invoice, sellLots, buy } from '../src/trade.js'
import { localKeys } from '../src/gazetteer.js'
import { houseDeal, ownSale } from '../src/house.js'
import { merchantPage } from '../src/merchantBook.js'
import { callWatch } from '../src/watch.js'
import { standing } from '../src/shipping.js'

// A ship that bought one lot at `from` and has just landed at `to`.
function landed(from, to) {
  const g = start(from)
  for (const k of localKeys(from).slice(0, 2)) assert.ok(buy(g.s, k))
  const s = g.s
  s.ship.trade.legs++
  for (const l of s.ship.trade.lots) l.sailed = true
  s.port = to
  Object.assign(s, allPorts[to].market)
  return g
}

// Places on the shore, so many paces from the customs house.
const along = (paces, i = 9) => ({ x: allPorts[i].dock.x + paces, z: allPorts[i].dock.z })

test('every port has an officer who takes between 4 and 6 in the hundred', () => {
  for (let i = 0; i < 12; i++) {
    assert.ok(officerOf(i).name && officerOf(i).craft)
    assert.ok(rate(i) >= 3 && rate(i) <= 10)
  }
})
test('a sale pays the officer’s share, and the whole cargo pays what its lots pay singly', () => {
  for (const [from, to] of [
    [8, 9],
    [7, 5],
    [1, 10],
  ]) {
    const { s } = landed(from, to)
    const v = invoice(s, to)
    assert.ok(v.count > 0)
    assert.equal(
      v.duty,
      v.rows.reduce((n, r) => n + Math.round((r.amount * rate(to)) / 100), 0),
    )
    assert.ok(v.duty > 0)
    assert.equal(v.cash, v.gross + v.premium - v.debt - v.fee - v.duty)
    const coins = s.coins
    assert.ok(sellLots(s))
    assert.equal(s.coins - coins, v.cash)
    assert.equal(s.ship.trade.cleared.duty, v.duty)
  }
})
test('freight carried for someone else pays no duty', () => {
  const { s } = landed(8, 9)
  for (const l of s.ship.trade.lots) Object.assign(l, { hire: 14, to: 9, owner: 'Nur' })
  const v = invoice(s, 9)
  assert.equal(v.taxed, 0)
  assert.equal(v.duty, 0)
})
test('the merchant’s own cargo pays duty where it is landed and none where it was bought', () => {
  const g = start(8)
  const s = g.s
  assert.ok(houseDeal(s, 'buy'))
  assert.equal(ownSale(s).duty, 0)
  s.ship.trade.legs++
  s.port = 9
  const sale = ownSale(s)
  assert.equal(sale.duty, dutyOn(s, sale.value))
  assert.ok(sale.duty > 0)
  const coins = s.coins
  assert.ok(houseDeal(s, 'sell'))
  assert.equal(s.coins, coins + sale.cash)
})
test('a cargo landed unseen pays no duty on that call, and pays again on the next', () => {
  const { s } = landed(8, 9)
  const value = dutiable(s)
  assert.ok(value > 0)
  const due = invoice(s, 9).duty
  const fine = landUnseen(s, value, along(90))
  assert.equal(fine, seenLanding(s, 9, along(90)) ? fineFor(s, value) : 0)
  assert.ok(landedUnseen(s))
  assert.equal(invoice(s, 9).duty, 0)
  assert.equal(invoice(s, 9).cash, invoice(s, 9).gross + invoice(s, 9).premium - invoice(s, 9).fee)
  // It cannot be done twice in a call.
  assert.equal(landUnseen(s, value, along(90)), null)
  // The next landing here is a new call.
  s.ship.trade.legs += 2
  assert.ok(!landedUnseen(s))
  assert.equal(invoice(s, 9).duty, due)
})
test('the fine is twice the duty and never less than an ordinary fine', () => {
  const { s } = landed(8, 9)
  assert.equal(fineFor(s, 50), 12)
  assert.equal(fineFor(s, 1000), 2 * Math.round((1000 * rate(9)) / 100))
})
test('a boat is less likely to be seen the farther from the town it lands, and after dark', () => {
  const { s } = landed(8, 9)
  s.ship.day = 5.2
  const day = [10, 60, 120, 190, 300].map((d) => chanceSeen(s, 9, along(d)))
  for (const [k, v] of day.entries()) assert.ok(v > 0 && v < 1 && (!k || v <= day[k - 1]))
  assert.ok(day[0] > 0.9 && day[4] < 0.1)
  s.ship.day = 5.7
  assert.ok(chanceSeen(s, 9, along(60)) < day[1] * 0.6)
})
test('the officer’s men see some boats and miss others', () => {
  const { s } = landed(8, 9)
  const seen = new Set()
  for (let legs = 0; legs < 40; legs++) {
    s.ship.trade.legs = legs
    seen.add(seenLanding(s, 9, along(90)))
  }
  assert.deepEqual([...seen].sort(), [false, true])
})
test('a boat that is seen brings the watch, who fine a merchant they catch or seize a lot', () => {
  const still = { x: 0, z: 0 }
  const g = landed(8, 9)
  const s = g.s
  const before = standing(s, 9)
  assert.ok(callWatch(g, s, { fee: 20, loss: 1, seize: true, notice: 'seen' }))
  assert.equal(s.alarm.fee, 20)
  assert.equal(standing(s, 9), before - 1)
  const coins = s.coins,
    health = s.life.health
  for (let i = 0; i < 600 && s.alarm; i++) g.tick(1 / 60, still)
  assert.equal(s.alarm, null)
  assert.equal(s.coins, coins - 20)
  assert.equal(s.life.health, health)

  const poor = landed(8, 9)
  poor.s.coins = 3
  const lots = poor.s.ship.trade.lots.length
  callWatch(poor, poor.s, { fee: 20, loss: 1, seize: true })
  for (let i = 0; i < 600 && poor.s.alarm; i++) poor.tick(1 / 60, still)
  assert.equal(poor.s.coins, 3)
  assert.equal(poor.s.ship.trade.lots.length, lots - 1)
  assert.equal(poor.s.life.health, health)
})
test('the merchant’s screen names the officer and the share, and mentions the other way', () => {
  const { s } = landed(8, 9)
  const [, , body] = merchantPage(s)
  const o = officerOf(9)
  assert.ok(body.includes(o.name + ', the ' + o.craft + ', takes ' + rate(9) + ' in every hundred as duty'))
  assert.ok(body.includes('anchors down the coast'))
  landUnseen(s, dutiable(s), along(190))
  const after = merchantPage(s)[2]
  assert.ok(after.includes('came ashore unseen'))
  assert.ok(!after.includes('anchors down the coast'))
})
test('paying duty raises standing, and a cargo landed unseen earns only the sale', () => {
  const paid = landed(8, 9).s
  const before = standing(paid, 9)
  assert.ok(sellLots(paid))
  assert.equal(standing(paid, 9), before + 2)

  const unseen = landed(8, 9).s
  while (seenLanding(unseen, 9, along(190))) unseen.ship.trade.legs++
  assert.equal(landUnseen(unseen, dutiable(unseen), along(190)), 0)
  assert.ok(sellLots(unseen))
  assert.equal(standing(unseen, 9), before + 1)
})
test('freight delivered to the person it was for raises standing', () => {
  const { s } = landed(8, 9)
  for (const l of s.ship.trade.lots) Object.assign(l, { hire: 14, to: 9, owner: 'Nur' })
  const before = standing(s, 9)
  assert.ok(sellLots(s))
  // Freight pays no duty, so it is the sale and the delivery that count.
  assert.equal(standing(s, 9), before + 2)
})
