import test from 'node:test'
import assert from 'node:assert/strict'
import { buy, invoice, goodsForSale, returnLot, sellLots } from '../src/trade.js'
import { Game } from '../src/game.js'
import { dist, floor, newRun, ports, walkable } from '../src/world.js'
import {
  approachDesk,
  caveLayout,
  chooseRoom,
  counteroffer,
  clearance,
  descend,
  followClue,
  jobsFor,
  mouth,
  nearRoom,
  packingOffer,
  questTarget,
  seals,
  surface,
  trials,
  winTrial,
} from '../src/caves.js'

const idle = { x: 0, z: 0 }
const reload = (g) => new Game(JSON.parse(JSON.stringify(g.s)), g.emit)

function enter(port, emit) {
  const approach = approachDesk(port)
  assert.ok(walkable(port, approach.x, approach.z, 2))
  const { x, z } = mouth(port)
  const y = floor(port, x, z)
  assert.ok(walkable(port, x, z, y))
  const g = new Game({ ...newRun(1, 1), port, x, y, z }, emit)
  assert.equal(g.action?.[1], 'descend')
  g.press('e')
  assert.equal(g.cavern.port, port)
  assert.equal(g.street, null)
  return g
}

function visit(g, id) {
  const { x, z } = g.cavern.rooms[id]
  Object.assign(g.s.below, { x, z: z + 2.5 })
  g.tick(1 / 60, idle)
  assert.equal(g.action?.[2], id)
  g.press('e')
}

test('Generated chambers connect through open tunnels and have repeatable jobs', () => {
  for (const port of ports.keys()) {
    const shapes = new Set()
    for (let seed = 1; seed <= 40; seed++) {
      const layout = caveLayout(seed, port)
      const { rooms, edges, vault } = layout
      assert.deepEqual(caveLayout(seed, port), layout)
      assert.ok(rooms.length >= 10 && rooms.length <= 12)
      assert.equal(new Set(rooms.map((r) => r.name)).size, rooms.length)
      assert.equal(rooms[0].kind, 'entry')
      assert.equal(rooms[vault].kind, 'vault')
      assert.equal(rooms[vault].depth, Math.max(...rooms.map((r) => r.depth)))
      for (const kind of trials) assert.equal(rooms.filter((r) => r.kind === kind).length, 1)
      shapes.add(
        rooms
          .map((r) => r.u + ',' + r.v)
          .sort()
          .join('|'),
      )
      const reached = new Set([0])
      for (const i of reached)
        for (const j of rooms[i].links) {
          assert.ok(rooms[j].links.includes(i))
          assert.ok(edges.some(({ a, b }) => (a === i && b === j) || (a === j && b === i)))
          reached.add(j)
        }
      assert.equal(reached.size, rooms.length)
      assert.ok(edges.length >= rooms.length, 'expected a loop between branches')
      for (const { a, b } of edges) {
        const from = rooms[a],
          to = rooms[b]
        for (let n = 0; n <= 12; n++) {
          const x = from.x + ((to.x - from.x) * n) / 12
          const z = from.z + ((to.z - from.z) * n) / 12
          assert.ok(clearance(layout, x, z) >= 3)
        }
      }
      const jobs = jobsFor(layout)
      assert.deepEqual(jobsFor(layout), jobs)
      assert.equal(jobs.length, 3)
      for (const { route, actions } of jobs) {
        assert.equal(actions.length, route.length)
        assert.equal(new Set(route).size, route.length)
        assert.ok(route.every((id) => reached.has(id)))
      }
    }
    assert.ok(shapes.size > 1)
  }
})

test('Every shore entrance preserves the exterior location and progress through a reload', () => {
  for (const port of ports.keys()) {
    const events = []
    const g = enter(port, (k) => events.push(k))
    const locker = g.cavern.jobs[0].route[0]
    visit(g, locker)
    assert.equal(questTarget(g), 0)
    const saved = reload(g)
    assert.deepEqual(saved.s.below, g.s.below)
    assert.deepEqual(saved.cavern, g.cavern)
    assert.deepEqual(saved.progress, g.progress)
    assert.equal(saved.progress, saved.s.caves[port])
    saved.press('r')
    assert.equal(events.at(-1), 'caveExit')
    surface(saved)
    assert.equal(saved.s.below, undefined)
    assert.equal(dist(saved.s, mouth(port)), 0)
    saved.press('e')
    assert.ok(saved.progress.seen.includes(locker))
    assert.ok(saved.progress.solved.includes(locker))
    assert.equal(questTarget(saved), 0)
    assert.ok(events.includes('save'))
  }
})

test('Q walks around the installations, visits every chamber and returns to the entrance', () => {
  const g = enter(0)
  const { rooms, jobs } = g.cavern
  g.s.below.x = 0
  // Start on the exact centerline. Paths through the entry and the fork tie here.
  const [pool, goal] = jobs[1].route
  for (const id of new Set([pool, goal, ...rooms.slice(1).map((r) => r.id), 0])) {
    const room = rooms[id]
    chooseRoom(g, room.id)
    g.press('q')
    for (let i = 0; g.guided && i < 60 * 45; i++) {
      g.tick(1 / 60, idle)
      const p = g.s.below
      assert.ok(clearance(g.cavern, p.x, p.z) >= 0.65)
      assert.ok(rooms.every((r) => dist(p, r) >= 1.52))
    }
    assert.equal(g.guided, false, room.name)
    assert.equal(nearRoom(g)?.id, room.id)
    if (id === pool) g.press('e')
    if (id === goal) {
      assert.ok(g.progress.timeLeft > 0)
      g.press('e')
      assert.equal(g.progress.stages[1], 2)
    }
  }
  assert.equal(new Set(g.progress.seen).size, rooms.length)
  chooseRoom(g, 1)
  g.press('q')
  g.tick(1 / 60, { x: 1, z: 0 })
  assert.equal(g.guided, false)
})

test('Dispatches survive reload and can be collected again after missing a boat or leaving', () => {
  const g = enter(1)
  const {
    route: [pool, goal],
    limit,
  } = g.cavern.jobs[1]
  g.s.ship.water = 1
  g.s.ship.gear.tank = true
  visit(g, pool)
  assert.equal(g.s.ship.water, 150)
  assert.equal(questTarget(g), goal)
  g.tick(1, idle)
  const saved = reload(g)
  assert.equal(saved.progress.timeLeft, limit - 1)
  saved.tick(limit, idle)
  assert.equal(saved.progress.stages[1], 0)
  assert.equal(saved.s.coins, 0)
  assert.equal(questTarget(saved), pool)
  visit(saved, pool)
  assert.equal(saved.progress.timeLeft, limit)
  surface(saved)
  saved.press('e')
  assert.equal(saved.progress.stages[1], 0)
  assert.equal(saved.progress.timeLeft, undefined)
  visit(saved, pool)
  visit(saved, goal)
  assert.equal(saved.progress.stages[1], 2)
  assert.equal(saved.progress.timeLeft, undefined)
})

test('All three requests pay once, including shared stops and different accounts at each port', () => {
  const variants = new Set()
  for (const port of ports.keys()) {
    const paid = []
    const g = enter(port, (k, i) => {
      if (k === 'jobDone') paid.push(i)
    })
    const { jobs, rooms } = g.cavern
    variants.add(jobs[2].title)
    for (const [i, job] of jobs.entries()) {
      for (let step = g.progress.stages[i]; step < job.route.length; step++) {
        chooseRoom(g, job.route[step], i)
        visit(g, questTarget(g))
        if (i === 2 && step === 2) {
          assert.equal(counteroffer(g, job.wrong[0]), false)
          assert.equal(g.progress.stages[i], 2)
          assert.equal(counteroffer(g, job.answer), true)
          assert.equal(counteroffer(g, job.answer), false)
        }
        assert.equal(g.progress.stages[i], step + 1)
      }
      visit(g, job.route.at(-1))
    }
    assert.deepEqual(paid.sort(), [0, 1, 2])
    const finds = g.progress.solved.filter((id) => ['cache', 'relic'].includes(rooms[id].kind))
    const total = jobs.reduce((sum, job) => sum + job.pay, 0) + 8 * finds.length
    assert.equal(g.s.coins, total)
    assert.equal(g.s.earned, total)
    assert.equal(seals(g), 0)
  }
  assert.equal(variants.size, 3)
})

test('Each commission needs three assignments and issues one freight order', () => {
  const events = []
  let g = enter(2, (k, id) => events.push([k, id]))
  for (let level = 0; level < 2; level++) {
    const { rooms, vault, seed } = g.cavern
    assert.equal(g.progress.level, level)
    assert.equal(descend(g, true), false)
    assert.equal(winTrial(g, vault), false)
    const balance = g.s.coins
    for (const r of rooms.filter((r) => trials.includes(r.kind))) {
      visit(g, vault)
      assert.ok(!g.progress.open)
      visit(g, r.id)
      assert.deepEqual(events.at(-1), ['trialCave', r.id])
      assert.ok(winTrial(g, r.id))
      assert.equal(winTrial(g, r.id), false)
    }
    assert.equal(seals(g), 3)
    assert.equal(g.s.coins, balance + 45)
    visit(g, vault)
    assert.ok(g.progress.open)
    assert.ok(g.progress.solved.includes(vault))
    g = reload(g)
    visit(g, vault)
    assert.equal(events.at(-1)[0], 'caveDepth')
    assert.equal(g.s.coins, balance + 45 + 80)
    assert.equal(g.s.ship.trade.warrants[2], level + 1)
    assert.ok(descend(g, true))
    assert.notEqual(g.cavern.seed, seed)
    assert.deepEqual(g.progress.seen, [0])
    assert.deepEqual(g.progress.solved, [])
    assert.deepEqual(g.progress.stages, [0, 0, 0])
    assert.equal(g.s.ship.trade.warrants[2], level + 1)
  }
})

test('A second message offers a persistent detour and three paid requests earn a pilot', () => {
  let g = enter(0)
  const initial = g.cavern.jobs[0]
  visit(g, initial.route[0])
  followClue(g)
  assert.equal(questTarget(g), initial.marker)
  g = reload(g)
  assert.equal(g.cavern.jobs[0].pay, initial.pay + initial.bonus)
  assert.equal(questTarget(g), initial.marker)
  assert.ok(!g.s.ship.trade.guide[0])
  for (const [i, job] of g.cavern.jobs.entries()) {
    for (const id of job.route.slice(g.progress.stages[i])) {
      chooseRoom(g, id, i)
      visit(g, id)
      if (i === 2 && id === job.route.at(-1)) counteroffer(g, job.answer)
    }
  }
  assert.ok(g.foundPilot)
  g = reload(g)
  assert.ok(g.s.ship.trade.guide[0])
  surface(g)
  descend(g)
  assert.ok(g.s.ship.trade.guide[0])
  assert.deepEqual(g.progress.stages, [3, 2, 3])
})

test('Every clerk offers three distinct amounts and accepts the arithmetic on the papers', () => {
  for (const port of ports.keys()) {
    const positions = new Set()
    for (let seed = 1; seed <= 90; seed++) {
      const district = caveLayout(seed, port)
      const job = jobsFor(district)[2]
      const [a, b] = job.papers.map(([, text]) => text.match(/\d+/g).map(Number))
      let expected
      if (port === 0) expected = (a[0] - a[1]) * b[0]
      if (port === 1)
        expected = Math.ceil((a[1] - a[0] * b[0]) / (job.papers[1][1].includes('two measures') ? 2 : 1))
      if (port === 2) expected = (a[0] + b[1]) * a[1]
      assert.equal(job.answer, expected)
      assert.equal(new Set(job.offers).size, 3)
      assert.ok(job.offers.includes(expected))
      positions.add(job.offers.indexOf(expected))
    }
    assert.equal(positions.size, 3)
  }
})

test('Orders travel to the market, survive returns and settle with the next freight sale', () => {
  for (const port of ports.keys()) {
    const g = enter(port),
      s = g.s
    for (const r of g.cavern.rooms.filter((r) => trials.includes(r.kind))) winTrial(g, r.id)
    visit(g, g.cavern.vault)
    surface(g)
    Object.assign(s, ports[port].market)
    const before = s.coins,
      key = port + 6,
      next = (port + 1) % 3
    assert.equal(buy(s, 6 + next), false)
    assert.ok(buy(s, key))
    assert.equal(s.coins, before)
    assert.ok(!buy(s, key))
    assert.ok(returnLot(s))
    assert.equal(s.coins, before)
    assert.ok(buy(s, key))
    const saved = reload(g).s
    const deal = invoice(saved, next)
    assert.equal(deal.debt, goodsForSale[key][1])
    assert.equal(deal.cash, deal.profit)
    assert.ok(deal.cash > 0)
    Object.assign(saved, ports[next].market, { port: next })
    assert.ok(sellLots(saved))
    assert.equal(saved.coins, before + deal.cash)
    assert.ok(!sellLots(saved))
    assert.equal(saved.ship.trade.warrants[port], 0)
  }
})

test('Earlier saves keep paid work, coins and position, and convert the ray only once', () => {
  const g = enter(1)
  const p = g.progress
  delete p.edition
  g.s.starRay = true
  p.stages = [2, 2, 3]
  p.solved = [1]
  g.s.coins = 102
  const loaded = reload(g)
  assert.deepEqual(loaded.s.below, g.s.below)
  assert.equal(loaded.s.coins, 102)
  assert.equal(seals(loaded), 1)
  assert.equal(loaded.s.starRay, undefined)
  assert.equal(loaded.s.ship.trade.guide[1], true)
  delete loaded.s.ship.trade.guide[1]
  assert.equal(reload(loaded).s.ship.trade.guide[1], undefined)
})

test('Inspecting a disputed bill at a shared desk leaves the courier route alone', () => {
  const g = enter(0)
  const job = g.cavern.jobs[2]
  for (const id of job.route.slice(0, 2)) {
    chooseRoom(g, id, 2)
    visit(g, id)
    assert.equal(g.progress.timeLeft, undefined)
    assert.equal(g.progress.stages[1], 0)
  }
  assert.equal(questTarget(g), job.route[2])
})

test('Packing pay can be negotiated once, with a persistent counter and no risk to freight', () => {
  const g = enter(1)
  const { talk, rooms, vault } = g.cavern
  assert.equal(packingOffer(g, talk.opening), false)
  for (const r of rooms.filter((r) => trials.includes(r.kind))) winTrial(g, r.id)
  visit(g, vault)
  const high = reload(g),
    low = reload(g)
  const balance = g.s.coins
  assert.equal(packingOffer(low, talk.opening), true)
  assert.equal(low.s.coins, balance + talk.opening)
  assert.equal(packingOffer(low, talk.opening), false)
  assert.equal(packingOffer(high, 1000), false)
  assert.equal(packingOffer(high, talk.quotes.at(-1)), true)
  const saved = reload(high)
  const { counter, paid, final } = saved.progress.bargain
  if (counter != null) {
    const bold = reload(saved)
    assert.equal(packingOffer(bold, final), true)
    assert.equal(bold.s.coins, balance + (final <= talk.ceiling ? final : 0))
    assert.equal(packingOffer(saved, counter), true)
    assert.equal(saved.s.coins, balance + counter)
  } else assert.equal(saved.s.coins, balance + paid)
  assert.equal(packingOffer(saved, talk.opening), false)
  assert.equal(saved.s.ship.trade.warrants[1], 1)
})
