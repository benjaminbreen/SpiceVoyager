import test from 'node:test'
import assert from 'node:assert/strict'
import {
  pepperLots,
  compassPoint,
  pilotChart,
  safeMark,
  salvage,
  steer,
  advanceSalvage,
} from '../src/trials.js'

const seeds = Array.from({ length: 128 }, (_, i) => i * 231197)

test('The merchant needs both the balance and the split sample to identify the lots', () => {
  const orders = new Set()
  for (const seed of seeds) {
    const lots = pepperLots(seed)
    assert.deepEqual(lots, pepperLots(seed))
    assert.equal(new Set(lots.map((l) => l.kind)).size, 4)
    orders.add(lots.map((l) => l.kind).join())
    for (const lot of lots) {
      assert.equal(lot.accept, ['berry', 'husk'].includes(lot.kind))
      assert.equal(Math.sign(lot.weight), { berry: 0, husk: -1, grit: 1, stem: -1 }[lot.kind])
    }
    assert.deepEqual(
      lots
        .filter((l) => l.weight < 0)
        .map((l) => l.accept)
        .sort(),
      [false, true],
    )
  }
  assert.ok(orders.size > 16)
})

test('Compass bearings use the vessel as the origin on a north-up chart', () => {
  const mark = { x: 20, y: 40 }
  assert.equal(compassPoint(mark, { x: 20, y: 10 }), 'N')
  assert.equal(compassPoint(mark, { x: 75, y: 43 }), 'E')
  assert.equal(compassPoint(mark, { x: -15, y: 10 }), 'NW')
})

test('Exactly one sounding gives both the required bearing and sufficient depth at each leg', () => {
  const paths = new Set()
  for (const seed of seeds) {
    const chart = pilotChart(seed)
    assert.deepEqual(chart, pilotChart(seed))
    paths.add(chart.map(safeMark).join())
    for (const leg of chart) {
      const deep = leg.marks.filter((m) => m.depth >= leg.minimum)
      const correct = (m) => compassPoint(m, leg.land) === leg.bearing
      assert.equal(deep.length, 2)
      assert.equal(leg.marks.filter(correct).length, 2)
      assert.deepEqual(deep.filter(correct), [leg.marks[safeMark(leg)]])
    }
  }
  assert.ok(paths.size >= 4)
})

function swim(s, target, event) {
  steer(s, target.col, target.row)
  for (let i = 0; i < 300; i++) {
    const result = advanceSalvage(s, 1 / 20)
    if (result) return assert.equal(result, event)
  }
  assert.fail('Swimmer did not reach the target')
}

test('A load counts only after surfacing. Two full hauls win with or without the guide.', () => {
  for (const seed of seeds) {
    const s = salvage(seed)
    assert.deepEqual(s, salvage(seed))
    s.guide = seed % 2 === 0
    for (const [i, j] of [
      [1, 0],
      [2, 3],
    ]) {
      const old = s.ashore.length
      swim(s, s.parcels[i], 'picked')
      swim(s, s.parcels[j], 'picked')
      assert.equal(s.ashore.length, old)
      assert.equal(s.net.length, 2)
      swim(s, { col: j, row: 0 }, 'surfaced')
      assert.equal(s.ashore.length, old + 2)
      assert.equal(s.air, 1)
    }
    assert.equal(s.result, 'won')
    assert.equal(new Set(s.ashore).size, 4)
  }
})

test('Running out of air loses the current load. The boat leaves after three dives.', () => {
  const s = salvage(37)
  swim(s, s.parcels[2], 'picked')
  swim(s, { col: 2, row: 0 }, 'surfaced')
  for (let i = 0; i < 2; i++) {
    swim(s, s.parcels[3], 'picked')
    s.air = 0.0001
    assert.equal(advanceSalvage(s, 0.05), 'rescued')
    assert.equal(s.net.length, 0)
    assert.equal(s.ashore.length, 1)
  }
  assert.equal(s.result, 'short')
})
