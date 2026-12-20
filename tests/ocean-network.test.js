import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { stock } from '../src/passage.js'
import { newRun } from '../src/world.js'
import { regionOf, allPorts } from '../src/coasts.js'
import { entries, overseas, localKeys } from '../src/gazetteer.js'
import { portPlan } from '../src/portPlan.js'
import { exchange, brief } from '../src/exchange.js'
import { lane } from '../src/seaLanes.js'
import { steer, walkTo } from './tradePilot.js'
import {
  gate,
  invoice,
  approachMark,
  buy,
  offshore,
  castOff,
  advancePassage,
  passageChoice,
  sellLots,
} from '../src/trade.js'

const launch = (i) => {
  const s = {
    ...newRun(i % 3, 1679),
    openVoyage: true,
    network: true,
    coins: 96,
    port: i,
    ...allPorts[i].market,
  }
  const g = new Game(s)
  exchange(s)
  return g
}
test('All 132 directed passages keep the manifest, cash and the original specimen through a reload', () => {
  for (const { id: i } of entries)
    for (const { id: j } of entries) {
      if (i === j) continue
      const { path, miles } = lane(i, j)
      assert.ok(path.length > 1 && Number.isFinite(miles) && miles > 0)
      const g = launch(i),
        s = g.s
      assert.ok(buy(s, localKeys(i)[0]), i + ' cargo')
      const cash = s.coins,
        amount = invoice(s, j).gross,
        bag = s.bourse.stones
      Object.assign(s, gate(i), { port: -1, foreignSea: i >= 3 ? i : null })
      assert.ok(castOff(g, j, true), i + ' → ' + j)
      advancePassage(g)
      const resume = new Game(JSON.parse(JSON.stringify(s)))
      assert.ok(passageChoice(resume, 'wait'))
      assert.ok(advancePassage(resume))
      const t = resume.s
      assert.equal(regionOf(t), j)
      assert.deepEqual(t.bourse.stones, bag)
      assert.equal(t.coins, cash)
      assert.equal(invoice(t, j).gross, amount)
      assert.ok(t.ship.food > 0 && t.ship.water > 0)
      assert.ok(!advancePassage(resume))
    }
})
test('Each waterfront has reachable shops, its own landmark and a connected pier', () => {
  for (const { id } of overseas) {
    const plan = portPlan(id),
      seen = new Set(),
      queue = [[0, -14]]
    const marks = new Set(plan.stops)
    for (let a = 0; a < queue.length && marks.size; a++) {
      const [x, z] = queue[a]
      for (const q of marks) if (Math.hypot(q.x - x, q.z - z) < 2.1) marks.delete(q)
      for (const [u, v] of [
        [x - 2, z],
        [x + 2, z],
        [x, z + 2],
        [x, z - 2],
      ]) {
        const key = 1024 * u + v
        if (seen.has(key)) continue
        seen.add(key)
        if (plan.free(u, v) && plan.free((u + x) / 2, (v + z) / 2)) queue.push([u, v])
      }
    }
    assert.equal(marks.size, 0, id + ' ' + Array.from(marks, (q) => q.label))
    for (const q of plan.stops) {
      const g = launch(id)
      Object.assign(g.s, { x: q.x, z: q.z })
      assert.equal(g.action?.[1], ['market', 'factor', 'factor', 'portVisit', 'launch'][q.n])
      if (q.n < 3) {
        const ctx = brief(g.s, id + '-' + (q.n ? q.n - 1 : 'm'), null)
        assert.ok(ctx.district && ctx.port === entries[id].name)
      }
    }
  }
})
test('Take the helm, land, walk to the counter, sell and return to sea in nine districts', () => {
  for (const { id } of overseas) {
    const g = launch(0),
      s = g.s
    buy(s, 0)
    Object.assign(s, gate(0), { port: -1 })
    assert.ok(castOff(g, id, false))
    advancePassage(g)
    for (let j = 0; j < 2600 && g.action?.[1] !== 'arrival'; j++) {
      const dest = approachMark(s.ship.trade.approach) ?? allPorts[id].dock
      g.tick(1 / 60, steer(s, dest))
    }
    assert.equal(g.action?.[1], 'arrival', id + ' arrival')
    g.press('e')
    const q = allPorts[id]
    for (let j = 0; j < 380 && g.action?.[1] !== 'market'; j++) {
      g.tick(1 / 60, walkTo(s, s.z < 2 ? { x: 0, z: 4 } : q.market))
    }
    assert.ok(sellLots(s), id + ' sell at ' + [s.x, s.z])
    assert.ok(!sellLots(s))
    assert.ok(buy(s, localKeys(id)[1]))
    s.coins -= 12
    stock(s.ship)
    for (let j = 0; j < 380 && g.action?.[1] !== 'launch'; j++)
      g.tick(1 / 60, walkTo(s, Math.abs(s.x) > 0.3 ? { x: 0, z: 3 } : q.dock))
    assert.equal(g.action?.[1], 'launch', id + ' launch')
    g.press('e')
    for (let j = 0; j < 2600 && !offshore(s); j++) g.tick(1 / 60, steer(s, gate(id)))
    assert.ok(castOff(g, 0, false), id + ' back ' + [s.x, s.z])
    assert.ok(advancePassage(g))
    assert.equal(regionOf(s), 0)
  }
})

test('An importer honours the requested cargo after the passage, inspection and reload', async () => {
  const { requestFor } = await import('../src/trade.js')
  const { homeOf } = await import('../src/gazetteer.js')
  for (const { id } of overseas)
    for (const seed of [32, 33]) {
      const g = launch(0),
        s = g.s
      s.seed = seed
      const buyer = requestFor(s, id),
        origin = homeOf(buyer.key)
      assert.notEqual(origin, id)
      Object.assign(s, { port: origin }, allPorts[origin].market)
      assert.ok(buy(s, buyer.key))
      Object.assign(s, gate(origin), { port: -1, foreignSea: origin >= 3 ? origin : null })
      assert.ok(castOff(g, id, false))
      advancePassage(g)
      Object.assign(s, allPorts[id].dock)
      g.press('e')
      assert.equal(s.port, id)
      const base = invoice(s, id).cash
      const q = portPlan(id).stops[buyer.j + 1]
      Object.assign(s, { x: q.x, z: q.z })
      g.press('e')
      assert.ok(requestFor(s, id).signed)
      g.press('e')
      const second = new Game(JSON.parse(JSON.stringify(s))).s
      Object.assign(second, allPorts[id].market)
      const cash = second.coins
      assert.ok(sellLots(second))
      assert.equal(second.coins - cash, base + buyer.bonus)
      assert.ok(!sellLots(second))
    }
})

test('A two-way trade between two new cities earns a fourth cargo space', async () => {
  const { slots } = await import('../src/trade.js')
  const g = launch(11),
    s = g.s
  for (const id of [10, 11]) {
    const origin = s.port
    assert.ok(buy(s, localKeys(origin)[0]))
    Object.assign(s, gate(origin), { port: -1, foreignSea: origin })
    assert.ok(castOff(g, id, false))
    advancePassage(g)
    Object.assign(s, allPorts[id].dock)
    g.press('e')
    Object.assign(s, allPorts[id].market)
    assert.ok(sellLots(s))
  }
  assert.equal(s.ship.trade.lifetime, 1)
  assert.equal(slots(s.ship.trade), 4)
})

test('A walk from each landing can follow the district chart to every marked counter', async () => {
  const { streetRoute } = await import('../src/portWalk.js')
  for (const { id } of overseas) {
    const plan = portPlan(id)
    for (const q of plan.stops.slice(0, 4)) {
      const p = { x: 0, z: -15, port: id, goal: q.goal }
      const path = streetRoute(p)
      for (const next of path) {
        const n = Math.ceil(Math.hypot(next.x - p.x, next.z - p.z) * 2)
        for (let k = 0; k <= n; k++) {
          const f = n ? k / n : 1
          assert.ok(
            plan.free(p.x + (next.x - p.x) * f, p.z + (next.z - p.z) * f),
            id + ' · ' + q.label + ' at ' + p.x + ',' + p.z,
          )
        }
        p.x = next.x
        p.z = next.z
      }
      assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 2.1)
    }
  }
})
