// Squalls are places. Each one is a rain cell under a dark cloud base. A gust
// front runs ahead of the rain and blows the way the cloud is travelling. The
// water in its wake has light air until the prevailing wind fills in again.
// Cells travel about thirty degrees to the right of the surface wind, as
// sailors north of the line expect.
//
// Everything here is a function of the seed, the game clock and a position.
// A save holds no weather, and a reload shows the same sky.
import { entries } from './gazetteer.js'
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
      hit.w === s.wind
    )
      return hit.air
  const base = prevailing(s)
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
  const calm = (1 - 0.72 * lull) * (1 - 0.35 * rain)
  // Wind under the rain comes in flaws. The swing is small beside the shift
  // that the front brings.
  const flaw = 0.26 * rain * Math.sin(s.time * 1.9 + s.seed)
  const wx = Math.sin(base) * calm + gx,
    wz = -Math.cos(base) * calm + gz
  const air = {
    rain,
    front,
    lull,
    force: Math.hypot(wx, wz),
    angle: Math.atan2(wx, -wz) + flaw,
    cell: lead,
    felt,
  }
  memo[flip] = { s: s.seed, t: s.time, sky: skyClock(s), x: s.x, z: s.z, w: s.wind, air }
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
  const state = ride
    ? 'ride'
    : w.rain > 0.4
      ? 'squall'
      : w.front > 0.4
        ? 'front'
        : w.rain > 0.24
          ? 'rain'
          : w.lull > 0.4
            ? 'lee'
            : 'fair'
  const title = {
    ride: 'Run before it',
    squall: 'Squall',
    front: 'Gust front',
    rain: 'Rain',
    lee: 'Light airs',
    fair: along > 0.5 ? 'Tailwind' : along < -0.5 ? 'Headwind' : 'Beam wind',
  }[state]
  const sub =
    w.rain > 0.24
      ? wet
      : state === 'ride'
        ? 'Gust for extra speed'
        : state === 'front' && abeam > 0.72 && !reef
          ? 'Ease the sheet, bear away or reef'
          : worth
  // A cloud worth watching: grown, within a few minutes' sail and not yet overhead.
  let near = null
  const seen = w.rain > 0.1 ? null : sighting(s, s.port < 0 ? 8 : 0)
  if (seen && seen.cell.e >= 0.4 && seen.range <= 260)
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
