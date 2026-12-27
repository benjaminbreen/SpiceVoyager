import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { appearance, unladen } from '../src/appearance.js'
import { carry, load } from '../src/farmLoads.js'
import { dayPlan } from '../src/daily.js'
import { group } from '../src/mesh.js'
import { porterPose } from '../src/townActs.js'
import { distantWalker } from '../src/distant.js'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { spillLoad } from '../src/looseCargo.js'
import { propArt } from '../src/propArt.js'

const stall = { x: 11.47, y: 1.36, z: 6.45, yaw: -0.83 }
const loads = new Set(Array.from({ length: 12 }, (_, i) => dayPlan(i).runs.map((run) => run.cargo)).flat())

test('Greeters and deck hands leave street goods behind without changing the saved resident', () => {
  for (const load of ['basket', 'bolt', 'bale', 'coil']) {
    const original = appearance({ key: '3-street-32-1679', port: 3, load })
    const deck = unladen(original)
    assert.equal(deck.work, load === 'coil' ? 'coil' : 'none')
    assert.equal(deck.kit.item, deck.work)
    assert.equal(deck.key, original.key)
    assert.equal(original.work, load)
    assert.equal(original.kit.item, load)
  }
})

test('Growers release every delivery at the stall and walk away without moving the goods', () => {
  for (const cargo of loads) {
    if (cargo === 'sheep' || cargo === 'goat') continue
    for (const partial of [false, true]) {
      const g = load(new Group(), cargo, partial)
      const p = { ...stall, mode: 'outbound', phase: 1, pace: 1, lift: 1, progress: 0 }
      const grip = carry(g, p, stall, 0)
      assert.equal(grip.hands.length, 2)
      for (const point of grip.hands) {
        const world = new Vector3(...point).applyAxisAngle(new Vector3(0, 1, 0), p.yaw).add(p)
        const hand = g.worldToLocal(world)
        assert.ok(hand.y > 0 && hand.y < 0.25 && Math.abs(hand.z) < 0.01, cargo)
        if (partial && cargo === 'cloth') assert.ok(hand.y < 0.14)
      }
      Object.assign(p, { mode: 'market', progress: 0.087, pace: 0 })
      assert.equal(carry(g, p, stall, 2).hands.length, 2)
      assert.equal(g.position.y, stall.y)
      const position = g.position.clone(),
        orientation = g.quaternion.clone()
      for (const progress of [0.15, 0.55, 0.98, 1.2, 2]) {
        Object.assign(p, {
          mode: progress >= 1 ? 'return' : 'market',
          progress,
          pace: progress >= 1 ? 1 : 0,
          yaw: progress,
          x: 9 - progress,
        })
        const pose = carry(g, p, stall, progress * 10)
        assert.equal(pose.hands, undefined, cargo)
        assert.deepEqual(g.position, position, cargo)
        assert.ok(g.quaternion.equals(orientation), cargo)
      }
    }
  }
})

// Use the same elbow and wrist pivots as the detailed street model.
// This also checks the five-mesh walking silhouette used on phones.
function porter(head) {
  const look = appearance({ port: 3, key: '3-porter-80-1679', load: 'none' })
  look.head = head
  const root = new Group(),
    load = group(root),
    body = group(root)
  load.scale.fromArray(look.scale)
  body.scale.copy(load.scale)
  const spine = group(body, 0, 0.901, 0)
  const arms = [-1, 1].map((s) => {
    const upper = group(spine, s * 0.2, 0.366, 0),
      lower = group(upper, 0, -0.287, 0)
    return { s, upper, lower, hand: group(lower, 0, -0.246, 0) }
  })
  const rig = { arms, spine, body, head: group(spine) }
  const distant = distantWalker(root, look.skin, look.coat, look.hair, look.sash, look)
  distant.root.scale.copy(load.scale)
  const man = {
    look,
    move(t, f, v, near, glance, pose, { wrist }) {
      if (near) pose(rig)
      else distant.step(t, f, v, wrist)
      for (const [i, arm] of arms.entries()) {
        const palm = near
          ? arm.hand.getWorldPosition(new Vector3())
          : distant.root.children[1 + 2 * i].localToWorld(new Vector3(0, -0.578, 0.076))
        const goal = wrist.clone()
        goal.x *= arm.s
        const gap = body.worldToLocal(palm).distanceTo(goal)
        assert.ok(gap < 0.001, [head, near, wrist.y, gap].join(' '))
        const point = load.worldToLocal(body.localToWorld(goal))
        assert.ok(Math.abs(point.x) < 0.33 && Math.abs(point.z) < 0.1)
        assert.ok(point.y > -0.065 && point.y < 0.26, 'hand by the side or under the bottom')
      }
    },
  }
  return { man, load }
}

test('Both hands follow the market parcel through a lift, even when changing detail mid-step', () => {
  for (const head of ['cap', 'straw']) {
    const w = porter(head)
    for (const form of ['bolt', 'tin', 'cake', 'sack', 'chest', 'jar']) {
      for (let n = 0; n <= 50; n++) {
        w.form = form
        const up = n / 50
        porterPose(w, n, 3, 0.55, up, true)
        const position = w.load.position.clone()
        porterPose(w, n, 3, 0.55, up, false)
        assert.deepEqual(w.load.position, position)
      }
      assert.equal(w.load.position.y < 1.2, head === 'straw' || form === 'jar')
    }
  }
})

test('A wide camera keeps the stalk being picked up and the recovered load visible', () => {
  const game = new Game({ ...newRun(1, 1679), port: 3, ...stall, time: 4 })
  const s = game.s
  const spill = (s.spill = { id: 'carry', ...stall, bend: 0.75 })
  const stalks = spillLoad(game, spill.id, 'cane', stall)
  const root = new Group()
  const art = propArt(root)
  const pieces = () => {
    art.update(game, s, 0.56, true, s.time)
    return root.children.filter((m) => m.visible && m.castShadow).reduce((n, m) => n + m.count, 0)
  }
  assert.equal(pieces(), 0)
  spill.target = stalks[0].item
  assert.equal(pieces(), 1)
  Object.assign(stalks[0], { returned: 2, slot: 0, gone: true })
  spill.target = stalks[1].item
  assert.equal(pieces(), 2)
  delete spill.target
  assert.equal(pieces(), 1)
  delete s.spill
  assert.equal(pieces(), 0)
  art.dispose()
})
