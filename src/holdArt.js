// The player's own ship with her near side cut away. The Cargo page shows it,
// and so does a leak on a passage. Every lot aboard stands in its own space in
// the hold, packed the way that good was packed.
import * as T from 'three'
import { ownerKind } from './cargoMarks.js'
import { tieLabel } from './parcelLabel.js'
import { handheld, bake, box, cloth, cyl, group, lathe, oval, path, ring, rod, surface } from './mesh.js'
import { parcel } from './portGoods.js'
import { capacityOf, draft } from './hold.js'
import { carried } from './consignments.js'
import { daylight, hourOf } from './daylight.js'
import { rng } from './world.js'
import { shape } from './hulls.js'
import { buildShip, yardGear } from './shipModel.js'
import { fitGear, sunk } from './shipyard.js'
import { dyes } from './passage.js'
import { leakArt } from './leakArt.js'
const { sin, cos, PI, min, max, abs, sqrt, exp } = Math

// How each good is packed: the package, its colour, and what shows in an open one.
// The order is that of goods.js.
export const packing = [
  ['chest', '#f6efe2', 'bead'],
  ['coil', '#b98a4e', 0.05],
  ['bale', '#b4513c', 'rosette'],
  ['jar', '#7c3b2c'],
  ['cake', '#2b3570'],
  ['bale', '#f1e6cb', 'linen'],
  ['basket', '#f5ead6', 'shell'],
  ['sack', '#2f2725', 'grain'],
  ['bale', '#3d64a0', 'ajrak'],
  ['tusk', '#f2e3c3'],
  ['coil', '#8d683f', 0.085],
  ['pole', '#7a4c33', 0.062],
  ['basket', '#e0a13a', 'lump'],
  ['sack', '#a3a06b', 'grain'],
  ['basket', '#93492a', 'lump'],
  ['basket', '#f3e2b2', 'lump'],
  ['basket', '#6a2f1b', 'nut'],
  ['bale', '#f6eedb', 'canvas'],
  ['basket', '#97291f', 'lump'],
  ['bale', '#cf4a36', 'rosette'],
  ['bale', '#2f4b8a', 'linen'],
  ['sack', '#3d2d24', 'grain'],
  ['basket', '#cf9f69', 'lump'],
  ['ingot', '#aab4b6'],
  ['pole', '#ddb76f', 0.026],
  ['sack', '#875231', 'nut'],
  ['cone', '#f4e9d0'],
  ['quill', '#c07a40', 0.04],
  ['sack', '#b06c40', 'nut'],
  ['chest', '#e0ad42', 'ball'],
  ['sack', '#93b56f', 'pod'],
  ['sack', '#d0a970', 'root'],
  ['chest', '#cb351f', 'thread'],
  ['basket', '#64843f', 'leaf'],
  ['quill', '#33201a', 0.032],
  ['chest', '#c4bbaa', 'lump'],
  ['basket', '#63331f', 'lump'],
  ['jar', '#39322c'],
  ['chest', '#d23a2d', 'coral'],
  ['chest', '#8b161c', 'lump'],
  ['jar', '#4a352a'],
  ['flask', '#6b3d27'],
  ['jar', '#7fa7a0'],
  ['basket', '#c39343', 'root'],
  ['chest', '#442518', 'ball'],
  ['basket', '#7a4c27', 'leaf'],
  ['steel', '#565e65'],
  ['pole', '#e0b983', 0.075],
  ['chest', '#f4f9f8', 'lump'],
  ['pole', '#44291c', 0.07],
  ['basket', '#97503a', 'root'],
  ['china', '#f3f7f8'],
  ['sack', '#85472a', 'pod'],
  ['sack', '#5a3120', 'clove'],
  ['basket', '#c93e29', 'thread'],
  ['chest', '#46553c', 'leaf'],
]
const jute = '#d3ae78',
  cord = '#ecd0a0',
  dark = '#2b1a16'

// ── What shows in an open package ──
const pieces = {
  grain: [80, 0.028, (g, c, x, y, z) => oval(g, c, x, y, z, 0.027, 0.024, 0.026, true)],
  nut: [44, 0.045, (g, c, x, y, z) => oval(g, c, x, y, z, 0.044, 0.036, 0.034, true)],
  bead: [70, 0.03, (g, c, x, y, z) => oval(g, surface('glaze', c), x, y, z, 0.024)],
  ball: [15, 0.085, (g, c, x, y, z) => oval(g, surface('glaze', c), x, y, z, 0.078)],
  shell: [15, 0.09, (g, c, x, y, z, r) => shell(g, c, x, y, z, r)],
  lump: [40, 0.055, (g, c, x, y, z, r) => oval(g, c, x, y, z, 0.034 + 0.034 * r(), 0.045, 0.05, true)],
  pod: [48, 0.04, (g, c, x, y, z, r) => stick(g, c, x, y, z, r, 0.045, 0.02)],
  clove: [58, 0.034, (g, c, x, y, z, r) => stick(g, c, x, y, z, r, 0.045, 0.011)],
  thread: [70, 0.04, (g, c, x, y, z, r) => stick(g, c, x, y, z, r, 0.075, 0.011)],
  root: [26, 0.06, (g, c, x, y, z, r) => stick(g, c, x, y, z, r, 0.075, 0.03)],
  leaf: [36, 0.05, (g, c, x, y, z, r) => box(g, c, x, y, z, 0.11, 0.013, 0.055, r() * 6)],
  coral: [13, 0.08, (g, c, x, y, z, r) => coral(g, c, x, y, z, r)],
}
function stick(g, c, x, y, z, r, long, thick) {
  const a = r() * PI * 2,
    tip = (r() - 0.5) * 0.7
  const d = [cos(a) * long, tip * long, sin(a) * long]
  rod(g, c, [x - d[0], y - d[1], z - d[2]], [x + d[0], y + d[1], z + d[2]], thick, thick * 0.8, 5)
}
function shell(g, c, x, y, z, r) {
  const a = r() * PI * 2
  oval(g, surface('glaze', c), x, y, z, 0.085, 0.066, 0.066)
  rod(g, '#e3a78c', [x, y, z], [x + cos(a) * 0.15, y + 0.02, z + sin(a) * 0.15], 0.05, 0.008, 7)
}
function coral(g, c, x, y, z, r) {
  const grow = (p, a, tilt, long, thick, left) => {
    const q = [
      p[0] + cos(a) * sin(tilt) * long,
      p[1] + cos(tilt) * long,
      p[2] + sin(a) * sin(tilt) * long * 0.7,
    ]
    rod(g, c, p, q, thick, thick * 0.72, 5)
    if (left)
      for (const s of [-1, 1])
        grow(q, a + s * 0.5 + r(), tilt * 0.6 + s * (0.3 + 0.3 * r()), long * 0.74, thick * 0.7, left - 1)
  }
  grow([x, y - 0.05, z], r() * 6, 0.35, 0.12, 0.022, 2)
}
// A heap, rounded on top, that fills a mouth of these half-widths.
function heap(g, kind, color, y, w, d, r, square = false) {
  const [n, rise, put] = pieces[kind],
    c = new T.Color(color)
  if (square) box(g, dark, 0, y - 0.02, 0, w * 2, 0.02, d * 2)
  else cyl(g, dark, 0, y - 0.02, 0, w, w, 0.02)
  const many = Math.round(n * (handheld ? 0.55 : 1))
  for (let j = 0; j < many; j++) {
    const f = sqrt((j + 0.5) / many),
      a = j * 2.39996
    let u = f * cos(a),
      v = f * sin(a)
    // The same spiral, pushed out toward the corners of a square mouth.
    if (square) {
      const k = 1 / max(abs(cos(a)), abs(sin(a)))
      u *= min(k, 1.32) * 0.94
      v *= min(k, 1.32) * 0.94
    }
    const shade =
      '#' +
      c
        .clone()
        .multiplyScalar(0.78 + 0.13 * Math.floor(r() * 4))
        .getHexString()
    put(g, shade, u * w * 0.95, y + (1 - f * f) * rise * 2.4 + 0.01, v * d * 0.95, r)
  }
}

// An opened packet in a sea chest uses the same goods as the manifest.
export function packet(g, key) {
  const [form, dye, fill] = packing[key] ?? packing[0]
  const r = rng(107 + key)
  if (form === 'pole' || form === 'quill') {
    for (let j = 0; j < 12; j++) {
      const z = ((j % 5) - 2) * 0.073,
        y = Math.floor(j / 5) * 0.068
      rod(g, dye, [-0.29, y, z], [0.28 + r() * 0.07, y, z], 0.037, 0.031)
      if (form === 'quill') rod(g, dark, [-0.293, y, z], [-0.287, y, z], 0.021)
    }
  } else heap(g, fill, dye, 0, 0.29, 0.21, r, true)
}

// ── The packages, each standing on the floor at its own middle ──
const sackShape = [
  [0, 0],
  [0.2, 0],
  [0.262, 0.045],
  [0.3, 0.18],
  [0.31, 0.34],
  [0.283, 0.46],
  [0.18, 0.535],
  [0.082, 0.575],
  [0.076, 0.6],
  [0.13, 0.655],
  [0.1, 0.665],
  [0, 0.61],
]
const openSack = [
  [0, 0],
  [0.2, 0],
  [0.262, 0.045],
  [0.3, 0.18],
  [0.308, 0.38],
  [0.294, 0.5],
  [0.31, 0.54],
  [0.352, 0.53],
  [0.356, 0.575],
  [0.31, 0.6],
  [0.268, 0.575],
]
const at = (g, x, y, z, turn = 0) => {
  const p = group(g, x, y, z)
  p.rotation.y = turn
  return p
}
const round = handheld ? 10 : 18
const packs = {
  sack(g, c, open, r, fill) {
    lathe(g, surface('canvas', jute, 3, 1.4), 0, 0, 0, open ? openSack : sackShape, round)
    if (open) heap(g, fill, c, 0.53, 0.28, 0.28, r)
    else cyl(g, cord, 0, 0.588, 0, 0.088, 0.088, 0.035, 9)
  },
  basket(g, c, open, r, fill) {
    const cane = surface('wicker', '#d9a864', 3, 1)
    const shape = [
      [0, 0],
      [0.23, 0],
      [0.29, 0.12],
      [0.325, 0.3],
      [0.31, 0.38],
    ]
    lathe(g, cane, 0, 0, 0, shape, round)
    for (const [y, q] of [
      [0.02, 0.235],
      [0.385, 0.315],
    ])
      ring(g, '#a87440', 0, y, 0, q, 0.022).rotation.x = PI / 2
    if (open) return heap(g, fill, c, 0.36, 0.295, 0.295, r)
    lathe(
      g,
      cane,
      0,
      0.38,
      0,
      [
        [0.33, 0],
        [0.32, 0.05],
        [0.2, 0.13],
        [0.05, 0.16],
        [0, 0.16],
      ],
      round,
    )
    for (const a of [0, PI / 2])
      path(
        g,
        cord,
        Array.from({ length: 9 }, (_, j) => {
          const u = -1 + j / 4
          return [cos(a) * u * 0.345, 0.4 + 0.155 * sqrt(max(0, 1 - u * u)), sin(a) * u * 0.345]
        }),
        0.012,
      )
  },
  chest(g, c, open, r, fill) {
    const wood = surface('teak', '#b9764a', 1, 1),
      strap = surface('brass', '#b98a4a')
    const h = 0.38
    box(g, wood, 0, 0.03, 0, 0.7, 0.06, 0.5)
    for (const s of [-1, 1]) {
      box(g, wood, 0, h / 2, s * 0.24, 0.7, h, 0.03)
      box(g, wood, s * 0.335, h / 2, 0, 0.03, h, 0.5)
      box(g, strap, s * 0.24, h / 2, 0.258, 0.045, h, 0.008)
    }
    if (open) {
      heap(g, fill, c, h - 0.07, 0.31, 0.22, r, true)
      const lid = group(g, 0, h, -0.25)
      lid.rotation.x = -1.92
      box(lid, wood, 0, 0.02, 0.25, 0.72, 0.04, 0.52)
      for (const s of [-1, 1]) box(lid, strap, s * 0.24, 0.045, 0.25, 0.045, 0.008, 0.52)
    } else {
      box(g, wood, 0, h + 0.03, 0, 0.72, 0.06, 0.52)
      for (const s of [-1, 1]) box(g, strap, s * 0.24, h + 0.063, 0, 0.045, 0.008, 0.53)
      box(g, strap, 0, h - 0.02, 0.262, 0.09, 0.11, 0.012)
    }
  },
  bale(g, c, open, r, weave) {
    const wrap = surface('canvas', '#cfa871', 2, 2),
      stuff = surface(weave, c, 1.6, 1.6)
    if (open) {
      // Folded lengths on a bed of the wrapper, the top one turned back.
      box(g, wrap, 0, 0.09, 0, 0.72, 0.18, 0.5)
      for (let j = 0; j < 5; j++) {
        const y = 0.215 + j * 0.068
        box(g, j % 2 ? surface(weave, '#f6ecd6', 1.6, 1.6) : stuff, 0.012 * (j % 3), y, 0, 0.62, 0.06, 0.43)
        rod(g, j % 2 ? '#f6ecd6' : c, [-0.31, y, 0.215], [0.31, y, 0.215], 0.03, 0.03, 7)
      }
      cloth(
        g,
        stuff,
        [
          [-0.31, 0.525, -0.1],
          [0.31, 0.525, -0.1],
          [0.33, 0.53, 0.24],
          [-0.29, 0.53, 0.24],
          [0.35, 0.22, 0.32],
          [-0.26, 0.17, 0.33],
        ],
        [
          [0, 1, 2, 0, 2, 3],
          [3, 2, 4, 3, 4, 5],
        ],
      )
      return
    }
    box(g, wrap, 0, 0.215, 0, 0.72, 0.42, 0.5)
    for (const u of [-0.22, 0, 0.22])
      for (const [y, d, h] of [
        [0.215, 0.254, 0.43],
        [0.215, -0.254, 0.43],
      ])
        box(g, cord, u, y, d, 0.022, h, 0.014)
    for (const u of [-0.22, 0, 0.22]) box(g, cord, u, 0.43, 0, 0.022, 0.014, 0.52)
    for (const s of [-1, 1]) box(g, cord, s * 0.364, 0.215, 0, 0.012, 0.43, 0.022)
    box(g, c, 0.11, 0.24, 0.262, 0.12, 0.12, 0.006, 0).rotation.z = 0.79
  },
  jar(g, c, open) {
    const clay = surface('glaze', c)
    lathe(
      g,
      clay,
      0,
      0,
      0,
      [
        [0, 0],
        [0.13, 0],
        [0.17, 0.04],
        [0.255, 0.24],
        [0.262, 0.36],
        [0.21, 0.5],
        [0.115, 0.57],
        [0.105, 0.63],
        [0.135, 0.65],
        [0.1, 0.66],
      ],
      round,
    )
    for (const s of [-1, 1])
      path(
        g,
        clay,
        [
          [s * 0.1, 0.61, 0],
          [s * 0.2, 0.62, 0],
          [s * 0.225, 0.53, 0],
          [s * 0.2, 0.47, 0],
        ],
        0.02,
      )
    if (open) cyl(g, '#d8b483', 0, 0.68, 0, 0.062, 0.075, 0.07, 10)
    else {
      oval(g, surface('linen', '#ead9b4'), 0, 0.665, 0, 0.13, 0.055, 0.13)
      cyl(g, cord, 0, 0.635, 0, 0.125, 0.125, 0.026, 12)
    }
    for (const y of [0.29, 0.33]) cyl(g, cord, 0, y, 0, 0.264, 0.264, 0.014, round)
  },
  flask(g, c, open) {
    const hide = surface('glaze', c)
    lathe(
      g,
      hide,
      0,
      0,
      0,
      [
        [0, 0],
        [0.13, 0.01],
        [0.2, 0.1],
        [0.2, 0.22],
        [0.12, 0.34],
        [0.05, 0.39],
        [0.055, 0.45],
        [0, 0.45],
      ],
      round,
    )
    cyl(g, cord, 0, 0.4, 0, 0.06, 0.06, 0.03, 9)
    if (open) {
      cyl(g, surface('brass', '#c89a55'), 0.27, 0.02, 0.16, 0.13, 0.1, 0.05, 16)
      oval(g, surface('brass', '#dfe8ec'), 0.27, 0.048, 0.16, 0.1, 0.018, 0.1)
    }
  },
}

// ── How the packages of one lot are piled ──
const piles = {
  // Two behind, one on top of them, and an open one in front.
  tall: [
    [-0.29, 0, -0.26, 0.1],
    [0.29, 0, -0.24, -0.14],
    [0, 0.5, -0.27, 0.3],
    [-0.02, 0, 0.27, 0.2, true],
  ],
  square: [
    [-0.02, 0, -0.27, 0.03],
    [0.03, 0.44, -0.28, -0.07],
    [0.03, 0, 0.27, -0.05, true],
  ],
  round: [
    [-0.32, 0, -0.28, 0.4],
    [0.32, 0, -0.27, 1],
    [0, 0.5, -0.29, 0.2],
    [0.06, 0, 0.29, 0, true],
  ],
  standing: [
    [-0.31, 0, -0.27, 0.2],
    [0.29, 0, -0.31, 0.7],
    [-0.16, 0, 0.27, 0.4],
    [0.36, 0, 0.24, 0.1, true],
  ],
}
const pileOf = { sack: 'tall', basket: 'round', chest: 'square', bale: 'square', jar: 'standing' }
function long(g, c, thick, r) {
  // Poles, billets, canes or quills, lashed in three bundles.
  const bark = surface('teak', c, 0.6, 1),
    per = thick > 0.05 ? 7 : 19,
    fat = thick * (per > 7 ? 4.3 : 2.75)
  const spots = [
    [-fat * 1.02, fat, 0.02],
    [fat * 1.02, fat, -0.03],
    [0, fat * 2.68, 0],
  ]
  for (const [x, y, skew] of spots) {
    const b = at(g, x, y, 0, skew)
    for (let j = 0; j < per; j++) {
      const f = j ? (j < 7 ? 1 : 2) : 0,
        a = f === 1 ? (j * PI) / 3 : (j * PI) / 6
      const out = thick * 1.93 * f,
        l = 0.52 + 0.05 * (r() - 0.5)
      const [u, v] = [cos(a) * out, sin(a) * out]
      rod(b, j % 3 ? bark : c, [u, v, -l], [u, v, l], thick, thick * 0.94, 7)
      if (thick > 0.05)
        cyl(b, '#f0cf9d', u, v, l + 0.002, thick * 0.8, thick * 0.8, 0.006, 9).rotation.x = PI / 2
    }
    for (const z of [-0.3, 0.3]) ring(b, cord, 0, 0, z, fat * 0.97, 0.014)
  }
}
const loose = {
  pole: (g, c, r, thick) => long(g, c, thick, r),
  quill: (g, c, r, thick) => long(g, c, thick, r),
  coil(g, c, r, thick) {
    const turns = (x, z, n, wide) => {
      for (let j = 0; j < n; j++)
        for (const w of [0, 1])
          ring(
            g,
            j % 2 ? c : '#d5aa6d',
            x + 0.01 * (r() - 0.5),
            thick + j * thick * 1.72,
            z,
            wide - w * thick * 1.9,
            thick,
          ).rotation.x = PI / 2
    }
    const n = Math.round(0.5 / (thick * 1.72))
    turns(-0.2, -0.24, n, 0.31)
    turns(0.25, 0.25, Math.round(n * 0.62), 0.31)
    path(
      g,
      c,
      [
        [0.5, thick * 2, 0.3],
        [0.52, thick, 0.48],
        [0.3, thick, 0.6],
        [0.02, thick, 0.56],
        [-0.16, thick, 0.44],
      ],
      thick,
    )
  },
  tusk(g, c, r) {
    for (let j = 0; j < 9; j++) {
      const row = j < 5 ? 0 : j < 8 ? 1 : 2,
        k = j - [0, 5, 8][row]
      const x = (k - [2, 1, 0][row]) * 0.2,
        y = 0.09 + row * 0.155,
        way = j % 2 ? -1 : 1
      const pts = Array.from({ length: 9 }, (_, n) => {
        const u = n / 8
        return [x + 0.07 * sin(u * 2.4), y + 0.17 * u * u, way * (-0.52 + 1.04 * u)]
      })
      for (let n = 0; n < 8; n++)
        rod(
          g,
          surface('glaze', j % 3 ? c : '#e4cb9c'),
          pts[n],
          pts[n + 1],
          0.078 - n * 0.0085,
          0.07 - n * 0.0085,
          9,
        )
      oval(g, '#8a6a4b', pts[0][0], pts[0][1], pts[0][2] - way * 0.004, 0.055, 0.055, 0.01)
      r()
    }
  },
  ingot(g, c) {
    const tin = surface('brass', c)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) {
        const across = j % 2,
          u = (k - 1.5) * 0.235
        const b = at(g, across ? 0 : u, j * 0.115, across ? u : 0, across ? PI / 2 : 0)
        if (j === 3 && k > 1) continue
        box(b, tin, 0, 0.052, 0, 0.19, 0.1, 0.86)
        box(b, '#5f686b', 0, 0.104, 0, 0.07, 0.004, 0.16)
      }
  },
  steel(g, c, r) {
    const metal = surface('brass', c)
    for (let x = 0; x < 3; x++)
      for (let z = 0; z < 3; z++)
        for (let y = 0; y < 5 - x - (z === 2 ? 2 : 0); y++)
          cyl(
            g,
            metal,
            (x - 1) * 0.29 + 0.01 * r(),
            0.045 + y * 0.09,
            (z - 1) * 0.29 + 0.01 * r(),
            0.12,
            0.135,
            0.08,
            14,
          )
  },
  cake(g, c, r) {
    const tray = surface('teak', '#a46a40')
    box(g, tray, 0, 0.03, 0, 0.98, 0.05, 0.9)
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 5 - y; x++)
        for (let z = 0; z < 4; z++) {
          const shade = '#' + new T.Color(c).multiplyScalar(0.7 + 0.5 * r()).getHexString()
          box(
            g,
            shade,
            (x - (4 - y) / 2) * 0.18,
            0.115 + y * 0.125,
            (z - 1.5) * 0.2,
            0.165,
            0.115,
            0.18,
            0.06 * (r() - 0.5),
          )
        }
  },
  cone(g, c, r) {
    for (const [x, z, n] of [
      [-0.28, -0.25, 7],
      [0.3, -0.22, 7],
      [0.02, 0.28, 7],
    ]) {
      const b = at(g, x, 0, z, r() * 3)
      lathe(
        b,
        surface('wicker', '#d9a864', 3, 1),
        0,
        0,
        0,
        [
          [0, 0],
          [0.24, 0],
          [0.3, 0.15],
          [0.32, 0.27],
        ],
        round,
      )
      ring(b, '#a87440', 0, 0.27, 0, 0.32, 0.02).rotation.x = PI / 2
      for (let j = 0; j < n; j++) {
        const a = (j * PI) / 3,
          out = j ? 0.185 : 0
        cyl(b, c, cos(a) * out, 0.35, sin(a) * out, 0.018, 0.092, 0.34, 11)
        cyl(b, '#5d7fae', cos(a) * out, 0.26, sin(a) * out, 0.08, 0.095, 0.1, 11)
      }
    }
  },
  china(g, c, r) {
    // Bowls nested on their sides in straw, and two vases.
    const glaze = surface('glaze', c),
      blue = surface('glaze', '#2d5aa0')
    box(g, surface('teak', '#a46a40'), 0, 0.12, 0, 1, 0.24, 0.92)
    for (let j = 0; j < 60; j++)
      stick(g, '#e3c06f', (r() - 0.5) * 0.94, 0.25 + 0.03 * r(), (r() - 0.5) * 0.86, r, 0.09, 0.006)
    for (const z of [-0.24, 0.16])
      for (let j = 0; j < 7; j++) {
        const b = group(g, -0.4 + j * 0.085, 0.36, z)
        b.rotation.z = -1.42
        lathe(
          b,
          glaze,
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.09, 0.02],
            [0.15, 0.08],
            [0.17, 0.13],
          ],
          round,
        )
        ring(b, blue, 0, 0.13, 0, 0.17, 0.007).rotation.x = PI / 2
      }
    for (const [x, z, k] of [
      [0.31, -0.2, 1],
      [0.33, 0.2, 0.8],
    ]) {
      const v = at(g, x, 0.22, z)
      v.scale.setScalar(k)
      const shape = [
        [0.07, 0],
        [0.12, 0.08],
        [0.145, 0.22],
        [0.11, 0.33],
        [0.05, 0.4],
        [0.05, 0.48],
        [0.075, 0.52],
      ]
      lathe(v, glaze, 0, 0, 0, shape, round)
      for (const [y, q] of [
        [0.1, 0.13],
        [0.24, 0.146],
        [0.34, 0.105],
        [0.5, 0.066],
      ])
        cyl(v, blue, 0, y, 0, q, q, 0.014, round)
      for (let j = 0; j < 6; j++)
        oval(v, blue, 0.142 * cos(j * 1.047), 0.17, 0.142 * sin(j * 1.047), 0.026, 0.034, 0.026)
    }
  },
}
// One lot, about a metre wide and a metre deep.
export function stow(root, key, seed = 1) {
  const g = group(root),
    r = rng(seed * 97 + key),
    [form, color, more] = packing[key] ?? packing[0]
  if (loose[form]) loose[form](g, color, r, more)
  else
    for (const [x, y, z, turn, open] of piles[pileOf[form] ?? 'standing']) {
      const jog = 0.03 * (r() - 0.5)
      const p = at(g, x + jog, y * (form === 'basket' ? 1.08 : 1), z, turn + jog * 3)
      packs[form](p, color, !!open, r, more)
    }
  return g
}

// ── The ship around them ──
const mix = (a, b, k) => a + (b - a) * k
const range = (n, f) => Array.from({ length: n }, (_, k) => f(k))
const wood = (c, u = 0.34, v = 0.8, plane = 'zy', off = 0) => surface('timber', c, u, v, plane, off)
function skinOf(g, c, rows) {
  const n = rows[0].length,
    faces = []
  for (let q = 1; q < rows.length; q++)
    for (let k = 1; k < n; k++) {
      const a = (q - 1) * n + k
      faces.push([a - 1, a, a + n, a - 1, a + n, a + n - 1])
    }
  cloth(g, c, rows.flat(), faces)
}
// Where her side is cut: the height at which the planking stands `cut` metres out.
function edgeOf(s) {
  const { cut, open } = s.hold
  const low = (z) => {
    let a = s.keel,
      b = s.railY(z)
    if (s.half(z, b) <= cut) return null
    for (let k = 0; k < 22; k++) {
      const y = (a + b) / 2
      if (s.half(z, y) < cut) a = y
      else b = y
    }
    return b
  }
  const pts = []
  for (let z = open[0]; z < open[1]; z += 0.12) {
    const y = low(z)
    if (y == null) {
      if (pts.length) break
    } else pts.push([y, z])
  }
  const [y0, z0] = pts[0],
    [, z1] = pts.at(-1)
  return {
    pts: [
      ...range(6, (k) => [mix(s.railY(z0) + 0.04, y0, k / 6), z0]),
      ...pts,
      [s.railY(z1) + 0.04, z1 + 0.06],
    ],
    z0,
    z1,
  }
}
function below(g, s) {
  const { floor, cut, bays, tier } = s.hold,
    { pts, z0, z1 } = edgeOf(s),
    fore = s.stemAt(floor + 0.3) - 0.1,
    roof = (z) => s.deckAt(z, true) - 0.05,
    side = (z, y) => max(0.04, s.half(z, y) - 0.09),
    zs = range(27, (k) => mix(z0, max(z1, fore), k / 26))
  // The far side, planked, with a frame at every pace.
  const rows = max(5, Math.round((s.deck - floor) / 0.19))
  skinOf(
    g,
    '#3a2418',
    range(rows + 1, (k) =>
      zs.map((z) => {
        const y = mix(floor, roof(z), k / rows)
        return [-side(z, y) - 0.03, y, z]
      }),
    ),
  )
  for (let k = 0; k < rows; k++)
    skinOf(
      g,
      wood(['#a27751', '#946b46', '#ac825a', '#9b714b'][(k * 3) % 4], 0.3, 0.9, 'zy', k * 0.31),
      [k, k + 0.95].map((q) =>
        zs.map((z) => {
          const y = mix(floor, roof(z), q / rows)
          return [-side(z, y), y, z]
        }),
      ),
    )
  for (let z = z0 + 0.35; z < z1; z += 0.62) {
    const line = range(6, (k) => {
      const y = mix(floor, roof(z), k / 5)
      return [-side(z, y) + 0.05, y, z]
    })
    for (let k = 1; k < 6; k++) rod(g, wood('#7f5633', 1, 1, ''), line[k - 1], line[k], 0.065, 0.065, 5)
  }
  // The floor, and the bilge under it.
  const wide = 0.24
  for (let k = -12; k < 6; k++) {
    const put = (x) =>
      zs.map((z) => [max(-side(z, floor + 0.05), min(cut, side(z, floor + 0.05), x)), floor, z])
    skinOf(g, wood(k % 3 ? '#a87d55' : '#b88c62', 0.36, 1.2, 'zx', k * 0.3), [
      put(k * wide),
      put((k + 0.95) * wide),
    ])
  }
  skinOf(
    g,
    '#20130e',
    [-1, 1].map((k) =>
      zs.map((z) => [k > 0 ? min(cut, side(z, floor + 0.05)) : -side(z, floor + 0.05), floor - 0.02, z]),
    ),
  )
  // Deck beams from side to side, and the ladder down from the hatch.
  for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.86) {
    if (z > s.hatch[0] - 0.05 && z < s.hatch[1] + 0.05) continue
    const y = roof(z) - 0.07,
      half = side(z, y)
    box(g, wood('#8d603e', 1, 1, ''), (min(cut, half) - half) / 2, y, z, half + min(cut, half), 0.16, 0.15)
  }
  const top = s.deckAt(s.hatch[0]) + 0.75,
    foot = [-0.52, floor, s.hatch[0] + 0.55],
    head = [-0.52, top, s.hatch[0] + 0.12],
    rungs = Math.round((top - floor) / 0.27)
  for (const k of [-0.2, 0.2])
    rod(
      g,
      wood('#8f5b37', 1, 1, ''),
      [foot[0] + k, foot[1], foot[2]],
      [head[0] + k, head[1], head[2]],
      0.035,
      0.035,
      6,
    )
  for (let k = 1; k < rungs; k++) {
    const [, y, z] = foot.map((a, q) => mix(a, head[q], k / rungs))
    rod(g, wood('#b27a4b', 1, 1, ''), [foot[0] - 0.2, y, z], [foot[0] + 0.2, y, z], 0.024, 0.024, 5)
  }
  // Her stern stores are shut off by a wall of boards.
  const half = side(z0, s.deck)
  for (let x = -half; x < cut; x += 0.22) {
    const lowest = max(floor, pts[6][0])
    box(
      g,
      wood(Math.round(x * 9) % 2 ? '#9f7048' : '#ad7d53', 1, 1, ''),
      x + 0.1,
      (lowest + roof(z0)) / 2,
      z0 + 0.02,
      0.21,
      roof(z0) - lowest,
      0.05,
    )
  }
  // The anchor cable, coiled down where she narrows.
  let y = floor
  while (y < s.deck - 0.5 && s.half(tier, y) < 0.62) y += 0.05
  const wideAt = min(0.46, side(tier, y) - 0.05)
  cyl(g, wood('#8d603e', 1, 1, ''), 0, y - 0.03, tier, wideAt + 0.1, wideAt + 0.02, 0.06, 14)
  for (let k = 0; k < 5; k++)
    for (const q of [0, 0.11])
      ring(
        g,
        k % 2 ? '#c5a26b' : '#a98552',
        0,
        y + 0.05 + k * 0.085,
        tier,
        wideAt - q - 0.02 * k,
        0.05,
      ).rotation.x = PI / 2
  // The sawn edge of her planking, all the way round the opening.
  const rim = (wideness, x, c) => {
    const inner = pts.map(([y, z], k) => {
      const [a, b] = [pts[max(0, k - 1)], pts[min(pts.length - 1, k + 1)]],
        dy = b[0] - a[0],
        dz = b[1] - a[1],
        n = Math.hypot(dy, dz) || 1
      return [y + (dz / n) * wideness, z - (dy / n) * wideness]
    })
    skinOf(
      g,
      c,
      [pts, inner].map((l) => l.map(([y, z]) => [x, y, z])),
    )
  }
  rim(0.13, cut + 0.012, wood('#e0b787', 0.5, 1, 'zy'))
  rim(0.155, cut + 0.006, '#4a2a1c')
  // The deck's own edge, and the floor's.
  const along = (f, a, b, tall, c) => {
    const l = range(19, (k) => mix(a, b, k / 18))
    skinOf(
      g,
      c,
      [0, tall].map((q) => l.map((z) => [cut + 0.008, f(z) - q, z])),
    )
  }
  const inside = (y) => {
    const l = zs.filter((z) => s.half(z, y(z)) > cut)
    return [l[0], l.at(-1)]
  }
  const [a, b] = inside((z) => s.deckAt(z, true)),
    [hatchA, hatchB, hatchW] = s.hatch
  if (hatchW > cut) {
    along((z) => s.deckAt(z, true), a, hatchA, 0.075, wood('#e0b787', 0.5, 1, 'zy'))
    along((z) => s.deckAt(z, true), hatchB, b, 0.075, wood('#e0b787', 0.5, 1, 'zy'))
  } else along((z) => s.deckAt(z, true), a, b, 0.075, wood('#e0b787', 0.5, 1, 'zy'))
  return bays
}
function dunnage(root, x, z, y) {
  // An empty space is a mat laid on boughs to keep goods off the wet.
  const g = group(root, x, y, z)
  for (const d of [-0.34, 0, 0.34]) rod(g, '#5d3a26', [-0.52, 0.03, d], [0.52, 0.03, d + 0.03], 0.03)
  box(g, surface('wicker', '#c79f60', 2, 2), 0, 0.07, 0, 1.02, 0.02, 0.98, 0.02)
  return g
}
// Takes away her near side, outside `cut` and between the ends of the opening.
function sawn(root, s) {
  const { cut } = s.hold,
    { z0, z1 } = edgeOf(s),
    // The far side below the deck is hidden too, behind the planks drawn inside it.
    gone = `if(CUT.x<-.2&&CUT.y>${s.hold.floor.toFixed(3)}&&CUT.y<${(s.deck - 0.08).toFixed(3)}&&CUT.z>${z0.toFixed(3)}&&CUT.z<${(z1 - 0.3).toFixed(3)})discard;
    if(CUT.x>${cut.toFixed(3)}&&CUT.z>${z0.toFixed(3)}&&CUT.z<${(z1 + 0.06).toFixed(3)})discard;`
  const clipped = (shader, name) =>
    (shader.fragmentShader = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n' + gone.replaceAll('CUT', name),
    ))
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  depth.customProgramCacheKey = () => 'sawn' + s.type
  depth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vHull;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHull=position;')
    shader.fragmentShader = 'varying vec3 vHull;\n' + shader.fragmentShader
    clipped(shader, 'vHull')
  }
  const made = new Map()
  root.traverse((m) => {
    if (!m.isMesh) return
    const base = m.material
    if (!made.has(base)) {
      const next = base.clone(),
        key = base.customProgramCacheKey()
      next.userData = base.userData
      next.customProgramCacheKey = () => key + '-sawn' + s.type
      next.onBeforeCompile = (shader, renderer) => {
        base.onBeforeCompile(shader, renderer)
        clipped(shader, 'brush')
      }
      made.set(base, next)
    }
    m.material = made.get(base)
    m.customDepthMaterial = depth
    m.castShadow = m.receiveShadow = true
  })
}
// The sea behind her, cut through like her side so that all of her shows.
function seaOf(root) {
  const near = -4.2,
    n = 60,
    far = -90,
    long = 60
  const pos = [],
    faces = [],
    tone = []
  const strip = (list) => {
    const at = pos.length / 3
    for (let k = 0; k <= n; k++)
      for (const [x, y, c] of list) (pos.push(x, y, mix(-long, long, k / n)), tone.push(...c))
    for (let k = 0; k < n; k++)
      for (let q = 1; q < list.length; q++) {
        const a = at + k * list.length + q
        faces.push(a - 1, a, a + list.length, a - 1, a + list.length, a + list.length - 1)
      }
  }
  // The face of the water, then its top going away to the horizon.
  strip([
    [near, -12, [0.12, 0.2, 0.26]],
    [near, -3, [0.3, 0.46, 0.52]],
    [near, -0.05, [0.72, 1, 0.98]],
    [near, 0, [1.5, 1.7, 1.6]],
  ])
  strip([
    [near, 0, [0.95, 1.15, 1.1]],
    [near - 5, 0, [0.72, 0.95, 0.95]],
    [near - 22, 0, [0.62, 0.82, 0.88]],
    [far, 0, [0.9, 1, 1]],
  ])
  const sheet = () => {
    const geo = new T.BufferGeometry(),
      mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
    geo.setIndex([...faces])
    const m = new T.Mesh(geo, mat)
    m.frustumCulled = false
    root.add(m)
    return [mat, geo.attributes.position]
  }
  const [mat, p] = sheet(),
    still = [...pos]
  pos.length = faces.length = tone.length = 0
  // The sky is palest where it meets the sea.
  strip([
    [far, -1, [1.22, 1.12, 0.98]],
    [far, 7, [1.1, 1.06, 1]],
    [far, 16, [1, 1, 1]],
    [far, 60, [0.62, 0.78, 0.9]],
  ])
  const [air] = sheet()
  return {
    mat,
    air,
    move(t) {
      for (let k = 0; k < p.count; k++) {
        if (still[k * 3 + 1] < -0.1 || still[k * 3] < near - 1) continue
        const z = still[k * 3 + 2]
        p.setY(k, still[k * 3 + 1] + 0.05 * sin(z * 1.1 + t * 1.3) + 0.03 * sin(z * 2.3 - t * 1.9))
      }
      p.needsUpdate = true
    },
  }
}
function lantern(root) {
  const g = group(root),
    brass = surface('brass', '#c78f43')
  rod(g, '#2f1f18', [0, 0, 0], [0, -0.32, 0], 0.012)
  const l = group(g, 0, -0.5, 0)
  cyl(l, brass, 0, 0.17, 0, 0.03, 0.12, 0.09, 8)
  cyl(l, brass, 0, -0.15, 0, 0.12, 0.13, 0.04, 8)
  for (let j = 0; j < 6; j++)
    rod(
      l,
      brass,
      [0.105 * cos(j * 1.047), -0.14, 0.105 * sin(j * 1.047)],
      [0.105 * cos(j * 1.047), 0.13, 0.105 * sin(j * 1.047)],
      0.008,
    )
  bake(g)
  const flame = new T.Mesh(
    new T.SphereGeometry(0.024, 10, 8),
    new T.MeshBasicMaterial({ color: new T.Color(4.2, 2.3, 0.8) }),
  )
  flame.scale.y = 1.9
  flame.position.set(0, -0.52, 0)
  const light = new T.PointLight('#ffb45c', 6, 8, 1.5)
  light.position.copy(flame.position)
  g.add(flame, light)
  return { g, flame, light }
}
// Sun or moon coming down the hatch, and the dust in it.
function shaft(root) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color() }, strength: { value: 0 } },
    vertexShader:
      'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 at;uniform vec3 tint;uniform float strength;void main(){float edge=smoothstep(0.,.3,at.x)*smoothstep(1.,.7,at.x);gl_FragColor=vec4(tint*edge*mix(.12,1.,at.y)*strength,1.);}',
  })
  const g = group(root),
    n = handheld ? 4 : 8
  const sheets = Array.from({ length: n }, () => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
    g.add(m)
    return m
  })
  const many = handheld ? 60 : 150,
    r = rng(41),
    seeds = Array.from({ length: many }, () => [r(), r(), r(), r()]),
    pos = new Float32Array(many * 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  const dust = new T.Points(
    geo,
    new T.PointsMaterial({ size: 0.018, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  dust.frustumCulled = false
  root.add(dust)
  return { g, mat, sheets, dust, seeds, pos }
}

export function holdArt() {
  const scene = new T.Scene()
  const sky = (scene.background = new T.Color())
  scene.fog = new T.FogExp2('#3a2a22', 0.004)
  const sea = seaOf(scene),
    ship = group(scene),
    cargo = group(ship),
    lamp = lantern(ship),
    air = shaft(ship)
  const fill = new T.HemisphereLight('#cfe0ee', '#8a5b41', 1),
    sun = new T.DirectionalLight('#ffedcc', 3),
    pick = new T.SpotLight('#ffd9a0', 0, 7, 0.4, 0.75, 1.1),
    face = new T.PointLight('#ffdcb4', 1, 12, 1.1)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(handheld ? 1024 : 2048, handheld ? 1024 : 2048)
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 0.03
  scene.add(fill, sun, sun.target, pick, pick.target, face)
  let stowed = '',
    seam,
    stacks = [],
    now
  const eye = { x: 0, y: 0, z: 0, near: 0, look: 0, wide: 6 },
    v = new T.Vector3(),
    warm = new T.Color(),
    c = new T.Color()

  // Each hull is opened up the first time she is looked into.
  const hulls = {}
  function open(type) {
    if (hulls[type]) return hulls[type]
    const s = shape(type),
      g = group(ship),
      model = buildShip(g, type, {}, false, undefined, true),
      gear = yardGear(model),
      room = group(g)
    model.userData.sail.visible = false
    sawn(model, s)
    for (const b of gear.bales) b.visible = false
    gear.sail.visible = false
    below(room, s)
    bake(room)
    for (const m of room.children) m.castShadow = m.receiveShadow = true
    // Toward the bow each place moves in, clear of her side.
    const { floor, bays } = s.hold,
      xs = bays.map((z) => min(0.22, ...[-0.5, 0.5].map((d) => s.half(z + d, floor + 0.1) - 0.56)))
    const mats = bays.map((z, j) => {
      const m = dunnage(g, xs[j], z, floor)
      bake(m)
      return m
    })
    return (hulls[type] = { s, g, model, gear, mats, xs })
  }

  function load(s) {
    const t = s.ship.trade,
      rare = carried(s),
      type = t.hullType || 'standard'
    const list = [
      ...t.lots.map((l) => ({ key: l.key, id: String(l.id), kind: ownerKind(l) })),
      ...(rare ? [{ parcel: rare, id: 'quay' }] : []),
      ...(t.passenger ? [{ guest: true, id: 'guest' }] : []),
    ]
    const key = JSON.stringify([list.map((l) => [l.id, l.key,l.kind]), capacityOf(t), rare?.name, type])
    if (key === stowed) return
    stowed = key
    now = open(type)
    for (const k in hulls) hulls[k].g.visible = hulls[k] === now
    for (const old of stacks) {
      cargo.remove(old.g)
      old.g.traverse((m) => m.geometry?.dispose())
    }
    const { floor, bays } = now.s.hold,
      size = min(1, (now.s.deck - floor - 0.22) / 1.15)
    stacks = list.slice(0, bays.length).map((l, j) => {
      let g
      if (l.key != null) g = stow(cargo, l.key, j + 1)
      else {
        g = group(cargo)
        if (l.guest) {
          box(g, surface('ajrak', '#c9a9a0', 2, 2), 0, 0.03, 0, 0.72, 0.05, 1.02)
          oval(g, surface('linen', '#e9d9b8'), 0, 0.13, -0.36, 0.24, 0.1, 0.14)
          packs.jar(at(g, 0.44, 0, 0.3), '#b8693f', true)
        } else
          for (const [u, w, e, open] of [
            [-0.02, 0, -0.27],
            [0, 0.5, -0.28],
            [0.02, 0, 0.3, true],
          ])
            parcel(g, l.parcel, u, w, e, 1, !!open)
      }
      if (l.kind) tieLabel(g, l.kind, 1.1)
      bake(g)
      g.position.set(now.xs[j], floor + 0.08, bays[j])
      g.rotation.y = PI / 2 + (j % 2 ? 0.1 : -0.08)
      return { ...l, g, z: bays[j], size, up: 0 }
    })
    now.mats.forEach((m, j) => (m.visible = j < max(capacityOf(t), list.length)))
    // Everything that is used, or could be, is in the picture.
    const used = bays.slice(0, max(capacityOf(t), list.length))
    now.mid = (max(...used) + min(...used)) / 2
    now.wide = max(...used) - min(...used) + 2
  }

  return function draw(view, game, t, dt, settings) {
    const s = game.s,
      h = game.hold,
      leak = h.leak,
      cam = view.cam,
      wide = cam.aspect > 1.28,
      atSea = s.port < 0
    load(s)
    const hull = now.s,
      { floor } = hull.hold,
      [hatchA, hatchB, hatchW] = hull.hatch,
      dye = dyes[s.ship.dye]
    if (now.dye !== s.ship.dye) now.model.userData.wear({ band: dye[1], cloth: dye[2], paint: dye[3] })
    now.dye = s.ship.dye
    fitGear(now.gear, s.ship)
    const still = settings.shake === 'Off' || matchMedia('(prefers-reduced-motion: reduce)').matches
    const roll = still ? 0 : (atSea ? 0.02 : 0.008) * sin(t * 0.86) + (atSea ? 0.008 : 0.003) * sin(t * 1.9)
    // She pitches a little and rises, as the sea behind her does.
    ship.rotation.x = roll
    ship.position.y = -sunk(draft(s), hull) + (still ? 0 : 0.03 * sin(t * 1.1))
    if (!still) sea.move(t)
    lamp.g.position.set(-0.55, hull.deckAt(hatchB + 0.5, true) - 0.14, hatchB + 0.5)
    lamp.g.rotation.x = -roll * 2.4 + (still ? 0 : 0.02 * sin(t * 2.2))

    // ── The light ──
    const day = daylight(leak ? 23.5 : hourOf(s)),
      night = day.night,
      gold = day.gold * (1 - night)
    warm.set('#fff0d2').lerp(c.set('#ff9a4a'), gold).lerp(c.set('#8fb0ff'), night)
    sun.color.copy(warm)
    sun.intensity = (4.4 - 1.2 * gold) * (1 - 0.72 * night) * (leak ? 0 : 1)
    // It comes from behind the viewer's shoulder, under the deck and onto the cargo.
    sun.target.position.set(0, floor, now.mid)
    sun.position.set(9, 8.4, now.mid + 4 * (day.x < 0 ? -1 : 1))
    fill.color.set('#dbe8f0').lerp(c.set('#ffc79a'), gold).lerp(c.set('#6f83c4'), night)
    fill.intensity = leak ? 0.16 : 1.5 - 0.75 * night
    sky
      .set('#a9d3e6')
      .lerp(c.set('#f0b083'), gold)
      .lerp(c.set(leak ? '#05070c' : '#1a2348'), night)
    sea.air.color.copy(sky)
    sea.mat.color
      .set('#3f8f90')
      .lerp(c.set('#7d7f7c'), gold * 0.6)
      .lerp(c.set('#17304f'), night)
    const flick = still ? 1 : 0.94 + 0.05 * sin(t * 11) + 0.03 * sin(t * 17.3)
    lamp.light.intensity = (3 + 9 * night) * flick
    // To find a leak you take the lantern down and carry it.
    lamp.g.visible = air.dust.visible = !leak
    air.g.visible = handheld && !leak
    sea.mat.visible = sea.air.visible = !leak
    face.position.set(3.4, hull.deck + 0.4, now.mid)
    face.intensity = leak ? 0.08 : 3 + 3 * night
    const top = hull.deckAt(hatchA) + 0.2 - floor,
      long = hatchB - hatchA
    air.mat.uniforms.tint.value.copy(warm)
    air.mat.uniforms.strength.value = (0.055 - 0.034 * night) * (handheld ? 0.7 : 1)
    air.sheets.forEach((m, j) => {
      m.scale.set(long, top, 1)
      m.position.set(
        ((j + 0.5) / air.sheets.length - 0.5) * hatchW * 1.9,
        floor + top / 2,
        (hatchA + hatchB) / 2,
      )
      m.rotation.set(0, PI / 2, 0)
    })
    air.dust.material.color.copy(warm)
    air.dust.material.opacity = 0.6 - 0.3 * night
    air.seeds.forEach(([a, b, d, e], j) => {
      const y = (((b - t * 0.012 * (0.4 + e)) % 1) + 1) % 1
      air.pos[j * 3] = (a - 0.5) * hatchW * 1.8 + 0.08 * sin(t * 0.3 + e * 9)
      air.pos[j * 3 + 1] = floor + y * top
      air.pos[j * 3 + 2] = hatchA + d * long + 0.08 * cos(t * 0.23 + a * 9)
    })
    air.dust.geometry.attributes.position.needsUpdate = true

    // ── The chosen lot, and where the eye goes ──
    const over = stacks.find((q) => q.id === (h.over ?? h.pick)) ?? null,
      to = stacks.find((q) => q.id === h.pick) ?? null,
      k = h.marks ? 1 - exp(-4.2 * dt) : 1
    for (const q of stacks) {
      q.up += ((q === over ? 1 : 0) - q.up) * (1 - exp(-9 * dt))
      q.g.scale.setScalar(q.size * (1 + 0.04 * q.up))
    }
    const lit = over ?? to
    if (lit) {
      const [y, z] = [ship.position.y + floor + 0.4, lit.z]
      pick.target.position.lerp(v.set(lit.g.position.x, y, z), pick.intensity > 0.5 ? 1 - exp(-9 * dt) : 1)
      pick.position.set(3.4, y + 1.7, pick.target.position.z + 0.5)
    }
    pick.intensity += ((lit && !leak ? 20 : 0) - pick.intensity) * (1 - exp(-7 * dt))
    const [cx, cy, w, tall] = h.frame ?? [0.29, 0.5, 0.58, 1],
      close = to && h.tab !== 'rare' ? 1 : 0
    eye.near += (close - eye.near) * k
    eye.z += ((to?.z ?? now.mid) - eye.z) * k
    eye.wide += (now.wide - eye.wide) * k
    h.turn = min(0.5, max(-0.5, h.turn))
    eye.look += (h.turn - eye.look) * (1 - exp(-10 * dt))
    const slope = Math.tan((17 * PI) / 180),
      n = eye.near * 0.8,
      // All of the hold, or the chosen lot with its neighbours.
      span = mix(eye.wide, 3.3, eye.near),
      height = hull.deck + 1.5 - hull.keel,
      whole =
        max(span / (0.88 * w * cam.aspect), (height * mix(1, 0.62, eye.near)) / (0.94 * tall)) / (2 * slope),
      // Spare height goes mostly to the mast and the sky.
      seen = whole * 2 * slope * tall,
      aimY =
        mix(hull.keel - 0.35 - 0.22 * max(0, seen - height) + seen / 2, floor + 0.62, eye.near) +
        ship.position.y,
      aimZ = mix(now.mid, eye.z, n),
      pitch = 0.17
    cam.position.set(
      0.4 + whole * cos(eye.look) * cos(pitch),
      aimY + whole * sin(pitch),
      aimZ + whole * sin(eye.look) * cos(pitch),
    )
    cam.lookAt(0.4, aimY, aimZ)
    cam.fov = 34
    ship.updateMatrixWorld()
    if (leak) (seam ??= leakArt(ship, lantern)).camera(cam, wide, hull)
    else seam?.hide()
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      leak ? 0 : innerWidth * (0.5 - cx),
      leak ? 0 : innerHeight * (0.5 - cy),
      innerWidth,
      innerHeight,
    )
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    h.marks = Object.fromEntries(
      stacks.map((q) => {
        v.set(q.g.position.x + 0.5, floor + 0.55 * q.size, q.z)
          .applyMatrix4(ship.matrixWorld)
          .project(cam)
        return [q.id, [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]]
      }),
    )
    if (leak) seam.draw(leak, { cam, wide, t, dt, still })
    view.paint(scene, cam, 0.62)
    view.wasMenu = true
  }
}
