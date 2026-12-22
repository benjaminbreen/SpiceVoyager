// Feet on the ground: how a runner stops, turns and loses the footing, and
// how a body stands at the edge of a drop.
import { squall, wrap, clamp } from './world.js'
import { ground } from './parkour.js'
import { burst } from './action.js'
const { sin, cos, abs, hypot, min, max, exp } = Math

export const ROLL = 0.5
const ease = (f) => f * f * (3 - 2 * f)

// Nothing to stand on a little way ahead.
export function brink(s, yaw, reach, drop = 1.5) {
  return ground(s, s.x + sin(yaw) * reach, s.z - cos(yaw) * reach) < s.y - drop
}
function sure(g) {
  const s = g.s
  return (
    !g.jumpCount &&
    !g.roll &&
    !g.swimming &&
    !(g.wading > 0.05) &&
    !s.trial &&
    !g.kites &&
    !s.holding &&
    !g.landed &&
    !g.attack &&
    !(g.kickoff > 0) &&
    !(g.hit > 0.2) &&
    !g.local?.carried &&
    !(s.life?.limp > 0)
  )
}
// Returns true while a skid decides the velocity.
export function skidding(g, dt, mag, a) {
  const s = g.s
  g.skidWait = max(0, (g.skidWait || 0) - dt)
  let q = g.skid
  if (!sure(g)) {
    g.skid = null
    return false
  }
  if (!q) {
    const v = hypot(g.vx, g.vz)
    if (v < 6.8 || g.skidWait) return false
    const dir = Math.atan2(g.vx, -g.vz)
    const turn = mag > 0.3 ? wrap(a - dir) : 0
    const stop = mag < 0.12 && v > 7.2
    if (!stop && abs(turn) < 1.75) return false
    // A roof or a quay edge is no place to slide.
    if (brink(s, dir, 0.6 + v * 0.17, 0.8)) return false
    const slick = !s.room && s.port >= 0 && squall(s) > 0.3
    const slide = v > 8.4 && (slick || g.dash > 0.15 || v > 11.4)
    q = g.skid = {
      kind: slide ? 'slide' : stop ? 'stop' : 'turn',
      t: 0,
      dur: slide ? 0.62 : stop ? 0.2 + 0.021 * v : 0.23 + 0.012 * v,
      dir,
      v,
      from: s.heading,
      side: turn ? Math.sign(turn) : sin(g.stride) > 0 ? 1 : -1,
      slick,
      puff: 0,
    }
    g.emit('skid', { power: v / 10, wet: slick })
  }
  q.t += dt
  const f = min(1, q.t / q.dur)
  // The stick again, the same way: run on.
  const same = mag > 0.3 && cos(a - q.dir) > 0.5
  if (f >= 1 || (q.kind === 'stop' && same)) {
    const away = mag > 0.3
    g.skid = null
    g.skidWait = 0.3
    g.skidded = s.time
    const v = q.kind !== 'stop' && away ? 4.4 : same ? q.v * (1 - f) ** 1.2 : 0
    g.vx = sin(a) * v * (away ? 1 : 0)
    g.vz = -cos(a) * v * (away ? 1 : 0)
    return false
  }
  if (q.kind !== 'stop' && mag > 0.3) {
    const k = ease(clamp((f - 0.22) / 0.7, 0, 1))
    s.heading = q.from + wrap(a - q.from) * k
  }
  // Grit, or water off wet ground, from under the braced foot.
  q.puff -= dt
  if (q.puff < 0 && f < 0.7) {
    q.puff = 0.075
    const x = s.x + sin(q.dir) * 0.35,
      z = s.z - cos(q.dir) * 0.35
    if (q.slick && g.splashes)
      g.splashes.push({
        x,
        z,
        y: s.y,
        t: s.time,
        a: q.dir,
        port: s.port,
        side: q.side,
        kind: 'step',
        power: 0.34,
        vx: g.vx * 0.4,
        vz: g.vz * 0.4,
      })
    else burst(g, { x, y: s.y + 0.05, z }, 'dust', sin(q.dir), -cos(q.dir))
    if (g.splashes?.length > 8) g.splashes.shift()
  }
  const left = q.v * (1 - f) ** (q.kind === 'slide' ? 1.1 : 1.35)
  g.vx = sin(q.dir) * left
  g.vz = -cos(q.dir) * left
  if (brink(s, q.dir, 0.35 + left * 0.06, 0.8)) g.vx = g.vz = 0
  return true
}
// Toes over the edge of a roof or a cliff.
export function balance(g, dt) {
  const s = g.s
  g.edgeWait = (g.edgeWait || 0) - dt
  if (g.edgeWait < 0) {
    g.edgeWait = 0.12
    g.onEdge = sure(g) && !g.skid && g.speed < 1 && s.y > 2.6 && !s.room && brink(s, s.heading, 0.46) ? 1 : 0
  }
  g.teeter = (g.teeter || 0) + ((g.onEdge || 0) - (g.teeter || 0)) * (1 - exp(-dt * 7))
}
// How quickly the legs take up a new speed.
export function pickup(g, desired) {
  const v = hypot(g.vx, g.vz)
  if (desired > v + 0.4) return v < 3 ? 22 : 14
  return desired < 0.2 ? 19 : 26
}
