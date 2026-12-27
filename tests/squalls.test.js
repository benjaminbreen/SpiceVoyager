import test from 'node:test'
import assert from 'node:assert/strict'
import { company } from '../src/company.js'
import { newRun, squall, windAngle, windForce, gustFront, surfing, wrap } from '../src/world.js'
import {
  squalls,
  influence,
  weather,
  sighting,
  lightning,
  quarter,
  track,
  prevailing,
  spell,
  SPEED,
} from '../src/squalls.js'
import { Game } from '../src/game.js'
import { duties, giveOrder, orderList, orderOn } from '../src/orders.js'
import { heelLoad, STIFF } from '../src/passage.js'
import { swimStrength, effort, wreck } from '../src/survival.js'
import { underSquall } from './squall-helper.js'

const at = (s, c, ahead, side = 0) =>
  Object.assign(s, { x: c.x + c.ux * ahead - c.uz * side, z: c.z + c.uz * ahead + c.ux * side })

test('The same seed and clock give the same sky, and cells keep their track', () => {
  const a = newRun(0, 41),
    b = newRun(0, 41)
  Object.assign(a, { port: -1, time: 90 })
  Object.assign(b, { port: -1, time: 90 })
  assert.deepEqual(
    squalls(a).map((c) => [c.id, c.x, c.z, c.e]),
    squalls(b).map((c) => [c.id, c.x, c.z, c.e]),
  )
  const c = underSquall(a)
  const before = { x: c.x, z: c.z }
  a.time += 1
  const later = squalls(a).find((q) => q.id === c.id)
  assert.ok(Math.abs(Math.hypot(later.x - before.x, later.z - before.z) - SPEED) < 1e-6)
  // About thirty degrees to the right of the wind's own heading.
  const veer = wrap(track(a) - a.wind)
  assert.ok(veer > 0.35 && veer < 0.7)
})

test('Rain falls under the cloud, the front runs ahead of it and the lee is slack', () => {
  const s = newRun(0, 41)
  Object.assign(s, { port: -1, time: 210 })
  const c = underSquall(s)
  assert.equal(squall(s), 1)
  // One and a half radii ahead: dry, with the strongest wind of the squall.
  at(s, c, c.r * 1.5)
  assert.equal(squall(s), 0)
  assert.ok(gustFront(s) > 0.55)
  assert.ok(windForce(s) > 1.5)
  // The gust blows the way the cloud is going, whatever the breeze was doing.
  assert.ok(Math.cos(windAngle(s) - track(s)) > 0.75)
  s.heading = track(s)
  assert.ok(surfing(s))
  s.heading = track(s) + Math.PI
  assert.ok(!surfing(s))
  // The same distance behind: no rain, no front, and less wind than normal.
  at(s, c, -c.r * 1.7)
  assert.equal(squall(s), 0)
  assert.ok(gustFront(s) < 0.2)
  assert.ok(weather(s).lull > 0.6)
  assert.ok(windForce(s) < 0.6)
  // Well clear of every cell the wind is that of the day's weather and no more.
  const quiet = Object.assign(newRun(0, 41), { port: -1, time: 90, x: 1e5, z: 1e5 })
  assert.ok(squalls(quiet).every((q) => !influence(q, quiet.x, quiet.z)))
  assert.ok(Math.abs(windForce(quiet) - spell(quiet).wind) < 1e-9)
  assert.ok(Math.abs(wrap(windAngle(quiet) - prevailing(quiet))) < 1e-9)
})

test('Rain is local: most of the sea is dry at any moment, and a cell is usually in sight', () => {
  const s = Object.assign(newRun(2, 9), { port: -1, x: 40, z: -900 })
  let wet = 0,
    seen = 0,
    n = 0
  for (let t = 0; t < 900; t += 1.5) {
    s.time = t
    n++
    if (squall(s) > 0.24) wet++
    if (squalls(s).some((c) => c.d < 400 && c.e > 0.5)) seen++
  }
  assert.ok(wet / n < 0.08, 'rain share ' + wet / n)
  assert.ok(seen / n > 0.5, 'in sight ' + seen / n)
})

test('A ship carried over by a squall is laid over on the beam but not when reefed', () => {
  function meet(mode) {
    const g = new Game(newRun(0, 41)),
      s = g.s
    Object.assign(s, { port: -1, time: 90, foreignSea: null })
    const c = underSquall(s)
    // Three radii ahead of the rain, beam on to the cell's track.
    at(s, c, c.r * 3)
    s.heading = track(s) + Math.PI / 2
    s.ship.mode = mode
    g.speed = 9
    const notes = []
    g.emit = (k, v) => k === 'call' && notes.push(v.text)
    for (let i = 0; i < 60 * 9 && !g.squall?.down; i++) {
      // Hold station across the track so the front runs over the ship.
      const x = s.x,
        z = s.z
      g.tick(1 / 60, { x: 0, z: 0 })
      Object.assign(s, { x, z, heading: track(s) + Math.PI / 2 })
      g.speed = 9
    }
    return notes
  }
  assert.ok(meet(0).some((t) => t.startsWith('Laid over')))
  assert.ok(!meet(1).some((t) => t.startsWith('Laid over')))
})

test('The lookout names the quarter in period terms, and thunder lags by the range', () => {
  assert.equal(quarter(0.05), 'dead ahead')
  assert.equal(quarter(-0.7), 'on the larboard bow')
  assert.equal(quarter(1.5), 'on the starboard beam')
  assert.equal(quarter(-2.4), 'on the larboard quarter')
  assert.equal(quarter(3.1), 'right astern')
  const s = Object.assign(newRun(0, 41), { port: -1, time: 90, heading: 0 })
  const c = underSquall(s)
  at(s, c, 0, 140)
  const seen = sighting(s, 0)
  assert.equal(seen.cell.id, c.id)
  assert.ok(Math.abs(seen.range - (140 - c.r)) < 1e-6)
  let bolt = null
  for (let t = 90; t < 150 && !bolt; t += 0.25) {
    s.time = t
    bolt = lightning(s)
  }
  assert.ok(bolt)
  // 2.5 metres to the unit and sound at 343 metres a second.
  assert.ok(Math.abs(bolt.delay - (bolt.d * 2.5) / 343) < 1e-9)
})

test('Crew orders last a spell, rest, and only do the work of that berth', () => {
  const g = new Game(newRun(0, 5)),
    s = g.s
  // Open water off Mannar. The ship is held there while the clock runs.
  const berth = { port: -1, x: 60, z: -160 }
  Object.assign(s, berth, { time: 50 })
  company(s).crew.push(
    { key: 'a', name: 'Rahim', role: 'pilot', wage: 3 },
    { key: 'b', name: 'Leonor', role: 'carpenter', wage: 3 },
  )
  g.emit = () => {}
  assert.deepEqual(
    orderList(g).map((o) => [o.key, o.role, o.state]),
    [
      ['1', 'pilot', 'ready'],
      ['2', 'carpenter', 'ready'],
    ],
  )
  assert.ok(giveOrder(g, '1'))
  assert.ok(orderOn(g, 'pilot'))
  assert.ok(!giveOrder(g, '1'))
  // A tight ship gives the carpenter nothing to do, and a pressed one no chance.
  assert.ok(!giveOrder(g, '2'))
  s.ship.hull = 50
  s.ship.mode = 2
  assert.ok(!giveOrder(g, '2'))
  s.ship.mode = 0
  assert.ok(giveOrder(g, '2'))
  for (let i = 0; i < 60 * 14 + 6; i++) {
    g.tick(1 / 60, { x: 0, z: 0 })
    // Held before the wind, so a passing gust has no beam to lay her over by.
    Object.assign(s, berth, { heading: windAngle(s) })
  }
  assert.ok(s.ship.hull > 60 && s.ship.hull <= 80, 'hull ' + s.ship.hull)
  assert.ok(!orderOn(g, 'carpenter'))
  assert.equal(orderList(g)[1].state, 'rest')
  s.time += duties.carpenter.rest + 1
  assert.equal(orderList(g)[1].state, 'ready')
  // Animals take no orders, and nobody takes one ashore.
  s.company.crew = [{ key: 'm', name: 'Pip', role: 'monkey', wage: 0 }]
  assert.equal(orderList(g).length, 0)
  s.company.crew = [{ key: 'a', name: 'Rahim', role: 'pilot', wage: 3 }]
  s.time += 200
  s.port = 0
  assert.ok(!giveOrder(g, '1'))
})

// Hold a ship across the track ahead of a squall so the gust front runs over
// her, and report what became of her.
function caught(mode, answer = () => false, seed = 41) {
  const g = new Game(newRun(0, seed)),
    s = g.s
  Object.assign(s, { port: -1, time: 90, foreignSea: null })
  const c = underSquall(s, true)
  at(s, c, c.r * 2.6)
  s.ship.mode = mode
  const seen = { events: [], notes: [], peak: 0, eased: false }
  g.emit = (k, v) => (k === 'call' ? seen.notes.push(v.text) : seen.events.push(k))
  g.notice = (text) => seen.notes.push(text)
  for (let i = 0; i < 60 * 30 && !s.life.wreck; i++) {
    const x = s.x,
      z = s.z
    s.heading = windAngle(s) + Math.PI / 2
    g.speed = 9
    g.tick(1 / 60, { x: 0, z: 0, ease: answer(g) })
    if (s.life.wreck) break
    if (!g.over) Object.assign(s, { x, z })
    seen.peak = Math.max(seen.peak, g.lean || 0)
    seen.eased ||= !!g.eased
    if (seen.peak > 0.3 && g.lean === 0 && squall(s) > 0.9) break
  }
  return { g, s, ...seen }
}

test('A gust on the beam oversets a ship that carries sail and does nothing about it', () => {
  const lost = caught(2)
  assert.ok(lost.events.includes('laidOver'))
  assert.ok(lost.events.includes('capsize'))
  assert.ok(lost.notes.some((t) => t.startsWith('She is going over')))
  const w = lost.s.life.wreck
  assert.ok(w?.capsized && w.spar)
  assert.equal(lost.s.ship.hull, 0)
  assert.equal(lost.s.goal, 'survive')
  assert.ok(lost.s.port >= 0)
  assert.ok(lost.notes.some((t) => t.startsWith('Capsized in the squall')))
  // Under plain sail she is laid over harder the longer she is held there.
  assert.ok(caught(0).peak > 0.42)
})

test('Letting the sheet fly, or a reef taken in time, keeps her on her feet', () => {
  const eased = caught(2, (g) => g.lean > 0.45)
  assert.ok(eased.eased)
  assert.ok(eased.peak > 0.45 && eased.peak < 1)
  assert.ok(!eased.events.includes('capsize'))
  assert.ok(!eased.s.life.wreck)
  const reefed = caught(1)
  assert.equal(reefed.peak, 0)
  assert.ok(!reefed.s.life.wreck)
})

test('The load on the sail comes from the beam and goes when she bears away', () => {
  const g = new Game(newRun(0, 41))
  const beam = heelLoad(g, Math.PI / 2, 0, 1, false, false)
  assert.ok(beam > STIFF)
  assert.equal(heelLoad(g, 0, 0, 1, false, false), 0)
  assert.equal(heelLoad(g, Math.PI, 0, 1, false, false), 0)
  assert.equal(heelLoad(g, Math.PI / 2, 0, 1, true, false), 0)
  assert.ok(Math.abs(heelLoad(g, Math.PI / 2, 0, 1, false, true) - beam * 1.5) < 1e-9)
  g.eased = true
  assert.ok(heelLoad(g, Math.PI / 2, 0, 1, false, true) < STIFF)
  // Tapping Space is still the gust. Only a hold eases the sheet.
  g.eased = false
  Object.assign(g.s, { port: -1, foreignSea: null })
  g.tick(1 / 60, { x: 0, z: 1, ease: true })
  assert.ok(!g.eased)
  for (let i = 0; i < 12; i++) g.tick(1 / 60, { x: 0, z: 1, ease: true })
  assert.ok(g.eased)
  g.tick(1 / 60, { x: 0, z: 1, ease: false })
  assert.ok(!g.eased)
})

test('A swimmer from a capsized ship lasts by health and stores, and the game ends when strength does', () => {
  const fit = new Game(newRun(0, 41)).s
  assert.equal(swimStrength(fit), 100)
  const hurt = new Game(newRun(0, 41)).s
  hurt.life.health = 40
  assert.equal(swimStrength(hurt), 67)
  hurt.ship.water = 5
  assert.equal(swimStrength(hurt), 54)
  const lost = caught(2)
  const { g, s } = lost
  assert.equal(s.life.breath, 100)
  // A spar takes part of the swimmer's weight.
  g.speed = 3
  g.kick = 0
  assert.ok(Math.abs(effort(g) - 0.6 * (1.45 + 3 * 0.49)) < 1e-9)
  // Treading water without reaching land ends the game.
  s.life.wreck.shore = { x: s.x + 5000, z: s.z }
  let time = 0
  for (; time < 200 && !s.life.over; time += 1 / 30) g.tick(1 / 30, { x: 0, z: 0 })
  assert.ok(s.life.over)
  assert.match(s.life.over.cause, /^Capsized in a squall/)
  assert.ok(time > 60 && time < 130)
})
test('a capsized master is swimming at once, whatever the wave', () => {
  for (let k = 0; k < 60; k++) {
    const g = new Game(newRun(0, 5))
    Object.assign(g.s, { port: -1, y: 0, x: -72.8, z: 233.3, heading: 2.73, time: 431 + k * 0.17 })
    wreck(g, 'Capsized in the squall', 0, { capsized: -1, gale: false, spar: true })
    assert.ok(g.swimming, 'at ' + g.s.time)
  }
})
