// Heads and hair: the shapes every figure is made from. A face is one surface,
// hair is combed over the same skull, and both are drawn as finely as `fineness`
// says the figure deserves.
import * as T from 'three'
import { cloth, group, handheld } from './mesh.js'
import { TAU, clamp } from './world.js'
import { smooth } from './gait.js'
const { sin, cos, PI, abs } = Math
// Elliptic cross sections, with independent cheek, brow, jaw and chin profiles.
// How finely to draw someone: 0 for the street on a phone, 1 for the street on a
// desktop screen, 2 for whoever the player is talking to.
export const fineness = (g) => (g.userData.street ? (handheld ? 0 : 1) : 2)
export function sculpt(parent, color, sections, n = 18, power = 1, fold = 0) {
  if (handheld) n = Math.max(8, Math.round(n * 0.7))
  const level = fineness(parent)
  if (level < 2) n = Math.min(n, n > 30 ? [20, 34][level] : [12, 20][level])
  const points = [],
    tri = []
  for (let [j, [y, xr, zr, z = 0, x = 0]] of sections.entries()) {
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        s = sin(a),
        c = cos(a),
        p = (v) => Math.sign(v) * Math.pow(abs(v), power)
      const r = 1 + fold * sin(7 * a + 0.33 * j)
      points.push([x + xr * p(s) * r, y, z + zr * p(c) * r])
      const a0 = j * n + i,
        a1 = j * n + ((i + 1) % n)
      if (j) tri.push([a0 - n, a1 - n, a1, a0 - n, a1, a0])
    }
  }
  let N = points.length - n
  for (let i = 1; i < n - 1; i++) tri.push([0, i + 1, i, N, N + i, N + i + 1])
  return cloth(parent, color, points, tri)
}
// One lock. The cross section is carried along the curve from ring to ring, so
// it cannot flip over where the lock points at the viewer.
export function strand(g, col, a, b, c, r) {
  const q = new T.QuadraticBezierCurve3(...[a, b, c].map((p) => new T.Vector3(...p)))
  const ps = [],
    faces = [],
    level = fineness(g),
    segments = [3, 5, handheld ? 6 : 9][level],
    n = level < 2 || handheld ? 7 : 9
  const first = q.getTangent(0)
  let side = new T.Vector3(0, 0, 1).cross(first)
  if (side.lengthSq() < 0.04) side = new T.Vector3(1, 0, 0).cross(first)
  for (let i = 0; i <= segments; i++) {
    const f = i / segments,
      p = q.getPoint(f),
      v = q.getTangent(f)
    side.addScaledVector(v, -side.dot(v)).normalize()
    const depth = v.clone().cross(side)
    const w = r * (0.66 + 0.54 * sin(PI * f)) * (1 - f ** 3) + 0.001
    for (let j = 0; j < n; j++) {
      const angle = (j * TAU) / n
      ps.push(
        p
          .clone()
          .addScaledVector(side, w * cos(angle))
          .addScaledVector(depth, w * 0.62 * sin(angle))
          .toArray(),
      )
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) faces.push([k - n, l - n, l, k - n, l, k])
    }
  }
  return cloth(g, col, ps, faces)
}
// A smooth curve through a table of rows, read at any height in the first column.
export function profile(rows) {
  const slope = rows.map((_, i) => {
    const a = rows[Math.max(0, i - 1)],
      b = rows[Math.min(rows.length - 1, i + 1)]
    return a.map((v, k) => (b[k] - v) / (b[0] - a[0]))
  })
  return (y) => {
    let i = 0
    while (i < rows.length - 2 && y > rows[i + 1][0]) i++
    const d = rows[i + 1][0] - rows[i][0],
      u = clamp((y - rows[i][0]) / d, 0, 1),
      u2 = u * u,
      u3 = u2 * u
    return rows[i].map(
      (v, k) =>
        v * (2 * u3 - 3 * u2 + 1) +
        slope[i][k] * d * (u3 - 2 * u2 + u) +
        rows[i + 1][k] * (3 * u2 - 2 * u3) +
        slope[i + 1][k] * d * (u3 - u2),
    )
  }
}
export const bump = (x, sx, y, sy) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2)
export const boxy = (v) => Math.sign(v) * Math.pow(abs(v), 0.84)
// How far the features stand out from the plain egg of the head.
export function relief(x, y, nose) {
  const u = abs(x),
    [wide, tall, deep] = nose
  const tip = -0.05 * tall,
    down = clamp((0.036 - y) / (0.036 - tip), 0, 1),
    under = smooth(tip - 0.017, tip - 0.002, y)
  const width = (0.0125 + 0.0075 * down * down) * (0.6 + 0.4 * wide)
  return (
    deep * (0.0045 + 0.027 * down ** 1.3) * under * smooth(0.05, 0.02, y) * bump(x, width, 0, 1) +
    deep * 0.007 * bump(x, 0.0125 * wide, y - tip - 0.002, 0.0115) +
    deep * 0.0125 * bump(u - 0.0165 * wide, 0.0085, y - tip + 0.004, 0.0085) +
    // Lids above and below the eye, the brow, the cheekbone and the chin.
    0.0045 * bump(u - 0.06, 0.036, y - 0.027, 0.008) +
    0.003 * bump(u - 0.06, 0.03, y + 0.0235, 0.007) +
    0.0035 * bump(u - 0.055, 0.036, y - 0.042, 0.013) +
    0.006 * bump(u - 0.086, 0.032, y + 0.042, 0.026) +
    0.006 * bump(x, 0.032, y + 0.142, 0.016) -
    0.0035 * bump(x, 0.03, y + 0.1165, 0.0085)
  )
}
// The whole head is one surface. Points crowd toward the features.
export function skullOf(jaw) {
  return profile([
    [-0.171, 0.028, 0.038, 0.064],
    [-0.164, 0.056, 0.061, 0.055],
    [-0.15, jaw * 0.36 + 0.043, 0.088, 0.037],
    [-0.106, jaw, 0.112, 0.023],
    [-0.078, jaw * 0.5 + 0.067, 0.131, 0.013],
    [-0.045, 0.141, 0.14, 0.01],
    [-0.024, 0.146, 0.143, 0.008],
    [0.003, 0.148, 0.142, 0.004],
    [0.028, 0.148, 0.142, 0.002],
    [0.051, 0.148, 0.145, 0.006],
    [0.085, 0.147, 0.147, 0.002],
    [0.151, 0.12, 0.125, 0],
    [0.194, 0.066, 0.075, 0],
    [0.203, 0.01, 0.02, 0],
  ])
}
export function visage(parent, skin, skull, nose, more = () => 0) {
  const level = fineness(parent),
    low = !level,
    n = [18, 34, handheld ? 30 : 60][level],
    step = [0.019, 0.0105, handheld ? 0.0112 : 0.0056][level]
  const ys = low ? [-0.171, -0.155, -0.13] : [-0.171, -0.168, -0.162, -0.154, -0.146, -0.137, -0.128]
  for (let y = -0.119; y < 0.05; y += step) ys.push(y)
  ys.push(
    ...(low ? [0.06, 0.11, 0.165, 0.203] : [0.056, 0.072, 0.092, 0.116, 0.142, 0.168, 0.187, 0.198, 0.203]),
  )
  const points = [],
    tri = []
  ys.forEach((y, j) => {
    const [, xr, zr, z0] = skull(y)
    for (let i = 0; i < n; i++) {
      const v = (2 * i) / n - 1,
        a = PI * (0.36 * v + 0.64 * v ** 3),
        x = xr * boxy(sin(a))
      const front = smooth(0.12, 0.6, cos(a))
      points.push([x, y, z0 + zr * boxy(cos(a)) + front * (relief(x, y, nose) + more(x, y))])
      const p = j * n + i,
        q = j * n + ((i + 1) % n)
      if (j) tri.push([p - n, q - n, q, p - n, q, p])
    }
  })
  const top = points.length - n
  for (let i = 1; i < n - 1; i++) tri.push([0, i + 1, i, top, top + i, top + i + 1])
  return cloth(parent, skin, points, tri)
}
// Hair combed over the skull from a hairline to the crown. The comb marks run
// toward `knot`, where the hair is tied or falls. `edge` is the hairline: how
// high it sits at each angle round from the forehead to the nape.
export const hairlines = {
  drawn: profile([
    [0, 0.103],
    [0.45, 0.099],
    [0.85, 0.073],
    [1.2, 0.036],
    [1.55, 0.006],
    [1.95, -0.055],
    [2.5, -0.108],
    [PI, -0.121],
  ]),
  short: profile([
    [0, 0.096],
    [0.6, 0.101],
    [0.95, 0.075],
    [1.12, 0.024],
    [1.42, 0.012],
    [1.75, -0.012],
    [2.3, -0.07],
    [PI, -0.085],
  ]),
}
export function scalp(parent, color, skull, { edge, knot, thick, parted = false, wave = 0 }) {
  const level = fineness(parent),
    n = [16, 44, handheld ? 34 : 104][level],
    m = [4, 9, handheld ? 6 : 14][level]
  const marks = [0, 7, handheld ? 7 : 15][level]
  const centre = new T.Vector3(0, 0.05, -0.02),
    axis = new T.Vector3(...knot).sub(centre).normalize(),
    across = new T.Vector3(1, 0, 0),
    along = axis.clone().cross(across),
    points = [],
    tri = []
  for (let j = 0; j <= m; j++) {
    const f = j / m
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n - PI,
        from = edge(abs(a))[1],
        y = from + (0.2025 - from) * sin((f * PI) / 2)
      const [, xr, zr, z0] = skull(y)
      const at = new T.Vector3(xr * boxy(sin(a)), y, z0 + zr * boxy(cos(a)))
      const away = at.clone().sub(centre).normalize()
      const turn = Math.atan2(away.dot(across), away.dot(along))
      let rise = 0.003 + (thick - 0.003) * smooth(0, 0.24, f)
      rise += 0.0042 * smooth(0, 0.2, f) * (marks ? abs(sin(marks * turn + wave * sin(at.y * 41))) - 0.5 : 0)
      if (parted && at.z > -0.06)
        rise -= 0.008 * smooth(0.02, 0.2, f) * smooth(-0.06, 0, at.z) * Math.exp(-((at.x / 0.0075) ** 2))
      at.addScaledVector(away, rise)
      points.push(at.toArray())
      const p = j * n + i,
        q = j * n + ((i + 1) % n)
      if (j) tri.push([p - n, q - n, q, p - n, q, p])
    }
  }
  const top = points.length - n
  for (let i = 1; i < n - 1; i++) tri.push([top, top + i, top + i + 1])
  return cloth(parent, color, points, tri)
}
// Hair wound into a knot, with the turns showing.
export function coil(parent, color, x, y, z, r) {
  const level = fineness(parent),
    low = !level,
    g = group(parent, x, y, z),
    n = [8, 18, 26][level],
    m = [4, 9, 12][level],
    points = [],
    tri = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i < n; i++) {
      const f = (PI * j) / m,
        a = (TAU * i) / n
      const w = r * (1 + (low ? 0 : 0.07 * abs(sin(3.1 * f + a)) - 0.035))
      points.push([w * 1.08 * sin(f) * cos(a), w * sin(f) * sin(a), w * 0.86 * cos(f)])
      const p = j * n + i,
        q = j * n + ((i + 1) % n)
      if (j) tri.push([p - n, q, q - n, p - n, p, q])
    }
  cloth(g, color, points, tri)
  return g
}
