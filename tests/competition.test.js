import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { goodInfo } from '../src/goods.js'
import { advanceFleet, captainsAt, competitor, day, patches, validLot } from '../src/company.js'
import {
  rivalLabel,
  rivalNotice,
  unloadRival,
  quayWatch,
  wetBale,
  lighterOffer,
  crossBar,
} from '../src/landfall.js'
import {
  advancePassage,
  castOff,
  gate,
  reefs,
  channel,
  landed,
  buy,
  schedule,
  sellLots,
  commissionLot,
} from '../src/trade.js'
import { supply } from '../src/commerce.js'
import { depth, seaTraffic, trafficTick } from '../src/shipping.js'
import { noteOfSale } from '../src/freightBook.js'

const start = (port, seed = 1679) =>
  new Game({ ...newRun(0, seed), port, ...allPorts[port].market, coins: 196 })
const load = (s) => {
  const c = captainsAt(s, s.port).find((c) => c.loaded)
  assert.ok(c)
  assert.ok(buy(s, c.cargo))
  return c
}
function leave(g, to) {
  const s = g.s,
    from = s.port
  Object.assign(s, gate(from), { port: -1, foreignSea: from < 3 ? null : from })
  assert.ok(castOff(g, to, false))
}
function dock(g) {
  const s = g.s,
    to = s.ship.trade.approach.to
  Object.assign(s, allPorts[to].market, { port: to, foreignSea: null })
  landed(g)
}

test('A matching shipment is the same ship, master and sale at both ends of each route', () => {
  for (const { id } of entries) {
    const g = start(id),
      s = g.s,
      c = load(s)
    const q = schedule(s, c.to, false),
      r = q.rival
    assert.deepEqual(r, { master: c.id, trip: c.trip, key: c.cargo, quantity: c.loaded, to: c.to })
    const b = seaTraffic(s).find((b) => b.master === c.id)
    assert.equal(b.manifest, r.key)
    assert.equal(b.hold, r.quantity)
    const patch = b.patch
    assert.ok(patches[patch]?.dye)
    const label = rivalLabel(s, r)
    assert.ok(
      label.includes(c.name) && label.includes(entries[c.home].name) && label.includes(goodInfo(r.key).name),
    )
    leave(g, r.to)
    assert.ok(advancePassage(g))
    const t = new Game(JSON.parse(JSON.stringify(s))).s
    const crew = t.company.captains[c.id]
    assert.equal(crew.port, -1)
    assert.ok(captainsAt(t, id).length, 'the last master waited at ' + id)
    const approach = t.ship.trade.approach.rival
    const inbound = seaTraffic(t).filter((b) => b.master === c.id)
    assert.equal(inbound.length, 1)
    assert.ok(inbound[0].racing)
    assert.equal(inbound[0].patch, patch)
    const before = supply(t, r.key, r.to)
    assert.ok(unloadRival(t, approach))
    assert.equal(crew.port, r.to)
    assert.equal(crew.trip, r.trip + 1)
    assert.equal(inbound[0].hold, 0)
    assert.deepEqual(crew.lastSale, { port: r.to, key: r.key, day: day(t), quantity: r.quantity })
    const paid = crew.cash
    assert.ok(!unloadRival(t, approach) && !unloadRival(t, r))
    assert.equal(crew.cash, paid)
    assert.equal(supply(t, r.key, r.to), before + r.quantity)
  }
})

test('Only a real competing load can change the price on this voyage', () => {
  const { s } = start(8)
  assert.equal(schedule(s, 9, false).rival, null)
  const c = load(s),
    to = c.to
  const race = () => competitor(s, 8, to, 12)
  assert.equal(race().master, c.id)
  const l = s.ship.trade.lots[0]
  for (const field of ['hire', 'reserved']) {
    l[field] = true
    assert.equal(race(), null)
    delete l[field]
  }
  Object.assign(l, { share: true, to })
  assert.equal(race().master, c.id)
  assert.equal(validLot(s, { key: c.cargo }), undefined)
  l.to = (to + 1) % 12
  assert.equal(race(), null)
  delete l.share
  for (const field of ['retired', 'wreck', 'laidUp']) {
    c[field] = true
    assert.equal(race(), null)
    delete c[field]
  }
  c.port = -1
  c.wake = day(s) + 15
  assert.equal(race(), null)
  c.wake -= 2
  assert.equal(race().master, c.id)
  c.loaded = 0
  assert.equal(race(), null)
})

test('Leaving the quay or waiting ashore clears a competing shipment exactly once', () => {
  for (const early of [true, false]) {
    const g = start(8),
      s = g.s,
      c = load(s)
    leave(g, c.to)
    advancePassage(g)
    dock(g)
    const a = s.ship.trade.arrival,
      r = a.rival
    const before = supply(s, r.key, r.to)
    assert.ok(!r.sold)
    if (early) leave(g, 8)
    else {
      assert.ok(sellLots(s))
      quayWatch(g, r.eta + 1)
      assert.ok(a.won)
    }
    assert.ok(r.sold)
    const count = before + r.quantity + (early ? 0 : 1)
    assert.equal(supply(s, r.key, r.to), count)
    advanceFleet(s)
    assert.equal(supply(s, r.key, r.to), count)
  }
})

test('A master can make the same trip and sell without a player aboard', () => {
  const { s } = start(8)
  const c = captainsAt(s, 8).find((c) => c.loaded)
  const { to, cargo, loaded, cash, trip } = c
  s.ship.day = c.wake + c.duration - 1
  for (const other of s.company.captains) if (other !== c) other.wake = day(s) + 1
  advanceFleet(s)
  assert.equal(c.trip, trip + 1)
  assert.equal(c.port, to)
  assert.equal(c.loss, false)
  assert.equal(supply(s, cargo, to), loaded)
  assert.ok(c.cash > cash)
})

test('The sale receipt separates advances from carriage and a shared sale from a fee', () => {
  const text = noteOfSale({
    profit: 30,
    cleared: {
      profit: 30,
      gross: 40,
      cash: 40,
      debt: 0,
      fee: 0,
      lines: [
        { key: 20, amount: 30, owner: 'A', share: { gross: 56, duty: 6, fee: 5 } },
        { key: 21, amount: 10, advance: 4, owner: 'B' },
      ],
    },
  })
  assert.match(text, /your half 25 \+ 5 carriage = 30/)
  assert.match(text, /10 carriage now, 4 received in advance/)
  assert.doesNotMatch(text, /undefined|NaN/)
})

test('Unrelated freight does not count as beating a rival to the scales', () => {
  const g = start(8),
    s = g.s
  assert.ok(commissionLot(s, 9))
  load(s)
  leave(g, 9)
  advancePassage(g)
  dock(g)
  const t = s.ship.trade,
    a = t.arrival
  assert.ok(sellLots(s, t.lots[0].id))
  quayWatch(g, a.rival.eta + 1)
  assert.equal(a.won, false)
  assert.match(rivalNotice(s, a), / first\./)
})
test('A partner’s bale goes to the agreed market and survives lighterage intact', () => {
  const g = start(8),
    s = g.s
  const c = load(s),
    t = s.ship.trade
  const l = Object.assign(t.lots[0], { share: { fee: 9, stake: 15 }, to: c.to })
  assert.equal(schedule(s, 1, false).fee, 0)
  assert.ok(schedule(s, c.to, false).fee > 0)
  assert.ok(!wetBale(s))
  assert.ok(buy(s, 19))
  leave(g, c.to)
  advancePassage(g)
  Object.assign(s, { x: t.approach.cut, z: -127 })
  const o = lighterOffer(s)
  assert.deepEqual(o.lots, [t.lots[1]])
  assert.ok(!crossBar(g, 'sample'))
  assert.ok(crossBar(g, 'boats'))
  assert.equal(t.lots[0], l)
  dock(g)
  assert.ok(sellLots(s, l.id))
  assert.ok(t.arrival.rival.beaten)
})
test('A crossing saved with the old numeric cargo keeps its master and settles just once', () => {
  const g = start(8),
    s = g.s
  load(s)
  leave(g, 9)
  const old = s.company.captains[29]
  Object.assign(old, { home: 8, port: 8, at: 8, to: 9, cargo: 20, relation: 2 })
  delete old.duration
  s.ship.trade.crossing.rival = 20
  const r = new Game(JSON.parse(JSON.stringify(s)))
  assert.ok(advancePassage(r))
  const a = r.s.ship.trade.approach.rival
  assert.equal(a.master, old.id)
  assert.equal(r.s.company.captains[a.master].relation, 2)
  const before = supply(r.s, 20, 9)
  assert.ok(unloadRival(r.s, a))
  assert.ok(!unloadRival(r.s, a))
  assert.equal(supply(r.s, 20, 9), before + 2)
})

test('The rival sails from blue water to a navigable anchorage at every port', () => {
  for (const { id, name } of entries) {
    const g = start(id),
      s = g.s
    const c = s.company.captains.find((c) => c.loaded && c.home !== id)
    Object.assign(c, { port: -1, to: id })
    Object.assign(s, channel(id, 0, 206), { port: -1, foreignSea: id < 3 ? null : id })
    const a = (s.ship.trade.approach = {
      to: id,
      elapsed: 0,
      rival: { master: c.id, eta: 46 },
      cut: id === 9 ? 17 : null,
    })
    const b = seaTraffic(s).find((b) => b.racing)
    const startX = b.x,
      startZ = b.z
    for (let n = 0; n <= 60; n++) {
      a.elapsed = (n / 60) * 46
      trafficTick(g, 1 / 60)
      assert.ok(depth(id, b.x, b.z) < -4, name + ' has water under the keel')
      assert.ok(
        reefs[id].every((q) => Math.hypot(q.x - b.x, q.z - b.z) > q.r + 7),
        name + ' clears the reefs',
      )
    }
    assert.ok(b.anchored && Math.hypot(startX - b.x, startZ - b.z) > 130, name)
  }
})
