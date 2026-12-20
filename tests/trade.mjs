import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { ports, newRun, dist } from '../src/world.js'
import { buy, castOff, advancePassage, passageChoice, sellLots, invoice } from '../src/trade.js'
import { runPilot } from './tradePilot.js'
let all = 0,
  perfect = 0,
  wins = 0,
  fewest = 3
for (let seed = 0; seed < Number(process.argv[2] || 12); seed++) {
  const s = { ...newRun(seed % 3, seed), x: 4.38, z: 2, coins: 96 }
  const g = new Game(s)
  for (const i of [0, 1]) {
    const h = s.ship,
      t = h.trade
    const key = i * 2 + (seed % 2)
    assert.ok(buy(s, key))
    if (s.coins >= 57) buy(s, key)
    let arrival, profit
    for (const leg of ['out', 'in']) {
      let complete = false
      for (let frame = 0; frame < 4000; frame++) {
        const input = runPilot(g, leg)
        if (input === 'trade') {
          profit = invoice(s, s.port).profit
          assert.ok(sellLots(s))
          assert.ok(!sellLots(s))
          complete = true
          break
        }
        if (input === 'board' || input === 'land') {
          g.press('e')
          continue
        }
        if (input === 'passage') {
          assert.ok(castOff(g, 1 - i, seed % 4 !== 0))
          assert.ok(advancePassage(g))
          if (t.crossing) {
            assert.ok(passageChoice(g, seed % 7 ? 'race' : 'wait'))
            assert.ok(advancePassage(g))
          }
          assert.ok(!advancePassage(g))
          arrival = t.approach
          complete = true
          break
        }
        if (s.port < 0 && input.z && g.cool <= 0 && g.speed > 5) g.press(' ')
        g.tick(1 / 60, input)
      }
      if (!complete)
        throw Error(
          JSON.stringify({
            seed,
            i,
            leg,
            x: s.x,
            z: s.z,
            y: s.y,
            goal: s.goal,
            port: s.port,
            action: g.action,
            arrival,
          }),
        )
    }
    fewest = Math.min(fewest, arrival.marks)
    if (arrival.marks === 3) perfect++
    if (arrival.marks >= 2 && arrival.elapsed <= 22) wins++
    all++
    if (seed < 3) console.log(seed, i, arrival.elapsed.toFixed(2), arrival.marks, profit, s.coins)
  }
  assert.equal(s.ship.trade.lifetime, 1)
  assert.equal(s.coins, 96 + s.ship.trade.profit + Math.round(s.earned - s.ship.trade.profit))
}
console.log({ all, wins, perfect, fewest })
