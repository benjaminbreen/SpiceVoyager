import { test } from 'node:test'
import assert from 'node:assert/strict'
import { atSea, play } from './at-sea.js'
import { allPorts } from '../src/coasts.js'
import { capacityOf, occupied } from '../src/hold.js'
import { priceAt } from '../src/commerce.js'
import { exitWild } from '../src/caverns.js'
import { advancePassage, landed } from '../src/trade.js'
import {
  DAY,
  NIGHT,
  begin,
  chooseBeat,
  due,
  keepBeat,
  logOf,
  tickBeat,
  waiting,
  wordsFor,
} from '../src/seaEvents.js'
import { drift, lies } from '../src/seaFinds.js'
import { reefLines } from '../src/seaPerils.js'
import { fate, warning } from '../src/seaLuck.js'

const settle = (sea, v) => {
  v.kept = keepBeat(sea.g, sea.q, v)
  const w = wordsFor(v, sea.s)
  assert.ok(w.title && w.say && !/undefined|NaN/.test(w.say), w.say)
  return v.kept
}
const toward = (d, slack) => (abs(d) > slack ? { x: Math.sign(d) } : { x: 0 })
const { abs, atan2, max } = Math
const meetSeas = (v) => {
  const w = v.waves.find((w) => !w.met)
  return w && toward(w.angle - v.head, 0.05)
}
const steerThrough = (v) => {
  const gap = v.gaps[v.passed]
  if (gap == null) return
  const ahead = max(4, reefLines[v.passed] - v.run - 6)
  return toward(max(-0.7, Math.min(0.7, atan2(gap - v.x, ahead))) - v.head, 0.05)
}
const idle = () => undefined
const wait = (v, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) tickBeat(v, 1 / 60, false)
}

test('lucky finds are rare, and lucky and terrible voyages do not come together', () => {
  const seen = {},
    voyages = 900
  for (let seed = 0; seed < 90; seed++) {
    const { s, q } = atSea({ seed, fast: seed % 2 === 0, to: seed % 4 < 2 ? 5 : 6 })
    s.ship.trade.peril = s.ship.trade.find = undefined
    let last = {}
    for (let n = 0; n < voyages / 90; n++) {
      s.ship.trade.legs = n
      const f = fate(s, q),
        kind = f.day ?? f.night
      if (!kind) continue
      seen[kind] = (seen[kind] ?? 0) + 1
      assert.ok(n > 0, 'a first voyage is an ordinary one')
      if (['reef', 'storm'].includes(kind)) {
        assert.ok(n - (last.peril ?? 0) >= 4, 'time to recover between disasters')
        last.peril = s.ship.trade.peril = n
      } else {
        assert.notEqual(kind, last.find?.kind)
        last.find = s.ship.trade.find = { leg: n, kind }
      }
    }
  }
  for (const kind of ['amber', 'hulk', 'pilgrims', 'storm', 'reef'])
    assert.ok(seen[kind] > 5 && seen[kind] < voyages * 0.1, kind + ' ' + seen[kind])
})

test('ambergris is netted by letting go over it, and is worth a long carry', () => {
  const sea = atSea(),
    { s, q } = sea,
    v = begin('amber', s, q),
    room = occupied(s)
  play(v, (v) => !v.dipped && v.reach < drift(v, v.t + 0.3))
  assert.equal(v.grade, 'taken')
  const kept = settle(sea, v),
    lot = s.ship.trade.lots.at(-1)
  assert.equal(lot.key, 35)
  assert.equal(lot.cost, 0)
  assert.equal(occupied(s), room, 'it lies in the cabin')
  assert.ok(max(...allPorts.map((_, i) => priceAt(s, 35, i, lot.baseCost))) > 100)
  assert.equal(kept.pounds, v.pounds)
})
test('three misses and the ambergris goes astern', () => {
  const sea = atSea(),
    v = begin('amber', sea.s, sea.q),
    lots = sea.s.ship.trade.lots.length
  play(v, (v) => !v.dipped && v.reach < 1.4)
  assert.equal(v.grade, 'gone')
  settle(sea, v)
  assert.equal(sea.s.ship.trade.lots.length, lots)
})

test('a hulk that lies steady is always safe for one more trip', () => {
  let lost = 0
  for (let seed = 0; seed < 120; seed++) {
    const sea = atSea({ seed }),
      { g, s, q } = sea,
      v = begin('hulk', s, q)
    while (!v.grade) {
      const steady = lies(v) === 'steady'
      assert.ok(chooseBeat(g, q, v, 'hulk-more'))
      assert.equal(chooseBeat(g, q, v, 'hulk-more'), false, 'not while they are below')
      wait(v, 1.8)
      if (steady) assert.notEqual(v.grade, 'lost')
    }
    const coins = s.coins,
      lots = s.ship.trade.lots.length
    settle(sea, v)
    if (v.grade === 'lost') {
      lost++
      assert.equal(s.coins, coins)
      assert.equal(s.ship.trade.lots.length, lots)
    }
    assert.ok(occupied(s) <= capacityOf(s.ship.trade))
  }
  assert.ok(lost > 30, 'staying for everything is a real gamble')
})
test('what is called back in time is kept', () => {
  const sea = atSea(),
    { g, s, q } = sea,
    v = begin('hulk', s, q),
    lots = s.ship.trade.lots.length
  chooseBeat(g, q, v, 'hulk-more')
  wait(v, 1.8)
  chooseBeat(g, q, v, 'hulk-back')
  assert.equal(v.grade, 'some')
  settle(sea, v)
  assert.equal(s.ship.trade.lots.length, lots + 1)
  assert.equal(s.ship.trade.lots.at(-1).cost, 0)
})

test('pilgrims can be given water, sold it, or passed by', () => {
  for (const a of ['give', 'sell', 'on']) {
    const sea = atSea({ legs: 5 }),
      { g, s, q } = sea,
      v = begin('pilgrims', s, q),
      { coins } = s,
      { water } = s.ship
    assert.equal(chooseBeat(g, q, v, 'hulk-more'), false)
    assert.ok(chooseBeat(g, q, v, 'pilgrims-' + a))
    settle(sea, v)
    assert.equal(s.ship.water, a === 'on' ? water : water - v.water)
    assert.ok(s.ship.water >= q.water, 'enough is left to arrive')
    assert.equal(s.coins, a === 'sell' ? coins + v.silver : coins)
  }
})

test('rain is caught clean, and the lead finds the ground', () => {
  const sea = atSea(),
    before = sea.q.water,
    v = begin('rain', sea.s, sea.q)
  play(v, (v) => v.clean > 0.74 || v.belly > 0.85)
  assert.equal(v.grade, 'full')
  settle(sea, v)
  assert.ok(sea.q.water < before)
  const two = atSea(),
    lead = begin('lead', two.s, two.q)
  play(lead, (v) => v.t > 1 && !(v.slack > 0.1))
  assert.equal(lead.grade, 'true')
  settle(two, lead)
})

test('a storm met bow on does no harm, and one left alone does a good deal', () => {
  const good = atSea(),
    v = begin('storm', good.s, good.q)
  assert.ok(v.asking)
  assert.equal(chooseBeat(good.g, good.q, v, 'storm-keep'), true)
  play(v, idle, meetSeas)
  assert.equal(v.grade, 'rode')
  settle(good, v)
  assert.equal(good.s.ship.hull, 100)
  const bad = atSea(),
    w = begin('storm', bad.s, bad.q)
  chooseBeat(bad.g, bad.q, w, 'storm-over')
  assert.equal(bad.s.ship.trade.lots.length, 1, 'the cheapest bale goes over')
  play(w, idle)
  assert.equal(w.grade, 'battered')
  settle(bad, w)
  assert.ok(bad.s.ship.hull < 90)
})
test('a weak ship can founder', () => {
  const sea = atSea({ hull: 24 }),
    v = begin('storm', sea.s, sea.q)
  chooseBeat(sea.g, sea.q, v, 'storm-keep')
  wait(v, 40)
  assert.ok(v.lost)
  assert.equal(v.grade, undefined)
})

test('a reef is steered through, or left to the crew at a price', () => {
  const sea = atSea({ to: 5 }),
    v = begin('reef', sea.s, sea.q)
  play(v, idle, steerThrough)
  assert.equal(v.grade, 'clear')
  settle(sea, v)
  assert.equal(sea.s.ship.hull, 100)
  const other = atSea({ to: 5 }),
    w = begin('reef', other.s, other.q)
  settle(other, w)
  assert.ok(other.s.ship.hull < 100 && other.s.ship.hull > 60)
})
function strike(over) {
  const sea = atSea({ to: 5, ...over }),
    v = begin('reef', sea.s, sea.q)
  wait(v, 14)
  assert.ok(v.lost, 'straight on is not the way through')
  return { ...sea, v }
}
test('a wreck costs the cargo and most of the silver, and the voyage goes on', () => {
  for (const [save, to] of [
    ['silver', 5],
    ['bale', 5],
    ['tools', 5],
    ['tools', 9],
  ]) {
    const sea = strike({ to }),
      { g, s, q, v } = sea,
      { day } = s.ship,
      legs = s.ship.trade.legs
    assert.ok(chooseBeat(g, q, v, 'save-' + save))
    const kept = settle(sea, v)
    assert.equal(kept.grade, 'wrecked')
    assert.equal(s.coins, save === 'silver' ? 300 : 90)
    assert.equal(s.ship.trade.lots.length, save === 'bale' ? 1 : 0)
    assert.equal(s.ship.hull, save === 'tools' ? 55 : 26)
    assert.ok(s.ship.day > day)
    assert.equal(s.ship.trade.crossing ?? null, null)
    assert.ok(s.wild, 'the crew are on an island')
    assert.equal(s.wild.cast, q.to)
    assert.equal(s.ship.trade.legs, legs + 1)
    exitWild(g)
    assert.equal(s.wild ?? null, null)
    assert.equal(s.foreignSea, q.to, 'off the port she was bound for')
    assert.ok(s.ship.food >= 40 && s.ship.water >= 40)
    s.port = q.to
    landed(g)
    assert.equal(s.ship.trade.approach, null)
    assert.ok(s.ship.trade.arrival)
  }
})
test('a ship on the reef is still there after a reload', () => {
  const { s } = strike()
  const saved = JSON.parse(JSON.stringify(s)),
    q = saved.ship.trade.crossing
  assert.equal(due(saved, q, DAY), 'reef')
  assert.ok(begin('reef', saved, q).lost)
})

test('skipping ahead stops at anything rare, and at nothing else', () => {
  let rare = 0
  for (let seed = 0; seed < 200; seed++) {
    const { g, s, q } = atSea({ seed, legs: 12, to: 5 }),
      at = waiting(s, q)
    if (at == null) {
      assert.ok(advancePassage(g))
      continue
    }
    rare++
    assert.ok(at > NIGHT)
    const kind = due(s, q, at)
    assert.ok(['amber', 'hulk', 'pilgrims', 'storm', 'reef'].includes(kind), kind)
    const v = begin(kind, s, q)
    v.kept = keepBeat(g, q, v)
    assert.ok(logOf(q))
    assert.equal(waiting(s, q), null, 'and only once')
  }
  assert.ok(rare > 15 && rare < 90, String(rare))
})
test('the reefs and the turn of the monsoon are told of beforehand', () => {
  const { s, q } = atSea({ to: 5, legs: 5 })
  assert.match(warning(s, q) ?? '', /reefs of/)
  s.ship.trade.legs = 1
  assert.equal(warning(s, q), null)
})
