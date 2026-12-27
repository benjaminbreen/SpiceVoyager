import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import {
  advancePassage,
  passageChoice,
  castOff,
  gate,
  landed,
  buy,
  schedule,
  invoice,
  sellLots,
  marketAction,
  returnLot,
  commissionLot,
} from '../src/trade.js'
import { defaultBuyer, priceAt, supply } from '../src/commerce.js'
import { agree, proposal } from '../src/bargains.js'
import { brief, exchange, receive } from '../src/exchange.js'
import { barDepth, depthAhead, crossBar, lighterOffer, portWatch } from '../src/landfall.js'
import { wreck } from '../src/survival.js'
import { damageShip, seaTraffic } from '../src/shipping.js'
import { houseDeal } from '../src/house.js'
import { draft, capacityOf, occupied, changeFit } from '../src/hold.js'
import { steer } from './tradePilot.js'
import { canSight } from '../src/starSight.js'

function start(port = 8, seed = 1679) {
  const g = new Game({
    ...newRun(0, seed),
    port,
    ...allPorts[port].market,
    coins: 96,
  })
  exchange(g.s)
  return g
}
function cross(g, to, choice) {
  const s = g.s,
    from = s.port
  Object.assign(s, gate(from), { port: -1, foreignSea: from < 3 ? null : from })
  assert.ok(castOff(g, to, !!choice))
  // A convoy passage, as the game makes it, leaves time for one star sight.
  assert.equal(canSight(s.ship.trade.crossing), !choice)
  assert.ok(advancePassage(g))
  if (choice) {
    assert.ok(passageChoice(g, choice))
    assert.ok(advancePassage(g))
  }
}
function dock(g) {
  const s = g.s,
    to = s.ship.trade.approach.to
  Object.assign(s, allPorts[to].market, { port: to, foreignSea: null })
  landed(g)
}
const resume = (g) => new Game(JSON.parse(JSON.stringify(g.s)))
const inward = (g) => {
  const s = g.s
  cross(g, 9)
  Object.assign(s, { x: s.ship.trade.approach.cut, z: -127 })
}
test('Loading the same voyage deep or light changes the landing, proceeds and clock', () => {
  const made = {}
  for (const [count, op] of [
    [0, null],
    [1, 'boats'],
    [2, 'boats'],
    [1, 'wait'],
    [2, 'wait'],
  ]) {
    const g = start(),
      s = g.s
    assert.ok(commissionLot(s, 9))
    for (let n = 0; n < count; n++) assert.ok(buy(s, 20))
    assert.equal(draft(s), 3.5 + count * 1.5)
    const forecast = schedule(s, 9, false)
    assert.equal(forecast.profit, invoice(s, 9).profit - forecast.fee)
    inward(g)
    const a = s.ship.trade.approach
    assert.equal(a.tide, 0)
    assert.equal(depthAhead(s), 4)
    assert.equal(lighterOffer(s).need, count)
    if (op) assert.ok(crossBar(g, op))
    assert.equal(a.off.length, op === 'boats' ? count : 0)
    assert.equal(crossBar(g, 'boats'), false)
    dock(g)
    assert.ok(sellLots(s))
    const profit = (made[count + (op ?? '')] = s.coins - 96)
    assert.equal(s.ship.trade.profit, profit)
    assert.equal(s.ship.trade.cleared.legProfit, profit)
    assert.ok(!sellLots(s))
  }
  // A second lot brings less than the first, and waiting lets the rival sell ahead.
  assert.ok(made['1boats'] > made['0'] && made['1boats'] > made['1wait'] && made['2boats'] > made['2wait'])
})
test('A sounded loaded ship stops on the same sand the lead finds and can wait, then cross', () => {
  const g = start(),
    s = g.s
  commissionLot(s, 9)
  buy(s, 20)
  buy(s, 20)
  inward(g)
  g.press('r')
  const a = s.ship.trade.approach
  assert.equal(a.cast.low, barDepth(a, a.cut, -98))
  for (let i = 0; i < 500; i++) g.tick(1 / 60, steer(s, { x: a.cut, z: -76 }))
  assert.ok(s.z < -98)
  assert.equal(g.action[1], 'sandbar')
  assert.ok(crossBar(g, 'wait'))
  for (let i = 0; i < 470 && !a.past; i++) g.tick(1 / 60, steer(s, { x: a.cut, z: -76 }))
  assert.ok(a.past)
  assert.equal(supply(s, 20, 9), 2)
})
test('One bid survives a rival, a reload and split settlement. The fee is collected once.', () => {
  const g = start(),
    s = g.s
  commissionLot(s, 9)
  buy(s, 20)
  buy(s, 20)
  const before = s.bourse.people['9-m'].cash
  assert.ok(marketAction(s, 'reserve', 2, 9))
  const held = s.ship.trade.lots.find((l) => l.reserved).reserved.amount
  assert.equal(s.bourse.people['9-m'].cash, before - held)
  assert.ok(!marketAction(s, 'reserve', 3, 9))
  assert.ok(returnLot(s))
  assert.ok(!returnLot(s))
  buy(s, 20)
  inward(g)
  assert.ok(crossBar(g, 'wait'))
  const r = resume(g),
    v = r.s
  dock(r)
  const total = invoice(v, 9)
  // Freight, the price fixed before sailing, and a lot sold after the rival's two and that one.
  assert.equal(total.gross, 18 + held + priceAt(v, 20, 9, 30, 1))
  // By then the open price is no better than the one that was fixed.
  assert.ok(priceAt(v, 20, 9, 30) <= held)
  assert.equal(total.fee, 8)
  const money = v.coins
  for (const id of [1, 2, 4]) {
    assert.ok(sellLots(v, id))
    assert.ok(!sellLots(v, id))
  }
  assert.equal(v.coins - money, total.cash)
  assert.equal(v.ship.trade.lifetime, 0)
  assert.equal(supply(v, 20, 9), 4)
  v.ship.day += 200
  assert.equal(supply(v, 20, 9), 0)
})
test('A sunk competitor cannot unload. A tow costs time and buys a transfer.', () => {
  const g = start(),
    s = g.s
  commissionLot(s, 9)
  buy(s, 20)
  inward(g)
  const b = seaTraffic(s).find((b) => b.master === s.ship.trade.approach.rival.master)
  damageShip(g, b, 200)
  assert.ok(crossBar(g, 'wait'))
  assert.equal(supply(s, 20, 9), 0)
  assert.equal(invoice(s, 9).gross, 18 + priceAt(s, 20, 9, 30))
  const h = start()
  commissionLot(h.s, 9)
  buy(h.s, 20)
  cross(h, 9, 'tow')
  assert.ok(h.s.ship.trade.favour)
  assert.equal(h.s.ship.trade.approach.days, schedule(start().s, 9, true).days + 1)
})
test('One hold for the quay, shipper, equipment and Kaveri. The letter pays only once.', () => {
  const g = start(),
    s = g.s
  assert.ok(houseDeal(s, 'buy'))
  assert.ok(commissionLot(s, 9))
  assert.ok(marketAction(s, 'night', 2))
  assert.equal(occupied(s), 3)
  assert.ok(!buy(s, 20))
  assert.ok(!changeFit(s, 'deck', 'jars'))
  assert.ok(!marketAction(s, 'night', 1))
  const amount = s.coins
  inward(g)
  dock(g)
  landed(g)
  assert.equal(s.coins, amount + 16)
  assert.equal(s.ship.trade.night, 'witness')
  assert.equal(occupied(s), 2)
})
test('A private offer must identify a real lot and stay in budget. The player accepts separately.', () => {
  const g = start(),
    s = g.s
  buy(s, 20)
  const speaker = '8-m',
    terms = brief(s, speaker, null).freightTerms.find((t) => t.action === 'reserve')
  assert.ok(terms.subject.includes('Nur'))
  const ask = (lot, silver) =>
    receive(s, speaker, null, 'Fix the blue cloth price?', {
      speech: 'Hasan can pay 78 silver for this one bale.',
      feeling: 'pride',
      trust: 0,
      memory: 'A marked bale',
      appraisal: 'none',
      offer: null,
      dispatch: null,
      freight: { action: 'reserve', lot, silver },
    })
  const silver = terms.maximum
  assert.ok(!ask(3, silver))
  assert.ok(!ask(1, silver + 30))
  assert.ok(ask(1, silver))
  assert.ok(!s.ship.trade.lots[0].reserved)
  assert.equal(proposal(s, speaker).silver, silver)
  assert.match(s.bourse.people[speaker].history.at(-1).reply, new RegExp('Nur in Aceh can hold ' + silver))
  assert.doesNotMatch(s.bourse.people[speaker].memory, /Hasan/)
  const saved = resume(g).s
  assert.ok(agree(saved, speaker))
  assert.equal(saved.ship.trade.lots[0].reserved.amount, silver)
  assert.ok(!agree(saved, speaker))
})
test('A swatch and a witnessed rubbing travel with their own lots', () => {
  const madras = start().s
  buy(madras, 20)
  assert.ok(agree(madras, '8-0'))
  assert.equal(invoice(madras, 9).gross, priceAt(madras, 20, 9, 30) + 6)
  const s = start(9, 12).s
  buy(s, 22)
  buy(s, 22)
  const before = invoice(s, 1).gross
  assert.ok(!marketAction(s, 'witness', 1))
  assert.ok(marketAction(s, 'crack', 1))
  assert.ok(marketAction(s, 'rub', 1))
  assert.ok(agree(s, '9-1'))
  assert.equal(invoice(s, 1).gross, before + 24)
  assert.equal(marketAction(s, 'rub', 1), false)
  assert.ok(!s.ship.trade.lots[1].resin.witness)
})
test('A cashless shipper can get back on their feet at every port', () => {
  for (let i = 0; i < 12; i++) {
    const g = start(i),
      s = g.s,
      to = defaultBuyer(s, i)
    s.coins = 0
    s.ship.food = s.ship.water = s.ship.hull = 2
    assert.ok(commissionLot(s, to))
    cross(g, to)
    dock(g)
    assert.ok(sellLots(s))
    assert.ok(s.coins > 0)
  }
})
test('Fittings can be switched at the yard without duplication, refunds or free refills', () => {
  const s = start().s,
    t = s.ship.trade
  s.coins = 1000
  assert.ok(changeFit(s, 'rig', 'spread'))
  assert.ok(changeFit(s, 'rig', 'handy'))
  assert.equal(s.upgrade, 0)
  assert.equal(s.ship.gear.helm, true)
  assert.ok(changeFit(s, 'deck', 'jars'))
  assert.equal(capacityOf(t), 2)
  assert.ok(changeFit(s, 'deck', 'tow'))
  assert.ok(changeFit(s, 'deck', 'jars'))
  assert.equal(s.coins, 1000 - 55 - 38 - 46 - 58)
  assert.equal(s.ship.water, 100)
  assert.ok(changeFit(s, 'hullType', 'trader'))
  assert.equal(capacityOf(t), 3)
})
test('An old locked invoice remains payable', () => {
  const g = start(),
    s = g.s
  buy(s, 20)
  inward(g)
  s.ship.trade.lock.offers = { 20: 89 }
  dock(g)
  assert.equal(invoice(s, 9).gross, 89)
  assert.notEqual(priceAt(s, 20, 9, 30), 89)
})

test('A wreck releases the buyer’s escrow and destroys the shipment once', () => {
  const g = start(),
    s = g.s
  buy(s, 20)
  const buyer = s.bourse.people['9-m'],
    before = buyer.cash
  assert.ok(agree(s, '8-m'))
  assert.equal(buyer.cash, before - s.ship.trade.lots[0].reserved.amount)
  inward(g)
  wreck(g, 'hull')
  wreck(g, 'hull')
  assert.equal(buyer.cash, before)
  assert.equal(invoice(s, 9).count, 0)
  assert.equal(s.ship.trade.approach, null)
})

test('A rival can reach the scales after landing while the player is still on foot', () => {
  const g = start()
  commissionLot(g.s, 9)
  buy(g.s, 20)
  inward(g)
  dock(g)
  const first = invoice(g.s, 9).gross
  g.s.ship.trade.arrival.elapsed = g.s.ship.trade.arrival.rival.eta - 0.01
  const saved = resume(g)
  saved.tick(0.025, { x: 0, z: 0 })
  saved.tick(0.025, { x: 0, z: 0 })
  assert.ok(invoice(saved.s, 9).gross < first - 10)
  assert.equal(supply(saved.s, 20, 9), 2)
})
