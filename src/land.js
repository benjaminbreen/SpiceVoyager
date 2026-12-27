import { stands } from './solids.js'
import { ground } from './ground.js'
import { district, facade } from './districts.js'
import {
  group,
  handheld,
  surface,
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
import { ports, homes, TAU } from './world.js'
function quad(g, c, ...points) {
  cloth(g, c, points, [[0, 1, 2, 0, 2, 3]])
}

// Project the upper rooms, ventilated gables and blind niches onto the
// existing house walls. Only the Goan gallery projects over the arcade.
function frontage(h, i, y, w, d, id) {
  const panel = (g, c, x, y, z, w, h) =>
    quad(g, c, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z])
  const frame = ['#245349', '#8c4528', '#2d585e'][id % 3]
  if (i === 1) {
    const f = d / 2
    if (handheld) {
      // A continuous arched soffit instead of overlapping voussoir blocks.
      const arc = group(h, 0, 0, f + 0.39)
      for (let k = 0; k <= 3; k++) {
        const x = w * (k / 3 - 0.5)
        box(arc, '#ffe1b8', x, 1.12, 0, 0.247, 2.24, 0.29)
        for (const y of [0.19, 2.17]) box(arc, '#bd8259', x, y, 0, 0.33, 0.18, 0.36)
        panel(arc, '#ffe1b8', x, 2.21, 0.16, 0.254, 1)
        if (k === 3) break
        const r = w / 6,
          span = r - 0.127
        const pt = (j, z = 0.16) => [
          x + r + span * Math.cos((j * Math.PI) / 10),
          2.19 + 0.87 * Math.sin((j * Math.PI) / 10),
          z,
        ]
        for (let j = 0; j < 10; j++) {
          const a = pt(j),
            b = pt(j + 1)
          quad(arc, '#ffe1b8', a, b, [b[0], 3.21, 0.16], [a[0], 3.21, 0.16])
          quad(arc, '#bd8259', a, b, pt(j + 1, -0.16), pt(j, -0.16))
        }
      }
      box(arc, wood, 0, 3.21, 0, w + 0.36, 0.17, 0.96)
      for (let j = 0; j < 32; j++) panel(arc, wood, (j / 31 - 0.5) * w, 3.24, 0.41, 0.078, 0.88)
      for (const y of [3.42, 4.08]) box(arc, '#853721', 0, y, 0.41, w + 0.23, 0.128, 0.146)
    }
    for (let k = -1; k <= 1; k++) {
      const x = (k * w) / 3,
        span = w * 0.212
      panel(h, cream, x, 3.24, f + 0.03, span + 0.23, 1.72)
      panel(h, '#241c20', x, 3.27, f + 0.05, span, 1.56)
      for (const s of [-1, 1]) {
        const a = x + (s * span) / 2,
          b = a - s * span * 0.46
        const reach = (k + id) % 2 === 0 ? 0.33 : 0.076
        const edge = reach > 0.15 ? a + s * span * 0.31 : b
        const leaf = (c, lo, hi, out) =>
          quad(
            h,
            c,
            [a, lo, f + 0.08 + out],
            [edge, lo, f + reach + out],
            [edge, hi, f + reach + out],
            [a, hi, f + 0.08 + out],
          )
        leaf(frame, 3.29, 4.78, 0)
        for (let j = 0; j < 5; j++) leaf('#71a395', 4.03 + j * 0.14, 4.088 + j * 0.14, 0.014)
      }
      box(h, cream, x, 4.975, f + 0.115, span + 0.41, 0.125, 0.226)
    }
    for (let k = 0; k <= 3; k++) {
      const x = w * (k / 3 - 0.5)
      box(h, frame, x, 4.32, f + 0.726, 0.127, 1.97, 0.145)
      for (const s of [-1, 1])
        if (k + s >= 0 && k + s <= 3)
          quad(
            h,
            frame,
            [x, 4.46, f + 0.721],
            [x + s * 0.51, 5.13, f + 0.721],
            [x + s * 0.71, 5.13, f + 0.721],
            [x, 4.29, f + 0.721],
          )
    }
    box(h, frame, 0, 5.144, f + 0.702, w + 0.38, 0.18, 0.24)
    box(h, cream, 0, 5.216, f + 0.702, w + 0.52, 0.079, 0.31)
  }
  for (const s of [-1, 1]) {
    const g = group(h, (s * w) / 2, 0, 0)
    g.rotation.y = (s * Math.PI) / 2
    if (!i) {
      panel(
        g,
        surface('thatch', id % 2 ? '#ecc078' : '#c99b6b', 0.31, 0.59, 'xy'),
        0,
        0.51,
        0.027,
        d - 0.08,
        2.84,
      )
      for (const k of [-1, 1]) {
        const z = k * d * 0.43
        quad(g, wood, [z, 0.53, 0.12], [z + 0.13, 0.53, 0.12], [0.13, 3.28, 0.12], [0, 3.28, 0.12])
        quad(g, wood, [z, y, 0.1], [z, y - 0.19, 0.1], [0, y + 1.16, 0.1], [0, y + 1.36, 0.1])
      }
      cloth(
        g,
        dark,
        [
          [-d * 0.4, y + 0.09, 0.057],
          [d * 0.4, y + 0.09, 0.057],
          [0, y + 1.35, 0.057],
        ],
        [[0, 1, 2]],
      )
      for (let k = 0; k < 6; k++)
        panel(g, k % 2 ? '#a46432' : '#da9e52', 0, y + 0.14 + k * 0.18, 0.079, d * (0.754 - k * 0.108), 0.095)
    } else if (i === 1) {
      panel(g, cream, 0, 3.09, 0.067, d, 0.18)
      for (const k of [-1, 1]) {
        const x = k * d * 0.234
        panel(g, cream, x, 3.47, 0.032, 1.41, 1.42)
        panel(g, frame, x, 3.59, 0.051, 1.17, 1.17)
        for (let j = 0; j < 5; j++) panel(g, '#312728', x, 3.663 + j * 0.216, 0.068, 1.115, 0.109)
        box(g, cream, x, 3.43, 0.11, 1.5, 0.13, 0.27)
      }
    } else {
      const tile = id % 2 ? '#2b6371' : '#3d7470'
      panel(g, '#803831', 0, 3.28, 0.089, d, 0.34)
      for (let j = -5; j <= 5; j++) {
        const x = j * d * 0.086
        quad(
          g,
          j % 2 ? tile : cream,
          [x - 0.15, 3.45, 0.114],
          [x, 3.59, 0.114],
          [x + 0.15, 3.45, 0.114],
          [x, 3.31, 0.114],
        )
      }
      for (const k of [-1, 1]) {
        const x = k * 0.9
        for (const [col, t, r] of [
          [cream, 0.107, 0.713],
          ['#914628', 0.122, 0.59],
          [dark, 0.14, 0.36],
        ]) {
          const top = 2.02
          panel(g, col, x, 0.79, t, r * 2, top - 0.79)
          cloth(
            g,
            col,
            [
              [x - r, top, t],
              [x - r * 0.73, top + r * 0.62, t],
              [x, top + r * 1.19, t],
              [x + r * 0.73, top + r * 0.62, t],
              [x + r, top, t],
            ],
            [[0, 1, 2, 0, 2, 3, 0, 3, 4]],
          )
        }
        for (let j = -1; j <= 1; j++) panel(g, wood, x + j * 0.21, 0.81, 0.16, 0.049, 1.32)
        const z = k * (d / 2 - 0.18)
        box(g, '#bc7142', z, y + 0.45, 0, 0.53, 0.85, 0.52)
        box(g, cream, z, y + 0.88, 0, 0.58, 0.083, 0.58)
        box(g, tile, z, y + 0.731, 0, 0.54, 0.11, 0.54)
      }
    }
  }
}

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
  if (i !== 1 || !handheld) facade(h, i, y, w, d)
  frontage(h, i, y, w, d, idx)
  if (i !== 1) veranda(h, i, y, w, d, idx)
  box(
    h,
    surface(
      i === 2 ? 'masonry' : 'plaster',
      i === 2 ? ['#edb17f', '#d68853', '#f9c88c'][idx % 3] : paint,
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
      for (let j = -w / 2 - 0.5; j < w / 2 + 0.57; j += 0.28) {
        const c = !i ? (rand() > 0.44 ? '#b88142' : '#c99144') : rand() > 0.48 ? '#e07643' : '#cc562e'
        // The Mannar thatch already covers the roof timbers. On a phone,
        // draw the visible crest of each Goan tile without buried cylinders.
        if (i && handheld)
          quad(
            slope,
            c,
            [j - 0.048, 0.114, -len / 2],
            [j - 0.048, 0.114, len / 2],
            [j + 0.048, 0.155, len / 2],
            [j + 0.048, 0.155, -len / 2],
          )
        else if (i) rod(slope, c, [j, 0.121, -len / 2], [j, 0.121, len / 2], 0.062, 0.069, 5)
      }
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
      for (let side of [-1, 1])
        box(slope, i ? cream : wood, side * (w / 2 + 0.62), 0, 0, 0.13, 0.26, len + 0.06)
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
      const x = j * 0.44,
        z = a * 1.493
      const drop = i === 2 ? 2.34 : i === 1 ? 2.43 : 2.39 + 0.045 * Math.cos(j)
      quad(h, col, [x - 0.22, 2.686, z], [x + 0.22, 2.686, z], [x + 0.213, drop, z], [x - 0.213, drop, z])
      if (i)
        cloth(
          h,
          col,
          [
            [x - 0.213, drop, z],
            [x + 0.213, drop, z],
            [x, drop - (i === 1 ? 0.2 : 0.09), z],
          ],
          [[0, 1, 2]],
        )
      quad(
        h,
        j % 2 ? cream : wood,
        [x - 0.218, drop + 0.061, z + a * 0.005],
        [x + 0.218, drop + 0.061, z + a * 0.005],
        [x + 0.218, drop + 0.095, z + a * 0.005],
        [x - 0.218, drop + 0.095, z + a * 0.005],
      )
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
      const rx = 0.036 + rand() * 0.079,
        ry = 0.015 + rand() * 0.027
      if (handheld && j % 3) continue
      oval(g, j % 2 ? '#c69554' : '#efd495', x, 1.247, z, rx, ry, 0.056, true)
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
    let hoist = group(base, t.position.x, 7.46, t.position.z)
    // Timber crossbar, bound splice and a suspended wooden tackle block.
    box(hoist, wood, 0, -0.18, 0, 2.75, 0.19, 0.2)
    rod(hoist, wood, [0, -1.14, 0], [1.08, -0.22, 0], 0.08)
    for (let j = -2; j <= 2; j++) cyl(hoist, '#be9161', 0, j * 0.079 - 0.18, 0, 0.185, 0.185, 0.074)
    for (const end of [-1, 1]) {
      rod(hoist, '#b58140', [end * 1.2, -0.25, 0], [end * 1.2, -0.63, 0], 0.048)
      oval(hoist, dark, end * 1.2, -0.76, 0, 0.16, 0.24, 0.12)
      oval(hoist, brass, end * 1.2, -0.76, 0.12, 0.055)
    }
    bake(hoist)
    bake(g)
  })
  return { bases, houseMeshes, awnings }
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
    // Let the thatch hang below the eave, leaving an irregular cut.
    const n = Math.ceil(w / (handheld ? 0.26 : 0.113))
    for (const side of [-1, 1]) {
      const a = side * (f + 0.674)
      for (let j = 0; j < n; j++) {
        const x = (w + 1.16) * (j / n - 0.5),
          span = (w + 1.16) / n
        const end = y - 0.27 + 0.12 * Math.cos(j * 2) + 0.13 * Math.sin(j * 0.7 + id)
        quad(
          h,
          j % 3 ? '#b17737' : '#dea455',
          [x, y + 0.15, a],
          [x + span, y + 0.15, a],
          [x + 0.89 * span, end, a + side * 0.04],
          [x, end + 0.08, a + side * 0.052],
        )
      }
    }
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
