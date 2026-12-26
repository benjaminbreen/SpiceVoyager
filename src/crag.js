// The rock a cave opens in, seen from outside: a headland, a hill or a heap of
// boulders, with a way in at the front. It is given as a number at every
// point, above zero in the open air and below it in the rock, so that what is
// drawn and what stops a walker are the same.
//
// Its own measure: the way in is at the origin and faces +z. The rock lies
// behind it. x is to the side and y is up from the ground at the way in.
import { noise, rng } from './chance.js'

const { min, max, hypot, abs, sin, cos, exp, floor, round, PI } = Math
const clamp = (n, a, b) => min(b, max(a, n))
// Join two shapes with a hollow of width k in the corner between them.
const merge = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k
  return min(a, b) - h * h * k * 0.25
}
const carve = (a, b, k) => -merge(-a, -b, k)

// steep: how upright the sides are. beds: how plainly it lies in layers.
// flutes: grooves worn by rain. notch: undercut by the sea.
export const cragStones = {
  coral: { blocky: 0.55, base: '#c9b892', low: '#8d7c5e', steep: 7, beds: 0.35, flutes: 0.55, green: 0.5 },
  limestone: { blocky: 0.95, base: '#c6bfae', low: '#7f7867', steep: 4, beds: 0.4, flutes: 1.1, green: 0.55 },
  laterite: { blocky: 0.6, base: '#b0603a', low: '#6d3222', steep: 5, beds: 0.55, flutes: 0.35, green: 0.6 },
  sandstone: { blocky: 0.9, base: '#d39a63', low: '#96603c', steep: 3.4, beds: 1.15, flutes: 0.25, green: 0 },
  granite: { base: '#b9a694', low: '#756659', boulders: true, green: 0.25 },
  basalt: {
    blocky: 0.5,
    base: '#6c655e',
    low: '#3f3b39',
    steep: 6,
    columns: true,
    beds: 0,
    flutes: 0.1,
    green: 0.55,
  },
}

const made = new Map()
// about: { stone, wide, high, deep, seed, notch, arid, bend }
export function cragOf(about) {
  const key = JSON.stringify(about)
  if (made.has(key)) return made.get(key)
  const { stone, wide, high, deep, seed = 1, notch = 0 } = about,
    q = cragStones[stone],
    r = rng(seed * 7919 + 13),
    half = wide / 2,
    // A hill is broken into larger faces than a boulder by the shore.
    big = clamp(high / 11, 1, 2.3),
    steep = about.steep ?? q.steep,
    lean = (r() - 0.5) * 0.5,
    turn = (about.bend ?? (r() < 0.5 ? -1 : 1)) * 0.035
  for (let k = 0; k < 3; k++) r()
  // A main mass and two shoulders that come forward on each side of the way in.
  const masses = [
    { x: half * lean, z: -deep * 0.58, a: half * 0.8, b: deep * 0.58, h: high },
    { x: -half * 0.62, z: -deep * 0.3, a: half * 0.42, b: deep * 0.42, h: high * (0.26 + 0.44 * r()) },
    { x: half * 0.6, z: -deep * 0.34, a: half * 0.44, b: deep * 0.42, h: high * (0.42 + 0.3 * r()) },
  ]
  const stonesAt = []
  if (q.boulders) {
    // Great rounded blocks, the largest behind and the lintel over the way in.
    const big = (x, y, z, a, b = a * 0.8, c = a * 0.92) => stonesAt.push([x, y, z, a, b, c, r() * 6.28])
    big(-4.4 - r(), 1.5, -3.4, 3.7, 3.6, 4.2)
    big(4.6 + r(), 1.3, -3.6, 3.9, 3.3, 4.4)
    big(0.3, 6.1, -3.6, 5.2, 2.7, 4.3)
    big(0, 2, -12, 6.5, 5, 5)
    for (let k = 0; k < 15; k++) {
      const a = r() * 6.28,
        d = 0.35 + 0.62 * r()
      const x = cos(a) * half * d,
        z = -deep * 0.55 + sin(a) * deep * 0.48 * d
      if (z > -4 && abs(x) < 7) continue
      const s = (0.12 + 0.16 * r()) * min(wide, deep) * (1.2 - 0.55 * d)
      big(x, max(0, high * (1 - d) * 0.8 - s * 0.5), z, s)
    }
  }
  const boulder = (x, y, z) => {
    let d = 1e3
    for (const [cx, cy, cz, a, b, c, t] of stonesAt) {
      const dx = x - cx,
        dz = z - cz,
        ct = cos(t),
        st = sin(t)
      const u = (dx * ct + dz * st) / a,
        v = (y - cy) / b,
        w = (dz * ct - dx * st) / c
      const l = hypot(u, v, w)
      d = merge(d, (l - 1) * min(a, b, c), 0.35)
    }
    return d + (noise(x * 0.7, y * 0.7, z * 0.7) - 0.5) * 0.35
  }
  const mass = (x, y, z) => {
    const broad = noise(x * 0.13 + seed, 1.7, z * 0.13),
      crest = 1 - abs(2 * noise((x * 0.1) / big + 9, seed, (z * 0.1) / big) - 1),
      top = 0.6 + 0.5 * crest + 0.16 * noise(x * 0.4, seed + 3, z * 0.4)
    let lift = 0
    if (q.columns) {
      // Six-sided columns broken off at different heights.
      const c = 2.1,
        row = round(z / (c * 0.87)),
        i = round(x / c - (row & 1) * 0.5)
      const px = (i + (row & 1) * 0.5) * c,
        pz = row * c * 0.87
      lift = (noise(i * 3.7 + 0.5, seed, row * 5.3 + 0.5) - 0.5) * 4.4
      const edge = max(abs(x - px), abs(x - px) * 0.5 + abs(z - pz) * 0.87) / (c * 0.5)
      lift -= 0.9 * clamp((edge - 0.7) * 3.4, 0, 1)
    }
    let d = 1e3
    for (const m of masses) {
      const dx = (x - m.x) / m.a,
        dz = (z - m.z) / m.b,
        l = hypot(dx, dz)
      const h = max(0, y) / (m.h * top + lift)
      const shrink = h < 1 ? (1 - h ** steep) ** (1 / min(steep, 2.2)) : -(h - 1) * 1.6
      d = merge(d, (l - shrink * (0.86 + 0.3 * broad)) * min(m.a, m.b), 1.6)
    }
    const fold = noise(x * 0.42, y * 0.07 + seed, z * 0.42)
    d += q.flutes * (1 - 2.6 * abs(fold - 0.5)) * 0.62 - 0.2
    d += (noise(x * 0.9, y * 0.9, z * 0.9) - 0.5) * 0.5
    // Great blocks part along cracks, which leaves faces and corners.
    const s = 0.2 / big,
      crack = abs(2 * noise(x * s + 4, y * s * 0.8 + seed, z * s) - 1),
      chip = abs(2 * noise(x * 0.47, y * 0.41 + seed, z * 0.47 + 6) - 1)
    d += q.blocky * (big * (0.62 - 1.5 * crack) + 0.24 - 0.62 * chip)
    if (q.columns) d += -lift * 0.3
    if (q.beds) {
      // Hard beds stand out and soft ones are eaten back.
      const b = y * 0.34 + 0.9 * noise(x * 0.07, y * 0.12 + seed, z * 0.07)
      const f = b - floor(b),
        worn = 0.35 + 0.65 * noise(x * 0.3, floor(b) * 3.7, z * 0.3)
      d += q.beds * worn * (0.55 - clamp(min(f * 6, (1 - f) * 1.7), 0, 1))
    }
    if (notch) d += notch * exp(-(((y - 0.9) / 0.75) ** 2))
    return d
  }
  // The way in: an uneven arch that bends out of sight.
  const way = (x, y, z) => {
    if (z > 5 || z < -10) return 1
    const mid = -turn * z * z,
      w = 1.95 + 0.5 * noise(z * 0.5, seed, 3) + (z > 0 ? z * 0.3 : 0),
      h = 3.15 + 0.6 * noise(z * 0.4, seed + 5, 1) + (z > 0 ? z * 0.25 : 0)
    const l = hypot((x - mid) / w, max(0, y - 0.9) / (h - 0.9), y < 0.9 ? 0 : 0)
    return max((l - 1) * 1.7 + (noise(x * 0.8, y * 0.8, z * 0.8) - 0.5) * 0.4, -8.5 - z)
  }
  const solid = q.boulders ? boulder : mass
  const c = {
    ...about,
    q,
    r: hypot(half, deep * 0.6) + 2,
    air: (x, y, z) => carve(solid(x, y, z), -way(x, y, z), 0.7),
    // Is someone standing here in the rock?
    blocks(x, z) {
      if (abs(x) > half + 4 || z > 6 || z < -deep * 1.25 - 3) return false
      return min(c.air(x, 0.7, z), c.air(x, 1.4, z)) < 0.36
    },
  }
  made.set(key, c)
  return c
}

// Where a mouth stands in the country: from the world to its own measure.
export const intoCrag = (m, x, z) => {
  const dx = x - m.x,
    dz = z - m.z
  return [dx * cos(m.yaw) - dz * sin(m.yaw), dx * sin(m.yaw) + dz * cos(m.yaw)]
}
export const outOfCrag = (m, u, v) => ({
  x: m.x + u * cos(m.yaw) + v * sin(m.yaw),
  z: m.z - u * sin(m.yaw) + v * cos(m.yaw),
})
export const inCrag = (m, x, z) =>
  !!m &&
  hypot(x - m.x, z - m.z) < m.deep * 1.4 + m.wide * 0.5 + 4 &&
  cragOf(m.rock).blocks(...intoCrag(m, x, z))
