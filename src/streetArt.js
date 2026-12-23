// What makes a street in one port look unlike a street in another: how the
// walls are finished, what stands at the door, and what hangs across the lane.
// Everything here hangs from a house or lies flat, so it needs no footprint.
import { handheld } from './mesh.js'
import { kit } from './landmarkArt.js'
import { rng } from './world.js'
const { cos, sin, PI, hypot, abs, min, floor } = Math
const TAU = PI * 2
const white = '#fff8ea',
  teak = '#6b3b26',
  dark = '#2b1d1c',
  gilt = '#e2a93c',
  red = '#b5362a'

// [colour, material] for the six kinds of house in each town.
const skins = {
  // Limewashed coral, some of it tinted.
  3: [
    [white, 'wash'],
    ['#e9a58c', 'wash'],
    ['#f3d488', 'wash'],
    [white, 'wash'],
    ['#b7cfca', 'wash'],
    ['#f6e7cd', 'wash'],
  ],
  // Coral rag, bare or plastered.
  4: [
    ['#e9d8b9', 'masonry'],
    [white, 'wash'],
    ['#f2dfbb', 'wash'],
    ['#dcc6a0', 'masonry'],
    [white, 'wash'],
    ['#e8cfa4', 'wash'],
  ],
  // White gypsum over brick.
  5: [
    [white, 'wash'],
    ['#fbeed6', 'wash'],
    ['#d89b72', 'masonry'],
    [white, 'wash'],
    ['#ecd2a9', 'wash'],
    ['#fff3dd', 'wash'],
  ],
  // Mud plaster the colour of the hills, with a few white houses.
  6: [
    ['#dcb585', 'wash'],
    ['#e9cda0', 'wash'],
    ['#cf9f6e', 'wash'],
    ['#fbefd8', 'wash'],
    ['#d8ab78', 'wash'],
    ['#e4c190', 'wash'],
  ],
  // Brick and carved timber.
  7: [
    ['#c98660', 'masonry'],
    ['#f2cf98', 'plaster'],
    ['#a8623e', 'teak'],
    ['#e9b98a', 'plaster'],
    ['#c07a55', 'masonry'],
    ['#f6e1b8', 'plaster'],
  ],
  // Polished shell lime and red mud.
  8: [
    ['#fffaf0', 'wash'],
    ['#cf8258', 'wash'],
    ['#fff4df', 'wash'],
    ['#e6b06f', 'wash'],
    ['#c4744c', 'wash'],
    ['#fffaf0', 'wash'],
  ],
  9: [
    ['#b97846', 'teak'],
    ['#9d5f3a', 'teak'],
    ['#c68650', 'teak'],
    ['#8c5233', 'teak'],
    ['#b97846', 'teak'],
    ['#a96a40', 'teak'],
  ],
  10: [
    ['#f4dcb8', 'wash'],
    ['#dd9370', 'wash'],
    [white, 'wash'],
    ['#c7885c', 'teak'],
    ['#c3cfa9', 'wash'],
    ['#f0c78e', 'wash'],
  ],
  11: [
    [white, 'wash'],
    ['#bf7356', 'masonry'],
    ['#fbf0da', 'wash'],
    ['#f3ddb8', 'wash'],
    ['#b56a4e', 'masonry'],
    [white, 'wash'],
  ],
}
export const skin = (i, type) => skins[i][type]

// Light and haze. [fog, sunlight, fog thickness]
export const air = {
  3: ['#bfe4e6', '#ffecca', 0.92],
  4: ['#b6dfd4', '#ffe8bf', 1],
  5: ['#f5dfc4', '#ffe3b6', 0.96],
  6: ['#f4d6b4', '#ffdcaa', 0.92],
  7: ['#dcd9bf', '#ffdca6', 1.12],
  8: ['#c3e4ea', '#fff1d4', 0.9],
  9: ['#a6d1bf', '#ffecc4', 1.12],
  10: ['#b3d9d2', '#ffe7bb', 1.02],
  11: ['#c4d5cb', '#ffe0ae', 1.1],
}
// Deck boards and pier stone. [boards, rail and posts, stone]
export const pier = {
  3: ['#fff0cf', teak, '#e9d9b8'],
  4: ['#f6e0b4', '#8a5a38', '#dcc6a0'],
  5: ['#e9dcc4', '#a88058', '#e0c79b'],
  6: ['#f3d5a4', '#8c6242', '#cfa67c'],
  7: ['#ffe7b8', teak, '#c98c66'],
  8: ['#ffe7b8', teak, '#d9b48c'],
  9: ['#ffe39a', '#b98a48', '#97724c'],
  10: ['#e8c9a4', '#7d3a2a', '#9a5541'],
  11: ['#c9b39c', '#f1e6d2', '#836b58'],
}
export const paving = {
  3: '#eadbbb',
  4: '#dfcba6',
  5: '#e2c79c',
  6: '#cfa884',
  7: '#c98f6b',
  8: '#e8c397',
  9: '#bfae84',
  10: '#c08d74',
  11: '#ac978a',
}

// Bare earth, worn lanes and beach. [town ground, lane, sand as red green blue]
export const soil = {
  3: ['#e3cfa2', '#f0dfb8', [0.98, 0.85, 0.62]],
  4: ['#cf9763', '#dfae7c', [0.95, 0.8, 0.56]],
  5: ['#e0cda6', '#eedcb8', [0.9, 0.74, 0.5]],
  6: ['#cda071', '#e2b98a', [0.82, 0.62, 0.41]],
  7: ['#b28c62', '#cdaa7e', [0.74, 0.58, 0.38]],
  8: ['#d2925f', '#e0ab78', [0.93, 0.72, 0.42]],
  9: ['#95a74d', '#d3b583', [0.8, 0.62, 0.38]],
  10: ['#c68a5e', '#d9a87c', [0.8, 0.6, 0.38]],
  11: ['#a08a66', '#bfa884', [0.64, 0.51, 0.35]],
}

function lantern(k, x, y, z, r, c = '#d2402c') {
  k.lathe(
    [gilt, c, c, gilt],
    x,
    y,
    z,
    [
      [r * 0.4, 0],
      [r * 0.5, r * 0.2],
      [r, r * 0.8],
      [r * 0.5, r * 1.45],
      [r * 0.36, r * 1.65],
    ],
    handheld ? 6 : 9,
  )
  k.rod(dark, [x, y + r * 1.6, z], [x, y + r * 2.6, z], 0.02)
}
// A bay of turned lattice on brackets, as wide as one window.
function bay(k, x, y, z, w, h, c, trim, depth = 1.05) {
  const v = z - depth
  k.box(trim, x, y - 0.14, z - depth / 2, w + 0.2, 0.14, depth + 0.1)
  k.face(
    '#f0c48f',
    [x - w / 2, y, v],
    [x + w / 2, y, v],
    [x + w / 2, y + h, v],
    [x - w / 2, y + h, v],
    'lattice',
    w * 0.7,
    h * 0.7,
  )
  for (const s of [-1, 1]) {
    const u = x + (s * w) / 2
    k.face('#d8a872', [u, y, z], [u, y, v], [u, y + h, v], [u, y + h, z], 'lattice', 0.7, h * 0.7)
    k.box(c, u, y, v, 0.12, h, 0.12)
    k.face(trim, [u, y - 0.14, z], [u, y - 0.14, v + 0.2], [u, y - 0.9, z], null)
  }
  for (const q of [0, h * 0.42]) k.box(c, x, y + q, v - 0.02, w + 0.06, 0.1, 0.08)
  k.face(
    c,
    [x - w / 2 - 0.14, y + h, v - 0.16],
    [x + w / 2 + 0.14, y + h, v - 0.16],
    [x + w / 2 + 0.05, y + h + 0.42, z],
    [x - w / 2 - 0.05, y + h + 0.42, z],
  )
}
function halfMoon(k, x, y, z, r, colours) {
  const n = 6
  for (let j = 0; j < n; j++) {
    const a = (j / n) * PI,
      b = ((j + 1) / n) * PI
    k.face(
      colours[j % colours.length],
      [x, y, z],
      [x + r * cos(a), y + r * sin(a), z],
      [x + r * cos(b), y + r * sin(b), z],
      null,
    )
  }
  for (let j = 0; j < n; j++) {
    const a = (j / n) * PI,
      b = ((j + 1) / n) * PI,
      R = r * 1.24
    const p = (t, q) => [x + q * cos(t), y + q * sin(t), z - 0.03]
    k.face(white, p(a, r), p(b, r), p(b, R), p(a, R))
  }
}
const fronts = {
  3(k, w, d, h, b, R) {
    const z = -d / 2
    // Painted plinth, cornice and door surround; stone spouts drain the roof.
    const trim =
      b.type === 0 || b.type === 3 ? ['#d98a72', '#e0b04e', '#5f9ea0'][floor(b.shade * 2.99)] : white
    k.box(trim, 0, 0, 0, w + 0.14, 0.72, d + 0.14)
    k.box(trim, 0, h - 0.42, 0, w + 0.3, 0.3, d + 0.3)
    k.doorway(trim, 0, 0, z - 0.06, 1.7, 2.75, teak, false)
    for (const s of [-1, 1]) {
      k.box('#e9d9b8', s * w * 0.24, h - 0.18, z - 0.45, 0.22, 0.16, 0.95)
      if (b.floors > 1) k.box(trim, s * w * 0.302, 4.1, z - 0.32, 1.5, 0.12, 0.62)
    }
    if (R() < 0.5) mat(k, 0, 2.95, z, 2.7, '#dfb56f')
  },
  4(k, w, d, h, b) {
    const z = -d / 2
    // A carved double door under a heavy lintel, with stone seats beside it.
    k.box('#5b3222', 0, 0, z - 0.1, 2.5, 3.1, 0.24)
    k.box('#7d4a2d', 0, 0, z - 0.2, 1.66, 2.5, 0.14, 'panels')
    k.box(gilt, 0, 0, z - 0.3, 0.12, 2.5, 0.06)
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++) k.box(gilt, s * 0.46, 0.42 + j * 0.56, z - 0.3, 0.13, 0.13, 0.09)
    k.lathe(
      '#7a4a30',
      0,
      2.62,
      z - 0.24,
      [
        [1.14, 0],
        [0, 0.03],
      ],
      10,
    )
    for (const s of [-1, 1]) k.box('#efe2c8', s * (w * 0.25 + 0.55), 0, z - 0.45, w * 0.5 - 1.7, 0.52, 0.78)
    if (b.floors > 1 && b.type % 2) bay(k, 0, 3.75, z, min(w * 0.72, 4.4), 2.1, '#7d4a2d', '#5b3222', 1.15)
  },
  5(k, w, d, h, b, R) {
    const z = -d / 2,
      n = handheld ? 7 : 12
    // Bands of cut gypsum mark each floor. Lattice bays shade the upper rooms.
    for (let f = 1; f <= b.floors; f++) {
      const y = f * 3.49 - 0.42
      for (let j = 0; j < n; j++) {
        const a = -w / 2 + (j * w) / n,
          c = a + w / n
        k.face(white, [a, y, z - 0.08], [c, y, z - 0.08], [(a + c) / 2, y + 0.5, z - 0.08], null)
      }
      k.box(white, 0, y - 0.16, z - 0.03, w + 0.1, 0.16, 0.16)
      for (const s of [-1, 0, 1])
        if (f > 1 || s)
          halfMoon(k, s * w * 0.302, f * 3.49 - 1.02, z - 0.07, 0.5, ['#e7b54a', '#4f9b9d', '#c4573d'])
    }
    if (b.floors > 1) bay(k, (R() < 0.5 ? -1 : 1) * w * 0.27, 3.95, z, 1.9, 2.15, '#7a4a30', '#5b3222')
    if (b.floors > 2) bay(k, 0, 7.45, z, 2.1, 2.05, '#7a4a30', '#5b3222')
  },
  6(k, w, d, h, b, R) {
    const z = -d / 2,
      c = b.type === 3 ? white : '#edd3a6'
    // Stepped points at the corners and a studded door.
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        k.box(c, u * (w / 2 - 0.36), h + 0.5, v * (d / 2 - 0.36), 0.74, 0.62, 0.74)
        k.box(c, u * (w / 2 - 0.3), h + 1.12, v * (d / 2 - 0.3), 0.42, 0.46, 0.42)
      }
    k.doorway(c, 0, 0, z - 0.07, 1.62, 2.7, '#5a3625')
    for (let j = 0; j < 6; j++)
      k.box(gilt, (j % 2 ? 0.34 : -0.34) * 1, 0.5 + floor(j / 2) * 0.62, z - 0.2, 0.11, 0.11, 0.07)
    for (const s of [-1, 1]) k.box('#7c5a3e', s * w * 0.32, h - 0.35, z - 0.42, 0.16, 0.14, 0.95)
    // Palm-rib shelter for sleeping on the roof.
    if (b.shade > 0.55) {
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          k.rod(
            '#a9814f',
            [u * w * 0.2 - w * 0.12, h + 0.2, v * d * 0.2],
            [u * w * 0.2 - w * 0.12, h + 2.1, v * d * 0.2],
            0.06,
          )
      k.box('#c79a58', -w * 0.12, h + 2.06, 0, w * 0.52, 0.14, d * 0.52, 'thatch')
    }
    if (R() < 0.4) mat(k, 0, 2.85, z, 2.9, '#cfa263')
  },
  7(k, w, d, h, b, R) {
    const z = -d / 2,
      wood = '#8d5231'
    // A carved gallery on brackets, with a little curved roof of its own.
    if (b.floors > 1 && b.type !== 2) {
      const W = min(w * 0.6, 3.7)
      bay(k, 0, 3.72, z, W, 1.95, wood, '#5b3222', 1.25)
      k.gable('#b5573a', 0, 6.05, z - 0.6, W + 0.9, 1.9, 0.62, { hip: 0.5, lift: 0.3 })
    }
    if (b.type === 2 || b.type === 0)
      for (let j = -2; j <= 2; j++) {
        k.box('#6a3a24', (j * w) / 4.3, 0, z - 0.12, 0.24, h, 0.2, 'teak')
        k.box('#c98a4c', (j * w) / 4.3, h - 0.75, z - 0.3, 0.3, 0.6, 0.5, '', 0.24, 0.2)
      }
    // Mango leaves and marigolds over the door.
    toran(k, 0, 2.95, z - 0.24, 2.1, R)
    k.box('#e8c596', 0, 0, z - 0.42, 2.3, 0.3, 0.72)
  },
  8(k, w, d, h, b, R) {
    const z = -d / 2
    // The pial: a raised seat along the front, its edge striped for the goddess.
    k.box('#f3dfbd', 0, 0, z - 0.62, w, 0.55, 1.14)
    const n = handheld ? 6 : 13
    for (let j = 0; j < n; j++)
      k.box(j % 2 ? '#fff6e4' : '#b8432f', -w / 2 + ((j + 0.5) * w) / n, 0.02, z - 1.2, w / n, 0.5, 0.04)
    for (const s of [-1, -0.36, 0.36, 1])
      k.lathe(
        ['#c98f5c', '#9d5c3b', '#c98f5c'],
        s * (w / 2 - 0.3),
        0.55,
        z - 0.98,
        [
          [0.24, 0],
          [0.16, 0.3],
          [0.17, 2.1],
          [0.3, 2.4],
        ],
        7,
      )
    k.face(
      '#c9924f',
      [-w / 2 - 0.3, 2.86, z - 1.62],
      [w / 2 + 0.3, 2.86, z - 1.62],
      [w / 2 + 0.2, 3.75, z],
      [-w / 2 - 0.2, 3.75, z],
      b.type % 2 ? 'thatch' : 'tile',
      w * 0.3,
      3,
    )
    k.box('#dcb380', 0, 0.02, z - 1.46, 1.7, 0.26, 0.5)
    kolam(k, 0, z - 2.9, 0.95, R)
    if (R() < 0.5) toran(k, 0, 2.72, z - 1.5, 1.7, R)
  },
  9(k, w, d, h, b, R) {
    const z = -d / 2
    // Carved gable boards, a rail along the porch and strings of pepper.
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.52)
      k.face(
        '#c98d3e',
        [x, h + 0.05, -d * 0.36],
        [x, h + 0.05, d * 0.36],
        [x, h + 2.5, 0],
        null,
        'lattice',
        2,
        1,
      )
      k.rod(gilt, [x, h + 3.55, 0], [x, h + 4.7, 0], 0.07, 0.02)
    }
    k.box('#c98d3e', 0, h - 0.34, z - 0.4, w + 0.5, 0.24, 0.1)
    if (R() < 0.6)
      for (let j = 0; j < 5; j++)
        k.box(
          j % 2 ? '#5b2c1d' : '#a8402a',
          -w * 0.34 + j * 0.3,
          h - 1.5 - 0.2 * (j % 3),
          z - 0.42,
          0.13,
          1.1,
          0.13,
        )
    if (R() < 0.55) pepperMat(k, w * 0.12, z - 3.4, 2.5, R)
  },
  10(k, w, d, h, b, R) {
    const z = -d / 2
    if (b.type === 3) return
    if (b.type % 2 === 0) {
      // A Chinese shop-house: red couplets, a name board and paired lanterns.
      for (const s of [-1, 1]) {
        k.box(red, s * 1.16, 0.2, z - 0.14, 0.36, 2.3, 0.07)
        for (let j = 0; j < 4; j++) k.box(gilt, s * 1.16, 0.45 + j * 0.5, z - 0.19, 0.17, 0.2, 0.04)
        lantern(k, s * 1.75, 2.12, z - 0.72, 0.34)
        k.rod(teak, [s * 1.75, 2.98, z], [s * 1.75, 2.98, z - 0.8], 0.045)
      }
      k.box('#3a211a', 0, 2.7, z - 0.18, 2.3, 0.56, 0.14)
      k.box(gilt, 0, 2.82, z - 0.27, 1.5, 0.3, 0.04)
      // The ridge ends curl up.
      for (const s of [-1, 1])
        k.face(
          '#3d8a72',
          [s * (w / 2 - 0.4), h + 2.15, 0],
          [s * (w / 2 + 0.55), h + 2.2, 0],
          [s * (w / 2 + 1.15), h + 3.15, 0],
          null,
        )
    } else {
      k.box('#efe0c4', 0, 0, z - 0.5, w * 0.92, 0.3, 0.9)
      for (const s of [-1, 1]) k.box('#1c6865', s * w * 0.34, 0.3, z - 0.5, 1.5, 0.45, 0.46)
      k.doorway(white, 0, 0.3, z - 0.07, 1.6, 2.5, '#1c6865', false)
    }
  },
  11(k, w, d, h, b, R) {
    const z = -d / 2,
      brick = b.type === 1 || b.type === 4
    // The stoep, with a bench at each side of the door.
    k.box('#a8543c', 0, 0, z - 0.55, w * 0.94, 0.3, 1.02, 'masonry')
    for (const s of [-1, 1]) {
      k.box('#f3ead8', s * w * 0.32, 0.3, z - 0.42, 1.4, 0.44, 0.42)
      k.box('#f3ead8', s * w * 0.47, 0.3, z - 0.55, 0.12, 0.95, 0.98)
    }
    k.doorway(brick ? white : '#a8543c', 0, 0.3, z - 0.07, 1.6, 2.5, '#1b4f49', false)
    // Shutters in halves of red and white.
    for (let f = 0; f < b.floors; f++)
      for (const s of [-1, 1]) {
        const y = f * 3.49 + 0.95
        for (const e of [-1, 1]) {
          const x = s * w * 0.302 + e * 0.83
          k.face(
            white,
            [x - 0.25, y, z - 0.12],
            [x + 0.25, y, z - 0.12],
            [x - 0.25, y + 1.46, z - 0.12],
            null,
          )
          k.face(
            red,
            [x + 0.25, y, z - 0.12],
            [x + 0.25, y + 1.46, z - 0.12],
            [x - 0.25, y + 1.46, z - 0.12],
            null,
          )
        }
      }
    if (b.floors > 1 && b.type % 3) {
      // A hoist beam in the gable for the attic store.
      k.box(teak, 0, h + 1.7, z - 0.8, 0.2, 0.22, 1.6)
      k.rod('#c8a068', [0, h + 1.7, z - 1.5], [0, h - 0.6 - 2 * R(), z - 1.5], 0.03)
    }
  },
}
function mat(k, x, y, z, w, c) {
  k.face(
    c,
    [x - w / 2, y - 0.42, z - 1.7],
    [x + w / 2, y - 0.42, z - 1.7],
    [x + w / 2, y + 0.24, z - 0.02],
    [x - w / 2, y + 0.24, z - 0.02],
    'cane',
    w * 0.5,
    0.8,
  )
  for (const s of [-1, 1])
    k.rod('#a9814f', [x + (s * w) / 2, 0, z - 1.62], [x + (s * w) / 2, y - 0.4, z - 1.62], 0.05)
}
function toran(k, x, y, z, w, R) {
  const n = handheld ? 5 : 9
  for (let j = 0; j < n; j++) {
    const u = x + ((j + 0.5) / n - 0.5) * w,
      l = 0.26 + 0.1 * (j % 2) + 0.05 * R()
    k.face(j % 2 ? '#4d8a3e' : '#ef9a24', [u - w / n / 2, y, z], [u + w / n / 2, y, z], [u, y - l, z], null)
  }
  k.box('#ef9a24', x, y, z, w, 0.09, 0.07)
}
// Rice-flour figures drawn on the ground before sunrise.
function kolam(k, x, z, r, R) {
  const n = 8,
    twist = R() * TAU,
    y = 0.045
  const ring = (a, q) => [x + q * cos(a + twist), y, z + q * sin(a + twist)]
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU,
      b = ((j + 0.5) / n) * TAU,
      c = ((j + 1) / n) * TAU
    k.face('#fffdf4', ring(a, r * 0.56), ring(b, r), ring(b, r * 0.86), null)
    k.face('#fffdf4', ring(c, r * 0.56), ring(b, r), ring(b, r * 0.86), null)
    k.face('#fff3da', ring(a, r * 0.42), ring(b, r * 0.22), ring(b, r * 0.12), null)
  }
}
function pepperMat(k, x, z, w, R) {
  k.box('#d9b46c', x, 0.02, z, w, 0.04, w * 0.72, 'cane')
  for (let j = 0; j < 4; j++) {
    const u = x + ((j % 2) - 0.5) * w * 0.46,
      v = z + (floor(j / 2) - 0.5) * w * 0.36
    k.lathe(
      j % 3 ? '#4a2a1c' : '#97422b',
      u,
      0.05,
      v,
      [
        [w * 0.17, 0],
        [0, 0.14 + 0.08 * R()],
      ],
      7,
    )
  }
}

export function dress(m, plan, b, top) {
  const R = rng(floor(abs(b.x * 71 + b.z * 13)) + plan.i * 97)
  // Turn the working frame so z− is the street.
  const k = kit(m, b.x, 1.34, b.z, b.side < 0 ? 0 : PI)
  fronts[plan.i]?.(k, b.w, b.d, top - 1.34, b, R)
}

// Lines across a lane between two facing houses.
const lines = {
  3: ['cloth', [white, '#a9443a', '#4d8f94']],
  4: ['cloth', [white, '#c7843f', '#7a3b2b']],
  5: ['shade', ['#c4573d', white]],
  6: ['shade', ['#cfa263', '#b98a50']],
  7: ['flowers', ['#ef9a24', '#f6c545', '#4d8a3e']],
  8: ['cloth', ['#31446f', '#b8432f', white]],
  10: ['lantern', ['#d2402c', '#e2a93c']],
  11: ['cloth', [white, '#cfd8dc', '#31446f']],
}
export function acrossLanes(m, plan) {
  const style = lines[plan.i]
  if (!style) return
  const [type, colours] = style,
    spans = []
  for (const a of plan.blocks) {
    if (a.side !== 1) continue
    const front = a.z + a.d / 2
    const b = plan.blocks.find(
      (b) =>
        b.side === -1 && abs(b.x - a.x) < 2.6 && b.z - b.d / 2 - front > 3 && b.z - b.d / 2 - front < 13.5,
    )
    if (b)
      spans.push({
        x: (a.x + b.x) / 2,
        z0: front,
        z1: b.z - b.d / 2,
        near: min(...plan.stops.slice(0, 4).map((q) => hypot(q.x - a.x, q.z - front))),
      })
  }
  spans.sort((a, b) => a.near - b.near)
  for (const { x, z0, z1 } of spans.slice(0, handheld ? 5 : 16)) {
    m.cell(x, z0)
    const k = kit(m, x, 1.34, 0),
      R = rng(floor(abs(x * 31 + z0 * 7))),
      n = 7,
      y = 4.7
    const at = (t) => [x * 0, y - 0.75 * sin(t * PI), z0 + (z1 - z0) * t]
    if (type === 'shade') {
      // Strips of cloth or matting keep the sun off the lane.
      for (let j = 0; j < n; j++) {
        const a = at(j / n),
          b = at((j + 0.86) / n)
        k.face(
          colours[j % 2],
          [-1.5, a[1], a[2]],
          [1.5, a[1] + 0.1, a[2]],
          [1.5, b[1] + 0.1, b[2]],
          [-1.5, b[1], b[2]],
          plan.i === 6 ? 'cane' : 'canvas',
          1.4,
          0.7,
        )
      }
      continue
    }
    for (let j = 0; j < n; j++) k.rod('#8a6a46', at(j / n), at((j + 1) / n), 0.022)
    if (type === 'lantern')
      for (let j = 1; j < 5; j++) lantern(k, 0, at(j / 5)[1] - 0.72, at(j / 5)[2], 0.26, colours[j % 2])
    else if (type === 'flowers')
      for (let j = 0; j < (handheld ? 10 : 22); j++) {
        const p = at((j + 0.5) / (handheld ? 10 : 22)),
          l = 0.3 + 0.24 * (j % 3 === 0)
        k.face(colours[j % 3], [0, p[1], p[2] - 0.2], [0, p[1], p[2] + 0.2], [0, p[1] - l, p[2]], null)
      }
    else
      for (let j = 0; j < 4; j++) {
        const p = at((j + 0.6) / 4.3),
          w = 0.62,
          l = 1 + 0.5 * R()
        k.face(
          colours[floor(R() * 3)],
          [0, p[1], p[2] - w],
          [0, p[1], p[2] + w],
          [0.12, p[1] - l, p[2] + w],
          [0.1, p[1] - l, p[2] - w],
          'canvas',
          0.6,
          0.6,
        )
      }
  }
}

// The covers over the market counters. Local z− is the customer's side.
export function canopy(m, p, x, z, j) {
  const i = p.id,
    k = kit(m, x, 1.34, z + 3.96)
  const strips = (colours, y, rise, front, back, w = 7.4, mat = 'canvas') => {
    const n = 9
    for (let q = 0; q < n; q++) {
      const a = (q / n - 0.5) * w,
        b = ((q + 1) / n - 0.5) * w,
        c = colours[q % colours.length]
      k.face(c, [a, y, front], [b, y, front], [b, y + rise, 0.6], [a, y + rise, 0.6], mat, 0.5, 1)
      k.face(c, [a, y + 0.12, back], [b, y + 0.12, back], [b, y + rise, 0.6], [a, y + rise, 0.6], mat, 0.5, 1)
      k.face(c, [a, y, front], [b, y, front], [(a + b) / 2, y - 0.44, front - 0.03], null, mat)
    }
  }
  if (i === 3) {
    // An old sail over a ridge pole.
    strips(['#fff3da', '#fff3da', '#4f9296'], 3.62, 1.35, -3.5, 3.4)
    for (const s of [-1, 1]) k.rod('#a9814f', [s * 3.5, 0, 0.6], [s * 3.5, 5.3, 0.6], 0.09)
    k.rod('#a9814f', [-3.9, 5, 0.6], [3.9, 5, 0.6], 0.09)
  } else if (i === 4) {
    k.gable('#d3a55e', 0, 3.6, 0, 7.8, 7.2, 3.1, { hip: 2, mat: 'thatch' })
    for (const s of [-1, 1]) k.rod('#8a5a38', [s * 3.3, 0, -2.9], [s * 3.3, 3.7, -2.9], 0.11)
  } else if (i === 6) {
    k.gable('#c79a58', 0, 3.62, 0, 7.8, 7, 1.3, { hip: 1, mat: 'thatch' })
    for (const s of [-1, 1]) {
      k.rod('#8c6242', [s * 3.3, 0, -2.9], [s * 3.3, 3.7, -2.9], 0.12)
      // Dates hang from the eaves.
      for (let n = 0; n < 3; n++)
        k.lathe(
          '#7a2f1c',
          s * (1.4 + n * 0.9),
          2.72,
          -3.2,
          [
            [0.05, 0],
            [0.21, 0.3],
            [0.05, 0.78],
          ],
          6,
        )
    }
  } else if (i === 7) {
    // A cloth pavilion drawn up to one point.
    const n = 16,
      c = [red, '#f0c25a', '#31446f', '#f0c25a']
    const edge = (q) => {
      const t = ((q + 2) / n) * 4,
        f = floor(t) % 4,
        r = t - floor(t)
      const [a, b] = [
        [
          [3.8, 3.5],
          [-3.8, 3.5],
        ],
        [
          [-3.8, 3.5],
          [-3.8, -3.5],
        ],
        [
          [-3.8, -3.5],
          [3.8, -3.5],
        ],
        [
          [3.8, -3.5],
          [3.8, 3.5],
        ],
      ][f]
      return [a[0] + (b[0] - a[0]) * r, 3.66 - 0.24 * sin(r * PI), a[1] + (b[1] - a[1]) * r]
    }
    for (let q = 0; q < n; q++) {
      const a = edge(q),
        b = edge(q + 1),
        mid = (v) => [v[0] * 0.4, 4.5, v[2] * 0.4]
      k.face(c[q % 4], a, b, mid(b), mid(a), 'canvas', 0.6, 0.8)
      k.face(c[q % 4], mid(a), mid(b), [0, 6.1, 0], null, 'canvas')
      k.face(c[(q + 1) % 4], a, b, [(a[0] + b[0]) / 2, 3.12, (a[2] + b[2]) / 2], null, 'canvas')
    }
    k.spike(gilt, 0, 6, 0, 0.42)
    for (const s of [-1, 1]) k.rod(red, [s * 3.6, 0, -3.3], [s * 3.6, 3.7, -3.3], 0.09)
  } else if (i === 8) {
    // A leaf-roofed pandal with plantain stems tied to its posts.
    k.gable('#b9974e', 0, 3.62, 0, 7.8, 7, 0.95, { mat: 'thatch', end: '#8f6d36' })
    for (const s of [-1, 1]) {
      k.lathe(
        ['#9dae5a', '#7f9a48'],
        s * 3.4,
        0,
        -3.1,
        [
          [0.2, 0],
          [0.16, 2],
          [0.13, 3.6],
        ],
        7,
      )
      for (let n = 0; n < 5; n++) {
        const a = n * 1.26 + s,
          p = [s * 3.4 + 1.1 * cos(a), 3.7 + 0.5 * (n % 2), -3.1 + 0.9 * sin(a)]
        k.face(
          n % 2 ? '#6da043' : '#548c3a',
          [s * 3.4, 3.2, -3.1],
          [p[0] * 0.5 + s * 1.7 - 0.24, p[1] + 0.5, p[2] - 0.2],
          p,
          [p[0] * 0.5 + s * 1.7 + 0.24, p[1] + 0.4, p[2] + 0.24],
        )
      }
    }
    toran(k, 0, 3.55, -3.55, 6.6, rng(j + 5))
  } else if (i === 9) {
    k.gable('#8a6846', 0, 3.7, 0, 7.6, 6.8, 2.9, { mat: 'thatch', lift: 0.95, end: '#c98d3e' })
  } else if (i === 10) {
    k.gable(j ? '#c2643f' : '#3d8a72', 0, 3.72, 0, 7.4, 6.8, 1.75, { lift: j ? 0.4 : 1.05, end: red })
    for (const s of [-1, 1]) lantern(k, s * 3.1, 2.4, -3.2, 0.42)
  } else if (i === 11) {
    k.gable('#bf5c3c', 0, 3.72, 0.7, 7.4, 5.4, 1.6, { hip: 0.5 })
    for (let q = 0; q < 9; q++) {
      const a = (q / 9 - 0.5) * 7.2,
        b = a + 0.8,
        c = q % 2 ? white : '#31507a'
      k.face(c, [a, 3.16, -3.7], [b, 3.16, -3.7], [b, 3.86, -1.8], [a, 3.86, -1.8], 'canvas', 0.4, 0.6)
      k.face(c, [a, 3.16, -3.7], [b, 3.16, -3.7], [b, 2.86, -3.72], [a, 2.86, -3.72], 'canvas', 0.4, 0.2)
    }
  }
}

// Goods set out on the ground under a sunshade, beside each market.
const parasols = {
  3: ['#fff3da', '#4f9296'],
  4: ['#d3a55e', '#c08d48'],
  5: ['#c4573d', '#fff8ea'],
  6: ['#cfa263', '#b98a50'],
  7: ['#b5362a', '#f0c25a'],
  8: ['#c39a52', '#a98142'],
  9: ['#e2a93c', '#a8412e'],
  10: ['#d2402c', '#e8c27a'],
  11: ['#c98a3c', '#31507a'],
}
export function pitch(m, plan, q) {
  const { i } = plan,
    k = kit(m, q.x, 1.34, q.z, q.turn),
    R = rng(floor(abs(q.x * 53 + q.z * 19)) + i)
  m.cell(q.x, q.z)
  const [a, b] = parasols[i],
    n = i === 4 || i === 8 ? 9 : 8
  // Square cloths in the west, ribbed round shades farther east.
  k.rod('#8a6a46', [0, 0, 0.62], [0.08, 2.75, 0.5], 0.05)
  if ([3, 5, 6, 7].includes(i)) {
    const c = [
      [-1.6, 2.32, -1],
      [1.6, 2.32, -1],
      [1.5, 2.5, 1.4],
      [-1.5, 2.5, 1.4],
    ]
    for (let j = 0; j < 4; j++) {
      k.face(j % 2 ? b : a, c[j], c[(j + 1) % 4], [0.05, 2.95, 0.4], null, 'canvas')
      if (j !== 2) k.rod('#8a6a46', [c[j][0], 0, c[j][2]], c[j], 0.035)
    }
  } else
    for (let j = 0; j < n; j++) {
      const p = (t) => [1.62 * cos((t / n) * TAU), 2.34, 0.4 + 1.5 * sin((t / n) * TAU)]
      k.face(j % 2 ? b : a, p(j), p(j + 1), [0.08, 2.92, 0.5], null, i === 4 || i === 8 ? 'thatch' : '')
    }
  k.box(
    i === 7 || i === 8 ? '#9d3a2c' : '#d5b373',
    0,
    0.01,
    -0.1,
    2.9,
    0.04,
    1.5,
    i === 7 || i === 8 ? 'madder' : 'cane',
  )
  const heap = (x, z, r, h, c, basket = '#b98a50') => {
    k.lathe(
      basket,
      x,
      0.04,
      z,
      [
        [r * 0.72, 0],
        [r, 0.24],
      ],
      8,
      'cane',
    )
    k.lathe(
      c,
      x,
      0.26,
      z,
      [
        [r * 0.92, 0],
        [r * 0.5, h * 0.7],
        [0, h],
      ],
      8,
    )
  }
  const jar = (x, z, s, c) =>
    k.lathe(
      c,
      x,
      0.04,
      z,
      [
        [0.13 * s, 0],
        [0.27 * s, 0.2 * s],
        [0.25 * s, 0.4 * s],
        [0.12 * s, 0.56 * s],
        [0.16 * s, 0.63 * s],
      ],
      8,
    )
  const row = (f) => {
    for (let j = 0; j < 4; j++) f(-1.08 + j * 0.72, -0.42 + 0.1 * R(), j)
  }
  const back = (f) => {
    for (let j = 0; j < 3; j++) f(-0.95 + j * 0.88, 0.28, j)
  }
  const ball = (x, z, r, c, y = 0.04) =>
    k.lathe(
      c,
      x,
      y,
      z,
      [
        [r * 0.6, 0],
        [r, r * 0.8],
        [r * 0.6, r * 1.6],
        [0, r * 1.8],
      ],
      7,
    )
  if (i === 3) {
    row((x, z, j) => (j % 2 ? heap(x, z, 0.3, 0.24, '#e2a93c') : ball(x, z, 0.21, '#7a5236')))
    back((x, z) => ball(x, z, 0.24, '#7f9a48'))
  } else if (i === 4) {
    row((x, z, j) => heap(x, z, 0.31, 0.2, ['#c2412c', '#e9d6a6', '#7d5a34', '#6d9a3f'][j]))
    back((x, z, j) => jar(x, z, 1.1, j % 2 ? '#a9502f' : '#c7744a'))
  } else if (i === 5) {
    row((x, z, j) => heap(x, z, 0.33, 0.26, ['#8a2f22', '#5e3822', '#c8b06a', '#5e3822'][j]))
    back((x, z, j) => jar(x, z, 1.2, j === 1 ? '#397a78' : '#bd7040'))
  } else if (i === 6) {
    row((x, z, j) => heap(x, z, 0.33, 0.25, ['#5c2217', '#9c4a21', '#d08b34', '#5c2217'][j]))
    for (let j = 0; j < 4; j++) k.box('#b9b7a8', -0.9 + j * 0.6, 0.05, 0.3, 0.2, 0.07, 0.74, '', 0.05, 0.5)
  } else if (i === 7) {
    row((x, z, j) =>
      j % 2 ? k.box('#26356b', x, 0.05, z, 0.42, 0.2 + 0.1 * j, 0.36) : jar(x, z, 0.95, '#d6a13a'),
    )
    back((x, z, j) => heap(x, z, 0.32, 0.27, ['#e58a1c', '#c23a2a', '#efc443'][j]))
  } else if (i === 8) {
    row((x, z, j) => heap(x, z, 0.33, 0.24, ['#ef8f1f', '#fff6df', '#d2445c', '#f3c33c'][j]))
    back((x, z, j) => {
      for (let l = 0; l < 3; l++)
        k.box(
          ['#31446f', '#b8432f', '#fff1cd'][(j + l) % 3],
          x,
          0.05 + l * 0.13,
          z,
          0.68,
          0.12,
          0.44,
          'canvas',
        )
    })
  } else if (i === 9) {
    row((x, z, j) => heap(x, z, 0.33, 0.23, ['#33231b', '#a83a25', '#33231b', '#7a9a3f'][j]))
    back((x, z) => ball(x, z, 0.25, '#8a8b3c'))
  } else if (i === 10) {
    row((x, z, j) =>
      j % 2
        ? jar(x, z, 0.8, '#e9f0ee')
        : k.lathe(
            ['#e9f0ee', '#41669c'],
            x,
            0.04,
            z,
            [
              [0.12, 0],
              [0.3, 0.2],
              [0.31, 0.24],
            ],
            9,
          ),
    )
    back((x, z, j) => heap(x, z, 0.31, 0.24, ['#5a1f38', '#d8632a', '#5a1f38'][j]))
  } else {
    row((x, z, j) => heap(x, z, 0.32, 0.26, ['#ef8a20', '#f7f0dc', '#c23a2a', '#6d9a3f'][j]))
    back((x, z, j) => jar(x, z, 1.05, ['#e9f0ee', '#6b4a35', '#e9f0ee'][j]))
  }
}
