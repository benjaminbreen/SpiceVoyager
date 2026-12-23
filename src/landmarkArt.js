// The buildings that tell one harbour from another. Each is drawn into the
// port's shared batches by the mason in portArt.js, so a whole landmark costs
// a few draws. Local z− faces the landing. Sites and footprints are in
// sights.js. Heights are raised a little so a tower clears the roofs.
import * as T from 'three'
import { handheld } from './mesh.js'
import { proud } from './proud.js'
import { rng } from './world.js'
const { cos, sin, PI, max, min, hypot, floor, abs } = Math
const TAU = PI * 2
const fine = !handheld
const white = '#fffaf0',
  bone = '#f1e3c8',
  teak = '#70492f',
  dark = '#2b1d1c',
  gilt = '#e2a93c',
  bamboo = '#d6a860'
const shade = (c, v) => new T.Color(c).multiplyScalar(v)

// Tools that work in a landmark's own frame, turned to face its street.
export function kit(m, ox, oy, oz, turn = 0) {
  const C = cos(turn),
    S = sin(turn)
  const at = (x, y, z) => [ox + x * C + z * S, oy + y, oz - x * S + z * C]
  const face = (c, a, b, d, e, mat = '', u = 1, v = 1, rim = 0) =>
    m.face(c, at(...a), at(...b), at(...d), e && at(...e), mat, u, v, rim)
  // A box whose top can be smaller than its foot.
  function box(c, x, y, z, w, h, l, mat = '', tw = w, tl = l) {
    const [px, py, pz] = proud(w, h, l, x + y * 3 + z * 7)
    w += 2 * px
    tw += 2 * px
    l += 2 * pz
    tl += 2 * pz
    y -= py
    h += 2 * py
    const a = [x - w / 2, y, z - l / 2],
      b = [x + w / 2, y, z - l / 2],
      d = [x + w / 2, y, z + l / 2],
      e = [x - w / 2, y, z + l / 2],
      A = [x - tw / 2, y + h, z - tl / 2],
      B = [x + tw / 2, y + h, z - tl / 2],
      D = [x + tw / 2, y + h, z + tl / 2],
      E = [x - tw / 2, y + h, z + tl / 2]
    m.standing(oy + y, h, () => {
      face(c, a, b, B, A, mat, w * 0.25, h * 0.28, 1)
      face(c, e, d, D, E, mat, w * 0.25, h * 0.28, 1)
      face(c, a, e, E, A, mat, l * 0.25, h * 0.28, 1)
      face(c, b, d, D, B, mat, l * 0.25, h * 0.28, 1)
      face(c, A, B, D, E, mat, w * 0.25, l * 0.25, 1)
      if (y > 0.4) face(c, a, b, d, e, mat, 1, 1, 1)
    })
  }
  // A turned solid. The profile lists [radius, height] from the foot up.
  // A shaft of eight sides or fewer is a many-sided shaft, with hard corners.
  // Anything finer, or small enough to hold, is meant to be round.
  const lathe = (c, x, y, z, profile, n = 12, mat = '', twist = 0) => {
    const wide = max(...profile.map(([r]) => r)),
      faceted = fine && n <= 8 && wide > 0.9
    if (fine && !faceted && n > 6 && n < 20 && wide > 0.15) n = floor(n * 1.6)
    ;(faceted ? revolve : m.turned(revolve))(c, x, y, z, profile, n, mat, twist)
  }
  function revolve(c, x, y, z, profile, n, mat, twist) {
    const pt = (j, [r, h]) => {
      const a = (j / n) * TAU + twist
      return [x + r * cos(a), y + h, z + r * sin(a)]
    }
    for (let k = 1; k < profile.length; k++) {
      const lo = profile[k - 1],
        hi = profile[k]
      const colour = Array.isArray(c) ? c[(k - 1) % c.length] : c
      const rise = hypot(hi[1] - lo[1], hi[0] - lo[0]) * 0.28
      for (let j = 0; j < n; j++) {
        if (hi[0] === 0) face(colour, pt(j, lo), pt(j + 1, lo), pt(j, hi), null, mat, 1, rise)
        else if (lo[0] === 0) face(colour, pt(j, lo), pt(j + 1, hi), pt(j, hi), null, mat, 1, rise)
        else
          face(
            colour,
            pt(j, lo),
            pt(j + 1, lo),
            pt(j + 1, hi),
            pt(j, hi),
            mat,
            max(0.3, (lo[0] * TAU * 0.25) / n),
            rise,
          )
      }
    }
  }
  function dome(c, x, y, z, r, h = r, n = fine ? 16 : 10, mat = '') {
    const steps = fine ? 6 : 4
    lathe(
      c,
      x,
      y,
      z,
      Array.from({ length: steps + 1 }, (_, k) => [
        k === steps ? 0 : r * cos((k / steps) * PI * 0.5),
        h * sin((k / steps) * PI * 0.5),
      ]),
      n,
      mat,
    )
  }
  // The swelling dome of a Mughal or Omani roof.
  function onion(c, x, y, z, r, n = fine ? 16 : 10) {
    lathe(
      c,
      x,
      y,
      z,
      [
        [0.84, 0],
        [1, 0.24],
        [0.98, 0.52],
        [0.78, 0.86],
        [0.45, 1.13],
        [0.17, 1.33],
        [0, 1.52],
      ].map(([a, b]) => [a * r, b * r]),
      n,
    )
    spike(gilt, x, y + 1.46 * r, z, r * 0.34)
  }
  function spike(c, x, y, z, h) {
    lathe(
      c,
      x,
      y,
      z,
      [
        [0.05 * h, 0],
        [0.21 * h, 0.3 * h],
        [0.06 * h, 0.5 * h],
        [0.13 * h, 0.68 * h],
        [0, 1.6 * h],
      ],
      6,
    )
  }
  // Two crossed strips read as a pole from any side.
  function rod(c, a, b, r = 0.07, tip = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const flat = abs(d[1]) > hypot(d[0], d[2])
    for (const [u, v, w] of flat
      ? [
          [1, 0, 0],
          [0, 0, 1],
        ]
      : [[0, 1, 0], [d[2], 0, -d[0]].map((q) => q / (hypot(d[0], d[2]) || 1))])
      face(
        c,
        [a[0] - u * r, a[1] - v * r, a[2] - w * r],
        [a[0] + u * r, a[1] + v * r, a[2] + w * r],
        [b[0] + u * tip, b[1] + v * tip, b[2] + w * tip],
        [b[0] - u * tip, b[1] - v * tip, b[2] - w * tip],
      )
  }
  const limb = m.turned((c, a, b, r1, r2, n = 5, mat = '') => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const u = new T.Vector3(abs(d.y) > 0.9 ? 1 : 0, abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize()
    const v = d.clone().cross(u)
    const ring = (p, r, j) => {
      const t = (j / n) * TAU
      return [0, 1, 2].map((k) => p[k] + r * (cos(t) * u.getComponent(k) + sin(t) * v.getComponent(k)))
    }
    for (let j = 0; j < n; j++)
      face(c, ring(a, r1, j), ring(a, r1, j + 1), ring(b, r2, j + 1), ring(b, r2, j), mat, 0.5, 1)
  })
  // An opening with a pointed or round head, set on a wall that faces z−.
  function arch(c, x, y, z, w, h, pointed = true) {
    const r = w / 2,
      crown = pointed ? r * 1.24 : r,
      spring = y + h - crown
    face(c, [x - r, y, z], [x + r, y, z], [x + r, spring, z], [x - r, spring, z])
    const n = fine ? 6 : 4
    const pt = (k) => {
      const t = k / n
      return [
        x + r * (1 - 2 * t),
        spring + crown * (pointed ? 1 - abs(2 * t - 1) ** 1.62 : Math.sqrt(max(0, 1 - (2 * t - 1) ** 2))),
        z,
      ]
    }
    for (let k = 0; k < n; k++) face(c, pt(k), pt(k + 1), [x, spring, z], null)
  }
  // Frame, shadow and head in three nested arches.
  function doorway(frame, x, y, z, w, h, fill = dark, pointed = true) {
    arch(frame, x, y, z - 0.05, w + 0.62, h + 0.42, pointed)
    arch(fill, x, y, z - 0.1, w, h, pointed)
  }
  function pane(c, x, y, z, w, h) {
    face(c, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z])
  }
  function merlons(c, ax, az, bx, bz, y, gap = 1.7, h = 0.95, w = 0.92, t = 0.5) {
    const d = hypot(bx - ax, bz - az),
      n = max(1, floor(d / (fine ? gap : gap * 1.7)))
    const along = abs(bx - ax) > abs(bz - az)
    for (let k = 0; k <= n; k++)
      box(c, ax + ((bx - ax) * k) / n, y, az + ((bz - az) * k) / n, along ? w : t, h, along ? t : w)
  }
  // A pitched roof with its ridge along x. Lift curls the eaves at the ends.
  function gable(c, x, y, z, w, d, h, { hip = 0, lift = 0, mat = 'tile', end = white } = {}) {
    const n = lift ? 8 : 1
    const p = (k, v) => {
      const t = (k / n) * 2 - 1,
        curl = lift * abs(t) ** 3
      if (!v) return [x + t * (w / 2 - hip), y + h + curl * 1.35, z]
      return [x + t * (w / 2), y + curl, z + (v * d) / 2]
    }
    for (let k = 0; k < n; k++)
      for (const v of [-1, 1])
        face(c, p(k, v), p(k + 1, v), p(k + 1, 0), p(k, 0), mat, (w * 0.3) / n, hypot(h, d / 2) * 0.42)
    for (const k of [0, n]) face(hip ? c : end, p(k, -1), p(k, 1), p(k, 0), null, hip ? mat : '', 1, d * 0.2)
  }
  function flag(c, x, y, z, h, w = 4.4, d = 2.6) {
    lathe(
      teak,
      x,
      y,
      z,
      [
        [0.17, 0],
        [0.08, h],
      ],
      6,
    )
    const list = Array.isArray(c) ? c : [c]
    for (let k = 0; k < list.length; k++) {
      const a = y + h - 0.3 - (d * k) / list.length,
        b = y + h - 0.3 - (d * (k + 1)) / list.length
      for (let j = 0; j < 3; j++) {
        const p = (q, h) => [x + (w * q) / 3, h - 0.16 * q, z + 0.34 * sin(q * 1.7)]
        face(list[k], p(j, a), p(j + 1, a), p(j + 1, b), p(j, b))
      }
    }
  }
  function steps(c, x, y, z, w, n, rise = 0.28, run = 0.46) {
    for (let k = 0; k < n; k++) box(c, x, y, z - (n - k) * run, w, rise * (k + 1), run * 1.04)
  }
  const turned = (x, y, z, t) => kit(m, ...at(x, y, z), turn + t)
  return {
    at,
    face,
    box,
    lathe,
    dome,
    onion,
    spike,
    rod,
    limb,
    arch,
    doorway,
    pane,
    merlons,
    gable,
    flag,
    steps,
    turned,
  }
}

// ——— Trees with a name ———
function crown(k, colour, x, y, z, r, h, seed) {
  const n = fine ? 9 : 6
  const wave = (j, v) => 1 + 0.16 * sin(j * 2.1 + seed) + 0.1 * cos(j * 3.7 + seed * 2 + v * 5)
  const levels = [
    [0.5, -0.42],
    [1, -0.06],
    [0.82, 0.5],
    [0.34, 0.93],
  ]
  const pt = (j, [a, b], v) => {
    const t = ((j % n) / n) * TAU
    return [
      x + r * a * wave(j % n, v) * cos(t),
      y + h * b * (1 + 0.1 * sin(j * 1.9 + seed)),
      z + r * a * wave(j % n, v) * sin(t),
    ]
  }
  for (let v = 1; v < levels.length; v++)
    for (let j = 0; j < n; j++)
      k.face(
        shade(colour, 0.98 + 0.27 * v + 0.1 * sin(j * 2.7 + seed)),
        pt(j, levels[v - 1], v - 1),
        pt(j + 1, levels[v - 1], v - 1),
        pt(j + 1, levels[v], v),
        pt(j, levels[v], v),
        '',
        1.1,
        0.9,
      )
  for (let j = 0; j < n; j++)
    k.face(shade(colour, 1.8), pt(j, levels[3], 3), pt(j + 1, levels[3], 3), [x, y + h * 1.03, z], null, '')
}
export function baobab(k, f) {
  const R = rng(floor(f.x * 31 + f.z * 7 + 4000))
  const bark = '#b9a18c'
  k.lathe(
    [shade(bark, 0.86), bark, shade(bark, 1.06), shade(bark, 1.02), shade(bark, 0.95)],
    0,
    -0.2,
    0,
    [
      [3.1, 0],
      [2.35, 1.1],
      [2.52, 3.3],
      [2.25, 5.4],
      [1.62, 7],
      [0.7, 7.9],
    ],
    fine ? 13 : 9,
    'wash',
  )
  const limbs = fine ? 9 : 6
  for (let j = 0; j < limbs; j++) {
    const a = (j / limbs) * TAU + R() * 0.5,
      reach = 3.4 + R() * 2.4,
      y = 6.2 + R() * 1.3
    const elbow = [cos(a) * reach * 0.62, y + 1.5 + R(), sin(a) * reach * 0.62],
      tip = [cos(a + 0.2) * reach * 1.25, y + 3.2 + R() * 1.7, sin(a + 0.2) * reach * 1.25]
    k.limb(bark, [cos(a) * 1.2, y - 0.6, sin(a) * 1.2], elbow, 0.68, 0.36)
    k.limb(shade(bark, 0.95), elbow, tip, 0.36, 0.11, 4)
    for (let n = 0; n < 2; n++)
      k.limb(
        shade(bark, 0.9),
        elbow,
        [elbow[0] + (R() - 0.5) * 3, elbow[1] + 1.8 + R(), elbow[2] + (R() - 0.5) * 3],
        0.2,
        0.05,
        3,
      )
    crown(k, j % 2 ? '#83934a' : '#738a43', tip[0], tip[1] + 0.3, tip[2], 1.5 + R() * 0.7, 0.9, j)
  }
}
// The leaves come from the port's own groves. See portArt.js.
function banyan(k, f) {
  const R = rng(floor(f.x * 17 + f.z * 5 + 9000))
  const bark = '#8d7a66'
  k.lathe(
    bark,
    0,
    -0.2,
    0,
    [
      [2.2, 0],
      [1.35, 1.2],
      [1.2, 3.2],
      [1.6, 5],
    ],
    9,
    'wash',
  )
  // The brick seat that people gather on.
  k.lathe(
    ['#c98d63', '#ecd6ad'],
    0,
    0,
    0,
    [
      [3.6, 0],
      [3.6, 0.62],
      [1.2, 0.64],
    ],
    fine ? 14 : 9,
    'wash',
  )
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * TAU + R() * 0.4,
      r = 3.4 + R() * 2.2,
      p = [cos(a) * r, 6 + R() * 1.4, sin(a) * r]
    k.limb(bark, [cos(a) * 0.8, 3.6, sin(a) * 0.8], p, 0.5, 0.22)
    for (let n = 0; n < (fine ? 3 : 1); n++) {
      const x = p[0] * (0.72 + 0.2 * n),
        z = p[2] * (0.72 + 0.2 * n) + R() * 0.5
      k.rod(shade(bark, 0.85), [x, 0.6 + 2.4 * R(), z], [x, 6, z], 0.045)
    }
  }
}

// ——— Mozambique Island ———
function jesuits(k, f) {
  const wash = '#d98a72',
    trim = white
  const { w, d } = f
  // The college wing, with its upper gallery over the garden.
  k.box(wash, w * 0.16, 0, d * 0.16, w * 0.62, 8.4, d * 0.5, 'wash')
  k.gable('#b2603f', w * 0.16, 8.4, d * 0.16, w * 0.62 + 1.4, d * 0.5 + 1.4, 3.1, { hip: 3.4 })
  k.box(trim, w * 0.16, 4.1, d * 0.16, w * 0.62 + 0.24, 0.32, d * 0.5 + 0.24)
  k.box(trim, w * 0.16, 8.1, d * 0.16, w * 0.62 + 0.4, 0.4, d * 0.5 + 0.4)
  const front = d * 0.16 - d * 0.25
  for (let j = 0; j < 6; j++) {
    const x = w * 0.16 - w * 0.26 + j * w * 0.104
    k.doorway(trim, x, 0.1, front - 0.02, 1.86, 3.3, '#54302a', false)
    k.doorway(trim, x, 4.9, front - 0.02, 1.3, 2.5, '#2f5c62', false)
  }
  // The church front: three bays, scrolls and a stepped gable.
  const x = -w * 0.3,
    z = -d * 0.28
  k.box(wash, x, 0, z + 11, 10.4, 11.4, 20, 'wash')
  k.gable('#b2603f', x, 11.4, z + 11, 20.6, 11.8, 3.6)
  k.box(white, x, 0, z, 12.6, 13.4, 1.4, 'wash')
  for (const s of [-1, 1]) {
    k.box(trim, x + s * 5.9, 0, z - 0.2, 0.92, 13.4, 1.5)
    k.box(trim, x + s * 2.4, 0, z - 0.2, 0.66, 13.4, 1.5)
    k.doorway(wash, x + s * 4.1, 0.1, z - 0.72, 1.3, 3.3, teak, false)
    k.doorway(wash, x + s * 4.1, 7.1, z - 0.72, 1.2, 2.9, '#2f5c62', false)
    // Scrolls ease the wide storey into the narrow one.
    k.face(
      white,
      [x + s * 6.3, 13.8, z - 0.7],
      [x + s * 3.3, 13.8, z - 0.7],
      [x + s * 3.3, 17, z - 0.7],
      null,
    )
    k.lathe(
      wash,
      x + s * 5.8,
      13.7,
      z,
      [
        [0.42, 0],
        [0.5, 0.7],
        [0.2, 1.2],
        [0, 2.3],
      ],
      8,
    )
  }
  k.box(wash, x, 6, z - 0.3, 13, 0.5, 1.7)
  k.box(wash, x, 13.4, z - 0.3, 13.4, 0.6, 1.9)
  k.doorway(wash, x, 0.1, z - 0.72, 2.6, 5, teak, false)
  k.doorway(wash, x, 7.1, z - 0.72, 1.8, 3.8, '#2f5c62', false)
  k.box(white, x, 14, z, 6.6, 3.4, 1.2, 'wash')
  k.lathe(
    dark,
    x,
    15.8,
    z - 0.66,
    [
      [0.9, 0],
      [0, 0.02],
    ],
    10,
  )
  k.gable(white, x, 17.4, z, 7.4, 1.4, 0.1)
  k.face(white, [x - 3.6, 17.4, z - 0.7], [x + 3.6, 17.4, z - 0.7], [x, 19.8, z - 0.7], null)
  k.box(teak, x, 19.7, z, 0.22, 2, 0.22)
  k.box(teak, x, 20.8, z, 1.2, 0.22, 0.22)
  // The bell tower is a mark for pilots.
  const tx = x + 9.2,
    tz = z + 4
  k.box(white, tx, 0, tz, 5.6, 19, 5.6, 'wash')
  for (const y of [7, 13, 18.6]) k.box(wash, tx, y, tz, 6.1, 0.42, 6.1)
  for (let t = 0; t < 4; t++) {
    const side = k.turned(tx, 0, tz, (t * PI) / 2)
    side.doorway(wash, 0, 14, -2.8, 1.8, 3.6, dark, false)
    side.pane('#2f5c62', 0, 8.6, -2.84, 0.8, 1.7)
    side.box(gilt, 0, 15.6, -2, 0.7, 0.9, 0.7)
    k.spike(
      white,
      tx + 2.7 * cos((t + 0.5) * PI * 0.5) * 1.35,
      19,
      tz + 2.7 * sin((t + 0.5) * PI * 0.5) * 1.35,
      0.9,
    )
  }
  k.lathe(
    ['#b2603f', '#c26c48', '#b2603f'],
    tx,
    19,
    tz,
    [
      [3.9, 0],
      [2.7, 1.7],
      [1.5, 2.6],
      [0, 6.4],
    ],
    4,
    'tile',
    PI / 4,
  )
  k.steps(bone, x, 0, z - 0.7, 8, 4)
}

// ——— Mombasa ———
function mandhry(k, f) {
  const { w, d } = f
  k.box(white, 0, 0, 3, w * 0.86, 5.2, d * 0.66, 'wash')
  k.box(bone, 0, 5.2, 3, w * 0.86 + 0.5, 0.36, d * 0.66 + 0.5)
  const z = 3 - d * 0.33
  k.merlons(white, -w * 0.42, z, w * 0.42, z, 5.5, 1.5, 0.8, 0.7, 0.4)
  for (let j = -2; j <= 2; j++) if (j) k.doorway(bone, j * 3.5, 0.2, z - 0.02, 1.35, 3.1, '#5c3222')
  // Coral steps and the cistern where feet are washed.
  k.steps(bone, 0, 0, z - 0.3, 4, 3)
  k.doorway(bone, 0, 0.8, z - 0.02, 1.9, 3.7, '#5c3222')
  k.box('#b9a78d', w * 0.35, 0, z - 3, 3.6, 0.9, 2.6, 'masonry')
  k.box('#3d7c7c', w * 0.35, 0.9, z - 3, 3, 0.03, 2)
  // The minaret tapers like a cone, with a waist under its cap.
  const x = -w * 0.33,
    v = z - 3.4
  k.lathe(
    [white, white, white, white, bone, white, white, white, bone, white, white],
    x,
    0,
    v,
    [
      [3.2, 0],
      [2.86, 5],
      [2.5, 10],
      [2.12, 15],
      [1.8, 19.4],
      [2.42, 20.1],
      [2.42, 21],
      [1.5, 21.1],
      [1.4, 23],
      [1.66, 23.3],
      [0.92, 24.9],
      [0, 26.8],
    ],
    fine ? 18 : 11,
    'wash',
  )
  for (let j = 0; j < 7; j++) {
    const a = -PI / 2 + j * 0.92,
      y = 3 + j * 2.4,
      r = 3.2 - (y / 19.4) * 1.36
    k.box(dark, x + cos(a) * r, y, v + sin(a) * r, 0.36, 1, 0.36)
  }
  k.spike(gilt, x, 26.4, v, 0.8)
}
function tombs(k) {
  const coral = '#e9decb'
  for (const [x, z, h, n] of [
    [-1.6, 0.6, 7.4, 8],
    [2.1, -0.7, 5.3, 4],
  ]) {
    k.box(shade(coral, 0.93), x, 0, z, 2.9, 1.5, 3.3, 'masonry')
    k.box(coral, x, 1.5, z, 3.2, 0.24, 3.6)
    for (const s of [-1, 1]) {
      k.box(coral, x + s * 1.3, 1.6, z - 1.5, 0.5, 1.4, 0.5, '', 0.2, 0.3)
      k.box(coral, x + s * 1.3, 1.6, z + 1.5, 0.5, 1.4, 0.5, '', 0.2, 0.3)
    }
    k.lathe(
      [coral, shade(coral, 1.05), bone, coral],
      x,
      1.6,
      z,
      [
        [0.72, 0],
        [0.6, h * 0.86],
        [0.84, h * 0.9],
        [0.84, h * 0.96],
        [0.3, h],
      ],
      n,
    )
    // A glazed bowl is set into the plaster near the top.
    k.box('#3b8a92', x, 1.6 + h * 0.72, z - 0.58, 0.5, 0.5, 0.18)
  }
}
function dhowyard(k, f) {
  const plank = '#b97b48',
    frame = '#7d4b2c'
  const L = f.d * 0.42,
    beam = 3
  const node = (t, v, s) => {
    const full = (1 - abs(t) ** 2.7) ** 0.8
    return [s * beam * full * v ** 0.55, 0.9 + 4.1 * v + 1.5 * t * t * v, t * L]
  }
  k.box(frame, 0, 0.5, 0, 0.36, 0.45, L * 1.9)
  for (let j = 0; j < 6; j++) k.box('#8e6a4a', 0, 0, (j - 2.5) * L * 0.36, 2.7, 0.52, 0.5)
  const ribs = fine ? 17 : 10
  for (let j = 0; j <= ribs; j++) {
    const t = (j / ribs) * 1.86 - 0.93
    for (const s of [-1, 1])
      for (let v = 0; v < 4; v++) k.rod(frame, node(t, v / 4, s), node(t, (v + 1) / 4, s), 0.12)
  }
  // Planking has reached the turn of the bilge on one side and the rail on the other.
  const n = fine ? 16 : 9
  for (const s of [-1, 1])
    for (let v = 0; v < (s > 0 ? 7 : 4); v++)
      for (let j = 0; j < n; j++) {
        if (s > 0 && v > 4 && j > n * (1.35 - v * 0.13)) continue
        const a = (j / n) * 1.9 - 0.95,
          b = ((j + 1) / n) * 1.9 - 0.95
        const out = (p) => [p[0] * 1.03, p[1], p[2]]
        k.face(
          shade(plank, 0.86 + 0.09 * ((v * 3 + j) % 4)),
          out(node(a, v / 8, s)),
          out(node(b, v / 8, s)),
          out(node(b, (v + 1) / 8, s)),
          out(node(a, (v + 1) / 8, s)),
          'teak',
          0.8,
          0.3,
        )
      }
  k.limb(frame, [0, 0.7, -L * 0.96], [0, 6.6, -L * 1.22], 0.24, 0.16)
  k.limb(frame, [0, 0.7, L * 0.96], [0, 7.2, L * 1.08], 0.24, 0.18)
  for (const s of [-1, 1])
    for (let j = -2; j <= 2; j++)
      k.rod(bamboo, [s * 4.6, 0, j * L * 0.36], [s * 2.6, 3.7, j * L * 0.35], 0.09)
  for (let j = 0; j < 7; j++)
    k.limb(
      j % 2 ? '#a26c44' : '#bd8753',
      [3.2, 0.3 + 0.44 * floor(j / 4), -L * 0.7 + (j % 4) * 0.5],
      [4.9, 0.3 + 0.44 * floor(j / 4), -L * 0.1 + (j % 4) * 0.5],
      0.24,
      0.2,
    )
}

// ——— Mocha ———
function shadhili(k, f) {
  const { w, d } = f,
    H = 7.6
  k.box(white, 0, 0, 2, w * 0.92, H, d * 0.76, 'wash')
  const z = 2 - d * 0.38
  k.box(bone, 0, H - 0.9, 2, w * 0.92 + 0.36, 0.3, d * 0.76 + 0.36)
  // Carved plaster runs under the roofline in a zigzag.
  const n = fine ? 22 : 11
  for (let j = 0; j < n; j++) {
    const a = -w * 0.46 + (j * w * 0.92) / n,
      b = a + (w * 0.92) / n
    k.face('#d9c39d', [a, H - 1.9, z - 0.04], [b, H - 1.9, z - 0.04], [(a + b) / 2, H - 1, z - 0.04], null)
    k.box(white, (a + b) / 2, H, z, 0.7, 1, 0.5, '', 0.14, 0.4)
  }
  for (let j = -3; j <= 3; j++) if (j) k.doorway(bone, j * 3.8, 0.1, z - 0.02, 1.5, 3.8, '#3b6a68')
  k.box(white, 0, 0, z - 0.9, 5.2, 8.6, 1.9, 'wash')
  k.doorway('#d9c39d', 0, 0.1, z - 1.87, 2.7, 6, teak)
  for (const x of [-9, 0, 9])
    for (const v of [-3.4, 5.2]) {
      const r = x || v < 0 ? 3 : 4.2
      k.lathe(
        bone,
        x,
        H,
        2 + v,
        [
          [r * 1.06, 0],
          [r, 0.9],
        ],
        fine ? 16 : 10,
      )
      k.dome(white, x, H + 0.9, 2 + v, r, r * 0.92)
      k.spike(gilt, x, H + 0.7 + r * 0.92, 2 + v, 0.55)
    }
  // The minaret: a square foot, an octagonal shaft, a balcony on corbels.
  const x = -w * 0.33,
    v = z - 1.6
  k.box(white, x, 0, v, 5.4, 11, 5.4, 'wash')
  k.box(bone, x, 11, v, 6, 0.5, 6)
  for (let t = 0; t < 4; t++) {
    const side = k.turned(x, 0, v, (t * PI) / 2)
    side.doorway('#d9c39d', 0, 6.4, -2.71, 1.7, 3.4, '#9b8a70')
  }
  k.lathe(
    [white, '#d9c39d', white, '#d9c39d', white, bone, white, bone],
    x,
    11.5,
    v,
    [
      [2.5, 0],
      [2.36, 6],
      [2.42, 6.6],
      [2.2, 7],
      [2.05, 13],
      [2.12, 13.5],
      [2.02, 14],
      [3.24, 16],
      [3.24, 17],
    ],
    8,
    'wash',
  )
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * TAU + PI / 8
    k.box(dark, x + 2.02 * cos(a), 19.4, v + 2.02 * sin(a), 0.4, 2, 0.4)
    k.box(white, x + 3 * cos(a), 28.5, v + 3 * sin(a), 0.3, 1.1, 0.3)
  }
  k.lathe(
    [bone, white, bone, white, white],
    x,
    28.4,
    v,
    [
      [3.1, 0],
      [1.7, 0.1],
      [1.56, 5.4],
      [1.95, 5.8],
      [1.5, 7],
      [0, 9.3],
    ],
    fine ? 14 : 9,
    'wash',
  )
  k.spike(gilt, x, 37.3, v, 1)
}
function seafort(k, f) {
  const r = f.w * 0.44,
    n = fine ? 22 : 13
  k.lathe(
    ['#e8d9bb', white, bone, white],
    0,
    -2,
    0,
    [
      [r * 1.12, 0],
      [r, 3],
      [r * 0.93, 9.4],
      [r, 9.8],
      [r, 11],
    ],
    n,
    'wash',
  )
  k.lathe(
    '#cdb086',
    0,
    8.6,
    0,
    [
      [r * 0.96, 0],
      [0, 0.05],
    ],
    n,
  )
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU
    if (j % 2 === 0) k.box(white, r * cos(a) * 0.96, 9, r * sin(a) * 0.96, 1.3, 1.2, 1.3)
    if (j % 4 === 1)
      k.limb(
        '#3a3433',
        [r * cos(a) * 0.7, 8.4, r * sin(a) * 0.7],
        [r * cos(a) * 1.14, 8.6, r * sin(a) * 1.14],
        0.36,
        0.26,
        7,
      )
  }
  k.lathe(
    [white, bone, white],
    0,
    8,
    1,
    [
      [r * 0.46, 0],
      [r * 0.4, 6.4],
      [r * 0.46, 6.7],
      [r * 0.46, 7.8],
    ],
    fine ? 14 : 9,
    'wash',
  )
  k.doorway(bone, 0, 1.4, -r * 0.98, 2, 3.4, teak)
  k.flag('#b23a2c', 0, 15, 1, 8, 4, 2.4)
}
export function townwall(k, f, plan) {
  const mud = plan.i === 6 ? '#cfa474' : '#e4d0a6'
  const { w, d } = f,
    h = 5.6
  k.box(mud, 0, 0, 0, w, h, d * 0.62, 'wash', w, d * 0.46)
  k.merlons(shade(mud, 1.08), -w / 2 + 0.8, 0, w / 2 - 0.8, 0, h, 1.9, 0.95, 1, 0.9)
  const towers = max(1, floor(w / 30))
  for (let j = 0; j <= towers; j++) {
    const x = -w / 2 + (w * j) / towers
    k.lathe(
      [mud, shade(mud, 1.1), shade(mud, 1.06)],
      x,
      0,
      0,
      [
        [d * 0.92, 0],
        [d * 0.74, h + 2.6],
        [d * 0.84, h + 2.8],
        [d * 0.84, h + 3.9],
      ],
      fine ? 13 : 8,
      'wash',
    )
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * TAU
      k.box(shade(mud, 1.1), x + d * 0.78 * cos(a), h + 3.8, d * 0.78 * sin(a), 0.9, 0.8, 0.9)
    }
  }
}

// ——— Muscat ———
// Bare rock breaks through the shore on both sides of the bay.
export function crag(k, r, l, h, seed, colour = '#c58f66') {
  const n = fine ? 26 : 15,
    levels = fine ? 8 : 5
  const node = (j, v) => {
    const t = ((j % n) / n) * TAU
    const jag =
      1 +
      0.13 * sin(t * 5 + seed + v * 2.2) +
      0.09 * cos(t * 9 - seed * 2 + v * 4) +
      0.07 * sin(t * 14 + v * 7 + seed)
    const lean = 1.2 - 0.36 * v ** 0.72
    return [
      r * lean * jag * cos(t),
      -5 + (h + 5) * v + (v && v < 1 ? 1.1 * sin(t * 7 + v * 9 + seed) : 0),
      l * lean * jag * sin(t),
    ]
  }
  for (let v = 0; v < levels; v++)
    for (let j = 0; j < n; j++) {
      const c = shade(colour, 1.05 + 0.4 * (v / levels) + 0.24 * sin(j * 2.6 + v * 1.7 + seed))
      const a = node(j, v / levels),
        b = node(j + 1, v / levels),
        d = node(j + 1, (v + 1) / levels),
        e = node(j, (v + 1) / levels)
      k.face(c, a, b, d, null, 'rock', 1, 1)
      k.face(shade(c, 0.93), a, d, e, null, 'rock', 1, 1)
    }
  for (let j = 0; j < n; j++) k.face(shade(colour, 1.05), node(j, 1), node(j + 1, 1), [0, h, 0], null, 'rock')
}
export function roundTower(k, c, x, y, z, r, h) {
  const n = fine ? 18 : 11
  k.lathe(
    [c, shade(c, 1.13), shade(c, 1.06)],
    x,
    y,
    z,
    [
      [r * 1.1, 0],
      [r * 0.92, h],
      [r, h + 0.4],
      [r, h + 1.6],
    ],
    n,
    'wash',
  )
  k.lathe(
    shade(c, 0.8),
    x,
    y + h + 0.3,
    z,
    [
      [r * 0.96, 0],
      [0, 0.04],
    ],
    n,
  )
  for (let j = 0; j < n; j += fine ? 1 : 2) {
    const a = (j / n) * TAU
    if (j % 2 === 0 || !fine)
      k.box(shade(c, 1.12), x + r * 0.92 * cos(a), y + h + 1.5, z + r * 0.92 * sin(a), 0.94, 1, 0.94)
    else if (j % 3 === 0)
      k.box(dark, x + r * 0.94 * cos(a), y + h * 0.66, z + r * 0.94 * sin(a), 0.46, 0.8, 0.46)
  }
}
export function headland(k, f) {
  const jalali = f.type === 'jalali',
    { w, d } = f,
    c = '#d9b481',
    y = jalali ? 15 : 18.5
  crag(k, w * 0.53, d * 0.52, y, jalali ? 2 : 5.4)
  const W = w * 0.33,
    D = d * 0.34
  // The curtain follows the rock and is nowhere square.
  const corners = jalali
    ? [
        [-W, -D * 0.7],
        [-W * 0.2, -D * 1.02],
        [W * 0.9, -D * 0.74],
        [W * 1.03, D * 0.56],
        [W * 0.1, D],
        [-W * 1.02, D * 0.7],
      ]
    : [
        [-W * 0.86, -D],
        [W * 0.5, -D * 0.95],
        [W * 1.05, -D * 0.1],
        [W * 0.62, D * 0.96],
        [-W * 0.7, D * 0.9],
        [-W * 1.08, D * 0.05],
      ]
  const h = 6.2
  corners.forEach((a, j) => {
    const b = corners[(j + 1) % corners.length]
    const len = hypot(b[0] - a[0], b[1] - a[1])
    k.face(
      c,
      [a[0] * 1.08, y - 2.4, a[1] * 1.08],
      [b[0] * 1.08, y - 2.4, b[1] * 1.08],
      [b[0], y + h, b[1]],
      [a[0], y + h, a[1]],
      'wash',
      len * 0.25,
      2.3,
    )
    k.face('#bd9566', [a[0], y + h - 0.9, a[1]], [b[0], y + h - 0.9, b[1]], [0, y + h - 0.9, 0], null)
    const n = floor(len / (fine ? 2 : 3.4))
    for (let q = 0; q < n; q++) {
      const t = (q + 0.5) / n
      k.box(shade(c, 1.1), a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t, 1, 1, 1)
    }
  })
  if (jalali) {
    roundTower(k, c, -W * 0.92, y - 2, -D * 0.6, 5.2, 13.2)
    roundTower(k, c, W * 0.92, y - 2, D * 0.44, 4.6, 10.6)
  } else {
    roundTower(k, c, W * 0.86, y - 2, -D * 0.2, 5.5, 14.8)
    k.box(c, -W * 0.7, y - 1, -D * 0.62, 9, 14.5, 9.4, 'wash', 8.4, 8.8)
    k.merlons(shade(c, 1.1), -W * 0.7 - 3.8, -D * 0.62 - 4, -W * 0.7 + 3.8, -D * 0.62 - 4, y + 13.5)
    k.merlons(shade(c, 1.1), -W * 0.7 - 3.8, -D * 0.62 + 4, -W * 0.7 + 3.8, -D * 0.62 + 4, y + 13.5)
  }
  k.box('#efd6a8', 0, y + h - 1, D * 0.24, W * 0.95, 5.4, D * 0.66, 'wash')
  for (let j = -1; j <= 1; j++)
    k.doorway(white, j * 3.4, y + h - 0.8, D * 0.24 - D * 0.33 - 0.03, 1.5, 3.4, teak)
  // A stair is cut into the side that faces the town.
  const s = jalali ? -1 : 1,
    n = fine ? 26 : 13
  for (let j = 0; j < n; j++) {
    const t = j / n
    const u = t < 0.5 ? t * 2 : 2 - t * 2
    k.box(
      '#e6caa0',
      s * w * (0.58 - 0.16 * t),
      t * y - 0.4,
      -d * 0.14 + u * d * 0.34,
      2.3,
      0.7,
      (d * 0.34 * 2.6) / n,
    )
  }
  k.flag('#f7f0e2', jalali ? -W * 0.92 : W * 0.86, y + 12, jalali ? -D * 0.6 : -D * 0.2, 10)
}
function gharesa(k, f) {
  const { w, d } = f
  k.box(white, 0, 0, 1, w * 0.6, 10.6, d * 0.84, 'wash')
  const z = 1 - d * 0.42
  // The gable that held the bells still stands. The cross has gone.
  k.box(white, 0, 10.6, z + 0.6, w * 0.6, 2.4, 1.2, 'wash')
  k.box(white, 0, 13, z + 0.6, w * 0.34, 3.4, 1.2, 'wash')
  for (const s of [-1, 1]) {
    k.arch(dark, s * 2, 13.3, z - 0.02, 1.6, 2.6, false)
    k.face(white, [s * w * 0.3, 13, z], [s * w * 0.17, 13, z], [s * w * 0.17, 15.8, z], null)
    k.box(bone, s * w * 0.29, 0, z - 0.15, 1.1, 13, 0.6)
    k.doorway('#caa06a', s * 4.6, 6.4, z - 0.04, 1.5, 2.9, '#5c4032', false)
  }
  k.box(bone, 0, 16.4, z + 0.6, w * 0.38, 0.4, 1.6)
  k.box(bone, 0, 10.4, z + 0.3, w * 0.62, 0.42, 1.6)
  k.doorway('#caa06a', 0, 0.1, z - 0.04, 3, 5.6, teak, false)
  k.box(shade('#d9b481', 0.92), 0, 10.6, 2, w * 0.58, 0.16, d * 0.78)
  // Lodgings for the governor's household lean against the nave.
  k.box('#f3e2be', w * 0.38, 0, 2, w * 0.24, 6.2, d * 0.7, 'wash')
  k.merlons(white, w * 0.27, 2 - d * 0.35, w * 0.49, 2 - d * 0.35, 6.2)
  for (let j = 0; j < 2; j++)
    k.doorway(white, w * (0.33 + 0.11 * j), 3.4, 2 - d * 0.35 - 0.03, 1.1, 1.9, '#4a2f25')
  k.flag('#b23a2c', 0, 16.4, z + 0.6, 7, 3.6, 2.2)
}

// ——— Surat ———
function sami(k, f) {
  const { w, d } = f,
    stone = '#e6b98c',
    pale = '#f8e6c6'
  const z = 1
  k.box(stone, 0, 0, z + 3, w * 0.9, 8.4, d * 0.46, 'masonry')
  const front = z + 3 - d * 0.23
  k.box(pale, 0, 7.5, z + 3, w * 0.9 + 0.8, 0.44, d * 0.46 + 0.8)
  k.merlons(pale, -w * 0.44, front, w * 0.44, front, 8.4, 1.15, 0.9, 0.7, 0.3)
  for (let j = -2; j <= 2; j++)
    k.doorway(pale, j * 4.6, 0.3, front - 0.03, j ? 2.5 : 3.1, j ? 5 : 6.2, '#4b2c26')
  for (const [x, r] of [
    [-7.6, 3.2],
    [0, 4.3],
    [7.6, 3.2],
  ]) {
    k.lathe(
      stone,
      x,
      8.2,
      z + 3.6,
      [
        [r * 0.98, 0],
        [r * 0.9, 1.5],
      ],
      fine ? 14 : 9,
    )
    k.onion(white, x, 9.7, z + 3.6, r)
  }
  // Carved minarets in stages, with a gallery at each break.
  for (const s of [-1, 1]) {
    const x = s * w * 0.42,
      v = front - 0.7
    let y = 0
    for (const [r, h] of [
      [1.7, 9.4],
      [1.42, 8],
      [1.2, 6.6],
    ]) {
      k.lathe(
        [stone, shade(stone, 1.12), stone],
        x,
        y,
        v,
        [
          [r * 1.08, 0],
          [r, h * 0.48],
          [r * 1.09, h * 0.52],
          [r * 0.94, h],
        ],
        fine ? 12 : 8,
        'masonry',
      )
      y += h
      k.lathe(
        [pale, pale, bone],
        x,
        y - 0.6,
        v,
        [
          [r, 0],
          [r * 1.62, 0.7],
          [r * 1.62, 1.35],
          [r * 0.7, 1.36],
        ],
        fine ? 12 : 8,
      )
    }
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * TAU
      k.rod(
        pale,
        [x + 0.95 * cos(a), y + 0.7, v + 0.95 * sin(a)],
        [x + 0.95 * cos(a), y + 2.7, v + 0.95 * sin(a)],
        0.12,
      )
    }
    k.onion(white, x, y + 2.6, v, 1.35, fine ? 12 : 8)
  }
  // Court and tank for washing.
  k.box('#ead2a5', 0, 0, -d * 0.24, w * 0.9, 0.3, d * 0.44, 'masonry')
  k.box(pale, 0, 0.3, -d * 0.24, 7, 0.5, 5)
  k.box('#3f8a8a', 0, 0.8, -d * 0.24, 6, 0.02, 4)
}
function oxinden(k, f) {
  const plaster = '#f4e6cd',
    warm = '#d9b48c'
  const tomb = (x, z, r, storeys, turn = 0) => {
    const q = k.turned(x, 0, z, turn)
    const h = r * 1.05
    let y = 0,
      s = r
    for (let n = 0; n < storeys; n++) {
      q.box(warm, 0, y, 0, s * 2.1, 0.5, s * 2.1)
      for (let t = 0; t < 4; t++) {
        const side = q.turned(0, y, 0, (t * PI) / 2)
        for (const e of [-1, 1]) {
          side.box(plaster, e * s * 0.88, 0.5, -s * 0.88, s * 0.34, h, s * 0.34, 'wash')
          side.box(warm, e * s * 0.88, 0.5 + h * 0.92, -s * 0.88, s * 0.42, h * 0.1, s * 0.42)
        }
        if (n === 0 || fine)
          for (const e of [-1, 0, 1])
            side.arch(e ? '#7d5847' : dark, e * s * 0.5, 0.5, -s * 0.8, s * 0.36, h * 0.8)
        side.box(plaster, 0, 0.5 + h * 0.84, -s * 0.84, s * 2, h * 0.18, 0.24)
      }
      y += h + 0.7
      q.box(plaster, 0, y - 0.24, 0, s * 2.24, 0.4, s * 2.24)
      s *= 0.76
    }
    q.lathe(
      plaster,
      0,
      y,
      0,
      [
        [s * 1.1, 0],
        [s * 1.05, s * 0.5],
      ],
      8,
    )
    q.dome(white, 0, y + s * 0.5, 0, s * 1.12, s * 1.05)
    q.spike(warm, 0, y + s * 1.5, 0, s * 0.3)
    if (storeys > 1)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) q.dome(white, a * r * 0.86, h + 1.1, b * r * 0.86, r * 0.24, r * 0.32, 8)
  }
  tomb(0, 2, 5.6, 2)
  tomb(-8.6, -6, 2.6, 1, 0.2)
  tomb(8.4, -6.4, 3, 1, -0.1)
  for (const [x, z, h] of [
    [-9, 5, 5],
    [9.4, 6, 6.4],
    [0, -9, 4.2],
  ]) {
    k.box(plaster, x, 0, z, 1.9, 1.1, 1.9, 'wash')
    k.box(plaster, x, 1.1, z, 1.2, h, 1.2, '', 0.16, 0.16)
  }
}
function shikhara(k, f) {
  const { d } = f,
    c = '#f3dcb3',
    band = '#c96f4a'
  k.box('#cfa273', 0, 0, 0, f.w * 0.8, 1.7, d * 0.9, 'masonry')
  k.steps('#e2c08d', 0, 0, -d * 0.45, 5, 6)
  // The hall, under a pyramid of shallow ledges.
  const z = -d * 0.2
  k.box(c, 0, 1.7, z, 10, 4.6, 9, 'wash')
  for (const s of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      k.lathe(
        band,
        s * 4.7,
        1.7,
        z + j * 3.8,
        [
          [0.5, 0],
          [0.34, 0.6],
          [0.34, 3.8],
          [0.6, 4.5],
        ],
        8,
      )
    }
  for (let j = 0; j < 5; j++) k.box(j % 2 ? c : band, 0, 6.3 + j * 0.62, z, 11 - j * 1.9, 0.62, 10 - j * 1.75)
  k.spike(gilt, 0, 9.3, z, 0.9)
  k.doorway(band, 0, 1.8, z - 4.55, 2, 3.4, teak, false)
  // The tower swells and draws in to a ribbed stone.
  const v = d * 0.2,
    n = fine ? 15 : 9,
    H = 21
  for (let j = 0; j < n; j++) {
    const t = j / n,
      r = 4.7 * (1 - t ** 2.1 * 0.68)
    const y = 1.7 + t * H
    k.box(shade(c, 0.9 + 0.13 * (j % 2)), 0, y, v, r * 2, (H / n) * 0.86, r * 2, 'wash')
    k.box(shade(c, 1.05), 0, y, v, r * 1.34, H / n, r * 2.26)
    k.box(shade(c, 1.05), 0, y, v, r * 2.26, H / n, r * 1.34)
    if (j % 3 === 2) k.box(band, 0, y + (H / n) * 0.8, v, r * 2.12, 0.16, r * 2.12)
  }
  k.lathe(
    ['#e2c08d', c],
    0,
    1.7 + H,
    v,
    [
      [1.3, 0],
      [2.3, 0.8],
      [1.2, 1.6],
    ],
    fine ? 14 : 9,
  )
  k.spike(gilt, 0, 3.2 + H, v, 1.5)
  k.flag('#d1452c', 1.3, 2 + H, v, 5.4, 3.8, 1.4)
}
function chabutro(k) {
  const wood = '#a9683d',
    trim = '#e6b365'
  k.lathe(
    ['#cba57a', '#e4c79b'],
    0,
    0,
    0,
    [
      [1.7, 0],
      [1.7, 0.7],
      [0.5, 0.72],
    ],
    8,
    'masonry',
  )
  k.lathe(
    [wood, trim, wood],
    0,
    0.7,
    0,
    [
      [0.4, 0],
      [0.3, 1.2],
      [0.3, 2.3],
      [1.6, 3.5],
    ],
    8,
  )
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * TAU,
      b = ((j + 1) / 8) * TAU
    k.rod(wood, [1.5 * cos(a), 4.2, 1.5 * sin(a)], [1.4 * cos(a), 6, 1.4 * sin(a)], 0.09)
    k.face(
      trim,
      [1.62 * cos(a), 4.2, 1.62 * sin(a)],
      [1.62 * cos(b), 4.2, 1.62 * sin(b)],
      [1.7 * cos(b), 4.85, 1.7 * sin(b)],
      [1.7 * cos(a), 4.85, 1.7 * sin(a)],
      'lattice',
      1,
      0.6,
    )
    k.rod(trim, [1.1 * cos(a), 1.9, 1.1 * sin(a)], [0.3 * cos(a), 1.4, 0.3 * sin(a)], 0.06)
  }
  k.lathe(
    ['#bb5a3c', '#cf7248'],
    0,
    6,
    0,
    [
      [2.1, 0],
      [1.2, 0.8],
      [0, 1.9],
    ],
    8,
    'tile',
  )
  k.spike(gilt, 0, 7.7, 0, 0.5)
  for (let j = 0; j < 5; j++)
    k.box(j % 2 ? '#8a90a0' : '#d9dbe0', 1.5 * cos(j * 1.4), 4.87, 1.5 * sin(j * 1.4), 0.16, 0.2, 0.3)
}

// ——— Madras ———
function gopuram(k, f) {
  const { w, d } = f,
    granite = '#cdb394',
    lime = '#f6e3bd'
  const hues = ['#d6664a', '#4f9b8d', '#e3a63f', '#c45a72', '#5c87a6']
  const front = -d * 0.5 + 5
  // The compound wall is striped red and white.
  const stripe = (ax, az, bx, bz) => {
    const L = hypot(bx - ax, bz - az),
      n = floor(L / (fine ? 1.3 : 2.6))
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n
      const along = abs(bx - ax) > abs(bz - az)
      k.box(
        j % 2 ? '#fbf1dc' : '#b8432f',
        ax + (bx - ax) * t,
        0,
        az + (bz - az) * t,
        along ? L / n : 0.8,
        4,
        along ? 0.8 : L / n,
      )
    }
  }
  const W = w * 0.47,
    back = d * 0.47
  stripe(-W, front, -7, front)
  stripe(7, front, W, front)
  stripe(-W, front, -W, back)
  stripe(W, front, W, back)
  stripe(-W, back, W, back)
  // Two storeys of granite carry the gate. Five of brick and plaster rise above.
  k.box(granite, 0, 0, front, 14, 6.2, 8, 'masonry', 13.4, 7.6)
  k.box(shade(granite, 1.12), 0, 6.2, front, 14.4, 0.6, 8.6)
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++)
      k.box(shade(granite, 1.1), s * (2.9 + j * 1.75), 0, front - 4.1, 0.42, 6.2, 0.5)
  k.doorway('#e2c79d', 0, 0, front - 4.03, 3.5, 5.6, dark, false)
  let y = 6.8,
    b = 12.4,
    l = 7
  for (let n = 0; n < 5; n++) {
    const h = 3.5 - n * 0.22
    k.box(shade(lime, 0.9), 0, y, front, b, h, l, 'wash', b * 0.93, l * 0.93)
    k.box(hues[n], 0, y + h - 0.1, front, b + 0.5, 0.36, l + 0.5)
    // Little shrines and guardians crowd every ledge.
    const cells = fine ? 7 : 5
    for (const s of [-1, 1])
      for (let j = 0; j < cells; j++) {
        const x = ((j - (cells - 1) / 2) * b * 0.92) / cells
        if (j === (cells - 1) / 2) {
          k.box(dark, x, y + 0.3, front + s * l * 0.49, 1.1, h * 0.62, 0.3)
          k.box(hues[(n + 3) % 5], x, y + h * 0.72, front + s * l * 0.5, 1.7, 0.34, 0.5)
          continue
        }
        const c = hues[(j + n) % 5]
        k.box(c, x, y + 0.25, front + s * l * 0.49, (b / cells) * 0.42, h * 0.55, 0.5)
        k.box(
          lime,
          x,
          y + 0.25 + h * 0.55,
          front + s * l * 0.49,
          (b / cells) * 0.62,
          h * 0.2,
          0.62,
          '',
          (b / cells) * 0.2,
          0.3,
        )
      }
    if (fine)
      for (const s of [-1, 1])
        for (let j = -1; j <= 1; j++)
          k.box(hues[(j + n + 6) % 5], s * b * 0.485, y + 0.25, front + j * l * 0.28, 0.5, h * 0.6, l * 0.13)
    y += h
    b *= 0.845
    l *= 0.845
  }
  // The barrel roof ends in lion-faced gables, with a row of brass pots.
  const r = l * 0.56,
    len = b * 0.98,
    n = fine ? 8 : 5
  for (let j = 0; j < n; j++) {
    const p = (q, x) => [x, y + r * 1.25 * sin((q / n) * PI), front + r * cos((q / n) * PI)]
    k.face(
      j % 2 ? '#4f9b8d' : '#5fae9e',
      p(j, -len / 2),
      p(j, len / 2),
      p(j + 1, len / 2),
      p(j + 1, -len / 2),
    )
    for (const s of [-1, 1])
      k.face(gilt, p(j, (s * len) / 2), p(j + 1, (s * len) / 2), [(s * len) / 2, y, front], null)
  }
  for (let j = -2; j <= 2; j++) k.spike(gilt, j * len * 0.21, y + r * 1.2, front, 0.95)
  // Inside: a pillared hall, the brass flagstaff and the shrine with its own tower.
  k.box(granite, 0, 0, d * 0.05, w * 0.56, 4.4, d * 0.3, 'masonry')
  for (let j = -3; j <= 3; j++)
    k.box(shade(granite, 1.14), j * w * 0.08, 0, d * 0.05 - d * 0.16, 0.6, 4.4, 0.6)
  k.lathe(
    [gilt, '#c98f2f'],
    0,
    0,
    -d * 0.18,
    [
      [0.7, 0],
      [0.24, 0.8],
      [0.2, 11],
      [0, 12],
    ],
    8,
  )
  for (let j = 0; j < 3; j++) k.box(gilt, 0.7, 9.4 + j * 0.6, -d * 0.18, 1.3, 0.1, 0.1)
  const v = d * 0.3
  k.box(lime, 0, 0, v, 8, 5, 8, 'wash')
  for (let j = 0; j < 3; j++)
    k.box(
      j % 2 ? hues[1] : lime,
      0,
      5 + j * 1.7,
      v,
      7.4 - j * 1.6,
      1.7,
      7.4 - j * 1.6,
      '',
      6.8 - j * 1.6,
      6.8 - j * 1.6,
    )
  k.dome('#d9a441', 0, 10.1, v, 2.2, 2.4, 10)
  k.spike(gilt, 0, 12.3, v, 0.9)
}
// St Mary's was begun in 1678 and finished in 1680. In 1679 it stands in scaffolding.
export function church1679(k) {
  const brick = '#c7795a'
  k.box(white, 0, 0, 4, 11, 7, 19, 'wash')
  k.box(brick, 0, 7, 4, 11, 2.4, 19, 'masonry')
  // Bombproof vaults: half of the roof is closed.
  const n = fine ? 9 : 6
  for (let j = 0; j < n; j++) {
    const p = (q, z) => [5.5 * cos((q / n) * PI), 9.4 + 3.4 * sin((q / n) * PI), z]
    k.face('#e9d3ad', p(j, 4), p(j, 13.5), p(j + 1, 13.5), p(j + 1, 4), 'wash')
    k.rod(teak, p(j, 0), p(j + 1, 0), 0.14)
    k.rod(teak, p(j, -3), p(j + 1, -3), 0.14)
  }
  for (const s of [-1, 1]) {
    const side = k.turned(0, 0, 4, (s * PI) / 2)
    for (let j = -2; j <= 2; j++) side.doorway('#d8bf97', j * 3.5, 1.6, -5.53, 1.5, 3.9, '#3a5358', false)
  }
  // The tower has reached the belfry.
  k.box(white, 0, 0, -8.2, 6.4, 9, 5.8, 'wash')
  k.box(brick, 0, 9, -8.2, 6.2, 5.6, 5.6, 'masonry')
  for (let j = 0; j < 5; j++)
    k.box(brick, -2.6 + j * 1.3, 14.6, -10.8, 1.1, 0.5 + ((j * 7) % 3) * 0.55, 0.6, 'masonry')
  k.doorway('#d8bf97', 0, 0.1, -11.13, 2.2, 4.4, teak, false)
  k.arch(dark, 0, 10, -11.05, 1.8, 3.2, false)
  // Bamboo lashed in lifts, with a ramp for the brick carriers.
  const X = 4.4,
    Z0 = -12.4,
    Z1 = -4.4
  const posts = []
  for (const x of [-X, -X / 3, X / 3, X]) posts.push([x, Z0], [x, Z1 + (abs(x) > 4 ? 0 : 99)])
  for (const z of [-9.7, -7]) for (const x of [-X, X]) posts.push([x, z])
  for (const [x, z] of posts) if (z < 20) k.rod(bamboo, [x, 0, z], [x + 0.1, 19.4 + sin(x * 3 + z), z], 0.1)
  for (let y = 3; y < 19; y += 3) {
    k.rod(bamboo, [-X - 0.6, y, Z0], [X + 0.6, y + 0.14, Z0], 0.075)
    for (const x of [-X, X]) k.rod(bamboo, [x, y, Z0 - 0.5], [x, y + 0.1, Z1 + 0.4], 0.075)
    if (fine) k.box('#b88d55', 0, y - 0.12, Z0 + 0.6, X * 2, 0.08, 1)
  }
  for (const s of [-1, 1]) k.rod(bamboo, [s * X, 0, Z0], [-s * X, 9, Z0 - 0.05], 0.075)
  k.face('#b88d55', [X + 0.4, 0, 10], [X + 2, 0, 10], [X + 2, 9.2, -4], [X + 0.4, 9.2, -4], 'teak', 1, 4)
  for (let j = 0; j < 6; j++)
    k.rod(bamboo, [X + 1.2, 0, 8 - j * 2.3], [X + 1.2, 1.3 + j * 1.5, 8 - j * 2.3], 0.09)
  for (let j = 0; j < 4; j++)
    k.box(brick, -7.6, j * 0.42, -5 + (j % 2) * 0.3, 2.4 - j * 0.3, 0.42, 1.8, 'masonry')
}

// ——— Aceh ———
export function tieredMosque(k, f) {
  const { w } = f,
    palm = '#5d4a3f',
    red = '#a8412e'
  const S = w * 0.6
  k.box('#d8c5a2', 0, 0, 0, S + 7, 0.9, S + 7, 'masonry')
  k.steps('#e6d6b6', 0, 0, -S / 2 - 3.5, 7, 3)
  // Carved posts carry the verandah.
  const n = fine ? 9 : 5
  for (let t = 0; t < 4; t++) {
    const side = k.turned(0, 0, 0, (t * PI) / 2)
    for (let j = 0; j < n; j++) {
      const x = (j / (n - 1) - 0.5) * (S + 5)
      side.lathe(
        [gilt, red, gilt],
        x,
        0.9,
        -S / 2 - 2.5,
        [
          [0.44, 0],
          [0.32, 0.6],
          [0.32, 5.6],
          [0.5, 6.3],
        ],
        7,
      )
    }
    side.box('#7a3a2a', 0, 0.9, -S / 2, S, 6, 0.3, 'teak')
    for (let j = -2; j <= 2; j++) side.doorway(gilt, j * S * 0.18, 1, -S / 2 - 0.16, 2, 4.4, '#33201d')
    if (fine) side.box(gilt, 0, 6.3, -S / 2 - 2.6, S + 6, 0.26, 0.2)
  }
  // Four roofs of black sugar-palm fibre, each lifted off the one below.
  let y = 6.9,
    r = S / 2 + 5.4
  for (let j = 0; j < 4; j++) {
    const top = j === 3 ? 0 : r * 0.6,
      h = j === 3 ? r * 1.36 : r * 0.44
    k.lathe(
      shade(palm, 0.92 + 0.1 * j),
      0,
      y,
      0,
      [
        [r * 1.42, 0],
        [((r * 0.62 + top) / 1.62) * 1.55, h * 0.4],
        [top * 1.42, h],
      ].filter((q, i) => i < 2 || top || q[0] === 0),
      4,
      'thatch',
      PI / 4,
    )
    k.lathe(
      gilt,
      0,
      y - 0.3,
      0,
      [
        [r * 1.42, 0],
        [r * 1.43, 0.34],
      ],
      4,
      '',
      PI / 4,
    )
    y += h
    if (top) {
      k.box(red, 0, y - 0.4, 0, top * 1.8, 2.3, top * 1.8)
      if (fine)
        for (let t = 0; t < 4; t++) {
          const side = k.turned(0, y, 0, (t * PI) / 2)
          for (let q = -3; q <= 3; q++) side.box(gilt, q * top * 0.24, 0, -top * 0.91, 0.24, 1.7, 0.12)
        }
      y += 1.7
      r = top * 1.24
    }
  }
  k.spike(gilt, 0, y - 0.4, 0, 2.4)
  // Gate and drum house in front of the prayer hall.
  k.box('#f0e0bd', 0, 0, -f.d * 0.48, 8, 5.6, 2, 'wash')
  k.doorway(red, 0, 0, -f.d * 0.48 - 1.03, 2.6, 4.4, dark)
  k.gable(palm, 0, 5.6, -f.d * 0.48, 9.6, 4, 2.3, { mat: 'thatch', lift: 0.9, end: red })
}
export function palace(k, f) {
  const { w, d } = f,
    palm = '#6a5344',
    red = '#a8412e'
  const front = -d * 0.48
  for (const s of [-1, 1]) {
    k.box('#e9d9b7', s * w * 0.27, 0, front, w * 0.42, 4, 1.4, 'wash')
    k.box('#c7a87c', s * w * 0.27, 4, front, w * 0.42, 0.4, 1.8)
    k.box('#e9d9b7', s * w * 0.48, 0, 0, 1.4, 4, d * 0.96, 'wash')
  }
  k.box('#e9d9b7', 0, 0, d * 0.48, w * 0.96, 4, 1.4, 'wash')
  k.box('#f4e6c6', 0, 0, front, 9, 7, 4, 'wash')
  k.doorway(red, 0, 0, front - 2.03, 3.4, 5.4, teak)
  k.gable(palm, 0, 7, front, 11, 6.4, 3, { mat: 'thatch', lift: 1.2, end: gilt })
  // Halls on posts, their gables carved and gilded.
  for (const [x, z, a, b, h] of [
    [0, d * 0.14, w * 0.42, 17, 6.4],
    [-w * 0.31, -d * 0.08, w * 0.19, 11, 4.4],
    [w * 0.31, -d * 0.08, w * 0.19, 11, 4.4],
  ]) {
    for (let j = 0; j < 5; j++)
      for (const s of [-1, 1])
        k.lathe(
          red,
          x + (j / 4 - 0.5) * a * 0.92,
          0,
          z + s * b * 0.42,
          [
            [0.4, 0],
            [0.3, 2.2 + h],
          ],
          6,
        )
    k.box('#8a4d33', x, 2, z, a, 0.4, b, 'teak')
    k.box('#9c5a3a', x, 2.4, z, a * 0.9, h * 0.62, b * 0.78, 'teak')
    k.gable(palm, x, 2.2 + h, z, a + 3, b + 3.4, b * 0.5, { mat: 'thatch', lift: 1.3, end: gilt })
    if (fine)
      k.gable(shade(palm, 1.14), x, 2.2 + h + b * 0.28, z, a * 0.62, b * 0.62, b * 0.42, {
        mat: 'thatch',
        lift: 0.9,
        end: red,
      })
  }
}
// A white mountain in the sultan's garden, tiered like an open flower.
function gunongan(k, f) {
  const petals = 10
  let y = 0,
    r = f.w * 0.42
  k.lathe(
    ['#e7dcc6', '#f3ead8'],
    0,
    -0.3,
    0,
    [
      [r * 1.22, 0],
      [r * 1.2, 0.9],
      [r, 0.92],
    ],
    fine ? 20 : 12,
  )
  for (let j = 0; j < 3; j++) {
    const h = [5.4, 4.6, 3.8][j],
      n = petals * (fine ? 4 : 2)
    const lobe = (q, v) => {
      const t = (q / n) * TAU
      const R = r * (1 + 0.085 * abs(cos((t * petals) / 2)) - 0.12 * v)
      return [R * cos(t), y + h * v, R * sin(t)]
    }
    for (let q = 0; q < n; q++) {
      const c = shade(white, 0.9 + 0.1 * abs(cos((q / n) * petals * PI)))
      k.face(c, lobe(q, 0), lobe(q + 1, 0), lobe(q + 1, 1), lobe(q, 1), 'wash', 0.4, h * 0.28)
      k.face(shade(white, 0.92), lobe(q, 1), lobe(q + 1, 1), [0, y + h, 0], null)
    }
    // Leaf-shaped crests stand round each terrace.
    for (let q = 0; q < petals; q++) {
      const t = (q / petals) * TAU,
        R = r * 0.93,
        a = 0.23
      const p = (e, up) => [R * cos(t + e), y + h + up, R * sin(t + e)]
      k.face(white, p(-a, 0), p(a, 0), p(a * 0.86, 1.3), p(-a * 0.86, 1.3))
      k.face(white, p(-a * 0.86, 1.3), p(a * 0.86, 1.3), p(0, 3), null)
      k.box('#dccfb6', r * 0.985 * cos(t), y + h * 0.3, r * 0.985 * sin(t), 0.7, h * 0.4, 0.7, '', 0.2, 0.2)
    }
    y += h
    r *= 0.64
  }
  k.lathe(
    [white, '#efe2c8', white, white, gilt],
    0,
    y,
    0,
    [
      [1.5, 0],
      [0.8, 1.2],
      [1.4, 1.9],
      [0.7, 2.7],
      [0.9, 3.3],
      [0, 5.4],
    ],
    10,
  )
  const door = k.turned(0, 0, 0, 0)
  door.doorway('#d8c7a5', 0, 0.6, -f.w * 0.42 * 1.09, 1.5, 3, dark)
}

// ——— Melaka ———
function santiago(k, f) {
  const c = '#b78f6e',
    pale = '#e8d3b0',
    { w, d } = f
  k.box(c, 0, 0, 0, w * 0.62, 9.4, d * 0.8, 'masonry')
  k.box(pale, 0, 9.4, 0, w * 0.66, 0.6, d * 0.88)
  const z = -d * 0.4
  for (const s of [-1, 1]) {
    k.box(pale, s * 4.9, 0, z - 0.3, 0.9, 9, 0.8)
    k.box(pale, s * 2.9, 0, z - 0.3, 0.7, 9, 0.8)
    k.lathe(
      [c, pale, c],
      s * w * 0.42,
      0,
      0,
      [
        [d * 0.42, 0],
        [d * 0.36, 7],
        [d * 0.4, 7.3],
        [d * 0.4, 8.6],
      ],
      fine ? 12 : 8,
      'masonry',
    )
    k.limb('#3a3433', [s * w * 0.42, 8, 0], [s * w * 0.42, 8.3, -d * 0.62], 0.4, 0.28, 7)
    k.lathe(
      pale,
      s * 5,
      10,
      z + 1,
      [
        [0.7, 0],
        [0.5, 0.8],
        [0.62, 1.4],
        [0, 2.6],
      ],
      8,
    )
  }
  k.doorway(pale, 0, 0, z - 0.04, 3.8, 6.4, dark, false)
  // The Company's arms over the arch, with soldiers in relief.
  k.box(pale, 0, 10, z + 1, 6.4, 3.2, 1.2, '', 3.6, 1.2)
  k.lathe(
    '#d9bd8e',
    0,
    11.4,
    z + 0.36,
    [
      [1, 0],
      [0, 0.02],
    ],
    10,
  )
  k.box('#8d2f27', 0, 10.8, z + 0.34, 1.3, 1.5, 0.1)
  for (const s of [-1, 1]) k.box('#d9bd8e', s * 1.7, 10.2, z + 0.3, 0.6, 2, 0.2)
  k.flag(['#b03a2e', '#f8efdc', '#33507a'], 0, 13, z + 1, 7, 4.2, 2.6)
}
function chenghoon(k, f) {
  const { w, d } = f,
    red = '#b5362a',
    green = '#3d8a72',
    tile = '#c08a4a'
  k.box('#cbb596', 0, 0, 0, w * 0.96, 0.6, d * 0.96, 'masonry')
  // Swallowtail ridges, thick with coloured shards.
  const hall = (x, z, a, b, h, lift) => {
    k.box('#f7ead2', x, 0.6, z, a, h, b, 'wash')
    k.gable(tile, x, 0.6 + h, z, a + 2.6, b + 4, b * 0.42, { lift, end: red })
    const n = fine ? 14 : 8
    for (let j = 0; j < n; j++) {
      const t = (j / n) * 2 - 1,
        q = ((j + 1) / n) * 2 - 1
      const p = (t, up) => [x + t * (a / 2 + 1.5), 0.6 + h + b * 0.42 + lift * 1.35 * abs(t) ** 3 + up, z]
      k.face([green, red, gilt, '#3f6fa0'][j % 4], p(t, -0.1), p(q, -0.1), p(q, 0.75), p(t, 0.75))
    }
    for (const s of [-1, 1]) {
      const u = x + s * (a / 2 + 1.5),
        y = 0.6 + h + b * 0.42 + lift * 1.35
      k.face(red, [u, y, z], [u, y + 0.8, z], [u + s * 1.7, y + 2, z], null)
      k.box(green, x + s * a * 0.16, 0.6 + h + b * 0.42 + 0.7, z, 1.7, 0.7, 0.24, '', 0.5, 0.24)
      k.box(gilt, x + s * a * 0.25, 0.6 + h + b * 0.42 + 1, z, 0.7, 0.7, 0.24)
    }
    const front = z - b / 2
    for (let j = -2; j <= 2; j++) {
      if (j)
        k.lathe(
          [gilt, red, gilt],
          x + j * a * 0.2,
          0.6,
          front - 1.5,
          [
            [0.42, 0],
            [0.32, 0.4],
            [0.32, h - 0.5],
            [0.44, h],
          ],
          8,
        )
    }
    k.box(green, x, 0.6 + h - 0.8, front - 1.5, a * 0.94, 0.5, 0.34)
    k.box(gilt, x, 0.6 + h - 1.8, front - 0.1, 3.2, 0.9, 0.16)
    for (const s of [-1, 0, 1])
      k.box(s ? '#8c2c23' : '#5b1f1b', x + s * a * 0.28, 0.6, front - 0.06, s ? 2 : 2.8, h * 0.62, 0.12)
  }
  hall(0, d * 0.2, w * 0.62, 9.6, 5.4, 1.5)
  hall(0, -d * 0.3, w * 0.42, 4, 4.2, 1.2)
  for (const s of [-1, 1]) {
    const side = k.turned(s * w * 0.4, 0, d * 0.06, (s * PI) / 2)
    side.box('#f7ead2', 0, 0.6, 0, d * 0.66, 3.8, 4, 'wash')
    side.gable(tile, 0, 4.4, 0, d * 0.7, 5.6, 1.7, { lift: 0.7, end: '#f7ead2' })
    // Two tall red masts stand before the gate.
    k.lathe(
      [red, red, gilt],
      s * w * 0.3,
      0,
      -d * 0.45,
      [
        [0.34, 0],
        [0.26, 9],
        [0.18, 16],
        [0, 17],
      ],
      7,
    )
    k.box(gilt, s * w * 0.3, 12, -d * 0.45, 1.5, 0.5, 1.5)
    // Stone lions.
    k.box('#b9b3a6', s * 3.2, 0.6, -d * 0.42, 1, 0.8, 1.2)
    k.box('#c9c3b6', s * 3.2, 1.4, -d * 0.42, 0.7, 1, 0.8)
    k.box('#d6d0c3', s * 3.2, 2.2, -d * 0.42 - 0.3, 0.72, 0.7, 0.66)
  }
  k.lathe(
    ['#8a6a3a', gilt, '#8a6a3a'],
    0,
    0.6,
    -d * 0.1,
    [
      [0.7, 0],
      [1.1, 0.9],
      [0.9, 1.5],
      [1.1, 1.7],
    ],
    10,
  )
}

// ——— Batavia ———
function kruiskerk(k, f) {
  const r = min(f.w, f.d) * 0.46,
    wall = '#f7ecd8',
    brick = '#b7654a'
  k.lathe(
    [brick, wall, wall, brick],
    0,
    0,
    0,
    [
      [r * 1.03, 0],
      [r * 1.02, 1.3],
      [r, 6.4],
      [r, 11.4],
      [r * 1.05, 12],
    ],
    8,
    'wash',
    PI / 8,
  )
  for (let t = 0; t < 8; t++) {
    const side = k.turned(0, 0, 0, (t * PI) / 4),
      z = -r * 0.925
    side.doorway(brick, 0, t ? 3 : 0.2, z - 0.05, t ? 2.5 : 3.2, t ? 7 : 6.4, t ? '#54777c' : teak, false)
    if (t && fine) {
      side.box(wall, 0, 3.2, z - 0.16, 0.16, 6.4, 0.08)
      for (let j = 0; j < 3; j++) side.box(wall, 0, 4.6 + j * 1.5, z - 0.16, 2.4, 0.13, 0.08)
    }
    const a = PI / 8 + (t * PI) / 4
    k.box(brick, r * 1.01 * cos(a), 0, r * 1.01 * sin(a), 1.1, 11.6, 1.1, 'masonry')
  }
  const tile = '#c5613f'
  k.lathe(
    [tile, shade(tile, 1.06), shade(tile, 0.96)],
    0,
    12,
    0,
    [
      [r * 1.14, 0],
      [r * 0.82, 2.6],
      [r * 0.5, 5.8],
      [r * 0.24, 8],
    ],
    8,
    'tile',
    PI / 8,
  )
  // An open lantern with a bell and a weathercock.
  k.lathe(
    wall,
    0,
    19.6,
    0,
    [
      [r * 0.27, 0],
      [r * 0.27, 1.2],
    ],
    8,
    '',
    PI / 8,
  )
  for (let t = 0; t < 8; t++) {
    const a = PI / 8 + (t * PI) / 4
    k.box(wall, r * 0.23 * cos(a), 20.8, r * 0.23 * sin(a), 0.42, 3.4, 0.42)
  }
  k.lathe(
    gilt,
    0,
    21.6,
    0,
    [
      [0.9, 0],
      [0.7, 0.6],
      [0.3, 1.3],
      [0, 1.5],
    ],
    8,
  )
  k.lathe(
    ['#5a6f73', '#6d8488', '#5a6f73', '#7b9296'],
    0,
    24,
    0,
    [
      [r * 0.31, 0],
      [r * 0.3, 0.7],
      [r * 0.16, 2.4],
      [r * 0.07, 3.3],
      [0, 7],
    ],
    8,
    '',
    PI / 8,
  )
  k.box(gilt, 0.5, 30.4, 0, 1.6, 0.8, 0.1)
}
export function stadhuis(k, f) {
  const { w, d } = f,
    wall = '#f7ecd8',
    brick = '#b7654a',
    W = w * 0.86,
    D = d * 0.5
  k.box(wall, 0, 0, 2, W, 10.4, D, 'wash')
  k.box(brick, 0, 0, 2, W + 0.3, 1.1, D + 0.3, 'masonry')
  k.box(brick, 0, 5.4, 2, W + 0.3, 0.4, D + 0.3)
  k.box('#eedcb9', 0, 10.4, 2, W + 1, 0.5, D + 1)
  k.gable('#bf5c3c', 0, 10.9, 2, W + 1.6, D + 1.8, 5.2, { hip: 5 })
  const z = 2 - D / 2
  const n = fine ? 11 : 7
  for (let j = 0; j < n; j++) {
    const x = (j / (n - 1) - 0.5) * W * 0.92
    if (abs(x) < 5) continue
    k.box('#3f6b62', x, 1.7, z - 0.05, 1.7, 2.9, 0.14)
    k.box('#3f6b62', x, 6.5, z - 0.05, 1.7, 2.7, 0.14)
    k.box(wall, x, 1.7, z - 0.12, 0.13, 2.9, 0.1)
    k.box(wall, x, 6.5, z - 0.12, 0.13, 2.7, 0.1)
  }
  // The middle bay steps forward under a pediment, with a double stair.
  k.box(wall, 0, 0, z - 0.8, 10.6, 11.6, 2, 'wash')
  for (const s of [-1, 1]) {
    for (const q of [2.2, 4.9]) k.box(brick, s * q, 1.8, z - 1.9, 0.7, 9.4, 0.4)
    for (let j = 0; j < 6; j++) k.box('#cdb59a', s * (3 + j * 0.62), 0, z - 3.2, 0.64, 1.8 - j * 0.3, 2.4)
  }
  k.box('#cdb59a', 0, 0, z - 3.2, 5.4, 1.8, 2.4, 'masonry')
  k.doorway(brick, 0, 1.8, z - 1.83, 2.4, 4.4, teak, false)
  k.face('#eedcb9', [-5.8, 11.6, z - 1.9], [5.8, 11.6, z - 1.9], [0, 15.2, z - 1.9], null)
  k.gable('#bf5c3c', 0, 11.6, z + 1, 0.1, 0.1, 0.1)
  for (const s of [-1, 1])
    k.face(
      '#bf5c3c',
      [s * 6, 11.5, z - 2.2],
      [0, 15.3, z - 2.2],
      [0, 15.3, z + 5],
      [s * 6, 11.5, z + 5],
      'tile',
      1,
      1.6,
    )
  // The clock tower rises from the ridge.
  k.box(wall, 0, 13, 2, 5, 8, 5, 'wash')
  k.box(brick, 0, 21, 2, 5.8, 0.5, 5.8)
  k.lathe(
    '#f3d27a',
    0,
    17.6,
    -0.55,
    [
      [1.2, 0],
      [0, 0.02],
    ],
    12,
  )
  k.turned(0, 0, 2, 0).box(gilt, 0, 16.6, -2.56, 1.9, 1.9, 0.1)
  k.lathe(
    [wall, '#5a6f73', '#6d8488', '#5a6f73'],
    0,
    21.5,
    2,
    [
      [2, 0],
      [2, 3.6],
      [2.6, 3.9],
      [1.3, 6],
      [0, 11],
    ],
    8,
    '',
    PI / 8,
  )
  for (let t = 0; t < 8; t++)
    k.box(dark, 2 * cos((t * PI) / 4), 22.2, 2 + 2 * sin((t * PI) / 4), 0.6, 2.2, 0.6)
}
// Dutch lifting bridges over the canals: a beam, two chains and a frame.
export function drawbridge(m, b) {
  const along = b.d > b.w
  const k = kit(m, b.x, 1.34, b.z, along ? 0 : PI / 2)
  const width = (along ? b.w : b.d) * 0.5 - 0.1,
    length = (along ? b.d : b.w) * 0.5
  const white = '#f3e9d6'
  for (const s of [-1, 1]) {
    k.box(white, s * width, 0, 0.9, 0.36, 6, 0.36)
    k.rod(teak, [s * width, 6, length * 0.86], [s * width, 6.8, -length * 0.62], 0.17)
    k.rod('#4a3c36', [s * width, 6.75, -length * 0.6], [s * width, 0.2, -length * 0.62], 0.045)
    k.box('#4a3c36', s * width, 5.3, length * 0.84, 0.7, 0.9, 1)
  }
  k.box(white, 0, 5.7, 0.9, width * 2 + 0.5, 0.36, 0.36)
  k.box(teak, 0, 5.9, length * 0.84, width * 2, 0.24, 0.24)
}

// ——— Skylines beyond the streets ———
export function volcano(k, colour) {
  const n = fine ? 28 : 16,
    levels = 7
  const node = (j, v) => {
    const t = ((j % n) / n) * TAU
    const r = 150 * (1 - v) ** 1.5 + 13
    return [
      r * (1 + 0.07 * sin(t * 7 + v * 4)) * cos(t),
      -4 + 118 * v - (v === 1 ? 5 * (1 + sin(t * 2)) : 0),
      r * 0.55 * sin(t),
    ]
  }
  for (let v = 0; v < levels; v++)
    for (let j = 0; j < n; j++)
      k.face(
        shade(v > 4 ? '#8d8a86' : colour, 0.78 + 0.07 * v + 0.07 * sin(j * 2.3)),
        node(j, v / levels),
        node(j + 1, v / levels),
        node(j + 1, (v + 1) / levels),
        node(j, (v + 1) / levels),
        v > 4 ? 'rock' : 'grass',
      )
}
export function watchtower(k, x, z, h, seed) {
  const q = k.turned(x, 0, z, seed)
  crag(q, 15, 13, h, seed)
  roundTower(q, '#d9b481', 0, h - 1, 0, 3.4, 7.4)
}

// The customs house: arcades round a court, with coffee drying on the roof.
function customs(k, f) {
  const { w, d } = f,
    H = 8.2,
    t = 7.4,
    lime = '#fff3dd'
  k.box('#dcc39a', 0, 0, 0, w, 0.2, d, 'masonry')
  for (const s of [-1, 1]) {
    k.box(lime, 0, 0, s * (d / 2 - t / 2), w, H, t, 'wash')
    k.box(lime, s * (w / 2 - t / 2), 0, 0, t, H, d - t * 2, 'wash')
    k.box('#d9b888', 0, H, s * (d / 2 - t / 2), w - 0.8, 0.14, t - 0.8)
    k.box('#d9b888', s * (w / 2 - t / 2), H, 0, t - 0.8, 0.14, d - t * 2 + 1)
  }
  const n = fine ? 7 : 5
  for (let q = 0; q < 4; q++) {
    const long = q % 2 === 0,
      side = k.turned(0, 0, 0, (q * PI) / 2),
      L = long ? w : d,
      z = -(long ? d : w) / 2
    side.merlons('#fff8ea', -L / 2 + 0.6, z + 0.3, L / 2 - 0.6, z + 0.3, H, 1.9, 0.85, 0.8, 0.45)
    side.box('#e0c59a', 0, 4.1, z, L + 0.2, 0.26, 0.3)
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) / n - 0.5) * L * 0.94
      if (q || abs(x) > 3) side.doorway('#e0c59a', x, 0.1, z - 0.03, 2.5, 3.5, '#4b352b')
      side.doorway('#e0c59a', x, 5, z - 0.03, 1.4, 2.4, '#3d7a78')
    }
  }
  // The weighing gate, with the governor's room above.
  const z = -d / 2
  k.box(lime, 0, 0, z - 0.6, 7.4, 11, 3, 'wash')
  k.doorway('#c98a5a', 0, 0, z - 2.12, 3.6, 5.6, teak)
  k.box('#7a4a30', 0, 6.6, z - 2.5, 4.2, 2.8, 0.9, 'panels')
  k.box('#5b3222', 0, 9.4, z - 2.5, 4.7, 0.2, 1.3)
  k.merlons('#fff8ea', -3.4, z - 1.9, 3.4, z - 1.9, 11, 1.3, 0.9, 0.7, 0.4)
  k.dome(white, 0, 11, z - 0.4, 2.2, 2)
  k.flag('#b23a2c', 5, 8.2, z + 1, 7.5, 4, 2.4)
  // Coffee in the husk, spread and heaped.
  for (let j = 0; j < 5; j++) {
    k.box('#d6b06a', -w * 0.38 + j * w * 0.19, H + 0.14, d / 2 - t / 2, 5, 0.06, 4.6, 'cane')
    k.lathe(
      j % 2 ? '#6d3522' : '#93422b',
      -w * 0.38 + j * w * 0.19,
      H + 0.2,
      d / 2 - t / 2,
      [
        [1.7, 0],
        [0, 0.6],
      ],
      8,
    )
  }
  for (let j = 0; j < 8; j++)
    k.lathe(
      '#cda56a',
      -5 + (j % 4) * 3.2,
      0.2,
      -3 + floor(j / 4) * 5,
      [
        [0.6, 0],
        [0.74, 0.7],
        [0.3, 1.1],
      ],
      7,
      'canvas',
    )
}
// The gate under the pass, where the road leaves for the interior.
function gate(k, f) {
  const c = '#dcb585'
  for (const s of [-1, 1]) roundTower(k, c, s * 9.6, 0, 0, 4.6, 9.4)
  k.box(c, 0, 0, 0, 15, 8.6, 5.4, 'wash')
  k.merlons(shade(c, 1.1), -6.6, -2.4, 6.6, -2.4, 8.6, 1.5)
  k.merlons(shade(c, 1.1), -6.6, 2.4, 6.6, 2.4, 8.6, 1.5)
  for (const t of [0, PI]) {
    const side = k.turned(0, 0, 0, t)
    side.doorway('#f3dcb2', 0, 0, -2.74, 4.6, 6.6, '#5a3625')
    for (let j = 0; j < 12; j++)
      side.box(gilt, -1.6 + (j % 4) * 1.06, 0.8 + floor(j / 4) * 1.3, -2.92, 0.2, 0.2, 0.08)
    side.pane('#6b4a35', 0, 7.2, -2.76, 0.7, 0.8)
  }
  k.flag('#b23a2c', 9.6, 10, 0, 7)
}

const artists = {
  customs,
  gate,
  baobab,
  banyan,
  jesuits,
  mandhry,
  tombs,
  dhowyard,
  shadhili,
  seafort,
  townwall,
  gharesa,
  sami,
  oxinden,
  shikhara,
  chabutro,
  gopuram,
  gunongan,
  santiago,
  chenghoon,
  kruiskerk,
  jalali: headland,
  mirani: headland,
  mosque: tieredMosque,
  palace,
  council: stadhuis,
}
export function landmarkArt(m, plan, f) {
  const draw = artists[f.type]
  if (!draw) return false
  draw(kit(m, f.x, 1.34, f.z), f, plan)
  return true
}
