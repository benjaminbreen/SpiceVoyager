import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { districts, neighbour } from '../src/neighbours.js'
import { portPlan } from '../src/portPlan.js'
import { streetRoute } from '../src/portWalk.js'
import { exchange, brief, mentioned, localLead } from '../src/exchange.js'
import { walkTo } from './tradePilot.js'
import { batch, doWork } from '../src/piecework.js'
import { navigation, station } from '../src/trade.js'

function start(port) {
  const g = new Game({
    ...newRun(port % 3, 162),
    network: true,
    openVoyage: true,
    coins: 104,
    port,
    x: 0,
    z: -15,
    y: 1.36,
  })
  exchange(g.s)
  return g
}
function solve(s) {
  for (let j = 0; j < 16; j++) {
    const b = batch(s)
    if (b.ready) return
    const at =
      b.mode === 'scale'
        ? b.cells.findIndex((v, k) => k % 2 === b.day % 2 && !v)
        : b.cells.findIndex((v, k) => v !== b.pattern[k])
    assert.ok(doWork(s, 'cell-' + at))
  }
  assert.fail('unsolved ' + s.port + ' ' + s.room.id)
}
function walk(g, goal) {
  const s = g.s
  s.goal = goal
  const p = navigation(s)
  let steps = 0
  while (Math.hypot(s.x - p.x, s.z - p.z) > 0.56 && steps++ < 3200) {
    let next = streetRoute(s).find((q) => Math.hypot(q.x - s.x, q.z - s.z) > 0.57) ?? p
    g.tick(1 / 30, { ...walkTo(s, next), run: true })
  }
  assert.ok(steps < 3200, goal + ' blocked at ' + [s.x, s.z] + ' aiming for ' + [p.x, p.z])
}
for (const { port, name, people } of districts) {
  test(name + ' · walk the district and return to sea', () => {
    const g = start(port),
      s = g.s
    for (const id of [7, 2, 3, 8, 4, 9, 5, 6]) {
      const a = neighbour(port, id)
      const goal = 'door-' + a.key
      walk(g, goal)
      if (a.country && !s.country) {
        assert.equal(g.action?.[1], 'country')
        g.press('e')
        assert.equal(s.country, true)
        assert.equal(s.goal, goal)
        walk(g, goal)
      }
      assert.equal(g.action?.[1], a.mobile ? 'factor' : 'workshop', a.name)
      g.press('e')
      if (a.mobile) {
        assert.equal(s.contact, id)
        continue
      }
      assert.equal(s.room?.id, id)
      for (const x of [-2.65, 3.25]) {
        const dest = { x, z: -0.61 }
        for (let step = 0; step < 100 && Math.hypot(s.room.x - x, s.room.z + 0.61) > 0.2; step++)
          g.tick(1 / 30, walkTo(s.room, dest))
        assert.equal(g.action?.[1], x < 0 ? 'host' : 'shelf')
        g.press('e')
      }
      assert.ok(s.notes.includes(a.key))
      g.press('r')
      assert.ok(!s.room)
    }
    g.press('r')
    walk(g, 'outward')
    assert.equal(g.action?.[1], 'country')
    g.press('e')
    assert.ok(!s.country)
    walk(g, 'outward')
    assert.equal(g.action?.[1], 'launch')
    g.press('e')
    assert.equal(s.foreignSea, port)
  })
  test(name + ' · working, discounted freight, record and delivery survive a save', () => {
    for (const a of people) {
      const g = start(port),
        s = g.s
      const plan = portPlan(port, a.country)
      const q = plan.places.find((q) => q.id === a.id)
      Object.assign(s, { country: a.country, x: q.x, z: q.z })
      if (a.country) assert.ok(!station(s))
      assert.ok(plan.free(s.x, s.z))
      const scene = brief(s, a.key, null)
      assert.ok(scene.surroundings.circumstances)
      assert.ok(Buffer.byteLength(JSON.stringify(scene)) < 9000)
      assert.ok(scene.correspondents.every((e) => s.bourse.people[e.id]))
      if (a.mobile) continue
      g.press('e')
      assert.equal(s.room?.id, a.id)
      assert.equal(doWork(s, 'buy'), false)
      solve(s)
      const { wage, pay, cost, to } = batch(s)
      assert.ok(doWork(s, 'send'))
      assert.ok(!doWork(s, 'send'))
      assert.ok(doWork(s, 'buy'))
      assert.ok(!doWork(s, 'buy'))
      assert.equal(s.ship.trade.lots[0].cost, cost)
      const again = new Game(JSON.parse(JSON.stringify(s)))
      const r = again.s
      assert.equal(r.room.id, a.id)
      assert.equal(batch(r).done, true)
      again.press('r')
      r.country = to.country
      const other = portPlan(port, r.country).places.find((q) => q.id === to.id)
      Object.assign(r, { x: other.x, z: other.z })
      again.press('e')
      Object.assign(r.room, { x: -2.4, z: -0.6 })
      assert.ok(again.action[0].includes('receipt'))
      assert.ok(!doWork(r, 'cancel'))
      assert.ok(doWork(r, 'hand'))
      assert.ok(!doWork(r, 'hand'))
      assert.equal(r.coins, 104 + wage - cost + pay)
      assert.ok(brief(r, a.key, null).surroundings.workTogether.delivery)
      r.ship.day++
      assert.ok(!batch(r).done)
    }
  })
}
test('Extend a 45-person save without abandoning a promise or rerolling a contact', () => {
  const s = start(3).s,
    w = s.bourse
  for (const { people } of districts) for (const a of people) delete w.people[a.key]
  assert.equal(Object.keys(w.people).length, 45)
  const p = w.people['5-m']
  p.offer = { signed: true, due: 28 }
  p.memory = 'A dispute over a weight'
  const old = structuredClone(w.people)
  const migrated = exchange(s)
  assert.equal(Object.keys(migrated.people).length, 117)
  for (const [k, v] of Object.entries(old)) assert.deepEqual(migrated.people[k], v)
})

test('A referral can only direct the player to a known name. Local leads reflect actual shortages.', () => {
  const s = start(7).s
  const lead = localLead(s, 7)
  const p = s.bourse.people[lead.a.key]
  assert.ok(lead.text.endsWith('day ' + p.deadline + '.'))
  assert.deepEqual(
    mentioned(s, '7-5', 'Ask Mohan. I will send Aisha the cloth.')
      .map((q) => q.name)
      .sort(),
    ['Aisha', 'Mohan'],
  )
  assert.deepEqual(mentioned(s, '7-5', 'Mohana mentioned a man from elsewhere.'), [])
  assert.deepEqual(mentioned(s, '7-5', '<button data-a="track-door-7-3">Go</button>'), [])
})
