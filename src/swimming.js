import { squall } from './world.js'
import { bank, ports, smooth, seaBounds } from './coasts.js'
import { waveHeight } from './tide.js'
import { clamp, floor } from './world.js'

const { sin, cos, PI, hypot } = Math
// Use still depth to decide when the feet leave the ground. A single passing
// breaker can lift a swimmer but shouldn't keep changing the control scheme.
export function bed(s, x = s.x, z = s.z) {
  const h = floor(s.port, x, z)
  return h < 0 ? Math.max(h, 0.24 * bank(s.port, x, z)) : h
}
export function nearBoat(s, x = s.x, z = s.z) {
  const p = ports[s.port],
    b = s.moor ?? p.dock
  const dx = x - b.x - (s.moor ? 0 : 3.86),
    dz = z - b.z
  const a = s.moor ? PI * 0.42 : 0
  const side = dx * cos(a) - dz * sin(a),
    fore = dx * sin(a) + dz * cos(a)
  return hypot(side / 1.36, fore / 3.54)
}
export function inBay(s, x, z) {
  if (x < seaBounds[0] || x > seaBounds[1] || z < seaBounds[2] || z > seaBounds[3]) return false
  if (bank(s.port, x, z) < -18) return false
  for (let j = 0; j < 3; j++) if (j !== s.port && bank(j, x, z) > -2.6) return false
  return true
}
export function waterStep(g, x, z) {
  const s = g.s
  if (g.kites || g.local?.held || bed(s, x, z) >= 0.16 || !inBay(s, x, z)) return false
  if (nearBoat(s, x, z) < 1 && nearBoat(s, x, z) < nearBoat(s)) return false
  return true
}
export function resetWater(g) {
  g.swimming = false
  g.wading = g.stroke = g.kick = g.kickWait = g.splashWait = g.glide = 0
  g.sink = g.struck = null
  g.splashes = []
  g.prints = []
}
export function restoreWater(g) {
  resetWater(g)
  const s = g.s
  if (s.port < 0 || s.room || s.below || s.trial || s.y > 0.5) return
  const bottom = bed(s)
  if (bottom < 0.16 && inBay(s, s.x, s.z)) {
    g.swimming = bottom <= -0.94 && s.y < -0.4
    g.wading = clamp(waveHeight(s.x, s.z, s.time, squall(s)) - s.y, 0, 1)
  }
}
function foot(s, side, w, along) {
  return {
    x: s.x + cos(s.heading) * side * w + sin(s.heading) * along,
    z: s.z + sin(s.heading) * side * w - cos(s.heading) * along,
    t: s.time,
    a: s.heading,
    port: s.port,
    side,
  }
}
function splash(g, kind, power, side = 0) {
  const s = g.s,
    stroke = kind === 'stroke'
  const q = foot(s, side, stroke ? 0.39 : 0.14, stroke ? 0.24 + 0.46 * g.glide : 0.05)
  q.y = waveHeight(q.x, q.z, q.t, squall(s))
  q.power = power
  // A forward step carries the sheet ahead of the foot. The hand pulls water aft.
  q.vx = g.vx * (stroke ? -0.19 : 0.36)
  q.vz = g.vz * (stroke ? -0.19 : 0.36)
  q.kind = kind
  g.splashes.push(q)
  if (g.splashes.length > 8) g.splashes.shift()
  g.splashWait = 0.105
  g.emit('splash', q)
}
export function strideContact(g) {
  const s = g.s,
    side = Math.floor(g.stride / PI) % 2 ? 1 : -1
  if (g.wading > 0.012) {
    if (!g.splashWait) splash(g, 'step', 0.33 + 0.055 * g.speed + 0.18 * g.wading, side)
  } else {
    g.emit('step')
    if (s.y > 0.01 && s.y < 1.16 && !s.trial && !g.kites) {
      g.prints.push({ ...foot(s, side, 0.124, 0.05), y: s.y })
      if (g.prints.length > 14) g.prints.shift()
    }
  }
}
export function kickOff(g) {
  if (g.kickWait > 0) return
  g.kick = 0.42
  g.kickWait = 1.18
  splash(g, 'kick', 1.02)
}
export function swimSpeed(g, mag, input) {
  if (!g.swimming) return 0
  return mag * (input.slow ? 1.6 : input.sprint ? 4.45 : 3.22) + 5.6 * Math.sin((PI * g.kick) / 0.42)
}
// Depth below the resting level, with drag on the way down and buoyancy.
function under(g, dt, room) {
  const q = g.sink
  q.v += dt * (q.d < 0 ? 9 : -7.2 - 0.95 * q.v * Math.abs(q.v))
  q.d += q.v * dt
  if (q.d > room) {
    q.d = room
    q.v = Math.min(0, q.v)
  }
  if (q.v < 0 && q.d < 0.02) {
    g.sink = null
    if (g.s.time - (g.plunged?.t ?? -9) > 0.5 && !g.splashWait) splash(g, 'entry', 0.6)
    return 0
  }
  return q.d
}
export function immersion(g, dt, bottom) {
  const s = g.s
  if (s.trial || g.kites) return false
  g.kickWait = Math.max(0, g.kickWait - dt)
  g.splashWait = Math.max(0, g.splashWait - dt)
  g.kick = Math.max(0, g.kick - dt)
  const was = g.swimming
  const level = bottom < 0.65 ? waveHeight(s.x, s.z, s.time, squall(s)) : 0
  const depth = level - Math.max(s.y, bottom)
  const plunge = g.vertical < -4.6 && depth > 0 && !g.wading
  // The first touch, with the speed it was met at.
  if (plunge) g.struck ??= { speed: -g.vertical, depth: level - bottom }
  const entering = depth > 0.012 && g.wading <= 0.012 && (g.speed > 0.21 || plunge)
  if ((entering || plunge) && !g.splashWait)
    splash(
      g,
      plunge ? 'plunge' : 'entry',
      plunge ? clamp(0.86 - g.vertical * 0.073, 1.2, 2.25) : 0.52 + 0.06 * g.speed,
    )
  g.wading = clamp(depth, 0, 1)
  if (g.wading > 0.012) {
    g.rollBuffer = 0
    if (depth > 0.35) g.roll = 0
  }
  // A breaking wave can erase prints even after the player has left the beach.
  for (const p of g.prints)
    if (p.side && s.time - p.t < 12 && p.port === s.port && waveHeight(p.x, p.z, s.time, squall(s)) > p.y)
      p.side = 0
  g.swimming = was
    ? bottom < -0.74
    : bottom <= -0.94 && s.y <= Math.max(bottom, level - 0.68) + 0.001 && g.vertical <= 0
  if (was !== g.swimming) {
    g.emit('swimMode')
    // Carry on down, then rise. A faster entry goes deeper.
    if (g.vertical < -3) g.sink = { d: level - 1.28 - s.y, v: -0.86 * g.vertical }
    g.kick = g.roll = g.landing = g.jumpBuffer = g.rollBuffer = g.jumpCount = g.bound = g.grace = g.sprint = 0
    g.attack = null
    g.swing = 0
    if (!g.swimming) {
      s.y = bottom
      g.glide = g.vertical = 0
      return false
    }
    if (!g.splashWait) splash(g, 'entry', 0.84)
  }
  if (!g.swimming) return false
  g.vertical = g.jumpCount = g.sprint = g.bound = 0
  g.wading = 1
  g.glide += (smooth(0.12, 2.8, g.speed) - g.glide) * (1 - Math.exp(-dt * 7))
  const prev = g.stroke
  g.stroke += dt * (2.9 + 0.99 * Math.min(g.speed, 5))
  // A head-up crawl has a higher pelvis than a vertical tread.
  s.y = level - 1.28 + 0.23 * g.glide + 0.032 * sin(2 * g.stroke) + 0.065 * Math.sin((PI * g.kick) / 0.42)
  if (g.sink) s.y -= under(g, dt, Math.max(0, level - 1.1 - bottom))
  if (Math.floor(prev / PI) !== Math.floor(g.stroke / PI) && !g.splashWait)
    splash(g, 'stroke', 0.17 + 0.14 * Math.min(g.speed, 5), Math.floor(g.stroke / PI) % 2 ? 1 : -1)
  return true
}
