import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, seaState, wetness, windAngle, windForce } from '../src/world.js'
import {
  spell,
  spellAt,
  weather,
  reading,
  squalls,
  influence,
  clearView,
  SPELL,
  ASHORE,
} from '../src/squalls.js'
import { Game } from '../src/game.js'
import { waveHeight } from '../src/tide.js'

const day = { sw: 0.1, ne: 200.1 }
const afloat = (seed, port, when) => {
  const s = Object.assign(newRun(0, seed), { port: -1, foreignSea: port, x: 0, z: -90 })
  s.ship = { day: day[when] - (seed % 360) + 360, mode: 0 }
  return s
}
// The middle of a spell of one kind, with no squall near.
function find(kind, port, when, start = {}) {
  for (let seed = 1; seed < 900; seed++) {
    const s = Object.assign(afloat(seed, port, when), start)
    for (let n = 6; n < 30; n++) {
      s.time = (n + 0.4) * SPELL
      if (spellAt(s, n) === kind && squalls(s).every((c) => !influence(c, s.x, s.z) && c.d > 400)) return s
    }
  }
  throw new Error('No ' + kind)
}
const share = (port, when) => {
  const count = {}
  for (let seed = 0; seed < 60; seed++) {
    const s = afloat(seed, port, when)
    for (let n = 6; n < 40; n++) count[spellAt(s, n)] = (count[spellAt(s, n)] || 0) + 1 / (60 * 34)
  }
  return (kind) => count[kind] || 0
}

test('A voyage begins fair, and the same seed gives the same weather', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = newRun(0, seed)
    assert.equal(spell(s).kind, 'fair')
    for (let n = 0; n < 6; n++) assert.notEqual(spellAt(s, n), 'gale')
    s.time = 700
    assert.deepEqual(spell(s), spell(JSON.parse(JSON.stringify(s))))
  }
})

test('The weather changes gradually and does not jump at a landing', () => {
  const s = find('gale', 8, 'ne'),
    end = s.time + 2 * SPELL
  let was = null
  for (s.time -= 2 * SPELL; s.time < end; s.time += 0.1) {
    const now = spell(s)
    if (was)
      for (const key of ['wind', 'cloud', 'drizzle', 'mist', 'sea', 'gale'])
        assert.ok(Math.abs(now[key] - was[key]) < 0.03, key)
    was = now
  }
  const before = spell(s)
  Object.assign(s, { port: 8 })
  const after = spell(s)
  for (const key of ['wind', 'cloud', 'drizzle', 'mist', 'sea'])
    assert.ok(Math.abs(before[key] - after[key]) < 1e-9)
  // Ashore the sky goes by a slower clock.
  assert.ok(ASHORE < 0.3)
})

test('High wind comes before and after a gale', () => {
  let gales = 0
  for (let seed = 1; seed < 200; seed++) {
    const s = afloat(seed, 8, 'ne')
    for (let n = 6; n < 40; n++) {
      if (spellAt(s, n) !== 'gale') continue
      gales++
      for (const m of [n - 1, n + 1]) assert.ok(['wind', 'gale'].includes(spellAt(s, m)))
    }
  }
  assert.ok(gales > 20)
})

test('Each coast has its own weather, and the monsoon changes it', () => {
  const goaWet = share(1, 'sw'),
    goaDry = share(1, 'ne'),
    mocha = share(5, 'sw'),
    madras = share(8, 'sw')
  assert.ok(goaWet('drizzle') > 0.2 && goaDry('drizzle') === 0)
  assert.ok(goaDry('mist') > 0.2 && goaWet('mist') === 0)
  assert.ok(mocha('drizzle') === 0 && mocha('wind') > 0.2)
  assert.ok(madras('dust') > 0.15 && share(8, 'ne')('dust') === 0)
  for (let port = 0; port < 12; port++)
    for (const when of ['sw', 'ne']) {
      const of = share(port, when)
      assert.ok(of('fair') > 0.25, 'fair at ' + port)
      assert.ok(of('gale') < 0.14, 'gale at ' + port)
    }
})

test('Mist gathers by night and burns off in the forenoon', () => {
  const s = find('mist', 1, 'ne')
  const from = Math.floor(s.ship.day)
  // The log turns over at eight in the morning.
  const at = (hour) => ((s.ship.day = from + ((hour - 8 + 24) % 24) / 24), weather(s).mist)
  assert.ok(at(5) > 0.55)
  assert.ok(at(13) < 0.35 * at(5))
  at(5)
  assert.ok(clearView(weather(s)) < 0.62)
  assert.equal(reading(s).title, 'Mist')
})

test('Only a sustained gale counts as a gale, and it raises the sea', () => {
  const s = find('gale', 8, 'ne')
  assert.ok(weather(s).gale > 0.95 && windForce(s) > 1.8)
  assert.equal(reading(s).title, 'Gale')
  assert.ok(seaState(s) > 1)
  // The strongest gust of a squall in fair weather is still no gale.
  const f = Object.assign(newRun(0, 41), { port: -1, time: 60 })
  let strongest = 0
  for (const c of squalls(f)) {
    Object.assign(f, { x: c.x + c.ux * c.r * 1.2, z: c.z + c.uz * c.r * 1.2 })
    strongest = Math.max(strongest, windForce(f))
    assert.equal(weather(f).gale, 0)
  }
  assert.ok(strongest > 1.5)
  // Light airs lay the swell.
  assert.ok(seaState(find('airs', 5, 'ne')) < -0.4)
  const rms = (sea) => {
    let sum = 0
    for (let t = 0; t < 90; t += 0.1) sum += waveHeight(15, -159, t, sea) ** 2
    return Math.sqrt(sum / 900)
  }
  assert.ok(rms(1.15) > 1.6 * rms(0) && rms(-0.5) < 0.72 * rms(0))
})

// Hold a ship in a gale with the wind on the beam.
function hold(mode, kind, port, seconds, off = Math.PI / 2) {
  const from = find(kind, port, 'ne')
  const g = new Game(newRun(0, from.seed)),
    s = g.s
  const berth = { port: -1, foreignSea: port, x: 0, z: -90 }
  Object.assign(s, berth, { time: from.time - 0.3 * SPELL })
  s.ship.day = from.ship.day
  s.ship.mode = mode
  s.ship.water = 40
  g.emit = () => {}
  let peak = 0
  for (let i = 0; i < 30 * seconds && !s.life?.wreck; i++) {
    s.ship.day = from.ship.day
    s.heading = windAngle(s) + off
    g.speed = 8
    g.tick(1 / 30, { x: 0, z: 0 })
    if (!s.life?.wreck) Object.assign(s, berth)
    peak = Math.max(peak, g.lean || 0)
  }
  return { s, peak }
}
test('A gale on the beam oversets a ship under full sail in time, and a reef keeps her up', () => {
  const full = hold(0, 'gale', 8, 50)
  assert.ok(full.s.life?.wreck?.capsized && full.s.life.wreck.gale)
  const reefed = hold(1, 'gale', 8, 50)
  assert.equal(reefed.peak, 0)
  assert.ok(!reefed.s.life?.wreck)
  const running = hold(0, 'gale', 8, 50, 0)
  assert.equal(running.peak, 0)
})

test('Drizzle wets the ground and fills the jars slowly under a reef', () => {
  const s = find('drizzle', 8, 'ne')
  assert.ok(wetness(s) > 0.3 && weather(s).rain === 0)
  const reefed = hold(1, 'drizzle', 8, 20).s.ship.water,
    full = hold(0, 'drizzle', 8, 20).s.ship.water
  assert.ok(reefed > 48 && reefed < 75, 'reefed ' + reefed)
  assert.ok(full < 40)
})
