import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist } from '../src/world.js'
import { surfaceHeight } from '../src/habitat.js'
import { stands, extent } from '../src/rigid.js'
import { cargoTick, spillLoad, cargoAction, handleCargo, loose, clearSpill } from '../src/looseCargo.js'

function game() {
  return new Game({ ...newRun(1, 1679), port: 3, x: 0, z: 5, y: 1.36, yaw: 0, heading: 0, weighed: true })
}
function advance(g, n = 1) {
  for (let j = 0; j < n; j++) {
    g.s.time += 1 / 30
    cargoTick(g, 1 / 30)
  }
}
const base = { x: 0, y: 2.16, z: 1, yaw: 0.7 }
const thrown = { x: 1.19, z: 0.22 }
const save = (g) => new Game(JSON.parse(JSON.stringify(g.s)))

test('Every farm load falls as individual pieces and settles within reach of the ground', () => {
  const g = game(),
    s = g.s,
    count = loose(s).length
  const carried = ['cane', 'cloth', 'water']
  for (const cargo of [
    'orange',
    'dates',
    'cotton',
    'banana',
    'rice',
    'millet',
    'grain',
    'salt',
    ...carried,
  ]) {
    const items = spillLoad(g, cargo, cargo, base, thrown)
    const n = cargo === 'cloth' ? 5 : cargo === 'water' ? 1 : 6
    assert.deepEqual(
      items.filter((o) => o.item >= 0).map((o) => o.item),
      Array.from({ length: n }, (_, k) => k),
    )
    assert.equal(items.filter((o) => o.item === -1).length, carried.includes(cargo) ? 0 : 1)
    assert.ok(items.every((o) => o.source === 'farm' && o.incident === cargo && !o.sleep))
    const bounced = new Set()
    for (let frame = 0; frame < 240; frame++) {
      const falling = items.filter((o) => o.vy < -0.25)
      advance(g)
      for (const o of falling) if (o.vy > 0.2) bounced.add(o.item)
      if (items.every((o) => o.sleep)) break
    }
    if (cargo === 'orange') assert.ok(bounced.size >= 3)
    for (const o of items) {
      assert.ok(o.sleep && !o.gone, cargo + ' ' + o.item)
      const gap = o.y - extent(o).h - surfaceHeight(s.port, o.x, o.z, s.country)
      assert.ok(gap > -0.055 && gap < 0.25, cargo + ' ' + gap)
      if (o.kind === 'grain') assert.ok(stands(o))
    }
    assert.ok(items.some((o) => dist(o, base) > 0.32))
    clearSpill(s, cargo)
    assert.equal(loose(s).length, count)
  }
  assert.deepEqual(spillLoad(g, 'herd', 'goat', base), [])
})

test('Mid-air saves and partial recovery preserve each item without offering a second pickup', () => {
  const g = game(),
    id = '1.3.0'
  const first = spillLoad(g, id, 'orange', base, thrown)
  advance(g, 8)
  const again = save(g)
  const saved = spillLoad(again, id, 'orange', base)
  assert.deepEqual(saved, first)
  assert.equal(loose(again.s).filter((o) => o.incident === id).length, 7)
  advance(again, 180)
  const picked = saved.find((o) => o.item === 2)
  assert.ok(picked.sleep)
  Object.assign(again.s, { x: picked.x, z: picked.z + 0.55 })
  assert.notEqual(cargoAction(again)?.[2]?.source, 'farm')
  handleCargo(again, ['', 'pickLoad', picked])
  assert.ok(!picked.held && !again.s.holding)
  picked.gone = true
  advance(again)
  const after = save(again)
  const left = loose(after.s).filter((o) => o.incident === id && o.item >= 0 && !o.gone)
  assert.deepEqual(
    left.map((o) => o.item),
    [0, 1, 3, 4, 5],
  )
  assert.ok(!left.some((o) => o.loss))
  after.s.country = true
  const other = spillLoad(after, 'next', 'rice', base)
  assert.ok(other.every((o) => o.country))
  clearSpill(after.s, id)
  assert.ok(!after.s.waters.loose.some((o) => o.incident === id))
  assert.ok(other.every((o) => loose(after.s).includes(o)))
})

test('A harder fall breaks the water jar and cleanup removes only its own shards', () => {
  const g = game()
  const [jar] = spillLoad(g, 'jar', 'water', base, { vy: -7 })
  advance(g, 9)
  assert.ok(jar.gone)
  assert.equal(jar.loss, 'broken')
  const shards = loose(g.s).filter((o) => o.debrisFrom === 'jar')
  assert.equal(shards.length, 7)
  assert.ok(shards.every((o) => o.kind === 'sherd' && o.item == null))
  clearSpill(g.s, 'jar')
  advance(g)
  assert.ok(!loose(g.s).some((o) => o.debrisFrom === 'jar' || o.incident === 'jar'))
})

test('Running over a fallen orange nudges it once without launching it out of reach', () => {
  const g = game()
  const items = spillLoad(g, 'footstep', 'orange', base)
  const orange = items.find((o) => o.item === 2)
  for (const o of items) if (o !== orange) o.gone = true
  Object.assign(orange, {
    x: 0,
    y: g.s.y + extent(orange).h,
    z: 1,
    sleep: true,
    vx: 0,
    vy: 0,
    vz: 0,
    w: undefined,
  })
  g.s.z = 1.31
  g.vz = -10.72
  for (let k = 0; k < 180; k++) {
    g.s.time += 1 / 60
    cargoTick(g, 1 / 60)
    if (k < 10) g.s.z += g.vz / 60
    else g.vz = 0
  }
  assert.ok(orange.sleep && !orange.gone)
  assert.ok(dist(orange, base) > 0.35 && dist(orange, base) < 6)
})

test('Objects spilled over water sink or float according to their material', () => {
  const g = game()
  const [jar] = spillLoad(g, 'jar', 'water', { x: -18, y: 0.5, z: -32 })
  const fruit = spillLoad(g, 'fruit', 'orange', { x: -8, y: 0.5, z: -32 })
  advance(g, 45)
  assert.ok(jar.gone && jar.loss === 'sunk')
  assert.ok(fruit.every((o) => o.wet && !o.gone && Math.abs(o.y) < 0.25))
  clearSpill(g.s, 'fruit')
  advance(g)
  assert.ok(!loose(g.s).some((o) => o.incident === 'fruit'))
})
