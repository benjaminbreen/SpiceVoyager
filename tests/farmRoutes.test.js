import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldJobs, fieldAt } from '../src/countryWork.js'
import { fieldPosition, fieldAction, follower } from '../src/farmRoutes.js'
import { dayPlan } from '../src/daily.js'
import { allPorts, landHeight } from '../src/coasts.js'
import { portPlan } from '../src/portPlan.js'
import { newRun, walkable } from '../src/world.js'
import { Game } from '../src/game.js'

const clock = (hour) => ({ ship: { day: (hour - 8) / 24 } })
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('Every scheduled delivery goes through the pass to market and retraces the walk home', () => {
  for (const i of allPorts.keys())
    for (const run of dayPlan(i).runs) {
      const q = fieldJobs(i)[run.worker]
      const at = (h) => fieldPosition(q, clock(h))
      assert.equal(at(8).mode, 'work', q.name)
      assert.equal(at(21), undefined, q.name)
      assert.equal(at(run.depart).mode, 'outbound')
      assert.equal(at(run.arrive).mode, 'market')
      assert.equal(at(run.leave).mode, 'return')
      assert.ok(distance(q, at(run.home - 0.0001)) < 0.01)
      const market = i < 3 ? allPorts[i].market : portPlan(i).stops[0]
      assert.ok(distance(market, at(run.arrive)) < 5, q.name)
      let previous = at(run.depart),
        gates = 0
      for (let n = 1; n <= 800; n++) {
        const elapsed = ((run.arrive - run.depart) * n) / 800
        const p = at(run.depart + elapsed)
        const home = at(run.home - elapsed)
        const label = q.name + ' at ' + p.x + ', ' + p.z
        const clear =
          i < 3 ? walkable(i, p.x, p.z, landHeight(i, p.x, p.z)) : portPlan(i, p.country).open(p.x, p.z)
        assert.ok(clear, label)
        assert.ok(Number.isFinite(p.y + p.yaw + p.phase), label)
        assert.ok(distance(p, home) < 0.001 && p.country === home.country, label)
        if (p.country === previous.country) assert.ok(distance(p, previous) < 0.31, label)
        else {
          gates++
          for (const point of [p, previous]) {
            const gate = portPlan(i, point.country).places.find((a) => a.kind === 'pass')
            assert.ok(distance(point, gate) < 0.31, label)
          }
        }
        previous = p
      }
      assert.equal(gates, i < 3 ? 0 : 1, q.name)
    }
})

test('Watch keeps the same worker on the road and releases them at a change of map', () => {
  for (const i of allPorts.keys()) {
    const g = new Game(newRun(1, 1679)),
      s = g.s
    const q = fieldJobs(i)[0]
    const { arrive, produce } = dayPlan(i).runs[0]
    s.ship.day = clock(arrive - 0.1).ship.day
    const { x, y, z, country } = fieldPosition(q, s)
    Object.assign(s, { port: i, x, y, z, country })
    assert.equal(fieldAt(g), q, q.name)
    assert.ok(fieldAction(q, s).task.includes(produce))
    g.press('e')
    assert.equal(g.atBench, q, q.name)
    s.ship.day = clock(arrive + 0.1).ship.day
    assert.equal(fieldAt(g), q, q.name)
    assert.ok(fieldAction(q, s).task.startsWith('deliver'))
    if (i >= 3) s.country = true
    else s.room = 1
    assert.equal(fieldAt(g), undefined)
  }
})

test('The flock follows the shepherd around a pasture and takes the road to town', () => {
  for (const i of allPorts.keys())
    for (const q of fieldJobs(i).filter((q) => q.herd)) {
      const run = dayPlan(i).runs[q.worker]
      const h = (run?.home ?? 8.15) + 0.25
      const p = fieldPosition(q, clock(h))
      assert.equal(p.mode, 'graze')
      assert.ok(distance(q, p) > 3)
      const first = follower(q, p, 0),
        last = follower(q, p, 2)
      assert.ok(distance(first, p) > 1 && distance(first, last) > 1)
      if (run) {
        const road = fieldPosition(q, clock(run.arrive - 0.1))
        const sheep = follower(q, road, 0)
        assert.ok(!road.country && distance(sheep, road) > 1)
        assert.ok((road.x - sheep.x) * Math.sin(road.yaw) + (road.z - sheep.z) * Math.cos(road.yaw) > 0)
      }
    }
})
