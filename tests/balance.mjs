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
import { lighterOffer, crossBar } from '../src/landfall.js'
import { stock } from '../src/passage.js'
import { changeFit } from '../src/hold.js'

const start = (port, seed) =>
  new Game({ ...newRun(0, seed), network: true, openVoyage: true, port, ...allPorts[port].market, coins: 96 })
function options(s, hire) {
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
      const draftState = { ...s, ship: { ...s.ship, trade: { ...t, lots: [], batch, serial } } }
      if (!keys.every((k) => buy(draftState, k)) || draftState.ship.trade.lots.some((l) => l.owed)) continue
      for (const { id } of entries) {
        if (id === s.port) continue
        const q = {
          ...draftState,
          ship: { ...s.ship, trade: { ...draftState.ship.trade, lots: [...draftState.ship.trade.lots] } },
        }
        if (hire) assert.ok(commissionLot(q, id))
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
        if (name !== 'safe') routes.push(...options(s, false))
        const r = routes.sort((a, b) => rank(b) - rank(a))[0]
        const from = s.port
        used.add(from + '-' + r.to)
        if (r.restock) {
          s.coins -= 12
          stock(s.ship)
        }
        if (r.hire) assert.ok(commissionLot(s, r.to))
        for (const k of r.keys) assert.ok(buy(s, k))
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
