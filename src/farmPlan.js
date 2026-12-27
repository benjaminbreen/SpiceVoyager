import { nearMouth, mouthOf } from './mouths.js'

const { sin, cos, min, max, abs, hypot, PI } = Math

// Both the painted rows and the movement check leave the same turning
// space for the person delivering a crop.
export const cropHeight = { cane: 2.71, millet: 1.43, rice: 0.66, cotton: 0.89, grain: 0.89 }
export function rowEnd(q, u, v) {
  return -u * q.side > q.w / 2 - (q.near ? 2.35 : 3.1) && abs(v) < (q.near ? 2.1 : 2.65)
}

// The first two plots face the road in from town. The remaining entries
// describe the mixture of land uses farther from the landing.
const holdings = [
  ['orange', 'millet', 'orange', 'millet', 'pasture'],
  ['pasture', 'millet', 'millet', 'pasture'],
  ['pasture', 'well', 'pasture'],
  ['falaj', 'pasture', 'falaj', 'falaj'],
  ['cotton', 'grain', 'cloth', 'cotton', 'grain'],
  ['wash', 'rice', 'cotton', 'cloth', 'rice'],
  ['rice', 'grain', 'rice', 'rice'],
  ['banana', 'pasture', 'banana', 'rice'],
  ['cane', 'rice', 'cane', 'cane'],
]

// The roads and waterways remain the same on a return visit. The canal road
// has straight reaches, the upland trails follow longer folds of the ground.
export function valleyRoad(i, z) {
  const [bend, freq, drift] = [
    [11, 0.049, -0.18],
    [14, 0.035, -0.156],
    [19, 0.037, -0.04],
    [9, 0.057, -0.074],
    [8, 0.026, -0.183],
    [6, 0.032, -0.147],
    [15, 0.042, -0.185],
    [17, 0.029, -0.14],
    [0, 0, -0.2],
  ][i - 3]
  const ramp = min(1, z / 48)
  return drift * z + ramp * bend * (sin(freq * z + i) + 0.21 * sin(freq * 2.23 * z))
}

// Build little courts around occupied houses. Keep their door approaches,
// the cave path, the river edge and space for the pack train clear.
export function holdingsFor(i, R, blocks, places, roads, distance, plots, bend, stream) {
  const kinds = holdings[i - 3],
    cave = mouthOf(i)
  const river = [4, 7, 9, 10, 11].includes(i)
  const gap = (q, x, z) => max(abs(q.x - x) - q.w / 2, abs(q.z - z) - q.d / 2)
  const fits = (q, margin, village = false) => {
    const { x, z, w, d } = q
    if (
      abs(x) + w / 2 > 166 ||
      z + d / 2 > 228 ||
      z - d / 2 < 3 ||
      nearMouth(cave, x, z, hypot(w, d) / 2 + 3)
    )
      return false
    for (const end of [-0.5, 0, 0.5]) {
      const v = z + end * d
      if (river && x + w / 2 > stream(v) - 3) return false
      for (const side of [-0.5, 0.5]) if (distance(x + side * w, v) < 3.5) return false
    }
    const pad = village ? 6 : 2.75
    for (let v = z - d / 2; v <= z + d / 2; v += 1) if (abs(x - bend(v)) < w / 2 + pad) return false
    return (
      !blocks
        .concat(plots)
        .some((b) => max(abs(b.x - x) - (b.w + w) / 2, abs(b.z - z) - (b.d + d) / 2) < margin) &&
      !places.some((p) => gap(q, p.x, p.z) < (p.kind === 'walker' ? 3 : 5)) &&
      !roads.some((path) => path.some(([u, v]) => gap(q, u, v) < pad))
    )
  }
  const field = (x, z, w, d, crop, side, near = false) => {
    const q = { x, z, w, d, crop, side, near, k: R(), skew: (R() - 0.5) * 1.85 }
    if (!fits(q, near ? 1.3 : 2.2)) return
    plots.push(q)
    return q
  }
  // Put the first pair on different sides of the lane. Test the corners
  // against both banks before committing to a field and its household.
  const direction = [-1, -1, 1, -1, 1, -1, -1, 1, -1][i - 3]
  for (const j of [0, 1]) {
    const side = j ? -direction : direction
    for (let n = 0; n < 42; n++) {
      const z = 13 + j * 6 + Math.floor(n / 7) * 4
      const w = 13 + R() * 3,
        d = 10 + R() * 2
      const x = bend(z) + side * (w / 2 + 4.7 + (n % 7) * 2.7)
      if (field(x, z, w, d, kinds[j], side, true)) break
    }
  }
  const clusters = [...plots, ...places.filter((p) => p.house).map((q) => q.house)]
  for (const [idx, q] of clusters.entries()) {
    const number = i === 5 ? 1 : idx < 2 ? 2 : 3
    let added = 0
    for (let j = 0; j < 36 && added < number; j++) {
      const w = 5 + R() * 3,
        d = 4.2 + R() * 2
      const angle = j * 0.89 + idx,
        range = 13 + R() * 13
      const x = q.x + (idx < 2 ? (added === 0 ? R() * 5 - 2 : q.side * (9 + R() * 5)) : cos(angle) * range)
      const z = q.z + (idx < 2 ? q.d / 2 + 6 + R() * 8 : sin(angle) * range)
      const hut = { x, z, w, d, side: z > q.z ? -1 : 1, floors: 1, type: 1, shade: R(), croft: idx + 1 }
      if (!fits(hut, 2.3, true)) continue
      blocks.push(hut)
      added++
    }
  }
  // Scatter farms around the inhabited lanes, then follow the near bank.
  // Farmland gets sparser on the dry track and on the forested hillsides.
  const count = [15, 14, 4, 13, 30, 35, 19, 15, 32][i - 3]
  for (let n = 0; n < 540 && plots.length < count; n++) {
    const z = 23 + R() * 194,
      side = R() < 0.53 ? -1 : 1
    const x =
      river && n % 3 === 0
        ? stream(z) - 14 - R() * 9
        : bend(z) + side * (13 + Math.pow(R(), 1.45) * (i === 6 || i === 5 ? 41 : 132))
    const crop = kinds[2 + Math.floor(R() * (kinds.length - 2))]
    const w = crop === 'cloth' ? 19 : 11 + R() * 16,
      d = crop === 'cloth' ? 16 : 9 + R() * 12
    field(x, z, w, d, crop, side)
  }
}

// Use the same trunks on every device. The foliage can change detail with
// the renderer, but the paths a player can take through an orchard cannot.
export function orchard(q) {
  const trees = []
  for (const column of [-1, 0, 1])
    for (const side of [-1, 1]) {
      const x = q.x + column * q.w * 0.345
      const z = q.z + side * q.d * 0.265 + 0.26 + 0.26 * sin(37 * q.k + column * 3.9 + side * 7.3)
      trees.push({ x, z })
    }
  return trees
}

export function farmObstacles(i, plots, index) {
  for (const q of plots) {
    const { x, z, w, d, crop } = q
    if (crop === 'orange' || crop === 'banana') {
      for (const trunk of orchard(q)) index({ ...trunk, w: 0.99, d: 0.99, radius: 0.495 })
    }
    if (crop === 'well') index({ x, z, w: 2.95, d: 2.95 })
    if (crop === 'falaj') index({ x, z, w: 1.91, d: 0.81 })
    if (crop === 'cloth' || crop === 'wash') {
      for (const v of crop === 'wash' ? [1.08, d * 0.5 + 0.47] : [-5, 1, 7])
        index({ x, z: z + v, w: w - 1.4, d: 0.72 })
    }
    if (q.near && ['millet', 'grain', 'rice', 'cane', 'pasture'].includes(crop)) {
      index({ x, z: z + d * 0.5, w: w + 0.2, d: 0.61 })
      if (i !== 5 && i !== 6)
        index({ x: x + q.side * (w * 0.5 - 0.7), z: z + d * 0.5 - 1.13, w: 2.83, d: 2.83 })
    }
  }
}
