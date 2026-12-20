import { peninsula, precincts, cloisters, lots, customs, ease } from './velha.js'
// Each coast uses its own local axes. Landmarks and their footpaths stay put
// across seasons. The foam, sailing collision and terrain read the same samples.
export const banks = [
  [
    [-84, -56, 39, 17, 0.43, 3, 'Diving camp'],
    [102, -100, 61, 24, -0.33, 4, 'Chank strand'],
    [-216, 25, 86, 29, -0.35, 5, 'Salt landing'],
    [346, 17, 100, 69, 0.2, 8],
    [419, -58, 65, 56, 0.38, 6],
    [311, 104, 124, 45, -0.23, 4],
    [121, 177, 144, 60, 0.22, 6],
    [14, 121, 78, 25, 0.14, 4],
    [-160, 184, 103, 45, -0.19, 5],
    [-346, 92, 93, 28, -0.49, 4],
    [-133, -132, 41, 12, 0.37, 3],
    [238, -153, 66, 16, -0.36, 4],
    [63, -193, 30, 9, 0.11, 2],
    [-302, -135, 105, 34, 0.41, 6],
  ],
  [
    [-105, 183, 73, 41, -0.12, 9, 'Ferry chapel'],
    [120, 154, 74, 37, -0.26, 7, 'Rice bund'],
    [-186, -31, 0, 0, 0, 0, 'Laterite quay'],
    [-175, 269, 168, 82, -0.26, 20],
    [-290, 224, 126, 74, -0.12, 14],
    [-382, 178, 104, 62, 0.07, 27],
    [162, 252, 129, 95, 0.23, 26],
    [318, 217, 164, 108, 0.23, 31],
    [367, 104, 128, 54, 0.06, 9],
    [-64, 328, 75, 45, 0.04, 11],
    [-259, 139, 55, 10, -0.08, 2],
  ],
  [],
]
const { sin, cos, min, max, abs, hypot, floor } = Math
const W = 1025,
  H = 769
const maps = []
function generate(i) {
  const shore = new Float32Array(W * H).fill(-36),
    ground = new Float32Array(W * H).fill(-5)
  const tiles = new Set()
  for (const [x, z, l, w, a, rise, label] of banks[i]) {
    if (!l) continue
    const c = cos(a),
      s = sin(a),
      dx = Math.ceil(abs(c * l) + abs(s * w) + 49),
      dz = Math.ceil(abs(s * l) + abs(c * w) + 49)
    for (let u = max(x - dx, -511); u < min(x + dx, 512); u++)
      for (let v = max(z - dz, -383); v < min(z + dz, 384); v++) {
        const p = u - x,
          q = v - z,
          k = (v + 384) * W + u + 512
        const length = (c * p + s * q) / l
        const width = (-s * p + c * q + sin(length * 5) * w * 0.16) / w
        const shape = (1 - hypot(length, width)) * min(l, w)
        if (shape < -34) continue
        const a1 = sin(u * 0.15 + v * 0.083) + sin(v * 0.21 - u * 0.065)
        const edge = shape + 1.45 * a1 + 0.57 * cos(u * 0.32 - v * 0.44) + 0.28 * sin(u * 0.84 + 0.27 * v)
        if (edge < shore[k]) continue
        shore[k] = edge
        if (edge < -6) continue
        const swell = 0.51 + 0.18 * sin(0.066 * u + 0.079 * v) + 0.19 * cos(0.127 * v - 0.019 * u) + 0.05 * a1
        const h = min(edge * 0.22 + max(0, edge - 5) * 0.24, 1 + rise * swell)
        const fade = label ? min(1, max(0, (hypot(p, q) - 12) / 11)) : 1
        ground[k] =
          edge <= 0 ? edge * 0.24 : min(edge * 0.22 + max(0, edge - 5) * 0.24, h * fade + 1.34 * (1 - fade))
        if (edge > -2) tiles.add((floor(u / 40) + 15) * 32 + floor(v / 40) + 15)
      }
  }
  if (i === 1) {
    peninsula({ shore, ground, tiles }, W)
    // Level physical plinths and feather the cut into the hill. Both
    // collision and the terrain mesh sample these graded heights.
    for (const p of [...lots, ...cloisters, ...customs, ...precincts]) {
      const r = Math.ceil(hypot(p.w, p.d) * 0.5 + 9),
        x = Math.round(-p.x),
        z = Math.round(p.z)
      const h = ground[(z + 384) * W + x + 512]
      const monumental = !!p.name
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) {
          const idx = (z + b + 384) * W + x + a + 512
          const d = max(abs(-a * p.c - b * p.s) - p.w * 0.5, abs(-a * p.s + b * p.c) - p.d * 0.5)
          const f = (1 - ease(monumental ? 2 : 0.2, monumental ? 8 : 2.2, d)) * ease(2, 6, shore[idx])
          ground[idx] += (h - ground[idx]) * f
        }
    }
  }
  return { shore, ground, tiles: [...tiles].map((t) => [(floor(t / 32) - 15) * 40, ((t % 32) - 15) * 40]) }
}
export function extras(i) {
  return (maps[i] ??= generate(i))
}
export function extra(i, u, v, depth = false) {
  if (i === 2 || u < -512 || u >= 512 || v < -384 || v >= 384) return depth ? -36 : -5
  const map = extras(i),
    f = depth ? map.shore : map.ground
  const U = floor(u),
    V = floor(v),
    k = (V + 384) * W + U + 512,
    a = u - U,
    b = v - V
  return a + b <= 1
    ? f[k] * (1 - a - b) + a * f[k + 1] + b * f[k + W]
    : f[k + W + 1] * (a + b - 1) + f[k + 1] * (1 - b) + f[k + W] * (1 - a)
}
