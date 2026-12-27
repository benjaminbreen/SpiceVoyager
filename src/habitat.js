import { deliveryRoute } from './farmRoutes.js'
import { fieldJobs } from './countryWork.js'
import { moorings } from './smallboats.js'
import { plantedRoots } from './roots.js'
import { allPorts, site, bank, trail } from './coasts.js'
import { portPlan } from './portPlan.js'
import { intoCrag } from './crag.js'
import { walkable, floor, rng, clamp } from './world.js'
import { vegetation, stoneAt } from './field.js'
import { surfaceAt } from './parkour.js'
import { sandBank } from './tide.js'

const { sin, cos, hypot, abs, max, min } = Math
// Plant communities are chosen by substrate. A stand on a brackish
// bank has a different silhouette from cultivated trees on the road.
export const regions = [
  ['fan', 'mangrove', 'fish', '#a45136', 'shell'],
  ['banana', 'mangrove', 'press', '#91412a', 'tile'],
  ['tamarisk', 'mangrove', 'dye', '#353b67', 'reed'],
  ['coconut', 'mangrove', 'fish', '#ba5032', 'shell'],
  ['banana', 'mangrove', 'sail', '#278476', 'shell'],
  ['acacia', 'tamarisk', 'coffee', '#883221', 'clay'],
  ['date', 'tamarisk', 'dates', '#9d4432', 'clay'],
  ['neem', 'reed', 'dye', '#302f60', 'thread'],
  ['fan', 'reed', 'cloth', '#963633', 'thread'],
  ['areca', 'nipa', 'pepper', '#942a1e', 'reed'],
  ['banana', 'nipa', 'tin', '#397667', 'reed'],
  ['coconut', 'reed', 'saw', '#934128', 'tile'],
]
export const species = {
  nipa: ['Nipa palm', 'Nypa fruticans'],
  mangrove: ['Grey mangrove', 'Avicennia marina'],
  fan: ['Palmyra', 'Borassus flabellifer'],
  coconut: ['Coconut', 'Cocos nucifera'],
  banana: ['Plantain', 'Musa spp.'],
  date: ['Date palm', 'Phoenix dactylifera'],
  neem: ['Neem', 'Azadirachta indica'],
  areca: ['Areca palm', 'Areca catechu'],
  acacia: ['Umbrella thorn', 'Vachellia tortilis'],
  tamarisk: ['Tamarisk', 'Tamarix spp.'],
  reed: ['Reed', 'Phragmites spp.'],
  pepper: ['Black pepper', 'Piper nigrum'],
}
const ease = (n) => {
  n = clamp(n, 0, 1)
  return n * n * (3 - 2 * n)
}
// Level cultivated plots and courts, with rolling shoulders at the outer
// villages. This function also supplies the mesh vertices and contact planes.
export function relief(p, x, z) {
  if (!p.country || abs(x) < 66 || z < 7) return 0
  const strength = [0, 0, 0, 2.4, 6, 4.3, 12, 1.2, 1.6, 6.5, 4.6, 1.2][p.i]
  let fade = ease((abs(x) - 66) / 53) * ease((z - 7) / 34) * ease((p.distance(x, z) - 4) / 14)
  if (!fade) return 0
  if (p.cave) {
    // Level at the way in to the cave.
    const [u, v] = intoCrag(p.cave, x, z)
    fade *= ease(max(abs(u) - 5, v - 9, -12 - v) / 14)
    if (!fade) return 0
  }
  for (const area of [p.plots, p.blocks, p.stones]) {
    for (const b of area) {
      const q = max(abs(b.x - x) - b.w * 0.5, abs(b.z - z) - b.d * 0.5)
      if (q < 2.8) return 0
      if (q < 18) fade = min(fade, ease((q - 2.8) / 15))
    }
  }
  return (
    strength *
    fade *
    (0.5 + 0.23 * sin(x * 0.081 + z * 0.051) + 0.15 * cos(z * 0.105) + 0.07 * sin(0.15 * x - 0.21 * z))
  )
}
export function board(p, x, z) {
  if (!p.country && abs(x) < (p.i === 8 ? 1.85 : 2.37) && z <= 0 && z >= -23.9) return true
  return p.bridges.some((q) => abs(q.x - x) < q.w * 0.5 && abs(q.z - z) < q.d * 0.5)
}
export function soilHeight(p, x, z, d = p.distance(x, z)) {
  if (d >= 1.1) return 1.36 + relief(p, x, z)
  const h = p.country ? d : sandBank(d, x, z)
  return 1.34 + (-1.03 + 0.32 * h) * (1 - ease((h + 1.05) / 2.15))
}
export function surfaceHeight(i, x, z, country = false) {
  if (i < 3) return floor(i, x, z)
  const p = portPlan(i, country)
  return board(p, x, z) ? 1.38 : soilHeight(p, x, z)
}
const cached = new Map()
export function habitat(i, country = false) {
  const key = i * 2 + Number(country)
  if (cached.has(key)) return cached.get(key)
  const p = i >= 3 ? portPlan(i, country) : null,
    port = allPorts[i]
  const rand = rng(71933 + i * 107 + Number(country) * 1327)
  const [tree, bankTree, work, color, litter] = regions[i]
  const gardens = [],
    sheds = [],
    edges = [],
    scatter = []
  const depth = (x, z) => (p ? p.distance(x, z) : bank(i, x, z))
  const free = (x, z) => (p ? p.open(x, z) : walkable(i, x, z, Infinity) && !stoneAt(i, x, z, 0.25))
  const open = (x, z, r) => {
    if (depth(x, z) < r + 0.6 || !free(x, z)) return false
    if (country && p?.landings?.some((q) => hypot(x - q.x, z - q.z) < 9.5 + r)) return false
    if (!country && (!p || z <= 6) && abs(x - port.x) < 5 + r && abs(z - port.z) < 26 + r) return false
    if (
      p &&
      (p.bridges.some((b) => abs(b.x - x) < b.w / 2 + 1 + r && abs(b.z - z) < b.d / 2 + 1 + r) ||
        [...p.stops, ...p.places].some((b) => hypot(x - b.x, z - b.z) < r + 3))
    )
      return false
    if (surfaceAt(i, x, z, country)) return false
    if (sheds.some((b) => hypot(x - b.x, z - b.z) < r + 4.8)) return false
    for (let j = 0; j < 8; j++) if (!free(x + cos(j * 0.7854) * r, z + sin(j * 0.7854) * r)) return false
    return true
  }
  const put = (set, x, z, type, scale = 1) =>
    set.push({ x, z, y: surfaceHeight(i, x, z, country), type, scale, rot: rand() * 6.28 })
  // Open-sided stores stand on clear, level ground alongside existing
  // lanes. Keep space for a person on either side of each doorway.
  const candidates = []
  if (p) {
    for (const road of p.roads)
      for (let j = 2; j < road.length; j += 4) {
        const [u, v] = road[j],
          [a, b] = road[j - 1],
          dir = Math.atan2(v - b, u - a),
          k = rand() < 0.5 ? -1 : 1
        candidates.push([u - k * sin(dir) * 8, v + k * cos(dir) * 8])
      }
    if (!country)
      for (let j = 0; j < 35; j++) {
        const x = (j % 2 ? -1 : 1) * (12 + Math.floor(j / 2) * 9)
        candidates.push([x, p.edge(x) + 7.5])
      }
  } else
    for (let u = 25; u < 235; u += 8)
      for (const v of [-12, 14, -22, 23]) {
        const q = site(i, u, v)
        candidates.push([q.x, q.z])
      }
  if (i === 2)
    for (let u = 20; u < 174; u += 7)
      for (let v = -51; v < 55; v += 6) {
        if (abs(v - trail(i, u)) < 6) continue
        const q = site(i, u, v)
        candidates.push([q.x, q.z])
      }
  candidates.sort(([x, z], [u, v]) => hypot(x - port.x, z - port.z) - hypot(u - port.x, v - port.z))
  for (const [x, z] of candidates) {
    if (sheds.length >= (p ? (country ? 6 : 10) : 5)) break
    if (country && abs(x) < 7 && z < 27) continue
    if (!open(x, z, 4.35) || sheds.some((b) => hypot(x - b.x, z - b.z) < 31)) continue
    if (country && p.plots.some((q) => abs(q.x - x) < q.w / 2 + 5 && abs(q.z - z) < q.d / 2 + 5)) continue
    if (p && p.roads.some((l) => l.some(([a, b]) => hypot(x - a, z - b) < 5.2))) continue
    const y = surfaceHeight(i, x, z, country)
    if (
      y < 1.1 ||
      [-3, 3].some((u) => [-2, 2].some((v) => abs(surfaceHeight(i, x + u, z + v, country) - y) > 0.39))
    )
      continue
    if (
      p
        ? p.trees.some(([u, v]) => hypot(u - x, v - z) < 5.8)
        : vegetation(i).some((q) => hypot(q.x - x, q.z - z) < 6.8)
    )
      continue
    sheds.push({ x, z, y, type: work, turn: rand() > 0.5 ? 1 : -1, scale: rand() })
  }
  // Follow the *actual* contour, including both banks of tidal channels.
  if (p) {
    if (!country)
      for (let x = -p.width; x < p.width; x += 2.2 + rand() * 2.6) {
        const z = p.edge(x) + 2.8 + rand() * 2
        if (abs(x) < 8 || !open(x, z, 1.3)) continue
        put(edges, x, z, rand() < 0.35 ? tree : bankTree, 0.6 + rand() * 0.62)
      }
    for (let z = 2; z < p.depth; z += 2.5 + rand() * 3.6) {
      const banks = country
        ? p.river
          ? [p.stream(z) - 3.7]
          : []
        : p.water
            .filter((q) => q.w < q.d)
            .flatMap((q) => [-1, 1].map((a) => q.x + p.riverShift(z) + a * (q.w / 2 + 2.18)))
      for (const x of banks) {
        if (!open(x, z, 0.6)) continue
        put(edges, x, z, bankTree, 0.59 + rand() * 0.68)
      }
    }
    for (const q of p.blocks) {
      if (rand() < (country ? 0.05 : 0.16)) continue
      const side = rand() > 0.5 ? 1 : -1
      const x = q.x + side * (q.w * 0.5 + 1.38),
        z = q.z + q.side * (q.d * 0.5 - 1.6)
      if (!open(x, z, 0.87)) continue
      put(gardens, x, z, tree, 0.54 + 0.65 * rand())
    }
    for (const q of p.stops.slice(0, 3))
      for (const k of [-1, 1]) {
        const x = q.x + k * 4.87,
          z = q.z + 4.92
        if (open(x, z, 0.81)) put(gardens, x, z, tree, 0.81 + rand() * 0.33)
      }
    if (country)
      for (const q of p.plots) {
        for (const k of [-1, 1]) {
          const x = q.x + k * (q.w / 2 + 1),
            z = q.z + q.d * 0.34
          if (open(x, z, 0.72)) put(gardens, x, z, tree, 0.78 + rand() * 0.51)
        }
      }
  } else {
    for (const b of vegetation(i)) {
      const x = b.x + rand() * 3 - 1.5,
        z = b.z + rand() * 3 - 1.5
      if (rand() < 0.4 && open(x, z, 0.76)) put(gardens, x, z, tree, 0.46 + rand() * 0.53)
    }
    for (let u = 20; u < 235; u += 3.2)
      for (const side of [-1, 1]) {
        for (let v = 3; v < 86; v += 1.25) {
          const { x, z } = site(i, u, side * v)
          const h = depth(x, z)
          if (h >= 1.1 && h < 2.6 && open(x, z, 0.48)) {
            put(edges, x, z, bankTree, 0.42 + 0.49 * rand())
            break
          }
        }
      }
    for (const dir of [-1, 1])
      for (const d of [-9, 1, 12]) {
        const x = port.x + dir * (10 + rand() * 3),
          z = port.z + d
        if (open(x, z, 0.9)) put(gardens, x, z, tree, 0.85 + rand() * 0.34)
      }
  }
  for (const b of sheds)
    for (const k of [-1, 1]) {
      put(gardens, b.x + k * 3.6, b.z - 1.6 * b.turn, tree, 0.66 + rand() * 0.32)
    }
  const anchors = [...gardens, ...edges, ...sheds, ...(p ? p.stops : [])]
  const lanes = p
    ? p.walks.map(([x, z]) => ({ x, z }))
    : Array.from({ length: 24 }, (_, n) => site(i, n * 7, 4))
  for (const q of [
    ...anchors,
    ...lanes,
    ...(p?.places ?? []),
    ...Array.from({ length: 9 }, (_, j) => ({
      x: port.x + ((j % 3) - 1) * 4,
      z: port.z + Math.floor(j / 3) * 6 * port.sign,
    })),
  ]) {
    for (let j = 0; j < 3; j++) {
      const x = q.x + rand() * 6 - 3,
        z = q.z + rand() * 6 - 3
      if (depth(x, z) < 0.7 || !free(x, z) || (p && board(p, x, z))) continue
      put(scatter, x, z, rand() > 0.44 ? litter : 'leaf', 0.6 + rand() * 0.8)
    }
  }
  // Clumps are spaced by growing conditions. Never use a street as a
  // planting bed. Wadi shoulders get loose scree and sparse dry tussocks.
  const understory = []
  if (p) {
    for (const q of country ? p.trees : p.trees.filter(([x, z]) => abs(x) < p.width && z < p.depth)) {
      const [x, z] = q
      if ((p.river && x > p.stream(z)) || rand() < 0.31 || depth(x, z) < 2) continue
      put(understory, x, z, 'grass', 0.45 + 0.7 * rand())
    }
    if (country)
      for (const b of p.stones) {
        for (let j = 0; j < 4; j++) {
          const angle = rand() * Math.PI * 2
          const x = b.x + cos(angle) * b.w * 0.61,
            z = b.z + sin(angle) * b.d * 0.61
          if (abs(x) < p.width && z < p.depth) put(understory, x, z, 'scree', 0.54 + rand() * 0.91)
        }
      }
    for (const q of edges) {
      const x = q.x + rand() * 2.4 - 1.2,
        z = q.z + rand() * 3.4 - 1.7
      if (depth(x, z) > 0.94 && !board(p, x, z)) put(understory, x, z, 'grass', 0.8 + rand() * 0.78)
    }
  }
  // Preserve the planting seed but leave the working paths and the
  // approaches to small boats clear of trunks and dense plants.
  const boats = country ? [] : moorings(i)
  const legs = fieldJobs(i)
    .slice(0, 2)
    .flatMap((q) => {
      const lane = deliveryRoute(q)
      return (country ? lane.field : lane.town)?.legs ?? []
    })
  const busy = (q) => {
    if (boats.some(({ beach }) => abs(q.x - beach.x) < 4.4 && abs(q.z - beach.z) < 3.7)) return true
    return legs.some((leg) => {
      const x = q.x - leg.x,
        z = q.z - leg.z
      const t = clamp(x * leg.dx + z * leg.dz, 0, leg.end - leg.start)
      return (x - leg.dx * t) ** 2 + (z - leg.dz * t) ** 2 < 1.35 ** 2
    })
  }
  for (const list of [edges, gardens])
    for (let j = list.length - 1; j >= 0; j--) if (busy(list[j])) list.splice(j, 1)
  const data = {
    i,
    country,
    understory,
    tree,
    bankTree,
    color,
    litter,
    work,
    sheds,
    edges,
    gardens,
    scatter,
  }
  data.roots = plantedRoots([...edges, ...gardens])
  cached.set(key, data)
  return data
}
export function bankObstacle(i, country, x, z, from) {
  const env = habitat(i, country)
  return env.roots.blocks(x, z, from) || postAt(i, country, x, z, env)
}
export function postAt(i, country, x, z, env = habitat(i, country)) {
  for (const b of env.sheds) {
    const u = abs(x - b.x),
      v = (z - b.z) * b.turn
    if ((abs(u - 2.46) < 0.37 && abs(abs(v) - 1.55) < 0.37) || (u < 2.43 && v < -0.65 && v > -1.96))
      return true
  }
  return false
}

// Each reed bed has three separate clumps, one on either side of the seed.
export function reedClumps(q, visit) {
  const draw = rng(Math.floor(9101 * q.rot))
  for (let j = -1; j <= 1; j++) visit(q.x + j * 0.71, q.z + sin(j * 2), q.scale * (1 + draw()))
}
