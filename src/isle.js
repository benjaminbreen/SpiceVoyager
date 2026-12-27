import { PlantGrid } from './roots.js'
// The lie of an empty island: its shore, the rock at its north end, and what
// grows or lies on it. The rules and the view both read this. No three.js.
import { noise, rng } from './chance.js'
import { caveOf } from './caves.js'
import { islandMouth, nearMouth } from './mouths.js'
import { inCrag } from './crag.js'

const { hypot, sin, cos, max, min, abs, PI } = Math
const ease = (n) => {
  const t = max(0, min(1, n))
  return t * t * (3 - 2 * t)
}
// The shore wanders in and out, but not at the landing or at the rock.
export function reachAt(w, x, z) {
  const r = hypot(x, z) || 1,
    side = min(1, (abs(x) / r) * 1.8)
  return 1 + side * 0.34 * (noise((1.7 * x) / r + 5 * w.id + 3, (1.7 * z) / r + 9, 2.5) - 0.42)
}
// How far out a point is, as if the island were round. The sea begins at 24.
export const outAt = (w, x, z) => hypot(x, z) / reachAt(w, x, z)
export const SHORE = 24
export function isleHeight(w, x, z) {
  const r = outAt(w, x, z),
    rim = ease((24.5 - r) / 7)
  const hill = 0.25 + 1.55 * rim
  const north = max(0, min(1, (-z - 6) / 18)) * 1.15 * max(0, min(1, (22 - r) / 8))
  const dune =
    0.3 * sin(x * 0.24 + w.id) * cos(z * 0.22 - w.id) + 0.5 * (noise(x * 0.16, w.id, z * 0.16) - 0.5)
  const h = max(-2.6, hill + north + dune * rim - (r > 23 ? (r - 23) * 0.32 : 0))
  // Level ground in the way in to the cave.
  return h + (1.62 - h) * ease(1 - (abs(x) - 3) / 3) * ease((-z - 10) / 4)
}
const known = new Map()
export function isleOf(w) {
  if (known.has(w.id)) return known.get(w.id)
  const { look } = caveOf({ key: 'isl-' + w.id }),
    mouth = { ...islandMouth(w.id, look.stone, w.biome !== 'jungle'), y: 1.62 }
  const r = rng(w.id * 997 + 17),
    plants = []
  const keep = [
    [12.5, 2, 3.6],
    [-11.5, -4, 2.4],
    [0, -4, 4.4],
    [0, 20, 5],
  ]
  if (w.biome === 'sand') keep.push([-15.5, 6.5, 4.5], [13.5, -10.5, 3.5])
  // A tree every few paces, thinner toward the water and off the path north.
  const [palms, trees, shrubs] = {
    coral: [15, 0, 24],
    dragon: [0, 12, 8],
    sand: [5, 0, 7],
    jungle: [9, 17, 12],
  }[w.biome]
  const put = (kind, count, gap, inner, outer) => {
    for (let k = 0, tries = 0; k < count && tries < 900; tries++) {
      const a = r() * 2 * PI,
        d = inner + (outer - inner) * r() ** 0.7,
        x = cos(a) * d * reachAt(w, cos(a), sin(a)),
        z = sin(a) * d * reachAt(w, cos(a), sin(a))
      if (abs(x) < 3.4 + (z > 8 ? 2 : 0) || nearMouth(mouth, x, z, 0.8)) continue
      if (keep.some(([u, v, l]) => hypot(u - x, v - z) < l)) continue
      if (plants.some((q) => hypot(q.x - x, q.z - z) < (gap + q.gap) / 2)) continue
      plants.push({
        kind,
        x,
        z,
        u: x,
        v: z,
        y: isleHeight(w, x, z),
        gap,
        scale: 0.8 + 0.4 * r(),
        rot: r() * 2 * PI,
      })
      k++
    }
  }
  put('palm', palms, 3.4, 5, 21)
  put(w.biome === 'dragon' ? 'dragon' : 'broad', trees, w.biome === 'dragon' ? 5.2 : 4.4, 6, 20)
  put('shrub', shrubs, 1.5, 9, 21.5)
  const roots = new PlantGrid()
  for (const q of plants) {
    const radius = { palm: 0.19, broad: 0.35, dragon: 0.39, shrub: 0.08 }[q.kind]
    roots.add(q.x, q.z, 0.25 + radius * q.scale, q.y + (q.kind === 'shrub' ? 0.45 : 5) * q.scale, 0, q)
  }
  const isle = {
    mouth,
    roots,
    plants,
    blocks: (x, z, from) => outAt(w, x, z) > 23.6 || inCrag(mouth, x, z) || roots.blocks(x, z, from),
  }
  known.set(w.id, isle)
  return isle
}
