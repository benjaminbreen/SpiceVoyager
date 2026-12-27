// The first three travellers and the two Jesuits share the later cast's face sculpt.
// Widths and lengths are in head space, before the actor's own scale.
import { rng } from './chance.js'

const portraits = [
  {
    // Kit
    scale: [1.01, 1, 1],
    jaw: 0.124,
    chin: 0.007,
    bones: 0.68,
    hollow: 0.35,
    bridge: 0.72,
    nose: [1.05, 1.09, 1.12],
    eye: { wide: 0.034, tilt: 0.025, lid: 0.35, colour: '#3c6557' },
    brow: { arch: 0.008, thick: 0.0085, lift: -0.005, quirk: 0.005 },
    mouth: { width: 0.046, quirk: 0.003 },
    smile: 0.34,
    beard: { thick: 0.009, long: 0.011, cheek: -0.007 },
    moustache: { thick: 0.009, out: 0.004, droop: 0.006, curl: -0.01 },
    tresses: { long: 0.087, curl: 0.011, n: 8, thick: 0.033 },
  },
  {
    // Dewi
    scale: [1, 0.96, 0.98],
    jaw: 0.111,
    cheek: 0.006,
    chin: -0.004,
    long: -0.006,
    bones: 0.36,
    apple: 0.74,
    lips: 0.56,
    nose: [1.07, 0.94, 0.94],
    eye: { wide: 0.037, tall: 0.0186, gap: 0.002, tilt: 0.135, lid: 0.26, lash: 0.0039 },
    brow: { arch: 0.012, thick: 0.007, lift: -0.004 },
    mouth: { width: 0.044, full: 1.12, quirk: -0.001 },
    smile: 0.27,
    moles: [[-0.079, -0.051, 0.0024]],
  },
  {
    // Inês
    scale: [0.969, 1.035, 1],
    jaw: 0.103,
    chin: -0.002,
    long: 0.004,
    bones: 0.62,
    hollow: 0.26,
    bridge: 0.53,
    lips: 0.33,
    nose: [0.87, 1.06, 1.08],
    eye: { wide: 0.035, tall: 0.0198, gap: -0.002, tilt: 0.075, lid: 0.28, lash: 0.004, colour: '#622f21' },
    brow: { arch: 0.017, thick: 0.006, lift: -0.004, quirk: 0.003 },
    mouth: { width: 0.04, full: 1.05, quirk: 0.002 },
    smile: 0.22,
    moles: [[0.065, -0.066, 0.0022]],
    tresses: { long: 0.202, curl: 0.021, n: 10, thick: 0.036 },
  },
  {
    // Bento
    scale: [0.98, 1.045, 0.99],
    jaw: 0.115,
    chin: 0.006,
    long: 0.006,
    age: 1,
    pouch: 0.96,
    hollow: 0.65,
    bones: 0.7,
    bridge: 1,
    nose: [1.11, 1.18, 1.23],
    eye: { wide: 0.033, tall: 0.0168, tilt: -0.051, lid: 0.42 },
    brow: { arch: 0.009, thick: 0.009, quirk: 0.003 },
    mouth: { width: 0.043, full: 0.79 },
    beard: { thick: 0.012, long: 0.024, colour: '#a39c89' },
    moustache: { thick: 0.01, out: 0.001, droop: 0.008, curl: -0.01, colour: '#a39c89' },
  },
]

export function faceOf(id, seed, look) {
  // Tomás and Bento wear the same cassock in Goa.
  if (id === 3 && look?.key === '1-1')
    return {
      scale: [1.04, 0.975, 1],
      jaw: 0.125,
      cheek: 0.006,
      age: 0.75,
      apple: 0.72,
      pouch: 0.64,
      nose: [1.2, 1.02, 1.12],
      eye: { wide: 0.036, tall: 0.0176, gap: 0.003, tilt: 0.048, lid: 0.41 },
      brow: { arch: 0.01, thick: 0.007, lift: -0.006, quirk: 0.004 },
      mouth: { width: 0.046, full: 0.9 },
      smile: 0.21,
      beard: { thick: 0.007, long: 0.008, cheek: -0.02 },
      moustache: { thick: 0.008, out: 0.008, droop: 0.006, curl: -0.003 },
    }
  if (portraits[id]) return portraits[id]
  // A private sequence keeps the portrait stable across costumes and detail settings.
  const random = rng(12671 + seed * 767 + id * 3011)
  const range = (a, b) => a + (b - a) * random()
  const age = look?.elder ? range(0.71, 1) : range(0, 0.41)
  const fullness = random()
  const f = {
    scale: [range(0.92, 1.065), range(0.94, 1.055), range(0.96, 1.025)],
    jaw: range(0.095, 0.128),
    cheek: range(-0.005, 0.008),
    chin: range(-0.008, 0.009),
    long: range(-0.008, 0.009),
    age,
    pouch: age * range(0.45, 1.14),
    apple: fullness,
    hollow: (1 - fullness) * range(0.25, 1),
    bones: range(-0.24, 0.77),
    bridge: range(-0.22, 0.95),
    nose: [range(0.84, 1.22), range(0.9, 1.15), range(0.88, 1.24)],
    lips: range(0.12, 0.67),
    mouth: { width: range(0.036, 0.049), full: range(0.8, 1.32), quirk: range(-0.003, 0.003) },
    smile: range(-0.28, 0.44),
    eye: {
      wide: range(0.031, 0.038),
      tall: range(0.0165, 0.0205) - age * 0.001,
      tilt: range(-0.058, 0.157),
      gap: range(-0.0045, 0.0045),
      lid: range(0.13, 0.38) + age * 0.1,
      lash: range(0.0025, 0.0041),
      colour: ['#43261d', '#652e19', '#734321', '#392221', '#533524'][seed % 5],
    },
    brow: {
      arch: range(0.005, 0.017),
      lift: range(-0.009, 0.001),
      thick: range(0.0052, 0.0097),
      quirk: range(-0.005, 0.005),
      inner: range(-0.006, 0.002),
    },
  }
  if (id === 6) {
    f.beard = { thick: range(0.006, 0.019), long: range(0.008, 0.048), cheek: range(-0.028, 0.014) }
    f.moustache = {
      thick: range(0.006, 0.012),
      out: range(0, 0.014),
      droop: range(0, 0.009),
      curl: range(-0.021, 0.018),
    }
  }
  if (random() < 0.23)
    f.moles = [[(random() < 0.5 ? -1 : 1) * range(0.054, 0.095), range(-0.071, -0.034), 0.0028]]
  return f
}
