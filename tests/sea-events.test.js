import { test } from 'node:test'
import assert from 'node:assert/strict'
import { priceAt } from '../src/commerce.js'
import { advancePassage, passageChoice } from '../src/trade.js'
import { atSea, play, step } from './at-sea.js'
import { mastLight } from '../src/landfall.js'
import { seaDecision } from '../src/freightBook.js'
import {
  DAY,
  NIGHT,
  answerShip,
  begin,
  due,
  keepBeat,
  logOf,
  offersAt,
  passing,
  tickBeat,
  wordsFor,
} from '../src/seaEvents.js'

const search = (v) => ({ to: v.t > 2 ? v.spot : { x: 0.5, y: 0.5 } })
// Another captain who has crossed paths with this ship.
function meet(over = {}) {
  const sea = atSea()
  for (const c of sea.s.company.captains) Object.assign(c, { port: c.home, relation: 0 })
  const c = Object.assign(sea.s.company.captains[1], {
    port: -1,
    at: 5,
    to: 7,
    cargo: 13,
    cash: 200,
    wake: 50,
    duration: 14,
    ...over,
  })
  return { ...sea, c }
}

test('the night brings a star or a leak, and the day something ordinary, once each', () => {
  const { g, s, q } = atSea({ legs: 0 })
  assert.equal(due(s, q, NIGHT - 0.01), null)
  assert.equal(due(s, q, NIGHT), 'sight', 'a first voyage never opens with a leak')
  keepBeat(g, q, begin('sight', s, q))
  assert.equal(due(s, q, NIGHT + 0.1), null)
  const kind = due(s, q, DAY)
  assert.ok(['fish', 'ship', 'rain', 'lead'].includes(kind))
  keepBeat(g, q, begin(kind, s, q))
  assert.equal(due(s, q, 0.99), null)
  assert.ok(logOf(q))
})
test('nothing interrupts a decision, and a passage can still be skipped whole', () => {
  const { g, s, q } = atSea({ fast: true })
  assert.equal(due(s, q, NIGHT), null, 'alone, the night belongs to the decision')
  assert.ok(advancePassage(g))
  assert.equal(due(s, q, DAY), null)
  assert.ok(passageChoice(g, 'race'))
  assert.ok(due(s, q, DAY))
  assert.ok(advancePassage(g))
  assert.equal(s.ship.trade.crossing, null)
})
test('a worn hull leaks more often, braces help, and never twice running', () => {
  const count = (hull, frame) =>
    Array.from({ length: 160 }, (_, seed) => {
      const { s, q } = atSea({ seed: seed * 7 + 1, hull })
      s.ship.trade.frame = frame
      return due(s, q, NIGHT) === 'leak'
    }).filter(Boolean).length
  const sound = count(100),
    worn = count(45)
  assert.ok(sound > 0 && worn > sound * 2, sound + ' and ' + worn)
  assert.ok(count(45, 'ribs') < worn)
  const { s, q } = atSea()
  s.ship.hull = 1
  s.ship.trade.leaked = s.ship.trade.legs - 1
  assert.notEqual(due(s, q, NIGHT), 'leak')
})
test('a leak found quickly costs nothing, and one never found wets the cargo', () => {
  const quick = atSea(),
    v = begin('leak', quick.s, quick.q)
  const time = play(v, (v) => v.found, search)
  assert.equal(v.grade, 'quick')
  assert.ok(time > 3 && time < 9, time + ' seconds')
  assert.deepEqual(keepBeat(quick.g, quick.q, v), { grade: 'quick', hull: 0, wet: false })
  assert.equal(quick.s.ship.hull, 100)
  assert.ok(quick.s.craft.xp > 0)

  const slow = atSea(),
    w = begin('leak', slow.s, slow.q)
  slow.s.ship.trade.lots[0].key = 19
  play(w, () => true)
  assert.equal(w.grade, 'lost')
  assert.ok(keepBeat(slow.g, slow.q, w).wet)
  assert.equal(slow.s.ship.hull, 92)
  assert.ok(slow.s.ship.trade.lots[0].wet)
})
test('holding the wrong seam does nothing, and the lantern follows the keys', () => {
  const { s, q } = atSea(),
    v = begin('leak', s, q)
  const [p] = v.damp
  for (let i = 0; i < 180; i++) tickBeat(v, step, true, { to: p })
  assert.equal(v.plug, 0)
  const { x } = v.lamp
  for (let i = 0; i < 30; i++) tickBeat(v, step, false, { x: v.lamp.x > 0.5 ? -1 : 1, y: 0 })
  assert.ok(Math.abs(v.lamp.x - x) > 0.2)
})
test('a fish comes in if you let it run, and breaks the line if you do not', () => {
  const { g, s, q } = atSea(),
    food = q.food
  const v = begin('fish', s, q),
    time = play(v, (v) => !v.runs)
  assert.equal(v.grade, 'caught')
  assert.ok(time > 5 && time < 20, time + ' seconds')
  const got = keepBeat(g, q, v)
  assert.equal(q.food, food - got.food)
  assert.ok(got.food >= 8)

  const ends = (hold) =>
    new Set(
      Array.from({ length: 40 }, (_, seed) => {
        const { s, q } = atSea({ seed: seed * 997 + 3 }),
          v = begin('fish', s, q)
        play(v, hold)
        return v.fish + ' ' + v.grade
      }),
    )
  assert.deepEqual([...ends(() => true)].sort(), ['bonito parted', 'dorado parted'])
  assert.deepEqual([...ends(() => false)].sort(), ['bonito thrown', 'dorado thrown'])
})
test('a captain at sea sells from their own hold at a price worth paying', () => {
  const { g, s, q, c } = meet()
  assert.equal(passing(s, q), c)
  const v = begin('ship', s, q),
    offer = v.offers.find((o) => o.a === 'meet-buy')
  assert.ok(offer, JSON.stringify(v.offers))
  const { coins } = s,
    { cash } = c
  assert.ok(answerShip(g, q, v, 'meet-buy'))
  assert.equal(s.coins, coins - offer.price)
  assert.equal(c.cash, cash + offer.price)
  const lot = s.ship.trade.lots.at(-1)
  assert.deepEqual([lot.key, lot.from, lot.cost], [13, 5, offer.price])
  assert.ok(lot.id > 0)
  assert.equal(c.relation, 1)
  assert.ok(!answerShip(g, q, v, 'meet-buy'), 'one bargain to a meeting')
})
test('they buy only at a better price than your own port, and only with money they have', () => {
  // Bound for Mocha, where calico and pepper fetch more than they do in Muscat.
  const { g, s, q, c } = meet({ at: 7, to: 5, cargo: 17 })
  // Bought well below the usual price.
  for (const l of s.ship.trade.lots) Object.assign(l, { baseCost: 40, cost: 30 })
  const sell = offersAt(s, q, c).find((o) => o.a === 'meet-sell'),
    { coins } = s
  assert.ok(sell && sell.price <= c.cash)
  assert.ok(sell.price > priceAt(s, 7, 6, 40))
  assert.ok(answerShip(g, q, begin('ship', s, q), 'meet-sell'))
  assert.deepEqual(
    s.ship.trade.lots.map((l) => l.key),
    [17],
  )
  assert.equal(s.coins, coins + sell.price)
  c.cash = 0
  assert.ok(!offersAt(s, q, c).some((o) => o.a === 'meet-sell'))
})
test('freight and pledged lots are never offered, and a full hold is never sold to', () => {
  const { s, q, c } = meet()
  assert.ok(offersAt(s, q, c).some((o) => o.a === 'meet-buy'))
  for (const l of s.ship.trade.lots) l.reserved = { to: 6, amount: 50 }
  assert.ok(!offersAt(s, q, c).some((o) => o.a === 'meet-sell'))
  while (s.ship.trade.lots.length < 6) s.ship.trade.lots.push({ key: 17, from: 9, cost: 40, owed: 0, id: 20 })
  assert.ok(!offersAt(s, q, c).some((o) => o.a === 'meet-buy'))
})
test('a light aloft means the worst is past, and on the deck the cargo gets wet', () => {
  const lights = new Set()
  for (let seed = 1; seed < 40; seed++)
    lights.add(mastLight(atSea({ seed }).s, { fast: true, risk: 2, to: 6 }))
  assert.deepEqual([...lights].sort(), ['aloft', 'deck'])
  for (const [light, wet] of [
    ['aloft', false],
    ['deck', true],
  ]) {
    const { g, s, q } = atSea({ fast: true })
    Object.assign(q, { risk: 2, light })
    s.ship.trade.lots[0].key = 19
    advancePassage(g)
    assert.match(seaDecision(q, s), wet ? /bad sign/ : /worst of the storm is past/)
    passageChoice(g, 'race')
    advancePassage(g)
    assert.equal(!!s.ship.trade.lots[0].wet, wet, light)
  }
})
test('every event has words for each way it can end', () => {
  const { s, q } = meet()
  for (const [kind, ends] of [
    ['leak', ['quick', 'slow', 'lost']],
    ['fish', ['caught', 'parted', 'thrown']],
    ['ship', ['on', 'buy', 'sell', 'stores']],
  ])
    for (const grade of [undefined, ...ends]) {
      const w = wordsFor({ ...begin(kind, s, q), grade }, s, false)
      for (const text of [w.title, w.say]) assert.match(text, /^[A-Z0-9][^{}]+$/)
      assert.doesNotMatch(JSON.stringify(w), /undefined|NaN|\[object/)
    }
})
