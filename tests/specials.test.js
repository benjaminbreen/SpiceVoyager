import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { bearing, dist, newRun, people } from '../src/world.js'
import { startFight } from '../src/combat.js'
import { allPorts } from '../src/coasts.js'
import { movesOf, toolLine, tools } from '../src/tools.js'
import { FIRST, SECOND, specials } from '../src/specials.js'
import { poses } from '../src/specialPose.js'
import { LEARNED, level, step } from '../src/skills.js'
import { sampled } from '../src/exchange.js'
import { fightPilot } from './fightPilot.js'
import { start } from './script.js'

const who = (name) => people.findIndex((p) => p.name.includes(name))
const still = { x: 0, z: 0 }
const taught = Array.from({ length: LEARNED - 1 }, (_, i) => step(i + 1)).reduce((a, b) => a + b)
function bout(name, wave = [0], xp = taught) {
  const g = new Game(newRun(who(name), 12))
  g.s.port = 0
  g.s.craft = { xp, got: [], once: [] }
  startFight(g, { waves: [wave] })
  for (let i = 0; i < 20; i++) g.tick(1 / 60, still)
  g.fight.next = 9
  return g
}
function hold(g, seconds, input = still) {
  g.pressStrike()
  for (let i = 0; i < seconds * 60; i++) g.tick(1 / 60, input)
  g.letStrike()
  g.tick(1 / 60, still)
}
function finish(g) {
  for (let i = 0; i < 400 && g.swing; i++) g.tick(1 / 60, still)
  assert.equal(g.swing, 0)
}
const long = SECOND + 0.1,
  short = FIRST + 0.1

test('Every traveler has two moves, and the pages describe both', () => {
  const all = Object.values(tools).flatMap((t) => t.moves)
  assert.equal(all.length, people.length * 2)
  assert.equal(new Set(all).size, all.length)
  for (const key of all) {
    assert.ok(poses[key], key + ' has no pose')
    assert.match(specials[key].does, /\.$/)
  }
  for (const [id, p] of people.entries()) {
    const page = toolLine(id)
    for (const key of tools[p.tool].moves) assert.ok(page.includes(specials[key].name), key)
    assert.match(page, new RegExp('Level ' + LEARNED))
  }
})

test('A tap strikes, a hold is the first move, and the second waits for its level', () => {
  for (const p of people) {
    const [first, second] = tools[p.tool].moves
    const tap = bout(p.name)
    hold(tap, 0.1)
    assert.ok(tap.swing && !tap.attack.special, p.name)
    for (const [xp, seconds, want] of [
      [0, short, first],
      [0, long, first],
      [taught - 1, long, first],
      [taught, short, first],
      [taught, long, second],
    ]) {
      const g = bout(p.name, [0], xp)
      hold(g, seconds)
      assert.equal(g.attack.special, want, `${p.name} with ${xp} after ${seconds}`)
      finish(g)
    }
  }
  assert.equal(level({ craft: { xp: taught } }), LEARNED)
})

// What each does to the man in front, from a pace and a half away.
const outcome = {
  drag: (e) => e.hp === 7 && ['floored', 'circle'].includes(e.mode) && 'near',
  round: (e) => e.hp === 7,
  pound: (e) => e.hp === 5,
  size: (e, c) => e.hp === 5 && e.read > c.clock,
  look: (e) => e.hp === 7,
  disarm: (e) => e.unarmed && e.hp < 9,
  beat: (e) => e.hp === 5,
  aim: (e) => e.hp === 5,
  pass: (e) => e.hp === 6,
  unbroken: (e) => e.hp < 4.5,
  inside: (e) => e.hp === 6.5,
  sample: (e) => e.cut && e.hp < 7,
  cast: (e) => e.hp === 6,
}
test('Every move can be made in a port or on the road, with nobody to fight', () => {
  for (const id of people.keys())
    for (const [port, country] of [
      [0, false],
      [3, false],
      [9, false],
      [9, true],
    ])
      for (const seconds of [short, long]) {
        const g = new Game({ ...newRun(id, 5), port, ...allPorts[port].market, country })
        g.s.craft = { xp: taught, got: [], once: [] }
        for (let i = 0; i < 20; i++) g.tick(1 / 60, still)
        const key = movesOf(g.s)[seconds === short ? 0 : 1]
        hold(g, seconds)
        if (!specials[key].fight && key !== 'look') assert.ok(g.attack, people[id].name + ' ' + key)
        finish(g)
      }
})
test('Each move does what its page says to one man', () => {
  for (const p of people)
    for (const [n, key] of tools[p.tool].moves.entries()) {
      if (!outcome[key]) continue
      const g = bout(p.name, [2])
      const e = g.fight.target
      hold(g, n ? long : short)
      finish(g)
      assert.ok(outcome[key](e, g.fight), `${key}: ${e.hp} ${e.mode}`)
      assert.equal(g.fight.hp, g.fight.full, key)
    }
})

test('Fend off throws back everyone close, and a warning shot sends the weakest running', () => {
  const g = bout('Kit', [2, 1])
  for (const e of g.fight.foes) Object.assign(e, { x: g.s.x + (e.type - 1.5) * 2, z: g.s.z - 1 })
  hold(g, long)
  finish(g)
  for (const e of g.fight.foes) assert.ok(e.mode === 'floored' && dist(e, g.s) > 3, e.mode)
  const h = bout('Manucci', [2, 1])
  hold(h, long)
  finish(h)
  assert.deepEqual(
    h.fight.foes.map((e) => e.hp),
    [9, 0],
  )
})

test('A blinded man harms his friends, and shuts his eyes to a second handful', () => {
  for (const [name, seconds] of [
    ['Dewi', long],
    ['Inês', short],
  ]) {
    const g = bout(name, [2, 1])
    const [e, other] = g.fight.foes
    hold(g, seconds)
    finish(g)
    assert.equal(e.mode, 'blind', name)
    for (let i = 0; i < 60 && e.mode === 'blind'; i++) {
      Object.assign(other, { x: e.x + 0.8, z: e.z })
      g.tick(1 / 60, still)
    }
    assert.ok(other.hp < 7, name)
    e.mode = 'circle'
    Object.assign(g.s, { x: e.x, z: e.z + 1.6 })
    g.s.heading = bearing(g.s, e)
    hold(g, seconds)
    finish(g)
    assert.notEqual(e.mode, 'blind', name)
  }
})

test('The pistol fires once. Holding the button loads it sooner', () => {
  const g = bout('Manucci', [2])
  hold(g, short)
  finish(g)
  assert.equal(g.fight.target.hp, 5)
  const left = g.loadedAt - g.s.time
  assert.ok(left > 7)
  g.pressStrike()
  for (let i = 0; i < 60; i++) g.tick(1 / 60, still)
  assert.ok(g.loadedAt - g.s.time < left - 3.5)
  assert.ok(g.windup.loading)
  g.letStrike()
  g.tick(1 / 60, still)
  assert.ok(!g.attack?.special)
})

test('A thrown spear is out of the hand until it is walked over', () => {
  const g = bout('Bakari', [2])
  hold(g, short)
  finish(g)
  assert.ok(g.thrown && !g.thrown.flying)
  g.pressStrike()
  for (let i = 0; i < 60; i++) g.tick(1 / 60, still)
  g.letStrike()
  g.tick(1 / 60, still)
  assert.ok(!g.attack?.special)
  finish(g)
  Object.assign(g.s, { x: g.thrown.x, z: g.thrown.z })
  g.tick(1 / 60, still)
  assert.equal(g.thrown, null)
})

test('A braced spear throws the next man who charges', () => {
  const g = bout('Bakari', [0])
  g.pressStrike()
  for (let i = 0; i < long * 60; i++) g.tick(1 / 60, still)
  g.letStrike()
  g.fight.next = 0
  const seen = new Set()
  for (let i = 0; i < 240; i++) {
    g.tick(1 / 60, still)
    seen.add(g.attack?.special)
  }
  assert.ok(seen.has('brace') && seen.has('heave'))
  assert.equal(g.fight.foes[0].hp, 0)
  assert.equal(g.fight.hp, g.fight.full)
})

test('Only Abdul Ghafur sees every ware sampled, and only from his level', () => {
  const shown = (name, xp) => {
    const g = start(0, 500)
    g.s.id = who(name)
    g.s.craft = { xp, got: [], once: [] }
    const { people: dealers } = g.s.bourse
    return Object.entries(dealers).flatMap(([id, d]) =>
      Object.keys(d.stock ?? {}).filter((key) => sampled(g.s, id, key)),
    ).length
  }
  assert.equal(shown('Abdul', 0), 0)
  assert.equal(shown('Kit', taught), 0)
  assert.ok(shown('Abdul', taught) > 0)
})

test('Every traveler can win with either move', () => {
  for (const [id, p] of people.entries())
    for (const second of [false, true]) {
      const g = bout(p.name, [0])
      g.fight.waves = [[0], [1, 0], [2, 1]]
      g.fight.next = 0.6
      let charge = 0
      const pilot = () => {
        const c = g.fight
        const near = c.foes.some((e) => e.hp && dist(e, g.s) < 2.6)
        if (!g.windup && !g.swing && near && !g.thrown && charge-- <= 0 && !c.between) {
          g.pressStrike()
          charge = 150
        }
        if (g.windup && g.windup.time >= (second ? SECOND : FIRST) + 0.02) g.letStrike()
        if (g.windup?.loading) g.letStrike()
        if (g.windup || g.attack?.special) return still
        if (g.thrown && !g.thrown.flying) {
          const a = bearing(g.s, g.thrown) - g.s.yaw
          return { x: Math.sin(a), z: Math.cos(a) }
        }
        return fightPilot(g)
      }
      for (let i = 0; i < 9000 && !g.fight.result; i++) g.tick(1 / 60, pilot())
      assert.equal(g.fight.result, 'win', p.name + ' ' + movesOf({ id })[+second])
    }
})
