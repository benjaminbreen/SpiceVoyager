import * as T from 'three'
import { kit } from './landmarkArt.js'

const { sin, cos, atan2 } = Math
const dark = '#532915',
  plank = '#a66231',
  straw = '#e6af65',
  sides = [-1, 1]

// A light workboat beside a flight of steps. Each end narrows, rises and
// rakes outwards. Close the shell below the waterline so a trough can pass.
function cargoBoat(builder, i) {
  const g = new T.Group()
  const m = builder(g)
  const { rod, box, face, lathe } = kit(m, 0, 0, 0)
  const length = i === 11 ? 4.1 : i === 7 ? 3.6 : 2.84,
    width = i === 11 || i === 7 ? 0.92 : 0.657
  const trim = ['#e6ac57', '#862f28', '#f1c865', '#20445d', '#b64124'][[4, 7, 9, 10, 11].indexOf(i)]
  const edge = (s, v, h) => [
    s * width * (1 - 0.91 * v ** 2) * (0.59 + 0.41 * h),
    -0.29 + 0.854 * h + 0.52 * v ** 4,
    v * length * (0.92 + 0.08 * h),
  ]
  for (const side of sides)
    for (let j = -5; j < 5; j++) {
      const a = j / 5,
        b = a + 0.2
      for (const [lo, hi, c] of [
        [0, 0.48, dark],
        [0.48, 0.88, plank],
        [0.88, 1, trim],
      ]) {
        face(c, edge(side, a, lo), edge(side, a, hi), edge(side, b, hi), edge(side, b, lo))
      }
      rod(straw, edge(side, a, 1), edge(side, b, 1), 0.036)
      if (side === 1) face(dark, edge(-1, a, 0), edge(1, a, 0), edge(1, b, 0), edge(-1, b, 0))
    }
  for (const s of sides) {
    face(dark, edge(-1, s, 0), edge(1, s, 0), edge(1, s, 1), edge(-1, s, 1))
    box(plank, 0, 0.38, s * length * 0.565, width * 1.29, 0.094, 0.318)
  }
  box('#704123', 0, 0.185, 0, width * 1.356, 0.123, length * 1.26)
  rod(straw, [width * 0.71, 0.66, -1.41], [width * 0.86, 0.61, 1.88], 0.035)
  if (i === 11) {
    for (let j = 0; j < 29; j++) {
      const x = 0.095 * ((j % 9) - 4),
        y = 0.34 + 0.083 * Math.floor(j / 9)
      rod(
        j % 3 ? '#8f963b' : straw,
        [x, y, -2.3 + 0.19 * sin(j)],
        [x, y + 0.087, 2.41 + 0.13 * cos(j)],
        0.055,
      )
    }
    for (const s of sides) box(dark, 0, 0.671, s * 1.27, 0.861, 0.058, 0.063)
  } else if (i === 7) {
    for (let j = 0; j < 3; j++) {
      const z = j * 1.03 - 1
      box(j % 2 ? '#b76035' : '#ece0b0', 0, 0.36, z, 0.92, 0.72, 0.92)
      for (const s of sides) box(dark, s * 0.276, 0.33, z, 0.061, 0.79, 0.959)
    }
  } else {
    for (let j = -1; j <= 1; j++) {
      lathe(
        plank,
        0,
        0.27,
        0.81 * j,
        [
          [0.25, 0],
          [0.39, 0.28],
          [0.26, 0.582],
          [0.12, 0.624],
          [0.15, 0.652],
          [0.089, 0.659],
        ],
        8,
      )
      lathe(
        straw,
        0,
        0.53,
        0.81 * j,
        [
          [0.392, 0],
          [0.396, 0.062],
        ],
        8,
      )
    }
  }
  m.flush()
  return g
}

export function riverWork(root, m, p, builder) {
  if (!p.river) return
  const i = p.i,
    canal = i === 11
  const stages = []
  // Timber on the canal, stone on the wider river, lighter stages on the creeks.
  for (const { x, z } of p.landings) {
    const angle = atan2(p.stream(z + 1) - p.stream(z - 1), 2)
    m.cell(x, z)
    const { box, rod } = kit(m, x, 0, z, angle)
    if (i === 7) {
      for (let j = 0; j < 8; j++)
        box(
          j % 2 ? '#b67951' : '#cd895a',
          j * 0.63 - 1.87,
          -0.41,
          0,
          0.673,
          1.827 - 0.16 * j,
          6.93,
          'masonry',
        )
    } else {
      for (const s of sides) {
        rod(dark, [-2.01, 1.14, s * 0.89], [3.72, 0.73, s * 0.89], 0.091)
        for (let j = 0; j <= 2; j++) box(plank, -1.33 + j * 2.357, -0.81, s * 0.89, 0.162, 2.777, 0.154)
      }
      for (let j = 0; j < 16; j++)
        box(
          j % 2 ? plank : '#bc7236',
          j * 0.367 - 1.889,
          1.246 - 0.027 * j,
          0,
          0.356,
          0.132,
          1.913 + 0.061 * sin(j),
        )
    }
    if (canal) {
      for (const s of sides) {
        for (let j = 0; j < 4; j++) box(plank, 0.05, 0.146 + j * 0.221, s * 11.027, 0.197, 0.201, 19.77)
        for (let j = 0; j < 8; j++) box(dark, 0.272, -0.377, s * (1.46 + 2.696 * j), 0.201, 1.864, 0.201)
      }
    } else if (i === 4 || i === 9) {
      for (let j = 0; j < 14; j++) {
        const v = 7 + j * 0.316
        rod(
          plank,
          [v, -0.54, 3.6 + j * 0.267],
          [v + 0.129, 1.036 + 0.21 * sin(v * 4), 3.6 + j * 0.267],
          0.052,
        )
        rod(straw, [v, 0.43, 3.6 + j * 0.267], [v + 0.33, 0.43, 3.87 + j * 0.267], 0.08)
      }
    }
    const offset = i === 7 ? 4.65 : 5.06
    const boat = cargoBoat(builder, i)
    root.add(boat)
    boat.position.set(x + offset * cos(angle), 0, z - offset * sin(angle))
    stages.push({ boat, angle, z })
  }
  root.userData.river = (t) => {
    for (const { boat, angle, z } of stages) {
      const phase = t * 1.18 + z
      boat.position.y = 0.056 * sin(phase) + 0.036 * sin(t * 2.24 + z)
      boat.rotation.set(
        0.022 * cos(phase),
        angle + 0.045 * sin(t * 0.46 + z),
        0.051 * sin(phase + 0.67),
        'YXZ',
      )
    }
  }
}
