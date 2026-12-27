// The two things that can cost a ship: a great storm, and a reef in the dark.
// A ship that is lost is cast up on the nearest island and patched there.
import { allPorts as ports } from './coasts.js'
import { clamp, inline } from './world.js'
import { goodInfo } from './goods.js'
import { hands, log } from './company.js'
import { wetBale } from './landfall.js'
import { loseCargo } from './survival.js'
import { enterIsland } from './caverns.js'
import { channel } from './trade.js'
import { earn, once } from './skills.js'
import { damage, islandNear, luck } from './seaLuck.js'
const { abs, exp, floor, max, min, round, sin, PI } = Math

const free = (l) => !l.hire && !l.share && !l.reserved
const worth = (l) => l.baseCost ?? l.cost
const name = (l) => inline(goodInfo(l.key).name)
const steerer = (s) => 1 + (hands(s, 'pilot') ? 0.2 : 0) + (s.ship.gear?.helm ? 0.15 : 0)
// The ship answers her tiller a little late.
function turn(v, dt, x, rate, most) {
  v.way = (v.way ?? 0) + ((x || 0) * rate - (v.way ?? 0)) * (1 - exp(-5 * dt))
  v.head = clamp(v.head + v.way * dt, -most, most)
}

// ── A great storm ──
// Each sea has to be met with the bow. How far off it is met is what it costs.
export const seas = 6
const lead = 2.7
export const storm = {
  make(s, q) {
    const r = luck(s, q, 'storm'),
      spare = s.ship.trade.lots.filter((l) => free(l) && !l.owed).sort((a, b) => worth(a) - worth(b))[0]
    let at = 3.4,
      side = r() < 0.5 ? -1 : 1
    const waves = Array.from({ length: seas }, (_, j) => {
      const w = { at, angle: side * (0.34 + (0.42 + 0.05 * j) * r()), high: 3.5 + 0.25 * j + 0.5 * r() }
      at += 3.9 - 0.05 * j
      side = r() < 0.72 ? -side : side
      return w
    })
    return {
      waves,
      spare,
      asking: !!spare,
      since: 0,
      head: 0,
      hurt: 0,
      broad: 0,
      hull: s.ship.hull,
      rate: 0.86 * steerer(s),
      soft: s.ship.trade.frame === 'ribs' ? 0.7 : 1,
    }
  },
  tick(v, dt, held, aim) {
    if (v.lost) return tickLost(v)
    if (v.asking) return false
    v.since += dt
    turn(v, dt, aim?.x, v.rate * (v.light ? 1.2 : 1), 1.3)
    const w = v.waves.find((w) => !w.met)
    if (w && v.since >= w.at) {
      const miss = abs(v.head - w.angle)
      w.met = miss < 0.24 ? 'clean' : miss < 0.52 ? 'green' : 'broad'
      v.last = w
      if (w.met === 'broad') v.broad++
      v.hurt += { clean: 0, green: 3, broad: 8 }[w.met] * v.soft * (v.light ? 0.7 : 1)
      if (v.hull - v.hurt <= 6) {
        v.lost = 'Too much water has come aboard. She is going down'
        v.lostAt = v.t
        return false
      }
    }
    // A moment after the last of them, the worst is past.
    if (!w && v.since > v.last.at + 1.8) v.grade = v.broad ? 'battered' : 'rode'
    return !!v.grade
  },
  choose(g, q, v, a) {
    if (v.lost) return chooseLost(g.s, v, a)
    if (!v.asking || !['storm-over', 'storm-keep'].includes(a)) return false
    v.asking = false
    v.light = a === 'storm-over'
    if (v.light) {
      const t = g.s.ship.trade
      t.lots.splice(
        t.lots.findIndex((l) => l.id === v.spare.id),
        1,
      )
      v.tossed = v.t
    }
    return true
  },
  keep(g, q, v) {
    const s = g.s
    if (v.grade === 'wrecked') return castAway(g, q, v)
    if (!v.grade) {
      // Left to the crew. A good hand at the tiller is worth a good deal.
      v.hurt += round((9 + 13 * luck(s, q, 'crew')()) * v.soft) / steerer(s)
      v.grade = 'battered'
    }
    s.ship.trade.peril = s.ship.trade.legs
    damage(s, round(v.hurt))
    const wet = v.broad > 1 && wetBale(s)
    earn(s, v.grade === 'rode' ? 18 : 10, 'Storm weathered')
    once(s, 'storm', 8, 'First great storm')
    return (q.day = { kind: 'storm', grade: v.grade, hull: round(v.hurt), wet })
  },
  words(v, s, touch) {
    if (v.lost) return wordsLost(v, s)
    const w = v.waves.find((w) => !w.met),
      off = w && w.angle - v.head,
      soon = w && v.since > w.at - lead
    const met = v.last && v.since - v.last.at < 1.1 && v.last.met
    return {
      title: 'A great storm',
      say:
        v.grade === 'rode'
          ? 'It is blowing itself out. She met every sea.' +
            (v.hurt ? ` The hull is ${round(v.hurt)} the worse.` : '')
          : v.grade
            ? `It is blowing itself out. The hull is ${round(v.hurt)} the worse for it.` +
              (v.kept?.wet ? ' One wrapper is wet.' : '')
            : v.asking
              ? 'The sky is black to windward and the sea is getting up. A lighter ship answers quicker and takes less harm.'
              : met === 'broad'
                ? 'It breaks right over her.'
                : met === 'green'
                  ? 'Water pours along the deck.'
                  : met === 'clean'
                    ? 'She rises over it.'
                    : soon && abs(off) > 0.2
                      ? `A sea from the ${off < 0 ? 'left' : 'right'}. Turn to meet it.`
                      : soon
                        ? 'Hold her so.'
                        : 'Keep her bow to the seas. ' +
                          (touch
                            ? 'Press the side to turn to.'
                            : 'Turn her with A and D, or press the side to turn to.'),
      tone: v.grade
        ? v.grade === 'rode'
          ? 'true'
          : 'bad'
        : met && met !== 'clean'
          ? 'bad'
          : soon
            ? 'warn'
            : '',
      note: v.grade || v.asking ? '' : `Hull ${max(1, round(v.hull - v.hurt))}`,
      skip: v.asking ? '' : 'Leave it to the crew',
      choices:
        v.asking && !v.grade
          ? [
              {
                a: 'storm-over',
                say: `Throw the ${name(v.spare)} overboard`,
                note: v.spare.cost ? `It cost you ${v.spare.cost} silver` : '',
              },
              { a: 'storm-keep', say: 'Keep all of it' },
            ]
          : [],
    }
  },
  log: () => 'The pumps are going, and there is blue sky astern.',
}

// ── A reef in the dark ──
// Two lines of breakers, each with one gap. Distances are in metres.
export const reefLines = [62, 118]
export const gapHalf = 4.6
const pace = 6.6
export const reef = {
  make(s, q) {
    const r = luck(s, q, 'reef'),
      side = r() < 0.5 ? -1 : 1,
      first = side * (8 + 7 * r())
    const v = {
      gaps: [first, first - (r() < 0.8 ? side : -side) * (9 + 6 * r())],
      isle: islandNear(q).isle.id,
      x: 0,
      run: 0,
      head: 0,
      passed: 0,
      hurt: 0,
      rate: 0.6 * steerer(s),
      hull: s.ship.hull,
      voyage: q,
    }
    // A ship that has struck is still on the reef after a reload.
    return q.struck ? { ...v, lost: struck, lostAt: 0, run: reefLines[0] - 7 } : v
  },
  tick(v, dt, held, aim) {
    if (v.lost) return tickLost(v)
    if (v.t < 1.2) return false
    turn(v, dt, aim?.x, v.rate, 0.75)
    // Left alone, she comes back slowly to her course.
    if (!aim?.x) v.head *= exp(-0.35 * dt)
    v.x += pace * sin(v.head) * dt
    v.run += pace * dt * (0.55 + 0.45 * min(1, v.t / 4))
    // The bow is there before the tiller is.
    const line = reefLines[v.passed]
    if (line && v.run + 6 > line) {
      const miss = abs(v.x + 6 * sin(v.head) - v.gaps[v.passed])
      if (miss > gapHalf + 1.3) {
        v.lost = struck
        v.lostAt = v.t
        v.voyage.struck = true
        return false
      }
      if (miss > gapHalf - 1.1) {
        v.hurt += 7
        v.scraped = v.t
      }
      v.passed++
      v.clearAt = v.t
    }
    if (v.passed === reefLines.length && v.t - v.clearAt > 1.6) v.grade = v.hurt ? 'scraped' : 'clear'
    return !!v.grade
  },
  choose: (g, q, v, a) => chooseLost(g.s, v, a),
  keep(g, q, v) {
    const s = g.s
    if (v.grade === 'wrecked') return castAway(g, q, v)
    if (!v.grade) {
      // The crew see the breakers as soon as you do, and a pilot sees them sooner.
      v.hurt += luck(s, q, 'crew')() < (hands(s, 'pilot') ? 0.8 : 0.5) ? 7 : 24
      v.grade = 'scraped'
    }
    s.ship.trade.peril = s.ship.trade.legs
    damage(s, v.hurt)
    earn(s, v.grade === 'clear' ? 18 : 10, 'Clear of the reef')
    return (q.day = { kind: 'reef', grade: v.grade, hull: v.hurt })
  },
  words(v, s, touch) {
    if (v.lost) return wordsLost(v, s)
    const gap = v.gaps[v.passed],
      off = gap - v.x
    return {
      title: 'Breakers ahead',
      say:
        v.grade === 'clear'
          ? 'Through. The noise drops away astern.'
          : v.grade
            ? `Through, with a scraped keel. The hull is ${v.hurt} the worse for it.`
            : v.scraped && v.t - v.scraped < 1.3
              ? 'Coral grinds along her side.'
              : v.passed && v.t - v.clearAt < 1.2
                ? 'Another line of it behind.'
                : v.passed === reefLines.length
                  ? 'Deep water.'
                  : abs(off) > 2.5 && v.t > 3
                    ? `Black water to the ${off < 0 ? 'left' : 'right'}. Steer for it.`
                    : 'White water right across the way. ' +
                      (touch
                        ? 'Press the side to steer to.'
                        : 'Steer with A and D, or press the side to steer to.'),
      tone: v.grade ? (v.grade === 'clear' ? 'true' : 'bad') : 'warn',
      note: '',
      skip: 'Leave it to the crew',
    }
  },
  log: () => 'The pilot marks the reef on the chart.',
}

// ── The ship is lost ──
const struck = 'She has struck, and the sea is lifting her on the coral'
const tickLost = (v) => v.grade === 'wrecked'
// There is time to carry off one thing.
export function carryOff(s) {
  const best = s.ship.trade.lots.filter(free).sort((a, b) => worth(b) - worth(a))[0]
  return [
    s.coins >= 20 && {
      a: 'save-silver',
      say: `The silver · ${s.coins}`,
      note: `Or keep only the ${sash(s)} you have on you`,
    },
    best && {
      a: 'save-bale',
      say: 'The ' + name(best),
      note: `Worth about ${worth(best)} where it was bought`,
      id: best.id,
    },
    {
      a: 'save-tools',
      say: 'The carpenter’s tools',
      note: 'The ship can be mended well, and in half the time',
    },
  ].filter(Boolean)
}
const sash = (s) => floor(s.coins * 0.3)
function chooseLost(s, v, a) {
  if (!v.lost || v.grade || !carryOff(s).some((o) => o.a === a)) return false
  v.saved = a.slice(5)
  v.grade = 'wrecked'
  return true
}
const wordsLost = (v, s) => ({
  title: v.kind === 'reef' ? 'On the reef' : 'The ship is going down',
  say:
    v.grade === 'wrecked'
      ? 'You get into the boat with it, and pull for the land.'
      : v.t - v.lostAt < 1.5
        ? v.lost + '.'
        : v.lost + '. The boat will hold the crew and one thing more.',
  tone: 'bad',
  choices: v.grade || v.t - v.lostAt < 1.5 ? [] : carryOff(s),
})
function castAway(g, q, v) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    { isle } = islandNear(q),
    tools = v.saved === 'tools',
    ashore = tools ? 8 : 17
  const best = carryOff(s).find((o) => o.a === 'save-bale')
  const kept = v.saved === 'bale' ? t.lots.filter((l) => l.id === best.id) : []
  const lost = { lots: t.lots.length - kept.length, silver: v.saved === 'silver' ? 0 : s.coins - sash(s) }
  s.coins -= lost.silver
  t.peril = t.legs++
  loseCargo(s, kept)
  h.day += round(q.days * 0.6) + ashore
  h.hull = tools ? 55 : 26
  h.losses++
  Object.assign(h, {
    run: null,
    mode: 0,
    chain: 0,
    food: max(45, h.food - q.food),
    water: max(45, h.water - q.water),
  })
  h.log.unshift(`${ports[q.from].name} → wrecked on ${isle.name}`)
  h.log.length = min(5, h.log.length)
  log(s, `Your ship was wrecked on ${isle.name}. The crew got ashore and patched her.`)
  earn(s, 14, 'Cast away')
  enterIsland(g, isle.id, { free: true })
  // The patched ship goes on to where she was bound.
  const p = ports[q.to],
    yaw = q.to === 1 ? -PI / 3 : p.sign === 1 ? 0 : PI
  Object.assign(s.wild, {
    cast: q.to,
    approach: {
      to: q.to,
      from: q.from,
      racing: false,
      fast: false,
      surveyed: true,
      elapsed: 0,
      bonus: 0,
      days: q.days,
      cut: q.cut,
      tide: q.tide,
      off: [],
    },
    returnPos: {
      port: -1,
      ...channel(q.to, 0, 206),
      y: 0,
      yaw,
      heading: yaw,
      foreignSea: q.to >= 3 ? q.to : null,
    },
  })
  s.destination = null
  g.notice(`Cast up on ${isle.name}. The ship is patched and will float.`)
  return { kind: v.kind, grade: 'wrecked', isle: isle.name, ashore, ...lost }
}
