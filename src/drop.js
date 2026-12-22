// What happens between leaving a height and meeting the ground or the water.
// The fall is simulated ahead, so the body can prepare: a diver turns over at
// the pace that brings the hands in first, and a tucked diver has to open out
// in time. The outcome depends on height, attitude, and what is below.
import { waveHeight, sandBank, strandHeight } from './tide.js'
import { squall, clamp, wrap } from './world.js'
import { bed, inBay } from './swimming.js'
import { ground, surfaceAt, canStep } from './parkour.js'
import { solidsAt } from './solids.js'
import { brink } from './footwork.js'
import { portPlan } from './portPlan.js'
import { vitality, harm, die } from './survival.js'
import { slowSky } from './squalls.js'
import { vouch } from './goodname.js'
import { burst } from './action.js'
const { sin, cos, PI, abs, hypot, max, min, exp, ceil, round, floor } = Math
const TAU = PI * 2
const G = 22
const STEP = 0.05
const ease = (f) => f * f * (3 - 2 * f)

// Heights are measured from the top of the arc.
export const heightOf = (v) => (v * v) / (2 * G)
// Water needed to stop safely, by how the body goes in.
export const needs = {
  head: (h) => 0.9 + 0.15 * h,
  feet: (h) => 0.6 + 0.1 * h,
  ball: (h) => 0.5 + 0.08 * h,
  flat: () => 0.45,
}
// Harm from the surface itself. A clean line cuts through; a flat one stops.
const slap = {
  head: (h) => (h - 13) * 6,
  feet: (h) => (h - 16) * 6,
  ball: (h) => (h - 9) * 7,
  flat: (h) => (h - 2.6) * 6.4,
}

// Depth of open water at a place, or 0 on land.
export function waterAt(s, x = s.x, z = s.z) {
  if (s.port < 0 || s.room || s.trial) return 0
  if (s.port < 3) {
    const d = -bed(s, x, z)
    return d > 0.25 && inBay(s, x, z) ? d : 0
  }
  if (s.country) return 0
  const plan = portPlan(s.port)
  const d = plan.distance(x, z)
  if (d >= 1.1 || plan.free(x, z)) return 0
  // The sand shelves, then falls away.
  const sand = strandHeight(sandBank(d, x, z))
  return sand > -0.3 ? 0 : min(9, 0.3 - (sand + 0.3) * 2.4)
}
export function foresee(s, vx, vz, vy, top = s.y) {
  const p = Object.create(s)
  let y = s.y
  for (let t = STEP; t < 5; t += STEP) {
    vy -= G * STEP
    y += vy * STEP
    top = max(top, y)
    if (vy > 0) continue
    p.x = s.x + vx * t
    p.z = s.z + vz * t
    p.y = y
    const roof = y > 3 && surfaceAt(s.port, p.x, p.z, s.country)
    const depth = roof && y > roof.y - 0.7 ? 0 : waterAt(p)
    if (depth) {
      if (y <= 0) return { water: true, depth, t, x: p.x, z: p.z, y: 0, height: top, vy }
      continue
    }
    const floor = ground(p)
    if (y <= floor) return { water: false, depth: 0, t, x: p.x, z: p.z, y: floor, height: top - floor, vy }
  }
  return null
}
// What a jump from here would come to, for the prompt at an edge.
export function prospect(s) {
  if (s.port < 0 || s.room || s.below || s.trial) return ''
  const dx = sin(s.yaw),
    dz = -cos(s.yaw)
  const near = waterAt(s, s.x + dx * 2.6, s.z + dz * 2.6) > 0
  if (!(s.y > 1 && near) && !brink(s, s.yaw, 2.2, 2.2)) return ''
  const q = foresee(s, dx * 6.3, dz * 6.3, 8.65)
  if (!q) return ''
  const height = round(q.height) + ' m'
  // From a beach one wades in. A dive wants an edge.
  const beach = s.port >= 3 && s.y < 3 && portPlan(s.port).strand(s.x + dx * 1.3, s.z + dz * 1.3) != null
  if (q.water && s.y > 0.9 && !beach) {
    if (q.depth >= needs.head(q.height)) return '<kbd>Space</kbd> Dive · ' + height
    // A run carries further out.
    const far = foresee(s, dx * 10.1, dz * 10.1, 9.28)
    if (far?.water && far.depth >= needs.head(far.height))
      return 'Run and <kbd>Space</kbd> to dive · ' + height
    return q.depth >= needs.feet(q.height)
      ? '<kbd>Space</kbd> Jump in · ' + height + ' · too shallow to dive'
      : 'Shallow water below · ' + height
  }
  if (q.water || q.height < 5) return ''
  return q.height > 10.8
    ? 'Deadly drop · ' + height
    : 'Long drop · ' + height + ' · <kbd>X</kbd> just before landing to roll'
}
// The same line, for the keys that work in the air over water.
export function midair(g) {
  const a = g.air
  if (!a?.style || a.eta < 0.2 || a.from < 2.2) return ''
  return a.style === 'tuck' ? '<kbd>X</kbd> Open out before the water' : '<kbd>X</kbd> Tuck'
}

export function airborne(g, dt, mag) {
  const s = g.s
  if (!g.jumpCount || g.swimming || s.trial || g.kites || g.motion || g.reel) {
    g.air = null
    return
  }
  const a = (g.air ??= { t: 0, top: s.y, from: s.y, style: '', angle: 0, next: 0, eta: 9, seen: null })
  a.t += dt
  a.eta -= dt
  a.top = max(a.top, s.y)
  if (a.t >= a.next) {
    a.next = a.t + 0.1
    const q = (a.seen = foresee(s, g.vx, g.vz, g.vertical, a.top))
    if (q) {
      a.eta = q.t
      a.drop = q.height
      a.end = PI / 2 + Math.atan2(-q.vy, hypot(g.vx, g.vz) + 0.01)
      if (!a.style && q.water && a.from > 0.9 && q.t > 0.42) {
        const deep = q.depth >= needs.head(q.height)
        a.style = deep && (mag > 0.25 || g.speed > 2.5) ? 'dive' : 'feet'
        a.t0 = a.t
        a.T = q.t
        a.a0 = a.angle
        // Even from a stand, the push carries a diver clear of the edge.
        const v = hypot(g.vx, g.vz)
        if (a.style === 'dive' && v < 3.3) {
          g.vx = sin(s.heading) * 3.3
          g.vz = -cos(s.heading) * 3.3
        }
      } else if (!q.water && a.style && a.angle < 1.1) {
        // It will be land after all. Come back upright.
        a.style = ''
      }
    }
  }
  if (a.style === 'dive') {
    // Follow the arc: up and out, over the top, then line up with the fall.
    a.T += (a.t - a.t0 + a.eta - a.T) * min(1, dt * 6)
    const f = clamp((a.t - a.t0) / max(0.1, a.T * 0.96), 0, 1)
    a.angle = a.a0 + (a.end - a.a0) * ease(f)
  } else if (a.style === 'tuck') {
    a.angle += dt * 9.8 * min(1, (a.t - a.t0) / 0.12)
  } else if (a.style === 'open') {
    a.angle += dt * 2.1
    if (a.eta < 0.42) {
      const dev = lineUp(a).dev
      if (abs(dev) < 1.02) a.angle += clamp(dev, -dt * 3.6, dt * 3.6)
    }
  } else a.angle *= exp(-dt * 7)
}
// The nearest clean way in: hands first along the path, or feet first.
function lineUp(a) {
  const head = wrap(a.end - a.angle),
    feet = wrap(-a.angle)
  return abs(head) < abs(feet) ? { way: 'head', dev: head } : { way: 'feet', dev: feet }
}
// Roll, in the air over water: tuck, and again to open out.
export function tuck(g) {
  const a = g.air
  if (!a?.style || a.eta < 0.14) return false
  if (a.style === 'tuck') {
    a.style = 'open'
  } else {
    a.style = 'tuck'
    a.t0 = a.t
  }
  g.emit('whoosh')
  return true
}
const counts = [
  '',
  'Half',
  'Somersault',
  'One and a half',
  'Double',
  'Two and a half',
  'Triple',
  'Three and a half',
]
export function turnsOf(a) {
  return a ? round(a.angle / PI) : 0
}

// First contact with water deep enough to swim in.
export function enter(g, speed, depth) {
  const s = g.s,
    a = g.air,
    h = heightOf(speed)
  let way = 'feet'
  if (a?.style === 'tuck') way = 'ball'
  else if (a?.style) {
    const { way: aim, dev } = lineUp(a)
    way = abs(dev) < 0.62 ? aim : 'flat'
  }
  const short = max(0, 1 - depth / needs[way](h))
  let loss = max(0, slap[way](h))
  const bottom = short > 0.12 && h > 2.2
  if (bottom) loss += short * (way === 'head' ? 95 : 46) * min(1.4, h / 5)
  const turns = turnsOf(a)
  // A clean line leaves a tall narrow plume, a flat one a wide sheet.
  const spray = g.splashes.findLast((q) => q.kind === 'plunge')
  if (spray && a?.style) {
    const [much, tall, wide] = {
      head: [0.8, 1.35, 0.55],
      feet: [1, 1.2, 0.8],
      ball: [1.5, 1.1, 1.25],
      flat: [1.4, 0.75, 1.6],
    }[way]
    Object.assign(spray, { power: spray.power * much, tall, wide })
  }
  g.plunged = { t: s.time, way, h, speed, angle: a ? wrap(a.angle) : 0, turns }
  g.air = null
  if (!a?.style || s.trial) return way
  const height = round(h)
  const cause = bottom
    ? 'Struck the bottom after a fall of ' + height + ' metres'
    : 'Hit the water from ' + height + ' metres'
  const lost = hurt(g, loss, cause, true)
  if (g.fallen) return way
  const words = []
  if (bottom && lost) words.push('Struck the bottom')
  else if (way === 'flat') words.push(h > 2.6 ? 'Flat on the water' : 'Awkward entry')
  else if (way === 'ball') words.push('Tucked entry')
  else {
    if (turns > 1) words.push(counts[min(turns, counts.length - 1)])
    if (way === 'head') words.push(turns > 1 ? 'clean entry' : 'Clean dive')
    else words.push(turns > 1 ? 'feet first' : 'Feet first')
  }
  if (h > 2.8) words.push(height + ' m')
  if (lost) words.push('−' + lost + ' health')
  if (h > 2.8 || lost) {
    if (!lost && way !== 'flat') praise(g, h, way, turns, words)
    g.notice(words.join(' · '))
  }
  return way
}
function praise(g, h, way, turns, words) {
  const s = g.s
  if (way === 'ball' || h < 4.4) return
  const score = round((h + max(0, turns - 1) * 1.5 + (way === 'head' ? 1 : 0)) * 10) / 10
  const best = (s.dives ??= {})
  if (score > (best[s.port] ?? 0) + 0.4) {
    if (best[s.port]) words.push('your best here')
    best[s.port] = score
    g.emit('chime')
  }
  if (way === 'head' && vouch(s, 'dive')) g.emit('save')
}

// Meeting the ground. `rolled` is a roll timed to the landing.
export function fall(g, velocity, rolled) {
  const s = g.s
  const a = g.air
  g.air = null
  if (s.trial || g.kites) return
  // Shallow water takes off some of the speed, but not much.
  const h = heightOf(velocity) * exp(-1.1 * min(1, g.wading || 0))
  const over = a?.style ? abs(wrap(a.angle)) : 0
  const moving = g.speed > 3.4
  if (h < 3 && over < 0.8) return
  let loss = rolled ? max(0, h - 6.2) * 11 : max(0, h - 5) * 17
  if (over >= 0.8) loss += (over > 2 ? 45 : 18) * min(1.5, h / 4)
  const height = round(h)
  if (!(g.wading > 0.05)) {
    burst(g, { x: s.x, y: s.y + 0.05, z: s.z }, 'dust')
    if (h > 5)
      burst(g, { x: s.x + sin(s.heading) * 0.4, y: s.y + 0.05, z: s.z - cos(s.heading) * 0.4 }, 'dust')
  }
  const lost = hurt(g, loss, 'Fell from a height of ' + height + ' metres')
  if (g.fallen) return
  if (loss > 0 && !rolled) sprawl(g)
  const land = (kind, dur) => (g.landed = { kind, dur, t: 0, side: sin(g.stride) > 0 ? 1 : -1, h })
  if (rolled) {
    if (lost) g.notice('Rolled on impact · −' + lost + ' health')
    return
  }
  if (loss > 26 || over >= 0.8) land('sprawl', 1.62)
  else if (loss > 0) land('knees', 1.04)
  else if (h > 4.2) land(moving ? 'stumble' : 'hard', moving ? 0.62 : 0.6)
  else land(moving ? 'absorb' : 'deep', moving ? 0.32 : 0.42)
  if (lost)
    g.notice(
      (over >= 0.8 ? 'Bad fall' : 'Hard landing') +
        ' · −' +
        lost +
        ' health' +
        (s.life.limp ? ' · limping' : ''),
    )
}
// Room to go down at full length. Beside a wall the body turns along it.
function sprawl(g) {
  const s = g.s,
    solids = solidsAt(s)
  const clear = (a) =>
    [0.55, 1.15].every((r) => {
      const x = s.x + sin(a) * r,
        z = s.z - cos(a) * r
      return abs(ground(s, x, z) - s.y) < 0.12 + 0.25 * r && canStep(s, x, z) && !solids?.touch(x, s.y, z)
    })
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5, PI])
    if (clear(s.heading + turn)) return void (s.heading += turn)
}
function hurt(g, loss, cause, wet = false) {
  const s = g.s,
    l = vitality(s)
  loss = ceil(loss)
  if (loss <= 0 || l.over || l.safe > s.time) return 0
  if (loss >= l.health) {
    l.health = 0
    if (!wet) sprawl(g)
    g.fallen = { t: 0, cause, wet, side: sin(g.stride) > 0 ? 1 : -1 }
    g.vx = g.vz = g.speed = g.vertical = g.roll = g.landing = g.jumpCount = g.bound = g.sprint = 0
    g.attack = g.motion = g.reel = g.landed = g.skid = null
    g.emit('thud', 4)
    return loss
  }
  harm(g, loss, cause)
  if (loss >= 8) l.limp = min(45, max(l.limp || 0, 0) + 7 + loss * 0.5)
  return loss
}
// The world goes on for a moment before the page comes up.
export function collapse(g, dt) {
  const f = g.fallen
  g.s.time += dt
  slowSky(g.s, dt)
  f.t += dt
  if (f.wet) g.s.y += (waveHeight(g.s.x, g.s.z, g.s.time, squall(g.s)) - 1.02 - g.s.y) * min(1, dt * 3)
  if (f.t > 1.75) die(g, f.cause)
}
// How much of the stride is left while getting up, and on a bad ankle.
export function recovery(g, dt) {
  const l = g.s.life
  if (l?.limp > 0) l.limp = max(0, l.limp - dt)
  const q = g.landed
  if (!q) return 1
  q.t += dt
  if (q.t >= q.dur || g.jumpCount || g.swimming) {
    g.landed = null
    return 1
  }
  const f = q.t / q.dur
  if (q.kind === 'sprawl' || q.kind === 'knees') return f < 0.74 ? 0 : (f - 0.74) * 3
  if (q.kind === 'hard') return f < 0.45 ? 0 : (f - 0.45) * 1.8
  if (q.kind === 'deep') return 0.35 + 0.65 * f
  if (q.kind === 'stumble') return 0.55 + 0.35 * f
  return 0.86
}
export const floored = (g) =>
  !!g.fallen || (!!g.landed && g.landed.dur > 0.5 && g.landed.t < g.landed.dur * 0.6)
