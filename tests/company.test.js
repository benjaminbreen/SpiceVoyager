import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { buy, gate, castOff, advancePassage, landed, schedule } from '../src/trade.js'
import { loadNightBoat } from '../src/landfall.js'
import {
  recoverCrew,
  seaTraffic,
  dealAtSea,
  damageShip,
  attitude,
  fireGun,
  trafficTick,
} from '../src/shipping.js'
import { actors } from '../src/factors.js'
import * as crew from '../src/company.js'
import { makeCounter } from '../server/counter.js'

const game = (port = 8, seed = 1679) =>
  new Game({
    ...newRun(0, seed),
    port,
    ...allPorts[port].market,
    coins: 196,
  })
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)))
function passage(g, to) {
  const s = g.s,
    from = s.port
  Object.assign(s, gate(from), { port: -1, foreignSea: from >= 3 ? from : null })
  s.ship.food = s.ship.water = 100
  assert.ok(castOff(g, to, false))
  assert.ok(advancePassage(g))
  Object.assign(s, allPorts[to].market, { port: to })
  landed(g)
}
function order(s, kind, id = s.port) {
  const j = crew.offers(s, s.company.captains[id]).find((q) => q.kind === kind)
  assert.ok(crew.accept(s, j.id))
  return j
}
test('Thirty persistent traders, the same crossings across a reload and a different fleet for each seed', () => {
  const a = game(),
    b = reload(a),
    f = a.s.company
  assert.equal(f.captains.length, 30)
  assert.equal(new Set(f.captains.map((c) => c.ship)).size, 30)
  assert.notEqual(f.captains[0].ship, game(8, 43).s.company.captains[0].ship)
  for (let j = 1; j <= 55; j++) {
    a.s.ship.day = j
    crew.advanceFleet(a.s)
  }
  b.s.ship.day = 55
  crew.advanceFleet(b.s)
  assert.ok(f.captains.filter((c) => c.trip).length >= 20)
  assert.ok(f.captains.some((c) => c.lastSale))
  assert.deepEqual(f.captains, b.s.company.captains)
  assert.deepEqual(a.s.ship.trade.sales, b.s.ship.trade.sales)
  for (let i = 0; i < 12; i++) assert.ok(crew.captainsAt(a.s, i).length)
})
test('Delivery and report survive a crossing and pay once. A wet bale is refused.', () => {
  const g = game(),
    s = g.s
  const j = order(s, 'freight'),
    n = order(s, 'news')
  assert.ok(buy(s, j.key))
  assert.equal(crew.fulfil(s, n.id, 'news'), false)
  passage(g, j.to)
  const r = reload(g).s
  const before = r.coins
  r.ship.trade.lots[0].wet = true
  assert.equal(crew.fulfil(r, j.id, 'lot'), false)
  r.ship.trade.lots[0].wet = false
  assert.ok(crew.fulfil(r, j.id, 'lot'))
  assert.equal(crew.fulfil(r, j.id, 'lot'), false)
  assert.ok(crew.fulfil(r, n.id, 'news'))
  assert.equal(r.coins, before + j.pay + n.pay)
  assert.equal(r.company.captains[j.by].relation, 4)
  assert.equal(r.company.captains[j.by].intel, n.to)
  assert.ok(r.company.charts[n.to].bid > 0)
  assert.equal(r.company.jobs.length, 0)
})
test('Purchase a spice abroad and return it to the commissioning port', () => {
  const g = game(),
    s = g.s,
    j = order(s, 'freight', 20)
  assert.ok(j.source !== j.from)
  assert.equal(j.source, s.destination)
  passage(g, j.source)
  assert.ok(buy(s, j.key))
  assert.ok(!crew.fulfil(s, j.id, 'lot'))
  passage(g, j.from)
  assert.ok(crew.fulfil(s, j.id, 'lot'))
})
test('Exchange a dated report for a specialist. A captain will not buy the same news twice.', () => {
  const g = game(),
    s = g.s
  const j = order(s, 'mate'),
    n = order(s, 'news')
  passage(g, j.to)
  assert.ok(crew.fulfil(s, j.id, 'news'))
  assert.equal(s.company.crew[0].key, 'mate-8')
  assert.equal(crew.fulfil(s, n.id, 'news'), false)
  assert.ok(!crew.fulfil(s, j.id, 'news'))
})
test('A resident with a ship’s trade can join after supper, keep their profile and rejoin later', () => {
  const berths = {}
  for (const a of Object.values(actors)) {
    const s = game(a.port).s
    const berth = a.key === '8-5' ? 'topman' : crew.berth(a)
    assert.ok(!crew.recruit(s, a.key))
    // A merchant, a dealer or someone with a trade ashore is not for hire.
    if (!berth) {
      assert.equal(crew.localPerson(s, a.key), undefined, a.craft)
      assert.ok(!crew.share(s, a.key), a.craft)
      continue
    }
    assert.equal(crew.localPerson(s, a.key).role, berth)
    berths[a.craft] = berth
    assert.ok(crew.share(s, a.key))
    assert.ok(crew.recruit(s, a.key), a.key)
    const p = s.company.crew[0]
    assert.equal(a.name, p.name)
    p.voyages = 4
    assert.ok(!crew.recruit(s, a.key))
    assert.ok(crew.part(s, a.key))
    assert.ok(crew.recruit(s, a.key))
    assert.equal(s.company.crew[0].voyages, 4)
  }
  assert.equal(berths['river pilot'], 'pilot')
  assert.equal(berths['sewn boat builder'], 'carpenter')
  assert.equal(berths['garrison cook'], 'cook')
  assert.equal(berths['bookkeeper'], 'purser')
  for (const k of ['9-m', '9-5', '1-0', '0-5']) assert.equal(crew.berth(actors[k]), null, actors[k].craft)
})
test('Solo start, two companion berths, no feeding at sea, supplies recovered on arrival', () => {
  const g = game(),
    s = g.s
  assert.equal(crew.wages(s), 0)
  for (const type of ['parrot', 'monkey']) {
    assert.ok(crew.feed(s, type))
    assert.ok(crew.feed(s, type))
  }
  assert.equal(s.ship.food, 92)
  assert.equal(s.company.crew.length, 2)
  assert.ok(!crew.enrol(s, crew.localPerson(s, '8-0')))
  const need = schedule(s, 9, false).food
  passage(g, 9)
  assert.equal(s.ship.food, Math.min(100, 100 - need + 6))
  assert.equal(s.company.crew[1].voyages, 1)
  s.port = -1
  assert.ok(!crew.feed(s, 'parrot'))
  assert.ok(!crew.part(s, 'monkey-8'))
})
test('Kaveri’s testimony opens one berth invitation. Pay is charged once and reaching her destination earns loyalty.', () => {
  const g = game(),
    s = g.s
  assert.ok(!crew.questMate(s))
  assert.ok(loadNightBoat(s, 2))
  assert.ok(!crew.enrol(s, crew.localPerson(s, '8-5')))
  passage(g, 9)
  assert.ok(crew.questMate(s))
  assert.ok(!crew.questMate(s))
  const p = s.company.crew[0],
    pay = crew.wages(s),
    coins = s.coins,
    profit = s.ship.trade.profit
  assert.equal(p.key, '8-5')
  p.wish = 8
  passage(g, 8)
  assert.equal(s.coins, coins - pay)
  assert.equal(s.ship.trade.profit, profit - pay)
  assert.equal(p.wage, pay - 1)
  assert.equal(p.loyalty, 2)
})
test('Missed dates cost trust once and release a marked ship', () => {
  const g = game(),
    s = g.s,
    ships = seaTraffic(s)
  const j = order(s, 'guard')
  assert.ok(ships.some((b) => b.job))
  s.ship.day = j.due
  crew.advanceFleet(s)
  assert.ok(!ships.some((b) => b.job))
  assert.equal(s.company.captains[j.by].relation, -2)
  crew.advanceFleet(s)
  assert.equal(s.company.captains[j.by].relation, -2)
})
test('Cannon shots against a named rival settle an offer, cost the rival’s friendship and persist', () => {
  const g = game(),
    s = g.s,
    ships = seaTraffic(s)
  const j = order(s, 'guard'),
    b = ships.find((b) => b.job)
  assert.equal(b.master, j.target)
  const before = s.coins
  Object.assign(s, { port: -1, foreignSea: 8, x: b.x, z: b.z + 11, yaw: 0, heading: 0, y: 0 })
  fireGun(g)
  for (let k = 0; k < 55; k++) trafficTick(g, 1 / 60)
  assert.equal(s.life.ammo, 8)
  assert.ok(b.withdrawn)
  assert.equal(s.coins, before + j.pay)
  assert.ok(!crew.fulfil(s, j.id, 'break'))
  assert.equal(reload(g).s.company.captains[j.target].relation, -4)
})
test('A ship remembers help, gunfire, peace and the loss of its hull', () => {
  const g = game(),
    s = g.s,
    b = seaTraffic(s)[0]
  const c = s.company.captains[b.master]
  Object.assign(s, { port: -1, foreignSea: 8, x: b.x, z: b.z + 8 })
  assert.ok(dealAtSea(g, 'aid'))
  assert.equal(c.relation, 2)
  damageShip(g, b, 10)
  assert.equal(c.relation, -2)
  assert.equal(attitude(s, b), 'Hostile')
  assert.ok(dealAtSea(g, 'peace'))
  assert.notEqual(attitude(s, b), 'Hostile')
  damageShip(g, b, 150)
  assert.ok(reload(g).s.company.captains[b.master].wreck)
  assert.deepEqual(crew.offers(s, c), [])
})
test('A trusted skipper can leave command, then resume trading if put ashore', () => {
  const s = game().s,
    b = seaTraffic(s)[0],
    c = s.company.captains[b.master]
  assert.ok(!crew.hireCaptain(s, c.id))
  crew.remember(s, c, 4, 'Tow and stores')
  assert.ok(crew.hireCaptain(s, c.id))
  assert.ok(c.retired)
  assert.equal(b.master, undefined)
  assert.ok(crew.part(s, 'master-' + c.id))
  assert.ok(!c.retired)
})
test('Server accepts a small counteroffer and rejects a fabricated payment', async () => {
  const turn = { speech: 'Two more, if dry.', memory: 'Asked for better terms.', trust: 1, raise: 2 }
  const counter = makeCounter({
    env: { OPENAI_API_KEY: 'synthetic' },
    send: async () =>
      Response.json({
        status: 'completed',
        output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(turn) }] }],
      }),
  })
  const res = new EventEmitter()
  res.setHeader = () => {}
  res.end = (text) => {
    res.data = JSON.parse(text)
  }
  const req = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: {
      captain: { master: 8, home: 8, day: 1, person: 'Kamala', available: [], history: [] },
      line: 'Two more?',
    },
  }
  await counter(req, res)
  assert.equal(res.statusCode, 200)
  assert.equal(res.data.turn.raise, 2)
  turn.raise = 2000
  await counter(req, res)
  assert.equal(res.statusCode, 502)
})

test('A rescue opens an invitation in port only if the player did not fire on the wreck', () => {
  for (const attack of [true, false]) {
    const g = game(),
      s = g.s,
      b = seaTraffic(s)[0]
    Object.assign(s, { port: -1, foreignSea: 8, x: b.x, z: b.z + 4 })
    damageShip(g, b, 240, attack)
    assert.ok(recoverCrew(g, 'aid'))
    assert.ok(!crew.hireSurvivor(s))
    s.port = 8
    const r = reload(g).s
    assert.equal(crew.hireSurvivor(r), !attack)
    assert.equal(r.company.crew.length, attack ? 0 : 1)
    assert.ok(!crew.hireSurvivor(r))
  }
})
test('Guard duties include patrols and pirates. A broken promise restores normal traffic.', () => {
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    const s = game(i).s
    const boats = seaTraffic(s)
    const orig = boats.map((q) => q.name)
    const j = order(s, 'guard')
    seen.add(j.foe)
    const target = boats.find((b) => b.job === j.id)
    assert.ok(target)
    if (j.foe === 'raider') assert.equal(target.angry, true)
    if (j.foe === 'patrol') assert.equal(target.kind, 'Patrol pinnace')
    assert.ok(crew.fulfil(s, j.id, 'break'))
    assert.deepEqual(
      boats.map((q) => q.name),
      orig,
    )
  }
  assert.equal(seen.size, 3)
})
test('A captain accepts the requested goods in place of a report, without duplicating the lot', () => {
  const g = game(),
    s = g.s
  const j = order(s, 'mate')
  passage(g, j.to)
  assert.ok(buy(s, j.key))
  assert.ok(crew.fulfil(s, j.id, 'lot'))
  assert.equal(s.ship.trade.lots.length, 0)
  assert.equal(s.company.crew.length, 1)
  assert.ok(!crew.fulfil(s, j.id, 'lot'))
})
test('Imported bids and orders across the calendar exclude every local export, including both Aceh goods', () => {
  for (let i = 0; i < 12; i++) {
    const s = game(i).s
    for (let leg = 0; leg < 32; leg++) {
      s.ship.trade.legs = leg
      crew.visit(s, i)
      assert.ok(s.company.charts[i].bid > 0)
      for (const c of crew.captainsAt(s, i)) {
        for (const order of crew.offers(s, c)) {
          assert.ok(Number.isFinite(order.pay))
          if (order.kind === 'freight' && order.to === i)
            assert.ok(Number.isInteger(order.source) && order.source !== i)
        }
      }
    }
  }
})
