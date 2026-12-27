// For ports, use the same world-space faces the walker slides against.
// Islands and caverns are carved from a field, so sample that field directly.
import { solidsAt, substance } from './solids.js'
import { caveOf } from './caves.js'
import { hollow } from './caveShape.js'
import { isleOf, isleHeight } from './isle.js'
import { cragOf, intoCrag } from './crag.js'
import { surfaceHeight } from './habitat.js'
import { puff } from './contact.js'

const { cos, sin, min, max, ceil } = Math

function rockSurface(w) {
  if (w.mode === 'cave') {
    const shape = caveOf(w).shape
    return (x, y, z) => hollow(shape, x, y, z)
  }
  const m = isleOf(w).mouth,
    cliff = cragOf(m.rock)
  return (x, y, z) => {
    const [u, v] = intoCrag(m, x, z)
    return min(cliff.air(u, y - m.y, v), y - isleHeight(w, x, z))
  }
}

function rockHit(air, x, y, z, dx, dy, dz, length) {
  const steps = ceil(length / 0.11)
  for (let i = 0; i <= steps; i++) {
    let t = (i * length) / steps
    if (air(x + t * dx, y + t * dy, z + t * dz) > 0.045) continue
    let lo = max(0, t - length / steps)
    for (let j = 0; j < 4; j++) {
      const m = (lo + t) * 0.5
      if (air(x + m * dx, y + m * dy, z + m * dz) > 0.045) lo = m
      else t = m
    }
    x += t * dx
    y += t * dy
    z += t * dz
    return {
      x,
      y,
      z,
      nx: air(x + 0.05, y, z) - air(x - 0.05, y, z),
      nz: air(x, y, z + 0.05) - air(x, y, z - 0.05),
    }
  }
}

// Sweep in time as well as along the handle. Stop on the first hard face.
// The usual follow-through would carry both the tool and hits through the wall.
export function strikeScenery(g, a, path) {
  const s = g.s
  if (a.special || g.fight || a.aim?.rebound || a.hit.has('case')) return
  const grid = !s.wild && solidsAt(s)
  if (!grid && !s.wild) return
  const air = s.wild && rockSurface(s.wild)
  const start = max(a.before, 0.21),
    end = min(a.phase, 0.74),
    n = max(1, ceil((end - start) * 60))
  const c = cos(s.heading),
    d = sin(s.heading)
  for (let i = 0; i <= n; i++) {
    const f = start + ((end - start) * i) / n
    const q = path(a, f, a.tool)
    const x = s.x - c * q.x + d * q.z,
      y = s.y + q.y,
      z = s.z - d * q.x - c * q.z
    const dx = -c * q.dx + d * q.dz,
      dz = -d * q.dx - c * q.dz
    let p = grid
      ? grid.strike(x, y, z, dx, q.dy, dz, a.tool.reach)
      : rockHit(air, x, y, z, dx, q.dy, dz, a.tool.reach)
    if (!p && grid && q.ty < 0.19) {
      const u = x + dx * a.tool.reach,
        v = z + dz * a.tool.reach
      const floor = surfaceHeight(s.port, u, v, s.country)
      if (s.y + q.ty <= floor + 0.045) p = { x: u, y: floor, z: v, nx: -dx, nz: -dz, tag: 'dust' }
    }
    if (!p) continue
    const kind =
      s.wild?.mode === 'island' && p.y - isleHeight(s.wild, p.x, p.z) < 0.07 ? 'dust' : substance(p.tag)
    puff(g, p, kind, p.nx, p.nz, a.strong ? 1 : 0.84)
    g.recoil = 0.14
    a.aim = { ...a.aim, rebound: f }
    const pan = cos(s.yaw) * (p.x - s.x) + sin(s.yaw) * (p.z - s.z)
    g.emit('thud', { kind, force: a.strong ? 5 : 3.7, pan: min(0.8, max(-0.8, pan)), strike: true })
    return
  }
}
