// How the robbery on the inland road goes for five ways of fighting, on every inland road.
// node tests/spar.mjs [calls per port]
import assert from 'node:assert/strict'
import { start } from './script.js'
import { fightPilot } from './fightPilot.js'
import { province } from '../src/neighbours.js'
import { buyFromMaker } from '../src/makers.js'
import { robbersOut, ambush } from '../src/road.js'

const calls = Number(process.argv[2] || 4)
const still = { x: 0, z: 0 }
function robbed(port, call) {
  const g = start(port)
  const s = g.s
  s.seed += call * 7
  while (!robbersOut(s)) s.ship.trade.legs++
  s.country = true
  s.room = {
    id: province(port).people.findIndex((a) => a.country && !a.mobile) + 2,
    x: 0,
    z: 1.85,
    yaw: 0,
    heading: 0,
    side: 1,
  }
  assert.ok(buyFromMaker(s))
  s.room = null
  Object.assign(s, ambush(port), { y: 1.36 })
  g.tick(1 / 60, still)
  assert.ok(g.fight, 'no robbers at ' + province(port).name)
  return g
}
for (const style of ['still', 'hold', 'mash', 'dodge', 'read']) {
  let wins = 0,
    runs = 0,
    hp = 0,
    time = 0
  for (let port = 3; port < 12; port++)
    for (let call = 0; call < calls; call++) {
      const g = robbed(port, call)
      const c = g.fight
      for (let j = 0; j < 7200 && !c.finished; j++) {
        g.tick(1 / 60, fightPilot(g, style))
        assert.ok(Number.isFinite(g.s.x) && Number.isFinite(g.s.yaw))
      }
      assert.ok(c.finished, 'the fight did not finish for ' + style + ' at ' + province(port).name)
      runs++
      wins += +!!c.win
      hp += c.hp
      time += c.elapsed
    }
  console.log(
    style.padEnd(5),
    (wins + '/' + runs).padStart(7),
    'won · health left ' + (hp / runs).toFixed(1) + ' of 8 · ' + (time / runs).toFixed(0) + ' seconds',
  )
  if (style === 'read' || style === 'dodge')
    assert.ok(wins >= runs * 0.9, style + ' should nearly always win')
  if (style === 'still' || style === 'hold') assert.equal(wins, 0, style + ' should never win')
}
