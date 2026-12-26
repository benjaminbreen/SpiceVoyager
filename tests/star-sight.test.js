import test from 'node:test'
import assert from 'node:assert/strict'
import { newSight, tickSight, keepSight, canSight, edge, sway, starFor, tries } from '../src/starSight.js'
import { entries } from '../src/gazetteer.js'
import { daylight, hourOf, passageHour, shoreDay } from '../src/daylight.js'

const passage = (over = {}) => ({
  to: 7,
  phase: 'out',
  days: 20,
  water: 40,
  food: 30,
  ...over,
})
const take = (v, off = 0) => {
  tickSight(v, 1 / 120, true)
  for (let k = 0; k < 4000 && edge(v) < v.fingers + off; k++) tickSight(v, 1 / 120, true)
  tickSight(v, 1 / 120, false)
}
test('the pole star stands higher over the northern ports, and the equator has its own star', () => {
  assert.ok(starFor(6).fingers > starFor(1).fingers)
  assert.equal(starFor(7).name, 'the Pole Star')
  for (let i = 0; i < 12; i++) {
    const { lat } = entries[i]
    assert.equal(starFor(i).name === 'the Pole Star', lat > 6.4, entries[i].name)
  }
  for (let i = 0; i < 12; i++) assert.ok(starFor(i).fingers > 4 && starFor(i).fingers < 16)
})
test('letting go on the star saves days, water and time in hand', () => {
  const q = passage(),
    v = newSight(q)
  take(v)
  assert.equal(v.last.grade, 'true')
  assert.ok(v.over)
  const got = keepSight(q, v)
  assert.deepEqual([q.days, got.saved, got.lead], [18, 2, 24])
  assert.ok(q.water < 40 && q.food <= 30)
  assert.ok(!canSight(q), 'one sight to a passage')
  keepSight(q, v)
  assert.equal(q.days, 18, 'the saving counts once')
})
test('a poor reading may be taken again and costs nothing in the end', () => {
  const q = passage(),
    v = newSight(q)
  for (let k = 0; k < tries; k++) {
    assert.ok(!v.over)
    take(v, 2)
    assert.equal(v.last.high, true)
  }
  assert.ok(v.over)
  keepSight(q, v)
  assert.deepEqual([q.days, q.water, q.food, q.sight.lead], [20, 40, 30, 0])
})
test('a tap is not a reading, and express or short passages gain no days', () => {
  const v = newSight(passage())
  tickSight(v, 0.05, true)
  tickSight(v, 0.05, false)
  assert.equal(v.tries, 0)
  assert.ok(!canSight(passage({ fast: true })))
  const short = passage({ days: 3 })
  keepSight(short, { best: { grade: 'true' } })
  assert.equal(short.days, 3)
})
test('a voyage opens in the morning, and lamps are lit before dark', () => {
  assert.equal(hourOf({ ship: { day: 0 } }), 8)
  assert.equal(daylight(8).night + daylight(8).lamps, 0)
  assert.ok(daylight(18.6).lamps > 0.3 && daylight(18.6).night < 0.5)
  assert.equal(daylight(23).night, 1)
  assert.ok(daylight(17).x < 0 && daylight(7).x > 0, 'the sun crosses from one side to the other')
  assert.equal(passageHour({ watch: 0 }), 14)
  assert.ok(shoreDay >= 600)
})
test('swell sway resumes on subsequent sight tries after the first release', () => {
  const v = newSight(passage(), false)
  take(v, 2)
  assert.equal(v.tries, 1)
  assert.equal(v.steady, false)
  assert.equal(sway(v), 0)
  tickSight(v, 0.3, true)
  assert.notEqual(sway(v), 0)
})
