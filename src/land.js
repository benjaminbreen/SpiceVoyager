import { stands } from './solids.js'
import { ground } from './ground'
import { district, facade } from './districts'
import * as T from 'three'
import {
  group,
  surface,
  mesh,
  box,
  cyl,
  rod,
  oval,
  path,
  cloth,
  brass,
  wood,
  cream,
  dark,
  gold,
  bake,
  rand,
} from './mesh.js'
import { ports, scales, homes, floor, TAU, dist, pt } from './world.js'
function house(g, i, [x, z, w, d, a], idx) {
  let h = group(g, x, 1.16, z)
  h.rotation.y = a
  let y = i === 1 ? 5.3 : 3.74,
    paint = ['#ffe2a4', '#f7ab68', '#f8cd7d', '#ffeecc', '#7bc8b4'][idx % 5],
    roof = i === 2 ? '#b37342' : i === 0 ? '#ad4430' : '#943031'
  if (i === 0) {
    paint = ['#e3b682', '#e1c188', '#f1d5aa'][idx % 3]
    roof = '#945929'
  }
  if (i === 2) paint = ['#cd8956', '#da9e5d', '#ad6d43'][idx % 3]
  box(h, surface('masonry', '#ba957c', 2, 0.77), 0, -0.65, 0, w + 0.16, 1.44, d + 0.16)
  facade(h, i, y, w, d)
  if (i !== 1) veranda(h, i, y, w, d, idx)
  box(
    h,
    surface(
      i === 2 ? 'masonry' : 'plaster',
      i === 2 ? '#ecbf99' : i === 1 ? paint : ['#fff1dc', '#f1d09e', '#f9e1b4'][idx % 3],
      1.2,
      1,
    ),
    0,
    y / 2,
    0,
    w,
    y,
    d,
  )
  for (let level of [0.14, 0.41, y - 0.26, y])
    box(h, level === 0.14 ? wood : i === 2 ? '#ae5e34' : cream, 0, level, 0, w + 0.14, 0.15, d + 0.14)
  for (let s of [-1, 1]) {
    for (let side of [-1, 1]) box(h, wood, (s * w) / 2, y / 2, (side * d) / 2, 0.165, y, 0.165)
    let ox = s * w * 0.326
    box(h, cream, ox, 1.68, d / 2, 0.99, 1.43, 0.16)
    box(h, '#193c41', ox, 1.68, d / 2 + 0.09, 0.78, 1.21, 0.08)
    for (let j = 0; j < 6; j++)
      box(
        h,
        i === 2 ? '#634432' : i === 0 ? '#995d33' : '#388375',
        ox,
        1.26 + j * 0.175,
        d / 2 + 0.14,
        0.75,
        0.075,
        0.05,
      )
    for (let j of [-1, 1]) box(h, wood, s * (w / 2 + 0.04), 1.55, j * 0.9, 0.08, 1.23, 0.79)
  }
  const porch = group(h, 0, 0, d / 2 + 0.175)
  for (let k of [-1, 1]) {
    box(porch, wood, k * 0.62, 1.21, 0, 0.17, 2.42, 0.17)
    for (let j of [0.16, 2.12, 2.25]) box(porch, cream, k * 0.62, j, 0, 0.21, 0.067, 0.21)
  }
  box(porch, ['#a04328', '#164c46', '#773135'][i], 0, 2.41, 0, 1.68, 0.25, 0.27)
  for (let k = -3; k <= 3; k++) box(porch, cream, k * 0.2, 2.42, 0.148, 0.102, 0.102, 0.04).rotation.z = 0.785
  for (let j = 0; j < 2; j++)
    box(
      porch,
      j ? wood : '#d9a067',
      0,
      0.058 + j * 0.062,
      0.21 - j * 0.136,
      1.67 - j * 0.13,
      0.072,
      0.88 - j * 0.16,
    )
  box(porch, gold, 0.36, 1.06, 0.05, 0.121, 0.145, 0.131)
  for (let y of [0.4, 1.75]) box(porch, wood, 0, y, 0, 1, 0.082, 0.071)
  box(h, dark, 0, 1.12, d / 2, 1.08, 2.22, 0.12)
  for (let j = 0; j < 5; j++)
    box(h, surface('teak', '#d8b6a6', 0.24, 1), j * 0.185 - 0.37, 1.02, d / 2 + 0.066, 0.165, 2, 0.08)
  if (i !== 2) {
    for (let s of [-1, 1]) {
      let slope = group(h, 0, y + 0.76, s * (d / 4 + 0.31))
      slope.rotation.x = s * Math.atan2(1.46, d / 2 + 0.62)
      let len = Math.hypot(d / 2 + 0.62, 1.46)
      box(
        slope,
        surface(i ? 'tile' : 'thatch', i ? '#ffe8de' : '#dfbf99', 2.5, i ? 1.5 : 9),
        0,
        0,
        0,
        w + 1.21,
        0.21,
        len,
      )
      for (let j = -w / 2 - 0.5; j < w / 2 + 0.57; j += 0.28)
        rod(
          slope,
          i === 0 ? (rand() > 0.44 ? '#b88142' : '#c99144') : rand() > 0.48 ? '#e07643' : '#cc562e',
          [j, 0.121, -len / 2],
          [j, 0.121, len / 2],
          0.062,
          0.069,
          5,
        )
      if (!i)
        for (let j = 0; j < 9; j++)
          box(
            slope,
            surface('thatch', j % 2 ? '#fcead5' : '#f1dfc9', 2 + (j % 4) * 0.13, s, '', s < 0 ? 1 : 0),
            0,
            0.171,
            s * (j / 9 - 0.46) * len,
            w + 1.18 + rand() * 0.115,
            0.16,
            len / 9 + 0.069,
          ).rotation.x = s * 0.22
      for (let side of [-1, 1]) box(slope, cream, side * (w / 2 + 0.62), 0, 0, 0.13, 0.26, len + 0.06)
    }
    for (let s of [-1, 1])
      cloth(
        h,
        paint,
        [
          [(s * w) / 2, y, d / 2],
          [(s * w) / 2, y, -d / 2],
          [(s * w) / 2, y + 1.52, 0],
        ],
        [[0, 1, 2]],
      )
    rod(h, wood, [-w / 2 - 0.7, y + 1.49, 0], [w / 2 + 0.7, y + 1.49, 0], 0.167)
  } else {
    box(h, '#cb874b', 0, y, 0, w + 0.4, 0.25, d + 0.4)
    for (let side of [-1, 1]) box(h, paint, (w / 2) * side, y + 0.33, 0, 0.21, 0.7, d)
  }
}
function canopy(g, x, z, i) {
  let h = group(g, x, 1.22, z)
  for (let a of [-1, 1]) for (let b of [-1, 1]) cyl(h, wood, a * 2, 1.4, b * 1.06, 0.076, 0.1, 2.8)
  for (let j = -5; j <= 5; j++) {
    let col = j % 2 ? ['#a33e29', '#266b5d', '#682436'][i] : [cream, '#f4dbb5', '#d6874a'][i]
    for (let a of [-1, 1]) {
      let roof = box(
        h,
        surface(j % 2 ? (i ? 'ajrak' : 'madder') : 'linen', '#fff1d9', 0.44, 1.2),
        j * 0.44,
        2.99,
        a * 0.74,
        0.445,
        0.081,
        1.69,
      )
      roof.rotation.x = a * 0.46
      oval(h, col, j * 0.44, 2.56, a * 1.47, 0.226, 0.211, 0.055)
    }
  }
  box(h, surface('teak', '#c39e8b', 2, 0.65), 0, 0.45, 0, 4, 0.87, 1.62)
  box(h, gold, 0, 0.87, 0, 4.16, 0.098, 1.79)
  for (let j = -2; j <= 2; j++) {
    cyl(h, surface('cane', '#fff1cf', 1, 0.32), j * 0.77, 1.09, 0.31, 0.36, 0.26, 0.43)
    oval(
      h,
      ['#853e12', '#eda719', '#951833', '#789a42', '#cf6b11'][j + 2],
      j * 0.77,
      1.299,
      0.31,
      0.35,
      0.22,
      0.35,
      true,
    )
  }
  for (let a of [-1, 1]) {
    rod(h, gold, [a * 1.76, 2.81, 1.13], [a * 1.76, 2.24, 1.13])
    oval(h, '#ff923a', a * 1.76, 2.12, 1.13, 0.188, 0.24, 0.188)
  }
}
export function makeLand(scene) {
  const bases = [],
    houseMeshes = [],
    awnings = []
  let rings = [],
    balance,
    slider,
    pan,
    chests = []
  ports.forEach((p, i) => {
    let base = stands(group(scene, p.x, 0, p.z)),
      g = group(base),
      r = p.r
    bases.push(base)
    ground(base, p, i)
    // Keep small loose stones above the paint layer.
    for (let j = 0; j < 186; j++) {
      let x = rand() * 28 - 14,
        z = rand() * 28 - 14
      if (x * x + z * z > 175 || (i === 1 && Math.abs(x) < 2)) continue
      oval(
        g,
        j % 2 ? '#c69554' : '#efd495',
        x,
        1.247,
        z,
        0.036 + rand() * 0.079,
        0.015 + rand() * 0.027,
        0.056,
        true,
      )
    }
    for (let j = 0; j < 20; j++)
      box(
        g,
        surface('teak', j % 3 ? '#e0cabb' : '#fff6da', 1, 0.155, '', (j % 6) / 6),
        0,
        1.157,
        (14.38 + j * 0.45) * p.sign,
        3.28,
        0.17,
        0.435,
      )
    for (let k = 0; k < 4; k++)
      for (let s of [-1, 1]) {
        let z = (15.6 + k * 2.23) * p.sign
        cyl(g, wood, s * 1.57, 0.79, z, 0.113, 0.17, 2.31)
        for (let j = 0; j < 3; j++) cyl(g, '#edc77d', s * 1.57, 1.67 + j * 0.073, z, 0.145, 0.145, 0.05)
      }
    houseMeshes[i] = homes[i].map((h, j) => {
      const building = group(base)
      house(building, i, h, j)
      bake(building)
      return building
    })
    const stall = group(base)
    canopy(stall, p.market.x - p.x, p.market.z - p.z, i)
    bake(stall)
    awnings.push(stall)
    district(g, i)
    if (i === 0) dryingLines(g)
    let t = group(g, p.tower.x - p.x, 0, p.tower.z - p.z)
    for (let j = 0; j < 8; j++) {
      let y = 1.42 + j * 0.444
      cyl(
        t,
        surface('masonry', ['#dda98e', '#fffdf4', '#c48a68'][i], 7, 0.2, '', j * 0.2),
        0,
        y,
        0,
        3.04,
        3.06,
        0.451,
        i === 2 ? 9 : 20,
      ).rotation.y = (j % 2) * 0.15
    }
    for (let y of [1.6, 4.42, 4.74]) cyl(t, i === 2 ? '#edb473' : cream, 0, y, 0, 3.11, 3.15, 0.15, 24)
    if (i !== 2)
      for (let j = 0; j < 12; j++) {
        let a = (j * TAU) / 12
        box(t, dark, Math.sin(a) * 3.03, 3.22, Math.cos(a) * 3.03, 0.29, 1.22, 0.09, a)
      }
    cyl(t, wood, 0, 6, 0, 0.106, 0.151, 2.51)
    let hook = group(base, t.position.x, 7.46, t.position.z)
    // Timber crossbar, bound splice and a suspended wooden tackle block.
    box(hook, wood, 0, -0.18, 0, 2.75, 0.19, 0.2)
    rod(hook, wood, [0, -1.14, 0], [1.08, -0.22, 0], 0.08)
    for (let j = -2; j <= 2; j++) cyl(hook, '#be9161', 0, j * 0.079 - 0.18, 0, 0.185, 0.185, 0.074)
    for (const end of [-1, 1]) {
      rod(hook, '#b58140', [end * 1.2, -0.25, 0], [end * 1.2, -0.63, 0], 0.048)
      oval(hook, dark, end * 1.2, -0.76, 0, 0.16, 0.24, 0.12)
      oval(hook, brass, end * 1.2, -0.76, 0.12, 0.055)
    }
    bake(hook)
    rings.push(hook)
    let chest = group(base, t.position.x, 4.86, t.position.z + 1.05)
    if (i !== 2) {
      box(chest, surface('teak', '#d4b298'), 0, 0.37, 0, 1.49, 0.74, 0.88)
      box(chest, i ? '#157c76' : '#b43921', 0, 0.79, 0, 1.55, 0.258, 0.911)
      for (let xx of [-0.55, 0.55, 0]) box(chest, gold, xx, 0.465, 0, 0.111, 0.93, 0.95)
      bake(chest)
    }
    chests.push(chest)
    if (!i) {
      const { x, z } = scales
      let stand = group(g, x, 1.28, z)
      for (let j of [-1, 1]) rod(stand, wood, [0, 0, j * 0.61], [0, 2.07, 0], 0.117, 0.078)
      box(stand, wood, 0, 0.07, 0, 0.68, 0.131, 1.6)
      balance = group(base, x, 3.35, z)
      box(balance, '#8c3521', 0.24, 0, 0, 3.46, 0.2, 0.2)
      for (let j = 0; j < 8; j++) box(balance, cream, 0.22 + j * 0.21, 0, 0, 0.029, 0.22, 0.221)
      oval(balance, gold, 0, 0, 0, 0.17, 0.17, 0.185)
      slider = group(balance, 0.22, 0, 0)
      box(slider, brass, 0, 0, 0, 0.21, 0.32, 0.32)
      cyl(slider, gold, 0, -0.31, 0, 0.12, 0.25, 0.4)
      pan = group(balance, -1.29, 0, 0)
      for (let j = 0; j < 3; j++)
        rod(
          pan,
          cream,
          [0, 0, 0],
          [0.52 * Math.cos((j * TAU) / 3), -0.95, 0.52 * Math.sin((j * TAU) / 3)],
          0.019,
        )
      cyl(pan, brass, 0, -1, 0, 0.58, 0.41, 0.14)
      for (let j = 0; j < 9; j++)
        rod(
          pan,
          j % 2 ? '#aa4721' : '#d38038',
          [-0.53, -0.87 + Math.floor(j / 3) * 0.11, ((j % 3) - 1) * 0.14],
          [0.53, -0.87 + Math.floor(j / 3) * 0.11, ((j % 3) - 1) * 0.14],
          0.063,
        )
    }
    bake(g)
  })
  return { bases, rings, balance, slider, pan, chests, houseMeshes, awnings }
}

// Split cane shades, exposed rafters, printed hangings and recessed doors.
function veranda(h, port, y, w, d, id) {
  const delta = port === 2,
    f = d * 0.5
  const clothTone = delta ? '#75332c' : ['#29655e', '#974228', '#815136'][id % 3]
  const trim = delta ? '#ecd099' : '#fcdfab'
  for (const k of [-1, 1]) {
    box(h, wood, k * 0.67, 1.21, f + 0.16, 0.197, 2.34, 0.27)
    for (const a of [1.05, 2.26]) {
      box(h, trim, k * w * 0.32, a, f + 0.179, 1.17, 0.122, 0.237)
    }
    for (const x of [-1, 1]) box(h, clothTone, k * w * 0.32 + 0.468 * x, 1.64, f + 0.153, 0.127, 1.19, 0.117)
    if (delta) {
      box(h, clothTone, k * w * 0.435, 2.19, f + 0.194, 0.22, 3.12, 0.21)
      box(h, trim, k * w * 0.435, 2.51, f + 0.203, 0.33, 0.13, 0.31)
      for (let l = 0; l < 3; l++)
        box(h, trim, k * w * 0.435, 3.12 + 0.17 * l, f + 0.317, 0.12, 0.12, 0.036).rotation.z = Math.PI / 4
    }
  }
  // Shade the lintel without closing the climbable roof edge.
  const over = delta ? 0.86 : 0.76
  box(h, wood, 0, 2.77, f + 0.28, w + 0.17, 0.126, 0.25)
  box(h, delta ? clothTone : '#996538', 0, 2.81, f + over * 0.54, w + 0.21, 0.105, over + 0.3).rotation.x =
    0.24
  for (let k = -4; k <= 4; k++) {
    const x = k * w * 0.119
    rod(h, '#694127', [x, 2.6, f], [x, 2.64, f + over + 0.16], 0.045, 0.043, 5)
    if (!delta) {
      box(h, k % 2 ? '#c99766' : '#e6b479', x, 2.658, f + over + 0.14, w * 0.12, 0.196, 0.069)
    }
  }
  if (!delta) {
    // Palm battens and a woven screen in the open gable.
    for (let j = 0; j < 7; j++) {
      const half = w * (0.446 - 0.058 * j)
      box(h, j % 2 ? '#905236' : '#bd8752', 0, y + 0.149 + j * 0.17, f + 0.05, half * 2, 0.102, 0.083)
    }
    box(h, wood, 0, y + 0.72, f + 0.14, 0.115, 1.51, 0.14)
  } else {
    box(h, clothTone, 0, 3.48, f + 0.07, w, 0.32, 0.152)
    for (let j = -7; j <= 7; j++) {
      const x = j * w * 0.062
      box(h, j % 2 ? trim : '#389090', x, 3.48, f + 0.163, 0.167, 0.167, 0.04).rotation.z = Math.PI / 4
    }
  }
}
function dryingLines(g) {
  const timber = '#57311e'
  for (const end of [-1, 1]) {
    const z = end > 0 ? 6 : -12
    const rail = (x) => 5.56 + 0.0099 * x * x
    path(
      g,
      timber,
      [
        [-10, rail(-10), z],
        [0, rail(0), z],
        [10, rail(10), z],
      ],
      0.032,
    )
    for (const k of [-1, 1]) rod(g, timber, [k * 9.72, 1.25, z], [k * 10, rail(10) + 0.32, z], 0.094, 0.07, 6)
    for (let j = 0; j < 10; j++) {
      const offset = -9.68 + j * 1.98
      if (j === 4 || j === 5 || j === 2) continue
      const len = 0.63 + ((j + 2) % 4) * 0.213
      const pattern = ['madder', 'linen', 'ajrak'][(j + end + 2) % 3]
      const dye = ['#f6d7a8', '#e8cbb3', '#fbeac6'][j % 3]
      const textile = surface(pattern, dye, 0.83, 0.84, 'xy')
      for (let k = 0; k < 7; k++) {
        const edge = (l, v) => {
          const x = offset + l * 0.212
          return [
            x,
            rail(x) - v * (len + 0.075 * Math.sin(l * 0.64)),
            z + v * (0.213 + 0.085 * Math.sin(l * 1.76)),
          ]
        }
        cloth(g, textile, [edge(k, 0), edge(k + 1, 0), edge(k + 1, 1), edge(k, 1)], [[0, 1, 2, 0, 2, 3]])
      }
    }
  }
}
