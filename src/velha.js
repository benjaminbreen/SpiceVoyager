// Coordinates in the port frame. Positive x runs west, positive z runs north.
// Use seconds of arc from 73°54' E, 15°30' N as the control points.
// UNESCO periodic report 164616, section 1.3. Units deliberately compressed.
const { sin, cos, abs, max, min, hypot, floor, PI } = Math
const point = (name, e, n, w, d, h, style, turn, note) => {
  const x = Math.round((49 - e) * 7.15),
    z = Math.round(12 + (n - 20.8) * 7.42)
  return { name, x, z, w, d, h, style, turn, note }
}
export const monuments = [
  point(
    'Sé Cathedral',
    45.5,
    14.1,
    25,
    39,
    30,
    'se',
    0,
    'The façade still has both towers in 1679. The cathedral square lies across the road from the river gate.',
  ),
  point(
    'St Cajetan',
    54.4,
    20,
    21,
    27,
    26,
    'dome',
    -PI / 2,
    'The dome of the Theatine church marks the eastern side of the landing.',
  ),
  point(
    'St Francis of Assisi',
    39.9,
    11.1,
    17,
    29,
    20,
    'francis',
    PI / 2,
    'The Franciscan church and convent stand just west of the Sé.',
  ),
  point(
    'St Catherine',
    37.2,
    12.6,
    10,
    17,
    12,
    'chapel',
    PI / 2,
    'A low chapel beyond the Franciscan precinct.',
  ),
  point(
    'Bom Jesus',
    41.5,
    -0.8,
    23,
    47,
    23,
    'jesuit',
    PI / 2,
    'The Jesuit church and professed house, south of the cathedral.',
  ),
  point(
    'St Augustine',
    23.2,
    1.5,
    31,
    51,
    38,
    'abbey',
    -PI / 2,
    'The Augustinian complex on the Holy Hill, before its abandonment.',
  ),
  point(
    'Our Lady of the Rosary',
    16.7,
    6.6,
    16,
    25,
    20,
    'rosary',
    PI / 2,
    'From the western heights the river opens out towards the sea.',
  ),
]
// Leave the existing hillside path and the ferry cart clear of St Cajetan.
Object.assign(monuments[1], { x: -49, z: -11 })
// Se faces east across the square.
monuments[0].turn = -PI / 2
export const arch = {
  name: 'Viceroys’ Arch',
  x: 0,
  z: 12,
  h: 11,
  note: 'The river entrance to Rua Direita. Auctions and workshops lined the street inland.',
}
export const landmarks = [arch, ...monuments]
export const ease = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// The main strand stretches along the south side of the Mandovi. Low
// floodplains separate the walled city from two ridges and the outer hills.
export function strand(x) {
  const quay = 20.85 - 0.029 * abs(x) + 0.7 * sin(0.079 * x)
  const curves = 1.9 * sin(x * 0.087) + 2.1 * cos(x * 0.052) + sin(x * 0.31)
  return (
    quay +
    (curves - 19) * ease(94, 161, x) +
    28 * ease(217, 326, x) +
    (curves + 15) * ease(59, 109, -x) -
    50 * ease(295, 441, abs(x))
  )
}
export function peninsula(map, W) {
  for (let u = -511; u <= 511; u++) {
    const x = -u,
      coast = strand(x)
    for (let z = -383; z < coast + 31; z++) {
      const k = (z + 384) * W + u + 512
      const inlet = 13 * sin(0.031 * x + 1.2) + 8 * cos(0.082 * x)
      const edge = min(coast - z, 490 - abs(x) + 12 * sin(z * 0.046), z + 345 + inlet)
      if (edge < -30) continue
      // Backwaters behind the eastern marshes and the low western causeway.
      let dist = min(
        edge,
        hypot((x - 358) * 0.46, z + 115 + 28 * sin(0.028 * x)) - 23,
        hypot((x + 315) * 0.48, z + 159 + 16 * cos(x * 0.031)) - 18,
      )
      if (dist <= map.shore[k]) continue
      map.shore[k] = dist
      if (dist < -5) continue
      const slope = ease(99, 187, x) * ease(12, 100, -z)
      const south = ease(154, 289, -z),
        outer = ease(224, 358, abs(x))
      const relief =
        sin(x * 0.041 + sin(z * 0.044)) * 0.23 +
        cos(z * 0.055 - x * 0.033) * 0.2 +
        0.51 +
        0.05 * sin(0.191 * x + z * 0.15)
      let h =
        1.22 +
        ease(12, 91, -z) * 2.65 +
        ease(16, 53, -z) * 0.64 * sin(x * 0.041) +
        slope * (22 + 2.2 * sin(z * 0.04)) +
        south * (6 + 32 * relief) +
        outer * (27 * relief + 7) +
        ease(75, 148, u) * ease(34, 77, -z) * 12
      if (x > 115 && x < 278 && z > -69) h = h * (1 - ease(-70, -37, z)) + 1.34 * ease(-70, -37, z)
      if (u > 12 && u < 280 && z > -46) h = min(h, 1.22 + 0.25 * max(0, -z - 19))
      const cap = dist * (abs(x) < 18 ? 0.215 : 0.25) + max(0, dist - 6) * 0.65
      map.ground[k] = min(cap, h)
      if (dist > -2) map.tiles.add((floor(u / 40) + 15) * 32 + floor(z / 40) + 15)
    }
  }
}
const rect = (plot, x, z, pad) => {
  const u = x - plot.x,
    v = z - plot.z
  return (
    abs(u * plot.c - v * plot.s) < plot.w * 0.5 + pad && abs(u * plot.s + v * plot.c) < plot.d * 0.5 + pad
  )
}
const block = (x, z, w, d, turn = 0) => ({ x, z, w, d, turn, c: cos(turn), s: sin(turn) })
export const precincts = monuments.map((m) => ({ ...m, ...block(m.x, m.z, m.w, m.d, m.turn) }))
// The three cloisters sit off the church nave, leaving the forecourts open.
export const cloisters = [block(61, -86, 38, 27), block(56, -171, 46, 21), block(193, -164, 52, 32)]
export const customs = [
  block(-28, 11, 19, 8),
  block(91, 3, 16, 11),
  block(109, 1, 15, 11),
  block(132, -6, 19, 10),
]
const fixed = [...precincts, ...cloisters, ...customs]
const grid = new Map()
const key = (x, z) => floor(x / 16) * 256 + floor(z / 16)
function add(p) {
  const r = hypot(p.w, p.d) * 0.5 + 6
  for (let a = floor((p.x - r) / 16); a <= floor((p.x + r) / 16); a++)
    for (let b = floor((p.z - r) / 16); b <= floor((p.z + r) / 16); b++) {
      const k = a * 256 + b
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(p)
    }
}
for (const f of fixed) add(f)
export const lots = []
// A seeded subdivision of river lots, bazaar strips, residential courts
// and the less crowded rising ground. Preserve the main cross streets.
function overlaps(p, q) {
  const c = abs(p.c * q.c + p.s * q.s),
    s = abs(p.s * q.c - p.c * q.s)
  function test(a, b) {
    const u = b.x - a.x,
      v = b.z - a.z
    return (
      abs(a.c * u - a.s * v) < (a.w + c * b.w + s * b.d) * 0.5 + 0.55 &&
      abs(a.s * u + a.c * v) < (a.d + c * b.d + s * b.w) * 0.5 + 0.55
    )
  }
  return test(p, q) && test(q, p)
}
function layout() {
  let seed = 1679
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const extent = [-239, -208, -184, -144, -108, -76, -43, -5, 6, 46, 91, 128, 161, 207, 244, 278]
  const cross = [16, -15, -49, -82, -116, -148, -187, -221, -253]
  for (let k = 0; k < extent.length - 1; k++)
    for (let n = 0; n < cross.length - 1; n++) {
      const l = extent[k],
        r = extent[k + 1],
        top = cross[n],
        base = cross[n + 1]
      if (l === -5) continue
      const suburb = n > 5 || k === 0 || k > 12
      const turn = (rnd() - 0.5) * (suburb ? 0.43 : 0.19)
      for (const side of [-1, 1]) {
        let a = l + 2.6
        while (a < r - 7) {
          const w = min(r - 2 - a, 5.4 + rnd() * (suburb ? 6 : 4.7)),
            d = 6.7 + rnd() * 4.4
          const x = a + w / 2,
            z =
              (side > 0 ? top - 2.8 - d / 2 - rnd() : base + 2.8 + d / 2 + rnd()) +
              (n > 2 ? 2.4 * sin(x * 0.039 + n * 1.3) : 0)
          a += w + 0.93 + (rnd() < 0.22 ? 2.4 : 0.23)
          const h = 2.96 + rnd() * 0.89 + 3 * (rnd() < (z > -90 ? 0.57 : 0.31) ? 1 : 0)
          const style = floor(rnd() * 11),
            detail = rnd()
          if (
            w < 4.8 ||
            z + d / 2 > strand(x) - 3.9 ||
            (x < -18 && z > -61) ||
            (x > 135 && z > -61) ||
            (abs(x) < 22 && z > -23) ||
            (abs(x) < 12 && z > -55) ||
            rnd() < (suburb ? 0.23 : 0.035)
          )
            continue
          if (x > 12 && x < 79 && z > -183 && z < -20) continue
          if ((x > 77 && x < 117 && z > -67) || (x > 143 && x < 242 && z < -63 && z > -186)) continue
          const plot = { ...block(x, z, w, d, turn + (side < 0 ? PI : 0)), style, h, detail }
          if ((grid.get(key(x, z)) || []).some((p) => overlaps(plot, p))) continue
          lots.push(plot)
          add(plot)
        }
      }
    }
  // Narrow houses in the auction street face each other. A secondary ribbon
  // skirts the west ridge, following the older river road.
  for (const side of [-1, 1]) {
    for (let z = -29; z > -192; z -= 7.3 + rnd() * 3.2) {
      const x = side * (10.4 + rnd() * 0.5)
      const p = { ...block(x, z, 6.74, 8.13, (-side * PI) / 2), style: 4, h: 5.6 + rnd() * 2, detail: rnd() }
      if (fixed.some((f) => overlaps(f, p)) || lots.some((l) => overlaps(l, p))) continue
      lots.push(p)
      add(p)
    }
  }
  for (let j = 0; j < 760; j++) {
    const x = rnd() * 471 - 195,
      z = -31 - rnd() * 196
    if (
      abs(x) < 19 ||
      (x < -12 && z > -75) ||
      (x > 120 && z > -62) ||
      (x > -4 && x < 83 && z > -174) ||
      (abs(x - 174) < 64 && z > -186 && z < -88)
    )
      continue
    const a = sin(x * 0.015 + z * 0.014) * 0.36 + (j % 2 ? PI / 2 : 0)
    const p = {
      ...block(x, z, 5 + rnd() * 2, 4 + rnd() * 3, a),
      style: Math.floor(rnd() * 11),
      h: 2.21 + rnd() * 1.26,
      detail: rnd(),
    }
    if ((grid.get(key(x, z)) || []).some((f) => overlaps(f, p))) continue
    lots.push(p)
    add(p)
  }
}
layout()
export function building(x, z, pad = 0.29) {
  if (abs(x) < 6 && abs(z - 12) < 1.38 + pad && abs(x) > 2.46 - pad) return arch
  for (const p of grid.get(key(x, z)) || []) if (rect(p, x, z, pad)) return p
}
export function avenue(x, z) {
  return abs(x) < 5.5 && z < 14 && z > -218
}
export function reserve(x, z, space) {
  return (
    !!building(x, z, 1.6 + space * 0.48) ||
    avenue(x, z) ||
    (abs(z - strand(x)) < (abs(x) < 18 ? 9 : 3) && abs(x) < 156)
  )
}
