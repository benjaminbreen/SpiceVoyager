import { countryPlan, townLife, walkPosition } from './country.js'
import { foreign } from './gazetteer.js'
import { sitesOf } from './sights.js'
import { sandBank, strandHeight } from './tide.js'
import { waresOf } from './wares.js'
import { shapes } from './rigid.js'
// x runs along the quay. Positive z points inland. Centres, waters and
// traffic share these coordinates with the local chart and collision mesh.
const { sin, cos, hypot, abs, min, max, PI } = Math
const plans = [
  // breadth, depth, street intervals, bend, density, landmark footprint, second and third counters
  [124, 273, 31, 34, 2, 0.76, [76, 49, 52, 63], [-30, 34], [0, 102]],
  [179, 207, 31, 32, 5, 0.88, [81, 43, 50, 58], [-31, 32], [-62, 64]],
  [188, 171, 40, 34, 5, 0.72, [-74, 42, 39, 35], [0, 68], [40, 34]],
  [124, 153, 31, 32, 3, 0.78, [92, -11, 43, 48], [-31, 32], [31, 64]],
  [239, 246, 38, 39, 4, 0.89, [-83, 38, 60, 55], [0, 78], [76, 39]],
  [249, 174, 41, 34, 1, 0.76, [89, 42, 79, 70], [-82, 34], [0, 68]],
  [214, 264, 47, 44, 6, 0.56, [-90, 88, 51, 54], [0, 44], [47, 88]],
  [193, 221, 35, 34, 2, 0.91, [-91, 62, 64, 72], [35, 34], [70, 68]],
  [239, 258, 44, 40, 0, 0.95, [-115, 51, 70, 72], [44, 40], [0, 80]],
]
const cache = new Map()
export function portPlan(i, country = false) {
  if (country) {
    if (!cache.has(-i)) {
      const plan = countryPlan(i)
      cache.set(-i, plan)
      plan.open = roundWares(plan)
    }
    return cache.get(-i)
  }
  if (cache.has(i)) return cache.get(i)
  const p = foreign(i),
    [width, depth, dx, dz, bend, density, anchor, l, r] = plans[i - 3]
  let seed = 7854 + i * 787
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const blocks = [],
    roads = [],
    water = [],
    bridges = [],
    features = [],
    stops = []
  const box = (x, z, w, d) => ({ x, z, w, d })
  const feature = (type, x, z, w, d, name) => features.push({ ...box(x, z, w, d), type, name })
  const [ax, az, aw, ad] = anchor
  feature(
    ['bastion', 'jesus', 'customs', 'jalali', 'castle', 'george', 'mosque', 'hall', 'voc'][i - 3],
    ...anchor,
    p.landmark,
  )
  if (i === 3) feature('chapel', 111, 25, 12, 20, 'Nossa Senhora do Baluarte')
  if (i === 4) feature('mandhry', -78, 95, 21, 23, 'Mandhry mosque')
  if (i === 5) feature('shadhili', 61, 81, 31, 29, 'Mosque of al-Shadhili')
  if (i === 6) {
    feature('mirani', -87, -2, 43, 44, 'Al Mirani')
    feature('gate', 0, 115, 32, 10, 'Pass gate')
  }
  if (i === 7) feature('caravan', 81, 132, 58, 54, 'Merchants’ sarai')
  if (i === 8) feature('loom', -107, 100, 64, 46, 'Cloth bleaching ground')
  if (i === 9) feature('palace', 66, 181, 84, 58, 'Royal enclosure')
  if (i === 10) feature('paul', -107, 132, 66, 55, 'St Paul’s Hill')
  if (i === 11) feature('council', 23, 185, 67, 36, 'Council square')
  const canal = (x, z, w, d) => water.push(box(x, z, w, d))
  if (i === 11) {
    for (const x of [-64, 110, -198]) canal(x, 115, 13, 322)
    for (const z of [100, 219]) canal(0, z, 469, 11)
  }
  if (i === 9) canal(-24, 128, 26, 365)
  if (i === 10) canal(-25, 110, 20, 306)
  if (i === 8) canal(0, depth - 6, 470, 10)
  const edge = (x) => {
    const beach = 1.34 * sin(x * 0.053) + 1.3 * sin(x * 0.094 + i)
    switch (i) {
      case 3:
        return -13 + 3 * sin(x * 0.067) + x * 0.072 + beach
      case 4:
        return -16 - 31 * sin(x * 0.015) + 0.0006 * x * x + beach
      case 5:
        return -18 + 7 * sin(x * 0.031) + 0.00026 * x * x + beach
      case 6:
        return -11 - 66 * (x / 128) ** 2 + beach
      case 7:
        return -14 + 12 * sin(x * 0.018) - 0.0007 * x * x + beach
      case 8:
        return -22 + 3 * sin(x * 0.017) + beach
      case 9:
        return -22 + 8 * sin(x * 0.038) + 17 * sin(x * 0.016) + beach
      case 10:
        return -18 - 0.084 * x + 5 * sin(x * 0.023) + beach
      default:
        return -20 + 7 * cos(x * 0.022) + beach
    }
  }
  const riverShift = (z) =>
    i === 9 ? 13 * sin(z * 0.034) + 0.094 * z : i === 10 ? 12 * sin(z * 0.026) - 0.085 * z : 0
  const inTown = (x, z) =>
    i === 11 || i === 8 || i === 10 || i === 7
      ? 1
      : 1.02 - ((x / width) ** 2 + ((0.84 * z) / depth) ** 2) + 0.13 * cos(0.057 * x + 0.062 * z)
  const back = (x, z) => min(330 - abs(x), 360 - z) + 14 * sin(x * 0.041 + z * 0.013) + 19 * sin(z * 0.071)
  function distance(x, z) {
    let m = z - edge(x)
    if (i === 3) {
      const along = z / depth
      m = min(
        m,
        depth + 38 + 0.15 * x - z,
        112 +
          17 * sin(z * 0.036) +
          13 * cos(z * 0.068) -
          abs(x + 63 * along * along - 21 * sin(z * 0.013)) -
          64 * along ** 4,
      )
    }
    if (i === 4)
      m = min(m, width + 38 - abs(x + z * 0.24) + 29 * sin(z * 0.023), depth + 67 - z + 23 * cos(x * 0.038))
    if (i === 5) m = min(m, 420 - z + 46 * cos(x * 0.022))
    if (i === 7) m = max(m, min(-z - 120 - 19 * sin(x * 0.02), abs(x + 17) - 51 + 0.19 * (-z - 120)))
    if (i === 4) m = max(m, min(-z - 123, abs(x - 43) - 84 + 35 * cos(z * 0.038)))
    if (i === 6) m = min(m, 180 - abs(x))
    for (const q of water) m = min(m, max(abs(q.x + riverShift(z) - x) - q.w / 2, abs(q.z - z) - q.d / 2))
    if (i === 3 || i === 4 || i === 7 || i === 6) return min(m, back(x, z))
    return min(m, back(x, z) + 7 * cos(0.061 * x))
  }
  const sway = (x, z) =>
    bend * sin(z * 0.046 + x * 0.054) +
    (i === 4 || i === 3
      ? -z * 0.157
      : i === 6
        ? 0.122 * z
        : i === 5
          ? -0.09 * z + 5 * sin(z * 0.061)
          : i === 7
            ? 8 * sin(z * 0.032)
            : riverShift(z))

  const cross = (x, z) => bend * 0.73 * sin(x * 0.074 - z * 0.087)
  const stop = (x, z, goal, label, n) => stops.push({ x, z, goal, label, n })
  stop(7, 7, 'market', p.contacts[0][2], 0)
  for (const [idx, [x, z]] of [l, r].entries())
    stop(x + sway(x, z) + 3, z + cross(x, z), 'door-' + i + '-' + idx, p.contacts[idx + 1][2], idx + 1)
  const marker = [3, 4, 6, 8].includes(i) ? [ax - aw / 2 - 3, max(7, az)] : [ax + aw / 2 + 3, az]
  stop(...marker, 'landmark', p.landmark, 3)
  stop(0, -16, 'outward', i === 8 ? 'Surf landing' : 'Landing', 4)
  for (let x = -Math.floor(width / dx) * dx; x <= width; x += dx) {
    const road = []
    for (let z = 0; z < depth; z += 5) road.push([x + sway(x, z), z])
    roads.push(road)
    for (const q of water) if (q.w > q.d && abs(x) < q.w / 2 - 3) bridges.push(box(x, q.z, 7, q.d + 9))
  }
  for (let z = 0; z < depth; z += dz) {
    const road = []
    for (let x = -width; x < width; x += 5) road.push([x, z + cross(x, z)])
    roads.push(road)
    for (const q of water)
      if (q.w < q.d && z > 3 && (i === 11 || z === dz || z === dz * 4 || (i === 9 && z === dz * 2)))
        bridges.push(box(q.x + riverShift(z), z, q.w + 13, 7))
  }
  const inlet = [9, 10, 11].includes(i)
  if (inlet) for (const q of water) if (q.w < q.d) bridges.push(box(q.x, 0, q.w + 10, 7))
  const overlap = (a, b, g = 1) =>
    abs(a.x - b.x) < (a.w + b.w) * 0.5 + g && abs(a.z - b.z) < (a.d + b.d) * 0.5 + g
  const masked = (q) =>
    features.some((b) => overlap(q, b, 3)) ||
    water.some((b) => overlap(q, b, 3)) ||
    stops.some((b) => overlap(q, { ...b, w: 10, d: 9 }, 3)) ||
    bridges.some((b) => overlap(q, b, 2))
  for (let x = -Math.floor(width / dx) * dx; x < width - 15; x += dx)
    for (let z = 0; z < depth - 20; z += dz) {
      const count = i === 10 || i === 11 || i === 7 ? 3 : 2
      for (let j = 0; j < count; j++)
        for (let side of [-1, 1]) {
          const spacing = (dx - 9) / count
          let u = x + 4.5 + (j + 0.5) * spacing,
            v = z + dz * (side < 0 ? 0.26 : 0.74)
          const w = spacing * (0.74 + random() * 0.24),
            d = (dz / 2 - 6) * (0.71 + 0.29 * random())
          const q = box(u + sway(x + dx / 2, v), v + cross(u, z + dz / 2), w, d)
          if (
            inTown(q.x, q.z) < 0 ||
            random() > density ||
            masked(q) ||
            distance(q.x, q.z) < max(d, w) / 2 + 1 ||
            blocks.some((b) => overlap(q, b, 0.45))
          )
            continue
          const floors =
            i === 9
              ? 1
              : 1 +
                Number(random() < (i === 5 ? 0.94 : i === 7 || i >= 10 ? 0.68 : 0.33)) +
                Number(i === 5 && random() < 0.37)
          blocks.push({ ...q, side, floors, shade: random(), type: Math.floor(random() * 6) })
        }
    }
  const onBridge = (x, z) => bridges.some((q) => inside(x, z, q, 0))
  function inside(x, z, q, pad) {
    return abs(x - q.x) < q.w / 2 + pad && abs(z - q.z) < q.d / 2 + pad
  }
  // Collision footprints of the covered counters and the pilot desk. The last
  // number marks landed cargo, which gives way when it is pushed (see wares.js).
  const goods = [
    [[5, -3, 3, 2, 1]],
    [
      [-10, -3, 10, 4],
      [8, -2, 4, 0.2],
      [5, -3, 2, 1, 1],
    ],
    [
      [-7.5, -3, 5, 2, 1],
      [7, -5, 3, 2, 1],
      [-6, -0.4, 3, 1, 1],
      [6, -0.4, 3, 1, 1],
    ],
    [
      [-5, -3.6, 2, 2.4],
      [5, -3.6, 2, 2.4],
      [-5, -4, 2, 3.5, 1],
      [5, -4, 2, 3.5, 1],
      [-8, -2, 3, 2, 1],
    ],
    [
      [6, -4, 3, 2, 1],
      [-10, -5, 3, 2, 1],
    ],
    [
      [6.8, -14, 2.74, 8.7],
      [-6.8, -14, 2.74, 8.7],
      [-7, -7, 7, 2, 1],
      [6, -6.47, 3, 1, 1],
    ],
    [
      [11, -4, 9, 4],
      [6, -4, 3, 2, 1],
      [-5, -4, 3, 1, 1],
      [-9, -1, 4, 0.3],
    ],
    [
      [-10, -4, 7, 4],
      [6, -4, 3, 2, 1],
    ],
    [
      [-6, -4, 5, 1.6, 1],
      [6, -4, 5, 1.6, 1],
      [-9, -5, 0.4, 0.4],
    ],
  ][i - 3].map(([x, z, w, d, loose]) => ({ ...box(x, z, w, d), loose }))
  goods.push(box(marker[0], marker[1] + 1.53, 3, 1))
  // Cloth hung on a line above head height. A walker passes under it. The camera keeps in front of it.
  const veils = (
    {
      3: [[11, -3]],
      7: [[-8, -3]],
      8: [
        [7, -4],
        [-8, -4],
      ],
      10: [[11, -2]],
    }[i] ?? []
  ).map(([x, z]) => box(x, z, 5, 0.3))
  const veiled = (x, z) => veils.some((q) => inside(x, z, q, 0.38))
  if (i === 3) for (let j = 0; j < 5; j++) goods.push(box(-4.1 - 3.85 * j, -2, 0.46, 1))
  const trunks = new Map()
  const cell = (x, z) => Math.floor(x / 5) * 1024 + Math.floor(z / 5)
  const obstacle = (x, z, r = 0.38, walking = false) =>
    blocks.some((q) => inside(x, z, q, r)) ||
    features.some((q) => inside(x, z, q, r)) ||
    // Keep the wider clearance when laying out paths and planting.
    stops.some(
      (q) =>
        q.n < 3 &&
        (walking
          ? hypot(max(0, abs(q.x - x) - 2.655), max(0, abs(z - q.z - 4.25) - 1.81)) < 0.27
          : abs(q.x - x) < 2.9 + r && abs(z - q.z - 3.92) < 2.17 + r),
    ) ||
    goods.some((q) => inside(x, z, q, r))
  function free(x, z, walking = false) {
    if (abs(x) > width + 3 || z > depth + 3) return false
    if (abs(x) < 2.1 && z >= -21 && z < 0) return true
    if (distance(x, z) < 1.1 && !onBridge(x, z)) return false
    return (
      !obstacle(x, z, walking ? 0.27 : 0.38, walking) &&
      !trunks.get(cell(x, z))?.some(([u, v]) => hypot(x - u, z - v) < 0.52)
    )
  }
  // The sloping sand between the level ground and the water, or null anywhere else.
  function strand(x, z) {
    if (abs(x) > width + 3 || (abs(x) < 2.1 && z >= -21 && z < 0)) return null
    const d = distance(x, z)
    if (d >= 1.1 || d < -2.6 || onBridge(x, z) || obstacle(x, z)) return null
    const y = strandHeight(sandBank(d, x, z))
    return y > -0.3 ? y : null
  }
  const trees = []
  for (let j = 0; j < 2200; j++) {
    const x = (random() * 2 - 1) * (width + 80),
      z = random() * (depth + 100) - 17
    if (distance(x, z) < 3 || obstacle(x, z, 3.5) || masked(box(x, z, 2, 2)) || abs(x) < 5) continue
    const town = abs(x) <= width && z < depth && inTown(x, z) >= 0
    if (
      town &&
      (random() < 0.8 ||
        abs(x - sway(x, z) - Math.round(x / dx) * dx) < 3.3 ||
        abs(z - cross(x, z) - Math.round(z / dz) * dz) < 3.3)
    )
      continue
    if ((i === 6 || i === 5) && random() < 0.86) continue
    trees.push([x, z, random()])
  }
  for (let j = 0; j < 48; j++) {
    const x = Rough(j) * width * 0.83,
      z = 11 + random() * depth * 0.87
    if (distance(x, z) > 5 && free(x, z) && !masked(box(x, z, 5, 5)) && !obstacle(x, z, 3.2) && abs(x) > 9)
      trees.push([x, z, random()])
  }
  function Rough(j) {
    return sin(j * 7.3 + 0.61)
  }
  // Landmarks take their ground after the town is laid out and planted, so
  // the houses and trees that remain keep their places.
  const sights = sitesOf(i)
  for (const q of sights) {
    for (let k = blocks.length - 1; k >= 0; k--) if (overlap(q, blocks[k], 1.6)) blocks.splice(k, 1)
    for (let k = trees.length - 1; k >= 0; k--)
      if (inside(trees[k][0], trees[k][1], q, 2.4)) trees.splice(k, 1)
    features.push(q)
  }
  // Only render trees which clear the shoreline. Keep every reachable trunk
  // on both graphics levels so collisions agree after a settings change.
  const vegetation = trees.filter(([x, z]) => z > edge(x) + 4)
  for (const tree of vegetation) {
    const [x, z] = tree
    for (const code of new Set([
      cell(x - 1, z - 1),
      cell(x + 1, z - 1),
      cell(x - 1, z + 1),
      cell(x + 1, z + 1),
    ])) {
      if (!trunks.has(code)) trunks.set(code, [])
      trunks.get(code).push(tree)
    }
  }
  // Drying racks and landed cargo share their footprint with the camera.
  const strandGoods = []
  for (let j = -9; j <= 9; j++) {
    if (abs(j) < 2) continue
    const x = j * 9,
      z = edge(x) + 6
    const rack = [7, 8, 10].includes(i) || j % 4 === 0
    const item = rack ? box(x, z, 6.2, 0.23) : box(x + 0.65, z, 2.54, 1.16)
    if (distance(x, z) < 4 || !free(x, z) || !free(item.x - item.w / 2, z) || !free(item.x + item.w / 2, z))
      continue
    if (rack) goods.push(item)
    strandGoods.push({ j, x, z, rack })
  }
  const walks = []
  function walk(x, z, ux, uz) {
    let l = 0,
      r = 0
    if (!free(x, z)) return
    while (l < 10 && free(x - ux * (l + 0.5), z - uz * (l + 0.5))) l += 0.5
    while (r < 10 && free(x + ux * (r + 0.5), z + uz * (r + 0.5))) r += 0.5
    if (l + r > 6) walks.push([x - ux * l, z - uz * l, x + ux * r, z + uz * r])
  }
  for (const x of [-8, 11, -24, 26, -15, 7, 32, -36]) walk(x, 0.4 + random() * 0.89, 1, 0)
  for (let k = 0; k < 600 && walks.length < 32; k++) {
    const road = roads[Math.floor(random() * roads.length)]
    const [x, z] = road[Math.floor(random() * road.length)]
    if (inTown(x, z) < 0 || z > 18 + depth * (0.18 + (0.82 * walks.length) / 32)) continue
    const vertical = road[0][1] === 0
    walk(x, z, vertical ? 0 : 1, vertical ? 1 : 0)
  }
  // Make sure each counter has foot traffic, even in sparse districts.
  // Shoppers arrive from the lane, then return with their parcels.
  for (const q of stops.slice(0, 3)) {
    for (const sign of [1, -1]) {
      const x = q.x + (sign === 1 ? 3.55 : -2.32)
      if (
        walks.some(
          ([ax, az, bx, bz]) =>
            Math.abs(ax - x) < 1.23 && ax === bx && Math.max(az, bz) > q.z - 4 && Math.min(az, bz) < q.z + 1,
        )
      )
        continue
      const to = q.z + (sign === 1 ? 1.32 : 0.72)
      let from = to
      while (from > q.z - 7 && free(x, from - 0.4)) from -= 0.4
      if (free(x, to) && to - from > 5) walks.push([x, from, x, to, sign])
    }
  }
  // Street sellers take ground beside the counters that nobody walks across.
  const pitches = []
  const crossed = (x, z) =>
    walks.some(([ax, az, bx, bz]) => {
      const l = (bx - ax) ** 2 + (bz - az) ** 2
      const t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l))
      return hypot(ax + t * (bx - ax) - x, az + t * (bz - az) - z) < 2.3
    })
  for (const q of stops.slice(0, 3))
    for (const [dx, dz] of [
      [-7.4, 1.2],
      [7.6, 1.6],
      [-7, -4.6],
      [7.2, -4.4],
      [-10.4, 3],
      [10.6, 2.6],
      [-8.6, 6.4],
      [8.8, 6.6],
      [0, -8.4],
    ]) {
      if (pitches.filter((v) => v.n === q.n).length === 2) break
      const x = q.x + dx,
        z = q.z + dz
      if (abs(x) < 4.2 || z < 2 || distance(x, z) < 4 || crossed(x, z)) continue
      if (pitches.some((v) => hypot(v.x - x, v.z - z) < 6)) continue
      if (![-1.9, 0, 1.9].every((u) => [-1.5, 0, 1.5].every((v) => free(x + u, z + v)))) continue
      pitches.push({ n: q.n, x, z, turn: dz < -2 ? PI : 0, w: 2.7, d: 1.4 })
    }
  const out = {
    i,
    p,
    width,
    depth,
    blocks,
    roads,
    water,
    bridges,
    strandGoods,
    pitches,
    features,
    sights,
    stops,
    edge,
    distance,
    free,
    veils,
    veiled,
    strand,
    trees: vegetation,
    riverShift,
    inTown,
    walks,
  }
  cache.set(i, townLife(out))
  // Doors and neighbours were chosen on the open street. Give way to them.
  out.pitches = pitches.filter((q) =>
    out.places.every((v) => hypot(v.x - q.x, v.z - q.z) > (v.kind === 'walker' ? 6.4 : 5)),
  )
  // The town was laid out round the landed cargo. From here on it can be moved,
  // so only those who choose a way or a place to stand still go round it.
  for (let k = goods.length - 1; k >= 0; k--) if (goods[k].loose) goods.splice(k, 1)
  // Of a street seller's pitch only the shade is fixed.
  for (const q of out.pitches)
    for (const [x, z] of [
      [0, 0.6],
      ...([3, 5, 6, 7].includes(i)
        ? [
            [-1.6, -1],
            [1.6, -1],
            [-1.5, 1.4],
          ]
        : []),
    ])
      goods.push(
        box(q.x + x * cos(q.turn) + z * sin(q.turn), q.z - x * sin(q.turn) + z * cos(q.turn), 0.1, 0.1),
      )
  out.open = roundWares(out)
  return out
}
// Free ground with nothing set down on it.
function roundWares(plan) {
  const list = waresOf(plan)
  return (x, z) =>
    plan.free(x, z) && !list.some((q) => hypot(q.x - x, q.z - z) < shapes[q.kind].r * (q.k ?? 1) + 0.38)
}
export function spotAt(i, x, z, country, t = 0) {
  const plan = portPlan(i, country)
  return (
    plan.stops.find((q) => Math.hypot(q.x - x, q.z - z) < (q.n === 4 ? 5.5 : 3.9)) ??
    plan.places.find((q) => {
      const v = q.kind === 'walker' ? walkPosition(q, t) : q
      if (Math.hypot(v.x - x, v.z - z) > ({ pass: 3.7, cave: 4.5 }[q.kind] ?? 2.95)) return false
      return plan.free((x + v.x) / 2, (z + v.z) / 2)
    })
  )
}
