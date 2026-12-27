// A traveler made from a record: a body, a face, and clothes cut to that body.
// The joints are the ones every figure in the game moves by, so a person added
// here can walk, climb, swim, fight and talk with no further work. The records
// are in travelers.js and the cloth is in cloth.js.
import * as T from 'three'
import { box, cyl, garment, group, handheld, oval, path, ring, rod, surface, bake, cloth } from './mesh.js'
import { profile, relief, scalp, sculpt, strand, visage } from './anatomy.js'
import { complexion, eyeOf, glove, speech } from './portrait.js'
import { draped, HIP, hung, looseEnd, shell, swathe } from './cloth.js'
import { smooth } from './gait.js'
const { sin, cos, PI, abs, max, min } = Math
const tint = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k)
const plain = (c, u = 1) => garment('canvas', c, u, u)
const gold = surface('brass', '#f0bb5a'),
  silver = surface('brass', '#dfe2dc')
const gauss = (x, w) => Math.exp(-((x / w) ** 2))

// ── The body ──
// Half width, half depth and forward lean of the trunk at every height.
function trunk({ chest = 1, waist = 1, hip = 1, belly = 0, bust = 0 }) {
  const rows = [
    [-0.17, 0.172 * hip, 0.128 * hip, -0.004],
    [-0.06, 0.174 * hip, 0.13 * hip, -0.002],
    [0.04, 0.156 * waist, 0.116 * waist, 0],
    [0.13, 0.15 * waist, 0.112 * waist, 0.001],
    [0.23, 0.168 * chest, 0.12 * chest, 0.003],
    [0.3, 0.187 * chest, 0.124 * chest, 0.003],
    [0.365, 0.196 * chest, 0.111 * chest, 0],
    [0.404, 0.178 * chest, 0.097, -0.004],
    [0.432, 0.138, 0.084, -0.007],
    [0.455, 0.09, 0.073, -0.008],
    [0.478, 0.068, 0.066, -0.007],
    [0.5, 0.058, 0.06, -0.006],
  ].map(([y, a, b, z]) => {
    const round = belly * gauss(y - 0.07, 0.13),
      full = bust * gauss(y - 0.255, 0.062)
    return [y, a + round * 0.45, b + round * 0.72 + full * 0.5, z + round * 0.55 + full * 0.55]
  })
  return profile(rows)
}
// Rows of a garment that stands `ease` off the body from one height to another.
const cut = (body, from, to, ease, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const y = from + ((to - from) * i) / n,
      [, a, b, z] = body(y),
      e = typeof ease === 'function' ? ease(y) : ease
    return [y, a + e, b + e, z]
  })
// A point on the trunk, for laying trim and jewels.
const on = (body, y, a, off = 0) => {
  const [, rx, rz, z] = body(y)
  return [(rx + off) * sin(a), y, z + (rz + off) * cos(a)]
}

// ── The face ──
function skull(f) {
  const { jaw = 0.112, cheek = 0, chin = 0 } = f
  return profile([
    [-0.171, 0.028 + chin * 0.5, 0.038, 0.066],
    [-0.164, 0.054 + chin, 0.061, 0.056],
    [-0.15, jaw * 0.36 + 0.043 + chin, 0.088, 0.037],
    [-0.106, jaw, 0.112, 0.023],
    [-0.078, jaw * 0.55 + 0.067 + cheek * 0.45, 0.131, 0.013],
    [-0.045, 0.141 + cheek, 0.14, 0.01],
    [-0.024, 0.146 + cheek * 0.8, 0.143, 0.008],
    [0.003, 0.148 + cheek * 0.3, 0.142, 0.004],
    [0.028, 0.147, 0.142, 0.002],
    [0.051, 0.147, 0.145, 0.006],
    [0.085, 0.146, 0.147, 0.002],
    [0.151, 0.12, 0.125, 0],
    [0.194, 0.066, 0.075, 0],
    [0.203, 0.01, 0.02, 0],
  ])
}
// What makes one face unlike another, laid over the common features.
const character = (f) => (x, y) => {
  const u = abs(x)
  const smile = 0.031 + (-0.052 - y) * 0.5
  return (
    (f.bridge ?? 0) * 0.0085 * gauss(x, 0.0115) * gauss(y - 0.0, 0.017) +
    (f.bones ?? 0) * 0.0075 * gauss(u - 0.092, 0.026) * gauss(y + 0.034, 0.02) -
    (f.hollow ?? 0) * 0.008 * gauss(u - 0.1, 0.026) * gauss(y + 0.082, 0.024) +
    (f.apple ?? 0) * 0.0085 * gauss(u - 0.074, 0.03) * gauss(y + 0.05, 0.022) -
    (f.age ?? 0) * 0.0022 * gauss(u - smile, 0.0078) * smooth(-0.118, -0.1, y) * smooth(-0.045, -0.06, y) +
    (f.lips ?? 0) * 0.006 * gauss(x, 0.03) * gauss(y + 0.093, 0.013) +
    (f.pouch ?? 0) * 0.0035 * gauss(u - 0.058, 0.022) * gauss(y + 0.03, 0.007)
  )
}
// Thin strokes follow the surface of the skin. A ribbon is enough for the
// fine hairs and creases that never change the silhouette in profile.
function stroke(g, colour, a, b, c, width) {
  const points = [],
    tri = []
  const steps = g.userData.street || handheld ? 3 : 6
  for (let j = 0; j <= steps; j++) {
    const f = j / steps,
      t = 1 - f
    const [x, y, z] = a.map((v, k) => t * t * v + 2 * f * t * b[k] + f * f * c[k])
    const r = width * sin(PI * f) + 0.00015
    points.push([x, y - r, z], [x, y + r, z])
    const i = 2 * j
    if (i) tri.push([i - 2, i, i + 1, i - 2, i + 1, i - 1])
  }
  cloth(g, colour, points, tri)
}
function browOf(head, side, f, hair) {
  const { brow = {} } = f
  const gap = f.eye?.gap ?? 0
  const g = group(head, side * (0.057 + gap), 0.038, 0.138 - gap * 0.31)
  g.rotation.y = side * 0.245
  const thick = brow.thick ?? 0.0075,
    arch = brow.arch ?? 0.014,
    lift = (brow.lift ?? 0) + (side > 0 ? (brow.quirk ?? 0) : 0)
  // Hairs lie along the brow, close at the nose and thinning toward the temple.
  const at = (t) => [
    side * (-0.033 + 0.083 * t),
    lift + (brow.inner ?? -0.002) + arch * sin(PI * min(1, t * 1.12) * 0.86) - 0.003 * t,
    0.006 + 0.006 * sin(PI * t) - 0.012 * t * t,
  ]
  strand(
    g,
    hair,
    at(0),
    at(0.46).map((v, i) => v * 1.9 - (at(0)[i] + at(1)[i]) * 0.45),
    at(1),
    thick,
  )
  const n = handheld || g.userData.street ? 0 : 3
  for (let j = 0; j < n; j++) {
    const t = j / n,
      a = at(t),
      b = at(min(1, t + 0.24))
    stroke(
      g,
      hair,
      [a[0], a[1] - thick * 0.35, a[2] + 0.002],
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + thick * 0.5, (a[2] + b[2]) / 2 + 0.005],
      [b[0], b[1] + thick * 0.72 * (1 - t), b[2] + 0.0025],
      thick * 0.42,
    )
  }
  bake(g)
  return g
}
// Hair on the jaw, grown from the same surface as the face.
function beardOf(base, colour, form, b) {
  const n = handheld ? 22 : base.userData.street ? 32 : 52,
    m = handheld ? 6 : base.userData.street ? 8 : 13
  const upper = profile([
    [0, -0.116],
    [0.22, -0.117],
    [0.4, -0.098],
    [0.62, -0.087],
    [0.95, -0.062 + (b.cheek ?? 0)],
    [1.3, -0.012],
    [1.62, 0.028],
  ])
  const long = b.long ?? 0.02,
    lower = profile([
      [0, -0.172 - long],
      [0.35, -0.171 - long * 0.86],
      [0.8, -0.165 - long * 0.4],
      [1.2, -0.135],
      [1.5, -0.075],
      [1.62, -0.02],
    ])
  const points = [],
    tri = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const a = -1.62 + (3.24 * i) / n,
        u = abs(a),
        t = j / m
      const y = upper(u)[1] + (lower(u)[1] - upper(u)[1]) * t
      const [, rx, rz, z0] = form(max(y, -0.148))
      const under = smooth(-0.146, -0.2, y),
        close = 1 - 0.5 * under * under
      const thick =
        b.thick * smooth(0, 0.22, t) * (1 - 0.35 * smooth(0.75, 1, t)) * (0.55 + 0.45 * smooth(1.6, 1.1, u))
      const comb = handheld ? 0 : 0.0018 * sin(n * 0.76 * a + 2.2 * sin(26 * y)) * smooth(0.05, 0.3, t)
      const r = thick + comb + 0.0025
      const p = (v) => Math.sign(v) * abs(v) ** 0.84
      points.push([
        (rx * close + r) * p(sin(a)),
        y - 0.004 * smooth(0.8, 1, t) * abs(sin(19 * a)),
        z0 + (rz * close + r) * p(cos(a)) + 0.012 * under,
      ])
      const q = j * (n + 1) + i
      if (i && j) tri.push([q - n - 2, q, q - n - 1, q - n - 2, q - 1, q])
    }
  cloth(base, colour, points, tri)
}
function lockOf(base, shade, points, radius) {
  const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    steps = handheld || base.userData.street ? 9 : 14,
    ring = handheld || base.userData.street ? 5 : 7
  const { normals, binormals } = line.computeFrenetFrames(steps),
    out = [],
    tri = []
  for (let i = 0; i <= steps; i++) {
    const f = i / steps,
      p = line.getPointAt(f),
      r = radius(f)
    for (let k = 0; k < ring; k++) {
      const b = (2 * PI * k) / ring
      out.push(
        p
          .clone()
          .addScaledVector(normals[i], r * cos(b))
          .addScaledVector(binormals[i], r * 0.62 * sin(b))
          .toArray(),
      )
      const q = i * ring + k,
        o = i * ring + ((k + 1) % ring)
      if (i) tri.push([q - ring, o - ring, o, q - ring, o, q])
    }
  }
  cloth(base, shade, out, tri)
}
function moustacheOf(base, colour, m) {
  for (const s of [-1, 1]) {
    const points = [
      [0, -0.071, 0.153],
      [s * 0.016, -0.072 - 0.34 * m.droop, 0.158],
      [s * 0.033, -0.074 - m.droop, 0.155],
      [s * 0.05, -0.084 - 0.4 * m.droop, 0.144],
      [s * (0.058 + m.out), -0.088 + m.curl, 0.133 - m.out * 0.42],
    ]
    if (m.curl > 0) points.push([s * (0.055 + m.out), -0.085 + 1.66 * m.curl, 0.131 - m.out * 0.42])
    lockOf(
      base,
      colour,
      points,
      (f) => m.thick * (0.39 + 0.9 * sin(PI * f)) * (1 - 0.96 * smooth(0.49, 1, f)),
    )
  }
}
// Hair worn loose to the shoulders, in waved locks from the temple to the nape.
function tressesOf(base, hair, { long = 0.17, curl = 0.012, n = 9, thick = 0.028 }) {
  const count = handheld ? Math.ceil(n * 0.7) : n
  for (const s of [-1, 1])
    for (let j = 0; j < count; j++) {
      const a = s * (1.78 + (1.29 * j) / (count - 1)),
        shade = j % 2 ? new T.Color(hair).multiplyScalar(1.3) : hair,
        low = -0.03 - long * (0.84 + 0.16 * sin(j * 2.3)),
        at = (r, y, off = 0) => [r * sin(a + off), y, 0.004 + (r + 0.004) * cos(a + off)]
      const points = Array.from({ length: 7 }, (_, i) => {
        const f = i / 6,
          y = 0.127 + (low - 0.127) * f
        return at(
          0.104 + 0.044 * smooth(0, 0.3, f) + 0.018 * sin(PI * f) + curl * sin(6.5 * f + j),
          y,
          0.07 * sin(5 * f + j * 1.7),
        )
      })
      lockOf(
        base,
        shade,
        points,
        (f) => thick * (0.72 + 0.28 * sin(PI * f)) * (1 - smooth(0.72, 1, f) * 0.93),
      )
    }
}
export function headOf(spine, h, f = h.figure.face) {
  const { skin, hair } = h
  const head = group(spine, 0, 0.672, 0.011),
    base = group(head)
  head.scale.fromArray(f.scale ?? [0.96, 0.97, 0.97])
  const shade = new T.Color(skin).multiplyScalar(0.61),
    form = skull(f),
    nose = f.nose ?? [1, 1, 1],
    extra = character(f)
  base.userData.age = f.age ?? 0
  const face = visage(base, skin, form, nose, extra)
  // Stretch the chin after sampling the jaw so even a long chin has a rounded tip.
  if (f.long) {
    const p = face.geometry.attributes.position
    for (let j = 0; j < p.count; j++) {
      const y = p.getY(j)
      p.setY(j, y - f.long * smooth(-0.11, -0.171, y))
    }
    face.geometry.computeVertexNormals()
  }
  const eyes = [],
    brows = [],
    pupils = []
  const beardHue = tint(f.beard?.colour ?? hair, skin, 0.1)
  for (const side of [-1, 1]) {
    const ear = group(base, side * 0.147, -0.01, 0.002)
    oval(ear, skin, 0, 0, 0, 0.026, 0.044, 0.031).rotation.z = -side * 0.26
    oval(ear, shade, side * 0.004, 0.004, 0.021, 0.013, 0.025, 0.011)
    oval(ear, skin, side * 0.004, -0.034, 0.008, 0.013, 0.014, 0.013)
    if (!base.userData.street && !handheld) {
      strand(ear, skin, [side * 0.016, -0.007, 0.021], [side * 0.029, 0.042, 0.022], [0, 0.027, 0.019], 0.005)
      strand(ear, skin, [0, -0.009, 0.031], [side * 0.009, 0, 0.034], [side * 0.008, 0.013, 0.032], 0.003)
    }
    const { g, iris } = eyeOf(head, side, f, skin)
    eyes.push(g)
    pupils.push(iris)
    brows.push(browOf(head, side, f, f.brow?.colour ?? hair))
    // Lines at the corner of the eye, from years of sun and of laughing.
    const lines = Math.round((f.age ?? 0) * 3)
    for (let j = 0; j < lines; j++)
      stroke(
        base,
        tint(skin, shade, 0.62),
        [side * 0.103, -0.009 - j * 0.007, 0.121],
        [side * 0.113, -0.007 - j * 0.012, 0.113],
        [side * 0.124, -0.005 - j * 0.016, 0.1],
        0.0015,
      )
  }
  // Tiny flat marks follow the cheek, without a raised bump under raking light.
  for (const [x, y, r] of f.moles ?? []) {
    const points = [],
      tri = []
    for (let i = 0; i < 8; i++) {
      const u = x + r * cos((i * PI) / 4),
        v = y + r * sin((i * PI) / 4)
      const [, rx, rz, z] = form(v)
      const front = z + rz * max(0, 1 - (abs(u) / rx) ** (2 / 0.84)) ** 0.42
      points.push([u, v, front + relief(u, v, nose) + extra(u, v) + 0.0007])
      if (i > 1) tri.push([0, i - 1, i])
    }
    cloth(base, shade, points, tri)
  }
  const [w, tall, deep] = nose
  const nostril = shade.clone().multiplyScalar(0.34)
  for (const a of [-1, 1])
    oval(base, nostril, a * 0.0095 * w, -0.0605 * tall, 0.151 + 0.008 * deep, 0.0044, 0.002, 0.0042)
  if (f.beard) beardOf(base, beardHue, form, f.beard)
  if (f.moustache) moustacheOf(base, tint(f.moustache.colour ?? hair, skin, 0.06), f.moustache)
  const { mouth, articulate: say } = speech(head, skin, f.teeth, f.mouth)
  mouth.position.z = 0.0062 * (f.lips ?? 0)
  // Each face rests in its own way.
  const articulate = (sound, smile, round) => say(sound, smile + (f.smile ?? 0) * (1 - round), round)
  // Everyone keeps their hair under a borrowed hat, but not what they wear on it.
  if (f.hair) {
    const cap = scalp(base, hair, form, {
      edge: typeof f.hair.edge === 'function' ? f.hair.edge : profile(f.hair.edge),
      knot: f.hair.knot ?? [0, 0.06, -0.2],
      thick: f.hair.thick ?? 0.013,
      parted: f.hair.parted,
      wave: f.hair.wave ?? 0,
    })
    // On coarse meshes a long triangle can cut through the round of the nape.
    if (handheld || base.userData.street) {
      const p = cap.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i)
        const back = smooth(0, -0.063, z) * smooth(0.096, -0.052, p.getY(i))
        p.setZ(i, z - 0.016 * back)
      }
    }
    if (f.hair.curls) {
      // Small whorls share a continuous surface with the rest of the hair.
      const p = cap.geometry.attributes.position
      const axis = new T.Vector3()
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        const a = 87 * x + 36 * z + sin(89 * y)
        const b = 76 * y - 50 * z + sin(87 * x)
        const roll = 0.02 * (1 - (sin(a) ** 2 + cos(b) ** 2) / 2)
        axis
          .set(x, y - 0.06, z)
          .normalize()
          .multiplyScalar(roll)
        p.setXYZ(i, x + axis.x, y + axis.y, z + axis.z)
      }
    }
    if (f.hair.curls || handheld || base.userData.street) cap.geometry.computeVertexNormals()
  }
  for (const [a, b, c, r, hue] of f.locks ?? []) strand(base, hue ?? hair, a, b, c, r)
  if (f.tresses) tressesOf(base, hair, f.tresses)
  const headdress = group(head)
  return { head, base, headdress, form, eyes, brows, pupils, mouth, articulate }
}

// ── Limbs ──
function armsOf(spine, h, body) {
  const { build: b = {}, wearing } = h.figure,
    sleeved = wearing.robe || wearing.shirt?.full,
    arms = []
  for (const s of [-1, 1]) {
    const upper = group(spine, s * 0.196 * (b.shoulder ?? 1), 0.366, 0),
      lower = group(upper, 0, -0.287, 0),
      hand = group(lower, 0, -0.246, 0)
    const k = b.arm ?? 1
    const bare = group(upper)
    if (!sleeved)
      sculpt(
        bare,
        h.skin,
        [
          [-0.3, 0.043 * k, 0.045 * k],
          [-0.24, 0.045 * k, 0.05 * k],
          [-0.15, 0.053 * k, 0.057 * k],
          [-0.07, 0.057 * k, 0.062 * k, 0, s * 0.002],
          [-0.01, 0.06 * k, 0.063 * k, 0, -s * 0.004],
          [0.032, 0.05 * k, 0.052 * k, 0, -s * 0.013],
          [0.053, 0.026, 0.03, 0, -s * 0.026],
        ],
        18,
      )
    bake(bare)
    const fore = group(lower)
    if (!sleeved)
      sculpt(
        fore,
        h.skin,
        [
          [-0.262, 0.031 * k, 0.033 * k],
          [-0.215, 0.032 * k, 0.034 * k],
          [-0.13, 0.043 * k, 0.045 * k],
          [-0.06, 0.05 * k, 0.051 * k],
          [0.0, 0.046 * k, 0.048 * k],
          [0.03, 0.038 * k, 0.04 * k],
        ],
        16,
      )
    bake(fore)
    const pose = glove(hand, s, h.skin, sculpt)
    arms.push({ s, upper, lower, hand, pose })
  }
  return arms
}
function legsOf(hips, h) {
  const { build: b = {}, wearing } = h.figure,
    { drawers } = wearing,
    k = b.leg ?? 1,
    legs = []
  for (const s of [-1, 1]) {
    const thigh = group(hips, s * HIP, 0, 0),
      shin = group(thigh, 0, -0.403, 0),
      foot = group(shin, 0, -0.395, 0)
    // Clothes hide the hip. The thigh begins where a lifted hem could show it.
    const up = group(thigh)
    if (!drawers)
      sculpt(
        up,
        h.skin,
        [
          [-0.415, 0.05 * k, 0.054 * k],
          [-0.34, 0.054 * k, 0.06 * k],
          [-0.22, 0.063 * k, 0.07 * k],
          [-0.16, 0.058 * k, 0.064 * k],
        ],
        16,
      )
    bake(up)
    const low = group(shin)
    if (drawers) {
      const dye = h.figure.feet.stocking
      sculpt(
        low,
        dye,
        [
          [-0.405, 0.037 * k, 0.045 * k, 0.002],
          [-0.33, 0.036 * k, 0.042 * k],
          [-0.22, 0.049 * k, 0.057 * k, -0.008],
          [-0.13, 0.059 * k, 0.065 * k, -0.012],
          [-0.05, 0.053 * k, 0.057 * k, -0.002],
        ],
        16,
      )
      oval(low, drawers.dye, 0, -0.004, 0.004, 0.066, 0.076, 0.072)
    } else
      sculpt(
        low,
        h.skin,
        [
          [-0.4, 0.034 * k, 0.042 * k, 0.002],
          [-0.33, 0.033 * k, 0.039 * k],
          [-0.22, 0.046 * k, 0.054 * k, -0.008],
          [-0.13, 0.056 * k, 0.062 * k, -0.012],
          [-0.04, 0.05 * k, 0.054 * k, -0.002],
          [0.02, 0.049 * k, 0.053 * k, 0.003],
          [0.045, 0.036, 0.04],
        ],
        16,
      )
    if (!drawers) oval(low, h.skin, 0, -0.002, 0.032 * k, 0.034, 0.038, 0.026)
    if (!drawers)
      for (const a of [-1, 1]) oval(low, h.skin, a * 0.0265, -0.383, -0.002, 0.0098, 0.0125, 0.0135)
    bake(low)
    legs.push({ s, thigh, shin, foot })
  }
  return legs
}
// A bare foot stands on its own toes. The sole is 0.112 below the ankle.
function bareFoot(foot, skin, s) {
  const g = group(foot),
    shade = tint(skin, '#ffd3b0', 0.2)
  sculpt(
    g,
    skin,
    [
      [-0.111, 0.034, 0.094, 0.036],
      [-0.1, 0.043, 0.107, 0.039],
      [-0.076, 0.043, 0.1, 0.035],
      [-0.048, 0.038, 0.072, 0.014],
      [-0.01, 0.034, 0.045, 0.001],
      [0.02, 0.031, 0.038, 0],
    ],
    18,
    0.86,
  )
  for (let j = 0; j < 5; j++) {
    const x = s * (-0.029 + j * 0.0148),
      r = [0.0135, 0.0102, 0.0096, 0.009, 0.0086][j],
      z = 0.146 - 0.0036 * j * j
    oval(g, skin, x, -0.1005, z - 0.012, r, r * 0.86, 0.024)
    oval(g, shade, x, -0.0935, z + 0.004, r * 0.66, 0.0038, 0.0072)
  }
  bake(g)
  return g
}

// A bent sleeve opens at the elbow, so the cloth is closed there.
const elbow = (g, stuff, r) => oval(g, stuff, 0, -0.287, 0, r, r * 0.97, r * 1.05)
const wardrobe = {
  // A length of cloth wrapped round the hips, its loose edge falling in front.
  wrap(rig, h, body, w) {
    draped(
      rig,
      (g) => {
        const stuff = surface(w.cloth, w.tint ?? '#ffffff', w.repeat ?? 2.4, w.repeat ?? 2.4)
        const at = (y) => {
          const [, a, b, z] = body(max(-0.12, y)),
            f = smooth(0, -w.long, y)
          return [y, a + 0.02 + 0.052 * f, b + 0.022 + 0.066 * f, z * (1 - f)]
        }
        const rows = Array.from({ length: 17 }, (_, i) => at(-w.long + ((w.long + 0.05) * i) / 16))
        const fold = (a, y) => {
          const f = smooth(0.02, -w.long, y)
          return (
            f *
            (0.062 * sin(8 * a + 1.3) * (0.4 + 0.6 * smooth(0.4, 1.4, abs(a - 0.35))) +
              0.026 * sin(15 * a + 4 * y))
          )
        }
        const fall = (a, y) => smooth(0, -w.long, y) * (0.034 * sin(a + 0.1) + 0.009 * sin(7 * a))
        shell(g, stuff, rows, { n: 84, fold, fall, lip: 0.007 })
        for (const [c, y, tall] of w.hem) {
          const lift = (r) => [r[0], r[1] + 0.0035, r[2] + 0.0035, r[3]]
          shell(g, plain(c), [lift(at(-w.long + y)), lift(at(-w.long + y + tall))], {
            n: 84,
            fold,
            fall,
            lip: 0.003,
            ends: 'both',
          })
        }
        // The outer edge, a doubled width laid over the front.
        const over = (y) => {
          const r = at(y)
          return [y, r[1] + 0.011, r[2] + 0.013, r[3]]
        }
        const lap = Array.from({ length: 12 }, (_, i) => over(-w.long - 0.012 + ((w.long + 0.05) * i) / 11))
        const pinch = (a, y) => fold(a, y) + 0.028 * smooth(0, -w.long, y) * sin(26 * (a - 0.1))
        shell(g, stuff, lap, { from: 0.06, to: 0.78, n: 34, fold: pinch, fall, lip: 0.005 })
        shell(
          g,
          plain(w.hem[0][0]),
          lap.map((r) => [r[0], r[1] + 0.003, r[2] + 0.003, r[3]]),
          { from: 0.055, to: 0.105, n: 8, fold: pinch, fall, lip: 0.003 },
        )
      },
      { long: w.long },
    )
  },
  // Loose drawers gathered into the shoe, or breeches tied under the knee.
  drawers(rig, h, body, w) {
    const { long = 0.74, full = 1 } = w,
      stuff = garment(w.cloth ?? 'canvas', w.dye, w.cloth ? 3 : 1.2, w.cloth ? 3 : 1.2)
    draped(
      rig,
      (g) => {
        for (const s of [-1, 1]) {
          const row = ([f, a, b]) => [-long * f, a * full, b * full, 0, s * HIP]
          shell(
            g,
            stuff,
            [
              [1, 0.064, 0.07],
              [0.95, 0.074, 0.08],
              [0.8, 0.09, 0.098],
              [0.56, 0.099, 0.109],
              [0.27, 0.107, 0.122],
              [0.04, 0.1, 0.126],
              [-0.04, 0.084, 0.112],
            ].map(row),
            { n: 32, fold: (a, y) => 0.05 * smooth(0, -0.3, y) * sin(7 * a + 9 * y), lip: 0.006 },
          )
          if (w.band)
            shell(g, plain(w.band), [row([1.03, 0.0655, 0.0715]), row([0.97, 0.0675, 0.0735])], {
              n: 24,
              lip: 0.004,
              ends: 'both',
            })
        }
        shell(g, stuff, cut(body, -0.15, 0.05, 0.012, 7), { n: 36, ends: '' })
        if (w.band)
          shell(g, plain(w.band), cut(body, 0.03, 0.062, 0.018, 2), { n: 40, lip: 0.006, ends: 'both' })
      },
      { long, legs: true },
    )
  },
  // A long robe crossed over the chest and tied at the side, open below the sash.
  robe(rig, h, body, w) {
    const stuff = w.cloth ? surface(w.cloth, w.tint ?? '#ffffff', 2.7, 2.7) : plain(w.tint, 1.1)
    const g = group(rig.core)
    shell(
      g,
      stuff,
      cut(body, -0.1, 0.438, (y) => 0.017 + 0.01 * smooth(0.4, 0.1, y), 18),
      {
        n: 60,
        fold: (a, y) => 0.013 * sin(7 * a + 16 * y) * smooth(0.4, 0.05, y),
        ends: 'high',
        lip: 0.007,
      },
    )
    // The crossing edge, from the right of the neck to the left hip.
    const edge = [
      [0.452, -1.0],
      [0.42, -0.52],
      [0.36, -0.2],
      [0.27, 0.16],
      [0.17, 0.52],
      [0.08, 0.86],
    ]
    for (const [off, c, r] of [
      [0, w.edge, 0.0085],
      [0.045, w.thread, 0.0036],
    ])
      path(
        g,
        plain(c),
        edge.map(([y, a]) => on(body, y, a + off * 1.6, 0.03)),
        r,
      )
    path(
      g,
      plain(w.edge),
      [
        [0.452, 1.0],
        [0.425, 0.62],
        [0.38, 0.32],
        [0.318, 0.05],
      ].map(([y, a]) => on(body, y, a, 0.026)),
      0.0085,
    )
    // The shirt at the throat.
    shell(
      g,
      plain(w.shirt),
      [
        [0.42, 0.112, 0.092, -0.004],
        [0.47, 0.082, 0.079, -0.004],
        [0.492, 0.077, 0.077, -0.003],
      ],
      { n: 34, ends: 'both', lip: 0.006 },
    )
    draped(
      rig,
      (g) => {
        const at = (y) => {
          const [, a, b, z] = body(max(-0.1, y)),
            f = smooth(0, -w.long, y)
          return [y, a + 0.026 + 0.066 * f, b + 0.028 + 0.075 * f, z * (1 - f)]
        }
        const rows = Array.from({ length: 17 }, (_, i) => at(-w.long + ((w.long + 0.08) * i) / 16))
        const fold = (a, y) =>
          smooth(0.02, -w.long, y) * (0.071 * sin(9 * a + 1.1 * y) + 0.024 * sin(17 * a + 3))
        const fall = (a, y) => smooth(0, -w.long, y) * (0.025 * cos(a + 1) + 0.011 * cos(7 * a + 0.3))
        const open = 0.1
        shell(g, stuff, rows, { n: 80, from: open, to: 2 * PI - open, fold, fall, lip: 0.007 })
        const lift = (r) => [r[0], r[1] + 0.0035, r[2] + 0.0035, r[3]]
        shell(g, plain(w.edge), [lift(at(-w.long)), lift(at(-w.long + 0.02))], {
          n: 80,
          from: open,
          to: 2 * PI - open,
          fold,
          fall,
          lip: 0.003,
          ends: 'both',
        })
      },
      { long: w.long, open: 0.45 },
    )
    for (const { s, upper, lower } of rig.arms) {
      const a = group(upper)
      shell(
        a,
        stuff,
        [
          [-0.31, 0.056, 0.06],
          [-0.2, 0.064, 0.069],
          [-0.08, 0.071, 0.076],
          [0.0, 0.073, 0.076, 0, -s * 0.004],
          [0.045, 0.058, 0.06, 0, -s * 0.016],
          [0.066, 0.03, 0.034, 0, -s * 0.03],
        ],
        { n: 26, fold: (t, y) => 0.03 * sin(5 * t + 34 * y), ends: '' },
      )
      elbow(a, stuff, 0.058)
      bake(a)
      const b = group(lower)
      shell(
        b,
        stuff,
        [
          [-0.238, 0.039, 0.041],
          [-0.15, 0.047, 0.051],
          [-0.05, 0.056, 0.061],
          [0.035, 0.056, 0.061],
        ],
        {
          n: 26,
          fold: (t, y) => 0.028 * sin(4 * t - 46 * y),
        },
      )
      shell(
        b,
        plain(w.edge),
        [
          [-0.246, 0.042, 0.044],
          [-0.216, 0.0455, 0.048],
        ],
        { n: 26, ends: 'both', lip: 0.003 },
      )
      for (let j = 0; j < 4; j++) oval(b, plain('#d9a95a'), s * 0.045, -0.19 + j * 0.024, -0.012, 0.0055)
      bake(b)
    }
  },
  // An open coat of thick cloth, edged with fur all the way down.
  coat(rig, h, body, w) {
    const outer = group(rig.spine)
    rig.outer.push(outer)
    const stuff = w.cloth ? surface(w.cloth, w.tint ?? '#ffffff', 2.6, 2.6) : plain(w.dye, 0.9),
      open = w.open ?? 0.62,
      // The edges are furred, or bound with braid.
      edge = (g, points, thick) =>
        w.fur ? fur(g, points, thick, w.fur) : path(g, plain(w.braid), points, 0.0068)
    const ease = (y) => 0.036 + 0.014 * smooth(0.42, 0.3, y) + 0.012 * smooth(0.2, -0.05, y)
    shell(outer, stuff, cut(body, -0.09, 0.436, ease, 18), {
      n: 56,
      from: open,
      to: 2 * PI - open,
      fold: (a, y) => 0.012 * sin(5 * a + 9 * y) * smooth(0.42, 0.1, y),
      lip: 0.013,
      ends: 'high',
    })
    shell(
      outer,
      plain(w.lining),
      cut(body, -0.06, 0.42, (y) => ease(y) - 0.011, 10),
      { n: 40, from: open, to: 2 * PI - open, ends: '' },
    )
    const long = w.long
    const at = (y, off = 0) => {
      const [, a, b, z] = body(max(-0.09, y)),
        f = smooth(0.02, -long, y),
        e = 0.05 - 0.022 * smooth(-0.04, 0.05, y)
      return [y, a + e + 0.105 * f + off, b + e + 0.002 + 0.1 * f + off, z * (1 - f) - 0.012 * f]
    }
    // The heavy back is cut fuller, with pleats that open below the waist.
    // Both the lining and braid hang on the same curve as the outer cloth.
    const fold = (a, y) => smooth(0, -long, y) * (0.078 * sin(6.5 * (a - PI) + y) + 0.028 * sin(14 * a - y))
    const fall = (a, y) => smooth(0, -long, y) * (0.037 * cos(a) + 0.012 * sin(6 * a + 1.41))
    const side = (y, s, off) => {
      const r = at(y, off),
        a = s * (open - 0.03 - 0.1 * smooth(0, -long, y))
      const p = (v) => Math.sign(v) * abs(v) ** 0.93,
        k = 1 + fold(s < 0 ? 2 * PI + a : a, y)
      return [r[1] * k * p(sin(a)), y + fall(a, y), r[3] + r[2] * k * p(cos(a))]
    }
    const skirt = draped(
      rig,
      (g) => {
        const rows = Array.from({ length: 18 }, (_, i) => at(-long + ((long + 0.03) * i) / 17))
        for (const [m, off] of [
          [stuff, 0],
          [plain(w.lining), -0.012],
        ])
          shell(
            g,
            m,
            rows.map((r) => [r[0], r[1] + off, r[2] + off, r[3]]),
            {
              n: 76,
              from: open - 0.08,
              to: 2 * PI - open + 0.08,
              fold,
              fall,
              lip: 0.01,
              ends: off ? '' : 'low',
            },
          )
        for (const s of [-1, 1])
          edge(
            g,
            Array.from({ length: 12 }, (_, i) => side(0.03 - ((long + 0.03) * i) / 11, s, 0.004)),
            0.026,
          )
        edge(
          g,
          Array.from({ length: 40 }, (_, i) => {
            const a = open - 0.1 + ((2 * PI - 2 * open + 0.2) * i) / 39,
              r = at(-long, 0.004),
              k = 1 + fold(a, -long)
            return [
              r[1] * k * Math.sign(sin(a)) * abs(sin(a)) ** 0.93,
              -long + fall(a, -long),
              r[3] + r[2] * k * Math.sign(cos(a)) * abs(cos(a)) ** 0.93,
            ]
          }),
          0.021,
        )
      },
      { long, open: 0.9 },
    )
    rig.outer.push(skirt)
    // The collar lies back over the shoulders and runs down both edges.
    for (const s of [-1, 1])
      edge(
        outer,
        [
          ...(w.fur
            ? [
                [0, 0.468, -0.112],
                [s * 0.076, 0.468, -0.092],
                [s * 0.125, 0.452, -0.01],
                [s * 0.128, 0.41, 0.085],
              ]
            : [
                on(body, 0.434, s * PI * 0.99, 0.045),
                on(body, 0.436, s * 2.1, 0.045),
                on(body, 0.434, s * 1.2, 0.045),
                on(body, 0.41, s * (open + 0.12), 0.05),
              ]),
          on(body, 0.33, s * (open - 0.02), 0.058),
          on(body, 0.2, s * (open - 0.05), 0.056),
          on(body, 0.08, s * (open - 0.05), 0.056),
          on(body, -0.04, s * (open - 0.04), 0.056),
        ],
        (t) => 0.047 - 0.021 * smooth(0.3, 0.8, t),
      )
    for (let j = 0; j < 4; j++)
      for (const s of [-1, 1]) {
        const y = 0.27 - j * 0.062,
          a = on(body, y, s * (open + 0.14), 0.064),
          b = on(body, y, s * (open + 0.42), 0.062)
        rod(outer, plain(w.braid), a, b, 0.0055)
        oval(outer, plain('#e2b252'), ...a, 0.0095)
      }
    // Below the frogging a European coat is buttoned to the hem, at least for show.
    if (!w.fur)
      for (let j = 0; j < 5; j++)
        oval(outer, plain('#e2b252'), ...on(body, 0.03 - j * 0.03, open + 0.1, 0.068), 0.0085)
    bake(outer)
    for (const { s, upper, lower } of rig.arms) {
      const g = group(upper)
      rig.outer.push(g)
      if (w.cuff) {
        // Long sleeves, turned back in a deep cuff that shows the lining.
        shell(
          g,
          stuff,
          [
            [-0.31, 0.066, 0.07],
            [-0.18, 0.073, 0.078],
            [-0.05, 0.079, 0.084],
            [0.01, 0.08, 0.083, 0, -s * 0.004],
            [0.054, 0.063, 0.066, 0, -s * 0.018],
            [0.076, 0.03, 0.034, 0, -s * 0.032],
          ],
          { n: 28, fold: (t, y) => 0.028 * sin(4 * t + 27 * y), ends: '' },
        )
        elbow(g, stuff, 0.071)
        bake(g)
        const b = group(lower)
        rig.outer.push(b)
        shell(
          b,
          stuff,
          [
            [-0.17, 0.058, 0.061],
            [-0.06, 0.066, 0.071],
            [0.035, 0.066, 0.07],
          ],
          { n: 26, fold: (t, y) => 0.026 * sin(4 * t - 40 * y), ends: '' },
        )
        shell(
          b,
          plain(w.cuff),
          [
            [-0.185, 0.069, 0.072],
            [-0.14, 0.075, 0.079],
            [-0.085, 0.079, 0.083],
          ],
          { n: 28, ends: 'both', lip: 0.009 },
        )
        for (let j = 0; j < 3; j++)
          oval(b, plain('#e2b252'), s * (0.079 + 0.002 * j), -0.16 + j * 0.03, 0.004, 0.0078)
        bake(b)
        continue
      }
      shell(
        g,
        stuff,
        [
          [-0.235, 0.099, 0.104, 0.002, s * 0.008],
          [-0.15, 0.094, 0.1],
          [-0.05, 0.092, 0.097],
          [0.015, 0.088, 0.092, 0, -s * 0.004],
          [0.058, 0.068, 0.07, 0, -s * 0.018],
          [0.081, 0.03, 0.034, 0, -s * 0.034],
        ],
        { n: 30, fold: (t, y) => 0.03 * sin(4 * t + 21 * y), lip: 0.012 },
      )
      fur(
        g,
        Array.from({ length: 19 }, (_, i) => [
          s * 0.008 + 0.098 * sin((i * PI) / 9),
          -0.236,
          0.002 + 0.103 * cos((i * PI) / 9),
        ]),
        0.02,
        w.fur,
      )
      bake(g)
    }
  },
  // Wound cloth at the waist, crossing over itself, with both ends let fall.
  sash(rig, h, body, w) {
    const g = group(rig.core),
      stuff = surface(w.cloth ?? 'sashwork', w.tint ?? '#ffffff', w.repeat ?? 5, w.repeat ?? 5)
    const [from, to] = w.at
    shell(
      g,
      stuff,
      cut(body, from, to, (y) => (w.ease ?? 0.034) + 0.012 * sin((PI * (y - from)) / (to - from)), 14),
      {
        n: 72,
        fold: (a, y) =>
          0.028 * (abs(sin(((y - from) / (to - from)) * PI * (w.turns ?? 3) + 0.55 * sin(a + 0.6))) - 0.5),
        ends: 'both',
        lip: 0.01,
      },
    )
    const [x, , z] = on(body, (from + to) / 2, w.side ?? 0.5, (w.ease ?? 0.034) + 0.018)
    const y = (from + to) / 2
    oval(g, stuff, x, y, z, 0.034, 0.028, 0.022).rotation.z = 0.4
    for (const [dx, long, wide] of w.ends)
      hung(
        rig,
        rig.spine,
        [x + dx, y - 0.008, z + 0.008],
        long,
        looseEnd(stuff, w.thread, wide, long, { fringe: 0.055 }),
        { links: 6, weight: 1.2, clear: w.clear ?? 0.07 },
      )
  },
  // A loose cotton shirt with short sleeves and a stitched neck.
  shirt(rig, h, body, w) {
    const g = group(rig.spine),
      stuff = plain(w.dye, 1.1)
    rig.outer.push(g)
    // A full shirt is tucked into the breeches. A loose one hangs over the wrap.
    const loose = (y) =>
      w.full
        ? 0.01 + 0.026 * smooth(0.04, 0.14, y) * smooth(0.4, 0.26, y)
        : 0.019 + 0.028 * smooth(0.36, 0.0, y)
    shell(g, stuff, cut(body, w.full ? 0.02 : -0.075, 0.45, loose, 20), {
      n: 66,
      fold: (a, y) =>
        smooth(0.42, 0.1, y) *
        (w.full ? smooth(0.05, 0.13, y) : 1) *
        (0.02 * sin(8 * a + 6 * y) + 0.012 * sin(13 * a - 9 * y)),
      ends: 'both',
      lip: 0.007,
    })
    if (w.cravat) neckcloth(rig.core, body, w)
    else {
      // The slit at the throat shows the skin, with needlework round it.
      const slit = [
        [0.448, -0.42],
        [0.4, -0.13],
        [0.318, 0],
        [0.4, 0.13],
        [0.448, 0.42],
      ].map(([y, a]) => on(body, y, a, 0.0275))
      cloth(g, h.skin, [...slit, on(body, 0.462, 0, 0.016)], [[2, 3, 1, 1, 3, 4, 1, 4, 5, 1, 5, 0]])
      for (const [off, c, r] of [
        [0, w.edge, 0.0052],
        [0.013, w.thread, 0.0026],
      ])
        path(
          g,
          plain(c),
          [
            [0.452, -0.46 - off * 6],
            [0.4, -0.15 - off * 6],
            [0.314 - off * 1.1, 0],
            [0.4, 0.15 + off * 6],
            [0.452, 0.46 + off * 6],
          ].map(([y, a]) => on(body, y, a, 0.0295)),
          r,
        )
      for (let j = 0; j < 7; j++) oval(g, plain(w.edge), ...on(body, 0.29 - j * 0.014, 0, 0.032), 0.0036)
    }
    bake(g)
    for (const { s, upper, lower } of rig.arms) {
      const a = group(upper)
      rig.outer.push(a)
      if (w.full) {
        shell(
          a,
          stuff,
          [
            [-0.31, 0.06, 0.064],
            [-0.17, 0.067, 0.071],
            [-0.04, 0.068, 0.072],
            [0.045, 0.054, 0.056, 0, -s * 0.016],
            [0.066, 0.028, 0.032, 0, -s * 0.03],
          ],
          { n: 26, fold: (t, y) => 0.04 * sin(5 * t + 30 * y), ends: '' },
        )
        elbow(a, stuff, 0.053)
        bake(a)
        // The forearm stays when the coat is changed. It is gathered at the wrist.
        const b = group(lower)
        shell(
          b,
          stuff,
          [
            [-0.222, 0.042, 0.044],
            [-0.19, 0.057, 0.06],
            [-0.1, 0.058, 0.061],
            [0.03, 0.05, 0.053],
          ],
          { n: 28, fold: (t, y) => 0.05 * smooth(-0.05, -0.17, y) * sin(9 * t) },
        )
        shell(
          b,
          stuff,
          [
            [-0.25, 0.05, 0.053],
            [-0.224, 0.0385, 0.0405],
          ],
          { n: 28, fold: (t, y) => 0.12 * smooth(-0.224, -0.25, y) * sin(9 * t), ends: 'low', lip: 0.004 },
        )
        bake(b)
        continue
      }
      const fold = (t, y) => 0.045 * smooth(0, -0.2, y) * sin(6 * t + 11 * y)
      shell(
        a,
        stuff,
        [
          [-0.25, 0.089, 0.094, 0, s * 0.008],
          [-0.15, 0.08, 0.085],
          [-0.05, 0.073, 0.077],
          [0.012, 0.071, 0.074, 0, -s * 0.004],
          [0.05, 0.055, 0.058, 0, -s * 0.018],
          [0.067, 0.028, 0.032, 0, -s * 0.03],
        ],
        { n: 32, fold, lip: 0.007 },
      )
      for (const [y, c, r] of [
        [-0.24, w.edge, 0.093],
        [-0.227, w.thread, 0.092],
      ])
        shell(
          a,
          plain(c),
          [
            [y, r, r + 0.005, 0, s * 0.0078],
            [y + 0.007, r - 0.0005, r + 0.0045, 0, s * 0.0075],
          ],
          { n: 32, fold, lip: 0.003, ends: 'both' },
        )
      bake(a)
    }
  },
  // A folded silk over one shoulder, hanging before and behind.
  mantle(rig, h, body, w) {
    const g = group(rig.spine),
      stuff = surface(w.cloth, w.tint ?? '#ffffff', w.repeat ?? 3.4, w.repeat ?? 3.4)
    rig.outer.push(g)
    const over = [
      [0.106, 0.17, on(body, 0.17, 0.62, 0.066)[2], 0.07, -0.004, -0.03],
      [0.112, 0.27, on(body, 0.27, 0.6, 0.062)[2], 0.07, -0.006, -0.028],
      [0.126, 0.374, 0.139, 0.068, -0.022, -0.014],
      [0.15, 0.456, 0.05, 0.069, -0.03, -0.004],
      [0.152, 0.464, -0.03, 0.069, -0.028, 0.004],
      [0.142, 0.402, -0.142, 0.072, -0.014, 0.012],
      [0.136, 0.3, -0.172, 0.076, -0.004, 0.016],
    ]
    swathe(g, stuff, over, { pleats: 5, deep: 0.008, belly: 0.014, steps: 40, across: 22 })
    for (const e of [-1, 1])
      path(
        g,
        plain(w.edge),
        over.map((p) => [p[0] + e * p[3], p[1] + e * p[4], p[2] + e * p[5]]),
        0.004,
      )
    bake(g)
    for (const [at, long, behind] of [
      [over[0], w.front, false],
      [over.at(-1), w.back, true],
    ])
      rig.outer.push(
        hung(
          rig,
          rig.spine,
          [at[0], at[1] + 0.012, at[2]],
          long,
          looseEnd(stuff, w.edge, 0.142, long, { top: 1, flare: 1.08, fringe: 0.05, folds: 5 }),
          { links: 6, weight: 1, clear: 0.055, behind },
        ),
      )
  },
}
// Linen wound at the throat, with both ends falling over the shirt.
function neckcloth(g, body, w) {
  const linen = plain(w.cravat, 1.2)
  shell(
    g,
    linen,
    [
      [0.42, 0.126, 0.104, -0.002],
      [0.438, 0.107, 0.098, 0],
      [0.462, 0.088, 0.088, 0],
      [0.496, 0.076, 0.079, -0.002],
    ],
    {
      n: 36,
      ends: 'both',
      lip: 0.007,
      fold: (a, y) => 0.05 * (abs(sin(75 * y + 0.8 * sin(a))) - 0.5),
    },
  )
  const [, , z] = on(body, 0.42, 0, 0.034)
  oval(g, linen, 0, 0.432, z + 0.004, 0.03, 0.022, 0.016)
  for (const s of [-1, 1])
    swathe(
      g,
      linen,
      [
        [s * 0.008, 0.434, z, -0.016, 0, 0],
        [s * 0.02, 0.385, z + 0.018, -0.03, 0, 0],
        [s * 0.026, 0.325, on(body, 0.325, 0, 0.05)[2], -0.037, 0, 0],
        [s * 0.028, 0.268 - (s > 0 ? 0.02 : 0), on(body, 0.268, 0, 0.05)[2], -0.041, 0, 0],
      ],
      { pleats: 4, deep: 0.006, belly: -0.003, steps: 12, across: 14 },
    )
}
// Fur is a thick cord broken up into tufts of two browns.
function fur(g, points, thick, [dark, light]) {
  const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const n = Math.round((line.getLength() / 0.016) * (handheld ? 0.28 : 1)),
    m = handheld ? 4 : 10
  const wide = typeof thick === 'function' ? thick : () => thick
  const frames = line.computeFrenetFrames(n)
  for (const [c, lift, seed] of [
    [dark, 1, 1],
    [light, 0.975, 5],
  ]) {
    const out = [],
      tri = []
    for (let j = 0; j <= n; j++) {
      const f = j / n,
        p = line.getPointAt(f),
        end = min(1, 5 * f + 0.4, 5 * (1 - f) + 0.4)
      for (let i = 0; i < m; i++) {
        const a = (2 * PI * i) / m + j * 0.35,
          n0 = sin(i * 12.9898 + j * 78.233 + seed) * 43758.5453,
          tuft = 0.86 + 0.3 * (n0 - Math.floor(n0))
        const r = wide(f) * end * lift * tuft
        out.push(
          p
            .clone()
            .addScaledVector(frames.normals[j], r * cos(a))
            .addScaledVector(frames.binormals[j], r * sin(a))
            .toArray(),
        )
        const q = j * m + i,
          k = j * m + ((i + 1) % m)
        if (j) tri.push([q - m, k - m, k, q - m, k, q])
      }
    }
    cloth(g, c, out, tri)
  }
}

const hats = {
  // A quilted crown standing out of a deep band of fur.
  furCap(rig, h, w) {
    const g = rig.headdress
    shell(
      g,
      plain(w.dye),
      [
        [0.1, 0.163, 0.17, -0.012],
        [0.17, 0.166, 0.173, -0.014],
        [0.23, 0.152, 0.158, -0.018],
        [0.272, 0.112, 0.117, -0.022],
        [0.292, 0.058, 0.06, -0.024],
        [0.297, 0.004, 0.004, -0.024],
      ],
      { n: 48, fold: (a, y) => -0.045 * (1 - abs(sin(4 * a))) ** 3 * smooth(0.13, 0.2, y), ends: '' },
    )
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      path(
        g,
        plain(w.braid),
        [
          [0.16, 0.166, 0.173],
          [0.23, 0.15, 0.156],
          [0.272, 0.111, 0.116],
          [0.294, 0.03, 0.03],
        ].map(([y, rx, rz]) => [rx * 0.985 * sin(a), y, -0.018 + rz * 0.985 * cos(a)]),
        0.0036,
      )
    }
    oval(g, gold, 0, 0.301, -0.024, 0.013, 0.011, 0.013)
    fur(
      g,
      Array.from({ length: 41 }, (_, i) => {
        const a = (i * PI) / 20
        return [0.17 * sin(a), 0.112 + 0.012 * cos(a), -0.01 + 0.178 * cos(a)]
      }),
      0.043,
      w.fur,
    )
  },
  // Fine cotton wound over a stitched cap, crossing above the brow.
  turban(rig, h, w) {
    const g = rig.headdress,
      wound = w.cloth ? surface(w.cloth, w.dye, 4, 4) : plain(w.dye, 1.2)
    const wind = (a, y) => {
      const p = (y - 0.05) * 62 - 3.4 * cos(a * 0.5) ** 2 + 0.7 * sin(a)
      return 0.075 * (abs(sin(p)) ** 0.55 - 0.6)
    }
    shell(
      g,
      wound,
      [
        [0.05, 0.156, 0.163, -0.012],
        [0.062, 0.176, 0.184, -0.013],
        [0.085, 0.195, 0.204, -0.015],
        [0.112, 0.206, 0.216, -0.017],
        [0.14, 0.208, 0.219, -0.02],
        [0.168, 0.202, 0.212, -0.023],
        [0.194, 0.186, 0.196, -0.026],
        [0.216, 0.16, 0.169, -0.028],
        [0.23, 0.128, 0.136, -0.029],
        [0.234, 0.1, 0.107, -0.029],
        [0.222, 0.084, 0.09, -0.029],
      ].flatMap((r, i, all) => (i ? [all[i - 1].map((v, k) => (v + r[k]) / 2), r] : [r])),
      { n: 84, fold: wind, ends: '' },
    )
    shell(
      g,
      plain(w.cap),
      [
        [0.2, 0.099, 0.106, -0.029],
        [0.24, 0.092, 0.098, -0.029],
        [0.263, 0.062, 0.067, -0.029],
        [0.272, 0.004, 0.004, -0.029],
      ],
      { n: 36, ends: '' },
    )
    for (let j = 0; j < (handheld ? 0 : 10); j++) {
      const a = (j * PI) / 5
      oval(g, plain(w.thread), 0.083 * sin(a), 0.249, -0.029 + 0.089 * cos(a), 0.0085, 0.005, 0.0085)
    }
    // The tucked end stands up at one side.
    swathe(
      g,
      wound,
      [
        [-0.162, 0.16, 0.075, 0.012, 0.0, 0.03],
        [-0.186, 0.205, 0.07, 0.014, 0.004, 0.036],
        [-0.196, 0.262, 0.062, 0.012, 0.01, 0.045],
        [-0.224, 0.298, 0.058, 0.01, 0.012, 0.052],
      ],
      { pleats: 3, deep: 0.006 },
    )
    if (!w.tail) return
    const tail = hung(
      rig,
      rig.headdress,
      [0.1, 0.1, -0.196],
      w.tail,
      looseEnd(wound, w.cap, 0.075, w.tail, { fringe: 0.03, folds: 3 }),
      { links: 5, weight: 0.9, clear: 0.02, behind: true },
    )
    tail.userData.keep = true
  },
}
// A broad felt hat, turned up on one side, with a band and perhaps a plume.
hats.felt = (rig, h, w) => {
  const g = rig.headdress,
    felt = plain(w.dye, 2.2)
  g.rotation.set(-0.07, 0, w.tilt ?? 0.07)
  shell(
    g,
    felt,
    [
      [0.095, 0.161, 0.168, -0.012],
      [0.15, 0.157, 0.163, -0.013],
      [0.2, 0.146, 0.153, -0.015],
      [0.232, 0.13, 0.138, -0.016],
      [0.249, 0.1, 0.108, -0.016],
      [0.254, 0.004, 0.004, -0.016],
    ],
    { n: 44, ends: '', fold: (a, y) => -0.05 * smooth(0.18, 0.25, y) * gauss(a, 0.5) },
  )
  shell(
    g,
    plain(w.band),
    [
      [0.108, 0.165, 0.172, -0.012],
      [0.142, 0.1625, 0.169, -0.013],
    ],
    { n: 44, ends: 'both', lip: 0.004 },
  )
  // The brim: rings of felt from the crown outward, lifted most over one ear.
  const n = handheld ? 22 : 56,
    m = handheld ? 4 : 7,
    points = [],
    tri = []
  const lift = (a) => 0.018 * cos(2 * a) + (w.cock ?? 0.1) * gauss(a - 1.45, 0.85)
  for (const [off, face] of [
    [0.0045, 1],
    [-0.0045, -1],
  ]) {
    const start = points.length
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = -PI + (2 * PI * i) / n,
          k = j / m,
          up = lift(a) * k ** 2.1,
          out = 0.158 + (w.brim ?? 0.112) * k * (1 - 0.35 * clampUp(lift(a) / 0.12))
        points.push([
          out * sin(a),
          0.1 - 0.006 * k + up + off * (1 - 0.6 * (j === m)),
          -0.012 + (out + 0.008) * cos(a),
        ])
        const q = start + j * (n + 1) + i
        if (i && j)
          tri.push(
            face > 0
              ? [q - n - 2, q, q - n - 1, q - n - 2, q - 1, q]
              : [q - n - 2, q - n - 1, q, q - n - 2, q, q - 1],
          )
      }
  }
  cloth(g, felt, points, tri)
  if (w.plume) {
    const spine = [
      [0.15, 0.13, 0.03],
      [0.215, 0.23, -0.05],
      [0.19, 0.31, -0.17],
      [0.12, 0.31, -0.28],
      [0.07, 0.25, -0.35],
    ]
    path(g, tint(w.plume, '#ffffff', 0.35), spine, 0.004)
    const line = new T.CatmullRomCurve3(spine.map((p) => new T.Vector3(...p)))
    const barbs = handheld ? 7 : 34
    for (let j = 0; j < barbs; j++) {
      const f = 0.08 + (0.92 * j) / barbs,
        p = line.getPoint(f),
        d = line.getTangent(f),
        long = 0.075 * sin(PI * min(1, f * 0.9 + 0.12)) + 0.02
      for (const s of [-1, 1]) {
        const tip = [
          p.x + s * long * 0.55 + d.x * 0.045,
          p.y - long * 0.5 + d.y * 0.045,
          p.z + d.z * 0.05 + s * 0.01,
        ]
        strand(
          g,
          w.plume,
          p.toArray(),
          [(p.x + tip[0]) / 2 + s * 0.012, (p.y + tip[1]) / 2 + 0.014, (p.z + tip[2]) / 2],
          tip,
          0.0085,
        )
      }
    }
  }
}
const clampUp = (v) => max(0, min(1, v))
const shoes = {
  sandals(rig, h, w) {
    for (const { foot, s } of rig.legs) {
      bareFoot(foot, h.skin, s)
      const g = group(foot)
      rig.shoes.push(g)
      for (const [c, y, k] of [
        [w.dye, -0.117, 1],
        [w.edge, -0.1235, 1.03],
      ])
        sculpt(
          g,
          c,
          [
            [y - 0.004, 0.049 * k, 0.118 * k, 0.04],
            [y + 0.004, 0.049 * k, 0.118 * k, 0.04],
          ],
          24,
          0.8,
        )
      path(
        g,
        w.dye,
        [
          [s * -0.02, -0.106, 0.128],
          [s * -0.012, -0.066, 0.098],
          [s * 0.022, -0.06, 0.058],
          [s * 0.048, -0.11, 0.028],
        ],
        0.0068,
      )
      path(
        g,
        w.dye,
        [
          [s * -0.02, -0.106, 0.128],
          [s * -0.03, -0.07, 0.092],
          [s * -0.044, -0.076, 0.056],
          [s * -0.047, -0.11, 0.028],
        ],
        0.0068,
      )
      oval(g, w.edge, s * -0.016, -0.072, 0.101, 0.011, 0.008, 0.011)
      bake(g)
    }
  },
  // Leather shoes with a heel, a tongue and a buckle, over stockings.
  buckled(rig, h, w) {
    for (const { foot } of rig.legs) {
      const g = group(foot)
      rig.shoes.push(g)
      sculpt(
        g,
        w.dye,
        [
          [-0.106, 0.045, 0.118, 0.042],
          [-0.088, 0.05, 0.121, 0.043],
          [-0.064, 0.049, 0.1, 0.03],
          [-0.036, 0.043, 0.062, 0.002],
          [-0.014, 0.041, 0.05, -0.004],
        ],
        24,
        0.8,
      )
      sculpt(
        g,
        w.sole,
        [
          [-0.115, 0.047, 0.122, 0.043],
          [-0.105, 0.048, 0.123, 0.043],
        ],
        22,
        0.8,
      )
      cyl(g, w.sole, 0, -0.114, -0.046, 0.036, 0.033, 0.026, 14)
      strand(g, w.dye, [0, -0.052, 0.082], [0, -0.012, 0.074], [0, 0.026, 0.066], 0.026)
      const b = group(g, 0, -0.042, 0.083)
      b.rotation.x = -0.85
      for (const [x, y, wide, tall] of [
        [0, 0.0135, 0.04, 0.006],
        [0, -0.0135, 0.04, 0.006],
        [0.02, 0, 0.006, 0.032],
        [-0.02, 0, 0.006, 0.032],
      ])
        box(b, '#d9b766', x, y, 0.004, wide, tall, 0.007)
      bake(g)
    }
  },
  // Green shagreen slippers with a turned toe, as Persians and Julfans wore.
  slippers(rig, h, w) {
    for (const { foot } of rig.legs) {
      const g = group(foot)
      rig.shoes.push(g)
      sculpt(
        g,
        w.dye,
        [
          [-0.112, 0.045, 0.116, 0.044],
          [-0.094, 0.05, 0.122, 0.046],
          [-0.07, 0.048, 0.104, 0.034],
          [-0.046, 0.042, 0.066, 0.004],
          [-0.032, 0.04, 0.052, -0.004],
        ],
        24,
        0.86,
      )
      path(
        g,
        w.dye,
        [
          [0, -0.092, 0.14],
          [0, -0.084, 0.172],
          [0, -0.062, 0.187],
          [0, -0.05, 0.176],
        ],
        0.0115,
      )
      sculpt(
        g,
        w.sole,
        [
          [-0.121, 0.046, 0.12, 0.045],
          [-0.112, 0.047, 0.121, 0.045],
        ],
        22,
        0.84,
      )
      cyl(g, w.sole, 0, -0.12, -0.045, 0.03, 0.026, 0.026, 14)
      path(
        g,
        '#d9a95a',
        Array.from({ length: 13 }, (_, i) => [
          0.0415 * sin((i * PI) / 6),
          -0.034 - 0.006 * cos((i * PI) / 6),
          -0.004 + 0.054 * cos((i * PI) / 6),
        ]),
        0.0028,
      )
      bake(g)
    }
  },
}
// Small things worn or carried, each at its own place on the body.
const trinkets = {
  // Silver boxes for written prayers, strung on a cord.
  amulets({ core }, h, body, { cord = '#5d1f25', count = 3 }) {
    const g = group(core)
    path(
      g,
      cord,
      Array.from({ length: 13 }, (_, j) => {
        const t = j / 6 - 1,
          y = 0.262 + 0.186 * t * t
        return on(body, y, t * 1.0, 0.03)
      }),
      0.0042,
    )
    for (let j = 0; j < count; j++) {
      const t = (j - (count - 1) / 2) * 0.27,
        p = on(body, 0.248 + 0.186 * t * t, t, 0.036)
      const q = group(g, ...p)
      q.rotation.set(0, t, PI / 2 + t * 0.5)
      cyl(q, silver, 0, 0, 0, 0.0115, 0.0115, j === (count - 1) / 2 ? 0.05 : 0.036, 12)
      for (const e of [-1, 1])
        oval(q, silver, 0, (e * (j === (count - 1) / 2 ? 0.05 : 0.036)) / 2, 0, 0.0135, 0.005, 0.0135)
    }
  },
  rings({ arms }, h, body, { stone = '#b3172b', metal = gold, on: side = 1 }) {
    for (const { s, hand } of arms) {
      if (side && s !== side) continue
      const g = group(hand)
      const r = ring(g, metal, s * 0.005, -0.083, 0.017, 0.0128, 0.0034)
      r.rotation.x = PI / 2
      oval(g, stone, s * 0.0185, -0.083, 0.017, 0.0066, 0.0066, 0.0066)
      bake(g)
    }
  },
  earrings(rig, h, body, { metal = gold }) {
    const g = group(rig.head, -0.153, -0.05, 0.012)
    ring(g, metal, 0, -0.014, 0, 0.0155, 0.0032)
    bake(g)
  },
  // The account book on its cord, with the brass case for pens and ink.
  ledger(rig, h, body) {
    const [x, , z] = on(body, 0, -0.98, 0.1)
    hung(
      rig,
      rig.spine,
      [x, 0.05, z],
      0.25,
      (g) => {
        rod(g, '#6b2a22', [-0.018, 0, 0], [-0.018, -0.085, 0], 0.0036)
        rod(g, '#6b2a22', [0.018, 0, 0], [0.018, -0.085, 0], 0.0036)
        box(g, '#efe0bd', 0, -0.158, 0, 0.098, 0.138, 0.034)
        for (const e of [-1, 1]) box(g, '#5e2620', 0, -0.158, e * 0.0195, 0.108, 0.148, 0.006)
        box(g, '#5e2620', -0.054, -0.158, 0, 0.007, 0.148, 0.042)
        for (const e of [-1, 1])
          for (const f of [-1, 1]) oval(g, gold, e * 0.042, -0.158 + f * 0.062, 0.024, 0.008, 0.008, 0.003)
        rod(g, gold, [-0.034, -0.158, 0.0235], [0.034, -0.158, 0.0235], 0.0032)
        rod(g, gold, [0, -0.2, 0.0235], [0, -0.116, 0.0235], 0.0032)
      },
      { links: 2, weight: 2.4, clear: 0.12 },
    )
    if (!h.figure.wearing.sash) return
    const g = group(rig.core, ...on(body, 0.06, -0.3, 0.062))
    g.rotation.set(0.1, -0.3, 0.62)
    cyl(g, gold, 0, 0.02, 0, 0.0145, 0.0145, 0.19, 14)
    for (const y of [-0.075, 0.113]) oval(g, gold, 0, y, 0, 0.0155, 0.009, 0.0155)
    cyl(g, gold, 0.022, 0.09, 0.004, 0.017, 0.019, 0.034, 12)
    oval(g, gold, 0.022, 0.11, 0.004, 0.0175, 0.008, 0.0175)
  },
  // A physician's case of small jars, and a roll of linen.
  physic(rig, h, body) {
    const [x, , z] = on(body, 0, 0.98, 0.075)
    hung(
      rig,
      rig.spine,
      [x, 0.05, z],
      0.23,
      (g) => {
        for (const e of [-1, 1]) rod(g, '#5c2c20', [e * 0.034, 0, 0], [e * 0.034, -0.09, 0], 0.0042)
        box(g, '#7a4426', 0, -0.152, 0, 0.128, 0.116, 0.062)
        box(g, '#5c2c20', 0, -0.108, 0.002, 0.136, 0.034, 0.07)
        oval(g, gold, 0, -0.122, 0.038, 0.0095, 0.0115, 0.004)
        for (const e of [-1, 1])
          rod(g, '#5c2c20', [e * 0.034, -0.095, 0.034], [e * 0.034, -0.206, 0.034], 0.0062)
        cyl(g, plain('#f4ead4'), 0, -0.082, 0, 0.019, 0.019, 0.108, 14).rotation.z = PI / 2
        for (const [k, c] of [
          [-0.038, '#5f8f78'],
          [0.036, '#c9873a'],
        ]) {
          cyl(g, c, k, -0.172, 0.04, 0.0135, 0.0155, 0.042, 12)
          cyl(g, '#e8d3a2', k, -0.147, 0.04, 0.0085, 0.0085, 0.012, 10)
        }
      },
      { links: 2, weight: 2.3, clear: 0.1 },
    )
  },
  // A sealed letter in a silk bag, tucked where it can be seen.
  letter({ core }, h, body) {
    const g = group(core, ...on(body, 0.128, -0.26, 0.056))
    g.rotation.set(-0.12, -0.26, 0.3)
    box(g, '#f2e6c8', 0, 0.035, 0, 0.066, 0.128, 0.012)
    box(g, '#8e2a22', 0, 0.02, 0, 0.073, 0.09, 0.02)
    for (const e of [-1, 1])
      rod(g, gold, [-0.037, 0.02 + e * 0.045, 0.0085], [0.037, 0.02 + e * 0.045, 0.0085], 0.0035)
    cyl(g, '#b3172b', 0, 0.074, 0.0085, 0.0145, 0.0145, 0.008, 16).rotation.x = PI / 2
    path(
      g,
      gold,
      [
        [0, 0.07, 0.012],
        [0.014, 0.045, 0.017],
        [0.006, 0.01, 0.018],
        [0.012, -0.02, 0.016],
      ],
      0.0026,
    )
  },
  // A tablet and a knotted cord held in the teeth, to measure the height of a star.
  kamal(rig, h, body) {
    const [x, , z] = on(body, -0.02, -0.95, 0.055)
    hung(
      rig,
      rig.spine,
      [x, 0.01, z],
      0.23,
      (g) => {
        rod(g, '#e8d3a2', [0, 0, 0], [0, -0.11, 0], 0.0034)
        for (let j = 0; j < 6; j++) oval(g, '#e8d3a2', 0, -0.016 - j * 0.0155, 0, 0.0062)
        box(g, surface('teak', '#c79a68', 6, 6), 0, -0.158, 0, 0.082, 0.1, 0.0095)
        for (const e of [-1, 1]) box(g, '#3b211a', 0, -0.158 + e * 0.043, 0, 0.085, 0.007, 0.0125)
        ring(g, gold, 0, -0.158, 0.006, 0.0155, 0.002)
      },
      { links: 3, weight: 1.6, clear: 0.05 },
    )
  },
  // Rolled charts in a tube of palm leaf and hide across the back.
  charts(rig, h, body) {
    const g = group(rig.core, 0.005, 0.17, -0.212)
    g.rotation.z = 0.72
    cyl(g, surface('cane', '#e3b87c', 4, 2), 0, 0, 0, 0.044, 0.044, 0.47, 20)
    for (const y of [-0.235, -0.1, 0.1, 0.225]) cyl(g, '#5c2c20', 0, y, 0, 0.047, 0.047, 0.022, 20)
    cyl(g, '#f1e2bd', 0, 0.262, 0, 0.031, 0.031, 0.05, 18)
    cyl(g, '#d8c08b', 0.004, 0.29, 0.003, 0.018, 0.018, 0.03, 14)
    const strap = rig.core
    path(
      strap,
      '#5c2c20',
      [
        [-0.15, 0.352, -0.2],
        [-0.162, 0.418, -0.115],
        [-0.156, 0.45, -0.02],
        [-0.142, 0.432, 0.075],
        on(body, 0.33, -0.55, 0.042),
        on(body, 0.22, -0.1, 0.052),
        on(body, 0.1, 0.62, 0.06),
        on(body, 0.03, 1.3, 0.066),
        [0.2, 0.0, -0.1],
        [0.165, 0.0, -0.19],
      ],
      0.0105,
    )
  },
}

// Builds everyone's joints and hands back what the animation needs.
export function person({ actor, body: frame, hips, spine }, h) {
  const { build = {}, wearing, hat, feet, carrying } = h.figure
  const body = trunk(build)
  const rig = { actor, body: frame, hips, spine, clock: 0, outer: [], shoes: [], core: group(spine) }
  Object.assign(rig, headOf(spine, h))
  rig.arms = armsOf(spine, h, body)
  rig.legs = legsOf(hips, h)
  const flesh = rig.core
  // What shows at a seam is the linen underneath, not skin.
  sculpt(
    flesh,
    wearing.robe?.tint ?? wearing.robe?.edge ?? wearing.shirt.dye,
    cut(body, 0.0, 0.44, 0, handheld ? 9 : 18),
    handheld ? 20 : 36,
    0.93,
  )
  sculpt(
    flesh,
    h.skin,
    [
      [0.425, 0.092, 0.075, -0.007],
      [0.455, 0.073, 0.069, -0.007],
      [0.49, 0.062 * (build.neck ?? 1), 0.063 * (build.neck ?? 1), -0.006],
      [0.53, 0.06 * (build.neck ?? 1), 0.063 * (build.neck ?? 1), -0.005],
      [0.58, 0.064, 0.068, -0.002],
    ],
    24,
  )
  for (const s of [-1, 1]) {
    // The collarbone lies just under the skin.
    strand(
      flesh,
      h.skin,
      [s * 0.016, 0.424, 0.079],
      [s * 0.074, 0.432, 0.083],
      [s * 0.15, 0.42, 0.036],
      0.0072,
    )
  }
  for (const [kind, w] of Object.entries(wearing)) wardrobe[kind](rig, h, body, w)
  shoes[feet.kind](rig, h, feet)
  hats[hat.kind](rig, h, hat)
  for (const [kind, w] of Object.entries(carrying)) trinkets[kind](rig, h, body, w)
  bake(rig.core)
  // A hung end keeps its own shape, so what is baked here must not include it.
  const loose = rig.headdress.children.filter((o) => o.userData.keep)
  for (const o of loose) o.removeFromParent()
  bake(rig.headdress)
  for (const o of loose) rig.headdress.add(o)
  bake(rig.base)
  complexion(rig.base, h.skin, h.hair)
  return rig
}
