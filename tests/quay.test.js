import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, target } from '../src/world.js'
import { entries } from '../src/gazetteer.js'
import { atQuay, stations, account, quayDeal, hitsLighter, workBoat, quayObstacle } from '../src/quay.js'
import { consignments, carried, quoteDeck, rate } from '../src/consignments.js'
import { gate, castOff, schedule, advancePassage, landed } from '../src/trade.js'

function fresh(i, seed = 1679) {
  return new Game(Object.assign(newRun(1, seed), { openVoyage: true, network: true, coins: 96, port: i }))
}
function tick(g, n) {
  for (let j = 0; j < n; j++) g.tick(1 / 60, { x: 0, z: 0 })
}
function inspect(g, station) {
  const { s } = g
  assert.ok(quayDeal(s, station))
  const loc = stations(s)
  assert.equal(target(s).point, station === 'roof' ? loc.climb : loc.boat)
  assert.equal(quayDeal(s, 'check'), false)
  if (station === 'roof') {
    Object.assign(s, loc.climb)
    g.press(' ')
    tick(g, 145)
    assert.equal(g.motion?.kind, 'hang')
    g.press(' ')
    tick(g, 40)
  } else Object.assign(s, loc.boat)
  assert.equal(atQuay(s), station)
  assert.equal(g.action?.[1], 'quay')
  assert.ok(quayDeal(s, 'check'))
  assert.equal(quayDeal(s, 'check'), false)
  assert.equal(target(s).point, loc.clerk)
  Object.assign(s, loc.clerk)
}
for (const { id, name } of entries) {
  test(name + ' · complete both reports, sign through and deliver at the quoted price', () => {
    const g = fresh(id),
      s = g.s
    const { bond, good, roll } = account(s)
    Object.assign(s, stations(s).clerk)
    assert.equal(g.action?.[1], 'quay')
    const baseline = schedule(s, bond.to, false)
    inspect(g, 'boat')
    assert.equal(quayDeal(s, 'bond'), false)
    const saved = new Game(JSON.parse(JSON.stringify(s)))
    assert.equal(account(saved.s).roll, roll)
    inspect(saved, 'roof')
    const h = saved.s,
      money = h.coins
    assert.ok(quayDeal(h, 'bond'))
    assert.equal(carried(h), good)
    assert.equal(h.coins, money + 23 - 8 - good.cost + 4)
    assert.equal(quayDeal(h, 'collect'), false)
    assert.equal(quayDeal(h, 'buy'), false)
    const through = quoteDeck(h, bond.to, true)
    assert.equal(through, rate(h, id, bond.to) + bond.extra)
    const other = entries.find((e) => e.id !== id && e.id !== bond.to).id
    assert.equal(quoteDeck(h, other, true), rate(h, id, other))
    const plan = schedule(h, bond.to, false)
    assert.equal(plan.food, Math.max(0, baseline.food + good.food))
    assert.equal(plan.water, Math.max(0, baseline.water + good.water))
    const { food, water } = h.ship
    Object.assign(h, gate(id), { port: -1, foreignSea: id >= 3 ? id : null })
    assert.equal(quayDeal(h, 'sell'), false)
    assert.ok(castOff(saved, bond.to, false))
    assert.ok(advancePassage(saved))
    assert.equal(h.ship.food, food - plan.food)
    assert.equal(h.ship.water, water - plan.water)
    h.port = bond.to
    landed(saved)
    Object.assign(h, stations(h).clerk)
    const funds = h.coins
    assert.ok(quayDeal(h, 'sell'))
    assert.equal(h.coins, funds + through)
    assert.equal(quayDeal(h, 'sell'), false)
    assert.ok(quayDeal(h, 'buy'))
  })
}
test('The watch changes on return. Wages survive a missed deadline, and rebates cannot be farmed.', () => {
  for (let i = 0; i < consignments.length; i++) {
    const g = fresh(i, 29),
      s = g.s,
      a = account(s)
    Object.assign(s, stations(s).clerk)
    assert.ok(quayDeal(s, 'boat'))
    s.time += a.deadline + 1
    inspect(g, 'boat')
    assert.ok(quayDeal(s, 'collect'))
    assert.equal(s.coins, 102)
    assert.equal(quayDeal(s, 'collect'), false)
    assert.equal(quayDeal(s, 'roof'), false)
    assert.ok(quayDeal(s, 'buy'))
    assert.equal(s.coins, 102 - a.good.cost + 4)
    assert.ok(quayDeal(s, 'sell'))
    assert.equal(s.coins, 101)
    assert.equal(quayDeal(s, 'buy'), false)
    s.ship.trade.legs += 2
    assert.notEqual(account(s).roll, a.roll)
    assert.ok(quayDeal(s, 'buy'))
  }
})
test('All three roof choices in each district have a usable approach', () => {
  for (const { id } of entries) {
    const choices = new Set()
    for (let seed = 1; seed < 90 && choices.size < 3; seed++) {
      const g = fresh(id, seed)
      const pick = account(g.s).roll % 3
      if (choices.has(pick)) continue
      choices.add(pick)
      Object.assign(g.s, stations(g.s).clerk)
      inspect(g, 'roof')
    }
    assert.equal(choices.size, 3)
  }
})

test('The workboat and counter have solid edges with a clear path down the pier', () => {
  for (const { id } of entries) {
    const g = fresh(id),
      s = g.s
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
test('A detour forfeits the through premium. The parcel still has a buyer.', () => {
  const g = fresh(4),
    s = g.s
  Object.assign(s, stations(s).clerk)
  inspect(g, 'boat')
  inspect(g, 'roof')
  assert.ok(quayDeal(s, 'bond'))
  const { id, to, extra } = s.quay.lot
  const expected = rate(s, id, to)
  assert.equal(quoteDeck(s, to, true), expected + extra)
  s.ship.trade.legs += 1
  assert.equal(quoteDeck(s, to, true), expected)
  s.ship.trade.legs += 1
  s.port = to
  Object.assign(s, stations(s).clerk)
  const coins = s.coins
  assert.ok(quayDeal(s, 'sell'))
  assert.equal(s.coins, coins + expected)
})
