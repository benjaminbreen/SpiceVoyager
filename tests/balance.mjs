// Quote audit and ten-leg economic soak. Use bar.mjs for real steering,
// breaker timing and harbour controls, which this audit deliberately skips.
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries, localKeys } from '../src/gazetteer.js'
import {
  buy,
  commissionLot,
  sellLots,
  slots,
  schedule,
  castOff,
  advancePassage,
  landed,
  gate,
} from '../src/trade.js'
import { exchange } from '../src/exchange.js'
import { lighterOffer, crossBar } from '../src/landfall.js'
import { stock } from '../src/passage.js'
import { changeFit } from '../src/hold.js'

const start = (port, seed) => new Game({ ...newRun(0, seed), port, ...allPorts[port].market, coins: 96 })
// Trying a cargo must not use up the stock or silver of the real voyage.
const trial = (s) => ({
  ...s,
  ship: { ...s.ship, trade: structuredClone(s.ship.trade) },
  bourse: s.bourse && {
    ...s.bourse,
    people: Object.fromEntries(Object.entries(s.bourse.people).map(([id, p]) => [id, { ...p }])),
  },
})
function options(s, hire) {
  exchange(s)
  const t = s.ship.trade,
    old = s.coins,
    [a, b] = localKeys(s.port)
  const cap = slots(t) - Number(hire),
    batch = t.batch,
    serial = t.serial
  const routes = []
  for (let x = 0; x <= cap; x++)
    for (let y = 0; y <= cap - x; y++) {
      if (!x && !y && !hire) continue
      const keys = [...Array(x).fill(a), ...Array(y).fill(b)]
      const draftState = trial(s)
      Object.assign(draftState.ship.trade, { lots: [], batch, serial })
      if (!keys.every((k) => buy(draftState, k)) || draftState.ship.trade.lots.some((l) => l.owed)) continue
      for (const { id } of entries) {
        if (id === s.port) continue
        const q = trial(draftState)
        // A house can run short of goods or silver once the player has bought from it.
        if (hire && !commissionLot(q, id)) continue
        const r = schedule(q, id, false)
        if (!r.ok && !hire && !t.legs) continue
        const restock = r.ok ? 0 : 12
        if (q.coins < restock) continue
        routes.push({ to: id, keys, hire, restock, net: r.profit - restock, days: r.days, miles: r.miles })
      }
    }
  assert.equal(s.coins, old)
  return routes
}
let far = 0,
  loss = 0,
  count = 0
const best = []
for (let i = 0; i < 12; i++)
  for (let seed = 1; seed <= 11; seed++) {
    const list = options(start(i, seed).s, false)
    const third = [...new Set(list.map((x) => x.miles))].sort((a, b) => b - a)[2]
    const max = Math.max(...list.map((x) => x.net))
    if (list.filter((x) => x.net === max).every((x) => x.miles >= third)) far++
    best.push(max)
    count += list.length
    loss += list.filter((x) => x.net <= 0).length
  }
best.sort((a, b) => a - b)
console.log({
  count,
  nonPositive: loss,
  medianBest: (best[65] + best[66]) / 2,
  bestOnlyAmongThreeFarthest: far,
})
const policy = {
  safe: (r) => (r.hire && !r.keys.length ? r.net / r.days : -Infinity),
  margin: (r) => r.net,
  turnover: (r) => r.net / r.days,
}
for (const [name, rank] of Object.entries(policy)) {
  const results = [],
    used = new Set(),
    hulls = []
  for (let seed = 1; seed <= 3; seed++)
    for (let i = 0; i < 12; i++) {
      const g = start(i, seed),
        s = g.s
      let bought = false
      for (let n = 0; n < 10; n++) {
        const routes = options(s, true)
        // A house pays carriage from its own silver. When it has none to spare,
        // even a cautious trader has to buy.
        const freight = routes.some((r) => policy.safe(r) > -Infinity)
        if (name !== 'safe' || !freight) routes.push(...options(s, false))
        const by = name === 'safe' && !freight ? policy.turnover : rank
        const r = routes.sort((a, b) => by(b) - by(a))[0]
        const from = s.port
        used.add(from + '-' + r.to)
        if (r.restock) {
          s.coins -= 12
          stock(s.ship)
        }
        for (const k of r.keys) assert.ok(buy(s, k))
        if (r.hire) assert.ok(commissionLot(s, r.to))
        Object.assign(s, gate(from), { port: -1, foreignSea: from >= 3 ? from : null })
        assert.ok(castOff(g, r.to, false))
        assert.ok(advancePassage(g))
        if (r.to === 9) {
          const a = s.ship.trade.approach
          Object.assign(s, { x: a.cut, z: -122 })
          const q = lighterOffer(s)
          if (q.need) {
            if (a.tide !== 2) assert.ok(crossBar(g, 'wait'))
            if (lighterOffer(s).need) assert.ok(crossBar(g, 'boats'))
          }
        }
        Object.assign(s, { port: r.to, foreignSea: null }, allPorts[r.to].market)
        landed(g)
        assert.ok(sellLots(s))
        assert.ok(s.coins >= 0 && Number.isFinite(s.coins))
        if (n === 1 && name !== 'safe' && s.coins >= 120) changeFit(s, 'rig', 'handy')
        if (!bought && s.coins >= 395) {
          assert.ok(changeFit(s, 'hullType', 'trader'))
          hulls.push(n + 1)
          bought = true
        }
      }
      results.push({ wealth: s.coins + (bought ? 335 : 0) - 96, days: Math.floor(s.ship.day) })
    }
  const mean = (k) => Math.round(results.reduce((n, r) => n + r[k], 0) / results.length)
  console.log(name, {
    routes: used.size,
    averageNet: mean('wealth'),
    days: mean('days'),
    deepTraders: hulls.length,
    medianHullLeg: hulls.sort((a, b) => a - b)[Math.floor(hulls.length / 2)],
  })
}
