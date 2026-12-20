import { rng } from './world.js'
import { handheld } from './mesh.js'
const { sin, cos, PI } = Math
const bone = '#fff1cb',
  bronze = '#e3ae58',
  brown = '#512b22',
  wood = '#ac6439',
  umber = '#2b191d'
const shelves = [
  ['cloth', 'rope', 'drugs'],
  ['resin', 'rope', 'food'],
  ['coffee', 'resin', 'cloth'],
  ['dates', 'resin', 'book'],
  ['cloth', 'food', 'jewels'],
  ['cloth', 'dye', 'book'],
  ['pepper', 'rope', 'drugs'],
  ['tin', 'rope', 'drugs'],
  ['sugar', 'food', 'spices'],
]
const goods = {
  coffee: ['#563122', '#6a3820', '#67402c'],
  dates: ['#762519', '#aa6035', '#be6832'],
  resin: ['#ecb353', '#fcdf94', '#b96135'],
  pepper: ['#41251b', '#704936', '#967253'],
  spices: ['#bb4323', '#da9b28', '#845227'],
  food: ['#d6a125', '#fcdea2', '#af2e1b'],
  sugar: ['#c48a57', '#ffdfa3', '#fff7cf'],
  jewels: ['#358a7f', '#be5548', '#fbe3b6'],
}
// Revolve an ordered set of rings. Each band has its own slip or glaze.
// Repeat the texture once around the vessel, independent of the facet count.
function vessel(m, x, y, z, h, r, color, style, edge = bone, n = handheld ? 8 : 12) {
  const profiles = {
    flask: [
      [0, 0.59],
      [0.1, 0.81],
      [0.57, 1],
      [0.73, 0.79],
      [0.8, 0.38],
      [0.97, 0.38],
      [1, 0.45],
    ],
    bowl: [
      [0, 0.63],
      [0.18, 0.72],
      [0.76, 1],
      [0.88, 1.04],
      [1, 1.01],
    ],
    jar: [
      [0, 0.53],
      [0.16, 0.79],
      [0.64, 1],
      [0.86, 0.74],
      [0.91, 0.52],
      [1, 0.58],
    ],
    bin: [
      [0, 0.75],
      [0.12, 0.84],
      [0.86, 1],
      [0.92, 1.04],
      [1, 1],
    ],
  }
  const rows = profiles[style]
  const at = ([v, w], k) => [x + r * w * cos((2 * PI * k) / n), y + v * h, z + r * w * sin((2 * PI * k) / n)]
  for (let k = 0; k < n; k++) {
    for (let l = 1; l < rows.length; l++) {
      const a = rows[l - 1],
        b = rows[l]
      const rim = l === rows.length - 1
      const weave = style === 'bin' && !rim
      const col = rim ? edge : l === 1 ? brown : color
      m.face(col, at(a, k), at(a, k + 1), at(b, k + 1), at(b, k), weave ? 'cane' : '', 1.8 / n, 0.33)
    }
    m.face(umber, at(rows.at(-1), k), at(rows.at(-1), k + 1), [x, y + h, z])
  }
}

export function planter(m, x, z, size = 1, arid = false) {
  const at = (a, r, h) => [x + size * r * cos(a), 1.34 + size * h, z + size * r * sin(a)]
  vessel(m, x, 1.34, z, 0.59 * size, 0.325 * size, '#b9532e', 'jar', '#d78a4a', 8)
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4 + x,
      length = 0.33 + 0.24 * cos(j * 9),
      height = 0.83 + j * 0.045
    const c = arid ? ['#627131', '#73884a', '#395637'] : ['#467237', '#769a39', '#2a6546']
    const mid = at(a, length * 0.61, height),
      base = at(a, 0.045, 0.54),
      tip = at(a, length + 0.095, height - (j % 4) * 0.083)
    for (const s of [-1, 1]) {
      const brim = at(a + s * (arid ? 0.12 : 0.235), length * 0.62, height - 0.061)
      m.face(c[(j + (s > 0 ? 1 : 0)) % 3], base, brim, tip, mid)
    }
  }
}
function festoon(m, x, z, dye, print, y) {
  const { face, box, drum } = m
  const width = 5.86
  // Each drop bows in the centre and ends in a folded point.
  for (let k = 0; k < 11; k++) {
    const cx = x + (width * (k - 5)) / 11
    const c = k % 2 ? bone : dye
    const a = cx - width / 22,
      b = cx + width / 22
    const h = y - 0.23 - 0.035 * cos(k * 5.8)
    const p = [a, h, z],
      q = [b, h, z],
      tip = [cx, h - 0.114, z - 0.04]
    face(c, [a, y, z], [b, y, z], q, p, 'linen', 0.5, 0.26)
    face(c, p, q, tip)
    face(
      bronze,
      [a, h + 0.047, z - 0.015],
      [b, h + 0.047, z - 0.015],
      [b, h + 0.022, z - 0.019],
      [a, h + 0.022, z - 0.019],
    )
    if (k % 2 === 0) drum(bronze, cx, h - 0.192, z - 0.04, 0.038, 0.099, 0.012, 5)
    for (let l = 0; l < 4; l++) {
      const point = (w, r) => [w, y + r * 0.47 - 0.19 * sin(PI * r) + 0.015 * cos(k * 3), z + 4.44 * r]
      face(c, point(a, l / 4), point(b, l / 4), point(b, (l + 1) / 4), point(a, (l + 1) / 4), 'linen', 1, 0.5)
    }
  }
  box(wood, x, y, z, 6.06, 0.15, 0.15, 'teak')
  face(
    bone,
    [x - 2.94, y, z - 0.079],
    [x + 2.94, y, z - 0.079],
    [x + 2.94, y + 0.14, z - 0.079],
    [x - 2.94, y + 0.14, z - 0.079],
    print,
    3,
    0.11,
  )
  for (const side of [-1, 1]) {
    const a = x + side * 2.55
    box(wood, a, 1.33, z + 0.23, 0.224, y - 1.16, 0.217, 'teak')
    for (const [h, w] of [
      [1.36, 0.34],
      [1.64, 0.28],
      [y - 0.55, 0.3],
      [y - 0.36, 0.38],
      [y - 0.23, 0.46],
    ]) {
      box(h === 1.36 ? brown : dye, a, h, z + 0.23, w, 0.135, w)
      box(bronze, a, h + 0.135, z + 0.23, w, 0.027, w)
    }
    for (let k = 0; k < 4; k++) {
      const h = y - 0.87 + 0.049 * k
      box(k % 2 ? bronze : bone, a, h, z + 0.23, 0.239, 0.034, 0.247)
    }
    face(
      wood,
      [a, y - 0.82, z + 0.17],
      [a, y - 0.62, z + 0.17],
      [a - 0.71 * side, y, z + 0.17],
      [a - 0.94 * side, y, z + 0.17],
      'teak',
    )
  }
}
export function stall(m, p, q, j) {
  const { x, z } = q,
    { box, face, drum } = m,
    i = p.id
  const random = rng(i * 927 + j * 11)
  const kind = shelves[i - 3][j],
    print = i >= 9 ? 'ikat' : i === 7 ? 'ajrak' : i === 8 ? 'madder' : i === 4 ? 'rosette' : 'pinstripe'
  const cloth = kind === 'cloth' || kind === 'dye'
  const spice = goods[kind]
  const dye = [p.palette[2], ['#235952', '#903924', '#a63827'][i % 3], '#a05329'][j]
  const sea = i === 5 || i === 6,
    thatch = i === 9 || i === 10
  const pitch = sea ? 4.94 : 5.01
  if (sea) {
    box(bone, x, pitch, z + 4.14, 7.48, 0.56, 5.97, 'plaster')
    for (let s of [-1, 1]) box(bone, x + s * 3.18, 1.28, z + 4, 0.62, 3.75, 5.66, 'plaster')
    m.arch('#e7b875', x, 1.35, z + 1.25, 5.69, 4.34, 0.55)
    for (let n = -5; n <= 5; n++) box(bone, x + n * 0.636, 5.49, z + 1.3, 0.3, 0.32, 0.3)
  } else if (i !== 8) {
    m.roof(
      thatch ? '#d6ae71' : p.palette[0],
      x,
      pitch,
      z + 3.96,
      7.4,
      6.74,
      thatch ? 2.67 : 1.53,
      thatch ? 1.53 : 0.58,
      thatch ? 'thatch' : 'tile',
    )
    box(wood, x, pitch - 0.04, z + 3.94, 7.45, 0.087, 6.86, 'teak')
    for (let a = -5; a <= 5; a++) box(wood, x + a * 0.646, pitch - 0.29, z + 3.88, 0.136, 0.18, 6.49, 'teak')
  }
  for (const s of [-1, 1]) {
    box(wood, x + s * 2.56, 1.34, z + 5.64, 0.244, 3.54, 0.24, 'teak')
    box(wood, x + s * 2.56, 4.6, z + 3.45, 0.221, 0.24, 4.73, 'teak')
    box(wood, x + s * 2.55, 4.16, z + 1.56, 0.215, 0.565, 0.216, 'teak')
  }
  festoon(m, x, z + 1.33, dye, print, 4.23)
  // Dark shelving backs, lighter worn timber on the edges.
  box('#70372a', x, 1.34, z + 5.89, 5.21, 3.27, 0.138, 'teak')
  for (const n of [-1, 0, 1]) box(wood, x + 1.29 * n, 2.04, z + 5.6, 0.085, 2.57, 0.57, 'teak')
  const colors = ['#277068', '#e2b778', '#a23f28', bone, '#49363d']
  for (let row = 0; row < 3; row++) {
    const y = 2.1 + row * 0.795
    box(wood, x, y, z + 5.596, 5.29, 0.093, 0.622, 'teak')
    box(dye, x, y + 0.052, z + 5.27, 5.2, 0.025, 0.046)
    for (let k = 0; k < 8; k++) {
      const a = x + (k - 3.5) * 0.645
      const color = colors[Math.floor(random() * colors.length)]
      const r = random()
      if (cloth || (kind === 'book' && k % 2) || (kind === 'rope' && row === 2)) {
        for (let l = 0; l < 2 + Math.round(2 * r); l++)
          box(
            l % 2 ? color : bone,
            a,
            0.131 * l + y + 0.096,
            z + 5.59,
            0.51 + random() * 0.09,
            0.128,
            0.5,
            l % 2 ? 'linen' : print,
          )
      } else if (kind === 'rope' && k % 3) {
        for (let t = 0; t < 3; t++)
          drum('#e7b775', a, y + 0.098 + t * 0.146, z + 5.596, 0.26, 0.129, 0.277, 9, 'cane')
        box(dye, a, y + 0.093, z + 5.33, 0.063, 0.445, 0.052)
      } else {
        const h = 0.295 + 0.231 * r
        vessel(
          m,
          a,
          y + 0.092,
          z + 5.564,
          h,
          0.165 + 0.054 * r,
          color,
          kind === 'drugs' ? 'flask' : k % 3 ? 'jar' : 'bin',
          k % 3 ? bone : dye,
          8,
        )
        if (k % 3 || kind === 'drugs') {
          drum('#af7e49', a, y + 0.092 + h, z + 5.564, 0.086, 0.06, 0.09, 7)
          if (k % 2)
            drum(
              k % 3 ? bronze : bone,
              a,
              y + 0.093 + h * 0.55,
              z + 5.564,
              0.158 + 0.054 * r,
              0.025,
              0.163 + 0.054 * r,
              8,
            )
        }
      }
    }
  }
  // A patterned counter cloth and a narrow band of selvedge with fringe.
  box('#965b3c', x, 1.34, z + 3.17, 5.15, 0.816, 1.31, 'teak')
  box(wood, x, 2.155, z + 3.17, 5.31, 0.127, 1.409, 'teak')
  for (let n = -3; n <= 3; n++) box(wood, x + n * 0.72, 1.36, z + 2.497, 0.046, 0.795, 0.05, 'teak')
  box(bronze, x, 2.14, z + 2.446, 5.26, 0.029, 0.048)
  const a = x - 1.94,
    b = x + 0.35
  face(
    bone,
    [a, 1.551, z + 2.409],
    [b, 1.551, z + 2.409],
    [b, 2.29, z + 2.432],
    [a, 2.29, z + 2.432],
    print,
    1.33,
    0.44,
  )
  for (const h of [1.556, 1.625, 2.215]) box(dye, (a + b) / 2, h, z + 2.4, b - a, 0.032, 0.03)
  for (let n = 0; n < 32; n++)
    box(n % 3 ? bone : dye, a + n * 0.073, 1.457 + 0.013 * cos(n), z + 2.4, 0.019, 0.101, 0.018)
  // Reserve a clear space in front of the merchant and room for the portrait camera.
  for (let k = 0; k < 7; k++) {
    const u = x + (k - 3) * 0.65,
      v = z + 2.93,
      y = 2.282
    if (k === 4 || k === 5) continue
    if (cloth || kind === 'book') {
      for (let n = 0; n < 2 + (k % 3); n++)
        box(n % 2 ? colors[k % 4] : bone, u, y + n * 0.114, v, 0.618, 0.112, 0.681, n % 2 ? 'linen' : print)
      box(dye, u, y, v, 0.046, (2 + (k % 3)) * 0.114, 0.686)
    } else if (kind === 'rope' && k % 2 === 0) {
      for (let l = 0; l < 4; l++)
        drum(l % 2 ? '#e6a859' : '#c7883f', u, y + l * 0.09, v, 0.29, 0.083, 0.28, 12, 'cane')
      box(brown, u, y, v, 0.062, 0.371, 0.592)
    } else if (kind === 'tin') {
      for (let l = 0; l < 3; l++) {
        box('#566265', u, y + 0.124 * l, v, 0.516 - 0.08 * l, 0.121, 0.51)
        box('#afbfbb', u, y + 0.124 * l + 0.098, v, 0.518 - 0.08 * l, 0.019, 0.516)
      }
    } else if (spice) {
      const h = k % 3 ? 0.176 : 0.338
      vessel(m, u, y, v, h, 0.301, k % 3 ? '#9e4829' : '#dfa862', k % 3 ? 'bowl' : 'bin', bone)
      const col = spice[k % 3]
      drum(col, u, y + h - 0.012, v, 0.282, 0.115, 0.1, 10)
      for (let l = 0; l < (handheld ? 5 : 15); l++) {
        const r = 0.228 * Math.sqrt(l / 15)
        drum(
          l % 4 ? col : spice[(k + 1) % 3],
          u + r * sin(l * 2.41),
          y + h + 0.095 - r * 0.49,
          v + r * cos(l * 2.41),
          0.051,
          0.064,
          0.025,
          5,
        )
      }
    } else {
      vessel(m, u, y, v, 0.348 + 0.147 * (k % 3), 0.183, colors[(k + 1) % 5], 'flask', bronze)
      vessel(m, u + 0.153, y, v + 0.365, 0.317, 0.123, bone, 'jar', wood)
    }
  }
  // Scale beam, two hanging brass pans and their cords.
  const pole = x + 1.47
  drum(wood, pole, 2.282, z + 2.975, 0.12, 0.089, 0.08, 10)
  drum(bronze, pole, 2.355, z + 2.975, 0.033, 0.68, 0.021, 8)
  box(brown, pole, 2.919, z + 2.975, 1.04, 0.049, 0.056)
  for (const s of [-1, 1]) {
    const dx = pole + s * 0.43
    for (const t of [-1, 1])
      face(
        brown,
        [dx, 2.95, z + 2.96],
        [dx + 0.014, 2.95, z + 2.96],
        [dx + 0.174 * t + 0.014, 2.521, z + 2.96],
        [dx + 0.174 * t, 2.521, z + 2.96],
      )
    drum(bronze, dx, 2.465, z + 2.96, 0.073, 0.071, 0.193, 10)
    // Hang goods at the outer edges, clear of the seller.
    for (let n = 0; n < 3; n++) {
      const u = x + s * (1.91 + n * 0.211),
        v = z + 2.21
      const l = 0.57 + 0.185 * sin(n * 13.4 + s)
      box(bone, u, 4.04 - l, v, 0.018, l + 0.28, 0.02)
      if (kind === 'rope') {
        for (let k = 0; k < 9; k++) {
          const t = (2 * PI * k) / 9,
            b = t + (2 * PI) / 9
          const at = (a, r) => [u + cos(a) * r, 3.881 - l + sin(a) * r * 1.5, v + n * 0.03]
          face(k % 2 ? '#ba7536' : '#e5af64', at(t, 0.142), at(b, 0.142), at(b, 0.207), at(t, 0.207))
        }
      } else if (cloth || kind === 'book') {
        box(n === 0 ? bone : n === 1 ? dye : bronze, u, 3.28 - l, v, 0.22, 0.93, 0.07, n ? 'linen' : print)
      } else {
        for (let k = 0; k < 5; k++)
          drum(
            n === 1 ? '#ce5723' : bone,
            u + 0.029 * cos(k * 2.4),
            3.925 - l - k * 0.085,
            v,
            0.073,
            0.124,
            0.026,
            6,
          )
      }
    }
  }
  planter(m, x - 2.32, z + 1.96, 1.22, sea)
  vessel(m, x + 2.33, 1.342, z + 1.947, 0.786, 0.372, '#b4572e', 'jar', bone)
  vessel(m, x + 1.83, 1.342, z + 1.96, 0.47, 0.239, '#327972', 'jar', bronze)
}
