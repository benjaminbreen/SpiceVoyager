import * as T from 'three'
import { handheld } from './mesh.js'
import { kit } from './landmarkArt.js'
import { portRoof } from './roofline.js'
import { rng } from './chance.js'

const wood = '#693d24',
  cane = '#d6a35f',
  lime = '#f8e0a4',
  deep = '#281d1c'
const { sin, PI } = Math
// Wall, lower courses, thatch or tile, trim. New houses close a court
// around the two existing workshops, with the door facing the work yard.
const palette = [
  ['#c77d4b', '#8f432c', '#db9743', '#ded48b'],
  ['#e9ad75', '#93422a', '#d69148', '#2f7466'],
  ['#cf8e5a', '#894632', '#bc793b', '#f7e0a1'],
  ['#df9e58', '#974426', '#cb8341', '#743523'],
  ['#ecb668', '#903329', '#a33e21', '#347472'],
  ['#ecad78', '#ad4826', '#c77e33', '#a83329'],
  ['#ae6332', '#62402b', '#c4985c', '#cb3c25'],
  ['#b78244', '#5e3e2e', '#987247', '#346763'],
  ['#d4ad70', '#70402f', '#ab6639', '#3c6245'],
]
export function cottage(m, i, b) {
  const { w, d, x, z, side, shade } = b
  const [wall, base, roof, band] = palette[i - 3]
  const shape = portRoof(i, b, true)
  const { pad, rise, eave, hip, timber, parapet } = shape
  m.cell(x, z)
  const k = kit(m, x, 1.34, z, side < 0 ? 0 : PI)
  const { box, face, rod, lathe } = k
  const h = eave - 1.34,
    y = timber ? 1.4 : 0.16,
    front = -d * 0.5
  const tint = new T.Color(wall).multiplyScalar(0.75 + 0.47 * shade)
  const details = !handheld || b.croft < 3
  const plaster = handheld ? '' : 'plaster'
  const stone = timber ? 'teak' : plaster
  if (timber) {
    for (const a of [-1, 1])
      for (const v of [-1, 0, 1]) {
        box(wood, a * w * 0.416, -0.04, v * d * 0.408, 0.21, y + 0.22, 0.21)
        box('#bc8d68', a * w * 0.416, -0.03, v * d * 0.408, 0.38, 0.26, 0.38)
      }
    box(wood, 0, y - 0.14, 0, w + 0.24, 0.27, d + 0.28)
    for (let j = 0; j < 6; j++) box(wood, 0, j * 0.23, front - 1.32 + 0.22 * j, 1.28, 0.21, 0.27)
    for (const s of [-1, 1]) {
      rod(cane, [s * 0.59, 0.04, front - 1.54], [s * 0.59, y, front - 0.03], 0.047)
      rod(cane, [s * 0.65, 1, front - 1.54], [s * 0.65, y + 0.94, front - 0.03], 0.046)
      box(wood, s * 0.65, -0.03, front - 1.5, 0.088, 1.08, 0.088)
    }
  } else box(base, 0, -0.04, 0, w + 0.18, 0.46, d + 0.16)
  box(tint, 0, y, 0, w, h - y, d, stone)
  for (const z of [front, -front]) {
    box(base, 0, y, z, w, 0.235, 0.115, timber ? 'teak' : '')
    if (!parapet) box(band, 0, h - 0.21, z, w + 0.07, 0.13, 0.15)
    if (!parapet) for (const u of [-1, 1]) box(wood, u * (w * 0.5 - 0.08), y, z, 0.15, h - y, 0.17)
  }
  if (parapet) {
    box(base, 0, h - 0.18, 0, w + 0.38, 0.17, d + 0.31)
    for (const s of [-1, 1]) {
      box(tint, 0, h, s * (d / 2 - 0.081), w, 0.5, 0.29, plaster)
      box(lime, 0, h + 0.47, s * (d / 2 - 0.081), w + 0.04, 0.077, 0.31)
      if (i === 6)
        for (let j = 0; j < 5; j++)
          box(wall, w * (j - 2) * 0.225, h + 0.47, s * (d / 2 - 0.081), 0.55, 0.29, 0.29, '', 0.38, 0.26)
    }
    for (let j = -3; j <= 3; j++) box(wood, j * w * 0.133, h - 0.28, front, 0.145, 0.13, 0.62)
  } else {
    const cover = i === 7 && shade > 0.32 ? 'tile' : 'thatch'
    m.roof(roof, x, eave, z, w + pad * 2, d + pad * 2, rise, hip, cover)
    box(wood, 0, h - 0.12, front - pad + 0.055, w + 2 * pad, 0.145, 0.17)
    if (details) {
      const rw = w / 2 + pad - hip
      rod(base, [-rw - 0.23, h + rise, 0.01], [rw + 0.23, h + rise, 0.01], 0.113)
      for (const s of [-1, 1]) {
        rod(wood, [s * rw, h + rise + 0.085, 0], [s * (w / 2 + pad), h + 0.077, front - pad], 0.063)
        if (timber)
          rod(band, [s * (rw - 0.34), h + rise - 0.04, 0], [s * (rw + 0.43), h + rise + 0.34, 0], 0.067)
      }
      for (let j = 0; j < 9; j++) box(cane, (w * (j - 4)) / 9, h - 0.17, front - pad, 0.089, 0.104, 0.332)
    }
  }
  // A dark opening, jambs and split shutters, a different finish on each side.
  box(deep, 0, y, front - 0.026, 1.18, 1.98, 0.074)
  box(band, 0, y + 1.97, front - 0.055, 1.58, 0.175, 0.177)
  for (const end of [-1, 1]) {
    box(wood, 0.62 * end, y, front - 0.091, 0.087, 2.1, 0.145, 'teak')
    box(deep, w * end * 0.322, y + 1.01, front - 0.027, 0.793, 0.72, 0.054)
    box(band, w * end * 0.322, y + 0.92, front - 0.086, 1.02, 0.111, 0.208, 'teak')
    box(deep, w * end * 0.5, y + 1.26, 0.1, 0.064, 0.66, 0.98)
    if (details) {
      for (const a of [-1, 0, 1])
        box(cane, w * end * 0.322 + a * 0.21, y + 1, front - 0.071, 0.065, 0.716, 0.058)
      box(wood, w * end * 0.5, y + 1.165, 0.1, 0.23, 0.087, 1.14)
    }
  }
  if (!details) return
  if (!timber) {
    face(
      roof,
      [-w * 0.41, 2.52, front],
      [w * 0.41, 2.52, front],
      [w * 0.41, 2.19, front - 1.39],
      [-w * 0.41, 2.19, front - 1.39],
      'thatch',
      1,
      3,
    )
    for (const a of [-1, 1]) box(wood, a * w * 0.39, 0, front - 1.25, 0.115, 2.24, 0.115)
    box(cane, 0, 2.11, front - 1.29, w * 0.84, 0.104, 0.097)
  }
  const px = w * (shade < 0.5 ? 0.29 : -0.29)
  lathe(
    [base, band, base],
    px,
    0,
    front - 0.47,
    [
      [0.216, 0],
      [0.33, 0.29],
      [0.26, 0.586],
      [0.148, 0.66],
      [0.175, 0.74],
      [0.11, 0.74],
    ],
    handheld ? 6 : 10,
  )
  box('#38251c', px, 0.714, front - 0.47, 0.18, 0.025, 0.13)
}

// The soil changes with the cultivation. Do this on the same canvas as
// paths, so the trodden track stays visible through a patch of grass.
const ground = {
  orange: '#999046',
  millet: '#af8d4f',
  rice: '#6d9862',
  grain: '#b9a253',
  cotton: '#976633',
  pasture: '#989249',
  falaj: '#a4824e',
  cloth: '#b7ad79',
  wash: '#ac9562',
  cane: '#577542',
  banana: '#75844d',
}
export function farmGround(g, plan) {
  const R = rng(plan.i * 79 + 481)
  if (plan.river) {
    g.beginPath()
    for (let z = 2; z <= 220; z += 2) g.lineTo(plan.stream(z) - 4.52, z)
    g.strokeStyle = plan.i === 11 ? '#cb986fbd' : '#ab874c78'
    g.lineWidth = plan.i === 11 ? 3.18 : 1.46
    g.stroke()
    for (const { x, z } of plan.landings) {
      g.fillStyle = '#d8a86bba'
      g.beginPath()
      g.ellipse(x - 2.93, z, 4.42, 3.76, 0, 0, 2 * PI)
      g.fill()
    }
  }
  for (const b of plan.blocks) {
    if (!b.croft) continue
    const v = b.z + b.side * (b.d / 2 + 1)
    const [rx, rz] = plan.roads[0].reduce((a, p) => (Math.abs(p[1] - v) < Math.abs(a[1] - v) ? p : a))
    g.beginPath()
    g.moveTo(b.x, v)
    g.quadraticCurveTo((b.x + rx) * 0.5, v + sin(b.x) * 4, rx, rz)
    for (const [w, color] of [
      [2.4, '#a6825b72'],
      [1.14, '#e5bf838f'],
    ]) {
      g.strokeStyle = color
      g.lineWidth = w
      g.stroke()
    }
    g.fillStyle = '#bf90569e'
    g.beginPath()
    g.ellipse(b.x, v, b.w * 0.78, 3.1, 0, 0, 2 * PI)
    g.fill()
  }
  for (const q of plan.plots) {
    const { x, z, w, d, crop, skew } = q
    g.save()
    g.translate(x, z)
    g.transform(1, 0, skew / d, 1, 0, 0)
    if (crop !== 'well') {
      g.fillStyle = plan.i === 5 ? '#ba9156' : ground[crop]
      g.beginPath()
      g.roundRect(-w / 2, -d / 2, w, d, 1)
      g.fill()
      g.clip()
      if (!['pasture', 'orange', 'wash', 'cloth'].includes(crop)) {
        for (let j = 0.45; j < w; j += 0.91) {
          g.fillStyle = '#3a261f57'
          g.fillRect(j - w / 2, -d / 2, 0.39, d)
          g.fillStyle = '#fddd891f'
          g.fillRect(j - w / 2 + 0.45, -d / 2, 0.24, d)
        }
      }
      for (let j = 0; j < 108; j++) {
        g.fillStyle = j % 2 ? '#39241321' : '#fffad422'
        g.beginPath()
        g.ellipse(w * (R() - 0.5), d * (R() - 0.5), R() * 1.28, 0.13 + R() * 0.62, R(), 0, 2 * PI)
        g.fill()
      }
    }
    g.restore()
  }
}
