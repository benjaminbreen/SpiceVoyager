// The shape of each cave: where the rock is and where the air is. The rules use
// it to keep a walker off the walls, and the view turns the same shape into
// stone, so what you see is what stops you. No three.js in here.
import { noise } from './chance.js'

const { min, max, hypot, abs, sin, cos, sqrt, floor, round } = Math
const clamp = (n, a, b) => min(b, max(a, n))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
// Rounded joins between two hollows, and between a hollow and a pillar.
const join = (a, b, k) => {
  const h = max(0, k - abs(a - b)) / k
  return max(a, b) + h * h * k * 0.25
}
const carve = (a, b, k) => -join(-a, -b, k)

// Three ways a cave can run. Each has a mouth, a tall middle chamber, a side
// chamber and a far one. h is the height of the roof.
const runs = {
  gallery: {
    rooms: [
      { id: 'entry', x: 0, z: 1, r: 7.6, h: 6.4 },
      { id: 'hall', x: -3, z: -19, r: 10.6, h: 11.5 },
      { id: 'side', x: -20, z: -25, r: 7.2, h: 6.2 },
      { id: 'deep', x: 6, z: -43, r: 11.8, h: 10.2 },
    ],
    links: [
      [0, 1, 3.5, 4.6],
      [1, 2, 3, 3.9],
      [1, 3, 3.5, 5],
    ],
    pillars: [
      [-7.6, -15.4, 0.85],
      [2.8, -23.6, 0.62],
      [10.2, -35.8, 0.95],
      [-0.6, -47.8, 0.7],
    ],
    pools: [
      { x: 9.5, z: -46.5, r: 6.6, deep: 0.62 },
      { x: -8.4, z: -22.4, r: 3.8, deep: 0.4 },
    ],
  },
  sink: {
    rooms: [
      { id: 'entry', x: 0, z: 1, r: 7.2, h: 5.8 },
      { id: 'hall', x: 3.5, z: -20, r: 12.4, h: 12.5 },
      { id: 'side', x: 21.5, z: -14.5, r: 6.8, h: 5.8 },
      { id: 'deep', x: -5, z: -43, r: 10.6, h: 8.6 },
    ],
    links: [
      [0, 1, 3.5, 4.4],
      [1, 2, 3, 3.8],
      [1, 3, 3.4, 4.6],
    ],
    pillars: [
      [-4.6, -16.6, 0.8],
      [11.4, -25.6, 0.9],
      [-10.4, -38.6, 0.75],
      [0.4, -48.2, 0.6],
    ],
    pools: [
      { x: 5.4, z: -21.5, r: 6, deep: 0.55 },
      { x: -9.4, z: -46.4, r: 4.8, deep: 0.5 },
    ],
    // Where the roof has fallen in and the sky shows.
    sky: { x: 4.6, z: -20.8, r: 3.1 },
  },
  sea: {
    rooms: [
      { id: 'entry', x: 0, z: 1, r: 8.4, h: 7.4 },
      { id: 'hall', x: 5, z: -18, r: 10.4, h: 9.6 },
      { id: 'side', x: -11.5, z: -26.5, r: 7.2, h: 6 },
      { id: 'deep', x: 4, z: -42.5, r: 11.6, h: 11 },
    ],
    links: [
      [0, 1, 4.2, 5],
      [1, 2, 3, 3.9],
      [1, 3, 3.6, 4.8],
    ],
    pillars: [
      [0.4, -20.6, 0.72],
      [11.2, -13.8, 0.8],
      [-3.4, -38.8, 0.9],
      [10, -48, 0.7],
    ],
    pools: [
      { x: 10.2, z: -20.8, r: 5, deep: 0.55 },
      { x: 3.2, z: -45.4, r: 6.2, deep: 0.62 },
      { x: -5.6, z: 3.4, r: 3.4, deep: 0.4 },
    ],
  },
}

const shapes = new Map()
// run: which of the three. flip: mirrored left for right. seed: the noise.
// drip: how much the walls run down in folds, from 0 to 1.
export function shapeOf({ run = 'gallery', flip = false, seed = 1, drip = 0.7, sky = false }) {
  const key = [run, flip, seed, drip, sky].join()
  if (shapes.has(key)) return shapes.get(key)
  const from = runs[run],
    m = flip ? -1 : 1
  const rooms = from.rooms.map((r) => ({ ...r, x: r.x * m })),
    pillars = from.pillars.map(([x, z, r]) => [x * m, z, r]),
    pools = from.pools.map((p) => ({ ...p, x: p.x * m }))
  const hole = from.sky ?? (sky && { x: from.rooms[1].x + 1.6, z: from.rooms[1].z - 1, r: 2.1 })
  const c = {
    key,
    rooms,
    pillars,
    pools,
    links: from.links,
    drip,
    seed: (seed * 7.31) % 29,
    sky: hole ? { ...hole, x: hole.x * m } : null,
    // The way in from the daylight.
    mouth: { x: 0, z: 9.4 },
  }
  c.room = Object.fromEntries(rooms.map((r) => [r.id, r]))
  c.passages = [
    ...from.links.map(([a, b, w, h]) => ({ a: rooms[a], b: rooms[b], w, h })),
    { a: rooms[0], b: { x: 1.5 * m, z: 19 }, w: 3.9, h: 5.4 },
  ]
  shapes.set(key, c)
  return c
}

const along = (p, x, z) => {
  const dx = p.b.x - p.a.x,
    dz = p.b.z - p.a.z
  const u = clamp(((x - p.a.x) * dx + (z - p.a.z) * dz) / (dx * dx + dz * dz), 0, 1)
  return hypot(x - p.a.x - dx * u, z - p.a.z - dz * u)
}
// How far a point on the floor is from the nearest wall. Above zero is open.
export function clearance(c, x, z) {
  let d = -99
  for (const r of c.rooms) d = join(d, r.r - hypot(x - r.x, z - r.z), 2.4)
  for (const p of c.passages) d = join(d, p.w - along(p, x, z), 2.4)
  for (const [px, pz, r] of c.pillars) d = min(d, hypot(x - px, z - pz) - r)
  return d
}
// The ground: uneven, banked against the walls, with pools let into it. Round
// each pool the lime has built low rims, one step above another.
export function floorAt(c, x, z) {
  const s = c.seed
  let h = 0.13 + 0.42 * noise(x * 0.21 + s, 3.1, z * 0.21) * noise(x * 0.09, 7.7 + s, z * 0.09)
  h += 0.05 * noise(x * 0.9 + s, 1.3, z * 0.9)
  const wall = clearance(c, x, z)
  if (wall < 1.5) h += (1.5 - wall) ** 2 * 0.11
  for (const p of c.pools) {
    const d = hypot(x - p.x, z - p.z) + 1.7 * (noise(x * 0.33 + s, 9.2, z * 0.33) - 0.5)
    if (d > p.r + 3) continue
    const rim = smooth(p.r + 2.6, p.r - 0.2, d)
    const level = h * (1 - rim)
    const stepped = (round(level * 11) + 0.42 * sin((level * 11 - round(level * 11)) * 3.1)) / 11
    h = level + (stepped - level) * 0.75 * smooth(p.r + 2.8, p.r + 1.6, d)
    h -= p.deep * smooth(p.r + 0.3, p.r - 1.9, d)
  }
  return h
}
export const WATER = 0
export const waterDepth = (c, x, z) => max(0, WATER - floorAt(c, x, z))

// Folds that run down the walls: 1 on the crest of a fold and 0 between.
export const foldAt = (c, x, y, z) => 1 - abs(2 * noise(x * 0.86 + c.seed, y * 0.085, z * 0.86) - 1)
// The air of the cave in all three directions. Above zero is open. Near the
// floor it agrees with `clearance`. Higher up the walls fold and lean.
export function hollow(c, x, y, z, ground = floorAt(c, x, z)) {
  let d = -99
  const up = max(0, y - 0.9)
  for (const r of c.rooms) {
    const q = sqrt((hypot(x - r.x, z - r.z) / r.r) ** 2 + (up / (r.h - 0.9)) ** 2)
    d = join(d, (1 - q) * min(r.r, r.h), 2.2)
  }
  for (const p of c.passages) {
    const q = sqrt((along(p, x, z) / p.w) ** 2 + (up / (p.h - 0.9)) ** 2)
    d = join(d, (1 - q) * min(p.w, p.h), 2)
  }
  const s = c.seed,
    high = smooth(1.5, 4.2, y)
  // Broad hollows and bosses.
  d += (noise(x * 0.23 + s, y * 0.27, z * 0.23) - 0.5) * (0.5 + 2.7 * high)
  d += (noise(x * 0.61, y * 0.66 + s, z * 0.61) - 0.5) * (0.28 + 0.75 * high)
  const patch = smooth(0.36, 0.6, noise(x * 0.12, 4.4 + s, z * 0.12))
  if (patch > 0) d -= c.drip * patch * (0.42 + 0.95 * high) * foldAt(c, x, y, z) ** 2
  for (const [px, pz, r] of c.pillars) {
    const e = hypot(x - px, z - pz)
    if (e > 4.5) continue
    // Wide at the foot and at the roof, and ringed where the drips spread.
    const waist = abs(y - 3.1)
    const girth =
      r * (0.72 + 0.032 * waist * waist) * (1 + 0.1 * sin(y * 3.4 + px)) +
      0.26 * (noise(x * 1.5, y * 0.3, z * 1.5) - 0.5)
    d = carve(d, e - girth, 0.9)
  }
  if (c.sky) {
    const rim = c.sky.r * (0.86 + 0.42 * noise(x * 0.4, y * 0.3, z * 0.4 + s))
    if (y > 3) d = join(d, min(rim - hypot(x - c.sky.x, z - c.sky.z), y - 3), 1.6)
  }
  return carve(d, y - ground, 0.45)
}
export const roofOf = (c) => max(...c.rooms.map((r) => r.h)) + 1.6

// The nearest rock from a point, in a direction. Null when there is only air.
export function strike(c, x, y, z, dx, dy, dz, far = 26) {
  let t = 0.05
  for (let n = 0; n < 160 && t < far; n++) {
    const d = hollow(c, x + dx * t, y + dy * t, z + dz * t)
    if (d < 0.012) return [x + dx * t, y + dy * t, z + dz * t, t]
    t += clamp(d * 0.42, 0.02, 0.6)
  }
  return null
}
// Which way the rock faces at a point on it.
export function facing(c, x, y, z, e = 0.12) {
  const g = [
    hollow(c, x + e, y, z) - hollow(c, x - e, y, z),
    hollow(c, x, y + e, z) - hollow(c, x, y - e, z),
    hollow(c, x, y, z + e) - hollow(c, x, y, z - e),
  ]
  const l = hypot(...g) || 1
  return g.map((v) => v / l)
}
// A clear stretch of wall in a room, at the height of a person's reach, for
// something drawn on it. The one whose face is flattest is chosen.
export function wallFor(c, room, { y = 1.75, wide = 3, avoid = [] } = {}) {
  const r = c.room[room]
  let best = null
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2,
      dx = sin(a),
      dz = cos(a)
    const at = strike(c, r.x, y, r.z, dx, 0, dz, 22)
    if (!at || at[3] > r.r + 1.6 || at[3] < 3) continue
    if (avoid.some((q) => hypot(q.x - at[0], q.z - at[2]) < wide + (q.r ?? 1))) continue
    // No picture over a pool, behind a pillar or in a way through.
    if (waterDepth(c, at[0] - dx * 1.3, at[2] - dz * 1.3) > 0.12) continue
    const spread = [-0.5, -0.25, 0.25, 0.5].map((f) => {
      const q = strike(c, r.x - dz * wide * f, y, r.z + dx * wide * f, dx, 0, dz, 24)
      return q ? q[3] : 40
    })
    const rough = max(...spread, at[3]) - min(...spread, at[3])
    const lean = abs(strike(c, r.x, y + 1.1, r.z, dx, 0, dz, 24)?.[3] - at[3])
    const score = rough + 0.8 * (lean || 9)
    if (!best || score < best.score)
      best = { x: at[0], y, z: at[2], yaw: a, score, stand: { x: at[0] - dx * 1.7, z: at[2] - dz * 1.7 } }
  }
  return best
}
