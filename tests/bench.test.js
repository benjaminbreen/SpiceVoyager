import test from 'node:test'
import assert from 'node:assert/strict'
import { benches, benchAt, benchKey } from '../src/bench.js'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { strangers } from '../src/company.js'
import { stations } from '../src/quay.js'

function approach(port) {
  const g = new Game(newRun(1, 1679))
  g.s.port = port
  const place = stations(g.s).clerk
  Object.assign(g.s, place, { x: place.x + 0.53, heading: -Math.PI / 2 })
  return g
}

test('Each port has a different worker and task at the landing', () => {
  assert.equal(benches.length, allPorts.length)
  assert.equal(new Set(benches.map((b) => b.task)).size, allPorts.length)
  for (const [i, b] of benches.entries()) {
    const g = approach(i)
    assert.deepEqual(g.action, ['Watch ' + b.name + ' ' + b.task, 'bench', b])
    g.press('e')
    assert.equal(g.atBench, b)
    assert.equal(g.action[0], 'Step back')
    g.press('e')
    assert.ok(!g.atBench)
    const look = { port: i, id: b.model, benchName: b.name, craft: b.craft, key: benchKey(g.s) }
    const [person] = strangers(g.s, [look])
    assert.equal(person.name, b.name)
    assert.equal(person.craft, b.craft)
    assert.equal(person.role, 'purser')
  }
})

test('Walking away or raising the alarm ends a close-up without changing the save', () => {
  const g = approach(8)
  g.press('e')
  g.tick(1 / 60, { x: 0, z: 0 })
  assert.equal(g.atBench, benches[8])
  assert.ok(!('atBench' in g.s))
  g.tick(1 / 60, { x: 1, z: 0 })
  assert.ok(!g.atBench)
  g.press('e')
  assert.equal(g.atBench, benches[8])
  g.s.alarm = { until: g.s.time + 30 }
  g.tick(1 / 60, { x: 0, z: 0 })
  assert.ok(!g.atBench)
})

test('An empty counter, offshore boat, roof or separate room offers no demonstration', () => {
  const g = approach(1)
  for (const patch of [
    { y: 9 },
    { port: -1 },
    { room: 'house' },
    { country: true },
    { skiff: true },
    { holding: 'sack' },
    { company: { crew: [{ key: benchKey(g.s) }] } },
  ]) {
    assert.ok(!benchAt({ s: { ...g.s, ...patch } }))
  }
  g.s.x += 3
  assert.ok(!benchAt(g))
})
