import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { cargoOf, catalog, goodInfo } from '../src/goods.js'
import { fairWind, glut, hear, landedAt, lastWord, markup, wordAge } from '../src/market.js'
import { deliver, priceAt } from '../src/commerce.js'
import { ashore } from '../src/company.js'
import { capacityOf, occupied } from '../src/hold.js'
import { invoice } from '../src/trade.js'
import {
  barter,
  bidFor,
  dealAtPrice,
  dealOn,
  exchange,
  inventory,
  provedFalse,
  quote,
  tryOwn,
  trySample,
} from '../src/exchange.js'
import { haggleTick, mayBargain, offered, openHouse, reply, shake, tells } from '../src/haggle.js'

const huda = '5-3'
function at(port = 5, seed = 1679, coins = 2000) {
  const s = new Game({ ...newRun(1, seed), port, ...allPorts[port].market, coins }).s
  exchange(s)
  return s
}
const load = (s, key, from = 0, more) =>
  s.ship.trade.lots.push({
    id: 700 + s.ship.trade.lots.length,
    key,
    from,
    cost: goodInfo(key).cost,
    owed: 0,
    ...more,
  })
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length

test('A good is dearer the farther it has come, and some cargoes lose money', () => {
  const near = [],
    far = [],
    all = []
  for (const g of catalog)
    for (const e of entries) {
      const m = markup(1679, g.id, e.id, 90)
      if (e.id === g.home) assert.equal(m, 1)
      else {
        all.push(m)
        ;(Math.abs(e.lon - entries[g.home].lon) < 12 ? near : far).push(m)
      }
    }
  assert.ok(mean(far) > mean(near) + 0.2)
  assert.ok(all.some((m) => m < 0.95) && Math.max(...all) < 3.2)
})
test('Prices sink while the monsoon brings ships in and climb when it stops', () => {
  const [from, to] = [5, 1],
    k = 14
  const days = Array.from({ length: 360 }, (_, d) => d),
    open = days.find((d) => fairWind(7, d, from, to) && !fairWind(7, d + 359, from, to))
  const average = (a) => mean([7, 367, 727, 1087].map((seed) => markup(seed, k, to, open + a)))
  assert.ok(average(2) > average(170) * 1.1, 'dear when the first ships come, cheap when the last do')
  assert.ok(average(350) > average(190) * 1.1, 'dearer again as stocks run out')
})
test('Away from a port you know the last price you heard. In port you see today’s', () => {
  const s = at(5),
    to = 7
  assert.ok(wordAge(s, to) > 5)
  const heard = priceAt(s, 15, to, 38)
  // Rivals land three lots there after the news left.
  deliver(s, 15, to, 3)
  assert.equal(priceAt(s, 15, to, 38), heard)
  assert.deepEqual(landedAt(s, to), { 15: 3 })
  assert.ok(hear(s, to, s.ship.day, 'Ratan'))
  assert.equal(lastWord(s, to).by, 'Ratan')
  assert.ok(priceAt(s, 15, to, 38) < heard * 0.75)
  assert.equal(hear(s, to, s.ship.day - 9, 'an old letter'), false, 'older news does not replace newer')
  s.port = to
  assert.equal(wordAge(s, to), 0)
  assert.equal(glut(0), 1)
})
test('Landing brings word of every other port, and none of it is from today', () => {
  const s = at(5)
  Object.assign(s, { port: 7 })
  s.ship.day = 70
  s.ship.trade.legs = 3
  ashore(s)
  for (const { id } of entries)
    assert.ok(id === 7 ? wordAge(s, id) === 0 : wordAge(s, id) > 2 && wordAge(s, id) < 90, id + '')
})

test('A lot in the hold is what a dealer buys, and what a dealer sells goes to the hold', () => {
  const s = at(5)
  const p = s.bourse.people[huda]
  Object.assign(p, { cash: 900, need: 'cinnamon', deadline: 9, trust: 2 })
  load(s, cargoOf.cinnamon)
  load(s, cargoOf.cinnamon, 0, { owed: 20 })
  // The one still owed for is not the player's to hand over.
  assert.equal(inventory(s, 'you').cinnamon, 1)
  const { pay } = quote(s, huda, 'cinnamon'),
    coins = s.coins
  assert.ok(dealAtPrice(s, huda, 'cinnamon'))
  assert.equal(s.coins, coins + pay)
  assert.equal(s.ship.trade.lots.length, 1)
  assert.equal(landedAt(s, 5)[cargoOf.cinnamon], 1, 'the market feels it too')
  p.stock.ambergris = 3
  while (occupied(s) < capacityOf(s.ship.trade)) assert.ok(dealAtPrice(s, huda, 'ambergris', true))
  assert.equal(dealAtPrice(s, huda, 'ambergris', true), null, 'no room for another')
  const lot = s.ship.trade.lots.at(-1)
  assert.equal(lot.baseCost, goodInfo(cargoOf.ambergris).cost)
  s.port = 7
  assert.ok(invoice(s, 7, lot.id).gross > 0, 'a merchant takes it as cargo')
})
test('A sample shows a false lot. Untried, it is paid for in full and found out later', () => {
  // The first world in which Huda's ambergris is false.
  let s
  for (let seed = 1; !s; seed++) {
    const t = at(5, seed)
    t.bourse.people[huda].stock.ambergris = 2
    const before = -quote(t, huda, 'ambergris', true).pay
    const copy = JSON.parse(JSON.stringify(t))
    assert.equal(typeof trySample(copy, huda, 'ambergris'), 'string')
    if (-quote(copy, huda, 'ambergris', true).pay < before / 3) s = t
  }
  assert.ok(dealAtPrice(s, huda, 'ambergris', true))
  const lot = s.ship.trade.lots[0]
  assert.ok(lot.flaw && !lot.known)
  const hoped = priceAt(s, lot.key, 7, lot.baseCost)
  assert.equal(invoice(s, 7, lot.id).gross, hoped, 'nobody has told the player')
  // Someone who cannot tell pays in full, and thinks the less of the player when they learn.
  const other = Object.keys(s.bourse.people).find(
    (k) => k.endsWith('-m') && !k.startsWith('5') && s.bourse.people[k].need,
  )
  const p = s.bourse.people[other]
  Object.assign(p, { cash: 900, trust: 1 })
  const full = bidFor(s, other, 'ambergris')
  assert.match(tryOwn(s, 'ambergris').text, /pin/)
  assert.equal(provedFalse(s, 'ambergris'), 1)
  assert.ok(invoice(s, 7, lot.id).gross < hoped / 3)
  assert.equal(bidFor(s, other, 'ambergris'), full)
  s.port = Number(other.split('-')[0])
  assert.ok(dealAtPrice(s, other, 'ambergris'))
  const { trust } = p
  s.ship.day += 9
  const { tidings } = exchange(s)
  assert.ok(p.trust <= trust - 2)
  assert.ok(tidings.some((t) => /It was false/.test(t)))
})
test('Nothing bought in a port can be sold there for more, by any road', () => {
  let tried = 0
  for (const seed of [3, 1679, 77123])
    for (const { id: port } of entries) {
      const fresh = () => {
        const s = at(port, seed)
        const here = Object.keys(s.bourse.people).filter((k) => k.startsWith(port + '-'))
        for (const k of here) Object.assign(s.bourse.people[k], { trust: 3, cash: 5000 })
        return { s, here }
      }
      const { s: first, here } = fresh()
      for (const from of here)
        for (const key of Object.keys(inventory(first, from))) {
          const { s } = fresh()
          const deal = dealAtPrice(s, from, key, true)
          if (!deal) continue
          tried++
          assert.ok(inventory(s, 'you')[key], 'the traveler has it')
          for (const to of here) {
            const q = quote(s, to, key)
            assert.ok(!q?.takeCount || q.pay < -deal.pay, [port, from, to, key, q?.pay, deal.pay] + '')
            assert.ok(!mayBargain(s, to, key) && !barter(s, to, key), key)
          }
        }
    }
  assert.ok(tried > 60)
  // Carried to another port, it sells.
  const s = at(5)
  s.bourse.people[huda].stock.musk = 1
  assert.ok(dealAtPrice(s, huda, 'musk', true))
  s.port = 7
  s.ship.trade.legs++
  s.bourse.people['7-m'].cash = 900
  assert.ok(quote(s, '7-m', 'musk').pay > 0)
})
test('Goods make up for silver when either side is short', () => {
  const s = at(5)
  const p = s.bourse.people[huda]
  Object.assign(p, { cash: 30, need: 'cinnamon', deadline: 20, stock: { dragonsblood: 2, benzoin: 1 } })
  load(s, cargoOf.cinnamon)
  assert.equal(quote(s, huda, 'cinnamon'), null)
  const o = barter(s, huda, 'cinnamon')
  assert.ok(o.pay <= 30 && p.stock[o.give] && o.take === 'cinnamon')
  const coins = s.coins
  assert.ok(dealOn(s, huda, o))
  assert.equal(s.coins, coins + o.pay)
  assert.ok(inventory(s, 'you')[o.give] === 1 && !inventory(s, 'you').cinnamon)
  // The other way about.
  Object.assign(p, { cash: 500, need: 'saffron', stock: { ambergris: 1 } })
  s.coins = 60
  s.ship.trade.lots = []
  load(s, cargoOf.saffron)
  const q = barter(s, huda, 'ambergris', true)
  assert.ok(q.take === 'saffron' && q.give === 'ambergris' && -q.pay <= 60)
  assert.ok(dealOn(s, huda, q))
  assert.ok(inventory(s, 'you').ambergris === 1 && !inventory(s, 'you').saffron)
})
test('A house bargains over one costly thing a day, and right answers move the price your way', () => {
  for (const buy of [true, false]) {
    const s = at(5)
    const p = s.bourse.people[huda]
    Object.assign(p, { cash: 900, stock: { ambergris: 1 }, need: 'cinnamon', deadline: 9, trust: 0 })
    load(s, cargoOf.cinnamon)
    const key = buy ? 'ambergris' : 'cinnamon'
    const h = openHouse(s, huda, key, buy)
    assert.ok(h)
    for (let j = 0; j < 4000 && !h.sold; j++) {
      if (h.phase === 'tell') reply(s, h, tells[h.rounds[h.n].kind].answer)
      else if (h.phase === 'close') shake(s, h)
      else haggleTick(s, h, 0.05)
    }
    const { cash } = h.sold
    assert.ok(buy ? cash < h.asked * 0.85 : cash > h.asked * 1.15, cash + ' of ' + h.asked)
    assert.equal(offered(s, h), cash)
    assert.equal(s.coins, 2000 + (buy ? -cash : cash))
    p.stock.ambergris = 2
    assert.ok(!mayBargain(s, huda, 'ambergris', true), 'once a day')
    s.ship.day += 1
    exchange(s)
    p.stock.ambergris = 2
    p.offer = null
    assert.ok(mayBargain(s, huda, 'ambergris', true))
  }
})
