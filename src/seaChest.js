// The same joinery defines what the traveler can touch and what is drawn.
// All dimensions below are in the chest's frame, +z toward the lock.
import { puff } from './contact.js'
import { caveOf } from './caves.js'
import { isleHeight } from './isle.js'
import { clamp, rng } from './world.js'

const { sin, cos, abs, hypot, max, min } = Math
export const width = 1.08,
  depth = 0.64,
  rim = 0.53,
  lidHeight = 0.11,
  hinge = -0.31
export const wreckCase = { x: 12.5, z: 2 }
export const camp = { x: 0, z: -4 }
function watchman(at, i) {
  const a = 0.6 + i * 2.3
  return { x: at.x + 1.7 * sin(a), z: at.z + 1.7 * cos(a) }
}

const layouts = new WeakMap()
export function furnishings(w) {
  let layout = layouts.get(w)
  if (layout?.mode === w.mode) return layout
  const cave = w.mode === 'cave' ? caveOf(w) : null
  const at = cave?.at.cache ?? wreckCase
  const fire = cave?.at.guard ?? camp
  const cases = []
  function place(id, x, y, z, turn, size) {
    const b = { id, x, y, z, turn, size, c: cos(turn), s: sin(turn) }
    cases.push(b)
    return b
  }
  const box = place(
    cave ? 'alcove' : 'east',
    at.x,
    cave ? cave.height(at.x, at.z) : isleHeight(w, at.x, at.z) - 0.05,
    at.z,
    cave ? (w.id ?? 0) * 1.7 : -1.1,
    cave ? 0.92 : 1,
  )
  let stash
  if (cave) {
    const r = rng((w.id ?? 0) + 3)
    r()
    const turn = r() * 6.28,
      { x, z } = cave.at.stash,
      y = cave.height(x, z)
    stash = { x, y, z, turn }
    place('stash', x, y + 0.02, z, turn + 0.1, 1)
    place(
      'strongbox',
      x - 0.94 * cos(turn) + 0.23 * sin(turn),
      y + 0.03,
      z + 0.94 * sin(turn) + 0.23 * cos(turn),
      turn - 0.16,
      0.62,
    )
  }
  layout = { mode: w.mode, box, cases, stash, fire, men: [watchman(fire, 0), watchman(fire, 1)] }
  layouts.set(w, layout)
  return layout
}

const inside = (p, x, z, r) => (x - p.x) ** 2 + (z - p.z) ** 2 < r * r
// An old save can start inside a footprint, and a rising lid adds a
// little depth at the back. Always allow a step towards the nearest edge.
function blocksMore(p, x, z, r, from) {
  return (
    inside(p, x, z, r) &&
    (!from || (x - p.x) ** 2 + (z - p.z) ** 2 <= (from.x - p.x) ** 2 + (from.z - p.z) ** 2)
  )
}
export function furnitureBlocks(w, x, z, from) {
  const { box: b, fire, men, stash } = furnishings(w)
  if (blocksMore(fire, x, z, 0.74, from) || (stash && blocksMore(stash, x, z, 1.25, from))) return true
  if (
    !(stash ? w.caveFought : w.fought) &&
    (blocksMore(men[0], x, z, 0.56, from) || blocksMore(men[1], x, z, 0.56, from))
  )
    return true
  if (!inside(b, x, z, 1.3)) return false
  const back = looted(w, b) ? 0.29 * b.size : 0
  const gap = caseClearance(b, x, z, back)
  return gap < 0.3 && (!from || gap <= caseClearance(b, from.x, from.z, back))
}
function caseClearance(b, x, z, back) {
  const u = (x - b.x) * b.c - (z - b.z) * b.s,
    v = (x - b.x) * b.s + (z - b.z) * b.c
  const end = abs(u) - (width * b.size) / 2,
    side = abs(v + back / 2) - (depth * b.size + back) / 2
  return hypot(max(0, end), max(0, side)) + min(0, max(end, side))
}

function looted(w, b) {
  if (b.id === 'alcove') return w.caveLooted?.includes(b.id)
  if (b.id === 'east') return w.looted?.includes(b.id)
  return w.stash
}
export function openedFor(g, b) {
  const w = g.s.wild
  if (!looted(w, b)) return -1
  if (b.id === 'stash' || b.id === 'strongbox') return w.stashAt == null ? Infinity : g.s.time - w.stashAt
  return g.openCase?.box === b ? g.s.time - g.openCase.at : Infinity
}
export function lidAngle(g, b) {
  const age = openedFor(g, b)
  const t = clamp((age - (b.id === 'strongbox' ? 0.52 : b.id === 'stash' ? 0.32 : 0.18)) / 0.56, 0, 1)
  const knock = g.caseHit
  const elapsed = knock?.box === b ? g.s.time - knock.at : 1
  const bounce = elapsed < 0.46 ? Math.sin(elapsed * 39) * Math.exp(-elapsed * 8) : 0
  return -(
    1.99 * t * t * (3 - 2 * t) +
    0.07 * sin(t * Math.PI * 3) * t +
    (age < 0 ? 0.13 * abs(bounce) : 0.06 * bounce)
  )
}

function local(b, x, z) {
  const dx = x - b.x,
    dz = z - b.z
  return { u: (dx * b.c - dz * b.s) / b.size, v: (dx * b.s + dz * b.c) / b.size }
}
export function fromCase(b, u, h, v) {
  return {
    x: b.x + b.size * (u * b.c + v * b.s),
    y: b.y + h * b.size,
    z: b.z + b.size * (-u * b.s + v * b.c),
  }
}

// Pick a point on the lid or on the nearest exposed rail. This only directs
// the wrist. The moving shaft must still meet the wood to produce a knock.
export function casePoint(g, tool) {
  const s = g.s,
    w = s.wild
  const c = cos(s.heading),
    d = sin(s.heading)
  let nearest = Infinity,
    target
  for (const b of furnishings(w).cases) {
    if (!inside(b, s.x, s.z, tool.reach + 1.3)) continue
    const open = openedFor(g, b) >= 0
    if (!open && (b.id === 'stash' || b.id === 'strongbox')) continue
    const p = local(b, s.x, s.z)
    const ahead = local(
      b,
      s.x + d * (0.29 + tool.reach * 0.8) - c * 0.15,
      s.z - c * (0.29 + tool.reach * 0.8) - d * 0.15,
    )
    let u = clamp(ahead.u, -0.49, 0.49),
      v = clamp(ahead.v, -0.27, 0.27)
    let h = rim + lidHeight
    if (open) {
      h = rim
      if (abs(p.u) - 0.52 > abs(p.v) - 0.29) u = Math.sign(p.u) * 0.5
      else if (p.v < 0) {
        v = -0.47
        h = 1.04
      } else v = 0.285
    }
    const point = fromCase(b, u, h, v)
    const x = -(point.x - s.x) * c - (point.z - s.z) * d,
      z = (point.x - s.x) * d - (point.z - s.z) * c
    const y = point.y - s.y
    if (z < 0.15 || abs(x) > 0.25 + 0.49 * z || z > tool.reach + 0.51 || z >= nearest) continue
    nearest = z
    target = { x, y, z }
  }
  return target
}

// Segment vs a plank. Return the first point along the tool within the
// thickness of its head. The open space between the walls stays empty.
function plank(x, y, z, dx, dy, dz, w, h, d, r) {
  let lo = 0,
    hi = 1
  for (const [p, v, b] of [
    [x, dx, w + r],
    [y, dy, h + r],
    [z, dz, d + r],
  ]) {
    if (abs(v) < 1e-7) {
      if (abs(p) > b) return Infinity
      continue
    }
    const a = (-b - p) / v,
      e = (b - p) / v
    lo = max(lo, min(a, e))
    hi = min(hi, max(a, e))
    if (lo > hi) return Infinity
  }
  return lo
}
export function hitCase(b, angle, start, end) {
  const { u, v } = local(b, start.x, start.z),
    to = local(b, end.x, end.z)
  const h = (start.y - b.y) / b.size,
    du = to.u - u,
    dv = to.v - v,
    dh = (end.y - start.y) / b.size
  const c = cos(angle),
    s = sin(angle),
    r = 0.045 / b.size
  const along = (v - hinge) * c - (h - rim) * s,
    above = (v - hinge) * s + (h - rim) * c
  let k = plank(
    u,
    above - lidHeight / 2,
    along + hinge,
    du,
    dh * c + dv * s,
    dv * c - dh * s,
    width / 2,
    lidHeight / 2,
    depth / 2,
    r,
  )
  for (const side of [-1, 1]) {
    k = min(
      k,
      plank(u - 0.505 * side, h - 0.295, v, du, dh, dv, 0.03, 0.235, 0.31, r),
      plank(u, h - 0.295, v - 0.285 * side, du, dh, dv, 0.53, 0.235, 0.03, r),
    )
  }
  k = min(k, plank(u, h - 0.09, v, du, dh, dv, 0.52, 0.03, 0.31, r))
  return k === Infinity ? null : fromCase(b, u + k * du, h + k * dh, v + k * dv)
}

export function checkCases(g, a, path) {
  if (a.hit.has('case')) return
  const s = g.s,
    c = cos(s.heading),
    d = sin(s.heading)
  const point = (x, y, z) => ({ x: s.x - c * x + d * z, y: s.y + y, z: s.z - d * x - c * z })
  for (const b of furnishings(s.wild).cases) {
    if (!inside(b, s.x, s.z, a.tool.reach + 1.5)) continue
    if ((b.id === 'stash' || b.id === 'strongbox') && !s.wild.stash) continue
    const angle = lidAngle(g, b)
    const n = Math.ceil((a.phase - a.before) * 60)
    for (let j = 1; j <= n; j++) {
      const f = a.before + ((a.phase - a.before) * j) / n
      if (f < 0.21 || f > 0.74) continue
      const q = path(a, f, a.tool)
      const p = hitCase(b, angle, point(q.x, q.y, q.z), point(q.tx, q.ty, q.tz))
      if (!p) continue
      a.hit.add('case')
      puff(g, p, 'wood', s.x - p.x, s.z - p.z, 0.66)
      g.caseHit = { box: b, at: s.time, point: p }
      g.emit('thud', { kind: 'wood', force: a.strong ? 5 : 3.6, pan: clamp(-q.tx, -0.7, 0.7) })
      return
    }
  }
}
