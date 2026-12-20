import { Game } from '../src/game.js'
import { newRun, people } from '../src/world.js'
import { journey } from './expedition.js'
import assert from 'node:assert/strict'
for (let n = 0; n < Number(process.argv[2] || 1); n++)
  for (let id = 0; id < 3; id++) {
    const seed = 139 + id + 17 * n
    let bumps = 0
    const game = new Game(newRun(id, seed), (key, kind) => {
      if (key === 'thud' && (kind === 2 || kind === 3)) bumps++
    })
    const run = journey(game, (a) => {
      if (a === 'agree') game.talk()
      if (a.startsWith('sell-')) {
        game.sell(a.slice(5))
        game.finish()
      }
    })
    for (let i = 0; i < 9000 && !run.info().done && !run.info().error; i++) game.tick(1 / 60, run.step())
    const { error, done, phase } = run.info()
    console.log(people[id].name, seed, phase, game.s.time.toFixed(2) + 's', bumps + ' bumps', error)
    assert.ok(done && !error && game.s.record > 0)
  }
