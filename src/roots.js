// The same dimensions drive the visible pole and the space it occupies.
const sizes = {
  mangrove: [1.84, 0.19],
  acacia: [4.66, 0.19],
  tamarisk: [2.82, 0.19],
  neem: [4.12, 0.19],
  nipa: [0.04, 0.24],
  banana: [1.42, 0.188],
  date: [4.24, 0.32],
  fan: [5.3, 0.247],
  coconut: [5.67, 0.126],
  areca: [5.67, 0.126],
}
export function plantStem(q) {
  const [height, radius] = sizes[q.type]
  const h = height * q.scale
  return {
    h,
    r: radius * q.scale,
    dx: 0.078 * h * Math.sin(q.rot),
    dz: 0.078 * h * Math.cos(q.rot),
  }
}

// Include all overlapping stems, even when several share one small cell.
const cell = (x, z) => Math.floor(x / 2) * 65536 + Math.floor(z / 2)
export class PlantGrid {
  cells = new Map()
  add(x, z, r, top, drag = 0, plant) {
    const p = { x, z, r, top, drag, plant }
    for (let i = Math.floor((x - r) / 2); i <= (x + r) / 2; i++)
      for (let j = Math.floor((z - r) / 2); j <= (z + r) / 2; j++) {
        const k = i * 65536 + j
        if (!this.cells.has(k)) this.cells.set(k, [])
        this.cells.get(k).push(p)
      }
  }
  at(x, z) {
    return this.cells.get(cell(x, z))
  }
  blocks(x, z, from) {
    const near = this.at(x, z)
    if (!near) return false
    for (const p of near) {
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2
      // The rigid-body solver tests the outside of a load. Pedestrians
      // are tested at their centre, with room for a quarter-metre stride.
      const r = from?.edge ? p.r - 0.25 : p.r
      if (d2 >= r * r) continue
      // Permit jumping a low root ball and walking out of old save positions.
      if (from && (from.y > p.top || (from.x != null && d2 > (p.x - from.x) ** 2 + (p.z - from.z) ** 2)))
        continue
      return true
    }
    return false
  }
}

export function plantedRoots(plants) {
  const grid = new PlantGrid()
  for (const q of plants) {
    if (q.type === 'reed') continue
    const { h, r, dx, dz } = plantStem(q)
    // Offset to the leaning pole at hip height. Mangrove prop roots form a
    // wider base, but the fronds of nipa part above its short stiff heart.
    const broad = ['mangrove', 'acacia', 'tamarisk', 'neem'].includes(q.type)
    const reach = Math.min(0.78, 0.9 / h)
    const x = q.x + (broad ? 0.19 * q.scale * Math.min(0.8, reach / 0.67) : dx * reach)
    const z = q.z + (broad ? 0 : dz * reach)
    if (q.type === 'mangrove') grid.add(q.x, q.z, 0.25 + 0.58 * q.scale, q.y + 0.55 * q.scale, 0, q)
    grid.add(x, z, 0.27 + r, q.y + (q.type === 'nipa' ? 0.58 * q.scale : h), 0, q)
  }
  return grid
}
