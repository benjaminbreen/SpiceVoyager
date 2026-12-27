import test from 'node:test'
import assert from 'node:assert/strict'
import { portPlan } from '../src/portPlan.js'
import { walkPosition } from '../src/country.js'
import { Game } from '../src/game.js'
import { newRun, bearing, dist, floor } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { habitat, surfaceHeight, postAt } from '../src/habitat.js'
import { loose } from '../src/looseCargo.js'
import { Heap, shapes } from '../src/rigid.js'
import { moored, moorings, takeTender } from '../src/smallboats.js'
import { recover } from '../src/survival.js'
import {
  arms,
  attitude,
  credit,
  damagePlayer,
  dealAtSea,
  depth,
  houses,
  recoverCrew,
  register,
  seaTraffic,
  shipBid,
  standing,
  tenderPapers,
  trafficTick,
} from '../src/shipping.js'

function init(i = 4, init = {}) {
  const a = allPorts[i]
  return new Game({
    ...newRun(1, 1679),
    port: i,
    x: a.x,
    z: a.z,
    y: floor(i, a.x, a.z),
    weighed: true,
    coins: 96,
    ...init,
  })
}
function step(g, n, move = { x: 0, z: 0 }) {
  for (let j = 0; j < n; j++) g.tick(1 / 60, move)
}
const forward = { x: 0, z: 1 }
// A cask only rolls across its length. Struck on the end, it skids and swings round.
const across = (o, yaw) => (o.axis = -yaw)
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)))
function alongside() {
  const g = init(),
    s = g.s,
    b = seaTraffic(s)[0]
  Object.assign(s, { port: -1, x: b.x - 10, z: b.z + 7, foreignSea: 4, y: 0 })
  s.yaw = s.heading = bearing(s, b)
  return { g, s, b }
}
test('Two things that knock together share their momentum and lose energy', () => {
  const at = { y: 40, z: 0, vy: 0, vz: 0, axis: 0, sleep: false }
  const a = { ...at, kind: 'rock', x: 0, vx: 4 },
    b = { ...at, kind: 'rock', x: 1.13, vx: 0 },
    items = [a, b],
    heap = new Heap()
  let met = 0
  const land = {
    height: () => 0,
    blocked: () => false,
    hit() {},
    met: (_, __, v) => (met = Math.max(met, v)),
  }
  for (let k = 0; k < 6; k++) heap.step(items, 1 / 60, land)
  assert.ok(met > 3.9)
  assert.ok(Math.abs(a.vx + b.vx - 4) < 0.03, 'momentum')
  assert.ok(b.vx > a.vx && a.vx > 0 && a.vx ** 2 + b.vx ** 2 < 16)
})
test('Loose goods belong to real markets, homes, stores and groves across twelve ports', () => {
  for (let i = 0; i < 12; i++) {
    const { s } = init(i),
      goods = loose(s),
      env = habitat(i)
    assert.ok(env.sheds.length && env.gardens.length && env.edges.length)
    assert.ok(goods.length > 40 && goods.some((q) => q.source === 'roof'))
    assert.ok(goods.every((q) => q.sleep && !postAt(i, false, q.x, q.z)))
    assert.ok(!s.waters.ships.some((b) => b.id === 'ballast'))
    assert.deepEqual(goods, loose(init(i).s))
    if (i >= 3) {
      s.country = true
      const inland = loose(s)
      assert.notEqual(inland, goods)
      assert.ok(inland.some((q) => q.source === 'outcrop'))
      s.country = false
      assert.equal(loose(s), goods)
    }
  }
})
test('A market or landing cask wakes a resting rock in five independently generated districts', () => {
  for (const i of [0, 3, 4, 5, 6]) {
    const g = init(i),
      s = g.s,
      all = loose(s)
    const rocks = all.filter((q) => q.kind === 'rock')
    const pairs = all
      .filter((q) => q.kind === 'barrel')
      .flatMap((cask) => rocks.map((rock) => ({ cask, rock, d: dist(cask, rock) })))
    const { cask, rock } = pairs.sort((a, b) => a.d - b.d)[0]
    const yaw = bearing(cask, rock),
      start = { ...rock }
    across(cask, yaw)
    // The end of a long cask can catch on a crate it passes. Leave it a clear run.
    for (const q of all)
      if (q !== cask && q !== rock && dist(q, cask) < pairs[0].d && dist(q, rock) < pairs[0].d) q.gone = true
    Object.assign(s, { x: cask.x - 1.6 * Math.sin(yaw), z: cask.z + 1.6 * Math.cos(yaw), yaw, heading: yaw })
    s.y = surfaceHeight(i, s.x, s.z)
    assert.ok(i < 3 || portPlan(i).free(s.x, s.z))
    assert.ok(rock.sleep)
    g.press('f')
    step(g, 17)
    assert.ok(!cask.sleep && rock.sleep)
    const saved = reload(g)
    step(saved, 93)
    assert.ok(saved.s.waters.lastImpact.speed > 3)
    assert.ok(dist(start, loose(saved.s)[all.indexOf(rock)]) > 1)
  }
})
test('A thrown load hits a normal mooring after saving in mid-air', () => {
  for (const i of [9, 4, 6, 1]) {
    const g = init(i),
      s = g.s,
      b = moored(s, i)[0],
      o = loose(s).find((o) => o.source === 'landing'),
      yaw = bearing(o, b)
    Object.assign(s, {
      x: o.x - 0.98 * Math.sin(yaw),
      z: o.z + 0.98 * Math.cos(yaw),
      y: o.y - shapes[o.kind].r,
      yaw,
      heading: yaw,
    })
    assert.equal(g.action?.[1], 'pickLoad')
    g.press('e')
    step(g, 14)
    assert.equal(s.holding, o.kind)
    g.press('e')
    step(g, 8)
    const saved = reload(g)
    step(saved, 58)
    const hit = saved.s.waters.notes[b.id]
    assert.ok(hit.angry && hit.hp < hit.max)
    assert.ok(saved.s.life.records[i] < 0)
  }
})
test('Walking, missing, and hitting have different consequences in the same market', () => {
  for (const i of [3, 4, 10, 11]) {
    const g = init(i),
      s = g.s,
      all = loose(s)
    const a = all.find(
      (q) =>
        q.source === 'market' && q.kind !== 'jar' && all.some((b) => b.kind === 'jar' && dist(q, b) < 2.5),
    )
    const b = all.find((q) => q.kind === 'jar' && dist(q, a) < 2.5)
    const yaw = bearing(a, b)
    across(a, yaw)
    const from = { ...a }
    Object.assign(s, {
      x: a.x - 1.6 * Math.sin(yaw),
      z: a.z + 1.6 * Math.cos(yaw),
      y: 1.36,
      yaw,
      heading: yaw,
    })
    const walk = reload(g)
    s.yaw = s.heading = yaw + Math.PI
    g.press('f')
    step(g, 60)
    assert.ok(a.sleep && !b.gone)
    s.yaw = s.heading = yaw
    g.press('f')
    step(g, 72)
    assert.ok((b.gone || b.cracked) && dist(a, from) > 1)
    step(walk, 32, forward)
    assert.ok(dist(loose(walk.s)[all.indexOf(a)], from) > 0.14)
  }
})
test('A boulder dislodged above the Muscat gardens gains speed on the slope', () => {
  const g = init(6, { country: true }),
    s = g.s
  const h = (x, z) => surfaceHeight(6, x, z, true)
  const b = loose(s)
    .filter((q) => q.kind === 'rock' && q.source === 'outcrop' && portPlan(6, true).free(q.x, q.z + 1.5))
    .sort((a, b) => b.y - a.y)[0]
  const yaw = Math.atan2(h(b.x - 1, b.z) - h(b.x + 1, b.z), h(b.x, b.z + 1) - h(b.x, b.z - 1)),
    start = { ...b }
  Object.assign(s, { x: b.x - 1.6 * Math.sin(yaw), z: b.z + 1.6 * Math.cos(yaw), yaw, heading: yaw })
  s.y = h(s.x, s.z)
  assert.ok(portPlan(6, true).free(s.x, s.z))
  g.press('f')
  let peak = 0
  for (let j = 0; j < 220; j++) {
    step(g, 1)
    peak = Math.max(peak, Math.hypot(b.vx, b.vz))
  }
  assert.ok(peak > 6 && dist(start, b) > 11 && b.y < start.y - 3, JSON.stringify({ peak, start, b }))
})
test('Carry a jar away from the stall and throw it at a walker without any renderer', () => {
  for (const i of [7, 8, 9]) {
    const g = init(i),
      s = g.s
    const walker = portPlan(i).places.find((q) => q.kind === 'walker')
    // Which jars a market sets out depends on the town. Take the one in range.
    const jar = loose(s)
      .filter((q) => q.kind === 'jar' && q.source === 'market')
      .sort((a, b) => dist(a, walker) - dist(b, walker))[0]
    Object.assign(s, { x: jar.x, z: jar.z + 0.93, y: 1.36, yaw: 0, heading: 0 })
    g.press('e')
    assert.equal(s.holding, 'jar')
    step(g, 14)
    step(g, 35, forward)
    s.yaw = bearing(s, walkPosition(walker, s.time + 0.43))
    step(g, 6)
    g.press('e')
    step(g, 45)
    assert.ok(jar.gone)
    assert.equal(s.alarm?.mode, 'called')
    assert.ok(g.fleeing['neighbour-' + walker.id])
  }
})
test('A sprint strike from the beach sinks a boat. A line reaches the survivors', () => {
  for (const [i, id] of [
    [0, 3],
    [1, 3],
    [2, 2],
    [3, 2],
    [9, 0],
    [11, 0],
  ]) {
    const g = init(i),
      s = g.s,
      b = moored(s, i).find((q) => q.id === i + '-' + id)
    const o = loose(s)
      .filter((q) => ['rock', 'barrel'].includes(q.kind) && q.source === 'landing')
      .sort((u, v) => dist(u, b) - dist(v, b))[0]
    const yaw = bearing(o, b)
    across(o, yaw)
    Object.assign(s, { x: o.x - 3.51 * Math.sin(yaw), z: o.z + 3.51 * Math.cos(yaw), yaw, heading: yaw })
    s.y = surfaceHeight(i, s.x, s.z)
    step(g, 14, { ...forward, sprint: true })
    g.press('f')
    step(g, 145)
    assert.ok(s.sunk?.[b.id], b.id)
    // A boulder stops whoever runs at it. Step down to the water with the line.
    step(g, 10, forward)
    assert.equal(g.action?.[1], 'rescueLine')
    g.press('e')
    step(g, 35)
    const saved = reload(g)
    step(saved, 100)
    assert.equal(saved.s.waters.salvage.length, 0)
    assert.equal(saved.s.coins, 100)
    assert.ok(!recoverCrew(saved, 'aid'))
  }
})
test('A strike on a fruiting palm releases its nuts once and they bounce', () => {
  for (const i of [0, 1, 3, 11]) {
    const g = init(i),
      s = g.s,
      all = loose(s),
      fruit = all.find((q) => q.stem),
      p = fruit.stem
    Object.assign(s, { x: p.x, z: p.z + 1.54, yaw: 0, heading: 0, y: surfaceHeight(i, p.x, p.z + 1.54) })
    const height = fruit.y
    g.press('f')
    step(g, 28)
    assert.ok(!fruit.stem && fruit.y < height && fruit.vy < 0)
    const saved = reload(g),
      nut = loose(saved.s)[all.indexOf(fruit)]
    step(saved, 95)
    assert.ok(!nut.stem && nut.y < height - 1)
  }
})
test('Landing roll, fatal drop, frozen game over, save and paid recovery', () => {
  const g = init(4, { x: 0, z: 0, y: 15 })
  const rolled = reload(g)
  step(g, 99)
  // The body lies there a moment before the page comes up.
  assert.ok(g.fallen && !g.s.life.over && !g.s.life.health)
  step(g, 110)
  assert.match(g.s.life.over.cause, /Fell/)
  const frozen = JSON.stringify(g.s)
  g.press('f')
  step(g, 180, forward)
  assert.equal(JSON.stringify(g.s), frozen)
  const s = reload(g).s
  recover(s)
  assert.equal(s.coins, 74)
  assert.equal(s.life.health, 100)
  assert.equal(s.port, 4)
  assert.ok(!s.life.over)
  for (let j = 0; j < 90; j++) {
    if (rolled.s.y < 3.2 && rolled.jumpCount) rolled.press('shift')
    step(rolled, 1)
  }
  assert.ok(rolled.s.life.health > 0 && rolled.s.life.health < 100)
})
test('Diving off the pier reaches open water with a swimmable way back', () => {
  for (let i = 3; i < 12; i++) {
    const g = init(i, { x: 0, z: -20.8, y: 1.38, heading: 0, yaw: 0 })
    g.press(' ')
    step(g, 82, forward)
    assert.ok(g.swimming, 'dive at ' + i)
    const s = g.s
    s.yaw = bearing(s, s.life.wreck.shore)
    step(g, 680, forward)
    assert.equal(g.swimming, false, 'return at ' + i)
    assert.equal(s.ship.hull, 100)
    assert.ok(!s.life.over)
  }
})
test('A breached hull leaves a swimmer. Reach shore and patch the ship or exhaust strength', () => {
  const g = init(4, { port: -1, x: 0, z: -46, foreignSea: 4, y: 0 })
  g.s.ship.hull = 0
  step(g, 1)
  assert.ok(g.swimming)
  const waiting = reload(g)
  step(g, 900, forward)
  assert.equal(g.swimming, false)
  assert.equal(g.s.ship.hull, 36)
  assert.equal(g.s.port, 4)
  step(waiting, 4600)
  assert.match(waiting.s.life.over.cause, /Exhausted/)
})
test('A struck passer-by calls a guard, who stops and waits. Pay him, run, or fight', () => {
  const g = init(0, { x: 4, z: 8.5, y: 1.24, heading: 0, yaw: 0 })
  g.press('f')
  step(g, 22)
  assert.equal(g.s.alarm.mode, 'called')
  const idle = reload(g),
    runner = reload(g)
  const reach = (g) => {
    for (let i = 0; i < 600 && g.s.alarm.mode !== 'halt'; i++) step(g, 1)
    assert.equal(g.s.alarm.mode, 'halt')
  }
  reach(g)
  assert.ok(!g.fight)
  assert.equal(g.action[1], 'fine')
  g.press('e')
  assert.equal(g.s.alarm, null)
  assert.equal(g.s.life.health, 100)
  assert.ok(g.s.coins < 96)
  // He follows somebody who walks away from him.
  reach(runner)
  Object.assign(runner.s, { x: runner.s.alarm.x + 5, z: runner.s.alarm.z })
  step(runner, 3)
  assert.equal(runner.s.alarm.mode, 'pursue')
  assert.ok(!runner.fight)
  // Stand there and it is the same fight as with robbers, on the spot.
  reach(idle)
  const { x, z } = idle.s
  step(idle, 160)
  assert.equal(idle.fight.kind, 'watch')
  assert.equal(idle.fight.foes.length, 1)
  assert.ok(Math.hypot(idle.s.x - x, idle.s.z - z) < 13)
})
test('Traffic is reproducible for each visit and varies across ports, crews, arms and voyages', () => {
  const types = new Set(),
    hulls = new Set(),
    weapons = new Set()
  for (let i = 0; i < 12; i++) {
    const { s } = init(i),
      ships = seaTraffic(s)
    assert.deepEqual(ships, seaTraffic(init(i).s))
    for (const b of ships) {
      assert.ok(b.crew >= 2 && b.home !== b.to && houses[b.home])
      assert.ok(depth(i, b.x, b.z) < -1)
      assert.ok(arms[b.arm])
      if (!b.anchored) {
        types.add(b.kind)
        for (let k = 0; k <= 16; k++) {
          const x = b.from.x + ((b.end.x - b.from.x) * k) / 16
          assert.ok(depth(i, x, b.from.z - 4) < -5 && depth(i, x, b.from.z + 4) < -5, 'safe lane at ' + i)
        }
      }
      weapons.add(b.arm)
    }
    for (const b of moorings(i)) {
      hulls.add(b.type)
      weapons.add(tenderPapers(s, b).arm)
    }
    s.ship.trade.legs++
    assert.notDeepEqual(seaTraffic(s), ships)
  }
  assert.equal(types.size, 6)
  assert.equal(hulls.size, 10)
  assert.equal(weapons.size, 5)
})
test('A crew remembers your dealings with its home port, regardless of your origin', () => {
  const { g, s, b } = alongside()
  const other = (b.home + 1) % houses.length
  assert.equal(standing(s, b.home), 0)
  credit(s, other, 3)
  for (let id = 0; id < 9; id++) {
    s.id = id
    assert.equal(standing(s, b.home), 0)
    assert.equal(standing(s, other), 3)
  }
  s.id = 1
  assert.ok(dealAtSea(g, 'aid'))
  assert.ok(!dealAtSea(g, 'aid'))
  assert.equal(standing(s, b.home), 2)
  assert.equal(standing(s, other), 3)
  // The captain remembers the water, so it takes more ill will than it would from a stranger.
  credit(s, b.home, -9)
  assert.equal(attitude(s, b), 'Hostile')
  assert.ok(!dealAtSea(g, 'stores'))
  assert.ok(dealAtSea(g, 'peace'))
  assert.notEqual(attitude(s, b), 'Hostile')
  assert.equal(standing(reload(g).s, b.home), standing(s, b.home))
})
test('Crew can buy one unbonded lot and sell a finite load of their own', () => {
  const { g, s, b } = alongside()
  s.quay = { lot: { id: (b.cargo + 1) % 12, paid: 13, to: 7 } }
  assert.equal(shipBid(s, b), undefined)
  delete s.quay.lot.to
  const n = shipBid(s, b)
  assert.ok(dealAtSea(g, 'sell'))
  assert.equal(s.coins, 96 + n)
  assert.ok(dealAtSea(g, 'freight'))
  assert.equal(s.quay.lot.id, b.cargo)
  assert.ok(!dealAtSea(g, 'freight'))
})
test('A fired shot takes time to reach the hull, provokes return fire and has a cooldown', () => {
  const { g, s, b } = alongside()
  g.press('c')
  g.press('c')
  assert.equal(s.life.ammo, 8)
  assert.equal(s.waters.shot.length, 1)
  assert.equal(b.hp, b.max)
  step(g, 68)
  assert.equal(b.hp, b.max - arms.swivel.damage)
  assert.equal(attitude(s, b), 'Hostile')
  b.reload = 0.1
  step(g, 90)
  assert.ok(s.ship.hull < 100)
})
test('The first collision is forgiven and the second starts a fight', () => {
  const s = { ...newRun(0, 11), port: -1, x: 0, z: -110, y: 0, foreignSea: 8 }
  const g = new Game(s)
  const b = seaTraffic(s).find((q) => q.hp > 60 && !q.anchored && attitude(s, q) !== 'Hostile')
  const before = standing(s, b.home)
  const ram = () => {
    Object.assign(s, { x: b.x - 3, z: b.z, heading: Math.PI / 2, yaw: Math.PI / 2 })
    Object.assign(g, { speed: 14, boost: 1 })
    register(s).impact = 0
    trafficTick(g, 1 / 60)
  }
  const hull = b.hp
  for (let n = 0; n < 40 && b.hp === hull; n++) ram()
  assert.ok(b.hp < hull, 'the hulls meet')
  assert.ok(!b.angry && standing(s, b.home) === before - 1)
  const left = b.hp
  for (let n = 0; n < 40 && b.hp === left; n++) ram()
  assert.ok(b.hp < left && b.angry)
})
test('Losing a stolen boat removes it from the beach without scuttling the main ship', () => {
  const g = init()
  const b = moorings(4)[0]
  takeTender(g, b)
  const old = JSON.parse(JSON.stringify(g.s))
  delete old.skiff.hull
  assert.ok(new Game(old).s.skiff.hull > 0)
  damagePlayer(g, 100, 'Grounded')
  assert.ok(g.s.sunk[b.id])
  assert.ok(g.swimming)
  assert.equal(g.s.skiff, null)
  assert.equal(g.s.ship.hull, 100)
})

test('Running out of stores at sea ends a normal voyage', () => {
  for (const store of ['water', 'food']) {
    const { g, s } = alongside()
    s.ship[store] = 0
    step(g, 3)
    assert.ok(s.life.over)
    assert.ok(!s.life.wreck)
  }
})

test('A moving rock can sink a moored launch and leave recoverable cargo', () => {
  const g = init(4),
    s = g.s
  step(g, 1)
  const b = moorings(4)[0],
    o = loose(s).find((q) => q.kind === 'rock') ?? loose(s).find((q) => q.kind === 'barrel')
  Object.assign(o, { x: b.x, z: b.z, y: 3, vy: -11, sleep: false })
  step(g, 24)
  assert.ok(s.sunk[b.id])
  assert.ok(!s.waters.ships.some((b) => !b.hp))
  assert.equal(s.waters.salvage.length, 1)
  const point = s.waters.salvage[0]
  Object.assign(s, { port: -1, x: point.x, z: point.z, y: 0, foreignSea: 4 })
  assert.equal(g.action?.[1], 'flotsam')
  assert.ok(recoverCrew(g, 'aid'))
  assert.ok(!recoverCrew(g, 'take'))
})

test('The other nine ports use the same witness, flight and pursuit rules', () => {
  for (let i = 3; i < 12; i++) {
    const q = portPlan(i).places.find((q) => q.kind === 'walker')
    const p = walkPosition(q, 0)
    const g = init(i, { x: p.x, z: p.z + 1.27, y: 1.36, heading: 0, yaw: 0 })
    g.press('f')
    step(g, 25)
    assert.equal(g.s.alarm?.port, i)
    const person = g.fleeing['neighbour-' + q.id]
    assert.ok(person)
    step(g, 60)
    assert.ok(dist(person, p) > 1, 'flee at ' + i)
    step(g, 900)
    assert.ok(g.fight?.kind === 'watch' && g.fight.size >= 3.9, 'fight at ' + i)
  }
})
test('A rolling load can smash a pot in the older market physics scene', () => {
  const g = init(0, { x: 0, z: 8, y: 1.24 })
  step(g, 1)
  const jar = g.street.objects.find((o) => o.kind === 'jar'),
    p = jar.body.position
  const b = loose(g.s).find((o) => o.kind === 'barrel')
  Object.assign(b, { x: p.x - 0.47, z: p.z, y: p.y, vx: 5, sleep: false })
  step(g, 1)
  assert.ok(jar.broken)
})

test('A moving object in a Cannon street can dislodge a sleeping load outside interaction range', () => {
  const g = init(0, { x: 0, z: 8, y: 1.24 })
  step(g, 1)
  const crate = g.street.objects.find((q) => q.kind === 'crate')
  const p = crate.body.position,
    rock = loose(g.s).find((q) => q.kind === 'rock')
  Object.assign(rock, { x: p.x + 0.62, z: p.z, y: p.y })
  crate.body.velocity.x = 7
  crate.body.wakeUp()
  step(g, 1)
  assert.ok(!rock.sleep && Math.abs(rock.vx) > 0.05)
})
