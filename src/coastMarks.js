// Landmarks for the two older coasts: the fort and baobab at Mannar, and the
// mosque, carved tombs and shrine on the bluff behind Lahari Bandar.
import { stands } from './solids.js'
import * as T from 'three'
import { ports, landHeight, regionOf } from './coasts.js'
import { homes } from './world.js'
import { handheld } from './mesh.js'
import { mason } from './portArt.js'
import { kit, baobab, roundTower } from './landmarkArt.js'
import { sitesOf } from './sights.js'
const { cos, sin, PI, min, floor, abs } = Math
const TAU = PI * 2
const white = '#fff8ea',
  teak = '#6b3b26',
  dark = '#33211d',
  gilt = '#e2a93c',
  sand = '#dcae72',
  tileBlue = '#2f8f9c'

// A small square fort of coral stone. The sea gate faces the landing.
function fort(k, { w, d }) {
  const coral = '#e3cda4',
    H = 5.4
  k.box('#c9ae84', 0, -3.6, 0, w + 1.2, 4, d + 1.2, 'masonry')
  const t = 2.6
  for (const s of [-1, 1]) {
    k.box(coral, 0, 0, s * (d / 2 - t / 2), w - 3, H, t, 'masonry', w - 3, t * 0.8)
    k.box(coral, s * (w / 2 - t / 2), 0, 0, t, H, d - 3, 'masonry', t * 0.8, d - 3)
  }
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const x = u * (w / 2 - 1.2),
        z = v * (d / 2 - 1.2)
      k.lathe(
        coral,
        x,
        -1,
        z,
        [
          [3.1, 0],
          [2.6, H + 1],
          [2.85, H + 1.2],
          [2.85, H + 2.1],
          [0, H + 2.1],
        ],
        5,
        'masonry',
        0.31 + u * v,
      )
      k.lathe(
        '#f3e4c4',
        x,
        H + 0.1,
        z,
        [
          [2.95, 0],
          [2.95, 0.24],
        ],
        5,
        '',
        0.31 + u * v,
      )
    }
  k.box('#c9ab7b', 0, 0.02, 0, w - 4, 0.1, d - 4)
  // Governor's house and a chapel gable show above the walls.
  k.box(white, 2.2, 0, 1.2, 7, 6.4, 5, 'wash')
  k.gable('#b0492f', 2.2, 6.4, 1.2, 8.2, 6.4, 2.3, { hip: 1.6 })
  for (const x of [0.4, 2.2, 4]) k.pane('#285f63', x, 4.2, -1.34, 0.9, 1.3)
  k.box(white, -4.6, 0, 0.8, 3.4, 7.2, 5.4, 'wash')
  k.gable('#b0492f', -4.6, 7.2, 1, 4, 5.8, 1.5, {})
  k.box(white, -4.6, 7.2, -1.8, 2.2, 2.6, 0.5, 'wash', 0.7)
  k.box(teak, -4.6, 9.8, -1.8, 0.14, 1.1, 0.14)
  k.box(teak, -4.6, 10.35, -1.8, 0.62, 0.14, 0.14)
  // Gatehouse.
  k.box('#efdcb4', 0, 0, -d / 2 + 0.6, 5.4, 6.8, 3.2, 'wash')
  k.doorway('#c98a5a', 0, 0, -d / 2 - 1.03, 2.5, 3.8, teak, false)
  k.gable('#b0492f', 0, 6.8, -d / 2 + 0.6, 6, 3.9, 1.5, { hip: 0.9 })
  for (const x of [-5, -3.6, 3.6, 5])
    k.rod(dark, [x, H + 0.3, -d / 2 + 1.6], [x, H + 0.55, -d / 2 - 0.9], 0.2, 0.15)
  k.lathe(
    teak,
    5.4,
    H,
    3.4,
    [
      [0.12, 0],
      [0.07, 8.4],
    ],
    6,
  )
  for (const [n, c] of ['#c23a2a', white, '#2f5f9a'].entries())
    k.face(
      c,
      [5.4, H + 7.7 - n * 0.62, 3.4],
      [8.2, H + 7.5 - n * 0.62, 3.1],
      [8.2, H + 6.9 - n * 0.62, 3.1],
      [5.4, H + 7.08 - n * 0.62, 3.4],
      'linen',
    )
}
// Brick, white joints and blue tile, with a court of small domes behind.
function mosque(k, { w, d }) {
  const brick = '#d08a5e'
  k.box('#b87a50', 0, -3.6, 0, w + 1, 4, d + 1, 'masonry')
  k.box(brick, 0, 0.3, 1, w, 5, d - 2, 'masonry')
  k.box(tileBlue, 0, 4.7, 1, w + 0.14, 0.34, d - 1.86)
  k.merlons('#e9c79a', -w / 2 + 0.6, -d / 2 + 2.1, w / 2 - 0.6, -d / 2 + 2.1, 5.3, 1.1, 0.7, 0.62, 0.3)
  k.box(brick, 0, 0.3, -d / 2 + 1.4, 5.8, 7.6, 1.8, 'masonry')
  for (const y of [1.2, 3.2, 5.2])
    for (const s of [-1, 1]) k.box(tileBlue, s * 2.45, y, -d / 2 + 0.47, 0.5, 1.5, 0.08)
  k.box(tileBlue, 0, 6.9, -d / 2 + 0.47, 5.4, 0.62, 0.08)
  for (let j = -4; j <= 4; j++) k.box(white, j * 0.58, 7.08, -d / 2 + 0.41, 0.24, 0.24, 0.05)
  k.doorway('#f3e2bd', 0, 0.3, -d / 2 + 0.48, 3.1, 5.2, '#27515a')
  for (const s of [-1, 1]) {
    k.doorway('#f3e2bd', s * 4.9, 0.3, -d / 2 + 2, 2, 3.4, '#4a2f26')
    k.lathe(
      [brick, brick, white, tileBlue],
      s * 2.9,
      0.3,
      -d / 2 + 1.1,
      [
        [0.55, 0],
        [0.4, 7.8],
        [0.56, 8],
        [0.4, 8.7],
        [0, 9.6],
      ],
      8,
      '',
    )
  }
  k.lathe(
    '#e2b384',
    0,
    5.3,
    1.6,
    [
      [3.5, 0],
      [3.4, 1.3],
    ],
    14,
    'masonry',
  )
  k.lathe(
    tileBlue,
    0,
    6.2,
    1.6,
    [
      [3.52, 0],
      [3.52, 0.34],
    ],
    14,
  )
  k.dome('#f6ead2', 0, 6.6, 1.6, 3.4, 3.1)
  k.spike(gilt, 0, 9.6, 1.6, 0.5)
  for (const s of [-1, 1]) {
    k.dome('#f6ead2', s * 5.1, 5.3, 1.6, 1.7, 1.5)
    k.dome('#f6ead2', s * 5.1, 5.3, d / 2 - 1.6, 1.4, 1.2)
  }
}
// Stepped slabs of yellow sandstone cut all over with rosettes.
function tombs(k, { w }) {
  k.box('#b98a58', 0, -3.4, 0, w + 0.6, 3.75, 10.8, 'masonry')
  const tomb = (x, z, s) => {
    const q = k.turned(x, 0.35, z, 0)
    for (let n = 0; n < 5; n++) {
      const a = (1.62 - n * 0.27) * s,
        l = (4.1 - n * 0.5) * s,
        y = n * 0.62 * s
      q.box(n % 2 ? '#e8bd7e' : sand, 0, y, 0, a, 0.62 * s, l, 'masonry')
      q.box('#f3d29a', 0, y + 0.55 * s, 0, a + 0.12, 0.09, l + 0.12)
      if (!handheld || n < 2)
        for (let j = -2; j <= 2; j++) {
          const v = (j * l) / 5.2
          for (const e of [-1, 1])
            q.lathe(
              ['#a8713f'],
              e * (a / 2 + 0.02),
              y + 0.16 * s,
              v,
              [
                [0.13 * s, 0],
                [0, 0.24 * s],
              ],
              4,
            )
        }
    }
    // The turban marks a man's grave.
    q.lathe(
      [sand, '#f3d29a', sand],
      0,
      3.1 * s,
      -1.1 * s,
      [
        [0.2, 0],
        [0.16, 0.5],
        [0.36, 0.72],
        [0.4, 0.95],
        [0.1, 1.2],
      ],
      9,
    )
  }
  tomb(-3.6, -1.4, 1.1)
  tomb(0, 0.4, 1.3)
  tomb(3.5, -1.1, 1)
  if (!handheld) tomb(-1.8, 3.8, 0.66)
  for (const s of [-1, 1])
    for (const z of [-4.4, 4.4])
      k.lathe(
        sand,
        s * (w / 2 - 0.5),
        0.35,
        z,
        [
          [0.36, 0],
          [0.24, 0.4],
          [0.22, 3.2],
          [0.42, 3.5],
        ],
        8,
      )
  k.box(sand, 0, 3.8, 4.4, w - 0.4, 0.34, 0.6)
}
// A saint's grave under a green dome, hung with flags left by sailors.
function shrine(k, { w, d }) {
  k.box('#e6c79a', 0, -3, 0, w + 1.4, 3.35, d + 1.4, 'wash')
  k.box(white, 0, 0.35, 0.4, w - 1.6, 3.7, d - 1.8, 'wash')
  k.box('#2f8562', 0, 3.7, 0.4, w - 1.4, 0.3, d - 1.6)
  k.doorway('#2f8562', 0, 0.35, -d / 2 + 1.27, 1.5, 2.6, teak)
  k.lathe(
    white,
    0,
    4,
    0.4,
    [
      [2.4, 0],
      [2.3, 0.7],
    ],
    12,
  )
  k.dome('#3a9a6e', 0, 4.7, 0.4, 2.3, 2.3)
  k.spike(gilt, 0, 6.9, 0.4, 0.42)
  for (const u of [-1, 1])
    for (const v of [-1, 1]) k.spike(white, u * (w / 2 - 1.1), 4, 0.4 + v * (d / 2 - 1.3), 0.34)
  const flags = ['#c23a2a', '#2f8562', gilt, white, '#c23a2a', '#2f8562']
  for (const [n, c] of flags.entries()) {
    const s = n % 2 ? 1 : -1,
      x = s * (w / 2 + 0.2 - (n % 3) * 0.3),
      z = -d / 2 + floor(n / 2) * 1.5,
      h = 6 + ((n * 7) % 5) * 0.7
    k.rod('#a9814f', [x, 0.3, z], [x + s * 0.5, h, z - 0.2], 0.06, 0.035)
    k.face(
      c,
      [x + s * 0.5, h, z - 0.2],
      [x + s * 0.42, h - 0.9, z - 0.18],
      [x + s * 2.1, h - 0.66, z + 0.35],
      null,
      'linen',
    )
  }
}
// Rooftop scoops face the sea breeze, one for every house in the town.
function windcatcher(k, y, w, d, n) {
  const c = n % 2 ? '#e6bd8a' : '#dba970',
    x = (n % 3 ? 1 : -1) * w * 0.24,
    z = -d * 0.2
  k.box(c, x, y, z, 1.7, 1.5, 1.6, 'wash')
  for (const s of [-1, 1]) k.box(c, x + s * 0.78, y + 1.5, z, 0.16, 1.5, 1.6, 'wash')
  k.box(dark, x, y + 1.5, z + 0.1, 1.4, 1.4, 0.1)
  k.face(
    '#f0cc9a',
    [x - 0.98, y + 3.05, z - 0.95],
    [x + 0.98, y + 3.05, z - 0.95],
    [x + 0.98, y + 2.1, z + 0.9],
    [x - 0.98, y + 2.1, z + 0.9],
    'cane',
    0.8,
    0.8,
  )
  k.rod(teak, [x - 1.1, y + 1.55, z - 0.7], [x + 1.1, y + 1.55, z - 0.7], 0.06)
}
const draw = { mannarfort: fort, baobab, thattamosque: mosque, chaukhandi: tombs, dargah: shrine }

export function coastMarks(scene) {
  const groups = []
  for (const i of [0, 2]) {
    const root = stands(new T.Group()),
      p = ports[i],
      m = mason(root)
    root.name = 'Landmarks ' + p.name
    for (const f of sitesOf(i)) {
      // Stand on the lowest ground under the walls.
      let y = 99
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++)
          y = min(y, landHeight(i, p.x + f.x + (a * f.w) / 4, p.z + f.z + (b * f.d) / 4))
      const middle = landHeight(i, p.x + f.x, p.z + f.z)
      const tree = f.type === 'baobab'
      draw[f.type](
        kit(m, p.x + f.x, tree ? middle - 0.2 : (y + middle) / 2 + 0.25, p.z + f.z, i === 2 ? PI : 0),
        f,
        p,
      )
    }
    if (i === 2)
      for (const [n, [x, z, w, d, r]] of homes[2].entries())
        windcatcher(kit(m, p.x + x, 1.16, p.z + z, r), 3.8, w, d, n)
    m.flush()
    scene.add(root)
    groups.push({ i, root })
  }
  return (s, wide) => {
    const here = regionOf(s)
    for (const { i, root } of groups) {
      root.visible = i === here
      if (root.visible) for (const q of root.children) q.castShadow = wide < 0.36
    }
  }
}
