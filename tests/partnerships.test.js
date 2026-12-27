import test from 'node:test'
import assert from 'node:assert/strict'
import { loseCargo } from '../src/survival.js'
import { callWatch } from '../src/watch.js'
import { landUnseen, landedUnseen } from '../src/customs.js'
import { bestPort } from '../src/holdPage.js'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { termsStrip, forecastLot, manifestLine } from '../src/termsStrip.js'
import { exchange } from '../src/exchange.js'
import { quayDay } from '../src/daily.js'
import { introduced } from '../src/affiliations.js'
import { contract, deliver, defaultBuyer, supply, reserve } from '../src/commerce.js'
import {
  releaseTerms,
  buy,
  marketAction,
  invoice,
  schedule,
  gate,
  castOff,
  advancePassage,
  landed,
  companyBid,
  returnLot,
} from '../src/trade.js'

function start(port = 5, id = 0, friend = true) {
  const g = new Game({ ...newRun(id, 1679), port, ...allPorts[port].market, coins: 96, novice: true })
  exchange(g.s)
  if (friend) g.s.ship.trade.friends = { [port]: true }
  return g
}
const load = (s, kind, to = 7) => marketAction(s, kind, to, to)
function cross(g, to = 7) {
  const s = g.s,
    from = s.port
  Object.assign(s, gate(from), { port: -1, foreignSea: from < 3 ? null : from })
  s.ship.food = s.ship.water = 100
  assert.ok(castOff(g, to, false))
  assert.ok(advancePassage(g))
  Object.assign(s, allPorts[to].market, { port: to, foreignSea: null })
  landed(g)
}
test('Each port offers an introduced partner a share. Quotes do not take stock or money', () => {
  for (const p of allPorts.keys()) {
    const { s } = start(p),
      to = defaultBuyer(s, p),
      q = quayDay(s)
    const partner = s.bourse.people[p + '-m'],
      before = partner.cash
    const lot = contract(s, to, 'share')
    assert.ok(lot, allPorts[p].name)
    const estimated = forecastLot(s, to, lot)
    assert.match(termsStrip(s, to), /Go halves/)
    assert.equal(partner.cash, before)
    assert.equal(s.ship.trade.lots.length, 0)
    assert.equal(quayDay(s).stock, q.stock)
    assert.ok(load(s, 'share', to))
    assert.equal(s.coins, 96 - lot.cost)
    assert.equal(partner.cash, before - lot.share.stake - lot.share.fee)
    assert.equal(quayDay(s).stock, q.stock - Number(lot.key === q.key))
    assert.equal(schedule(s, to, false).profit, estimated.profit)
    assert.equal(load(s, 'carry', to), false)
    assert.ok(returnLot(s))
    assert.equal(partner.cash, before)
    assert.equal(s.coins, 96)
    assert.equal(quayDay(s).stock, q.stock)
    assert.equal(returnLot(s), false)
  }
})
test('Freight earns an introduction at both ends. Cash, trust and the destination are checked again at signing', () => {
  const g = start(5, 0, false),
    s = g.s
  assert.equal(load(s, 'share'), false)
  assert.ok(load(s, 'carry'))
  cross(g)
  assert.equal(introduced(s, 7), false)
  assert.ok(marketAction(s, 'sell', s.ship.trade.lots[0].id))
  assert.ok(introduced(s, 5) && introduced(s, 7))
  const p = s.bourse.people['7-m']
  assert.ok(contract(s, 5, 'share'))
  assert.equal(marketAction(s, 'share', 5, 4), false)
  p.cash = 1
  assert.equal(load(s, 'share', 5), false)
  p.cash = 80
  p.trust = -1
  assert.equal(load(s, 'share', 5), false)
  p.trust = 1
  s.coins = 0
  assert.equal(load(s, 'share', 5), false)
  assert.ok(load(s, 'carry', 5))
})
test('Mocha coffee and resin fit one purse. Selling private goods leaves the coffee for its partner', () => {
  const g = start()
  assert.ok(buy(g.s, 13))
  assert.equal(buy(g.s, 39), false)
  assert.ok(returnLot(g.s))
  assert.ok(load(g.s, 'share'))
  assert.equal(g.s.coins, 72)
  assert.ok(buy(g.s, 39))
  assert.equal(g.s.coins, 14)
  assert.match(manifestLine(g.s, 7), /Halves with Salih/)
  const saved = new Game(JSON.parse(JSON.stringify(g.s))),
    s = saved.s
  const l = s.ship.trade.lots[0]
  assert.equal(reserve(s, l, 8), false)
  assert.equal(invoice(s, 8, l.id).count, 0)
  cross(saved)
  const bill = invoice(s, 7)
  assert.ok(bill.fee > 0)
  const stock = supply(s, 13, 7)
  assert.ok(marketAction(s, 'private'))
  assert.equal(s.ship.trade.lots[0].id, l.id)
  assert.equal(marketAction(s, 'private'), false)
  const v = invoice(s, 7)
  assert.equal(v.fee, 0)
  const { gross, duty, fee } = v.rows[0].share
  assert.equal(v.cash, Math.ceil((gross - duty) / 2) + fee)
  const partner = s.bourse.people['5-m'],
    before = partner.cash
  assert.ok(marketAction(s, 'sell', l.id))
  assert.equal(partner.cash, before + Math.floor((gross - duty) / 2))
  assert.equal(s.coins - 96, bill.profit)
  assert.equal(supply(s, 13, 7), stock + 1)
  assert.equal(marketAction(s, 'sell', l.id), false)
})
test('Supply changes the return on shares and outright purchases, never the freight wage', () => {
  for (const mode of ['carry', 'share', 'buy']) {
    const g = start(),
      s = g.s
    assert.ok(mode === 'buy' ? buy(s, 13) : load(s, mode))
    cross(g)
    const first = invoice(s, 7).profit
    deliver(s, 13, 7, 2)
    const late = invoice(s, 7).profit
    assert.ok(mode === 'carry' ? late === first : late < first)
    assert.ok(marketAction(s, 'sell', s.ship.trade.lots[0].id))
    assert.equal(s.coins - 96, late)
  }
})
test('Phaulkon trades two silver of his fee for six up front. Undo and settlement each account for it once', () => {
  const g = start(8, 4),
    s = g.s
  assert.ok(load(s, 'advance', 9))
  assert.equal(s.coins, 102)
  s.coins = 5
  assert.equal(returnLot(s), false)
  s.coins = 102
  assert.ok(returnLot(s))
  assert.equal(s.coins, 96)
  assert.ok(load(s, 'advance', 9))
  const estimate = schedule(s, 9, false).profit
  cross(g, 9)
  const v = invoice(s, 9)
  assert.equal(v.gross, 10)
  assert.equal(v.profit, 16 - v.fee)
  assert.equal(estimate, v.profit)
  assert.ok(marketAction(s, 'sell', s.ship.trade.lots[0].id))
  assert.equal(s.coins - 96, estimate)
})
test('Bowrey can lock the Madras warehouse price for his own pepper, within Thomas’s means', () => {
  const g = start(9, 3),
    s = g.s
  assert.ok(buy(s, 21))
  const lot = s.ship.trade.lots[0],
    clerk = s.bourse.people['8-1']
  clerk.cash = 0
  assert.equal(companyBid(s, lot), 0)
  assert.equal(marketAction(s, 'company', lot.id), false)
  clerk.cash = 200
  const bid = companyBid(s, lot)
  assert.ok(bid > 0)
  assert.ok(marketAction(s, 'company', lot.id))
  assert.equal(clerk.cash, 200 - bid)
  assert.equal(marketAction(s, 'company', lot.id), false)
  cross(g, 8)
  deliver(s, 21, 8, 4)
  assert.equal(invoice(s, 8).gross, bid)
  assert.ok(marketAction(s, 'sell', lot.id))
})

test('A buyout is final, transfers both halves and gives the partner back the carriage fee', () => {
  const g = start(),
    s = g.s
  assert.ok(load(s, 'share'))
  const lot = s.ship.trade.lots[0]
  assert.equal(bestPort(s).gain, schedule(s, 7, false).profit)
  assert.equal(releaseTerms(s, lot), null)
  cross(g, 8)
  const p = s.bourse.people['5-m'],
    before = p.cash,
    trust = p.trust
  const { cost } = releaseTerms(s, lot)
  assert.equal(cost, 27)
  assert.equal(invoice(s, 8).count, 0)
  assert.ok(marketAction(s, 'release', lot.id))
  assert.equal(p.cash, before + cost + 9)
  assert.equal(p.trust, trust - 1)
  assert.equal(marketAction(s, 'release', lot.id), false)
  assert.equal(lot.cost, 24 + cost)
  assert.ok(marketAction(s, 'private'))
})
test('Rescinding a firm bid releases the deposit once and cannot inflate the sale price', () => {
  const { s } = start()
  assert.ok(buy(s, 13))
  const l = s.ship.trade.lots[0],
    value = invoice(s, 8).gross
  const buyer = s.bourse.people['7-m'],
    before = buyer.cash
  assert.ok(marketAction(s, 'reserve', l.id, 7))
  assert.ok(buyer.cash < before)
  assert.ok(marketAction(s, 'release', l.id))
  assert.equal(returnLot(s), false)
  assert.equal(invoice(s, 8).gross, value)
  assert.equal(buyer.cash, before + 4)
  assert.equal(marketAction(s, 'release', l.id), false)
})
test('Shipwreck costs both parties their stake. A rescued parcel remains funded', () => {
  const { s } = start(),
    p = s.bourse.people['5-m'],
    before = p.cash
  assert.ok(load(s, 'share'))
  const l = s.ship.trade.lots[0]
  loseCargo(s, [l])
  assert.equal(p.cash, before - 32)
  loseCargo(s)
  loseCargo(s)
  assert.equal(p.cash, before - 23)
  assert.equal(s.coins, 72)
})
test('Shop goods cannot be refunded by the quay. A signed promise takes priority over a new shipment', () => {
  const { s } = start(),
    p = s.bourse.people['5-m']
  p.cash = 24
  p.offer = { signed: true, pay: 23 }
  assert.equal(load(s, 'carry'), false)
  assert.equal(p.cash, 24)
  s.ship.trade.lots.push({ id: 7, key: 13, from: 5, owed: 0, cost: 55 })
  assert.equal(returnLot(s), false)
  assert.equal(s.coins, 96)
  assert.doesNotMatch(manifestLine(s, 7), /Undo load/)
})
test('Phaulkon can pay for the passage on a smaller commission even if he spends his whole advance', () => {
  const g = start(5, 4),
    s = g.s
  assert.ok(load(s, 'advance', 8))
  s.coins = 0
  cross(g, 8)
  assert.ok(marketAction(s, 'sell', s.ship.trade.lots[0].id))
  assert.ok(s.coins >= 0)
})
test('The watch lists joint cargo for duty when the player has no silver or private goods to forfeit', () => {
  const g = start(8),
    s = g.s
  assert.ok(load(s, 'share', 9))
  cross(g, 9)
  const gross = invoice(s, 9).rows[0].share.gross
  s.coins = 0
  const beach = allPorts[9].dock
  landUnseen(s, gross, beach)
  assert.ok(landedUnseen(s))
  assert.ok(callWatch(g, s, { fee: 20, loss: 1, seize: true }))
  for (let i = 0; i < 600 && s.alarm; i++) g.tick(1 / 60, { x: 0, z: 0 })
  assert.ok(!s.alarm)
  assert.ok(!landedUnseen(s))
  assert.equal(landUnseen(s, gross, beach), null)
  assert.ok(invoice(s, 9).rows[0].share.duty > 0)
})

test('On all 132 routes the counter and chart agree for each offer and an advance can always be spent', () => {
  let routes = 0,
    available = 0,
    declined = 0
  for (const from of allPorts.keys()) {
    const { s } = start(from, 4)
    const t = s.ship.trade
    for (const to of allPorts.keys()) {
      if (from === to) continue
      routes++
      const carry = contract(s, to)
      if (!carry) {
        declined++
        assert.equal(termsStrip(s, to), '')
        assert.equal(load(s, 'carry', to), false)
        continue
      }
      available++
      for (const kind of ['carry', 'advance', 'share']) {
        const l = contract(s, to, kind)
        if (!l) continue
        const before = forecastLot(s, to, l)
        assert.ok(load(s, kind, to))
        assert.equal(schedule(s, to, false).profit, before.profit)
        if (l.advance) assert.ok(before.fee <= l.hire)
        assert.ok(returnLot(s))
        assert.equal(s.coins, 96)
        assert.equal(t.lots.length, 0)
      }
    }
  }
  assert.equal(routes, 132)
  assert.ok(available >= 12 && declined > 0)
})
test('A second shipment draws from the same shelf as a private sale and can be returned before departure', () => {
  const { s } = start(5, 7)
  assert.ok(load(s, 'carry'))
  assert.ok(load(s, 'extra'))
  assert.ok(buy(s, 14))
  assert.equal(s.ship.trade.shelf.used[14], 2)
  assert.ok(returnLot(s))
  assert.ok(returnLot(s))
  assert.equal(s.ship.trade.shelf.used[14], 0)
})

test('The chart allows for the trip out of the harbour before a privately supplied voyage', () => {
  const { s } = start(9)
  assert.ok(load(s, 'share', 8))
  const q = schedule(s, 8, false)
  s.ship.water = q.water + 7
  assert.equal(schedule(s, 8, false).ok, false)
  s.ship.water = q.waterNeeded
  assert.equal(schedule(s, 8, false).ok, true)
  Object.assign(s, gate(9), { port: -1, foreignSea: 9 })
  s.ship.water -= 6
  assert.equal(schedule(s, 8, false).ok, true)
})
