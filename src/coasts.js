import { overseas } from './gazetteer.js'
import { building } from './velha.js'
import { extra, banks } from './banks.js'
import { onSight } from './sights.js'
import { mouthOf } from './mouths.js'
import { inCrag } from './crag.js'
const pt = (x, z) => ({ x, z })
export const ports = [
  {
    x: 0,
    z: 0,
    r: 20,
    name: 'Mannar',
    sub: 'Coast of Ceylon',
    sign: -1,
    market: pt(6, 2),
    tower: pt(-11, -3),
    dock: pt(0, -24),
  },
  {
    x: -50,
    z: 945,
    r: 20,
    name: 'Goa',
    sub: 'Mandovi estuary',
    sign: 1,
    market: pt(-57, 948),
    tower: pt(-42, 940),
    dock: pt(-50, 969),
  },
  {
    x: -19,
    z: -1125,
    r: 19,
    name: 'Sindh',
    sub: 'Lahari Bandar · Indus delta',
    sign: 1,
    market: pt(-25, -1119),
    tower: pt(-27, -1130),
    dock: pt(-19, -1102),
  },
]

export const allPorts = [...ports, ...overseas]

// u runs away from the harbour, v runs across the local valley.
export function site(i, u, v) {
  const p = ports[i]
  return { x: p.x + (i === 2 ? v : i === 0 ? u : -u), z: p.z + (i === 2 ? -u : v) }
}
export function inland(i, x, z) {
  const p = ports[i]
  return [i === 2 ? p.z - z : i === 0 ? x - p.x : p.x - x, i === 2 ? x - p.x : z - p.z]
}
const { sin, cos, max, min, abs, hypot } = Math
export const smooth = (a, b, t) => {
  const f = max(0, min(1, (t - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
const mix = (a, b, t) => a + (b - a) * t
export const lodge = (i) => site(i, 174, 3.2)
export const lanes = [
  [164, -3.8, 6, 5],
  [174, -5.7, 9, 5.4],
  [184, -4, 6, 5],
  [164, 15, 5.6, 4.8],
  [184, 16, 6.2, 5.1],
  [174, 11, 1.6, 1.6],
  [174, 1.3, 3.4, 1.15],
]
export const outerNames = ['Salt gardens', 'The flooded terraces', 'Sandstone gate']
export const outerEnd = [
  [253, 6],
  [253, 6],
  [253, 6],
]
export function terrace(u) {
  return (
    14.32 -
    1.42 * smooth(201, 203, u) -
    1.48 * smooth(213, 215, u) -
    1.52 * smooth(225, 227, u) -
    1.22 * smooth(237, 239, u)
  )
}
export const camp = [
  [49, 9],
  [48, 9],
  [47, 9],
]
// Where the road runs between walls of rock, in Goa and Sindh.
export const defile = [
  [116, 6],
  [112, 13],
  [112, 9],
]
// The way in to the cave: where it is, which way it opens, and how high the floor lies.
export const cave = [
  [130, 48, 0.71, -0.71, 1.3],
  [72, -42, -1, 0, 2],
  [144, -6, -0.38, 0.92, 21.2],
]
// A worn track to it: where that leaves the road, or in Goa the open ground
// behind the houses, and how high it is there.
const turnings = [
  [122, 9, 4],
  [57, -21, 1.65],
  [139, 11, 19.9],
]
// How far a point is from the track, and how far along it.
export function track(i, u, v) {
  const [a, b] = turnings[i],
    [mu, mv, du, dv] = cave[i],
    x = mu + du * 7 - a,
    y = mv + dv * 7 - b
  const f = max(0, min(1, ((u - a) * x + (v - b) * y) / (x * x + y * y)))
  return [hypot(u - a - x * f, v - b - y * f - 1.6 * sin(f * 6.28)), f]
}
export const falls = [
  [77, -6],
  [139, 23],
]
export function trail(i, u) {
  const turn = smooth(21, 50, u)
  const v =
    turn *
    (i === 1
      ? 9 + 4 * sin((u - 48) * 0.12)
      : i === 2
        ? 9 + 3 * sin((u - 47) * 0.15)
        : 9 + 6 * sin((u - 49) * 0.12))
  const [a, b] = defile[i]
  if (u > 156) return mix(v, 6, smooth(156, 163, u))
  return mix(b, v, smooth(i ? 10 : 2, i ? 21 : 15, abs(u - a)))
}
function ellipse(u, v, x, z, a, b) {
  return (1 - hypot((u - x) / a, (v - z) / b)) * min(a, b)
}
// Signed distance estimate. Preserve the three short approach channels and whale course.
export function shore(i, u, v) {
  const r = ports[i].r
  const radius = hypot(u, v)
  const irregular =
    smooth(r - 5, r - 1, radius) *
    (1 - smooth(r + 2, r + 7, radius)) *
    smooth(3, 9, i === 2 ? abs(v) : abs(u))
  const town =
    r +
    0.95 -
    radius +
    irregular *
      (0.53 * sin(0.79 * u - 0.4 * v) + 0.41 * cos(0.56 * v + 0.23 * u) + 0.22 * sin(1.33 * u + 0.84 * v))
  if (u < 5) return town
  const rough =
    2.9 * sin(0.14 * u + 0.13 * v) + 1.6 * sin(0.29 * u - 0.22 * v) + 0.55 * sin(0.61 * u + 0.35 * v)
  const width = i === 0 ? 37 : i === 1 ? 61 : 67
  let q = max(
    ellipse(u, v, 108, i === 0 ? 24 : 0, 102, width),
    ellipse(u, v, 36, 3, 33, 17),
    ellipse(u, v, 159, i === 0 ? 53 : -39, 40, 25),
    ellipse(u, v, 90, i === 0 ? 50 : 36, 38, 27),
  )
  if (i === 0) {
    q = max(q, ellipse(u, v, 140, -10, 39, 21))
    q = min(q, -ellipse(u, v, 86, 50, 32, 14), v + 12 + smooth(46, 95, u) * 25)
  }
  if (i === 1) q = min(q, -ellipse(u, v, 83, 54, 22, 26), 0.61 * u + 8 - abs(v))
  if (i === 2) q = min(q, -ellipse(u, v, 112, 61, 35, 23), u * 0.81 + 11 - abs(v))
  if (u > 154) {
    const headland = ellipse(u, v, 222, 6, 57, i === 0 ? 33 : i === 1 ? 43 : 32)
    const spit = ellipse(u, v, 253, i === 2 ? -19 : 30, 27, 22)
    const inlet = ellipse(u, v, 227, i === 0 ? -27 : i === 1 ? 44 : -26, 17, 18)
    const shelf = min(u - 154, 279 - u, (i === 0 ? 24 : 46) - abs(v - 6))
    q = max(q, shelf, min(max(headland, spit), -inlet))
  }
  const neck = min(
    u - 5,
    52 - u,
    15 + 1.2 * sin(u * 0.28) + smooth(10, 37, u) * 3 - abs(v - (i === 0 ? 2 : 0)),
  )
  return max(town, neck, q + rough * smooth(7, 30, u))
}
const mesa = (u, v, x, z, w, d) =>
  smooth(-2, 2, ellipse(u, v, x, z, w, d) + sin(u * 0.52) * 0.64 + sin(v * 0.73))
function altitude(i, u, v) {
  const edge = shore(i, u, v)
  if (edge < 0) return max(-4, edge * 0.24)
  const width = ports[i].r - 5
  const rise = smooth(18, 43, u)
  const a = sin(u * 0.19 + v * 0.063) + cos(v * 0.23 - u * 0.088) + sin(0.53 * u) * sin(0.38 * v) * 0.32
  const b = sin(u * 0.06 + v * 0.11) + cos(v * 0.077 - u * 0.16)
  let h = 1.22
  if (i === 0) {
    h += rise * (1.9 + 0.55 * a + 0.58 * b + 1.1 * cos(v * 0.41 + sin(u * 0.15)))
    h += smooth(120, 148, u) * (2 + 1.3 * b)
  } else {
    const high = smooth(51, 127, u)
    h += rise * (2 + 0.49 * a + 0.61 * b) + high * (i === 1 ? 12 : 17)
    if (i === 1) {
      // A stepped laterite wall across a plunge pool. The footpath climbs around its south end.
      const pool = hypot(u - 71, (v + 6) * 1.23)
      h = mix(h, 2.23 + 0.32 * a, 1 - smooth(7, 15, pool))
      h += mesa(u, v, 99, -13, 23, 18) * 13
      h += mesa(u, v, 146, 19, 21, 19) * 11
      h += mesa(u, v, 155, -26, 42, 18) * 9
      h += mesa(u, v, 58, 30, 17, 10) * 5
      h += 5 * smooth(26, 45, abs(v)) * (1 + b * 0.37)
    } else {
      for (let j = 0; j < 4; j++) h += mesa(u, v, 86 + j * 4, -13 - j * 2, 25 - j * 2, 15 - j) * 3.25
      h +=
        mesa(u, v, 66, 29, 26, 13) * 8 + mesa(u, v, 151, 24, 30, 12) * 10 + mesa(u, v, 165, -31, 39, 24) * 16
      h += smooth(18, 49, abs(v)) * (10 + 4 * b + 2 * a)
    }
    h = mix(
      h,
      1.22 + rise * (2 + 0.28 * a) + high * (i === 1 ? 12 : 17),
      1 - smooth(2.7, 7, abs(v - trail(i, u))),
    )
    let [cu, cv] = defile[i]
    const cut = max(abs(u - cu) - 9, abs(v - cv) - 3)
    h = mix(h, i === 1 ? 13.1 : 17.65, 1 - smooth(0, 7, cut))
    if (i === 1) {
      // Second cascade in an upland ravine.
      h = mix(h, 14.6, 1 - smooth(4, 10, hypot(u - 133, v - 23)))
      h += smooth(137, 140, u) * (1 - smooth(3, 9, abs(v - 23))) * 3
      for (const [x, z] of falls) {
        if (abs(x - u) > 16 || abs(z - v) > 10) continue
        const d = hypot(u - x + 6, (v - z) * 1.22) + 0.36 * sin(v * 1.68) + 0.24 * sin(u * 2)
        const water = x === 77 ? 2.15 : 14.98
        const floor = water - 0.65 + 1.12 * smooth(3.4, 6.3, d)
        h = mix(h, floor, (1 - smooth(6.4, 9, d)) * (1 - smooth(x - 3, x - 1, u)))
        h = max(
          h,
          (water + (x === 77 ? 14 : 10)) *
            smooth(x - 3, x + 2, u) *
            (1 - smooth(3.5, 6, abs(v - z))) *
            (1 - smooth(x + 3, x + 9, u)),
        )
      }
    }
  }
  if (u > 161) {
    // Meet the existing track at its own grade. Keep a continuous path across
    // the bunds, and a clear floor between the two walls of the ravine.
    const lateral = abs(v - 6)
    const waviness = sin(u * 0.19 + v * 0.061) + 0.34 * sin(u * 0.57)
    let far
    if (i === 0) {
      far = 1.12 + smooth(15, 24, lateral) * (0.91 + 0.51 * waviness)
      far += smooth(239, 264, u) * (0.86 + 0.55 * cos(v * 0.41 + waviness) + 0.42 * a)
    } else if (i === 1) {
      const level =
        14.32 -
        1.42 * smooth(197, 206, u) -
        1.48 * smooth(209, 218, u) -
        1.52 * smooth(221, 230, u) -
        1.22 * smooth(233, 243, u)
      far =
        level + smooth(4, 6, lateral) * 0.6 + smooth(12, 14, lateral) * 1.15 + smooth(19, 21, lateral) * 1.64
      far += smooth(21, 33, lateral) * max(1, 11 + 3.5 * a + 4 * b)
      far -= smooth(247, 273, u) * 7
      const bund = smooth(1, 2, lateral) * (1 - smooth(16, 22, lateral))
      far = mix(
        far,
        terrace(u) + 1.12 * smooth(8, 10, lateral),
        bund * smooth(186, 191, u) * (1 - smooth(241, 249, u)),
      )
    } else {
      const cleft = lateral - 3.6 - 2.1 * waviness
      far =
        17.4 +
        0.46 * waviness +
        smooth(2, 7, cleft) * 8 +
        smooth(8, 10, cleft) * 5 +
        smooth(11, 17, cleft) * (8 + 4 * b)
      far += smooth(5, 14, lateral) * smooth(0, 1.3, cos(u * 0.22 + v * 0.09) + 0.42) * 7
      far -= smooth(232, 259, u) * 10
      far = mix(far, 17.4 + 0.46 * waviness - smooth(232, 259, u) * 10, 1 - smooth(2.2, 5, lateral))
    }
    h = mix(h, far, smooth(161, 191, u))
  }
  const yard = max(abs(u - 174) - 14, abs(v - 5) - 14)
  if (yard < 6) h = mix(h, [2.32, 14.92, 18.72][i], 1 - smooth(0, u > 174 ? 3 : 6, yard))
  // Level the areas occupied by the roadside platform and the cart.
  h = mix(h, i === 0 ? 1.35 : 2.44, 1 - smooth(3.4, 6.2, hypot(u - 31, v + 5)))
  h = mix(h, i === 0 ? 4.24 : 3.62, 1 - smooth(2.3, 4.5, hypot(u - 40, v - 13)))
  const [cx, cz] = camp[i]
  h = mix(h, 3.15, 1 - smooth(5, 10, hypot(u - cx, v - cz)))
  if (hypot(u, v) < width - 0.01) return 1.22
  h = min(h, edge * 0.215 + max(0, edge - 6) * 0.92)
  // The track climbs or falls evenly to the cave.
  const [off, along] = track(i, u, v)
  if (off < 8) h = mix(h, mix(turnings[i][2], cave[i][4], along), 1 - smooth(2, 8, off))
  // Level ground in the way in to the cave and just before it.
  const [mu, mv, du, dv, sill] = cave[i],
    out = (u - mu) * du + (v - mv) * dv,
    side = abs((v - mv) * du - (u - mu) * dv)
  return mix(h, sill, 1 - smooth(0, 3, max(side - 3.2, out - 5, -11 - out)))
}
// Both physics and the graphics mesh sample these exact triangles.
export const bounds = [-24, 296, -80, 88]
const [lo, hi, left, right] = bounds,
  stride = hi - lo + 1
export const heights = ports.map((_, i) => {
  const field = new Float32Array(stride * (right - left + 1))
  for (let v = left; v <= right; v++)
    for (let u = lo; u <= hi; u++) field[(v - left) * stride + u - lo] = altitude(i, u, v)
  return field
})
export function height(i, u, v) {
  const extension = extra(i, u, v)
  if (i === 1 && u >= 24 && u <= 74 && v < 5 && v > -32) {
    const f = 1 - smooth(0, 6, max(abs(u - 49) - 15, abs(v + 11) - 11))
    return mix(max(coreHeight(i, u, v), extension), 1.65, f)
  }
  return max(coreHeight(i, u, v), extension)
}
function coreHeight(i, u, v) {
  if (u < lo || u >= hi || v < left || v >= right) return -5
  const x = Math.floor(u),
    z = Math.floor(v),
    k = (z - left) * stride + x - lo,
    a = u - x,
    b = v - z,
    h = heights[i]
  return a + b <= 1
    ? h[k] * (1 - a - b) + a * h[k + 1] + b * h[k + stride]
    : h[k + stride + 1] * (a + b - 1) + h[k + 1] * (1 - b) + h[k + stride] * (1 - a)
}
export const landHeight = (i, x, z) => height(i, ...inland(i, x, z))
export function bank(i, x, z) {
  const [u, v] = inland(i, x, z)
  return max(shore(i, u, v), extra(i, u, v, true))
}
export function solid(i, u, v) {
  if (i === 1 && building(-u, v)) return true
  for (const [x, z, , , , , name] of banks[i]) {
    if (!name) continue
    const side = abs(u - x)
    if (abs(v - z + 6) < 2.6 && (side < 3.1 || abs(side - 7) < 2.35)) return true
  }
  if (i === 2 && abs(u - 174) < 15) {
    if (abs(abs(u - 174) - 13.3) < 0.51 && abs(abs(v - 6) - 6.74) < 4.01) return true
    if (
      (abs(u - 166) < 0.91 && abs(v - 10.75) < 1.66) ||
      (abs(u - 168) < 0.89 && abs(v - 11.5) < 1.8) ||
      (abs(u - 178.96) < 2.22 && abs(v - 11.1) < 0.92)
    )
      return true
  }
  if (!i && abs(u - 173.75) < 8.1 && abs(v - 10.1) < 0.39) return true
  if (i === 0 ? onSight(0, u, v, 0.4) : i === 2 && onSight(2, v, -u, 0.4)) return true
  if (
    abs(u - 174) < 17 &&
    lanes.some(([x, z, w, d]) => abs(x - u) < w * 0.5 + 0.24 && abs(z - v) < d * 0.5 + 0.24)
  )
    return true
  if (i === 1 && abs(u - 201.6) < 2.15 && abs(v - 2.65) < 1.25) return true
  if (i === 2 && (abs(u - 211) < 3.15 || abs(u - 230) < 3.15) && abs(abs(v - 6) - 9.6) < 4.45) return true
  if ((abs(u - 40) < 1.57 && abs(v - 13) < 1.24) || (abs(u - 31) < 2.6 && abs(v + 5) < 1.93)) return true
  const p = site(i, u, v)
  if (inCrag(mouthOf(i), p.x, p.z)) return true
  if (i) {
    const [a, b] = defile[i]
    if (abs(u - a) < 9.1 && abs(v - b) > 2.5 && abs(v - b) < 5.2) return true
  }
  return false
}
export const seaBounds = [-600, 600, -1530, 1380]
export function regionOf(s) {
  return s.port >= 0 ? s.port : (s.foreignSea ?? (s.z > 500 ? 1 : s.z < -500 ? 2 : 0))
}
// Keeps a ship off the land. Returns the way she was pushed, or nothing.
export function pushToSea(s) {
  const x = s.x,
    z = s.z
  for (let i = 0; i < 3; i++) {
    const [u, v] = inland(i, s.x, s.z)
    if (abs(u) > 512 || abs(v) > 384) continue
    for (let n = 0; n < 4; n++) {
      let h = bank(i, s.x, s.z) + 2.03
      if (h <= 0) break
      const dx = bank(i, s.x + 0.35, s.z) - bank(i, s.x - 0.35, s.z),
        dz = bank(i, s.x, s.z + 0.35) - bank(i, s.x, s.z - 0.35)
      const len = hypot(dx, dz) || 1
      s.x -= (dx * h) / len
      s.z -= (dz * h) / len
    }
  }
  const n = hypot(s.x - x, s.z - z),
    off = n > 1e-5 ? [(s.x - x) / n, (s.z - z) / n] : null
  const p = ports[regionOf(s)]
  s.x = max(p.x - 511, min(p.x + 511, s.x))
  s.z = max(p.z - 380, min(p.z + 380, s.z))
  return off
}
export function coastMask() {
  const [x, X, z, Z] = seaBounds,
    w = X - x + 1,
    h = Z - z + 1
  const data = new Uint8Array(w * h)
  for (let i = 0; i < 3; i++)
    for (let u = lo - 28; u <= hi + 28; u++)
      for (let v = left - 28; v <= right + 28; v++) {
        const q = site(i, u, v)
        if (q.x < x || q.x > X || q.z < z || q.z > Z) continue
        const j = (q.z - z) * w + q.x - x
        data[j] = max(data[j], min(255, Math.round(191 + shore(i, u, v) * 7)))
      }
  for (let i = 0; i < 2; i++) {
    for (let u = -511; u < 512; u++)
      for (let v = -383; v < 384; v++) {
        const d = extra(i, u, v, true)
        if (d < -27) continue
        const q = site(i, u, v),
          j = (q.z - z) * w + q.x - x
        data[j] = max(data[j], min(255, Math.round(191 + d * 7)))
      }
  }
  // A port, spit and lagoon can each use a different local distance
  // estimate. Propagate the closest shore outwards to avoid an abrupt
  // colour seam where their depth estimates disagree offshore.
  for (const direction of [1, -1]) {
    const from = direction > 0 ? w + 1 : data.length - w - 2,
      end = data.length - 1 - from
    for (let j = from; j !== end; j += direction) {
      if (data[j] > 184 || j % w === 0 || j % w === w - 1) continue
      const row = j - direction * w
      data[j] = max(data[j], data[j - direction] - 7, data[row] - 7, data[row - 1] - 10, data[row + 1] - 10)
    }
  }
  return { data, w, h }
}
