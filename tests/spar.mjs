import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { startFight } from '../src/combat.js'
import { fightPilot } from './fightPilot.js'
import assert from 'node:assert/strict'
const runs = Number(process.argv[2] || 6)
for (const style of ['still', 'hold', 'mash', 'dodge', 'read']) {
  let wins = 0,
    hp = 0,
    parries = 0,
    evades = 0,
    time = 0
  for (let n = 0; n < runs; n++) {
    const g = new Game(newRun(n % 3, 5 + n))
    g.s.port = n % 3
    startFight(g, true)
    const c = g.fight
    for (let j = 0; j < 5400 && !c.finished; j++) {
      g.tick(1 / 60, fightPilot(g, style))
      assert.ok(Number.isFinite(g.s.x) && Number.isFinite(g.s.yaw))
    }
    assert.ok(c.finished, 'Fight did not finish for ' + style + ' at seed ' + (5 + n))
    wins += +!!c.win
    hp += c.hp
    parries += c.parries
    evades += c.evades
    time += c.elapsed
  }
  if (style === 'read' || style === 'dodge') assert.ok(wins >= runs * 0.9)
  if (style === 'still' || style === 'hold') assert.equal(wins, 0)
  console.log(
    style,
    wins + '/' + runs,
    'wins',
    ...[hp, parries, evades, time].map(
      (n, i) => ['hp', 'parries', 'evades', 'seconds'][i] + ' ' + (n / runs).toFixed(1),
    ),
  )
}
