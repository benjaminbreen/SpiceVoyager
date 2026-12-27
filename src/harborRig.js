import { box, cloth, cyl, group, handheld, lathe, oval, rod } from './mesh.js'

const { sin, cos, PI } = Math
const cord = '#b2804c',
  pale = '#ffe7b2',
  spar = '#854728',
  tar = '#3b2320'
const line = (g, a, b, r = 0.015, c = cord) => rod(g, c, a, b, r, r, 4)
const face = [
  [0, 1, 2],
  [1, 3, 2],
]
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

// The prahu carries a canted mat between two spars. A short standing
// edge on the cutter gives the forward end of the sail a different cut.
export function tenderRig(g, type, i, L, B, trim) {
  const tanja = type === 'prahu',
    square = type === 'pinnace'
  const z = L * (tanja ? 0.18 : 0.29)
  const head = [0, square ? 4.37 : 4.02, z]
  const a = square
    ? [-1.98, 3.87, z + 0.24]
    : tanja
      ? [-0.78, 2.87, 2.37]
      : [-0.3, i === 5 || i === 6 ? 1.92 : 1.26, L * 0.86]
  const b = square ? [1.98, 3.87, z - 0.23] : tanja ? [1.42, 4.94, -2.22] : [0.69, 4.87, -2.14]
  const d = square ? [-2.13, 1.31, z + 0.37] : tanja ? [-0.56, 0.97, 1.83] : [-0.28, 0.91, L * 0.81]
  const c = square ? [2.12, 1.25, z + 0.05] : tanja ? [1.69, 2.52, -2.63] : [1.52, 1.48, -1.89]
  const mat = tanja ? ['#d7a454', '#e6bd77', '#ce954d'][i - 9] : '#f5dcae'
  const color = tanja ? ['#912f20', '#1b5457', '#75382d'][i - 9] : trim
  rod(g, spar, [0, 0.14, z - 0.25], head, 0.078, 0.048, 7)
  const middle = blend(a, b, tanja ? 0.39 : 0.35)
  line(g, head, middle, 0.024, tar)
  line(g, head, [0, 0.94, L], 0.016, tar)
  for (const s of [-1, 1]) {
    const foot = [B * 0.92 * s, 0.5, 0]
    if (tanja) rod(g, spar, foot, head, 0.04, 0.026, 5)
    else line(g, foot, head, 0.017, tar)
    line(g, blend(foot, head, 0.02), blend(foot, head, 0.13), 0.024, cord)
  }
  rod(g, spar, a, b, 0.051, 0.038, 6)
  line(g, c, [B * 0.68, 0.61, -L * 0.68], 0.021)
  line(g, d, [-B * 0.49, 0.56, L * 0.73], 0.018)
  if (tanja) rod(g, spar, d, c, 0.042, 0.038, 6)
  else line(g, d, c, 0.018)
  // Form panels across the whole sail. Both spars and both corners stay pinned.
  const at = (u, v) => {
    const p = blend(blend(a, b, u), blend(d, c, u), v)
    const billow = sin(v * PI) * (0.13 + 0.44 * sin(u * PI))
    p[square ? 2 : 0] += billow
    p[1] -= (tanja ? 0 : 0.155) * sin(u * PI) * v * v
    return p
  }
  const widths = [0, 0.042, 0.163, 0.335, 0.5, 0.676, 0.84, 0.96, 1]
  for (let j = 0; j < 8; j++) {
    const u = widths[j],
      v = widths[j + 1]
    const dye = j === 0 || j === 7 ? color : j === 1 || j === 6 ? pale : mat
    const n = handheld ? 4 : 8
    for (let k = 0; k < n; k++) {
      const r = k / n,
        t = (k + 1) / n
      cloth(g, dye, [at(u, r), at(v, r), at(u, t), at(v, t)], face)
    }
  }
  if (tanja)
    for (const u of [0.163, 0.5, 0.84]) {
      for (let k = 0; k < 4; k++) line(g, at(u, k * 0.25), at(u, (k + 1) * 0.25), 0.009, '#9d6432')
    }
  for (const u of [0, 0.34, 0.68, 1]) {
    const p = blend(a, b, u)
    line(g, blend(p, a, 0.023), blend(p, b, 0.023), 0.054, cord)
  }
}

// A barrel roof of bent hoops or an open awning keeps spray off the cargo.
function cargoCover(g, L, B, band, arch) {
  const span = L * 0.3,
    mid = L * 0.516
  const at = (u, v) => [
    B * 0.88 * (arch ? sin((u * PI) / 2) : u),
    0.59 + (arch ? 0.96 * cos((u * PI) / 2) : 0.91 - 0.21 * u * u),
    mid + span * v,
  ]
  for (let n = 0; n < 8; n++) {
    const a = n * 0.25 - 1,
      b = a + 0.25
    for (let k = 0; k < 3; k++) {
      const v = k * 0.667 - 1,
        w = v + 0.667
      cloth(g, k === 1 ? band : arch ? '#d39a50' : pale, [at(a, v), at(b, v), at(a, w), at(b, w)], face)
    }
    for (const v of [-1, 1]) line(g, at(a, v), at(b, v), 0.028, tar)
  }
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const p = at(u, v)
      line(g, [p[0] * 0.78, 0.17, p[2]], p, 0.043, spar)
      line(g, [p[0] * 0.78, 0.22, p[2]], at(u * 0.56, v), 0.014, cord)
    }
}

function jar(g, x, z) {
  lathe(
    g,
    '#af502b',
    x,
    0.19,
    z,
    [
      [0.104, 0],
      [0.193, 0.209],
      [0.178, 0.35],
      [0.087, 0.428],
      [0.095, 0.476],
      [0, 0.476],
    ],
    8,
  )
  cyl(g, pale, x, 0.608, z, 0.117, 0.126, 0.031, 8)
  cyl(g, '#743c22', x, 0.686, z, 0.11, 0.086, 0.05, 7)
}

// Cargo stays forward of the rowing seat. Keep the gunwale clear for boarding.
export function localGear(g, type, i, L, B, band) {
  if (type === 'lighter' || type === 'barge') {
    cargoCover(g, L, B, band, [2, 3, 5, 7, 9, 10, 11].includes(i))
    return
  }
  if (type === 'surf') {
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const z = [-1.81, -0.28, 0.62][j]
        const handle = [s * 0.38, 0.84, z - 0.15],
          tip = [s * 1.26, 0.11, z + 0.72]
        rod(g, spar, handle, tip, 0.027, 0.04, 5)
        const blade = box(g, '#cf8d45', ...blend(handle, tip, 0.9), 0.176, 0.031, 0.352)
        blade.rotation.set(0.68, s * 0.81, 0, 'YXZ')
      }
  } else if (i === 6 || i === 4) {
    for (const z of [0.54, 1]) for (const s of [-1, 1]) jar(g, s * B * 0.33, z)
  } else if (type === 'outrigger' || type === 'canoe') {
    // A shallow basket with a coiled hauling line and a stone sinker.
    const basket = group(g, 0, 0.206, 0.732)
    lathe(
      basket,
      '#ca8741',
      0,
      0,
      0,
      [
        [0.176, 0],
        [0.263, 0.29],
        [0.246, 0.299],
        [0.169, 0.053],
        [0, 0.053],
      ],
      10,
    )
    for (const h of [0.207, 0.268]) cyl(basket, cord, 0, h, 0, 0.225, 0.23, 0.053, 10)
    for (let k = 0; k < 3; k++)
      oval(basket, '#726956', 0.083 * cos(2.1 * k), 0.292, 0.086 * sin(2.1 * k), 0.092, 0.109, 0.076, true)
  } else if (type === 'yawl') {
    for (const s of [-1, 1]) {
      cyl(g, '#ad7241', 0.26 * s, 0.503, L * 0.39, 0.217, 0.238, 0.618, 9)
      for (const h of [0.286, 0.678]) cyl(g, tar, 0.26 * s, h, L * 0.39, 0.239, 0.239, 0.045, 9)
    }
  }
}

// Retain the lines which distinguish a rig from land, long after deck
// fittings disappear. The dimensions of each ship come from its live hull.
export function horizonRig(g, h) {
  let forward = [0, h.railY(h.fore * 0.83), h.fore * 0.83]
  for (const mast of h.masts) {
    const [y, z] = mast.head,
      head = [0, y, z]
    line(g, forward, head, 0.032, tar)
    forward = head
    for (const s of [-1, 1]) {
      const stern = mast.foot - 0.91
      line(g, [s * h.half(stern, h.rail), h.railY(stern), stern], head, 0.033, tar)
    }
    if (mast.square) {
      const [w, at] = mast.square
      for (const [r, level] of [
        [w, at],
        [mast.top[1], mast.top[0]],
      ])
        line(g, [-r - 0.43, level, z + 0.26], [r + 0.43, level, z + 0.26], 0.078, tar)
      cyl(g, spar, 0, at + 0.45, z, 0.61, 0.39, 0.26, 6)
      if (mast === h.masts[0]) line(g, [0, 0.88, h.fore * 0.55], [0, 3.72, h.fore + 3.54], 0.125, spar)
    } else if (mast.junk) {
      const [low, high, fore, aft, n] = mast.junk
      for (let k = 0; k <= n; k++) {
        const r = k / n
        const p = blend([0.34, high - 1.1, z + fore * 0.9], [0.3, low, z + fore], r)
        const q = blend([0.72, high, z - aft * 0.72], [1.05, low + 0.35, z - aft], r)
        p[2] += 0.21
        q[2] -= 0.21
        p[0] += 0.12 * sin(PI * r)
        q[0] += 0.12 * sin(PI * r)
        line(g, p, q, k === 0 ? 0.086 : 0.054, '#593621')
      }
    } else if (mast.yard) {
      const anchor = Math.max(h.aft + 0.53, mast.clew[2] - 0.47)
      line(g, mast.clew, [h.half(anchor, h.rail), h.railY(anchor), anchor], 0.032, cord)
      line(g, head, blend(...mast.yard, 0.48), 0.042, tar)
    }
  }
  if (h.oars)
    for (let j = 0; j < h.oars; j++) {
      const z = -4.6 + j * 1.02,
        y = h.railY(z)
      for (const s of [-1, 1])
        line(g, [s * 0.5, y + 0.34, z + 0.35], [s * (h.half(z, y) + 3), -0.12, z - 0.85], 0.074, spar)
    }
  if (h.type === 'barge') {
    for (const z of [-3.56, -2.02, -0.48, 1.06, 2.37]) {
      let p = [-1.64, 0.8, z]
      for (let k = 1; k <= 5; k++) {
        const q = [-1.64 * cos((k * PI) / 5), 0.8 + 1.74 * sin((k * PI) / 5), z]
        line(g, p, q, 0.047, tar)
        p = q
      }
    }
  }
}
