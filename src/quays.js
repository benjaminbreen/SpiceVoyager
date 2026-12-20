import { group, box, rod, oval, cloth, cyl, ring, wood, cream, surface } from './mesh.js'
const { sin, cos, PI } = Math
// The diving tenders are drawn up on skids. At the boatyard only one
// strake is in place so the frames and the long keel are still visible.
function slip(parent, frames) {
  const g = group(parent, frames ? 5.9 : -5.9, 0, 1)
  g.rotation.y = frames ? 0.37 : -0.45
  const beam = surface('teak', '#bc7644')
  for (const z of [-1.6, 1.6]) box(g, wood, 0, 0.11, z, 2.6, 0.23, 0.37)
  const node = (k, level, side) => [
    side * (1 - (k / 5.7) ** 2) * (0.21 + level * 0.27),
    0.21 + level * 0.31 + 0.45 * (k / 5) ** 4,
    k * 0.71,
  ]
  for (let k = -5; k <= 5; k++) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const a = node(k, j, side),
          b = node(k, j + 1, side)
        rod(g, wood, a, b, 0.05, 0.076, 6)
        if (k !== 5 && (!frames || j === 0))
          cloth(
            g,
            j === 2 ? '#217069' : j ? '#8b452a' : '#c0713d',
            [a, node(k + 1, j, side), node(k + 1, j + 1, side), b],
            [[0, 1, 2, 0, 2, 3]],
          )
      }
      if (k < 5) rod(g, beam, node(k, 3, side), node(k + 1, 3, side), 0.057)
    }
    if (!frames && k % 3 === 0) box(g, beam, 0, 0.97, k * 0.71, 1.63, 0.12, 0.37)
  }
  if (!frames) {
    for (let n = -1; n <= 1; n++) rod(g, wood, [-0.5 * n, 1, 0], [0.3 * n, 1.25, 3.7], 0.046)
    for (let n = 0; n < 4; n++)
      ring(g, '#ebc67c', 0, 1.1 + n * 0.07, 0, 0.47 - n * 0.03, 0.054).rotation.x = PI / 2
  }
}
function rack(g, x, z, fish) {
  for (const a of [-1, 1]) cyl(g, wood, x + a * 2.1, 1.13, z, 0.058, 0.091, 2.31, 6)
  rod(g, wood, [x - 2.3, 2.15, z], [x + 2.3, 2.15, z], 0.056)
  for (let j = 0; j < 17; j++) {
    const u = x - 2 + j * 0.25
    if (fish) {
      const h = 1.36 + 0.13 * sin(14 * j)
      rod(g, cream, [u, 2.15, z], [u, h, z], 0.012)
      oval(g, j % 2 ? '#bd8172' : '#bab89e', u, h, z, 0.103, 0.32, 0.09, true)
      cyl(g, '#7b594d', u, h + 0.34, z, 0.11, 0.018, 0.18, 4)
    } else {
      for (const a of [-1, 1])
        rod(g, '#c9a26a', [u, 2.1, z], [u + a * 0.45, 0.39 + 0.23 * cos(u), z + 0.21], 0.017)
      if (j % 2 === 0) oval(g, '#b64c31', u, 2.06, z, 0.104, 0.126, 0.104, true)
    }
  }
}
export function industry(g, q, rand) {
  switch (q.key) {
    case '0-0':
      slip(g, false)
      rack(g, 6, 3, false)
      break
    case '0-1':
      for (const s of [-1, 1]) {
        box(g, wood, 6 * s, 0.49, 2.4, 3.8, 0.15, 1.15)
        for (const a of [-1, 1]) box(g, wood, 6 * s + a * 1.51, 0.25, 2.4, 0.18, 0.51, 0.96)
        for (let j = 0; j < 9; j++) {
          for (let k = 0; k < 3; k++)
            ring(g, cream, 6 * s - 1.57 + 0.38 * j, 0.61 + 0.059 * k, 2.53, 0.139, 0.034).rotation.x = PI / 2
          cyl(g, '#cf7137', 6 * s - 1.57 + 0.38 * j, 0.74, 2, 0.064, 0.117, 0.32)
        }
        for (const side of [-1, 1]) cyl(g, wood, 6 * s + 2 * side, 1.32, 2.4, 0.061, 0.08, 2.8, 6)
        for (let j = 0; j < 4; j++) {
          const x = 6 * s - 1.5 + j,
            y = 2.73 - 0.15 * cos(j)
          box(g, j % 2 ? '#9e3432' : '#e8ba96', x, y, 2.4, 1.06, 0.06, 3.2).rotation.x = 0.17
          box(g, j % 2 ? '#e8ba96' : '#9e3432', x, y - 0.47, 4, 1, 0.48, 0.06)
        }
      }
      break
    case '0-2':
      for (const a of [-1, 1]) {
        rack(g, 6 * a, -0.75, true)
        for (let j = 0; j < 3; j++) {
          const z = 3 + j * 1.67
          box(g, '#cfad89', a * 6, 0.09, z, 5, 0.25, 1.66)
          box(g, ['#87b4a2', '#cc9d90', '#f2debb'][j], a * 6, 0.22, z, 4.72, 0.04, 1.38)
          for (let k = 0; k < 5; k++)
            cyl(g, cream, a * 6 + 1.9 * rand(), 0.23, z + rand() - 0.5, 0.03, 0.42, 0.61, 7)
        }
      }
      break
    case '1-0':
      for (let j = 0; j < 4; j++) box(g, cream, 0, 0.13 + j * 0.129, -2.5 - j * 0.41, 4.22, 0.29, 0.46)
      for (const a of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = a * (3 + j * 2)
          cyl(g, cream, x, 0.56, 2, 0.29, 0.39, 1.27, 6)
          cyl(g, '#bb6739', x, 1.31, 2, 0.04, 0.44, 0.43, 6)
          if (j) rod(g, wood, [x, 0.85, 2], [x - 2 * a, 0.85, 2], 0.05)
        }
        for (let j = 0; j < 15; j++) {
          const x = a * (2.7 + j * 0.36)
          const y = 4.6 - 1.32 * sin(j * 0.21)
          cloth(
            g,
            ['#9a3428', cream, '#17766e'][j % 3],
            [
              [x, y, -1],
              [x + a * 0.36, 4.6 - 1.32 * sin((j + 1) * 0.21), -1],
              [x + a * 0.18, y - 0.53, -1],
            ],
            [[0, 1, 2]],
          )
        }
      }
      break
    case '1-1':
      for (const a of [-1, 1]) {
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 18; k++) {
            const x = a * (3.8 + k * 0.26),
              z = 2 + j * 1.6
            for (let l = -1; l <= 1; l++)
              rod(
                g,
                l ? '#84922d' : '#b1b546',
                [x, 0.18, z],
                [x + l * 0.11, 0.68 + rand() * 0.23, z + rand() * 0.21],
                0.029,
                0.013,
                4,
              )
          }
        for (let j = 0; j < 4; j++) {
          const y = 0.5 + j * 0.38
          cyl(g, '#bc893a', a * 5, y, -2, 1.4 - 0.34 * j, 1.65 - 0.32 * j, 0.53, 12)
        }
      }
      break
    case '1-2':
      slip(g, true)
      for (let k = 0; k < 7; k++)
        box(g, '#884625', -5, 0.24 + k * 0.18, 4, 5 - k * 0.2, 0.155, 1.05).rotation.y = 0.05 * cos(k)
      for (let k = 0; k < 2; k++) rod(g, wood, [3, 0, 4], [3 + 2 * k, 5, 4], 0.118)
      rod(g, wood, [3, 4.8, 4], [7, 5.28, 4], 0.105)
      rod(g, wood, [7, 5.28, 4], [7, 2.13, 4], 0.036)
      ring(g, wood, 7, 2, 4, 0.32, 0.094)
  }
}
