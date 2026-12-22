import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { credit } from '../src/shipping.js'
import {
  vouch,
  visit,
  present,
  letterGain,
  spendLetter,
  nameIn,
  rankIn,
  trusted,
  mayIntroduce,
  takeLetter,
  landmark,
} from '../src/goodname.js'
import { sightsIn, idlers } from '../src/landmarks.js'

const start = (port, more = {}) =>
  new Game({
    ...newRun(1, 1679),
    openVoyage: true,
    network: true,
    coins: 96,
    port,
    x: allPorts[port].x,
    z: allPorts[port].z + (port < 3 ? 9 * allPorts[port].sign : -15),
    goal: 'market',
    ...more,
  })

test('Standing rises once for each kind of dealing in a call', () => {
  const { s } = start(8)
  const before = nameIn(s, 8)
  assert.ok(vouch(s, 'trade'))
  assert.equal(vouch(s, 'trade'), false)
  assert.ok(vouch(s, 'captain'))
  assert.equal(nameIn(s, 8), before + 2)
  s.ship.trade.legs++
  assert.ok(vouch(s, 'trade'))
})
test('A port deals with you by the standing you arrived with', () => {
  const { s } = start(9)
  visit(s)
  credit(s, 9, 5)
  assert.equal(trusted(s, 9, 3), false)
  s.ship.trade.legs++
  assert.equal(trusted(s, 9, 3), true)
  credit(s, 9, 2)
  s.ship.hull = 40
  s.ship.trade.legs++
  present(s)
  assert.equal(s.ship.hull, 100)
})
test('A stranger is given no letter of introduction', () => {
  const { s } = start(8)
  assert.equal(rankIn(s, 8), 1)
  assert.equal(mayIntroduce(s, 9), false)
  assert.equal(takeLetter(s, 9), false)
})
test('A merchant who knows you writes to one port, and the letter is good for the first sale there', () => {
  const { s } = start(8)
  credit(s, 8, 1)
  assert.ok(mayIntroduce(s, 9))
  assert.equal(mayIntroduce(s, 8), false)
  assert.ok(takeLetter(s, 9))
  assert.equal(takeLetter(s, 3), false)
  assert.equal(letterGain(s, 9, 100), 10)
  assert.equal(letterGain(s, 3, 100), 0)
  // A call elsewhere leaves the letter unopened.
  Object.assign(s, { port: 3 })
  s.ship.trade.legs++
  present(s)
  assert.equal(letterGain(s, 3, 100), 0)
  assert.equal(s.regard.letter.to, 9)
  Object.assign(s, { port: 9 })
  s.ship.trade.legs++
  const known = nameIn(s, 9)
  present(s)
  assert.ok(nameIn(s, 9) >= Math.max(1, known))
  assert.equal(letterGain(s, 9, 100), 10)
  assert.equal(letterGain(s, 9, 20), 6)
  spendLetter(s)
  assert.equal(letterGain(s, 9, 100), 0)
})
test('Every landmark has a place to stand, and most have room for people beside it', () => {
  let peopled = 0,
    total = 0
  for (const { id } of entries)
    for (const q of sightsIn(id)) {
      assert.ok(q.point && q.name && q.about !== undefined, q.name)
      total++
      const pair = idlers(id, q)
      if (!pair) continue
      peopled++
      for (const p of pair) assert.ok(dist(p, q.point) > 1.6, q.name)
    }
  assert.ok(total > 24, 'landmarks ' + total)
  assert.ok(peopled > total * 0.8, peopled + ' of ' + total)
})
test('landmark names read well inside a sentence', () => {
  for (const [name, said] of [
    ['Temple of the brokers', 'the temple of the brokers'],
    ['Mosque of Khudawand Khan', 'the Mosque of Khudawand Khan'],
    ['The Gunongan', 'the Gunongan'],
    ['Porters’ banyan', 'the porters’ banyan'],
    ['Sé Cathedral', 'the Sé Cathedral'],
    ['St Cajetan', 'St Cajetan'],
    ['Mannar fort', 'Mannar fort'],
    ['your boat', 'your boat'],
  ])
    assert.equal(landmark(name), said)
})
