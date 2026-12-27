import { group, box, rod, cyl, lathe, cloth, bake, surface, handheld } from './mesh.js'
import { height } from './coasts.js'
import { rng } from './world.js'

const { PI, sin, cos, min, max } = Math
const beam = '#633625',
  ochre = '#dc9755',
  ivory = '#fee0aa',
  shade = '#36252a',
  glaze = '#136475'
const panel = (g, c, ...pts) =>
  cloth(g, c, pts, [
    [0, 1, 2],
    [0, 2, 3],
  ])

// A level plinth with its foot sunk to the lowest corner of the slope.
function foundation(g, i, u, v, w, d, c) {
  let low = Infinity,
    high = -Infinity
  for (let j = -2; j <= 2; j++)
    for (let k = -2; k <= 2; k++) {
      const h = height(i, u + (j * w) / 4, v + (k * d) / 4)
      low = min(low, h)
      high = max(high, h)
    }
  // Steeper banks shelter the back of the building.
  const inset = min((high - low) * 0.44, i === 2 ? 1.4 : 1.15)
  const floor = group(g, u, high + 0.19 - inset, v)
  const depth = high - low + 0.56
  box(floor, c, 0, -depth / 2, 0, w, depth, d)
  return floor
}

function farm(g, i, u, v, w, side) {
  const plinth = surface('masonry', i ? '#b45432' : '#d7a56f', 1.7, 1)
  const home = foundation(g, i, u, v, w + 0.5, 4.84, plinth)
  if (side === 1) home.rotation.y = PI
  const h = (i ? 2.97 : 2.33) + 0.28 * sin(u),
    r = w * 0.5 + 0.64
  const plaster = i ? ['#fff1cd', '#ecbb86', '#f6d392'] : ['#daa656', '#ebc783', '#c48956']
  box(home, plaster[((Math.round(u + v) % 3) + 3) % 3], 0, h * 0.5, 0, w, h, 4)
  box(home, plinth, 0, 0.24, 0, w + 0.07, 0.48, 4.11)
  box(home, shade, 0, 0.96, 2.03, 1.05, 1.94, 0.09)
  const roof = surface(i ? 'tile' : 'thatch', i ? '#fbbe9c' : '#eac378', 0.55, 0.5, 'xz')
  for (const s of [-1, 1]) {
    const x = s * w * 0.32
    box(home, beam, x, 1.34, 2.03, 0.94, 0.98, 0.09)
    box(home, shade, s * (w * 0.5 + 0.02), 1.42, 0, 0.05, 0.85, 1.02)
    for (const k of [-1, 1])
      box(home, i ? '#1d645c' : '#9b6134', s * (w * 0.5 + 0.063), 1.42, k * 0.74, 0.086, 0.92, 0.39)
    for (let k = -2; k <= 2; k++)
      box(home, i ? '#1d645c' : '#9b6134', x, 1.34 + k * 0.173, 2.1, 0.86, 0.109, 0.07)
    box(home, beam, x, 0.95, 2.82, 0.12, 1.91, 0.12)
    panel(
      home,
      roof,
      [-r, h - 0.18, s * 2.63],
      [r, h - 0.18, s * 2.63],
      [r - 0.96, h + 1.53, 0],
      [-r + 0.96, h + 1.53, 0],
    )
    cloth(
      home,
      roof,
      [
        [s * r, h - 0.18, -2.63],
        [s * r, h - 0.18, 2.63],
        [s * (r - 0.96), h + 1.53, 0],
      ],
      [[0, 1, 2]],
    )
    rod(home, beam, [-r, h - 0.18, s * 2.63], [r, h - 0.18, s * 2.63], 0.091, 0.091, 5)
    for (const j of [-1, 1])
      rod(
        home,
        i ? '#813420' : ochre,
        [s * r, h - 0.15, j * 2.63],
        [s * (r - 0.96), h + 1.55, 0],
        0.077,
        0.077,
        5,
      )
  }
  box(home, beam, 0, h + 1.54, 0, (r - 0.96) * 2 + 0.22, 0.15, 0.17)
  panel(
    home,
    roof,
    [-r + 0.25, 1.91, 3.21],
    [r - 0.25, 1.91, 3.21],
    [r - 0.25, h - 0.12, 1.99],
    [-r + 0.25, h - 0.12, 1.99],
  )
  box(home, plinth, 0, -0.12, 2.78, w, 0.32, 0.9)
}

function palm(g, i, u, v, h, seed) {
  const base = height(i, u, v)
  if (base < 0.39) return
  const p = group(g, u, base, v)
  const lean = seed() - 0.5
  rod(p, '#745132', [0, -0.32, 0], [lean, h, 0], 0.184, 0.113, 6)
  for (let j = 0; j < 11; j++) {
    const a = j * 2.4,
      r = (i ? 2.8 : 1.86) * (0.68 + 0.45 * seed()),
      b = j % 3
    const at = (d, y, s) => [lean + r * sin(a) * d + cos(a) * s, h + y, r * cos(a) * d - sin(a) * s]
    const c = ['#426323', '#819436', '#618334'][b]
    if (i) {
      for (const s of [-1, 1])
        panel(p, c, at(0, 0, 0), at(0.51, 0.66, 0.29 * s), at(1, -0.54 + b * 0.47, 0), at(0.49, 0.84, 0))
    } else {
      const h = b * 0.83 - 0.49
      rod(p, '#777232', at(0, 0, 0), at(0.54, h * 0.58, 0), 0.045, 0.031, 4)
      for (let k = -2; k <= 2; k++) {
        const f = at(1 - Math.abs(k) * 0.086, h, k * 0.264)
        cloth(
          p,
          c,
          [
            at(0.36, h * 0.48, 0),
            [f[0] - 0.176 * cos(a), f[1], f[2] + 0.176 * sin(a)],
            [f[0] + 0.176 * cos(a), f[1] + 0.14, f[2] - 0.176 * sin(a)],
          ],
          [[0, 1, 2]],
        )
      }
    }
  }
}

// Open sandstone pavilions on the ridge borrow the octagonal drums,
// framed bays and blue tile bands of the monuments near Thatta.
function pavilion(g, u, v, k) {
  const stone = surface('masonry', '#ecac68', 2, 1)
  const p = group(foundation(g, 2, u, v, 5.55 * k, 5.55 * k, stone))
  p.scale.set(k, k, k)
  for (const h of [0.16, 0.46, 3.94, 4.24]) {
    const width = h === 0.16 || h === 4.24 ? 5.81 : 5.42
    box(p, h === 3.94 ? glaze : stone, 0, h, 0, width, 0.3, width)
  }
  for (let j = 0; j < 4; j++) {
    const wall = group(p)
    wall.rotation.y = (j * PI) / 2
    for (const x of [-2.24, 0]) {
      box(wall, stone, x, 2.25, 2.24, 0.34, 3.42, 0.34)
      for (const h of [0.83, 3.44]) box(wall, ivory, x, h, 2.24, 0.53, 0.29, 0.53)
      for (const s of [-1, 1]) {
        const e = x + 1.12
        panel(
          wall,
          stone,
          [e, 3.74, 2.24],
          [e + s * 0.99, 2.92, 2.24],
          [e + s * 0.99, 3.87, 2.24],
          [e, 3.87, 2.24],
        )
        rod(wall, ivory, [e, 3.74, 2.24], [e + s * 0.99, 2.92, 2.24], 0.078, 0.078, 5)
      }
    }
    cyl(wall, ivory, 2.33, 4.79, 2.33, 0.01, 0.234, 0.77, 7)
  }
  cyl(p, glaze, 0, 4.72, 0, 2.28, 2.34, 0.68, 8)
  cyl(p, ivory, 0, 5.08, 0, 2.39, 2.39, 0.17, 12)
  lathe(
    p,
    '#e0a267',
    0,
    5.09,
    0,
    [
      [2.24, 0],
      [2.14, 0.68],
      [1.77, 1.36],
      [1.13, 1.91],
      [0.24, 2.32],
      [0, 2.41],
    ],
    handheld ? 12 : 20,
  )
  cyl(p, ochre, 0, 7.81, 0, 0.042, 0.23, 1.17, 8)
  for (let j = 0; j < 4; j++)
    box(p, j % 2 ? ivory : stone, 0, 0.75 + j * 0.256, 0, 1.94 - j * 0.23, 0.25, 1.12 - j * 0.155)
}

export function fieldEdges(root, i) {
  const g = group(root)
  const seed = rng(731 + i)
  if (i === 2) {
    for (const q of [
      [202, 22, 1.31],
      [210, -11, 1.19],
      [217, -9, 0.61],
      [240, 13, 0.71],
      [244, 22, 1.05],
      [248, -0.95, 0.78],
    ])
      pavilion(g, ...q)
    for (const [u, v] of [
      [202, 12.7],
      [204, 13.1],
      [219, 0.55],
      [226, 12.3],
      [238, 1.36],
      [244, 11.34],
    ]) {
      const p = foundation(g, 2, u, v, 1.74, 2.05, '#b97146')
      for (let k = 0; k < 6; k++)
        box(
          p,
          k === 3 ? glaze : k % 2 ? ivory : ochre,
          0,
          0.11 + k * 0.22,
          0,
          1.68 - k * 0.215,
          0.22,
          1.94 - k * 0.156,
        )
      cyl(p, ochre, 0, 1.51, 0, 0.11, 0.31, 0.41, 8)
    }
  } else {
    // Select sites along the dry edges of the two pond systems. In Goa
    // foundations belong on a terrace, clear of the drop to the one below.
    const plots = []
    for (const side of [-1, 1]) {
      const candidates = []
      for (let u = 189; u <= 232; u += 1.5) {
        const v = 6 + side * (18.82 + seed() * 0.93)
        const slope = Math.abs(height(i, u - 2.96, v) - height(i, u + 2.96, v))
        candidates.push({ u, v, suitability: seed() - slope })
      }
      candidates.sort((a, b) => b.suitability - a.suitability)
      let count = 0
      for (const q of candidates) {
        if (plots.some((p) => Math.hypot(p.u - q.u, p.v - q.v) < 8.4)) continue
        plots.push(q)
        if (++count === (side > 0 ? 2 : 3)) break
      }
      const v = 6 + side * (i ? 13 : 10)
      plots.push({ u: 242.24 + seed() * 0.4, v }, { u: 249.32 + seed() * 0.8, v: v + side * seed() })
    }
    for (const { u, v } of plots) {
      const side = v > 6 ? 1 : -1
      farm(g, i, u, v, 4.45 + seed() * 1.22, side)
      palm(g, i, u - 3.65, v + side * (1 + seed()), 6 + seed() * 4, seed)
      if (!i && u > 240)
        for (let k = 0; k < 4; k++)
          cyl(
            g,
            '#ffedcf',
            u - 1.5 + k,
            height(i, u - 1.5 + k, v - side * 4) + 0.47,
            v - side * 4,
            0.06,
            0.83,
            0.99,
            9,
          )
    }
  }
  bake(g)
}
