import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, bearing, dist } from '../src/world.js'
import { enterIsland, descendCave, wildHeight, wildPassable, actWild } from '../src/caverns.js'
import { furnishings, fromCase, hitCase, lidAngle, openedFor, rim, lidHeight } from '../src/seaChest.js'
import { pathOf } from '../src/action.js'
import { fullHold } from '../src/hold.js'

function visit(cave = true, range = 1.1, side = 0) {
  const hits = []
  const g = new Game({ ...newRun(2, 1679), port: 1 }, (k, p) => {
    if (k === 'thud') hits.push(p)
  })
  const s = g.s
  enterIsland(g, 0, { free: true })
  if (cave) descendCave(g)
  const w = s.wild,
    { box: b } = furnishings(w)
  const direction = b.turn + side
  s.x = b.x + Math.sin(direction) * range
  s.z = b.z + Math.cos(direction) * range
  s.y = wildHeight(w, s.x, s.z)
  s.yaw = s.heading = bearing(s, b)
  return { g, s, w, b, hits }
}
function wait(g, n, dt = 1 / 60, input = { x: 0, z: 0 }) {
  for (let j = 0; j < n; j++) g.tick(dt, input)
}

test('The pestle meets the real lid once from the front or side at different frame rates', () => {
  for (const [cave, step, range, side] of [
    [true, 1 / 20, 0.74, 0],
    [true, 1 / 60, 1.1, 0],
    [true, 1 / 120, 1.38, 0.8],
    [false, 1 / 30, 1.1, 1.45],
  ]) {
    const { g, s, b, hits } = visit(cave, range, side)
    const lots = s.ship.trade.lots.length
    g.press('f')
    const a = g.attack
    const q = pathOf(a, 0.54, a.tool)
    assert.ok(Math.abs(s.y + q.ty - b.y - (rim + lidHeight) * b.size) < 0.05)
    wait(g, Math.ceil(0.65 / step), step)
    assert.equal(hits.length, 1)
    assert.equal(hits[0].kind, 'wood')
    assert.equal(g.caseHit.box, b)
    assert.equal(s.ship.trade.lots.length, lots)
    assert.equal(openedFor(g, b), -1)
    assert.equal(g.action?.[1], 'wild-cache')
  }
})

test('A high stroke, a turn away, a retreat and a distant swing all miss', () => {
  for (const action of ['high', 'behind', 'step away', 'far']) {
    const { g, s, hits } = visit(true, action === 'far' ? 2.45 : 1.1)
    if (action === 'behind') s.heading += Math.PI
    g.press('f', action === 'high' ? { zone: 'high' } : undefined)
    if (action === 'step away') s.z += 1.5
    wait(g, 36)
    assert.equal(hits.length, 0, action)
  }
})

test('A lifted lid leaves a hollow interior. The rim, bottom and raised lid remain solid', () => {
  const { b } = visit()
  const top = fromCase(b, 0, 1.5, 0),
    inside = fromCase(b, 0, 0.29, 0)
  assert.ok(hitCase(b, 0, top, inside))
  assert.equal(hitCase(b, -1.99, top, inside), null)
  assert.ok(hitCase(b, -1.99, inside, fromCase(b, 0, 0, 0)))
  assert.ok(hitCase(b, -1.99, inside, fromCase(b, 0.6, 0.3, 0)))
  assert.ok(hitCase(b, -1.99, fromCase(b, 0, 0.9, 0), fromCase(b, 0, 0.9, -0.8)))
})

test('Opening once grants the lot or its silver value. Re-entering restores an empty chest', () => {
  for (const cave of [true, false]) {
    const { g, s, w, b } = visit(cave)
    const lots = s.ship.trade.lots
    if (!cave) while (!fullHold(s)) lots.push({ key: 1, baseCost: 50 })
    const silver = s.coins,
      n = lots.length
    g.press('e')
    assert.equal(openedFor(g, b), 0)
    assert.equal(g.openCase.silver, !cave)
    assert.equal(s.coins, silver + (cave ? 0 : 36))
    assert.equal(lots.length, n + (cave ? 1 : 0))
    if (cave) assert.equal(lots.at(-1).key, w.cargoKey)
    assert.equal(actWild(g, 'wild-cache', b.id), false)
    wait(g, 26)
    assert.ok(lidAngle(g, b) < -0.3 && lidAngle(g, b) > -1.9)
    wait(g, 90)
    g.press('f')
    wait(g, 35)
    assert.equal(g.caseHit?.box, b)
    const again = new Game(JSON.parse(JSON.stringify(s)))
    const restored = furnishings(again.s.wild).box
    assert.equal(openedFor(again, restored), Infinity)
    assert.ok(lidAngle(again, restored) < -1.9)
    assert.equal(actWild(again, 'wild-cache', b.id), false)
  }
})

test('The traveler stops at the case, fire and watchmen and can leave an old overlapping save', () => {
  for (const cave of [true, false]) {
    const { g, s, w, b } = visit(cave, 1.3)
    const { men, fire } = furnishings(w)
    assert.equal(wildPassable(w, fire.x, fire.z), false)
    for (const p of men) assert.equal(wildPassable(w, p.x, p.z), false)
    wait(g, 26, 1 / 60, { x: 0, z: 1 })
    assert.ok(dist(s, b) >= 0.56)
    assert.ok(g.speed < 0.01)
    s.x = b.x
    s.z = b.z
    s.yaw += Math.PI
    wait(g, 15, 1 / 60, { x: 0, z: 1 })
    assert.ok(dist(s, b) > 0.7)
  }
})
