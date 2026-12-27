import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { dayPlan, quayDay, shipped, nextEvent, clockTime, localHour } from '../src/daily.js'
import { buy, returnLot, bid, invoice } from '../src/trade.js'
import { advanceFleet } from '../src/company.js'
import { supply } from '../src/commerce.js'
import { buyBasket, victual, yardFee } from '../src/passage.js'
import { fieldJobs } from '../src/countryWork.js'
import { fieldPosition } from '../src/farmRoutes.js'
import { merchantPage } from '../src/merchantBook.js'
import { waitAtMarket } from '../src/portHours.js'

const at = (port = 6) => new Game({ ...newRun(1, 1679), port, ...allPorts[port].market, coins: 1200 }).s
const reload = (s) => new Game(JSON.parse(JSON.stringify(s))).s
const hour = (s, h) => (s.ship.day = (h - 8) / 24)
test('Each delivery reaches the market when the goods or provisions appear. Each hoist takes one lot.', () => {
  for (const i of allPorts.keys()) {
    const s = at(i),
      p = dayPlan(i)
    assert.equal(quayDay(s).stock, 3)
    assert.equal(quayDay(s).price, quayDay(s).base)
    let loads = 0
    for (const event of p.events) {
      const before = quayDay(s)
      assert.equal(nextEvent(s), event)
      assert.ok(waitAtMarket(s))
      assert.equal(clockTime(localHour(s)), clockTime(event.hour))
      const q = quayDay(s)
      if (event.run) {
        const r = event.run
        const worker = fieldJobs(i)[r.worker]
        const pos = fieldPosition(worker, s)
        assert.equal(pos.mode, 'market', i + ' ' + worker.name)
        assert.equal(pos.country, false)
        if (r.goods) assert.equal(q.stock, before.stock + (r.worker === 0 ? 2 : 1))
        else assert.equal(q.provisions, before.provisions + 2)
      } else if (event.warehouse) assert.equal(q.stock, before.stock + 2)
      else if (event.loading) assert.ok(q.price < q.base)
      else if (event.hoist) {
        assert.equal(q.stock, before.stock - 1)
        assert.equal(q.loaded, ++loads)
      } else {
        assert.equal(q.day, 1)
        assert.equal(q.stock, 3)
        assert.equal(q.provisions, 0)
        assert.equal(q.loaded, 0)
      }
    }
    assert.equal(loads, 3)
    assert.equal(s.company.day, 2)
    assert.equal(s.ship.trade.quays, undefined)
  }
})

test('Buying on delivery changes the next quote, preserves the destination bid and refunds the exact payment', () => {
  let s = at()
  const p = dayPlan(6)
  hour(s, p.restock - 0.01)
  assert.equal(quayDay(s).stock, 3)
  waitAtMarket(s)
  const q = quayDay(s)
  const coins = s.coins,
    price = bid(s, p.key, 5)
  assert.equal(q.price, 13)
  assert.equal(buy(s, p.key), true)
  assert.equal(s.coins, coins - q.price)
  assert.ok(quayDay(s).price > q.price)
  assert.equal(invoice(s, 5).gross, price)
  s = reload(s)
  assert.equal(quayDay(s).stock, 4)
  assert.equal(returnLot(s), true)
  assert.equal(s.coins, coins)
  assert.equal(quayDay(s).stock, 5)
  for (const brief of [false, true]) {
    const page = merchantPage(s, brief)[2]
    assert.match(page, /Dried dates · 5 lots · 13 silver/)
    assert.match(page, /Hamda brings goats/)
  }
})
test('Unsold stock can go aboard once. Returning cargo cannot retroactively fill a missed sling.', () => {
  const s = at(),
    p = dayPlan(6)
  s.ship.trade.stowage = 4
  hour(s, p.start)
  for (let n = 5; n > 0; n--) assert.ok(buy(s, p.key))
  const coins = s.coins
  assert.equal(buy(s, p.key), false)
  assert.equal(coins, s.coins)
  assert.match(merchantPage(s, true)[2], /Sold out/)
  assert.doesNotMatch(merchantPage(s, true)[2], /data-a="load-16"/)
  waitAtMarket(s)
  assert.ok(returnLot(s))
  assert.equal(quayDay(s).loaded, 0)
  assert.equal(quayDay(s).stock, 1)
  waitAtMarket(s)
  assert.equal(quayDay(s).loaded, 1)
  waitAtMarket(s)
  assert.ok(returnLot(s))
  assert.equal(quayDay(s).stock, 1)
  assert.equal(shipped(s, 6, 0), 1)
  waitAtMarket(s)
  assert.ok(returnLot(s))
  assert.equal(quayDay(s).stock, 3)
})
test('Credit uses the marked price and a failed purchase leaves stock alone', () => {
  const s = at()
  s.coins = 0
  waitAtMarket(s)
  assert.ok(!buy(s, 15))
  assert.ok(buy(s, 16))
  const v = invoice(s, 5)
  assert.equal(v.debt, 18)
  assert.equal(v.cash, v.profit)
  assert.ok(!buy(s, 16))
  assert.equal(quayDay(s).stock, 4)
  assert.ok(returnLot(s))
  assert.equal(s.coins, 0)
  assert.equal(quayDay(s).stock, 5)
})
test('Shepherds supply the yard and the market from the same finite stock, including after reload', () => {
  let s = at(4)
  const r = dayPlan(4).runs[0]
  hour(s, r.arrive - 0.02)
  Object.assign(s.ship, { food: 40, water: 94, hull: 80 })
  assert.equal(yardFee(s), 12)
  assert.ok(!buyBasket(s))
  waitAtMarket(s)
  assert.equal(yardFee(s), 8)
  s.coins = 1
  assert.ok(!buyBasket(s))
  assert.ok(!victual(s))
  assert.equal(quayDay(s).provisions, 2)
  s.coins = 10
  assert.ok(buyBasket(s))
  assert.equal(s.ship.food, 68)
  assert.equal(s.ship.water, 100)
  assert.equal(s.ship.hull, 80)
  s = reload(s)
  assert.equal(quayDay(s).provisions, 1)
  assert.ok(victual(s))
  assert.equal(s.coins, 0)
  assert.equal(s.ship.hull, 100)
  assert.equal(s.ship.food, 100)
  assert.equal(quayDay(s).provisions, 0)
  assert.equal(yardFee(s), 12)
  waitAtMarket(s)
  s.coins = 12
  assert.ok(!buyBasket(s))
  assert.equal(s.coins, 12)
})
test('A rival sails with the lighter’s dates and adds supply at the far end unless the player buys them first', () => {
  const s = at()
  s.ship.trade.stowage = 4
  s.company.captains.forEach((c) => (c.wake = 100))
  const c = s.company.captains[6]
  c.cash = 100
  c.wake = 2
  c.temper = 'prudent'
  hour(s, 14)
  const taken = reload(s)
  for (let n = 0; n < 5; n++) assert.ok(buy(taken, 16))
  taken.ship.day = s.ship.day = 1
  advanceFleet(s)
  advanceFleet(taken)
  assert.equal(c.port, -1)
  assert.equal(c.cargo, 16)
  assert.notEqual(taken.company.captains[6].cargo, 16)
  assert.ok(taken.company.news.some((n) => n.text.includes('No dried dates left')))
  assert.ok(s.company.news.some((n) => n.text.includes('with dried dates.')))
  const destination = c.to,
    alt = reload(s)
  s.ship.day = c.wake - 1
  advanceFleet(s)
  while (alt.ship.day < s.ship.day) {
    alt.ship.day++
    advanceFleet(alt)
  }
  assert.deepEqual(alt.company.captains, s.company.captains)
  assert.equal(supply(s, 16, destination), 1)
})
