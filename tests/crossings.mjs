import { Game } from '../src/game.js'
import { newRun, ports } from '../src/world.js'
import { startCharter, takeTender } from '../src/passage.js'
import { helm } from './helmsman.js'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const runs = Number(process.argv[2] || 6)
assert.ok(Number.isSafeInteger(runs) && runs >= 1)
const results = []
for (let port = 0; port < 3; port++)
  for (const long of [false, true])
    for (let n = 0; n < runs; n++) {
      const seed = 5 + n * 19
      const g = new Game(newRun(n % 3, seed)),
        s = g.s
      s.port = port
      startCharter(g, long)
      const start = performance.now()
      const gates = []
      let low = 100
      for (let i = 0; i < 7200 && s.port < 0; i++) {
        const run = s.ship.run
        if (run.choice === true) takeTender(s, 'stock')
        const move = helm(g)
        if (!move) break
        g.tick(1 / 60, move)
        if (run.leg > gates.length) gates.push(Number(s.time.toFixed(2)))
        low = Math.min(low, s.ship.water)
      }
      const result = {
        port: ports[port].name,
        long,
        seed,
        ok: s.port === (port + 1) % 3 && !!s.ship.receipt,
        seconds: +s.time.toFixed(2),
        silver: s.coins,
        lowWater: Math.floor(low),
        gates,
        ms: Math.round(performance.now() - start),
      }
      results.push(result)
      if (!result.ok)
        console.error('Replay failed', result, '/?lab=' + port + (long ? 'L' : '') + '&seed=' + seed)
    }
await mkdir('playtests', { recursive: true })
await writeFile('playtests/crossings.json', JSON.stringify(results, null, 2))
console.table(
  ports.flatMap(({ name }) =>
    [false, true].map((long) => {
      const a = results.filter((x) => x.port === name && x.long === long)
      return {
        from: name,
        route: long ? 'offshore' : 'coastal',
        arrived: a.filter((r) => r.ok).length,
        attempts: a.length,
        slowest: Math.max(...a.map((v) => v.seconds)),
        lowWater: Math.min(...a.map((v) => v.lowWater)),
      }
    }),
  ),
)
assert.ok(results.every((x) => x.ok))
