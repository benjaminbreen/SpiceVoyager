import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun } from '../src/world.js'
import { Game } from '../src/game.js'
import {
  amendRun,
  dayPlan,
  dayPlanFor,
  drawLot,
  loseSling,
  loseStores,
  nextEvent,
  quayDay,
  restoreLot,
  shipped,
  takeStores,
} from '../src/daily.js'

const market = (port) => new Game({ ...newRun(1, 1679), port }).s
const reload = (s) => new Game(JSON.parse(JSON.stringify(s))).s
function at(s, hour, day = 0) {
  s.ship.day = day + (hour - 8) / 24
  return quayDay(s)
}
const hoists = (i) =>
  dayPlan(i)
    .events.filter((e) => e.hoist)
    .map((e) => e.hour)
function takeLot(s) {
  const lot = { key: dayPlan(s.port).key }
  drawLot(s, lot)
  return lot
}

test('Resolving a spill updates the timetable, arrival and price for that market day', () => {
  let s = market(6)
  const plan = dayPlan(6),
    first = plan.runs[0]
  at(s, first.depart + 0.1)
  assert.ok(!amendRun(s, 6, 3, 0.1, 1))
  assert.ok(amendRun(s, 6, 0, 1.2, 3))
  const pending = dayPlanFor(s)
  assert.equal(pending.runs[0].delay, 0.8)
  assert.equal(pending.runs[0].loss, 2)
  assert.equal(at(s, first.arrive).received, 0)
  assert.equal(nextEvent(s).hour, first.arrive + 0.8)
  assert.ok(amendRun(s, 6, 0, 0.36, 1))
  s = reload(s)
  const adjusted = dayPlanFor(s),
    run = adjusted.runs[0]
  for (const key of ['depart', 'arrive', 'leave', 'home']) assert.equal(run[key], first[key] + 0.36)
  assert.equal(adjusted.restock, run.arrive)
  assert.equal(nextEvent(s).run, run)
  assert.deepEqual(adjusted.runs[1], plan.runs[1])
  assert.equal(dayPlanFor(market(6)).runs[0].delay, undefined)
  const q = at(s, run.arrive)
  assert.equal(q.received, 1)
  assert.equal(q.stock, 4)
  assert.equal(q.price, Math.round(q.base * 0.89))
  assert.ok(!amendRun(s, 6, 0, 0, 0))
  at(s, 8, 1)
  assert.deepEqual(dayPlanFor(s), plan)
  assert.equal(quayDay(s).stock, 3)
})

test('Surat’s second cotton worker can deliver one late lot or lose it, including after a save', () => {
  for (const loss of [0, 1, 2]) {
    let s = market(7)
    const [first, second] = dayPlan(7).runs
    at(s, first.arrive)
    assert.equal(quayDay(s).received, 2)
    for (let j = 0; j < 3; j++) takeLot(s)
    at(s, second.depart + 0.1)
    assert.ok(amendRun(s, 7, 1, 0.57, loss))
    s = reload(s)
    assert.equal(at(s, second.arrive).stock, 2)
    assert.equal(nextEvent(s).hour, second.arrive + 0.57)
    const delivered = at(s, nextEvent(s).hour)
    assert.equal(delivered.stock, loss ? 2 : 3)
    assert.equal(delivered.received, loss ? 2 : 3)
    assert.equal(delivered.provisions, 0)
    assert.equal(at(s, dayPlan(7).end).loaded, loss ? 2 : 3)
    at(s, 8, 1)
    // Before the fleet next moves, a new purchase opens today's ledger.
    takeLot(s)
    s = reload(s)
    assert.equal(shipped(s, 7, 0), loss ? 2 : 3)
    assert.equal(shipped(s, 7, 1), 3)
  }
})

test('A lost morning delivery and a partial late delivery leave one provision and all warehouse lots', () => {
  const s = market(3),
    p = dayPlan(3)
  assert.ok(amendRun(s, 3, 0, 0.5, 2))
  assert.ok(amendRun(s, 3, 1, 0.33, 1))
  assert.equal(at(s, p.runs[0].arrive + 0.5).supplies.length, 0)
  assert.equal(at(s, p.restock).stock, 5)
  assert.equal(at(s, p.runs[1].arrive).provisions, 0)
  assert.ok(!takeStores(s))
  const damaged = reload(s)
  assert.ok(loseStores(damaged, 3))
  assert.ok(!loseStores(damaged, 3))
  const arrive = dayPlanFor(s).runs[1].arrive
  assert.equal(at(damaged, arrive).provisions, 0)
  assert.equal(at(s, arrive).provisions, 1)
  assert.deepEqual(
    quayDay(s).supplies.map((r) => r.worker),
    [1],
  )
  assert.ok(takeStores(s))
  assert.ok(!loseStores(s, 3))
  assert.ok(!takeStores(s))
})

test('An arrival at a fractional log day cannot count as both ready and still to arrive', () => {
  const s = market(6)
  assert.equal(at(s, dayPlan(6).runs[1].arrive, 1).provisions, 2)
  assert.ok(takeStores(s))
  assert.ok(loseStores(s, 6))
  assert.equal(quayDay(s).provisions, 0)
  assert.ok(!loseStores(s, 6))
})

test('Dropping a sling before or just after each handoff charges it once and changes the departing manifest', () => {
  for (const [pulse, hour] of hoists(6).entries())
    for (const side of [-0.02, 0.02]) {
      let s = market(6)
      assert.ok(!loseSling(s, 6, pulse))
      const q = at(s, hour + side)
      assert.ok(loseSling(s, 6, pulse))
      s = reload(s)
      const after = quayDay(s)
      assert.equal(after.stock, q.stock - (side < 0 ? 1 : 0))
      assert.equal(after.loaded, pulse)
      assert.equal(after.lostMask, 1 << pulse)
      assert.ok(!loseSling(s, 6, pulse))
      assert.equal(at(s, dayPlan(6).end + 0.1).loaded, 2)
      assert.equal(shipped(s, 6, 0), 2)
    }
})

test('A returned lot can fill a future lift but cannot replace either a lost or an empty sling', () => {
  const s = market(6),
    [one, two, three] = hoists(6)
  at(s, dayPlan(6).start)
  const lots = Array.from({ length: 4 }, () => takeLot(s))
  assert.ok(!loseSling(s, 6, 1))
  assert.ok(loseSling(s, 6, 0))
  assert.equal(at(s, one).stock, 0)
  restoreLot(s, lots[0])
  assert.equal(quayDay(s).stock, 1)
  assert.equal(quayDay(s).loaded, 0)
  assert.equal(at(s, two).loaded, 1)
  assert.equal(at(s, three).loaded, 1)
  restoreLot(s, lots[1])
  assert.equal(quayDay(s).stock, 1)
  assert.equal(shipped(s, 6, 0), 1)
  assert.equal(quayDay(s).lostMask, 1)
  at(s, 8, 1)
  takeLot(s)
  restoreLot(s, lots[2])
  assert.equal(quayDay(s).stock, 2)
})

test('An empty second sling cannot lose the first lot already aboard, even after a return', () => {
  let s = market(6)
  at(s, dayPlan(6).start)
  const lots = Array.from({ length: 4 }, () => takeLot(s))
  const q = at(s, hoists(6)[1])
  assert.equal(q.stock, 0)
  assert.equal(q.loaded, 1)
  assert.ok(!loseSling(s, 6, 1))
  assert.equal(shipped(s, 6, 0), 1)
  restoreLot(s, lots[0])
  s = reload(s)
  assert.ok(!loseSling(s, 6, 1))
  assert.equal(quayDay(s).stock, 1)
  assert.equal(at(s, hoists(6)[2]).loaded, 2)
  assert.ok(loseSling(s, 6, 2))
  assert.equal(shipped(s, 6, 0), 1)
})
