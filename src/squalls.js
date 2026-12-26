// Squalls are places. Each one is a rain cell under a dark cloud base. A gust
// front runs ahead of the rain and blows the way the cloud is travelling. The
// water in its wake has light air until the prevailing wind fills in again.
// Cells travel about thirty degrees to the right of the surface wind, as
// sailors north of the line expect.
//
// Behind the squalls the air itself changes. See "Spells" below.
//
// Everything here is a function of the seed, the game clock and a position.
// A save holds no weather, and a reload shows the same sky.
import { entries } from './gazetteer.js'
import { southwest } from './market.js'
const TAU = Math.PI * 2
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// One cell is born near each lattice site in turn. It builds, crosses the
// site and rains itself out before the next one forms.
export const SPACING = 400
export const PERIOD = 178
export const LIFE = 122
const GROW = 12
const FADE = 14
// A squall overtakes any ship on another course. One that runs before the gust
// under full sail makes 15 or so and can hold her place on its leading edge.
export const SPEED = 13
// Ashore the eye has streets and people to judge by, and a cloud at a ship's
// pace would tear across the sky. The weather goes by the slower clock of a
// walker there: a shower comes up, passes over and clears in a few minutes.
export const ASHORE = 0.17
const pace = (s) => (s.port >= 0 ? ASHORE : 1)
export const skyClock = (s) => s.time - (s.lag || 0)
// Called wherever the game clock runs, so the sky never jumps at a landing.
export function slowSky(s, dt) {
  if (s.port >= 0) s.lag = (s.lag || 0) + dt * (1 - ASHORE)
}
// The pilot boat is seven units long. Sound covers 343 metres in a second.
export const METRES = 2.5
// Distance over which a cell can change the wind, in rain radii.
const REACH = 3.4
const SIGHT = 560

function mix(a, b, c, d) {
  let h = (a ^ 0x9e3779b9) >>> 0
  for (const v of [b, c, d]) {
    h = Math.imul(h ^ (v | 0), 0x85ebca6b)
    h = (h ^ (h >>> 13)) >>> 0
    h = Math.imul(h, 0xc2b2ae35)
    h = (h ^ (h >>> 16)) >>> 0
  }
  return h
}
const unit = (h) => h / 4294967296

// The prevailing wind swings slowly. The cells keep one track for the run.
export const prevailing = (s) => s.wind + 0.55 * Math.sin(s.time * 0.084 + s.seed)
// A squall is carried by the wind aloft, which blows to the right of the
// surface wind north of the equator and to the left of it south of the line.
const hand = (s) => (entries[s.port >= 0 ? s.port : (s.foreignSea ?? 0)]?.lat < 0 ? -1 : 1)
export const track = (s) => s.wind + hand(s) * (0.52 + 0.3 * (unit(mix(s.seed, 7, 11, 13)) - 0.5))

function cellAt(seed, time, i, j, ux, uz) {
  const clock = time + unit(mix(seed, i, j, 0)) * PERIOD
  const n = Math.floor(clock / PERIOD)
  const age = clock - n * PERIOD
  if (age >= LIFE) return null
  const a = unit(mix(seed, i, j, 3 * n + 1)),
    b = unit(mix(seed, i, j, 3 * n + 2)),
    c = unit(mix(seed, i, j, 3 * n + 3))
  const run = SPEED * (age - LIFE / 2)
  const e = Math.min(smooth(0, GROW, age), 1 - smooth(LIFE - FADE, LIFE, age))
  const cell = {
    id: i + ':' + j + ':' + n,
    x: (i + 0.5 + (a - 0.5) * 0.7) * SPACING + ux * run,
    z: (j + 0.5 + (b - 0.5) * 0.7) * SPACING + uz * run,
    // Most are small. A few are broad enough to take a minute to cross.
    r: 40 + 26 * c * c,
    e,
    ux,
    uz,
    age,
    flash: -Infinity,
  }
  // Lightning comes while the cell is mature. Each stroke has a fixed place
  // under the cloud, so the flash and the thunder agree on the range.
  const gap = 5.2 + 3.6 * c
  const k = Math.floor((age - GROW * 0.6) / gap)
  if (k >= 0) {
    const at = GROW * 0.6 + k * gap + 1.4 * unit(mix(seed, i + 31 * n, j, 100 + k))
    if (age >= at && e > 0.5) {
      const turn = TAU * unit(mix(seed, i, j + 17 * n, 200 + k)),
        out = 0.62 * cell.r * Math.sqrt(unit(mix(seed, i + n, j, 300 + k)))
      cell.since = age - at
      cell.strike = { x: cell.x + Math.cos(turn) * out, z: cell.z + Math.sin(turn) * out, k }
    }
  }
  return cell
}

// ── Spells ──
// One spell of weather follows another, about two to a day at sea. Which one
// comes is drawn from the odds for that coast in that monsoon.
export const SPELL = 84
// wind: beside the ordinary breeze. sea: how far the swell is raised, or laid.
// The rest run from 0 to 1.
export const spells = {
  fair: { wind: 1, cloud: 0, drizzle: 0, mist: 0, dust: 0, sea: 0 },
  airs: { wind: 0.5, cloud: 0, drizzle: 0, mist: 0.1, dust: 0, sea: -0.5 },
  mist: { wind: 0.66, cloud: 0.2, drizzle: 0, mist: 1, dust: 0, sea: -0.35 },
  drizzle: { wind: 0.95, cloud: 0.86, drizzle: 0.42, mist: 0.26, dust: 0, sea: 0.12 },
  wind: { wind: 1.42, cloud: 0.14, drizzle: 0, mist: 0, dust: 0, sea: 0.6 },
  dust: { wind: 1.26, cloud: 0, drizzle: 0, mist: 0.5, dust: 1, sea: 0.3 },
  gale: { wind: 2.05, cloud: 0.98, drizzle: 0.7, mist: 0.26, dust: 0, sea: 1.15 },
}
// Fair weather counts 4 everywhere. These are the others beside it: first the
// months of the south-west monsoon, then those of the north-east. Dampier's
// Discourse of Trade-Winds (1699) has the hot land wind that raises the sand at
// Madras from June to August, the same wind on the Malabar side from December to
// February and in the Persian Gulf in summer, the strong south-westers in the Red
// Sea, and the violent wet northers about Mozambique. The rest follows the modern
// climate of each coast.
const FAIR = 4
const climate = {
  mannar: [
    { wind: 3, drizzle: 0.6 },
    { drizzle: 2.6, mist: 1.2, gale: 0.3 },
  ],
  goa: [
    { drizzle: 4, wind: 2, gale: 0.7 },
    { mist: 2.4, airs: 1, dust: 0.6 },
  ],
  lahari: [
    { wind: 3, dust: 1.4, drizzle: 0.8 },
    { mist: 2.6, airs: 1 },
  ],
  mozambique: [
    { wind: 2, mist: 0.6 },
    { drizzle: 2, wind: 1, gale: 0.7 },
  ],
  mombasa: [
    { drizzle: 1.8, wind: 1.8 },
    { wind: 1, airs: 1.2, mist: 0.5 },
  ],
  mocha: [
    { wind: 3, dust: 2.2 },
    { wind: 1, airs: 1.2, dust: 0.5 },
  ],
  muscat: [
    { dust: 2, airs: 1.6, mist: 0.8 },
    { wind: 1.3, airs: 1, drizzle: 0.3 },
  ],
  surat: [
    { drizzle: 3.4, wind: 2, gale: 0.6 },
    { mist: 2, airs: 1.2 },
  ],
  madras: [
    { dust: 2.4, airs: 1, drizzle: 0.5 },
    { drizzle: 2.6, wind: 1, gale: 0.8 },
  ],
  aceh: [
    { wind: 1.6, drizzle: 2 },
    { drizzle: 2.2, mist: 1, airs: 0.8 },
  ],
  melaka: [
    { airs: 1.6, drizzle: 1.4, mist: 1.4 },
    { drizzle: 2.4, mist: 1.4, airs: 0.8 },
  ],
  batavia: [
    { airs: 1.4, mist: 1.4 },
    { drizzle: 3.2, wind: 1.2, gale: 0.3 },
  ],
}
const placeOf = (s) => (s.port >= 0 ? s.port : (s.foreignSea ?? (s.z > 500 ? 1 : s.z < -500 ? 2 : 0)))
function drawn(s, n) {
  // A voyage begins in fair weather, and the first gale is some days off.
  if (n < 1) return 'fair'
  const place = placeOf(s),
    odds = Object.entries(climate[entries[place]?.slug]?.[southwest(s.seed, s.ship?.day ?? 0) ? 0 : 1] ?? {})
  let at = unit(mix(s.seed, place + 601, n, 29)) * odds.reduce((sum, [, w]) => sum + w, FAIR)
  for (const [kind, w] of odds) if ((at -= w) < 0) return kind === 'gale' && n < 6 ? 'wind' : kind
  return 'fair'
}
// The wind gets up before a gale and goes down after it.
export function spellAt(s, n) {
  const kind = drawn(s, n)
  return kind !== 'gale' && (drawn(s, n + 1) === 'gale' || drawn(s, n - 1) === 'gale') ? 'wind' : kind
}
// Mist gathers through the night and burns off in the forenoon.
const burn = (hour) => 0.24 + 0.76 * (1 - smooth(7.5, 11.5, hour) * (1 - smooth(18, 23, hour)))
// The spell over the traveller: what it is, how far on, and what follows.
export function spell(s) {
  const at = Math.max(0, skyClock(s)) / SPELL,
    n = Math.floor(at),
    f = at - n,
    k = smooth(0.7, 1, f)
  const kind = spellAt(s, n),
    next = spellAt(s, n + 1),
    a = spells[kind],
    b = spells[next]
  const air = {}
  for (const key in a) air[key] = a[key] + (b[key] - a[key]) * k
  const hour = ((((s.ship?.day ?? 0) % 1) + 1) * 24 + 8) % 24
  // Mist lies in banks. It thickens and thins as they go by.
  const bank =
    0.84 +
    0.16 * Math.sin(s.x * 0.031 + skyClock(s) * 0.09 + s.seed) * Math.sin(s.z * 0.026 - skyClock(s) * 0.06)
  air.mist *= bank * (1 - (1 - air.dust) * (1 - burn(hour)))
  // Only a wind of this weight is a gale. A squall's gust is over in a minute.
  air.gale = smooth(1.55, 1.98, air.wind)
  return { ...air, kind: k < 0.5 ? kind : next, next, left: (1 - f) * SPELL }
}

const cache = [null, null]
let turnover = 0
// Cells close enough to see, nearest first.
export function squalls(s) {
  const sky = skyClock(s)
  for (const hit of cache)
    if (
      hit &&
      hit.s === s.seed &&
      hit.t === s.time &&
      hit.sky === sky &&
      hit.p === s.port &&
      hit.w === s.wind &&
      hit.x === s.x &&
      hit.z === s.z &&
      hit.o === overhead(s)
    )
      return hit.list
  const heading = track(s),
    ux = Math.sin(heading),
    uz = -Math.cos(heading)
  const span = SIGHT + (SPEED * LIFE) / 2 + 0.35 * SPACING
  const list = []
  for (let i = Math.floor((s.x - span) / SPACING); i <= Math.floor((s.x + span) / SPACING); i++)
    for (let j = Math.floor((s.z - span) / SPACING); j <= Math.floor((s.z + span) / SPACING); j++) {
      const c = cellAt(s.seed, sky, i, j, ux, uz)
      if (!c || c.e <= 0) continue
      if (c.strike) c.flash = s.time - c.since / pace(s)
      c.d = Math.hypot(c.x - s.x, c.z - s.z)
      if (c.d < SIGHT) list.push(c)
    }
  // A stormy landfall keeps the squall that a captain chose to race.
  const o = overhead(s)
  if (o > 0)
    list.push({ id: 'landfall', x: s.x, z: s.z, r: 60, e: o, ux, uz, age: GROW, d: 0, flash: -Infinity })
  list.sort((a, b) => a.d - b.d)
  cache[turnover] = { s: s.seed, t: s.time, sky, p: s.port, w: s.wind, x: s.x, z: s.z, o, list }
  turnover = 1 - turnover
  return list
}
function overhead(s) {
  const a = s.ship?.trade?.approach
  return a?.racing && a.risk === 2 && s.port === -1 ? clamp((16 - a.elapsed) / 7, 0, 1) : 0
}

// What one cell does to the air at a point.
export function influence(c, x, z) {
  const dx = x - c.x,
    dz = z - c.z,
    d = Math.hypot(dx, dz),
    q = d / c.r
  if (q > REACH) return null
  // Cosine of the bearing from the cell's own heading. Ahead is 1.
  const ahead = d > 0.01 ? (dx * c.ux + dz * c.uz) / d : 1
  const rain = c.e * (1 - smooth(0.6, 1.04, q))
  const band = smooth(0.3, 0.95, q) * (1 - smooth(1.2, 2, q))
  const front = c.e * band * (0.3 + 0.7 * smooth(-0.35, 0.55, ahead))
  const lull = c.e * smooth(0.25, 0.85, -ahead) * smooth(0.95, 1.25, q) * (1 - smooth(2.3, 3.3, q))
  // The outflow fans out from the rain and leans the way the cell travels.
  let fx = c.ux * 0.8 + (d > 0.01 ? (dx / d) * 0.6 * Math.min(1, q) : 0),
    fz = c.uz * 0.8 + (d > 0.01 ? (dz / d) * 0.6 * Math.min(1, q) : 0)
  const n = Math.hypot(fx, fz) || 1
  return { rain, front, lull, ahead, d, q, fx: fx / n, fz: fz / n }
}

const blank = { rain: 0, front: 0, lull: 0 }
// The air for a scene that has no weather of its own, such as the title.
export const still = {
  ...blank,
  ...spells.fair,
  kind: 'fair',
  gale: 0,
  wet: 0,
  force: 1,
}
const memo = [null, null]
let flip = 0
// The air at the traveller's position.
export function weather(s) {
  for (const hit of memo)
    if (
      hit &&
      hit.s === s.seed &&
      hit.t === s.time &&
      hit.sky === skyClock(s) &&
      hit.x === s.x &&
      hit.z === s.z &&
      hit.w === s.wind &&
      hit.p === s.port &&
      hit.day === s.ship?.day
    )
      return hit.air
  const base = prevailing(s),
    over = spell(s)
  let rain = 0,
    front = 0,
    lull = 0,
    gx = 0,
    gz = 0,
    lead = null,
    felt = blank
  for (const c of squalls(s)) {
    const f = influence(c, s.x, s.z)
    if (!f) continue
    const push = 1.75 * f.front + 1.15 * f.rain
    gx += f.fx * push
    gz += f.fz * push
    rain = Math.max(rain, f.rain)
    front = Math.max(front, f.front)
    lull = Math.max(lull, f.lull)
    if (!lead || f.rain + f.front + f.lull > felt.rain + felt.front + felt.lull) {
      lead = c
      felt = f
    }
  }
  const calm = over.wind * (1 - 0.72 * lull) * (1 - 0.35 * rain)
  // Wind under the rain comes in flaws. The swing is small beside the shift
  // that the front brings.
  const flaw = 0.26 * rain * Math.sin(s.time * 1.9 + s.seed)
  const wx = Math.sin(base) * calm + gx,
    wz = -Math.cos(base) * calm + gz
  const air = {
    ...over,
    // A squall darkens and wets whatever weather it crosses, and raises the sea.
    cloud: Math.max(over.cloud, rain),
    wet: Math.max(over.drizzle, rain),
    sea: over.sea + Math.max(0, 1 - over.sea) * rain,
    rain,
    front,
    lull,
    force: Math.hypot(wx, wz),
    angle: Math.atan2(wx, -wz) + flaw,
    cell: lead,
    felt,
  }
  memo[flip] = {
    s: s.seed,
    t: s.time,
    sky: skyClock(s),
    x: s.x,
    z: s.z,
    w: s.wind,
    p: s.port,
    day: s.ship?.day,
    air,
  }
  flip = 1 - flip
  return air
}

// The cell a lookout would report: the nearest one, with how it bears from
// the bow, how far off the rain is and whether its track will cross the ship.
export function sighting(s, speed = 0) {
  const list = squalls(s)
  const c = list.find((q) => q.id !== 'landfall' && q.e > 0.25)
  if (!c) return null
  const dx = c.x - s.x,
    dz = c.z - s.z
  const bearing = Math.atan2(dx, -dz)
  // Closest approach if both hold their present course and speed.
  const go = SPEED * pace(s)
  const vx = c.ux * go - Math.sin(s.heading) * speed,
    vz = c.uz * go + Math.cos(s.heading) * speed
  const v2 = vx * vx + vz * vz
  const eta = v2 > 0.01 ? clamp(-(dx * vx + dz * vz) / v2, 0, 90) : 0
  const miss = Math.hypot(dx + vx * eta, dz + vz * eta)
  const range = Math.max(0, c.d - c.r)
  return {
    cell: c,
    bearing,
    off: wrapAngle(bearing - s.heading),
    range,
    eta,
    miss,
    closing: eta > 0.5 && miss < c.d - 4,
    crossing: eta > 0.5 && miss < c.r * 1.1,
  }
}
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Where something lies from the bow, in the words a seaman of 1679 would use.
export function quarter(off) {
  const a = Math.abs(off),
    side = off < 0 ? 'larboard' : 'starboard'
  if (a < 0.2) return 'dead ahead'
  if (a > 2.94) return 'right astern'
  if (a < 1.18) return 'on the ' + side + ' bow'
  if (a < 1.96) return 'on the ' + side + ' beam'
  return 'on the ' + side + ' quarter'
}

// The newest lightning stroke near the traveller and the seconds its thunder
// takes to arrive.
export function lightning(s) {
  let best = null
  for (const c of squalls(s))
    if (c.strike && (!best || c.flash > best.at)) {
      const d = Math.hypot(c.strike.x - s.x, c.strike.z - s.z)
      best = {
        id: c.id + '/' + c.strike.k,
        at: c.flash,
        x: c.strike.x,
        z: c.strike.z,
        d,
        delay: (d * METRES) / 343,
        cell: c,
      }
    }
  return best
}

// How much of the usual distance can be seen through this air.
export const clearView = (air) => 1 - 0.7 * air.mist
// The air as the helm needs it: a state, a title and a line of advice. Every
// interface reads the wind from here so they cannot disagree.
export function reading(s, mode = s.ship?.mode) {
  const w = weather(s)
  const off = wrapAngle(w.angle - s.heading),
    along = Math.cos(off),
    abeam = Math.abs(Math.sin(off)),
    reef = mode === 1
  // The same test as surfing() in world.js. A reefed ship is not running.
  const ride = !reef && (w.front > 0.4 || w.rain > 0.4) && along > 0.64
  // What the wind is worth in speed. Repeats the wind term in passage.js sailing().
  const gain = Math.round(
    (0.26 * Math.min(w.force, 1) -
      0.28 +
      along * (0.265 * w.force ** 0.8 + 0.18 * w.rain) +
      0.14 * abeam * abeam * Math.min(w.force, 1.5)) *
      100,
  )
  const worth = (gain < 0 ? '−' : '+') + Math.abs(gain) + '% speed'
  const wet = reef ? 'Collecting rain' : 'Reef to fill the jars'
  // The spell, when no squall has the say.
  const spelled =
    w.gale > 0.5
      ? 'gale'
      : w.lull > 0.4
        ? 'lee'
        : w.drizzle > 0.2
          ? 'drizzle'
          : w.mist > 0.3
            ? w.dust > 0.5
              ? 'dust'
              : 'mist'
            : w.wind > 1.24
              ? 'wind'
              : w.wind < 0.72
                ? 'airs'
                : 'fair'
  const state = ride
    ? 'ride'
    : w.rain > 0.4
      ? 'squall'
      : w.front > 0.4
        ? 'front'
        : w.rain > 0.24
          ? 'rain'
          : spelled
  const title = {
    ride: 'Run before it',
    squall: 'Squall',
    front: 'Gust front',
    rain: 'Rain',
    gale: 'Gale',
    lee: 'Light airs',
    airs: 'Light airs',
    drizzle: 'Drizzle',
    mist: 'Mist',
    dust: 'Dust haze',
    wind: 'High wind',
    fair: along > 0.5 ? 'Tailwind' : along < -0.5 ? 'Headwind' : 'Beam wind',
  }[state]
  const sub =
    w.rain > 0.24
      ? wet
      : state === 'ride'
        ? 'Gust for extra speed'
        : (state === 'front' || state === 'gale') && abeam > 0.72 && !reef
          ? 'Ease the sheet, bear away or reef'
          : state === 'drizzle' && reef
            ? wet
            : worth
  // A cloud worth watching: grown, within a few minutes' sail and not yet overhead.
  let near = null
  const seen = w.rain > 0.1 ? null : sighting(s, s.port < 0 ? 8 : 0)
  if (seen && seen.cell.e >= 0.4 && seen.range <= clearView(w) * 260)
    near = {
      where: quarter(seen.off),
      bearing: seen.bearing,
      eta: seen.eta,
      crossing: seen.crossing,
      closing: seen.closing,
      range: seen.range,
    }
  return { state, title, sub, gain, off, angle: w.angle, near }
}
