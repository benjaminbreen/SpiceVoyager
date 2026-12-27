// The player and a standing person each occupy about 30 cm either side
// of their centre. Leave enough height for a jump over a shoulder.
import { canStep } from './parkour.js'
import { quayObstacle } from './quay.js'
import { solidsAt } from './solids.js'
import { puff } from './contact.js'
const { abs, hypot, min, max, sqrt } = Math

export function openStep(s, x, z) {
  return !quayObstacle(s, x, z) && canStep(s, x, z) && !solidsAt(s)?.touch(x, s.y, z)
}

// For both the rigid bodies and the people following routes, the normal
// points from the other person to the player. Keep the tangential part of
// the stride. A sleeve brushing past transfers only a little of that speed.
export function jostle(g, person, id, nx, nz, closing, across, sleeve) {
  const s = g.s
  const touching = s.time - person.touched < 0.21
  person.touched = s.time
  if (
    touching ||
    closing < (sleeve ? 0.25 : 0.88) ||
    s.time < g.stumbleUntil ||
    s.time - g.shoulder?.at < 0.14 ||
    g.swimming ||
    g.motion ||
    g.atBench ||
    g.sitting ||
    g.fight ||
    g.dialog ||
    s.room
  )
    return
  const speed = sleeve ? min(4.6, abs(across) * 0.5 + closing * 0.3) : closing
  const force = min(1, 0.13 + speed * 0.087)
  const drag = across * (sleeve ? 0.055 : 0.09)
  const bounce = sleeve ? 0.18 + force * 0.46 : min(2.45, closing * 0.23)
  g.vx += nx * bounce - nz * drag
  g.vz += nz * bounce + nx * drag
  const hit = { id, nx, nz, force, drag, sleeve, at: s.time, port: s.port, country: !!s.country }
  g.shoulder = person.jostle = hit
  const hard = !sleeve && closing > 5.25
  if (hard) {
    g.roll = g.dash = 0
    g.stumbleUntil = s.time + 0.15 * force
    g.emit('thud', 2)
  } else if (g.brush?.at !== s.time) g.emit('cloth')
  const x = s.x - 0.29 * nx,
    z = s.z - 0.29 * nz
  puff(g, { x, y: s.y + 1.22, z }, 'cloth', nx, nz, force)
  if (hard && !g.jumpCount) puff(g, { x: s.x, y: s.y + 0.04, z: s.z }, 'dust', nx, nz, force * 0.65)
  return hit
}

// A sleeve can meet another sleeve without the feet colliding. Require a
// glancing trajectory that misses the body itself. Otherwise a brush could
// fire a step before the actual hit and prevent a basket spill or line catch.
export function glancing(radius, gap, closing, across) {
  const tangent = abs(across)
  return (
    gap <= radius + 0.106 &&
    closing > 0.25 &&
    tangent > 1.4 &&
    tangent * gap > radius * hypot(closing, tangent)
  )
}

// Use the approach side of a swept circle. Project the remaining stride
// onto its tangent so a glance carries on along the road, even during a roll.
function brush(g, p, ox, oz, dt, vx, vz) {
  const s = g.s,
    radius = p.radius
  if (abs(s.y - p.y) > 1.46) return
  const ax = ox - p.x,
    az = oz - p.z
  const dx = s.x - ox,
    dz = s.z - oz
  if (abs(ax) > radius + 0.11 + abs(dx) || abs(az) > radius + 0.11 + abs(dz)) return
  const d2 = ax * ax + az * az,
    step = dx * dx + dz * dz
  const approach = -(dx * ax + dz * az)
  let t = 0
  if (d2 > radius * radius) {
    const discriminant = approach * approach - step * (d2 - radius * radius)
    t = approach > 0 && discriminant > 0 ? (approach - sqrt(discriminant)) / step : Infinity
    if (t > 1) {
      // At low frame rates the player can cross the entire edge of a
      // sleeve in one stride. Take the normal at entry, before they pass.
      const edge = radius + 0.106
      let u = 0
      if (d2 > edge * edge) {
        const outer = approach * approach - step * (d2 - edge * edge)
        if (approach <= 0 || outer <= 0) return
        u = (approach - sqrt(outer)) / step
        if (u > 1) return
      }
      const d = u ? edge : sqrt(d2)
      const nx = (ax + dx * u) / d,
        nz = (az + dz * u) / d
      const closing = (p.vx - vx) * nx + (p.vz - vz) * nz
      const across = (vx - p.vx) * nz - (vz - p.vz) * nx
      if (glancing(radius, d, closing, across)) jostle(g, p, p.id, nx, nz, closing, across, true)
      return
    }
  }
  let nx = ax + dx * t,
    nz = az + dz * t
  const len = hypot(nx, nz)
  if (len < 0.0001) {
    // A shift can start under someone standing still.
    nx = -Math.cos(s.heading)
    nz = -Math.sin(s.heading)
  } else {
    nx /= len
    nz /= len
  }
  const depth = radius - (nx * (s.x - p.x) + nz * (s.z - p.z))
  if (depth <= 0) return
  const into = -(dx * nx + dz * nz)
  // Let someone walking into the player ease them aside. A newly loaded
  // pose or a sudden change of shift should never teleport the player.
  const advance = nx * p.dx + nz * p.dz
  const push = min(depth, max(0, into) + max(dt * 3.4, min(dt * 6, advance)))
  const aside =
    step < 1e-6 && advance > 0 ? min(dt * 1.75, push) * (Math.sign(nx * p.dz - nz * p.dx) || 1) : 0
  let x = s.x + nx * push + nz * aside,
    z = s.z + nz * push - nx * aside
  if (!openStep(s, x, z)) {
    if (openStep(s, ox, z) && hypot(ox - p.x, z - p.z) >= radius) x = ox
    else if (openStep(s, x, oz) && hypot(x - p.x, oz - p.z) >= radius) z = oz
    else {
      x = ox
      z = oz
    }
  }
  s.x = x
  s.z = z
  const player = -(nx * g.vx + nz * g.vz)
  if (player > 0) {
    g.vx += nx * player
    g.vz += nz * player
  }
  g.speed = min(g.speed, hypot(s.x - ox, s.z - oz) / dt)
  const closing = nx * (p.vx - vx) + nz * (p.vz - vz)
  const across = nz * (vx - p.vx) - nx * (vz - p.vz)
  jostle(g, p, p.id, nx, nz, closing, across, false)
}

// Run after the handlers for dropped loads so they see the closing speed.
export function peopleContact(g, ox, oz, dt) {
  const s = g.s,
    frame = g.footTraffic
  if (
    !frame ||
    dt <= 0 ||
    g.atBench ||
    g.sitting ||
    g.swimming ||
    g.dialog ||
    g.motion ||
    g.fight ||
    s.room ||
    s.skiff ||
    s.wild ||
    s.port < 0 ||
    s.port !== frame.port ||
    !!s.country !== frame.country ||
    s.time < frame.at ||
    s.time - frame.at > 0.2 ||
    abs(s.x - ox) > 1.7 ||
    abs(s.z - oz) > 1.7
  )
    return
  // A correction from one body cannot become the approach speed for another.
  const vx = (s.x - ox) / dt,
    vz = (s.z - oz) / dt
  for (let j = 0; j < frame.count; j++) brush(g, frame.bodies[j], ox, oz, dt, vx, vz)
}
