import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { startFight, stance } from '../src/combat.js'
import { newRun } from '../src/world.js'
import { specials } from '../src/specials.js'
import { poses } from '../src/specialPose.js'
import { choose, count, fill, HANDFUL, items, pouchOf, refill } from '../src/pouch.js'
const still = { x: 0, z: 0 }
function match(kind, waves = [[0, 1], [2]], id = 1) {
  const g = new Game(newRun(id, 12))
  g.s.port = 1
  g.s.coins = 60
  startFight(g, { waves })
  // Nobody strikes until the test says so.
  g.fight.next = 99
  choose(g.s, kind)
  if (items[kind].many) pouchOf(g.s).have[kind] = items[kind].many
  return g
}
const step = (g, n, input = still) => {
  for (let i = 0; i < n; i++) g.tick(1 / 60, input)
}
const use = (g, n = 60) => {
  g.press('c')
  step(g, n)
}

test('Each kind has a pose, and words for the page', () => {
  for (const it of Object.values(items)) {
    assert.ok(poses[it.move] && specials[it.move].beats.length)
    assert.ok(
      it.name && it.tag.length < 8 && it.does.endsWith('.') && ['Eaten', 'Chewed', 'Thrown'].includes(it.how),
    )
  }
})
test('Everyone sets out with dates, and an old save has them too', () => {
  const { s } = new Game(newRun(4, 2))
  delete s.pouch
  assert.equal(count(s), 3)
  assert.equal(pouchOf(s).kind, 'dates')
})
test('Dates give back health, and are not wasted on somebody unhurt', () => {
  const g = match('dates'),
    c = g.fight
  use(g)
  assert.equal(count(g.s), 3)
  c.hp = 4
  use(g)
  assert.equal(c.hp, 7)
  assert.equal(count(g.s), 2)
  // A blow while he is eating stops him, and nothing is lost.
  step(g, 40)
  g.press('c')
  step(g, 12)
  assert.equal(g.attack.special, 'bite')
  const e = c.foes[0]
  Object.assign(e, { x: g.s.x, z: g.s.z - 1.2, heading: Math.PI, connected: false, type: 0 })
  g.s.heading = 0
  stance(e, 'strike', 0.354)
  step(g, 14)
  assert.equal(c.hp, 6)
  assert.equal(g.attack, null)
  assert.equal(count(g.s), 2)
})
test('Betel fills the guard and doubles how fast it comes back', () => {
  const g = match('betel'),
    c = g.fight
  c.meter = 0.1
  use(g, 40)
  assert.equal(c.meter, 1)
  step(g, 40)
  c.meter = 0
  step(g, 30)
  assert.ok(c.meter > 0.36 && c.meter < 0.44, c.meter)
})
test('Under opium no blow stops you, and afterwards the guard is slow', () => {
  const g = match('opium'),
    c = g.fight
  use(g, 70)
  assert.ok(c.numb > c.clock)
  g.press('f')
  step(g, 4)
  const e = c.foes[1]
  Object.assign(e, { x: g.s.x, z: g.s.z - 1.2, heading: Math.PI, connected: false, heavy: true })
  g.s.heading = 0
  stance(e, 'strike', 0.354)
  step(g, 13)
  assert.equal(c.hp, 7)
  assert.equal(c.stun, 0)
  assert.ok(g.swing > 0)
  c.clock = c.numb + 1
  g.swing = 0
  g.attack = null
  c.meter = 0
  step(g, 30)
  assert.ok(c.meter < 0.12, c.meter)
})
test('Pepper blinds everyone in front, once', () => {
  const g = match('pepper'),
    c = g.fight
  use(g, 30)
  assert.deepEqual(
    c.foes.map((e) => e.mode),
    ['blind', 'blind'],
  )
  assert.equal(count(g.s), 2)
})
test('Silver is paid for with silver. A leader is not tempted, and a blow brings a man back to it', () => {
  const g = match('silver'),
    c = g.fight
  use(g, 30)
  assert.equal(g.s.coins, 60 - HANDFUL)
  assert.deepEqual(
    c.foes.map((e) => e.mode),
    ['stoop', 'stoop'],
  )
  const e = c.foes[0]
  step(g, 25)
  Object.assign(g.s, { x: e.x, z: e.z + 1.2, heading: 0, yaw: 0 })
  g.press('f')
  step(g, 18)
  assert.equal(e.mode, 'stagger')
  const boss = match('silver', [[2]])
  use(boss, 30)
  assert.equal(boss.fight.foes[0].mode, 'circle')
  boss.s.coins = 4
  assert.equal(count(boss.s), 0)
  step(boss, 60)
  use(boss, 10)
  assert.equal(boss.attack, null)
})
test('A powder pot throws down everyone near where it lands, and may end the fight', () => {
  const g = match('pot'),
    c = g.fight
  const hp = c.foes.map((e) => e.hp)
  use(g, 30)
  assert.ok(g.lob)
  step(g, 40)
  assert.equal(g.lob, null)
  assert.ok(c.foes[0].hp <= hp[0] - 3)
  assert.equal(c.foes[0].mode, 'aloft')
  const last = match('pot', [[0]])
  last.fight.foes[0].hp = 1
  use(last, 25)
  // He is mid-swing when it goes off, with nobody left to aim at.
  last.press('f')
  step(last, 80)
  assert.equal(last.fight.result, 'win')
})
test('A pouch is filled from your own cargo for nothing, or for silver in a port', () => {
  const g = match('dates')
  const { s } = g
  g.fight = null
  pouchOf(s).have = {}
  s.coins = 10
  assert.deepEqual(refill(s, 'pepper'), { cost: 3 })
  s.ship.trade.lots = [{ key: 7, cost: 56, from: 1 }]
  assert.deepEqual(refill(s, 'pepper'), { cost: 0 })
  assert.ok(fill(s, 'pepper'))
  assert.equal(count(s, 'pepper'), 3)
  assert.equal(s.coins, 10)
  assert.equal(s.ship.trade.lots.length, 1)
  assert.equal(fill(s, 'pepper'), false)
  assert.ok(fill(s, 'pot'))
  assert.equal(s.coins, 2)
  assert.match(refill(s, 'opium').why, /4 silver short/)
  // Another merchant's goods are not yours to open.
  s.ship.trade.lots[0].hire = true
  pouchOf(s).have.pepper = 0
  assert.equal(refill(s, 'pepper').cost, 3)
  s.port = -1
  assert.ok(refill(s, 'pepper').why)
  assert.equal(fill(s, 'pepper'), false)
  assert.equal(choose(s, 'nonsense'), false)
})
