import * as T from 'three'
import { group, mesh, box, cyl, rod, oval, path, ring, cloth, bake, surface, handheld } from './mesh.js'
import { TAU, rng, dist, clamp } from './world.js'
import { citizen } from './citizen.js'
import { reach } from './gesture.js'
import { porters } from './porters.js'

const { sin, cos, PI } = Math
const ivory = '#ffe5b4',
  rope = '#cf9b60',
  dark = '#4c2920',
  ink = '#312524',
  red = '#963625'
const brass = surface('brass', '#deab58'),
  silver = surface('brass', '#d8cec2')
const timber = surface('teak', '#ffdfbb', 1, 0.48),
  oak = surface('teak', '#d8a583', 0.61, 0.94)
const cane = surface('cane', '#ffe7b5', 1, 0.56),
  skin = surface('linen', '#ffdfb8', 0.72, 0.72)
const palettes = [
  { dye: '#166765', border: '#bf4930', pattern: 'madder', clay: '#af522f', trim: '#ffcb6a' },
  { dye: '#9e3e2f', border: '#22516a', pattern: 'madder', clay: '#dda269', trim: '#ffd381' },
  { dye: '#283d66', border: '#aa362b', pattern: 'ajrak', clay: '#b5623a', trim: '#e5aa65' },
]

function hoop(g, c, x, y, z, r, w) {
  const band = ring(g, c, x, y, z, r, w)
  band.rotation.x = PI / 2
  return band
}
function disc(g, c, x, y, z, r, d) {
  const o = cyl(g, c, x, y, z, r, r, d, 28)
  o.rotation.x = PI / 2
  return o
}
function knot(g, x, y, z, r = 0.057) {
  for (let i = 0; i < 3; i++) cyl(g, i === 1 ? rope : ivory, x, y + i * 0.023, z, r, r, 0.02, 9)
}
function coil(g, x, y, z, r) {
  for (let i = 0; i < 4; i++)
    hoop(g, i % 2 ? rope : '#b17c44', x + 0.012 * sin(i * 5), y + 0.017 + i * 0.033, z, r + i * 0.003, 0.021)
  path(
    g,
    rope,
    [
      [x - r, y + 0.126, z],
      [x - r * 0.37, y + 0.145, z + r],
      [x + r, y + 0.06, z + r * 0.82],
      [x + r * 1.22, y + 0.01, z + r * 0.43],
    ],
    0.015,
  )
}

// The paper plan follows the same routes as the playable district.
function chartMaterial(layout) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 512
  const a = c.getContext('2d'),
    rand = rng(layout.seed)
  const paper = a.createRadialGradient(363, 208, 91, 386, 198, 429)
  paper.addColorStop(0, '#fff1c2')
  paper.addColorStop(1, '#d9ad73')
  a.fillStyle = paper
  a.fillRect(0, 0, 768, 512)
  a.fillStyle = '#935d2722'
  for (let i = 0; i < 3500; i++) a.fillRect(768 * rand(), 512 * rand(), 2 * rand(), 1.3)
  for (const inset of [12, 19, 33]) {
    a.strokeStyle = inset === 19 ? '#af492e' : dark
    a.lineWidth = inset === 12 ? 3 : 1.5
    a.strokeRect(inset, inset, 768 - 2 * inset, 512 - 2 * inset)
  }
  const route = layout.rooms
  const xs = route.map((r) => r.x),
    zs = route.map((r) => r.z)
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minZ = Math.min(...zs),
    maxZ = Math.max(...zs)
  const scale = Math.min(456 / (maxX - minX), 321 / (maxZ - minZ))
  const sites = route.map((r) => [
    456 + scale * (r.x - (maxX + minX) / 2),
    248 + scale * (r.z - (maxZ + minZ) / 2),
  ])
  function line(points, color, width) {
    a.beginPath()
    for (const p of points) a.lineTo(...p)
    a.strokeStyle = color
    a.lineWidth = width
    a.stroke()
  }
  const shore = []
  for (let i = 0; i <= 43; i++) shore.push([34 + i * 16.3, 436 + 6 * sin(i * 0.5) + rand() * 8])
  for (const n of [0, 9, 16, 23])
    line(
      shore.map(([x, y]) => [x, y + n]),
      n ? '#58978d' : '#2c5350',
      n ? 2 : 4,
    )
  for (const { a: i, b: j } of layout.edges) {
    const [u, v] = sites[i],
      [x, y] = sites[j]
    const d = Math.hypot(x - u, y - v)
    const side = (y - v) / d,
      up = (u - x) / d
    for (const s of [-1, 1]) {
      line(
        [
          [u + s * side * 3, v + s * up * 3],
          [x + s * side * 3, y + s * up * 3],
        ],
        '#805137',
        1.5,
      )
      for (let n = 18; n < d - 15; n += 8 + rand() * 8) {
        const f = n / d
        const a = u + (x - u) * f + side * 10 * s,
          b = v + (y - v) * f + up * 10 * s
        line(
          [
            [a, b],
            [a + s * side * 7, b + s * up * 7],
          ],
          '#846745',
          1.5,
        )
      }
    }
  }
  for (const [i, [x, y]] of sites.entries()) {
    a.fillStyle = '#f2ce89'
    a.fillRect(x - 9, y - 9, 18, 18)
    a.strokeStyle = dark
    a.strokeRect(x - 9, y - 9, 18, 18)
    a.fillStyle = i === 0 ? '#ac3826' : '#387a73'
    a.beginPath()
    a.moveTo(x - 13, y - 6)
    a.lineTo(x, y - 18)
    a.lineTo(x + 13, y - 6)
    a.fill()
    a.fillRect(x - 3, y + 1, 6, 9)
    for (let j = 0; j < 3; j++)
      line(
        [
          [x + 15, y + j * 5 - 6],
          [x + 29 + 14 * rand(), y + j * 5 - 7],
        ],
        '#754725',
        1.7,
      )
  }
  a.save()
  a.translate(131, 146)
  for (let i = 0; i < 16; i++) {
    const h = i % 2 ? 38 : i % 4 ? 54 : 72
    line(
      [
        [0, 0],
        [0, -89],
      ],
      '#a95d43',
      1.4,
    )
    for (const s of [-1, 1]) {
      a.fillStyle = s < 0 ? (i % 4 ? '#235955' : red) : '#e4bc82'
      a.beginPath()
      a.moveTo(0, 0)
      a.lineTo(8 * s, -19)
      a.lineTo(0, -h)
      a.closePath()
      a.fill()
    }
    a.rotate(PI / 8)
  }
  for (const r of [59, 63, 80]) {
    a.strokeStyle = '#965033'
    a.lineWidth = 2
    a.beginPath()
    a.arc(0, 0, r, 0, TAU)
    a.stroke()
  }
  a.restore()
  a.fillStyle = dark
  a.font = 'italic bold 29px Georgia, serif'
  a.fillText(['Mannar', 'Goa', 'Lahari'][layout.port], 68, 277)
  a.font = 'italic 23px Georgia, serif'
  a.fillText('1679', 94, 310)
  for (let i = 0; i < 7; i++)
    line(
      [
        [72, 344 + i * 8],
        [112 + 68 * rand(), 343 + i * 8],
      ],
      '#875130',
      2,
    )
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = handheld ? 1 : 4
  return new T.MeshStandardMaterial({ map, roughness: 0.99 })
}

function rug(g, p, w = 2.19, d = 1.62) {
  box(g, p.dye, 0, 0.009, 0, w, 0.017, d)
  box(g, ivory, 0, 0.018, 0, w - 0.056, 0.009, d - 0.063)
  box(g, surface(p.pattern, '#fff0df', 1, 0.77), 0, 0.025, 0, w - 0.09, 0.011, d - 0.092)
  for (const s of [-1, 1])
    for (let j = 0; j < 28; j++) {
      box(g, j % 3 ? rope : p.dye, ((j - 13.5) * w) / 28, 0.013, s * (d * 0.5 + 0.03), 0.032, 0.014, 0.1)
    }
}
function shade(g, p) {
  for (const x of [-1.075, 1.075]) {
    for (const z of [-0.65, 0.638]) {
      cyl(g, oak, x, 1.159, z, 0.044, 0.065, 2.318, 8)
      knot(g, x, 2.13, z)
      knot(g, x, 0.18, z, 0.072)
      rod(g, timber, [x, 1.81, z], [x * 0.73, 2.185, z], 0.031)
    }
    rod(g, dark, [x, 2.21, -0.78], [x, 2.21, 0.78], 0.048)
    rod(g, oak, [x, 2.17, -0.7], [x, 2.492, 0], 0.042)
    rod(g, oak, [x, 2.17, 0.7], [x, 2.492, 0], 0.042)
  }
  rod(g, dark, [-1.2, 2.558, 0], [1.2, 2.558, 0], 0.05)
  // Sewn stripes follow the ridge and sag a little between the rails.
  const width = 2.36 / 11
  for (const s of [-1, 1]) {
    rod(g, dark, [-1.17, 2.2, 0.655 * s], [1.17, 2.2, 0.655 * s], 0.043)
    for (let i = 0; i < 11; i++) {
      const x = -1.18 + i * width
      const points = [],
        faces = []
      const dye = i % 2 ? '#ffe8bc' : p.dye
      for (let j = 0; j < 4; j++) {
        const f = j / 3
        for (let k = 0; k <= 4; k++) {
          const u = k / 4
          points.push([
            x + width * u,
            2.597 - 0.36 * f - 0.064 * sin(f * PI) + 0.033 * sin(u * PI),
            s * f * 0.758,
          ])
          const n = j * 5 + k
          if (j && k) faces.push([n - 6, n - 1, n], [n - 6, n, n - 5])
        }
      }
      cloth(g, surface('linen', dye, 0.89, 0.74, 'xz'), points, faces)
      for (let k = 0; k < 4; k++) {
        const a = x + (k * width) / 4,
          b = a + width / 4
        const end = (u) => 2.095 - 0.067 * sin((u * PI) / 4)
        cloth(
          g,
          dye,
          [
            [a, points[15 + k][1], s * 0.758],
            [b, points[16 + k][1], s * 0.758],
            [b, end(k + 1), s * 0.787],
            [a, end(k), s * 0.787],
          ],
          [
            [0, 1, 2],
            [0, 2, 3],
          ],
        )
      }
      box(g, p.border, x + width * 0.5, 2.177, s * 0.779, width, 0.035, 0.019)
      box(g, p.trim, x + width * 0.5, 2.148, s * 0.783, width, 0.012, 0.019)
    }
  }
}
function desk(g, p, h = 0.88, w = 1.88, d = 0.817, z = 0.122) {
  const frame = group(g, 0, 0, z)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.11)
    for (const end of [-1, 1]) {
      const v = (d / 2 - 0.096) * end
      cyl(frame, oak, x, h / 2, v, 0.059, 0.045, h, 8)
      for (const y of [0.087, 0.189, h - 0.18]) cyl(frame, dark, x, y, v, 0.072, 0.072, 0.042, 8)
      cyl(frame, brass, x, 0.12, v, 0.054, 0.054, 0.026, 8)
    }
    box(frame, dark, x, 0.235, 0, 0.08, 0.073, d - 0.08)
    box(frame, oak, 0, h - 0.132, s * (d / 2 - 0.065), w - 0.088, 0.153, 0.046)
  }
  box(frame, oak, 0, 0.224, 0, w - 0.22, 0.088, 0.081)
  box(frame, timber, 0, h - 0.047, 0, w, 0.094, d)
  box(frame, p.trim, 0, h - 0.054, 0, w + 0.01, 0.012, d + 0.011)
  for (let j = 0; j < 3; j++) {
    const x = ((j - 1) * (w - 0.34)) / 3
    box(frame, timber, x, h - 0.143, d / 2 - 0.036, (w - 0.38) / 3, 0.125, 0.044)
    oval(frame, brass, x, h - 0.138, d / 2, 0.037, 0.025, 0.031)
  }
}
function journal(g, p, x, y, z, a = 0) {
  const q = group(g, x, y, z)
  q.rotation.y = a
  for (const s of [-1, 1]) {
    const page = group(q, s * 0.151, 0.022, 0)
    page.rotation.z = s * 0.106
    box(page, p.border, 0, 0, 0, 0.325, 0.022, 0.408)
    box(page, ivory, 0, 0.028, 0, 0.306, 0.047, 0.392)
    box(page, red, s * 0.11, 0.052, 0, 0.003, 0.004, 0.354)
    for (let j = 0; j < 9; j++) {
      const w = 0.095 + 0.046 * cos(j * 2.4)
      box(page, j === 0 ? red : ink, -0.07 * s + (s * w) / 2, 0.052, (j - 4) * 0.034, w, 0.004, 0.005)
    }
  }
  box(q, p.dye, 0, 0.068, 0.128, 0.027, 0.005, 0.26)
}
function papers(g, p, x, y, z, a = 0) {
  const q = group(g, x, y, z)
  q.rotation.y = a
  for (let j = 0; j < 4; j++)
    box(q, j % 2 ? ivory : '#dca977', 0, 0.013 + j * 0.023, 0, 0.294, 0.021, 0.212, 0.039 * sin(j * 7))
  for (let s of [-1, 1]) box(q, rope, 0.088 * s, 0.054, 0, 0.012, 0.093, 0.227)
  box(q, p.dye, 0, 0.094, 0, 0.306, 0.008, 0.022)
  cyl(q, red, 0.057, 0.1, 0.018, 0.034, 0.039, 0.012, 9)
}
function pens(g, p, x, y, z) {
  const q = group(g, x, y, z)
  cyl(q, surface('glaze', p.dye), 0, 0.08, 0, 0.076, 0.089, 0.16)
  for (const h of [0.02, 0.139]) hoop(q, brass, 0, h, 0, 0.08, 0.008)
  cyl(q, ink, 0, 0.164, 0, 0.063, 0.063, 0.007)
  for (let i = 0; i < 4; i++)
    rod(
      q,
      i % 2 ? ivory : rope,
      [(i - 2) * 0.019, 0.16, 0],
      [(i - 1.5) * 0.083, 0.32 + 0.064 * sin(i), 0.068 * cos(i)],
      0.009,
      0.006,
    )
}
function basket(g, x, y, z, r, h) {
  const q = group(g, x, y, z)
  cyl(q, cane, 0, h * 0.5, 0, r, r * 0.68, h, 14)
  cyl(q, dark, 0, h + 0.001, 0, r * 0.928, r * 0.928, 0.006, 14)
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    rod(q, rope, [r * 0.68 * sin(a), 0, r * 0.68 * cos(a)], [r * sin(a), h, r * cos(a)], 0.009)
  }
  for (const s of [0, 0.88, 1]) hoop(q, rope, 0, h * s, 0, r * (0.69 + 0.31 * s), 0.014)
  return q
}
function stock(g, x, y, z, r, port) {
  const q = basket(g, x, y, z, r, 0.31)
  if (port === 1) {
    pepper(q, 0, 0.31, 0, r)
    return
  }
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4,
      u = 0.79 * r * Math.sqrt(i / 21)
    const col = port === 0 ? ['#b59172', '#eddbb3', '#9b7966'] : [ivory, '#efe8ce', '#f7debd']
    const o = oval(
      q,
      col[i % 3],
      u * sin(a),
      0.366 - 0.051 * (u / r),
      u * cos(a),
      r * 0.23,
      port === 0 ? 0.034 : r * 0.188,
      r * 0.315,
      true,
    )
    o.rotation.set(i * 0.33, a, 0)
  }
}
function pepper(g, x, y, z, r) {
  const heap = group(g, x, y, z)
  oval(heap, '#493021', 0, 0, 0, r * 0.949, r * 0.298, r * 0.949)
  const count = handheld ? 34 : 76
  for (let i = 0; i < count; i++) {
    const a = i * 2.399,
      u = Math.sqrt(i / count) * 0.92
    const col = ['#261f18', '#513928', '#372327', '#664333'][i % 4]
    const radius = 0.021 + 0.004 * sin(i * 3)
    oval(
      heap,
      col,
      r * u * sin(a),
      r * 0.292 * Math.sqrt(1 - u * u),
      r * u * cos(a),
      radius,
      radius,
      radius,
      true,
    )
  }
}
function vessel(g, p, x, y, z, size, colour = p.clay) {
  const q = group(g, x, y, z)
  q.scale.setScalar(size)
  const mat = surface('glaze', colour)
  const profile = [
    [0.154, 0],
    [0.252, 0.071],
    [0.34, 0.262],
    [0.339, 0.443],
    [0.279, 0.57],
    [0.131, 0.685],
    [0.114, 0.789],
    [0.16, 0.81],
    [0.161, 0.849],
    [0.114, 0.842],
    [0.098, 0.766],
  ]
  mesh(
    q,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      20,
    ),
    mat,
  )
  cyl(q, ink, 0, 0.773, 0, 0.108, 0.109, 0.008, 16)
  for (const h of [0.276, 0.31, 0.394, 0.433])
    cyl(q, h === 0.31 ? p.dye : ivory, 0, h, 0, 0.344, 0.344, 0.018, 20)
  for (const s of [-1, 1])
    path(
      q,
      mat,
      [
        [0.126 * s, 0.728, 0],
        [0.261 * s, 0.706, 0],
        [0.322 * s, 0.61, 0],
        [0.291 * s, 0.526, 0],
      ],
      0.029,
    )
  return q
}

// Pin a chart to cedar battens or lay it on a surveyor's bench.
function chartDesk(s) {
  const { g, p, part, port } = s
  rug(g, p)
  shade(g, p)
  desk(g, p)
  const frame = part(-0.385, 1.418, -0.058)
  frame.rotation.x = -0.144
  box(frame, oak, 0, 0, -0.051, 1.038, 0.814, 0.067)
  for (const a of [-1, 1]) {
    box(frame, dark, a * 0.497, 0, 0, 0.036, 0.793, 0.047)
    box(frame, timber, 0, 0.385 * a, 0, 1.08, 0.071, 0.059)
    rod(frame, timber, [0.381 * a, -0.539, 0.041], [0.381 * a, 0.231, -0.089], 0.035)
    rod(frame, oak, [0.381 * a, -0.493, -0.386], [0.381 * a, 0.19, -0.092], 0.028)
    for (const b of [-1, 1]) oval(frame, brass, 0.444 * a, 0.293 * b, 0.008, 0.016)
  }
  s.sheet(frame, 0.945, 0.675)
  journal(g, p, 0.435, 0.88, 0.041, -0.21)
  pens(g, p, 0.776, 0.88, -0.104)
  for (const a of [0, 1, 2]) {
    const z = 0.146 + a * 0.119
    rod(g, a === 1 ? rope : ivory, [-0.856, 0.93, z], [-0.174, 0.93, z], 0.048)
    rod(g, p.border, [-0.549, 0.93, z], [-0.492, 0.93, z], 0.051)
  }
  stock(g, -0.738, 0.02, 0.891, 0.29, port)
  vessel(g, p, 0.837, 0.024, 0.833, 0.674)
}

function balance({ g, p, part, port }) {
  rug(g, p, 2.05, 1.56)
  desk(g, p, 0.782, 1.89, 0.846, 0)
  cyl(g, dark, 0, 0.839, 0, 0.154, 0.211, 0.114)
  cyl(g, brass, 0, 1.497, 0, 0.03, 0.056, 1.25, 12)
  for (const h of [0.939, 1.042, 1.824, 2.105]) cyl(g, brass, 0, h, 0, 0.076, 0.076, 0.04)
  const beam = part(0, 1.99)
  rod(beam, brass, [-0.807, 0, 0], [0.807, 0, 0], 0.026)
  rod(beam, brass, [0, 0, 0], [0, 0.254, 0], 0.021, 0.004)
  const pans = []
  for (const d of [-1, 1]) {
    rod(beam, dark, [0, 0.089, 0], [0.774 * d, 0, 0], 0.024, 0.011)
    ring(beam, brass, d * 0.662, 0, 0, 0.051, 0.012)
    const pan = part()
    pans.push({ d, pan })
    for (let j = 0; j < 3; j++) {
      const a = (j * TAU) / 3
      rod(pan, brass, [0, -0.038, 0], [0.289 * cos(a), -0.626, 0.289 * sin(a)], 0.007)
    }
    cyl(pan, brass, 0, -0.681, 0, 0.304, 0.148, 0.108, 20)
    hoop(pan, ivory, 0, -0.626, 0, 0.299, 0.008)
    if (d < 0) pepper(pan, 0, -0.626, 0, 0.284)
    else {
      for (let i = -1; i <= 1; i++) {
        const h = 0.182 - Math.abs(i) * 0.057
        cyl(pan, dark, i * 0.144, h * 0.5 - 0.624, 0, 0.049, 0.068, h, 8)
        cyl(pan, brass, i * 0.144, h - 0.62, 0, 0.048, 0.048, 0.026, 8)
      }
    }
    stock(g, 0.724 * d, 0.028, 0.744, 0.306, 1)
  }
  journal(g, p, -0.477, 0.784, 0.101)
  papers(g, p, 0.53, 0.783, 0.135)
  stock(g, 0.364, 0.027, -0.814, 0.365, port)
  return (t, f) => {
    const a = (0.116 + 0.042 * sin(t * 2)) * (1 - f)
    beam.rotation.z = a
    for (const { d, pan } of pans) pan.position.set(d * 0.662 * cos(a), 1.99 + d * 0.662 * sin(a), 0)
  }
}

function survey({ g, p, part, sheet }) {
  const mount = group(g, 0.408, 0, -0.073)
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3 + 0.54
    const leg = (r, y) => [r * sin(a), y, r * cos(a)]
    rod(mount, oak, leg(0.732, 0.029), leg(0.126, 1.22), 0.034, 0.061, 8)
    rod(mount, brass, leg(0.732, 0.029), leg(0.693, 0.114), 0.039)
    rod(mount, dark, leg(0.471, 0.547), [0, 0.406, 0], 0.026)
  }
  cyl(mount, brass, 0, 1.228, 0, 0.19, 0.206, 0.115)
  for (const s of [-1, 1]) rod(mount, timber, [0, 1.251, 0], [s * 0.478, 1.789, 0], 0.038)
  const dial = group(mount, 0, 1.79, 0)
  ring(dial, brass, 0, 0, 0, 0.423, 0.054)
  ring(dial, brass, 0, 0.539, 0, 0.071, 0.018)
  for (let i = 0; i < 48; i++) {
    const a = (TAU * i) / 48
    if (i % 12 === 0) rod(dial, brass, [0, 0, 0], [0.409 * sin(a), 0.409 * cos(a), 0], 0.024)
    box(
      dial,
      i % 3 ? dark : ivory,
      0.423 * sin(a),
      0.423 * cos(a),
      0.053,
      0.012,
      i % 3 ? 0.037 : 0.068,
      0.01,
    ).rotation.z = -a
  }
  const sight = part(0.408, 1.79, 0.013)
  rod(sight, brass, [-0.481, 0, 0], [0.481, 0, 0], 0.026)
  disc(sight, dark, 0, 0, 0.006, 0.063, 0.069)
  disc(sight, brass, 0, 0, 0.041, 0.043, 0.014)
  for (const d of [-1, 1]) box(sight, brass, d * 0.394, 0, 0.063, 0.017, 0.107, 0.113)
  const bench = group(g, -0.603, 0, 0.289)
  desk(bench, p, 0.837, 0.967, 0.715, 0)
  const map = part(-0.604, 0.842, 0.287)
  map.rotation.x = -PI / 2
  sheet(map, 0.878, 0.649)
  const compass = group(bench, 0, 0.909, 0.018)
  cyl(compass, dark, 0, 0, 0, 0.238, 0.23, 0.129, 20)
  hoop(compass, brass, 0, 0.071, 0, 0.224, 0.016)
  cyl(compass, ivory, 0, 0.069, 0, 0.208, 0.208, 0.011, 20)
  for (let i = 0; i < 16; i++) {
    const rose = group(compass, 0, 0.078, 0)
    rose.rotation.y = (i * TAU) / 16
    const h = i % 2 ? 0.104 : 0.19
    cloth(
      rose,
      i % 4 ? ink : red,
      [
        [-0.024, 0, 0.051],
        [0, 0, h],
        [0.024, 0, 0.051],
        [0, 0, 0],
      ],
      [
        [0, 1, 3],
        [3, 1, 2],
      ],
    )
  }
  coil(g, 0.168, 0.005, 0.819, 0.181)
  return (t, f) => {
    sight.rotation.z = 0.842 - 0.687 * f
  }
}

// The salvage skiff rests in two cradles. A tackle on the mast lifts the basket.
function skiff({ g, p, part }) {
  function plank(a, h, d) {
    const t = (a - 8) / 8
    const width = (0.063 + 0.348 * (1 - t * t)) * sin(0.178 + h * 1.37)
    return [1.372 * t, 0.155 + 0.31 * t ** 4 + h * 0.437, -0.131 + d * width]
  }
  for (const d of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const points = [],
        faces = []
      for (let i = 0; i <= 16; i++) {
        points.push(plank(i, k / 6, d), plank(i, (k + 1) / 6, d))
        const n = i * 2
        if (i > 0) faces.push([n - 2, n - 1, n], [n, n - 1, n + 1])
      }
      cloth(
        g,
        k === 4 ? p.dye : surface('teak', k % 2 ? '#efc697' : '#bd8e6c', 0.51, 0.68, 'xy'),
        points,
        faces,
      )
      if (k >= 3)
        path(
          g,
          k === 5 ? dark : p.trim,
          points.filter((_, i) => i % 2),
          k === 5 ? 0.026 : 0.012,
        )
    }
    const x = d * 1.379
    rod(g, dark, [x, 0.426, -0.131], [x, 1.015, -0.131], 0.071, 0.046)
    box(g, oak, d * 0.648, 0.091, -0.07, 0.173, 0.182, 0.916)
    for (const end of [-1, 1])
      rod(g, oak, [d * 0.648, 0.036, -0.128 + end * 0.404], [d * 0.648, 0.367, -0.128 + end * 0.243], 0.058)
    box(g, timber, d * 0.517, 0.522, -0.13, 0.206, 0.06, 0.692)
  }
  path(
    g,
    oak,
    Array.from({ length: 17 }, (_, i) => plank(i, 0, 1)),
    0.04,
  )
  rod(g, oak, [-0.942, 0.16, 0.743], [0.942, 0.16, 0.743], 0.094)
  for (const d of [-1, 1]) {
    rod(g, timber, [d * 0.558, 0.579, -0.44], [d * 0.636, 0.22, 0.748], 0.036)
    knot(g, d * 0.634, 0.224, 0.743, 0.051)
  }
  coil(g, -0.533, 0.559, -0.095, 0.158)
  const mast = [-0.287, 2.309, -0.186],
    end = [0.873, 2.038, -0.131]
  rod(g, timber, [-0.253, 0.134, -0.172], mast, 0.063, 0.039)
  rod(g, dark, [-0.536, 1.882, -0.131], end, 0.044, 0.036)
  for (const d of [-1, 1]) rod(g, rope, [d * 1.366, 0.923, -0.176], mast, 0.012)
  // A lashed stone anchor with a wooden stock beside the outrigger.
  const stone = group(g, -0.536, 0.154, 0.992)
  stone.rotation.y = 0.21
  oval(stone, '#796857', 0, 0, 0, 0.245, 0.164, 0.132, true)
  for (const u of [-0.094, 0.094]) {
    const loop = ring(stone, rope, u, 0, 0, 0.137, 0.016)
    loop.rotation.y = PI / 2
  }
  rod(stone, dark, [0, 0, 0], [0, 0.397, 0], 0.036)
  rod(stone, oak, [-0.197, 0.294, 0], [0.197, 0.294, 0], 0.024)
  path(
    g,
    rope,
    [
      [-0.536, 0.547, 0.992],
      [-0.81, 0.336, 0.76],
      [-0.821, 0.369, 0.369],
      [-0.533, 0.599, -0.096],
    ],
    0.013,
  )
  path(g, rope, [mast, [-0.04, 2.181, -0.145], end], 0.011)
  for (let i = 0; i < 6; i++) {
    const x = -0.242 - i * 0.049
    rod(g, i % 2 ? skin : ivory, [x, 0.639, -0.21], [x - 0.071, 1.962, -0.2], 0.048, 0.035)
  }
  for (const y of [0.839, 1.363, 1.772]) rod(g, p.dye, [-0.572, y, -0.183], [-0.24, y, -0.183], 0.024)
  ring(g, brass, 0.834, 1.976, -0.128, 0.071, 0.021)
  const load = part(0.83, 0.688, -0.13)
  basket(load, 0, 0, 0, 0.243, 0.31)
  const parcel = group(load, 0, 0.367, 0)
  parcel.rotation.y = 0.28
  box(parcel, surface('linen', '#efa34f', 0.47, 0.32), 0, 0, 0, 0.3, 0.108, 0.208)
  for (const x of [-0.082, 0.082]) box(parcel, ivory, x, 0, 0, 0.013, 0.116, 0.219)
  box(parcel, ivory, 0, 0, 0, 0.306, 0.015, 0.215)
  disc(parcel, red, 0, 0, 0.111, 0.022, 0.009)
  for (let j = 0; j < 3; j++) {
    const a = (j * TAU) / 3
    rod(load, rope, [0.244 * cos(a), 0.317, 0.244 * sin(a)], [0, 0.629, 0], 0.009)
  }
  const line = part(0.83, 1.949, -0.13)
  cyl(line, rope, 0, -0.5, 0, 0.012, 0.012, 1, 6)
  return (t, f) => {
    load.position.y = 0.688 + f * 0.504
    line.scale.y = 1.949 - load.position.y - 0.629
  }
}

function crate(g, p, x, y, z) {
  const q = group(g, x, y, z)
  box(q, oak, 0, 0.238, 0, 0.958, 0.46, 0.706)
  for (const d of [-1, 1]) {
    box(q, oak, d * 0.472, 0.308, 0, 0.033, 0.599, 0.706)
    for (let j = 0; j < 4; j++) box(q, timber, 0, 0.089 + j * 0.146, 0.366 * d, 0.944, 0.138, 0.022)
    for (const end of [-1, 1]) {
      box(q, dark, 0.417 * d, 0.31, 0.383 * end, 0.074, 0.611, 0.031)
      for (const h of [0.074, 0.512]) oval(q, brass, 0.42 * d, h, 0.401 * end, 0.015, 0.015, 0.01, true)
    }
    box(q, p.dye, 0, 0.322, 0.381 * d, 0.262, 0.225, 0.014)
    for (let j = 0; j < 3; j++)
      box(q, ivory, (j - 1) * 0.061, 0.319, 0.391 * d, 0.021, 0.116, 0.006).rotation.z =
        j === 2 ? -0.66 : 0.04
  }
}
function bale(g, p, x, y, z, dye) {
  const q = group(g, x, y, z)
  const textile = surface(dye ? p.pattern : 'linen', dye ? '#ffeccf' : '#f0bd85', 0.77, 0.56)
  for (let i = 0; i < 5; i++) {
    box(q, textile, 0, 0.056 + i * 0.095, 0, 0.94, 0.101, 0.653, 0.019 * sin(i))
    for (const s of [-1, 1])
      rod(q, textile, [-0.46, 0.056 + i * 0.095, s * 0.304], [0.46, 0.056 + i * 0.095, s * 0.304], 0.056)
  }
  for (let i = -1; i <= 1; i++) {
    const u = i * 0.321
    box(q, rope, u, 0.245, 0, 0.041, 0.502, 0.744)
    box(q, dark, u, 0.245, 0, 0.014, 0.506, 0.747)
  }
  box(q, rope, 0, 0.25, 0, 0.953, 0.047, 0.728)
}
function freight({ g, p, part, room, port }) {
  crate(g, p, -0.478, 0.011, 0.283)
  bale(g, p, 0.494, 0.014, 0.283, false)
  bale(g, p, 0.487, 0.529, 0.281, true)
  for (let j = 0; j < 3; j++) bale(g, p, 0.031 + 0.086 * sin(j + room.seed), 0.01 + j * 0.51, -0.516, j % 2)
  const lid = part(-0.478, 0.622, -0.079)
  box(lid, timber, 0, 0.043, 0.361, 0.966, 0.08, 0.757)
  for (const s of [-1, 1]) box(lid, dark, s * 0.419, 0.091, 0.359, 0.047, 0.026, 0.772)
  for (let j = 0; j < 5; j++)
    rod(
      g,
      j % 2 ? p.dye : ivory,
      [-0.828 + j * 0.176, 0.543, -0.014],
      [-0.828 + j * 0.176, 0.543, 0.581],
      0.074,
    )
  papers(g, p, 0.471, 1.035, 0.328, 0.23)
  if (port === 0) {
    coil(g, 0.38, 0.008, 0.995, 0.212)
    stock(g, -0.374, 0.012, 0.974, 0.241, port)
  } else if (port === 1) {
    stock(g, 0.228, 0.012, 0.992, 0.258, port)
    coil(g, -0.436, 0.006, 0.959, 0.183)
  } else {
    vessel(g, p, 0.391, 0.016, 0.94, 0.71, p.dye)
    stock(g, -0.34, 0.003, 0.949, 0.241, port)
  }
  return (t, f) => {
    lid.rotation.x = -f * 1.32
  }
}

function water({ g, p, part, room }) {
  const high = 0.542
  box(g, timber, 0, high - 0.067, -0.27, 1.852, 0.134, 0.834)
  for (const s of [-1, 1]) {
    box(g, oak, 0.657 * s, high * 0.5, -0.267, 0.133, high, 0.753)
    vessel(g, p, s * 0.571, high, -0.269, s < 0 ? 0.762 : 0.817, s < 0 ? p.dye : ivory)
  }
  vessel(g, p, 0, high, -0.241, 0.857)
  vessel(g, p, -0.591, 0.006, 0.637, 1.013)
  vessel(g, p, 0.791, 0.005, 0.55, 0.693, room.seed % 2 ? p.border : p.dye)
  const cup = part(0.184, 0.166, 0.673)
  cyl(cup, cane, 0, 0, 0, 0.216, 0.181, 0.319, 12)
  hoop(cup, dark, 0, 0.122, 0, 0.219, 0.014)
  hoop(cup, dark, 0, -0.117, 0, 0.196, 0.014)
  cyl(cup, '#22424a', 0, 0.161, 0, 0.204, 0.204, 0.009)
  const handle = ring(cup, rope, 0, 0.151, 0, 0.236, 0.014)
  handle.scale.x = 0.91
  for (const d of [-1, 1]) {
    rod(g, oak, [d * 0.814, 0, 0.124], [d * 0.814, 1.985, 0.124], 0.049)
    knot(g, d * 0.814, 1.853, 0.124)
  }
  rod(g, timber, [-0.986, 1.904, 0.124], [0.986, 1.904, 0.124], 0.041)
  const tether = part(0.181, 1.904, 0.124)
  cyl(tether, rope, 0, -0.5, 0, 0.012, 0.012, 1, 6)
  coil(g, -0.034, 0.006, -0.951, 0.23)
  return (t, f) => {
    cup.position.y = 0.166 + 1.016 * f
    cup.position.z = 0.673 - 0.204 * f
    const y = 1.904 - cup.position.y - 0.387,
      z = cup.position.z - 0.124
    tether.scale.y = Math.hypot(y, z)
    tether.rotation.x = -Math.atan2(z, y)
  }
}

function archives({ g, p, part, room }) {
  rug(g, p, 1.889, 1.423)
  desk(g, p, 0.817, 1.684, 0.819, 0.117)
  for (const s of [-1, 1]) box(g, oak, s * 0.684, 0.875, -0.492, 0.082, 1.746, 0.286)
  for (let k = 0; k < 3; k++) {
    const y = 0.873 + k * 0.296
    box(g, timber, 0, y, -0.49, 1.413, 0.044, 0.366)
    for (let j = 0; j < 11; j++) {
      const x = (j - 5) * 0.114,
        h = 0.202 + 0.061 * sin(j * 3.7 + room.seed + k)
      const q = group(g, x, y + 0.023, -0.484)
      box(q, [p.dye, p.border, dark, '#9d6933'][j % 4], 0, h * 0.5, 0, 0.101, h, 0.246)
      for (const s of [-1, 1]) box(q, ivory, 0, h * 0.5 + 0.045 * s, 0.123, 0.098, 0.009, 0.012)
    }
  }
  journal(g, p, -0.357, 0.821, 0.211, -0.293)
  pens(g, p, 0.658, 0.819, 0.299)
  papers(g, p, 0.29, 0.824, 0.211, -0.091)
  const stamp = part(0.347, 0.923, 0.239)
  cyl(stamp, red, 0, 0, 0, 0.055, 0.055, 0.016)
  cyl(stamp, brass, 0, 0.041, 0, 0.033, 0.041, 0.076)
  oval(stamp, oak, 0, 0.116, 0, 0.042, 0.074, 0.042)
  return (t, f) => {
    stamp.position.y = 0.923 + 0.172 * sin(PI * f)
    stamp.position.x = 0.347 + 0.202 * f
    stamp.position.z = 0.239 - 0.289 * f
    stamp.rotation.z = 0.244 * sin(PI * f)
    stamp.position.y -= 0.096 * f
  }
}

function settlement({ g, p, part }) {
  rug(g, p)
  shade(g, p)
  desk(g, p, 0.867, 1.863, 0.847, 0.123)
  journal(g, p, 0.211, 0.87, 0.047, -0.18)
  pens(g, p, 0.746, 0.867, -0.105)
  papers(g, p, 0.704, 0.869, 0.338, -0.22)
  bale(g, p, -0.356, 0.032, -0.79, true)
  const tray = part(-0.467, 0.875, -0.021)
  box(tray, oak, 0, 0.026, 0, 0.553, 0.057, 0.351)
  for (const s of [-1, 1]) {
    box(tray, dark, s * 0.265, 0.066, 0, 0.027, 0.062, 0.351)
    box(tray, dark, 0, 0.066, s * 0.165, 0.548, 0.062, 0.019)
    for (const x of [-0.171, -0.061, 0.061, 0.171]) {
      const h = 0.061 + 0.057 * (1 + sin(x * 19 + s))
      cyl(tray, silver, x, h * 0.5 + 0.051, s * 0.078, 0.051, 0.051, h)
      for (let j = 1; j < h / 0.031; j++) cyl(tray, ink, x, 0.054 + j * 0.031, s * 0.078, 0.052, 0.052, 0.005)
    }
  }
  const till = part(-0.498, 0.539, 0.282)
  box(till, oak, 0, 0.053, 0, 0.57, 0.109, 0.414)
  box(till, dark, 0, 0.13, 0.211, 0.602, 0.259, 0.059)
  ring(till, brass, 0, 0.111, 0.254, 0.056, 0.011)
  papers(till, p, 0, 0.112, 0)
  return (t, f) => {
    tray.position.z = -0.021 + 0.356 * f
    till.position.z = 0.282 + 0.31 * f
  }
}

function clerk(root, room, port) {
  const merchant = room.kind === 'vault'
  const worker = citizen(root, {
    port,
    key: port + '-clerk-' + room.kind,
    model: merchant ? 6 : port === 0 ? 5 : 4,
    craft: 'clerk',
  })
  worker.actor.position.set(merchant ? 0.223 : 0.443, 0.018, -0.584)
  worker.actor.scale.y = 1
  const { spine, head, arms } = worker.rig
  const hand = new T.Vector3()
  const pen = group(root),
    up = new T.Vector3(0, 1, 0)
  rod(pen, rope, [0, 0, 0], [0, 1.44, 0], 0.007, 0.013)
  rod(pen, ink, [0, 0, 0], [0, 0.19, 0], 0.008)
  bake(pen)
  return (t, f, distance) => {
    pen.visible = !worker.distant(distance > 11, t, 0, 0)
    if (!pen.visible) return
    worker.animate(t)
    const nod = 0.5 + 0.5 * sin(t * 1.43)
    const greeting = clamp((6 - distance) / 2, 0, 1)
    spine.rotation.x += 0.095
    head.rotation.x += 0.524 - 0.423 * greeting + 0.092 * nod
    head.rotation.y -= 0.136
    for (const arm of arms) {
      const taking = merchant && arm.s < 0 ? sin(PI * f) : 0
      hand.set(
        arm.s * (0.184 + 0.088 * taking),
        0.105 + 0.023 * nod + 0.054 * taking,
        0.344 + 0.043 * sin(t * 1.84 + arm.s),
      )
      reach(arm, hand, 1)
      if (arm.s < 0) {
        // Keep the tip on the ledger as the clerk's wrist moves.
        pen.position.set(
          worker.actor.position.x - 0.127 + 0.079 * sin(1.77 * t),
          (merchant ? 0.939 : 0.952) + 0.057 * taking,
          0.017 + 0.013 * cos(9 * t),
        )
        arm.hand.localToWorld(hand.set(0, -0.057, 0.032))
        root.worldToLocal(hand).sub(pen.position)
        pen.scale.y = hand.length()
        pen.quaternion.setFromUnitVectors(up, hand.normalize())
      }
    }
  }
}

const makers = {
  entry: chartDesk,
  echo: balance,
  prism: survey,
  tide: skiff,
  vault: settlement,
  relic: archives,
  cache: freight,
  spring: water,
}

export function landmarks(scene, layout) {
  const { port } = layout,
    chart = chartMaterial(layout)
  const stations = layout.rooms.map((room) => {
    const root = group(scene, room.x, 0, room.z)
    const entrance = room.links
      ?.map((i) => layout.rooms[i])
      .sort((a, b) => a.depth - b.depth || dist(room, a) - dist(room, b))[0]
    if (entrance && room.kind !== 'entry')
      root.rotation.y = Math.atan2(entrance.x - room.x, entrance.z - room.z)
    // Each moving part gets a separate batch per surface. Add paper and
    // people after baking so the map keeps its ink and the workers can move.
    const part = (...args) => group(root, ...args)
    const sheets = []
    const sheet = (panel, w, h) => sheets.push({ panel, w, h })
    const animate = makers[room.kind]({ g: part(), part, sheet, room, port, p: palettes[port] })
    for (const panel of root.children) bake(panel)
    for (const { panel, w, h } of sheets) mesh(panel, new T.PlaneGeometry(w, h), chart)
    const worker = room.kind === 'entry' || room.kind === 'vault' ? clerk(root, room, port) : null
    return { room, root, animate, worker, done: 0 }
  })
  const crew = porters(scene, layout)
  let last
  return {
    update(t, player, progress) {
      const dt = last == null ? 1 : clamp(t - last, 0, 0.12)
      crew.update(t, last == null ? 0 : dt, player)
      last = t
      for (const s of stations) {
        const d = dist(player, s.room)
        s.root.visible = d < 57
        if (progress.solved.includes(s.room.id)) s.done = Math.min(1, s.done + dt * 1.19)
        if (!s.root.visible) continue
        const f = s.done * s.done * (3 - 2 * s.done)
        s.animate?.(t, f)
        s.worker?.(t, f, d)
      }
    },
    dispose() {
      crew.dispose()
      for (const { root } of stations) {
        root.removeFromParent()
        root.traverse((o) => {
          if (o.geometry?.attributes.color || o.material === chart) o.geometry.dispose()
        })
      }
      chart.map.dispose()
      chart.dispose()
    },
  }
}
