import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries, localKeys } from '../src/gazetteer.js'
import { credit, standing } from '../src/shipping.js'
import { invoice } from '../src/trade.js'
import { visit, regard } from '../src/goodname.js'
import {
  tells,
  mayHaggle,
  openHaggle,
  haggleTick,
  reply,
  shake,
  offered,
  showing,
  limit,
  stage,
} from '../src/haggle.js'

const lot = (id, key, from, more) => ({ id, key, from, cost: 20, owed: 0, ...more })
function stall(port, more = {}) {
  const { market } = allPorts[port]
  const { s } = new Game({
    ...newRun(1, 1679),
    openVoyage: true,
    network: true,
    coins: 96,
    port,
    x: market.x,
    z: market.z,
    ...more,
  })
  const from = port === 7 ? 9 : 7
  s.ship.trade.lots = localKeys(from)
    .slice(0, 2)
    .map((key, n) => lot(n + 1, key, from))
  return s
}
const run = (s, h, until) => {
  for (let j = 0; j < 4000 && h.phase !== until; j++) haggleTick(s, h, 1 / 60)
  return h.phase === until
}
// Play every round with one plan and return the finished bargain.
function play(s, choose) {
  const h = openHaggle(s)
  while (true) {
    for (let j = 0; j < 4000 && !['tell', 'clasp'].includes(h.phase); j++) haggleTick(s, h, 1 / 60)
    if (h.phase !== 'tell') break
    reply(s, h, choose(h))
  }
  return h
}
const right = (h) => tells[h.rounds[h.n].kind].answer
const wrong = (h) => ['hold', 'show', 'treat'].find((m) => m !== right(h))

for (const { id, name } of entries)
  test(name + ' · a well read bargain pays more than the asking price, to the coin', () => {
    const s = stall(id),
      coins = s.coins,
      asked = invoice(s, id).cash
    assert.ok(mayHaggle(s))
    const h = play(s, right)
    assert.equal(h.phase, 'clasp')
    assert.equal(h.won, 3)
    assert.equal(h.sold.cash, asked + h.sold.over)
    assert.ok(h.sold.over >= asked * 0.12 && h.sold.over <= asked * 0.26, h.sold.over + ' on ' + asked)
    assert.equal(s.coins, coins + h.sold.cash)
    assert.equal(s.ship.trade.lots.length, 0)
    assert.ok(visit(s).seals.some((q) => q.kind === 'trade'))
    assert.ok(run(s, h, 'done'))
    const { hero, buyer, mid } = stage(id)
    assert.ok(Math.abs(hero.x - buyer.x) < 1.5 && mid.x === (hero.x + buyer.x) / 2)
  })
test('Two misses end the talk at the asking price and never below it', () => {
  const s = stall(4),
    asked = invoice(s, 4).cash,
    h = play(s, wrong)
  assert.equal(h.misses, 2)
  assert.equal(h.sold.cash, asked)
  assert.equal(h.sold.over, 0)
})
test('One win then a miss gives a little back', () => {
  const s = stall(4)
  const h = openHaggle(s)
  run(s, h, 'tell')
  reply(s, h, right(h))
  const high = offered(s, h)
  run(s, h, 'tell')
  reply(s, h, wrong(h))
  assert.ok(offered(s, h) < high)
  assert.ok(offered(s, h) >= h.asked)
})
test('You can shake at any point, and a port bargains once in a call', () => {
  const s = stall(8),
    h = openHaggle(s)
  run(s, h, 'tell')
  assert.equal(reply(s, h, right(h)), true)
  // Walking away after the first answer uses up the bargain. Selling still works.
  assert.equal(mayHaggle(s), false)
  assert.equal(openHaggle(s), null)
  run(s, h, 'tell')
  const price = offered(s, h)
  assert.ok(shake(s, h))
  assert.equal(shake(s, h), false)
  assert.equal(h.sold.cash, price)
  s.ship.trade.legs++
  s.ship.trade.lots = [lot(3, 23, 9)]
  assert.ok(mayHaggle(s))
})
test('Signed orders and carried freight stay out of the bargain', () => {
  const s = stall(8)
  s.ship.trade.lots.push(
    lot(3, 0, 0, { hire: 15, to: 8, cost: 0 }),
    lot(4, 25, 9, { reserved: { to: 8, price: 70 } }),
  )
  const h = play(s, right)
  assert.equal(h.sold.count, 2)
  assert.deepEqual(
    s.ship.trade.lots.map((l) => l.id),
    [3, 4],
  )
  s.ship.trade.legs++
  assert.equal(mayHaggle(s), false)
})
test('Your name sets the patience and the rounds', () => {
  const s = stall(8)
  credit(s, 8, 4 - standing(s, 8))
  assert.equal(openHaggle(s).rounds.length, 4)
  credit(s, 8, -2 - standing(s, 8))
  assert.equal(openHaggle(s).patience, 1)
  assert.equal(play(s, wrong).misses, 1)
})
test('The first two bargains are untimed. Later a silence counts as a miss', () => {
  const s = stall(8)
  assert.equal(limit(openHaggle(s)), Infinity)
  s.bargains = 2
  const h = openHaggle(s)
  run(s, h, 'tell')
  let said
  for (let j = 0; j < 600 && !said; j++) said = haggleTick(s, h, 1 / 60)
  assert.equal(said, 'late')
  assert.equal(h.misses, 1)
})
test('A feint gives way to the real gesture before it has to be answered', () => {
  let feints = 0
  for (let n = 0; n < 40; n++) {
    const s = stall(8, { seed: 100 + n })
    const h = openHaggle(s)
    assert.ok(!h.rounds[0].feint && !h.rounds[1].feint)
    const q = h.rounds[2]
    if (!q.feint) continue
    feints++
    Object.assign(h, { n: 2, phase: 'tell', t: 0.3 })
    assert.equal(showing(h), q.feint)
    h.t = 1.2
    assert.equal(showing(h), q.kind)
  }
  assert.ok(feints > 8)
})
test('A tip brought to the right port starts the price higher, once', () => {
  const s = stall(8)
  regard(s).tip = { key: s.ship.trade.lots[0].key, to: 8, who: 'Meena' }
  const h = openHaggle(s)
  assert.equal(h.known, 'Meena')
  assert.ok(offered(s, h) > h.asked)
  run(s, h, 'tell')
  assert.ok(shake(s, h))
  assert.equal(regard(s).tip, null)
})
