import { gate, castOff, advancePassage } from '../src/trade.js'
// Replay the complete four-sale route with ordinary movement and interaction inputs.
import {
  scales,
  ports,
  bearing,
  clamp,
  dist,
  wrap,
  pt,
  vanes,
  waves,
  whale,
  goat,
  priest,
  tracks,
  allSold,
} from '../src/world.js'
import { link } from '../src/parkour.js'

const still = { x: 0, z: 0 }
export function journey(game, choose, roof = false) {
  const s = game.s
  let phase = 'Square',
    done = false,
    error = ''
  const log = []
  function mark(label) {
    phase = label
    log.push([label, +s.time.toFixed(2)])
  }
  function* wait(n = 24) {
    for (let i = 0; i < n; i++) yield still
  }
  function* walk(p, r = 1.65, slow = false) {
    for (let j = 0; dist(s, p) > r; j++) {
      if (j > 480) throw Error('Blocked on approach')
      const a = bearing(s, p) - s.yaw
      yield { x: Math.sin(a), z: Math.cos(a), slow }
    }
    yield* wait(40)
  }
  function* sail(p, r) {
    for (let j = 0; dist(s, p) > r; j++) {
      if (j > 1800 || s.port >= 0) throw Error('Missed port')
      const a = wrap(bearing(s, p) - s.heading)
      yield { x: clamp(a * 12, -1, 1), z: Math.abs(a) < 0.32 ? 1 : 0 }
    }
  }
  function* act(expected) {
    if (game.action?.[1] !== expected) throw Error('Expected ' + expected + ', got ' + game.action?.[1])
    game.press('e')
    yield still
  }
  function* swing() {
    if (!game.canHook) throw Error('Cannot reach ring')
    game.press('r')
    yield* wait(65)
  }
  function* strike() {
    game.press('f')
    yield* wait(28)
  }
  function* cross(to) {
    for (let j = 0; !game.s.ship.trade.declined; j++) {
      if (j > 3000) throw Error('Missed open water')
      const a = wrap(bearing(s, gate(to - 1)) - s.heading)
      yield { x: clamp(a * 10, -1, 1), z: Math.abs(a) < 0.39 ? 1 : 0 }
    }
    choose('destination-' + to)
    choose('mode-0')
    choose('ocean-go')
    if (!s.ship.trade.crossing && !castOff(game, to, false)) throw Error('Route refused')
    choose('skipsea')
    if (s.ship.trade.crossing) advancePassage(game)
    yield still
  }
  function* tour() {
    mark('Mannar scales')
    yield* walk(scales)
    while (s.weight !== s.mass) yield* strike()
    yield* act('weigh')
    mark('Cinnamon tower')
    yield* walk(pt(-6, -3))
    yield* swing()
    yield* act('cinnamon')
    yield* walk(pt(0, -1))
    yield* walk(ports[0].market, 2.8)
    yield* act('market')
    choose('sell-cinnamon')
    choose('close')
    mark('Out to the pier')
    yield* walk(pt(0, -4))
    yield* walk(ports[0].dock, 4)
    yield* act('sail')
    mark('Whale passage')
    yield* sail(waves[0], 3)
    for (let i = 0; s.trail < 4; i++) {
      if (i > 2700) throw Error('Lost whale')
      const w = whale(s),
        a = wrap(bearing(s, w) - s.heading)
      yield { x: clamp(a * 8, -1, 1), z: Math.abs(a) < 0.45 && dist(s, w) > 6 ? 0.86 : 0 }
    }
    yield* sail(waves[4], 4.5)
    yield* act('ambergris')
    yield* cross(1)
    yield* sail(ports[1], 25)
    yield* act('land')
    mark('Bento')
    yield* walk(pt(-50, 954))
    yield* walk(priest)
    yield* act('priest')
    choose('agree')
    mark('Goa mirrors')
    for (const [j, p] of vanes.entries()) {
      yield* walk(p)
      for (let i = 0; s.mirrors[j] !== 1 - j; i++) {
        if (i >= 4) throw Error('Mirror did not turn')
        yield* strike()
      }
    }
    yield* swing()
    yield* act('letter')
    yield* walk(priest)
    yield* act('priest')
    choose('agree')
    mark('Second crossing')
    yield* walk(pt(-50, 955))
    yield* walk(ports[1].dock, 4)
    yield* act('sail')
    yield* cross(2)
    yield* sail(ports[2], 24)
    yield* act('land')
    mark('Tracks in Sindh')
    yield* walk(tracks[0])
    yield* act('track')
    yield* walk(tracks[1])
    yield* act('track')
    yield* walk(pt(-20, -1122))
    yield* swing()
    yield* act('track')
    yield* walk(pt(-24, -1135))
    yield* walk(goat, 3, true)
    yield* wait(64)
    yield* act('hunt')
    mark('Final market')
    yield* walk(pt(-25, -1134))
    yield* walk(pt(-23, -1124))
    yield* walk(ports[2].market, 2.6)
    yield* act('market')
    for (const key of ['ambergris', 'bezoar', 'bark']) {
      if (!s.bag[key]) throw Error('Missing ' + key)
      choose('sell-' + key)
      if (!allSold(s) && s.done) {
        choose('close')
        yield* act('market')
      }
    }
    if (!allSold(s)) throw Error('Incomplete sales')
    mark('All four sold')
  }
  function* roofs() {
    yield* wait(24)
    mark('Climb')
    game.press(' ')
    yield* wait(83)
    mark('Pull up')
    game.press(' ')
    yield* wait(54)
    const gate = link(s, true)
    if (!gate) throw Error('No opening across the lane')
    mark('Face the gap')
    s.yaw = s.heading = gate.aim
    yield* wait(24)
    mark('Leap')
    game.press(' ')
    yield* wait(72)
    if (s.roofs?.length !== 2) throw Error('Missed second roof')
    mark('Two roofs')
  }
  const sequence = roof ? roofs() : tour()
  return {
    step() {
      if (done || error) return still
      try {
        const f = sequence.next()
        done = f.done
        return f.value || still
      } catch (e) {
        error = phase + ' · ' + e.message + ' at ' + s.x.toFixed(1) + ',' + s.z.toFixed(1)
        return still
      }
    },
    info: () => ({ phase, log, done, error }),
  }
}
