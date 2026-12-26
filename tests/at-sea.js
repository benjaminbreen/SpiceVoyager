// Shared by the tests of what happens on a passage.
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { castOff, gate } from '../src/trade.js'
import { tickBeat } from '../src/seaEvents.js'

// A ship that has just left port, with cloth and pepper aboard.
export function atSea({ port = 7, to = 6, fast = false, seed = 21, legs = 3, hull = 100, day = 40 } = {}) {
  const g = new Game({ ...newRun(0, seed), port, ...allPorts[port].market, coins: 300 }),
    s = g.s
  Object.assign(s, gate(port), { port: -1, foreignSea: port })
  Object.assign(s.ship, { food: 100, water: 100, hull, day })
  s.ship.trade.legs = legs
  s.ship.trade.lots = [17, 7].map((key, i) => ({ key, from: 9, cost: 40, owed: 0, id: i + 1 }))
  assert.ok(castOff(g, to, fast))
  return { g, s, q: s.ship.trade.crossing }
}
export const step = 1 / 60
// Plays an event with a hand that knows what to do, and returns the seconds taken.
export function play(v, hold, aim = () => undefined) {
  let time = 0
  while (!v.grade && time < 90) {
    tickBeat(v, step, hold(v), aim(v))
    time += step
  }
  return time
}
