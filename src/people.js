import { performances } from './acting.js'
import { distantWalker } from './distant.js'
import { glove, speech, complexion } from './portrait.js'
import { performer, reach as solveArm } from './gesture.js'
import { ankle, rise, plantOf, walkShare, smooth } from './gait.js'
import { acrobat } from './moves.js'
import { dress } from './costume.js'
import * as T from 'three'
import {
  group,
  surface,
  box,
  cyl,
  rod,
  oval,
  ring,
  path,
  cloth,
  cream,
  bake,
  handheld,
  garment,
} from './mesh.js'
import { rng, TAU, clamp } from './world.js'
const { sin, cos, PI, abs } = Math
const metal = '#c18a46',
  cord = '#b48158',
  sole = '#362320',
  ink = '#26191c'
// Elliptic cross sections, with independent cheek, brow, jaw and chin profiles.
// How finely to draw someone: 0 for the street on a phone, 1 for the street on a
// desktop screen, 2 for whoever the player is talking to.
const fineness = (g) => (g.userData.street ? (handheld ? 0 : 1) : 2)
function sculpt(parent, color, sections, n = 18, power = 1, fold = 0) {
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
function strand(g, col, a, b, c, r) {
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
function profile(rows) {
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
const bump = (x, sx, y, sy) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2)
const boxy = (v) => Math.sign(v) * Math.pow(abs(v), 0.84)
// How far the features stand out from the plain egg of the head.
function relief(x, y, nose) {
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
function skullOf(jaw) {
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
function visage(parent, skin, skull, nose) {
  const level = fineness(parent),
    low = !level,
    n = [18, 34, handheld ? 36 : 60][level],
    step = [0.019, 0.0105, handheld ? 0.0095 : 0.0056][level]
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
      points.push([x, y, z0 + zr * boxy(cos(a)) + front * relief(x, y, nose)])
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
const hairlines = {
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
function scalp(parent, color, skull, { edge, knot, thick, parted = false, wave = 0 }) {
  const level = fineness(parent),
    n = [16, 44, handheld ? 44 : 104][level],
    m = [4, 9, handheld ? 8 : 14][level]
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
function coil(parent, color, x, y, z, r) {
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
function faceModel(parent, s, hair, id, R, variant, look) {
  const head = group(parent, 0, 0.672, 0.011),
    base = group(head),
    eyes = [],
    brows = [],
    pupils = []
  const masculine = id === 0 || id === 3 || id === 4 || id === 6
  const jaw = (masculine ? 0.119 : 0.102) * (variant ? 0.88 + (variant % 7) * 0.037 : 1)
  if (variant) head.scale.set(0.92 + (variant % 5) * 0.036, 0.96 + (variant % 3) * 0.042, 1)
  let shadow = new T.Color(s).multiplyScalar(0.61)
  const skull = skullOf(jaw)
  const nose = look
    ? [0.82 + (variant % 7) * 0.067, 0.92 + (variant % 4) * 0.051, 0.83 + (variant % 5) * 0.085]
    : [masculine ? 1.05 : 0.9, 1, 1]
  visage(base, s, skull, nose)
  // The outer tips notch into the temples. Only the lids contract when blinking.
  for (let side of [-1, 1]) {
    let ear = group(base, side * 0.146, -0.008, 0.002)
    oval(ear, s, 0, 0, 0, 0.027, 0.045, 0.032).rotation.z = -side * 0.28
    oval(ear, shadow, 0, 0.004, 0.023, 0.014, 0.026, 0.011)
    if (id !== 3 && (id !== 0 || side < 0) && (!look || id === 5 || variant % 3 === 1)) {
      ring(ear, id === 2 ? '#efd7af' : metal, 0, -0.048, 0.018, 0.019, 0.0038)
      if (id === 2 || (id === 5 && variant % 3 !== 1)) oval(ear, cream, 0, -0.071, 0.017, 0.008, 0.015, 0.008)
    }
    let sideTilt = side * 0.245
    let eye = group(head, side * (0.0605 + (variant ? ((variant % 5) - 2) * 0.0023 : 0)), -0.001, 0.146)
    eye.rotation.y = sideTilt
    eye.rotation.z = side * (id === 1 ? 0.135 : look ? (variant % 7) * 0.029 - 0.034 : 0.065)
    const width = (masculine ? 0.034 : 0.036) * (variant ? 0.91 + (variant % 4) * 0.04 : 1)
    const sclera = oval(eye, '#fbe6ce', 0, 0, 0, width, 0.0188, 0.008)
    sclera.geometry = sclera.geometry.clone()
    const white = sclera.geometry.attributes.position
    for (let k = 0; k < white.count; k++) white.setY(k, white.getY(k) * (1 - 0.45 * white.getX(k) ** 2))
    const iris = group(eye)
    oval(iris, ink, 0, 0.0006, 0.005, 0.0157, 0.017, 0.005)
    oval(iris, '#f9b658', 0.005, -0.007, 0.012, 0.003, 0.003, 0.0015)
    oval(iris, id === 0 ? '#3c5b52' : '#563222', 0, 0.001, 0.007, 0.0144, 0.0158, 0.0048)
    oval(iris, '#181521', 0, 0.003, 0.0104, 0.009, 0.012, 0.003)
    oval(iris, '#fffbea', -0.006, 0.009, 0.013, 0.0044)
    path(
      eye,
      ink,
      [
        [-side * width, 0, 0.004],
        [-side * 0.014, 0.017, 0.009],
        [side * 0.014, 0.018, 0.009],
        [side * (width + 0.005), 0.008, 0.002],
      ],
      0.0032,
    )
    strand(
      eye,
      shadow,
      [-side * 0.024, 0.016, 0.004],
      [0, 0.029, 0.004],
      [side * 0.032, 0.016, -0.003],
      0.0018,
    )
    strand(
      eye,
      ink,
      [side * 0.019, 0.016, 0.007],
      [side * 0.032, 0.011, 0.005],
      [side * 0.042, 0.012, 0],
      0.003,
    )
    path(
      eye,
      shadow,
      [
        [-side * 0.015, -0.018, 0.004],
        [side * 0.011, -0.019, 0.004],
        [side * 0.028, -0.013, 0.003],
      ],
      0.0016,
    )
    eye.remove(iris)
    bake(eye)
    bake(iris)
    eye.add(iris)
    pupils.push(iris)
    eyes.push(eye)
    let brow = group(head, side * 0.057, 0.038, 0.146)
    brows.push(brow)
    brow.rotation.y = sideTilt
    strand(
      brow,
      hair,
      [-side * 0.031, -0.006, 0.006],
      [side * 0.004, masculine ? 0.006 : 0.016, 0.011],
      [side * 0.048, 0.001, -0.011],
      (masculine ? 0.009 : 0.0065) * (look?.elder ? 0.87 : 1),
    )
    for (let j = 0; j < (id === 0 ? 8 : look ? variant % 5 : 3); j++) {
      let x = 0.064 + R() * 0.042
      oval(base, shadow, side * x, -0.033 - R() * 0.017, 0.158 - x * x * 2.94, 0.0018)
    }
  }
  const nostril = -0.0605 * nose[1]
  for (const a of [-1, 1])
    oval(base, shadow, a * 0.0095 * nose[0], nostril, 0.151 + 0.008 * nose[2], 0.0044, 0.002, 0.0042)
  if (look?.elder) {
    const crease = new T.Color(s).multiplyScalar(0.73)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 2; j++)
        strand(
          base,
          crease,
          [side * 0.084, -0.017, 0.135],
          [side * 0.097, -0.023 - j * 0.006, 0.129],
          [side * 0.107, -0.023 - j * 0.009, 0.12],
          0.0019,
        )
    }
  }
  if (look && id === 5 && [0, 2, 7, 8].includes(look.port) && variant % 2)
    oval(base, metal, -0.0195 * nose[0], -0.05, 0.156 + 0.01 * nose[2], 0.0046)
  const { mouth, articulate } = speech(head, s)
  if (id === 0 || id === 3 || id === 6) {
    let col = id === 3 ? '#a39c89' : new T.Color(hair).lerp(new T.Color(s), 0.15)
    for (let a of [-1, 1]) {
      strand(
        base,
        col,
        [a * 0.006, -0.074, 0.15],
        [a * 0.03, -0.073, 0.148],
        [a * 0.061, -0.104, 0.125],
        0.011,
      )
      for (let j = 0; j < 8; j++)
        strand(
          base,
          col,
          [a * (0.116 - j * 0.013), -0.056 - j * 0.009, 0.09 + j * 0.007],
          [a * (0.097 - j * 0.013), -0.142, 0.109 + j * 0.004],
          [a * (0.081 - j * 0.012), -0.158 - j * 0.004, 0.097 + j * 0.004],
          0.016,
        )
    }
  }
  // Hair mass, overlapping swept locks, and contrasting edge strands.
  const line = new T.Color(hair).lerp(new T.Color('#c87850'), 0.105)
  const covered = look && ['veil', 'scarf', 'cap', 'brim', 'knot'].includes(look.head)
  // Townspeople and Dewi comb their hair. Kit and Inês wear theirs loose.
  const combed = !covered && (look || id === 1),
    tied = combed && (id === 5 || id === 1)
  if (covered) {
    oval(base, hair, 0, 0.091, -0.038, 0.17, 0.147, 0.164)
    oval(base, hair, 0, 0.01, -0.094, 0.153, 0.159, 0.107)
  } else
    scalp(base, hair, skull, {
      edge: hairlines[tied ? 'drawn' : 'short'],
      knot: tied ? [0, 0.12, -0.2] : [0.04, 0.24, -0.12],
      thick: tied ? 0.013 : combed && look?.haircut !== 'curls' ? 0.02 : 0.026,
      parted: tied,
      wave: tied ? 0 : 0.7,
    })
  // A few short hairs that will not stay down.
  if (tied && !head.userData.street)
    for (const side of [-1, 1])
      strand(
        base,
        hair,
        [side * 0.126, 0.052, 0.082],
        [side * 0.151, 0.018, 0.077],
        [side * (0.147 + 0.006 * R()), -0.036 - 0.02 * R(), 0.066],
        0.0052,
      )
  if (!covered && !combed) {
    for (let side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        let z = -0.14 + i * 0.047
        strand(
          base,
          i % 2 ? hair : line,
          [side * 0.116, 0.13, z],
          [side * (0.18 + R() * 0.024), 0.003, z - 0.008],
          [side * (0.128 + R() * 0.055), -0.16 + R() * 0.1 + i * 0.008, z - 0.038],
          0.034,
        )
      }
    }
    for (let i = 0; i < 10; i++) {
      let x = (i - 4.4) * 0.029,
        dir = id === 2 ? -1 : 1
      strand(
        base,
        i % 4 === 0 ? line : hair,
        [x * dir, 0.194, -0.026],
        [x * dir + 0.055 * dir, 0.21 + R() * 0.065, 0.136],
        [
          (x - 0.042 + 0.024 * sin(i * 2.73)) * dir,
          0.073 + R() * 0.044 - abs(x) * 0.25 + 0.014 * cos(i * 2.16),
          0.169 - x * x * 2.9,
        ],
        0.038,
      )
    }
  }
  const headdress = group(head)
  if (tied) {
    coil(headdress, hair, 0, 0.135, -0.2, 0.082)
    if (id === 1)
      for (let i = 0; i < 4; i++) {
        const b = ring(
          headdress,
          i === 1 ? '#fc9967' : '#aa3427',
          0,
          0.113 + i * 0.017,
          -0.004,
          0.158 - i * 0.004,
          0.0115,
        )
        b.rotation.x = PI / 2 - 0.09
        b.scale.y = 1.04
      }
    else if (variant % 3 === 0) {
      const b = ring(headdress, look.edge, 0, 0.119, -0.004, 0.153, 0.006)
      b.rotation.x = PI / 2 - 0.16
      b.scale.y = 1.05
    }
    // A string of flowers round the knot, or a pin through it.
    if (look && [0, 1, 8].includes(look.port))
      for (let j = 0; j < 13; j++) {
        const a = (j * TAU) / 13
        oval(headdress, '#fff3dc', 0.088 * cos(a), 0.142 + 0.088 * sin(a), -0.176, 0.0145, 0.0145, 0.012)
      }
    else {
      rod(headdress, metal, [-0.12, 0.165, -0.196], [0.137, 0.226, -0.2], 0.003, 0.006)
      oval(headdress, '#ff9570', 0.137, 0.226, -0.2, 0.0125)
    }
  } else if (look?.haircut === 'curls' && id > 3) {
    if (!covered)
      for (let j = 0; j < 30; j++) {
        // Spread evenly over the top and back of the head.
        const y = 0.1 + 0.112 * ((j + 0.5) / 30),
          a = j * 2.4,
          [, xr, zr, z0] = skull(Math.min(0.2, y))
        oval(
          headdress,
          j % 3 ? hair : line,
          xr * sin(a),
          y + 0.008,
          z0 + zr * cos(a) - 0.006,
          0.034,
          0.03,
          0.034,
        )
      }
  } else if (id === 2) {
    for (let j = 0; j < 12; j++) {
      let a = (j * TAU) / 12
      oval(headdress, hair, cos(a) * 0.134, 0.093 + sin(a) * 0.105, -0.155, 0.061, 0.081, 0.071)
    }
    for (let j = -4; j <= 4; j++)
      oval(headdress, '#ebdfbd', j * 0.032, 0.206 - j * j * 0.0035, 0.116 - j * j * 0.002, 0.0125)
  } else if (id === 0) {
    for (let j = 0; j < 3; j++) {
      let b = ring(headdress, j === 1 ? '#a63725' : '#79301c', 0, 0.14 + j * 0.014, -0.012, 0.169, 0.011)
      b.rotation.x = PI / 2 - 0.07
      b.rotation.y = 0.08
      b.scale.y = 1.14
    }
  } else if (look) {
    if (covered) oval(headdress, hair, 0, 0.159, -0.022, 0.162, 0.099, 0.171)
  } else if (id > 3) {
    let cap = group(headdress, 0, 0.114, -0.016)
    cap.rotation.z = (R() - 0.5) * 0.46
    for (let j = 0; j < 5; j++)
      oval(cap, j === 1 ? '#914839' : cream, 0, j * 0.026, 0, 0.196 - j * 0.005, 0.052, 0.203 - j * 0.004)
  } else {
    oval(headdress, ink, 0, 0.197, -0.052, 0.183, 0.093, 0.185)
    cyl(headdress, ink, 0, 0.197, -0.052, 0.181, 0.183, 0.035, 24)
    oval(headdress, ink, 0, 0.291, -0.052, 0.015)
  }
  bake(headdress)
  bake(base)
  complexion(base, s, hair)
  return { head, headdress, eyes, brows, mouth, articulate, pupils }
}
export function traveller(root, h, id = 0, seed = 0, rival = false) {
  const R = rng(8899 + id * 7851 + seed * 975)
  let player = id < 3,
    actor = group(root),
    body = group(actor),
    hips = group(body, 0, 0.911, 0),
    spine = group(hips)
  let skin = h.skin,
    coat = h.coat,
    trim = h.sash,
    hair = h.hair
  const look = h.kit ? h : null
  if (h.street)
    actor.userData.street = body.userData.street = hips.userData.street = spine.userData.street = true
  if (look) {
    actor.scale.fromArray(look.scale)
    actor.userData.resident = look.key
  } else if (!player) {
    skin = id === 3 ? '#bd805c' : ['#b26440', '#8e492d', '#bd774e', '#99522e'][Math.floor(R() * 4)]
    coat =
      id === 3
        ? '#272331'
        : ['#724740', '#7d3028', '#347274', '#677447', '#703a55', '#bc7641'][Math.floor(R() * 6)]
    trim = id === 3 ? '#302624' : [cream, '#bd482a', '#456068'][seed % 3]
    hair =
      id === 3
        ? '#6b6255'
        : ['#706252', '#1d1214', '#281b1d', '#3d2421', '#241714', '#36231a', '#413333'][seed % 7]
    actor.scale.set(0.84 + R() * 0.28, 0.86 + R() * 0.14, 0.92 + R() * 0.14)
  }
  let { head, headdress, eyes, brows, mouth, articulate, pupils } = faceModel(
    spine,
    skin,
    hair,
    id,
    R,
    id >= 4 ? seed : 0,
    look,
  )
  let shirt = group(spine)
  let wide = id === 0 || id >= 3 ? 1 : 0.89
  const clothLight = look?.shirt ?? (id === 2 ? '#f5d9b1' : id === 1 ? '#b63c2b' : '#e7d1aa')
  const leather = '#613125'
  sculpt(
    shirt,
    id === 3
      ? coat
      : garment(
          look || (id >= 4 && seed % 4 === 0)
            ? 'canvas'
            : id === 0 || id === 6
              ? 'ajrak'
              : id === 1 || id === 5
                ? 'madder'
                : 'canvas',
          look || id === 2 || id === 4 || (id >= 4 && seed % 4 === 0) ? coat : '#ffeedb',
          2.1,
          1.88,
          'xy',
        ),
    [
      [-0.132, 0.207, 0.139],
      [0.05, 0.158, 0.117],
      [0.169, 0.15, 0.108],
      [0.282, 0.194, 0.142],
      [0.382, 0.221, 0.12],
      [0.432, 0.163, 0.099],
      [0.454, 0.083, 0.069],
    ],
    24,
    0.94,
    0.038,
  )
  sculpt(
    shirt,
    skin,
    [
      [0.4, 0.112, 0.082],
      [0.438, 0.083, 0.073, -0.002],
      [0.47, 0.069, 0.067, -0.004],
      [0.51, 0.065, 0.066, -0.004],
      [0.575, 0.068, 0.07, -0.002],
    ],
    22,
  )
  // Loose linen collar and the front opening.
  if (!look)
    for (let s of [-1, 1]) {
      cloth(
        shirt,
        id === 3 ? cream : clothLight,
        [
          [0, 0.215, 0.14],
          [s * 0.12, 0.416, 0.101],
          [s * 0.041, 0.457, 0.097],
          [0, 0.38, 0.134],
        ],
        [[0, 1, 2, 0, 2, 3]],
      )
      path(
        shirt,
        trim,
        [
          [s * 0.011, 0.19, 0.136],
          [s * 0.108, 0.384, 0.118],
          [s * 0.094, 0.44, 0.095],
        ],
        0.006,
      )
    }
  if (look && look.kit.coat === 'home') {
    const facing = look.cut === 'cross' ? 0.134 : 0.013
    for (const side of [-1, 1]) {
      path(
        shirt,
        look.band,
        [
          [0.09 * side, 0.441, 0.083],
          [0.069 * side, 0.357, 0.135],
          [facing * 0.79 + 0.012 * side, 0.25, 0.155],
          [facing + 0.01 * side, 0.104, 0.125],
        ],
        0.012,
      )
      path(
        shirt,
        look.edge,
        [
          [0.088 * side, 0.441, 0.096],
          [0.068 * side, 0.357, 0.148],
          [facing * 0.79 + 0.011 * side, 0.25, 0.167],
          [facing + 0.009 * side, 0.104, 0.138],
        ],
        0.004,
      )
    }
    for (let j = 0; j < 3; j++)
      oval(shirt, metal, facing * (1 - 0.05 * j), 0.126 + j * 0.048, 0.145 + 0.009 * j, 0.009)
  }
  if (!look) for (let j = 0; j < 4; j++) oval(shirt, metal, 0.019, 0.13 + j * 0.042, 0.13 + j * 0.006, 0.011)
  // Silk waist wraps with a woven border.
  for (let i = 0; i < 5; i++) {
    let band = cyl(shirt, i === 1 ? metal : trim, 0, 0.017 + i * 0.019, 0, 0.181, 0.183, 0.024, 22)
    band.scale.z = 0.776
    band.rotation.z = 0.042 * sin(i * 2)
  }
  for (let j = 0; j < 14; j++) {
    let a = (j * TAU) / 14
    box(shirt, cream, 0.183 * sin(a), 0.064, 0.143 * cos(a), 0.011, 0.013, 0.007, a).rotation.z = 0.74
  }
  let bag
  if (!look || ['papers', 'gourd', 'coil', 'vials'].includes(look.work)) {
    path(
      shirt,
      leather,
      [
        [-0.138, 0.417, 0.069],
        [-0.058, 0.317, 0.14],
        [0.08, 0.181, 0.116],
        [0.17, 0.041, 0.068],
      ],
      0.026,
    )
    path(
      shirt,
      leather,
      [
        [-0.138, 0.417, 0.069],
        [-0.12, 0.406, -0.12],
        [0.009, 0.24, -0.147],
        [0.169, 0.05, -0.045],
      ],
      0.025,
    )
    bag = group(shirt, 0.154, 0.017, -0.089)
    bag.rotation.y = -0.86
    box(bag, surface('teak', '#b99072', 1, 0.32), 0, 0, 0, 0.187, 0.16, 0.084)
    box(bag, '#9b5631', 0, 0.036, -0.049, 0.184, 0.073, 0.026)
    oval(bag, surface('brass', metal), 0, 0.011, -0.07, 0.016)
  }
  let collar = group(shirt, 0, 0.426, 0.006)
  for (let j = 0; j < 3; j++) {
    let b = ring(
      collar,
      look ? (j === 1 ? look.edge : look.band) : trim,
      0,
      (look ? 0.01 : 0.016) * j,
      0,
      look ? 0.105 : 0.122,
      look ? 0.012 : 0.024,
    )
    b.rotation.x = PI / 2 + 0.18
    b.scale.set(1.22, 0.94, 1)
  }
  if (id === 2) {
    for (let i = 0; i < 3; i++) {
      let x = (i - 1) * 0.041
      cyl(bag, i === 1 ? '#548c83' : '#703a1e', x, -0.038, -0.062, 0.017, 0.017, 0.067)
      cyl(bag, cream, x, 0.002, -0.062, 0.011, 0.011, 0.021)
    }
  }
  if (id === 0 || id === 1)
    for (let i = 0; i < 4; i++) {
      let b = ring(shirt, cord, -0.1 + i * 0.016, 0.149, -0.144, 0.074, 0.009)
      b.scale.y = 1.32
      b.rotation.y = 0.43
    }
  if (id === 3) {
    rod(shirt, metal, [0, 0.19, 0.154], [0, 0.334, 0.154], 0.01)
    box(shirt, metal, 0, 0.287, 0.153, 0.094, 0.018, 0.021)
  }
  bake(shirt)
  shirt.scale.x = wide
  let ribbon = group(spine, -0.057, 0.454, -0.102),
    tip = group(ribbon, 0, -0.21, 0)
  ribbon.visible = !look
  for (let [g, len] of [
    [ribbon, 0.22],
    [tip, 0.205],
  ]) {
    cloth(
      g,
      trim,
      [
        [-0.05, 0, 0],
        [0.041, 0, 0],
        [0.045, -len * 0.82, 0],
        [-0.034, -len, -0.01],
      ],
      [[0, 1, 2, 0, 2, 3]],
    )
    rod(g, cream, [-0.032, 0, 0.002], [-0.02, -len * 0.96, -0.01], 0.003)
    bake(g)
  }
  let legs = [],
    arms = []
  for (let s of [-1, 1]) {
    let thigh = group(hips, s * 0.096, 0, 0),
      shin = group(thigh, 0, -0.403, 0),
      foot = group(shin, 0, -0.395, 0)
    const wrapped = look?.hem >= 0.39
    let pants = group(thigh)
    pants.visible = !wrapped
    sculpt(
      pants,
      look?.dark ?? (id === 1 ? '#482b38' : id === 2 ? '#693144' : '#473530'),
      [
        [-0.443, 0.063, 0.069],
        [-0.372, 0.082, 0.097],
        [-0.241, 0.104, 0.102],
        [-0.044, 0.105, 0.116],
        [0.04, 0.085, 0.089],
      ],
      14,
      1,
      0.065,
    )
    bake(pants)
    let boot = group(shin)
    sculpt(
      boot,
      wrapped ? skin : sole,
      [
        [-0.406, 0.055, 0.062],
        [-0.32, 0.054, 0.069],
        [-0.179, 0.069, 0.086],
        [-0.117, 0.083, 0.084],
        [0.015, 0.066, 0.073],
      ],
      14,
    )
    if (wrapped) {
      // Only the length of shin below the woven hem needs to be drawn.
      const shorten = Math.max(0, look.hem - 0.48)
      boot.scale.y = 1 - shorten / 0.406
      boot.position.y = -shorten
      for (let j = 0; j < 2; j++) cyl(boot, j ? leather : cord, 0, -0.346 - j * 0.03, 0, 0.065, 0.063, 0.021)
      for (let j = 0; j < 2; j++)
        rod(foot, leather, [-0.067, -0.032, 0.11 * j], [0.067, -0.032, 0.11 * (1 - j)], 0.019)
    } else
      for (let j = 0; j < 2; j++) cyl(boot, j ? leather : cord, 0, -0.1 - j * 0.036, 0, 0.086, 0.084, 0.033)
    bake(boot)
    sculpt(
      foot,
      wrapped ? skin : leather,
      [
        [-0.096, 0.071, 0.129, 0.043],
        [-0.047, 0.073, 0.136, 0.045],
        [0.001, 0.063, 0.078, 0.012],
        [0.025, 0.053, 0.058],
      ],
      14,
      0.74,
    )
    sculpt(
      foot,
      sole,
      [
        [-0.112, 0.072, 0.135, 0.045],
        [-0.086, 0.072, 0.135, 0.045],
      ],
      12,
      0.72,
    )
    bake(foot)
    legs.push({ s, thigh, shin, foot })
    let upper = group(spine, s * 0.2 * wide, 0.366, 0),
      lower = group(upper, 0, -0.287, 0),
      hand = group(lower, 0, -0.246, 0)
    let sleeve = group(upper)
    sculpt(
      sleeve,
      id === 3 ? coat : garment('canvas', clothLight, 2, 2, 'xy'),
      [
        [-0.301, 0.058, 0.061],
        [-0.223, 0.091, 0.087],
        [-0.13, 0.079, 0.095],
        [-0.036, 0.094, 0.089],
        [0.024, 0.077, 0.069],
        [0.048, 0.05, 0.044],
      ],
      14,
      1,
      0.067,
    )
    cyl(sleeve, look?.band ?? coat, 0, -0.228, 0, 0.095, 0.091, 0.038, 24)
    cyl(sleeve, trim, 0, -0.241, 0, 0.0955, 0.0935, 0.01, 24)
    bake(sleeve)
    let cuff = group(lower)
    sculpt(
      cuff,
      skin,
      [
        [-0.262, 0.036, 0.039],
        [-0.122, 0.048, 0.053],
        [-0.044, 0.057, 0.061],
        [0.026, 0.05, 0.054],
      ],
      12,
    )
    if (!look || !['robe', 'cross'].includes(look.cut))
      for (let i = 0; i < 3; i++)
        cyl(
          cuff,
          i === 2 ? metal : leather,
          0,
          -0.161 - i * 0.024,
          0,
          0.054 - i * 0.003,
          0.051 - i * 0.003,
          0.021,
          12,
        )
    bake(cuff)
    const pose = glove(hand, s, skin, sculpt, actor.userData.street)
    arms.push({ s, upper, lower, hand, pose })
  }
  let pole = group(arms[1].hand, -0.032, -0.08, 0.029)
  if (player || rival) {
    rod(pole, '#6e3b23', [0, -0.66, 0], [0, 0.824, 0], 0.017, 0.024, 10)
    for (let y of [-0.634, -0.12, 0.107, 0.71, 0.8]) cyl(pole, metal, 0, y, 0, 0.026, 0.026, 0.035)
    path(
      pole,
      '#524043',
      [
        [0, 0.81, 0],
        [0, 0.919, 0],
        [0, 0.933, 0.064],
        [0, 0.875, 0.101],
      ],
      0.016,
    )
    for (let i = 0; i < 12; i++)
      cyl(pole, i % 2 ? cord : leather, 0, 0.44 + 0.014 * i, 0, 0.024, 0.024, 0.013)
    bake(pole)
  }
  const rig = {
    body,
    look,
    head,
    headdress,
    eyes,
    brows,
    mouth,
    articulate,
    pupils,
    arms,
    legs,
    actor,
    spine,
    hips,
    pole,
  }
  const stunt = player ? acrobat(rig) : null
  const perform = performer(rig),
    play = performances(rig),
    wear = dress(rig, id, seed, sculpt)
  let hold = 0,
    bank = 0,
    lastYaw = 0,
    greeting = 0,
    brake = 0
  let energy = 0,
    air = 0,
    reach = 0,
    prev = 0,
    impact = 0
  function animate(
    t,
    phase = 0,
    run = 0,
    jump = false,
    swing = 0,
    roll = 0,
    grapple = false,
    sea = false,
    motion = null,
  ) {
    const dt = clamp(t - prev, 0, 0.05)
    prev = t
    const damp = (a, b, k) => T.MathUtils.damp(a, b, k, dt)
    // Smooth secondary movement independently of the distance-driven foot cycle.
    const limp =
      player && motion?.game?.s.life?.limp > 0 && !sea ? Math.min(1, motion.game.s.life.limp / 2) : 0
    // A long robe shortens the step.
    const gown = player ? 1 : look?.hem > 0.38 ? 0.62 : 0.8
    const rate =
      Math.atan2(sin(actor.rotation.y - lastYaw), cos(actor.rotation.y - lastYaw)) / Math.max(0.01, dt)
    lastYaw = actor.rotation.y
    bank = damp(bank, clamp(rate, -5, 5) * Math.min(run, 1) * 0.049, 10)
    const shock = motion?.shock || motion?.bump || 0
    const toss = sin(PI * clamp((motion?.launch || 0) / 0.36, 0, 1))
    const lifting = motion?.held ? sin(PI * clamp((motion.clock - motion.lifted) / 0.3, 0, 1)) : 0
    hold = damp(hold, motion?.held ? 1 : 0, 19)
    greeting = damp(greeting, motion?.greet ? 1 : 0, 7)
    brake = damp(brake, clamp(energy - run, 0, 1), 19)
    energy = damp(energy, run, 14)
    if (air > 0.82 && !jump) impact = 1
    air = damp(air, +jump, 18)
    reach = damp(reach, +grapple, 16)
    impact = damp(impact, 0, 10)
    const idle = t * (2.21 + id * 0.13) + id,
      step = phase,
      sprint = motion?.game?.sprint ?? (motion?.flee > 0 ? 1 : 0),
      fast = sprint * energy,
      walk = walkShare(energy),
      amp = smooth(0, player ? 0.3 : 0.24, energy),
      plant = plantOf(walk, fast),
      drive = cos(step - PI * plant),
      jog = amp * (1 - walk),
      flight = motion?.game?.bound || 0,
      apex = flight ? clamp((9.28 - motion.game.vertical) / 18.56, 0, 1) : 0,
      split = flight ? air * (1 - clamp((apex - 0.72) / 0.28, 0, 1) * 0.68) : 0,
      breath = sin(idle)
    const cut = swing > 0 && !motion?.game?.attack ? 1 - swing / 0.41 : 0,
      sw = sin(cut * PI),
      slash = sin((cut - 0.38) * PI * 1.48) * sw
    const bob = amp * (1 - air) * rise(step, walk, fast) + 0.006 * breath
    hips.position.set(
      (0.028 + 0.012 * walk - 0.012 * fast) * drive * amp,
      0.901 + bob - impact * 0.115 - 0.204 * lifting - 0.05 * shock - 0.037 * brake,
      0,
    )
    hips.rotation.set(
      0.05 * jog,
      -(0.11 + 0.07 * jog + 0.08 * fast) * drive * amp,
      (0.05 + 0.03 * walk) * drive * amp,
    )
    spine.rotation.set(
      0.046 + 0.02 * amp + 0.11 * jog + 0.17 * fast + split * 0.16 + 0.11 * sw + 0.11 * impact,
      (0.17 + 0.14 * jog + 0.15 * fast) * drive * amp - 1.32 * slash + 0.038 * sin(idle * 0.5),
      -0.055 * drive * amp + (sea ? 0.055 * sin(t * 2.1) : 0),
    )
    head.rotation.set(
      -0.047 -
        0.02 * amp -
        0.12 * jog -
        0.17 * fast +
        0.03 * jog * sin(2 * step) -
        split * 0.16 +
        air * 0.089 +
        0.028 * sin(idle * 0.83),
      0.14 * sin(idle * 0.6) + -(0.06 + 0.05 * jog + 0.07 * fast) * amp * drive + 0.9 * slash,
      0.026 * sin(idle + 0.21),
    )
    spine.rotation.z -= bank + 0.17 * shock
    spine.rotation.x += 0.76 * lifting - 0.31 * shock + 0.27 * toss - 0.16 * brake - 0.11 * hold
    head.rotation.y += bank * 1.5
    head.rotation.z += bank * 0.42 + 0.15 * shock
    head.rotation.x += 0.16 * lifting - 0.31 * shock + 0.07 * greeting * sin(t * 5)
    for (let eye of eyes)
      eye.scale.y = 1.14 - 1.105 * Math.exp(-Math.pow((((t + 0.571 * id) % 3.73) - 1.24) / 0.048, 2))
    ribbon.rotation.set(
      0.28 + energy * 0.76 + fast * 0.59 + air * 0.46 + 0.15 * sin(t * 4.9),
      0.25 * sin(idle),
      -0.27 - 0.17 * sin(step) * energy,
    )
    tip.rotation.x = 0.35 + 0.29 * sin(t * 5.5 - 0.9)
    tip.rotation.z = 0.24 * cos(t * 5.1) - bank * 1.6
    ribbon.rotation.z -= 0.66 * bank
    ribbon.rotation.x += 0.27 * brake + 0.51 * shock
    tip.rotation.x += 0.18 * energy * sin(step * 2 - 0.34) + 0.3 * bank
    for (let { s, thigh, shin, foot } of legs) {
      const f = step + (s === 1 ? PI : 0)
      thigh.rotation.x = -0.115 - air * (s > 0 ? 1.04 : 0.04) - impact * 0.39
      thigh.rotation.z = s * (0.081 + 0.076 * air - 0.045 * jog)
      shin.rotation.x = 0.226 + air * (s > 0 ? 0.58 : 1.12) + impact * 0.83
      foot.rotation.x = -thigh.rotation.x - shin.rotation.x + air * 0.36
      // Two-bone leg solve towards the path of the ankle.
      const q = ankle(f, walk, fast)
      // A bad ankle takes short steps and is not lifted.
      const lame = limp && s < 0 ? limp : 0
      const reachZ = amp * gown * q.z * (1 - 0.34 * lame)
      const height = hips.position.y - 0.105 - amp * q.y * (0.5 + 0.5 * gown) * (1 - 0.55 * lame)
      const bend = Math.acos(
        clamp((height ** 2 + reachZ ** 2 - 0.403 ** 2 - 0.395 ** 2) / (2 * 0.403 * 0.395), -0.995, 0.998),
      )
      const hip = -Math.atan2(reachZ, height) - Math.atan2(0.395 * sin(bend), 0.403 + 0.395 * cos(bend))
      const grounded = 1 - air
      const tilt = hips.rotation.x
      thigh.rotation.x += (hip - tilt - thigh.rotation.x) * grounded
      shin.rotation.x += (bend - shin.rotation.x) * grounded
      foot.rotation.x += (-hip - bend + amp * q.pitch - foot.rotation.x) * grounded
      thigh.rotation.z += s * (0.12 * shock + 0.081 * brake)
      if (split) {
        const lead = s === flight
        thigh.rotation.x +=
          ((lead ? -1.43 - 0.31 * sin(PI * apex) : 0.64 - 0.52 * apex) - thigh.rotation.x) * split
        shin.rotation.x +=
          ((lead ? 0.98 - 0.42 * apex : 1.54 + 0.34 * sin(PI * apex)) - shin.rotation.x) * split
        foot.rotation.x += ((lead ? 0.56 : -0.68) - foot.rotation.x) * split
      }
      if (!player && shock) thigh.rotation.x += s * shock * 0.37
    }
    for (let { s, upper, lower, hand } of arms) {
      // The arm goes with the opposite leg: loose in a walk, bent and driving in a run.
      const arm = -s * drive
      const back = Math.max(0, arm)
      upper.rotation.set(
        0.13 -
          0.03 * amp +
          0.12 * jog +
          amp * arm * (0.38 * walk + (1 - walk) * (0.66 + 0.42 * fast)) -
          air * 0.65 -
          (s < 0 ? reach * 2.04 : sw * 1.51),
        (s > 0 ? -slash * 1.1 : 0) - s * jog * 0.16,
        s * (0.17 + 0.05 * jog + 0.61 * air + 0.2 * sw + 0.024 * breath),
      )
      lower.rotation.y = 0
      lower.rotation.x =
        -0.37 -
        0.013 * breath -
        amp * walk * (0.1 + 0.14 * Math.max(0, -arm)) -
        jog * (1.02 + 0.18 * fast - (0.3 + 0.32 * fast) * back) +
        0.19 * sw +
        0.18 * reach
      if (split) {
        const lead = s !== flight
        upper.rotation.x += ((lead ? -1.42 : 1.11) - upper.rotation.x) * split
        upper.rotation.z += s * 0.22 * split
        lower.rotation.x += ((lead ? -1.02 : -0.29) - lower.rotation.x) * split
      }
      const carry = clamp(hold + toss, 0, 1)
      upper.rotation.x += (-0.92 - 0.46 * toss - upper.rotation.x) * carry - 1.15 * shock
      lower.rotation.x += (-1.05 + 0.83 * toss - lower.rotation.x) * carry - 0.47 * shock
      upper.rotation.z += s * (0.54 * shock - 0.19 * carry)
      lower.rotation.z = -s * 0.15 * carry
      hand.rotation.x = 0.08 + 0.11 * energy + 0.46 * carry
      if (s === 1 && greeting) {
        upper.rotation.z += greeting * 1.12
        lower.rotation.z += greeting * (1.11 + 0.35 * sin(t * 8))
      }
    }
    pole.visible = !sea && hold < 0.12 && !toss
    pole.position.set(-0.032, -0.08, 0.029)
    pole.rotation.order = 'YXZ'
    pole.rotation.set(0.21 + 0.97 * energy + sw * 2.56 + air * 0.66, slash * 1.94, -0.19)
    if (limp) {
      const down = Math.max(0, cos(step - PI * plant)) * amp * limp
      hips.position.y -= 0.055 * down
      spine.rotation.z += 0.2 * down
      spine.rotation.x += 0.1 * limp * amp
      head.rotation.z -= 0.12 * down
    }
    perform(t, dt, step, motion, run, jump, roll, sea)
    play(motion?.act, t, dt, run)
    if (player && motion?.game) stunt(motion.game, dt, sea)
    rig.settle?.()
  }
  // Blend in joint space so a fast entry or a retreating wave never snaps the arms.
  const joints = [
    hips,
    spine,
    head,
    ...arms.flatMap((a) => [a.upper, a.lower, a.hand]),
    ...legs.flatMap((l) => [l.thigh, l.shin, l.foot]),
  ]
  const dry = joints.map(() => new T.Quaternion())
  let blendWater = 0
  function afloat(game, clock, dt) {
    blendWater = T.MathUtils.damp(blendWater, game.swimming ? 1 : 0, game.swimming ? 13 : 16, dt)
    if (!game.swimming && blendWater < 0.004) {
      if (game.wading && !game.jumpCount)
        for (const { s, thigh, shin } of legs) {
          const lift = game.wading * energy * Math.max(0, s * sin(game.stride))
          thigh.rotation.x -= 0.34 * lift
          shin.rotation.x += 0.48 * lift
        }
      return
    }
    for (let i = 0; i < joints.length; i++) dry[i].copy(joints[i].quaternion)
    const glide = game.glide,
      k = sin((PI * game.kick) / 0.42)
    const cycle = game.stroke + (clock - game.s.time) * (2.9 + 0.99 * Math.min(game.speed, 5))
    const lean = 0.18 + 0.93 * glide + 0.087 * k
    hips.position.set(0, 0.909, 0)
    hips.rotation.set(lean, 0.14 * glide * sin(cycle), 0.046 * cos(cycle))
    spine.rotation.set(-0.075, 0.23 * glide * sin(cycle - 0.23), -0.06 * sin(cycle))
    head.rotation.set(-lean + 0.115, -0.28 * glide * sin(cycle), -0.061 * cos(cycle))
    for (const arm of arms) {
      const s = arm.s,
        a = cycle + (s === 1 ? PI : 0)
      // Recover elbow-first, reach over the surface, then pull back under the water.
      const back = cos(a),
        pull = sin(a)
      const y = 0.43 * back - 0.045,
        z = 0.15 + 0.35 * pull - 0.13 * glide
      const hand = new T.Vector3(
        s * (0.43 + 0.14 * abs(pull) - 0.072 * back),
        0.2 + 0.056 * sin(a * 2) + glide * (y + 0.16),
        0.29 + 0.12 * cos(a * 2) + glide * (z - 0.29),
      )
      solveArm(arm, hand, 1)
      arm.hand.rotation.x = -0.12 - 0.29 * pull
      arm.hand.rotation.z = s * 0.16 * back
    }
    for (const { s, thigh, shin, foot } of legs) {
      const kick = s * sin(2 * cycle)
      thigh.rotation.set(-0.48 + 0.37 * glide + (0.24 + 0.17 * k) * kick, 0, s * (0.19 - 0.12 * glide))
      shin.rotation.set(0.76 - 0.47 * glide + 0.24 * s * cos(2 * cycle), 0, 0)
      foot.rotation.x = 0.43 + 0.43 * glide - 0.17 * kick
    }
    ribbon.rotation.x = 0.09
    for (let i = 0; i < joints.length; i++) joints[i].quaternion.slerp(dry[i], 1 - blendWater)
    stunt?.(game, dt, false, true)
    if (blendWater > 0.31 || game.swimming) pole.visible = false
  }
  function swim(t, speed) {
    animate(t, 0, 0, false, 0, 0, false, true)
    let cycle = t * 3.1 + speed * 0.094
    hips.rotation.set(1.38 + 0.086 * sin(cycle), 0.114 * cos(cycle), 0)
    head.rotation.x = -0.92
    for (let { s, upper, lower } of arms) {
      let f = cycle + s * 1.57
      upper.rotation.set(-1.84 + 1.08 * sin(f), 0, s * (0.88 + 0.61 * cos(f)))
      lower.rotation.x = -0.34 - 0.47 * (1 + cos(f))
    }
    for (let { s, thigh, shin, foot } of legs) {
      thigh.rotation.x = -0.17 + s * 0.29 * sin(t * 6.4)
      shin.rotation.x = 0.31 + 0.29 * s * cos(t * 6.4)
      foot.rotation.x = 0.81
    }
    ribbon.rotation.x = 0.06
  }
  let proxy
  function distant(low, t, f, speed) {
    if (low) proxy ??= distantWalker(actor, skin, coat, hair, trim, look)
    if (proxy) proxy.root.visible = low
    body.visible = !low
    if (low) proxy.step(t, f, speed)
    return low
  }
  return { actor, animate, swim, afloat, wear, rig, distant, grip: arms[0].hand }
}
