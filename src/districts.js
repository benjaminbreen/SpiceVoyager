import { group, rod, cloth, cyl, box, oval, path, rand, cream, wood } from './mesh.js'
import { TAU } from './world.js'
const { sin, cos } = Math
function fishing(g, x, z, r, k = 1) {
  const q = group(g, x, 0, z)
  q.rotation.y = r
  q.scale.setScalar(k)
  for (let i = -3; i <= 3; i++) {
    rod(q, wood, [i, -0.8, 0], [i + 0.09 * sin(i), 1.72 + rand() * 0.56, 0], 0.057, 0.035)
    if (i < 3)
      path(
        q,
        '#d5b175',
        [
          [i, 1.64, 0],
          [i + 0.5, 1.53, 0.04],
          [i + 1, 1.64, 0],
        ],
        0.028,
      )
  }
  for (let j = -14; j <= 14; j++)
    for (let s of [-1, 1]) {
      let x = j * 0.18
      rod(q, s > 0 ? '#78603c' : '#a1875b', [x, 0.12, 0.06], [x + 0.48 * s, 1.58, 0.06], 0.012, 0.012, 3)
    }
  for (let j = 0; j < 15; j++)
    oval(q, j % 3 ? '#ebc48d' : '#a73922', j * 0.398 - 2.84, 1.57, 0, 0.091, 0.083, 0.082, true)
}
function shade(g, x, z, a) {
  const q = group(g, x, 1.21, z)
  q.rotation.y = a
  for (let s of [-1, 1]) {
    rod(q, wood, [s * 2.2, 0, 0], [s * 2.2, 2.63, 0], 0.063)
    for (let j = 0; j < 6; j++)
      box(q, j % 2 ? '#e1aa5c' : '#86342c', s * 2.21, 2.1 + 0.06 * j, 0, 0.154, 0.056, 0.149)
  }
  for (let j = 0; j < 22; j++) {
    let p = (u, v) => [(u - 11) * 0.2, 2.48 - 0.36 * sin((u * Math.PI) / 22) + 0.52 * v, -v * 1.8]
    cloth(
      q,
      j % 5 === 0 ? '#633242' : j % 5 === 1 ? '#eaa569' : '#a13327',
      [p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1)],
      [[0, 1, 2, 0, 2, 3]],
    )
    let [xx, y] = p(j, 0)
    box(q, '#762439', xx + 0.093, y - 0.145, 0, 0.213, 0.35, 0.044)
    box(q, j % 2 ? '#ffe3a6' : '#253143', xx + 0.093, y - 0.145, 0, 0.134, 0.134, 0.066).rotation.z = 0.785
  }
}
export function district(g, i) {
  if (!i) {
    fishing(g, 10, -19, 0.52)
    fishing(g, -11, -18, -0.54)
    for (let [x, z] of [
      [5, -6],
      [-7, -10],
    ]) {
      let h = group(g, x, 1.23, z)
      h.rotation.y = x * 0.046
      for (let a of [-1, 1])
        for (let b of [-1, 1]) rod(h, wood, [a * 1.45, 0, b * 0.68], [a * 1.45, 0.87, b * 0.68], 0.047)
      for (let j = 0; j < 11; j++) box(h, '#986038', 0, 0.77, j * 0.14 - 0.7, 3.24, 0.087, 0.115)
      for (let j = 0; j < 6; j++) {
        let q = group(h, j * 0.49 - 1.22, 0.84, 0)
        for (let l = 0; l < 7; l++) {
          let u = 0.104 * cos((l * TAU) / 7),
            y = 0.15 + 0.104 * sin((l * TAU) / 7)
          rod(q, l % 2 ? '#c57037' : '#a74721', [u, y, -0.61], [u, y, 0.61 + rand() * 0.17], 0.06)
        }
        for (let s of [-1, 1]) rod(q, cream, [0, 0.15, s * 0.38], [0, 0.15, s * 0.38 + 0.033], 0.169)
      }
    }
  } else if (i === 1) {
    for (let s of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        let q = group(g, s * (3 + j * 1.52), 0, 18.2 - j * j * 0.103)
        q.rotation.y = s * j * 0.134
        for (let k = 0; k < 5; k++)
          box(
            q,
            k === 4 ? '#e8bf93' : j % 2 ? '#994733' : '#ae5741',
            0,
            0.13 + k * 0.276,
            0,
            1.59,
            0.258,
            1.42,
          )
        if (j % 2 === 0) cyl(q, wood, 0, 1.59, 0, 0.14, 0.19, 0.59)
      }
    }
  } else {
    shade(g, 0, -2.36, 0.3)
    shade(g, 8, 6, -1.79)
    shade(g, -8.8, 1, 1.62)
  }
}
export function facade(h, i, y, w, d) {
  if (i === 0) {
    for (let s of [-1, 1])
      for (let j = 0; j < 12; j++)
        box(h, j % 2 ? '#c19662' : '#a97545', s * w * 0.5, 1.68 + j * 0.063, 0, 0.104, 0.046, d)
    for (let s of [-1, 1])
      rod(h, wood, [s * w * 0.455, 0, d * 0.59], [s * w * 0.455, y + 0.18, d * 0.59], 0.065)
  } else if (i === 1) {
    const q = group(h, 0, 0, d / 2 + 0.39)
    for (let k = -1; k <= 1; k++) {
      let x = (k * w) / 3
      for (let l = 0; l <= 12; l++) {
        let a = (Math.PI * l) / 12
        box(
          q,
          '#f8dfb4',
          x + (cos(a) * w) / 6,
          2.19 + (sin(a) * w) / 6,
          0,
          0.233,
          w * 0.047,
          0.31,
        ).rotation.z = a
      }
      for (let s of [-1, 1]) {
        let a = x + (s * w) / 6
        cyl(q, '#ffe1b8', a, 1.1, 0, 0.107, 0.142, 2.23)
        for (let y of [0.19, 2.17]) box(q, '#bd8259', a, y, 0, 0.33, 0.181, 0.36)
      }
    }
    box(q, wood, 0, 3.21, 0, w + 0.36, 0.17, 0.96)
    for (let j = 0; j < 32; j++) box(q, '#563029', (j / 31 - 0.5) * w, 3.68, 0.41, 0.071, 0.92, 0.072)
    for (let l of [3.42, 4.08]) box(q, '#863f28', 0, l, 0.41, w + 0.23, 0.128, 0.146)
  } else {
    for (let x = -w * 0.46; x <= w * 0.49; x += 0.39) {
      box(h, wood, x, y - 0.238, 0, 0.124, 0.143, d + 0.76)
      box(h, '#c28650', x, y + 0.32, d / 2, 0.251, 0.58, 0.238)
    }
    for (let s of [-1, 1])
      for (let j = 0; j < 6; j++)
        box(h, '#7c4229', s * w * 0.326 + (j - 2.5) * 0.147, 1.68, d / 2 + 0.18, 0.051, 1.41, 0.042)
  }
}
