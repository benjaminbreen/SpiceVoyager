// The thing each traveler carries in one hand. All of them are drawn along
// one line through the fist, far end up, so the same swing carries any of them.
// The edge of a blade, and the butt of a pistol, are on the +z side. How far
// each one reaches is in tools.js, and the drawing has to agree with it.
import * as T from 'three'
import { tools } from './tools.js'
import { bake, cyl, group, handheld, lathe, mesh, oval, path, rod, surface } from './mesh.js'

// On a phone the metal is plain colour, so each thing is drawn in one piece.
const shiny = (color) => (handheld ? color : surface('brass', color))
const steel = () => shiny('#aeb4b8'),
  iron = () => shiny('#5d5c60'),
  brass = () => shiny('#c89a4b')
const wood = '#6e3b23',
  dark = '#4a2a20'

// A blade, from sections [height, middle, half width, half thickness]. The
// edge is the +z side and the back is a little thicker.
function blade(g, color, rows) {
  const at = [],
    faces = []
  for (const [y, z, w, d] of rows) at.push(0, y, z + w, d, y, z - w * 0.35, 0, y, z - w, -d, y, z - w * 0.35)
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j,
        b = i * 4 + ((j + 1) % 4)
      faces.push(a, a + 4, b, b, a + 4, b + 4)
    }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geo.setIndex(faces)
  // Flat faces, so the light runs along the blade in planes.
  geo = geo.toNonIndexed()
  geo.computeVertexNormals()
  return mesh(g, geo, color)
}
// Cord or leather wound round a grip.
function bound(g, from, to, r, colors) {
  const n = handheld ? 4 : 9,
    step = (to - from) / n
  for (let i = 0; i < n; i++)
    cyl(g, colors[i % colors.length], 0, from + step * (i + 0.5), 0, r, r, step * 0.94, 10)
}

const kinds = {
  boathook(g) {
    rod(g, wood, [0, -0.66, 0], [0, 0.824, 0], 0.017, 0.024, 10)
    for (const y of [-0.634, -0.12, 0.107, 0.71, 0.8]) cyl(g, '#c18a46', 0, y, 0, 0.026, 0.026, 0.035)
    path(
      g,
      '#524043',
      [
        [0, 0.81, 0],
        [0, 0.919, 0],
        [0, 0.933, 0.064],
        [0, 0.875, 0.101],
      ],
      0.016,
    )
    for (let i = 0; i < 12; i++)
      cyl(g, i % 2 ? '#b48158' : '#613125', 0, 0.44 + 0.014 * i, 0, 0.024, 0.024, 0.013)
  },
  // One piece of wood with a long leaf blade, as on the boats of the Straits.
  paddle(g) {
    rod(g, '#8a5631', [0, -0.52, 0], [0, 0.44, 0], 0.017, 0.019, 10)
    rod(g, '#6f4125', [-0.058, -0.53, 0], [0.058, -0.53, 0], 0.017, 0.017, 8)
    const leaf = lathe(
      g,
      '#97623a',
      0,
      0.4,
      0,
      [
        [0.018, 0],
        [0.05, 0.08],
        [0.085, 0.2],
        [0.092, 0.32],
        [0.072, 0.44],
        [0.036, 0.52],
        [0, 0.55],
      ],
      handheld ? 8 : 14,
    )
    leaf.scale.z = 0.15
    rod(g, '#7c4b2a', [0, 0.4, 0], [0, 0.86, 0], 0.017, 0.005, 6)
    for (const y of [0.56, 0.78])
      cyl(g, '#e8d5a6', 0, y, 0, y < 0.6 ? 0.079 : 0.078, y < 0.6 ? 0.074 : 0.084, 0.018, 14).scale.z = 0.17
  },
  // Cast iron, one end round for the seeds and one flat for the roots.
  pestle(g) {
    lathe(
      g,
      iron(),
      0,
      -0.16,
      0,
      [
        [0, 0],
        [0.034, 0.004],
        [0.038, 0.03],
        [0.03, 0.06],
        [0.017, 0.09],
        [0.016, 0.34],
        [0.02, 0.42],
        [0.023, 0.6],
        [0.034, 0.66],
        [0.043, 0.74],
        [0.043, 0.81],
        [0.03, 0.85],
        [0, 0.86],
      ],
      handheld ? 8 : 14,
    )
    for (const y of [-0.06, 0.26, 0.3]) cyl(g, brass(), 0, y, 0, 0.024, 0.024, 0.014)
    bound(g, -0.045, 0.08, 0.021, ['#5b3326', '#6b3e2c'])
  },
  // Pasteboard tubes covered in leather, with a horn or brass ring at each joint.
  telescope(g) {
    const tubes = [
      [-0.1, 0.19, 0.029, '#6c2f2a'],
      [0.19, 0.4, 0.0245, '#dcc79a'],
      [0.4, 0.59, 0.02, '#dcc79a'],
    ]
    // The two inner tubes are drawn as their own pieces, since they slide.
    const draws = tubes.map(([a, b, r, c], i) => {
      const part = i ? group(g) : g
      cyl(part, c, 0, (a + b) / 2, 0, r, r, b - a, handheld ? 8 : 16)
      cyl(part, brass(), 0, b - 0.008, 0, r + 0.004, r + 0.004, 0.018, handheld ? 8 : 16)
      return part
    })
    cyl(g, brass(), 0, -0.1, 0, 0.034, 0.034, 0.03, handheld ? 8 : 16)
    cyl(g, '#20303c', 0, -0.117, 0, 0.026, 0.026, 0.004, handheld ? 8 : 16)
    cyl(draws[2], brass(), 0, 0.604, 0, 0.012, 0.024, 0.028, handheld ? 8 : 16)
    for (const y of [-0.05, 0.13]) cyl(g, '#c9a15a', 0, y, 0, 0.0298, 0.0298, 0.006, handheld ? 8 : 16)
    g.userData.fold = (k) => {
      draws[1].position.y = -0.2 * k
      draws[2].position.y = -0.38 * k
    }
    return draws.slice(1)
  },
  // A seaman's short broad blade with a shell of iron over the knuckles.
  cutlass(g) {
    blade(g, steel(), [
      [0.075, 0, 0.021, 0.0045],
      [0.3, -0.002, 0.021, 0.004],
      [0.52, -0.012, 0.0225, 0.0035],
      [0.68, -0.03, 0.023, 0.003],
      [0.79, -0.05, 0.015, 0.002],
      [0.84, -0.066, 0.002, 0.001],
    ])
    rod(g, dark, [0, -0.07, 0], [0, 0.06, 0], 0.016, 0.017, 8)
    bound(g, -0.055, 0.045, 0.0185, ['#33211d', '#4a3029'])
    const shell = oval(g, iron(), 0, 0.066, 0.02, 0.05, 0.012, 0.062)
    shell.rotation.x = -0.25
    path(
      g,
      iron(),
      [
        [0, 0.062, 0.07],
        [0, 0.02, 0.083],
        [0, -0.04, 0.066],
        [0, -0.078, 0.012],
      ],
      0.0075,
    )
    oval(g, iron(), 0, -0.084, 0, 0.022, 0.019, 0.022)
  },
  // A flintlock of about 1670: a long barrel nearly in line with the butt.
  pistol(g) {
    rod(g, iron(), [0, 0.06, -0.034], [0, 0.42, -0.036], 0.0175, 0.0135, 10)
    cyl(g, brass(), 0, 0.413, -0.036, 0.0165, 0.0165, 0.014)
    path(
      g,
      wood,
      [
        [0, 0.35, -0.02],
        [0, 0.22, -0.018],
        [0, 0.08, -0.016],
        [0, 0, 0.004],
        [0, -0.075, 0.046],
      ],
      0.0185,
    )
    rod(g, '#b98d56', [0, 0.1, -0.003], [0, 0.4, -0.017], 0.005, 0.005, 6)
    oval(g, brass(), 0, -0.092, 0.057, 0.027, 0.025, 0.027)
    // The lock on the right side: plate, cock and steel.
    const lock = oval(g, steel(), 0.02, 0.105, -0.02, 0.006, 0.055, 0.016)
    lock.rotation.x = 0.05
    path(
      g,
      steel(),
      [
        [0.026, 0.075, -0.022],
        [0.028, 0.07, -0.05],
        [0.027, 0.095, -0.066],
      ],
      0.0065,
    )
    rod(g, steel(), [0.024, 0.135, -0.035], [0.024, 0.128, -0.068], 0.007, 0.009, 6)
    path(
      g,
      brass(),
      [
        [0, 0.12, 0.002],
        [0, 0.09, 0.034],
        [0, 0.045, 0.034],
        [0, 0.025, 0.012],
      ],
      0.0045,
    )
  },
  // The curved sword of Persia and Turkey, with a short straight cross.
  sabre(g) {
    blade(g, steel(), [
      [0.07, 0, 0.0165, 0.004],
      [0.28, 0.004, 0.016, 0.0036],
      [0.48, -0.004, 0.0155, 0.0032],
      [0.66, -0.036, 0.015, 0.0028],
      [0.8, -0.083, 0.0125, 0.0022],
      [0.9, -0.132, 0.007, 0.0016],
      [0.935, -0.153, 0.001, 0.001],
    ])
    rod(g, dark, [0, -0.06, 0], [0, 0.06, 0], 0.0165, 0.0155, 8)
    bound(g, -0.045, 0.048, 0.0178, ['#251d22', '#38292c'])
    rod(g, brass(), [0, 0.066, -0.078], [0, 0.066, 0.078], 0.0085, 0.0085, 8)
    for (const z of [-0.08, 0.08]) oval(g, brass(), 0, 0.066, z, 0.012, 0.012, 0.012)
    rod(g, brass(), [0, 0.03, 0], [0, 0.105, 0], 0.012, 0.007, 6)
    // The grip bends forward into a cap.
    rod(g, dark, [0, -0.055, 0], [0, -0.092, 0.03], 0.0155, 0.017, 8)
    oval(g, brass(), 0, -0.096, 0.036, 0.0185, 0.0165, 0.02)
  },
  // A straight-hilted dagger with a curved double-edged blade.
  dagger(g) {
    blade(g, steel(), [
      [0.06, 0, 0.026, 0.005],
      [0.17, 0.004, 0.0245, 0.005],
      [0.27, -0.004, 0.02, 0.0045],
      [0.36, -0.026, 0.012, 0.0035],
      [0.42, -0.05, 0.001, 0.001],
    ])
    rod(g, '#e9ddc2', [0, -0.06, 0], [0, 0.045, 0], 0.0165, 0.0165, 10)
    for (const y of [-0.03, 0.02]) cyl(g, brass(), 0, y, 0, 0.0185, 0.0185, 0.008)
    oval(g, brass(), 0, 0.056, 0, 0.0145, 0.013, 0.042)
    oval(g, brass(), 0, -0.069, 0, 0.0145, 0.013, 0.036)
    oval(g, '#8e2f33', 0, -0.069, 0, 0.0155, 0.007, 0.008)
  },
  // A slim hardwood shaft and one barbed iron head, bound on with cord.
  spear(g) {
    rod(g, '#7d4c2c', [0, -0.62, 0], [0, 1.02, 0], 0.013, 0.0165, 10)
    rod(g, iron(), [0, 0.94, 0], [0, 1.2, 0], 0.017, 0.008, 8)
    blade(g, iron(), [
      [1.14, 0, 0.008, 0.007],
      [1.17, 0, 0.032, 0.005],
      [1.23, 0, 0.019, 0.004],
      [1.3, 0, 0.001, 0.001],
    ])
    for (const [y, z] of [
      [1.1, 1],
      [1.04, -1],
    ])
      rod(g, iron(), [0, y + 0.03, 0.008 * z], [0, y - 0.02, 0.036 * z], 0.006, 0.002, 5)
    bound(g, 0.9, 0.99, 0.0205, ['#d8c08d', '#b99662'])
    bound(g, -0.05, 0.05, 0.0185, ['#5a3524', '#6f4630'])
    cyl(g, iron(), 0, -0.62, 0, 0.017, 0.01, 0.05)
  },
}
export function holding(hand, kind) {
  const g = group(hand, -0.032, -0.08, 0.029)
  if (!kind) return g
  const apart = kinds[kind](g) ?? []
  for (const part of apart) {
    part.removeFromParent()
    bake(part)
  }
  bake(g)
  if (apart.length) g.add(...apart)
  const [thick, long] = tools[kind].size
  g.scale.set(thick, long, thick)
  return g
}
