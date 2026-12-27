import * as T from 'three'
import { bake, box, cloth, group, handheld, lathe, mesh, rod, surface } from './mesh.js'

const { sin, cos } = Math
const wood = '#97532d',
  dark = '#582e22',
  cane = '#cb853d',
  gold = '#efb757',
  red = '#b94325',
  white = '#fff0ce'
const patterns = [
  'sashwork',
  'sprig',
  'check',
  'chintz',
  'ikat',
  'sashwork',
  'check',
  'chintz',
  'sprig',
  'ikat',
  'siamese',
  'check',
]
const sides = [-1, 1]

// A single strip wraps over the plank edge. The UVs continue over the
// fold so the border and the fringe stay attached when the frame falls.
function cover(g, i, q) {
  const d = q.depth / 2,
    w = q.width / 2 - 0.112,
    y = q.height
  const points = [],
    faces = [],
    uv = []
  const rows = [
    [-d + 0.026, 0, 0],
    [d - 0.032, 0, 0.73],
    [d + 0.009, -0.019, 0.775],
    [d + 0.029, -0.167, 0.912],
    [d + 0.041, -0.233, 0.98],
  ]
  const n = handheld ? 12 : 22
  for (let j = 0; j <= n; j++) {
    const u = j / n,
      x = (2 * u - 1) * w
    for (const [r, [z, h, v]] of rows.entries()) {
      const f = r < 2 ? 0 : r / 4
      const k = points.length
      points.push([x, y + h + 0.008 * f * sin(j * 1.91), z + 0.012 * f * cos(j * 2.2)])
      uv.push(u * 1.44, v)
      if (j && r) faces.push([k - 6, k - 1, k], [k - 6, k, k - 5])
    }
    if (j > 0) {
      const [a, b, c] = points.at(-1)
      cloth(
        g,
        j % 3 ? gold : white,
        [
          [a - 0.043, b, c],
          [a, b, c],
          [a - 0.025, b - 0.062 - 0.016 * cos(j), c - 0.014],
        ],
        [[0, 1, 2]],
      )
    }
  }
  const mat = cloth(g, surface(patterns[i], white), points, faces)
  mat.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  for (const s of sides) {
    box(g, dark, s * (w + 0.012), y - 0.01, 0, 0.017, 0.026, q.depth - 0.06)
    box(g, gold, s * (w + 0.034), y - 0.01, 0, 0.011, 0.025, q.depth - 0.06)
  }
  box(g, red, 0, y - 0.217, d + 0.056, w * 2, 0.024, 0.014)
  box(g, gold, 0, y - 0.193, d + 0.053, w * 2, 0.012, 0.015)
}

export function trestle(root, i, q) {
  const frame = group(root)
  const top = q.height
  for (let j = -1; j <= 1; j++)
    box(
      frame,
      j === 0 ? wood : '#b46a36',
      0,
      top - 0.05,
      (j * q.depth) / 3,
      q.width,
      0.071,
      q.depth / 3 - 0.014,
    )
  for (const s of sides) {
    const x = s * (q.width / 2 - 0.18)
    box(frame, dark, x, top - 0.117, 0, 0.074, 0.087, q.depth - 0.028)
    // Crossed timbers held by an iron pin and a brass washer.
    for (const t of sides)
      box(frame, t < 0 ? wood : '#834025', x + 0.035 * t, 0.32, 0, 0.064, 0.842, 0.072).rotation.x = t * 0.762
    rod(frame, dark, [x - 0.112, 0.312, 0], [x + 0.112, 0.312, 0], 0.042, 0.042, 7)
    rod(frame, gold, [x + 0.113 * s, 0.312, 0], [x + 0.133 * s, 0.312, 0], 0.023, 0.019, 6)
    box(frame, wood, 0, 0.148, s * 0.171, q.width - 0.27, 0.065, 0.054)
  }
  cover(frame, i, q)
  bake(frame)
  return frame
}

const kernel = new T.IcosahedronGeometry(1, 0)
function fruit(g, c, x, y, z, r, h = r, d = r) {
  const m = mesh(g, kernel, c, x, y, z)
  m.scale.set(r, h, d)
  return m
}

function basket(g, cargo) {
  const n = handheld ? 10 : 16
  lathe(
    g,
    cane,
    0,
    0,
    0,
    [
      [0, 0],
      [0.177, 0.008],
      [0.269, 0.231],
      [0.254, 0.258],
      [0.229, 0.249],
    ],
    n,
  )
  for (let j = 0; j < 4; j++) {
    const r = 0.193 + j * 0.025
    lathe(
      g,
      j === 1 ? red : gold,
      0,
      0.026 + j * 0.06,
      0,
      [
        [r - 0.005, 0],
        [r + 0.005, 0.022],
      ],
      n,
    )
  }
  if (cargo === 'orange' || cargo === 'dates') {
    const date = cargo === 'dates'
    const dyes = date ? ['#7b2313', '#9b3920', '#c05b29'] : ['#ff8b10', '#ffae27', '#f85c16']
    for (let j = 0; j < (handheld ? 11 : 12); j++) {
      const r = j < 8 ? 0.179 : 0.074
      const x = sin(j * 2.37) * r,
        z = cos(j * 2.37) * r,
        y = j < 8 ? 0.253 : 0.329
      fruit(g, dyes[j % 3], x, y, z, 0.085, date ? 0.108 : 0.085, date ? 0.064 : 0.085).rotation.y = j * 0.7
      if (j % 3 === 2) {
        const k = date ? 0.107 : 0.081
        cloth(
          g,
          '#78922c',
          [
            [x, y + k, z],
            [x + 0.022, y + k + 0.037, z + 0.05],
            [x + 0.092, y + k + 0.024, z + 0.047],
            [x + 0.069, y + k + 0.018, z - 0.019],
          ],
          [
            [0, 1, 2],
            [2, 3, 0],
          ],
        )
      }
    }
  } else if (cargo === 'banana') {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        x = sin(a),
        z = cos(a)
      const u = [x * 0.16, 0.25 + 0.009 * j, z * 0.16]
      rod(g, '#e8ab22', [0, 0.234 + 0.008 * j, 0], u, 0.044, 0.052, 5)
      rod(g, '#ffdd53', u, [x * 0.256, 0.4 + 0.006 * j, z * 0.256], 0.052, 0.02, 5)
    }
  } else {
    const c = { salt: '#fff8f0', grain: '#e7b359', millet: '#d68831', rice: '#fff1b5' }[cargo]
    lathe(
      g,
      c,
      0,
      0,
      0,
      [
        [0.244, 0.204],
        [0.222, 0.275],
        [0.075, 0.376],
        [0, 0.389],
      ],
      n,
    )
    for (let j = 0; j < (handheld ? 7 : 10); j++) {
      const r = 0.036 + (handheld ? 0.03 : 0.021) * j
      fruit(
        g,
        j % 3 ? c : white,
        r * sin(j * 2.47),
        0.401 - r * 0.565,
        r * cos(j * 2.47),
        0.037,
        0.022,
        0.031,
      )
    }
  }
}

export function wares(frame, q) {
  const g = group(frame, 0, q.height, 0)
  if (q.cargo === 'cloth') {
    for (let j = 0; j < 5; j++) {
      const fold = group(g, 0.039 * sin(j * 2.4), 0.035 + j * 0.068, 0)
      fold.rotation.y = 0.093 * sin(j)
      box(fold, j % 2 ? '#fee5b2' : white, 0, 0, 0, 0.51, 0.066, 0.354)
      for (const s of sides) {
        box(fold, j % 2 ? '#1e3f62' : red, s * 0.196, 0, 0, 0.031, 0.072, 0.368)
        box(fold, gold, s * 0.125, 0, 0, 0.016, 0.072, 0.37)
      }
    }
  } else if (q.cargo === 'cane') {
    for (let j = 0; j < 6; j++) {
      const y = j < 3 ? 0.041 : 0.115,
        z = ((j % 3) - 1) * 0.074
      rod(
        g,
        ['#96a335', '#b9c74a', '#cc9d32'][j % 3],
        [-0.576 - 0.036 * sin(j), y, z],
        [0.565 + 0.04 * cos(j), y, z],
        0.037,
        0.037,
        6,
      )
    }
    for (const s of sides)
      rod(g, red, [s * 0.33 - 0.024, 0.083, 0], [s * 0.33 + 0.024, 0.083, 0], 0.131, 0.128, 9)
  } else basket(g, q.cargo)
  bake(g)
  return g
}
