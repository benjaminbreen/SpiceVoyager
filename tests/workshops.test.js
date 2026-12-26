import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { districts, neighbour, housesOf } from '../src/neighbours.js'
import { portPlan } from '../src/portPlan.js'
import { streetRoute } from '../src/portWalk.js'
import { exchange, brief, mentioned, inventory, localLead, quote } from '../src/exchange.js'
import { cargoOf } from '../src/goods.js'
import { priceTag } from '../src/silver.js'
import { shopDeal } from '../src/shopRows.js'
import { walkTo } from './tradePilot.js'
import { makerLot, buyFromMaker } from '../src/makers.js'
import { homePage, greeting } from '../src/homes.js'
import { actors, dealer } from '../src/factors.js'
import { localKeys } from '../src/gazetteer.js'
import { navigation, station, goodsForSale } from '../src/trade.js'

function start(port) {
  const g = new Game({
    ...newRun(port % 3, 162),
    coins: 104,
    port,
    x: 0,
    z: -15,
    y: 1.36,
  })
  exchange(g.s)
  return g
}
function walk(g, goal) {
  const s = g.s
  s.goal = goal
  const p = navigation(s)
  let steps = 0
  while (Math.hypot(s.x - p.x, s.z - p.z) > 0.56 && steps++ < 3200) {
    let next = streetRoute(s).find((q) => Math.hypot(q.x - s.x, q.z - s.z) > 0.57) ?? p
    g.tick(1 / 30, { ...walkTo(s, next), run: true })
  }
  assert.ok(steps < 3200, goal + ' blocked at ' + [s.x, s.z] + ' aiming for ' + [p.x, p.z])
}
for (const { port, name, people } of districts) {
  test(name + ' · walk the district and return to sea', () => {
    const g = start(port),
      s = g.s
    for (const id of [7, 2, 3, 8, 4, 9, 5, 6]) {
      const a = neighbour(port, id)
      const goal = 'door-' + a.key
      walk(g, goal)
      if (a.country && !s.country) {
        assert.equal(g.action?.[1], 'country')
        g.press('e')
        assert.equal(s.country, true)
        assert.equal(s.goal, goal)
        walk(g, goal)
      }
      assert.equal(g.action?.[1], a.mobile ? 'factor' : 'workshop', a.name)
      g.press('e')
      if (a.mobile) {
        assert.equal(s.contact, id)
        continue
      }
      assert.equal(s.room?.id, id)
      for (const x of [-2.65, 3.25]) {
        const dest = { x, z: -0.61 }
        for (let step = 0; step < 100 && Math.hypot(s.room.x - x, s.room.z + 0.61) > 0.2; step++)
          g.tick(1 / 30, walkTo(s.room, dest))
        assert.equal(g.action?.[1], x < 0 ? 'host' : 'shelf')
        g.press('e')
      }
      assert.ok(s.notes.includes(a.key))
      g.press('r')
      assert.ok(!s.room)
    }
    g.press('r')
    walk(g, 'outward')
    assert.equal(g.action?.[1], 'country')
    g.press('e')
    assert.ok(!s.country)
    walk(g, 'outward')
    assert.equal(g.action?.[1], 'launch')
    g.press('e')
    assert.equal(s.foreignSea, port)
  })
  test(name + ' · a maker sells one lot a day below the market price, and a save keeps it', () => {
    for (const a of people) {
      const g = start(port),
        s = g.s
      const plan = portPlan(port, a.country)
      const q = plan.places.find((q) => q.id === a.id)
      Object.assign(s, { country: a.country, x: q.x, z: q.z })
      if (a.country) assert.ok(!station(s))
      assert.ok(plan.free(s.x, s.z))
      const scene = brief(s, a.key, null)
      assert.ok(scene.surroundings.circumstances)
      assert.ok(Buffer.byteLength(JSON.stringify(scene)) < 9000)
      assert.ok(scene.correspondents.every((e) => s.bourse.people[e.id]))
      if (a.mobile) continue
      g.press('e')
      assert.equal(s.room?.id, a.id)
      // Only someone whose trade is one of the port's goods has a lot to sell.
      if (a.makes == null) {
        assert.equal(makerLot(s), null)
        assert.ok(!buyFromMaker(s))
        assert.doesNotMatch(homePage(s, 'host')[2], /Buy/)
        continue
      }
      const { cost, price, key } = makerLot(s)
      assert.equal(key, localKeys(port)[a.makes])
      assert.ok(cost < price)
      const coins = s.coins
      assert.ok(buyFromMaker(s))
      assert.ok(!buyFromMaker(s))
      assert.equal(s.coins, coins - cost)
      const { road, id, baseCost, resin, ...lot } = s.ship.trade.lots[0]
      assert.deepEqual(lot, { key, cost, owed: 0, from: port })
      assert.ok(id > 0)
      assert.equal(baseCost, price)
      if (key === 22) assert.ok(resin)
      // A lot bought in the country has to be walked back to the gate.
      assert.equal(road != null, !!a.country)
      const r = new Game(JSON.parse(JSON.stringify(s))).s
      assert.equal(r.room.id, a.id)
      assert.equal(makerLot(r).bought, true)
      r.ship.day++
      assert.equal(makerLot(r).bought, false)
    }
  })
}
test('Extend a 45-person save without abandoning a promise or rerolling a contact', () => {
  const s = start(3).s,
    w = s.bourse
  for (const { people } of districts) for (const a of people) delete w.people[a.key]
  assert.equal(Object.keys(w.people).length, 45)
  const p = w.people['5-m']
  p.offer = { signed: true, due: 28 }
  p.memory = 'A dispute over a weight'
  const old = structuredClone(w.people)
  const migrated = exchange(s)
  assert.equal(Object.keys(migrated.people).length, 117)
  for (const [k, v] of Object.entries(old)) assert.deepEqual(migrated.people[k], v)
})

test('A referral can only direct the player to a known name. Local leads reflect actual shortages.', () => {
  const s = start(7).s
  const lead = localLead(s, 7)
  const p = s.bourse.people[lead.a.key]
  assert.ok(lead.text.endsWith('day ' + p.deadline + '.'))
  assert.deepEqual(
    mentioned(s, '7-5', 'Ask Mohan. I will send Aisha the cloth.')
      .map((q) => q.name)
      .sort(),
    ['Aisha', 'Mohan'],
  )
  assert.deepEqual(mentioned(s, '7-5', 'Mohana mentioned a man from elsewhere.'), [])
  assert.deepEqual(mentioned(s, '7-5', '<button data-a="track-door-7-3">Go</button>'), [])
})
// The words in a maker's trade or address that fit each good. A new maker, or
// a new good, needs a line here: an embroiderer does not sell pepper.
const trades = {
  'Seed pearls': /div/,
  'Coir rope': /net mender/,
  'Bottled cordials': /apothecary/,
  'Indigo cakes': /dyer/,
  'Coir hawsers': /cord maker/,
  'Mangrove poles': /mangrove/,
  'Copal resin': /perfumer/,
  'Yemeni coffee': /muleteer/,
  Myrrh: /gum seller/,
  Frankincense: /resin sorter/,
  'Dried dates': /date packer/,
  'Gujarat calico': /weaver/,
  'Gum lac': /lac worker/,
  'Painted chintz': /cloth painter/,
  'Indigo-blue cloth': /weaver/,
  'Sumatran pepper': /pepper/,
  'Benzoin resin': /aromatics/,
  'Tin ingots': /tin/,
  Rattan: /rattan/,
  'Cane sugar': /sugar broker/,
}
test('a lot is sold at the door only by someone whose trade is that good', () => {
  let makers = 0
  for (let port = 0; port < 12; port++)
    for (const a of housesOf(port)) {
      if (a.makes == null) continue
      makers++
      const [good] = goodsForSale[localKeys(port)[a.makes]]
      assert.ok(trades[good], 'no trade listed for ' + good)
      assert.match(a.craft, trades[good], a.name + ' at ' + a.place + ' sells ' + good)
    }
  assert.equal(makers, 21)
})
test('word going round names only people whose trade is dealing in rare goods', () => {
  for (let port = 0; port < 12; port++) {
    const s = start(port).s
    for (let day = 0; day < 12; day++, s.ship.day++) {
      const { a, text } = localLead(s, port)
      assert.equal(a.port, port)
      assert.ok(dealer(a), a.name + ' · ' + a.craft)
      assert.match(text, /is looking for .* and wants it by day \d+\.$/)
    }
  }
  // A rice grower, a water carrier and a fort mason are not sent for pearls.
  for (const k of ['9-5', '3-6', '3-7']) assert.ok(!dealer(actors[k]), actors[k].craft)
  for (const k of ['9-m', '1-1', '7-1', '6-2']) assert.ok(dealer(actors[k]), actors[k].craft)
})
test('a house page says what its resident is looking for only if they are a dealer', () => {
  for (let port = 0; port < 12; port++)
    for (const a of housesOf(port)) {
      const s = start(port).s
      s.room = { id: a.id, x: 0, z: 1.85, yaw: 0, heading: 0, side: 1 }
      s.country = a.country
      assert.equal(/is looking for/.test(homePage(s, 'host')[2]), dealer(a), a.name + ' · ' + a.craft)
    }
})
test('A stranger at home says who they are and what they offer, and keeps the shop talk folded', () => {
  let read = 0
  for (let port = 0; port < 12; port++)
    for (const { id } of housesOf(port)) {
      const s = start(port).s
      s.room = { id }
      const a = neighbour(port, id),
        page = homePage(s, 'host', true)[2],
        first = page.split('<details')[0]
      assert.ok(
        greeting(s, a).startsWith('Good day. I am ' + a.name + '. '),
        a.key + ' gives no reason to talk',
      )
      assert.ok(first.includes(greeting(s, a)), a.key)
      if (a.line) assert.ok(!first.includes(a.line) && page.includes(a.line), a.key + ' opens with shop talk')
      read++
    }
  assert.ok(read > 50, 'only ' + read)
})
// The rows on a house page, with the buttons it shows.
const counter = (s, state) => homePage(s, 'host', true, state)[2]
const atHuda = (coins = 300) => {
  const s = Object.assign(start(5).s, { coins, room: { id: 3 } })
  const p = exchange(s).people['5-3']
  p.cash = 900
  return { s, p }
}
test('A house page sells and buys rare goods on the page itself', () => {
  const { s, p } = atHuda()
  s.bag = { [p.need]: 1 }
  const [good] = Object.keys(p.stock).filter((k) => k !== p.need)
  const page = counter(s)
  assert.ok(page.includes('home-open-buy-' + good) && page.includes('home-open-sell-' + p.need))
  assert.doesNotMatch(page, /home-take/, 'nothing is sold before its row is opened')
  // Each price shown is the price paid.
  const cost = -quote(s, '5-3', good, true).pay
  assert.ok(page.includes(priceTag('Buy', cost)))
  assert.ok(counter(s, { asked: 'buy-' + good }).includes('home-take-buy-' + good))
  const { coins } = s,
    purse = p.cash
  assert.match(shopDeal(s, '5-3', 'take-buy-' + good), new RegExp('for ' + cost + ' silver'))
  assert.deepEqual([s.coins, p.cash, inventory(s, 'you')[good]], [coins - cost, purse + cost, 1])
  assert.equal(s.ship.trade.lots.at(-1).key, cargoOf[good], 'a lot goes to the hold')
  // Nobody in the port buys it back, and the page says why.
  assert.match(counter(s), /You bought yours in this port/)
  assert.ok(!counter(s).includes('home-open-sell-' + good))
  assert.ok(shopDeal(s, '5-3', 'take-sell-' + p.need))
  assert.equal(s.bag[p.need], undefined)
})
test('A counter offers no button for a price the player or the shop cannot pay', () => {
  const { s, p } = atHuda(1)
  s.bag = { [p.need]: 1 }
  p.cash = 0
  const page = counter(s)
  assert.doesNotMatch(page, new RegExp('home-open-buy|home-open-sell-' + p.need + '|maker-buy'))
  assert.match(page, /You are \d+ short/)
  assert.match(page, /Huda has too little silver for it today/)
  const before = JSON.stringify([s.coins, s.bag, p.stock])
  for (const op of ['take-buy-ambergris', 'take-sell-' + p.need]) assert.equal(shopDeal(s, '5-3', op), '')
  assert.equal(JSON.stringify([s.coins, s.bag, p.stock]), before)
})
test('A promise is settled before anything else is traded, and talk in progress survives a sale', () => {
  const { s, p } = atHuda()
  s.bag = { [p.need]: 2 }
  const terms = { take: p.need, takeCount: 1, give: 'none', giveCount: 0, pay: 40, days: 5, due: 6 }
  p.offer = { ...terms, signed: false }
  assert.ok(shopDeal(s, '5-3', 'take-sell-' + p.need))
  assert.equal(p.offer?.pay, 40)
  p.offer.signed = true
  assert.equal(shopDeal(s, '5-3', 'take-buy-ambergris'), '')
  // The maker's own lot is no part of the promise.
  assert.doesNotMatch(counter(s), /home-open-(?!buy-lot)/)
  assert.match(counter(s), /Your promise to Huda.*Settle/)
  s.bag = {}
  assert.doesNotMatch(counter(s), /Settle/)
})
