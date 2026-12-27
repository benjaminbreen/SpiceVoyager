import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Game } from '../src/game.js'
import { bearing, newRun, people } from '../src/world.js'
import { measures, toolMark, toolOf, tools } from '../src/tools.js'
import { holding } from '../src/heldArt.js'
import { sweep, strikeTime } from '../src/action.js'
import { startFight } from '../src/combat.js'
import { fightPilot } from './fightPilot.js'
import * as gifts from '../src/gifts.js'
import { dutyOn } from '../src/customs.js'
import { rankIn, trusted } from '../src/goodname.js'
import { credit, hookReach } from '../src/shipping.js'
import { priceAt } from '../src/commerce.js'
import { draft } from '../src/hold.js'
import { schedule, commissionLot, sellLots } from '../src/trade.js'
import { finishLanding } from '../src/landfall.js'
import { newSight } from '../src/starSight.js'
import { seaDecision } from '../src/freightBook.js'
import { merchantPage } from '../src/merchantBook.js'
import { officerOf } from '../src/cast.js'
import { start } from './script.js'

const who = (name) => people.findIndex((p) => p.name.includes(name))
const ashore = (name, port, coins = 96) => {
  const g = start(port, coins)
  g.s.id = who(name)
  return g
}

test('Nine travelers each carry something different, and each says what it is for', () => {
  assert.equal(people.length, 9)
  assert.deepEqual(people.map((p) => p.tool).sort(), Object.keys(tools).sort())
  for (const p of people) {
    for (const k of ['role', 'origin', 'story', 'perk', 'coat', 'sash', 'skin', 'hair'])
      assert.ok(p[k], p.name + ' ' + k)
    const t = tools[p.tool]
    assert.match(t.use, /\.$/)
    assert.match(toolMark(p.tool), /<path d="M/)
    for (const [, n] of measures(t)) assert.ok(n >= 1 && n <= 5)
  }
})

test('Each thing is drawn as long as the rules say it reaches', () => {
  for (const [kind, t] of Object.entries(tools)) {
    const hand = new T.Group(),
      g = holding(hand, kind)
    g.position.set(0, 0, 0)
    g.updateMatrixWorld(true)
    const top = new T.Box3().setFromObject(g).max.y + t.choke
    assert.ok(Math.abs(top - t.reach) < 0.09, `${kind} is drawn ${top.toFixed(2)} and reaches ${t.reach}`)
    const q = sweep(1, 0.46, null, t)
    assert.ok(Math.abs(Math.hypot(q.tx - q.x, q.ty - q.y, q.tz - q.z) - t.reach) < 1e-6)
  }
})

test('The boathook keeps the ordinary swing, and cuts with the curved sword gather speed', () => {
  assert.equal(strikeTime(tools.boathook, 3), strikeTime(tools.boathook, 1))
  const [a, b, c] = [1, 2, 3].map((n) => strikeTime(tools.sabre, n))
  assert.ok(a > b && b > c)
})

const bout = (name, waves) => {
  const g = new Game(newRun(who(name), 12))
  g.s.port = 0
  startFight(g, { waves })
  return g
}
const run = (g, done, pilot, most = 3600) => {
  for (let i = 0; i < most && !done(); i++) g.tick(1 / 60, pilot(g))
  assert.ok(done())
}
const still = () => ({ x: 0, z: 0 })

test('Every traveler can win a fight by watching for the blow', () => {
  for (const p of people) {
    const g = bout(p.name, [[0], [1, 0], [2, 1]])
    run(g, () => g.fight.result, fightPilot, 9000)
    assert.equal(g.fight.result, 'win', p.name)
  }
})

test('A dagger passes a raised shield that stops a boathook', () => {
  const blow = (name) => {
    const g = bout(name, [[1]]),
      e = g.fight.target
    for (let i = 0; i < 60; i++) g.tick(1 / 60, still())
    g.swing = g.chain = 0
    g.fight.chainUntil = 0
    // One ordinary blow, from close by, at a guard who is only watching.
    for (let i = 0; i < 60; i++) {
      Object.assign(e, { mode: 'circle', timer: 1, x: g.s.x, z: g.s.z - 0.95, heading: 0 })
      e.heading = bearing(e, g.s)
      g.s.heading = bearing(g.s, e)
      if (i === 2) g.press('f')
      g.tick(1 / 60, still())
    }
    return e.hp < e.spec.hp
  }
  assert.equal(blow('Kit'), false)
  assert.equal(blow('Ghafur'), true)
})

test('The boathook reaches farther into the sea, and the spear feeds the crew', () => {
  const [kit, bakari, dewi] = ['Kit', 'Bakari', 'Dewi'].map((n) => ashore(n, 3).s)
  assert.equal(hookReach(kit), 2 * hookReach(dewi))
  assert.ok(schedule(bakari, 6, false).food < schedule(dewi, 6, false).food)
  assert.equal(toolOf(dewi).row, 1.2)
})

test('Bowrey sells for more where Malay is spoken, and only there', () => {
  const [him, her] = ['Bowrey', 'Dewi'].map((n) => ashore(n, 9).s)
  for (const [to, more] of [
    [9, 1.15],
    [10, 1.15],
    [11, 1.15],
    [4, 1],
  ]) {
    const [a, b] = [him, her].map((s) => priceAt(s, 14, to, 200))
    assert.ok(Math.abs(a / b - more) < 0.03, `${to}: ${a} and ${b}`)
  }
})

test('A present from Phaulkon cuts the duty to a quarter for one call', () => {
  const { s } = ashore('Phaulkon', 6)
  const before = dutyOn(s, 400)
  assert.ok(gifts.please(s))
  assert.equal(s.coins, 96 - gifts.presentCost)
  assert.ok(Math.abs(dutyOn(s, 400) - before / 4) <= 1)
  assert.equal(gifts.please(s), false)
  s.ship.trade.legs += 2
  assert.equal(gifts.pleased(s), false)
  assert.equal(gifts.please(ashore('Kit', 6).s), false)
  // The offer is on the merchant's page when there is duty to pay.
  for (let id = 41; id < 44; id++) s.ship.trade.lots.push({ key: 17, cost: 60, from: 9, owed: 0, id })
  assert.match(merchantPage(s)[2], new RegExp('A present for ' + officerOf(6).name))
})

test('Manucci has one patient in each call, and sees to a fever at sea', () => {
  const { s } = ashore('Manucci', 5)
  const p = gifts.patient(s)
  assert.ok(p && p.kind !== 'officer' && p.port === 5)
  assert.match(merchantPage(s)[2], new RegExp(p.name + ' is ill'))
  const fee = gifts.physicFee(s)
  assert.equal(gifts.treat(s), fee)
  assert.equal(s.coins, 96 + fee)
  assert.equal(gifts.treat(s), 0)
  assert.equal(gifts.patient(ashore('Dewi', 5).s), null)
  assert.match(seaDecision({ risk: 1 }, s), /Treat them yourself/)
  assert.doesNotMatch(seaDecision({ risk: 2 }, s), /Treat them yourself/)
  assert.doesNotMatch(seaDecision({ risk: 1 }, ashore('Kit', 5).s), /Treat them yourself/)
})

test('Khoja Murad is trusted where he lands, until he wrongs the port', () => {
  const { s } = ashore('Murad', 7)
  assert.ok(trusted(s, 7, 3))
  credit(s, 7, -2)
  // Standing holds for the call, so the wrong tells the next time.
  assert.ok(rankIn(s, 7) < 3)
  assert.ok(rankIn(ashore('Kit', 7).s, 7) < 3)
})

test('Abdul Ghafur can load a second freight parcel and is paid only on delivery', () => {
  for (const who of ['Kit', 'Ghafur']) {
    const { s } = ashore(who, 4)
    // Use the regular Mombasa–Muscat order. Other routes depend on demand.
    const before = s.coins
    assert.equal(schedule(s, 6, false).profit, 0)
    assert.ok(commissionLot(s, 6))
    assert.equal(draft(s), 3.5)
    assert.equal(commissionLot(s, 6, 'extra'), who === 'Ghafur')
    assert.equal(commissionLot(s, 6, 'extra'), false)
    assert.equal(s.coins, before)
    if (who === 'Kit') continue
    assert.equal(s.ship.trade.lots.length, 2)
    assert.equal(draft(s), 5)
    const dest = ashore(who, 6).s
    Object.assign(s, { port: 6, x: dest.x, z: dest.z })
    assert.ok(sellLots(s))
    assert.equal(s.coins - before, 28)
    assert.ok(!sellLots(s))
  }
  // Older saves at sea keep their promised payment.
  const g = ashore('Ghafur', 9),
    t = g.s.ship.trade,
    coins = g.s.coins,
    profit = t.profit
  finishLanding(g, { to: 9, from: 4, carriage: 12, off: [] })
  assert.equal(g.s.coins, coins + 12)
  assert.equal(t.profit, profit + 12)
})

test('Bakari saves a day and holds a steadier board', () => {
  const [him, her] = ['Bakari', 'Inês'].map((n) => ashore(n, 4).s)
  assert.equal(schedule(him, 9, false).days, schedule(her, 9, false).days - 1)
  assert.ok(newSight({ to: 9 }, false, true).still < newSight({ to: 9 }).still)
})
