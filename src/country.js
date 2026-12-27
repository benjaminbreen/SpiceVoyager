import { holdingsFor, valleyRoad, farmObstacles } from './farmPlan.js'
import { foreign } from './gazetteer.js'
import { province, neighbour } from './neighbours.js'
import { mouthOf, nearMouth } from './mouths.js'
import { caveName } from './caves.js'
import { inCrag, intoCrag, outOfCrag } from './crag.js'
import { heaped } from './wares.js'
const { hypot, sin, cos, abs, min, max } = Math
const site = (i, id, x, z, house) => {
  const a = neighbour(i, id)
  return {
    id,
    x,
    z,
    house,
    label: a.mobile ? a.name : a.place,
    goal: 'door-' + a.key,
    kind: a.mobile ? 'walker' : 'house',
  }
}
export function gateOf(i, country, x, z) {
  const district = province(i)
  return {
    kind: 'pass',
    x,
    z,
    goal: country ? 'town' : 'country',
    label: country ? 'Return to ' + foreign(i).name : district.pass + ' · ' + district.name,
  }
}
// Select street-facing doors, never rear walls. Keep the arrival lane clear.
export function townLife(plan) {
  const { i, blocks, free, stops, roads } = plan
  const places = (plan.places = [])
  const away = (x, z, d = 9) => [...stops, ...places].every((q) => hypot(q.x - x, q.z - z) > d)
  for (const [idx, [tx, tz]] of [
    [-13, 12],
    [35, 34],
    [-20, 85],
  ].entries()) {
    const doors = blocks
      .map((b) => site(i, idx + 2, b.x, b.z + b.side * (b.d / 2 + 1.95), b))
      .filter(
        (q) =>
          away(q.x, q.z) &&
          [-1, 0, 1].every((dx) => [0, 1].every((d) => free(q.x + dx, q.z + q.house.side * d))),
      )
    places.push(closest(doors, tx, tz))
  }
  const paths = roads
    .flat()
    .map(([x, z]) => ({ x, z }))
    .filter(
      (q) =>
        q.z > 0 &&
        q.z < plan.depth - 3 &&
        [-1.7, 0, 1.7].every((d) => free(q.x + d, q.z) && free(q.x, q.z + d)),
    )
  const gate = closest(
    paths.filter((q) => away(q.x, q.z)),
    ...[
      [26, 4],
      [-40, 2],
      [24, 96],
      [12, 92],
      [62, 84],
      [-36, 120],
      [4, 103],
      [42, 6],
      [38, 126],
    ][i - 3],
  )
  places.push(gateOf(i, false, gate.x, gate.z))
  for (const [j, tx, tz] of [
    [7, -7, 1],
    [8, 13, 39],
  ]) {
    const q = closest(
      paths.filter((q) => away(q.x, q.z, 8) && [-3, 3].every((v) => free(q.x + v, q.z))),
      tx,
      tz,
    )
    places.push(site(i, j, q.x, q.z))
  }
  return plan
}
function closest(list, x, z) {
  const score = (q) => hypot(q.x - x, q.z - z)
  return list.reduce((a, b) => (score(a) < score(b) ? a : b))
}
export function walkPosition(q, t) {
  const phase = t * 0.53 + q.id
  return {
    x: q.x + 2.23 * sin(phase),
    z: q.z,
    speed: 0.64 * abs(cos(phase)),
    yaw: (Math.sign(cos(phase)) * Math.PI) / 2,
  }
}
export function markFor(s, plan) {
  const id = Number(s.goal?.split('-')[2])
  const needed =
    s.goal === 'country' ||
    s.goal === 'cave' ||
    (s.goal?.startsWith('door-' + s.port + '-') && neighbour(s.port, id)?.country)
  return (
    plan.places.find((q) => q.goal === s.goal) ??
    (plan.country || needed
      ? plan.places.find((q) => q.kind === 'pass')
      : (plan.stops.find((q) => q.goal === s.goal) ?? plan.stops[0]))
  )
}
export function countryPlan(i) {
  const p = foreign(i),
    width = 172,
    depth = 232
  let seed = 719 + i * 51
  const R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const blocks = [],
    places = [gateOf(i, true, 0, 0)],
    walks = [],
    trees = [],
    roads = [],
    plots = [],
    stones = []
  const dry = i === 5 || i === 6,
    ferry = [3, 4, 9, 10, 11].includes(i)
  const edge = (x) => (ferry ? -15 - 8 * sin(x * 0.05) - 0.025 * abs(x) : -305)
  // Far bank contains the river. Keep the two footpaths on the near side.
  const stream = (z) => {
    if (i === 4) return 51 + 13 * sin(z * 0.061 + 1.1) + z * 0.101
    if (i === 7) return 46 + 24 * cos(z * 0.024 + 0.84) + z * 0.071
    if (i === 9) return 41 + sin(z * 0.043) * 14 + sin(z * 0.092) * 5 + z * 0.132
    if (i === 10) return 45 + cos(0.066 * z + 1.6) * 10 + 9 * sin(z * 0.025) + 0.126 * z
    // A straight reach beside the cane fields outside Batavia.
    return 49 + z * 0.068
  }
  const far = (z) => {
    const bank = stream(z)
    if (i === 4) return bank + 29 + max(0, 78 - z) * 0.54 + 8 * sin(0.101 * z) + 6 * cos(0.042 * z)
    if (i === 7) return bank + 57 + 11 * sin(0.047 * z)
    if (i === 9) return bank + 24 + max(0, 68 - z) * 0.46 + 7 * sin(0.063 * z)
    if (i === 10) return bank + 16 + 4 * sin(0.079 * z)
    return bank + 16
  }
  const river = [4, 7, 9, 10, 11].includes(i)
  // Leave a trodden approach to each landing between the reeds.
  const landings = river ? [31, 85, 158].map((z) => ({ x: stream(z), z })) : []
  const distance = (x, z) =>
    min(z - edge(x), river ? max(stream(z) - x, x - far(z)) : Infinity, 350 - z, 322 - abs(x))
  const bend = (z) => valleyRoad(i, z)
  const point = (z) => [bend(z), z]
  const box = (x, z, w, d) => ({ x, z, w, d })
  const contains = (q, x, z, d = 0) => abs(q.x - x) < q.w / 2 + d && abs(q.z - z) < q.d / 2 + d
  const road = (x, z, tx, tz) => {
    const line = []
    for (let k = 0; k <= 22; k++) {
      const f = k / 22
      line.push([x + (tx - x) * f + 2.1 * sin(f * Math.PI * 2), z + (tz - z) * f + 2 * sin(f * Math.PI)])
    }
    roads.push(line)
  }
  roads.push([[0, 0], ...Array.from({ length: 48 }, (_, k) => point(4 + k * 4.66))])
  const reach = [
    [-34, 49, 9, 143],
    [-64, 78, 7, 149],
    [27, 60, -73, 130],
    [-52, 59, 13, 139],
    [-47, 43, -72, 147],
    [34, 53, -53, 126],
    [-45, 75, 4, 158],
    [-63, 57, -2, 127],
    [4, 63, -76, 142],
  ][i - 3]
  for (const k of [0, 1]) {
    const x = reach[k * 2],
      z = reach[k * 2 + 1],
      b = { ...box(x, z, 11, 9), side: -1, floors: 1, type: 3, shade: 0.38 + 0.2 * k }
    blocks.push(b)
    const door = site(i, k + 5, x, z - 6.6, b)
    places.push(door)
    road(...point(z - 16), door.x, door.z)
    for (const side of [-1, 1]) {
      const sx = x + side * 14,
        sz = z + 13 + R() * 9
      if (distance(sx, sz) > 13 && abs(bend(sz) - sx) > 12)
        blocks.push({ ...box(sx, sz, 8, 7), side: -1, floors: 1, type: 1, shade: R() })
    }
  }
  const walker = site(i, 9, ...point(17))
  places.push(walker)
  const nearRoad = (x, z, w = 6) => roads.some((r) => r.some(([u, v]) => hypot(x - u, z - v) < w))
  const occupied = (x, z, r) =>
    blocks.some((b) => contains(b, x, z, r)) ||
    nearRoad(x, z, r + 3) ||
    places.some((q) => hypot(q.x - x, q.z - z) < r + 5)
  // Keep changes to farming from reshuffling the surrounding rock and scrub.
  const scatterSeed = seed
  holdingsFor(i, R, blocks, places, roads, distance, plots, bend, stream)
  seed = scatterSeed
  for (let k = 0; k < 800; k++) {
    const x = R() * 380 - 190,
      z = R() * 270 - 10
    if (distance(x, z) < 5 || occupied(x, z, 3) || plots.some((q) => contains(q, x, z, 1))) continue
    if (dry && (abs(x) > 63 || (i === 5 && R() > 0.21))) {
      if (
        (i === 6 || abs(x) > 85 || R() < 0.08) &&
        R() < 0.32 &&
        !occupied(x, z, 10) &&
        !plots.some((q) => contains(q, x, z, 9))
      )
        stones.push({
          ...box(x, z, 5 + R() * 10, 6 + R() * 8),
          h: 1 + R() * (i === 5 ? 4 : 2 + abs(x) * 0.032),
        })
    } else if (trees.every(([u, v]) => hypot(x - u, z - v) > 4.7)) trees.push([x, z, R()])
  }
  // Plant along watercourses and inside the garden enclosures.
  if (i === 6)
    for (const q of plots)
      if (q.crop === 'falaj')
        for (const u of [-1, 1])
          for (const v of [-1, 1]) trees.push([q.x + u * q.w * 0.355, q.z + v * q.d * 0.34, R() * 0.8])
  if (river)
    for (let k = 0; k < 300; k++) {
      const z = R() * 290
      trees.push([far(z) + 6 + R() * 77, z, R()])
    }
  // The cave, and a path to it from the nearest bend of the road. Nothing
  // grows against the rock or on the path.
  const cave = mouthOf(i),
    step = outOfCrag(cave, 0, 6),
    crosses = (a) =>
      Array.from({ length: 12 }, (_, k) => k / 12).some((f) =>
        blocks.some((b) => contains(b, a.x + (step.x - a.x) * f, a.z + (step.z - a.z) * f, 4)),
      ),
    from = closest(
      roads[0].map(([x, z]) => ({ x, z })).filter((q) => intoCrag(cave, q.x, q.z)[1] > 6 && !crosses(q)),
      step.x,
      step.z,
    )
  road(from.x, from.z, step.x, step.z)
  const way = roads.at(-1)
  way.push([cave.x, cave.z])
  const clear = (list, r) => {
    const kept = list.filter((q) => {
      const x = q.x ?? q[0],
        z = q.z ?? q[1],
        w = q.w ? hypot(q.w, q.d) / 2 : r
      return !nearMouth(cave, x, z, w) && !way.some(([u, v]) => hypot(x - u, z - v) < w + 1.6)
    })
    list.splice(0, list.length, ...kept)
  }
  clear(trees, 1)
  for (let j = trees.length - 1; j >= 0; j--) {
    const [x, z] = trees[j]
    if (landings.some((q) => hypot(x - q.x, z - q.z) < 9.6)) trees.splice(j, 1)
  }
  clear(plots)
  clear(stones)
  places.push({ kind: 'cave', x: cave.x, z: cave.z, goal: 'cave', label: caveName('port-' + i) })
  // The same collision lookup serves the player, camera and route finder.
  // Only index the near bank. The far bank is scenery.
  const cells = new Map()
  const code = (x, z) => Math.floor(x / 10) * 1024 + Math.floor(z / 10)
  function index(q, pad = 0) {
    const r = { x: q.x, z: q.z, w: q.w + 2 * pad, d: q.d + 2 * pad, radius: q.radius, pad }
    for (let u = Math.floor((r.x - r.w / 2) / 10); u <= Math.floor((r.x + r.w / 2) / 10); u++)
      for (let v = Math.floor((r.z - r.d / 2) / 10); v <= Math.floor((r.z + r.d / 2) / 10); v++) {
        const key = u * 1024 + v
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(r)
      }
  }
  for (const b of blocks) index(b, 0.44)
  for (const q of places) if (q.house && !heaped(i, q.id)) index(box(q.x - 5, q.z - 3, 3.3, 3.16))
  farmObstacles(i, plots, index)
  for (const q of stones) index(q, 0.22)
  for (const [x, z] of trees) if (!river || x < stream(z)) index({ ...box(x, z, 1.06, 1.06), radius: 0.52 })
  function free(x, z, walking = false) {
    if (z < -6 || z > depth || abs(x) >= width || (river && x >= stream(z)) || distance(x, z) <= 2.8)
      return false
    const list = cells.get(code(x, z))
    if (list)
      for (const q of list) {
        if (walking && q.radius) {
          if ((x - q.x) ** 2 + (z - q.z) ** 2 < q.radius ** 2) return false
        } else if (contains(q, x, z, walking && q.pad > 0.27 ? 0.27 - q.pad : 0)) return false
      }
    return !inCrag(cave, x, z)
  }
  for (let k = 0; k < 15; k++) {
    const z = 26 + k * 12
    const [x] = point(z)
    if (Array.from({ length: 12 }, (_, j) => free(x - 5 + j, z)).every(Boolean))
      walks.push([x - 5, z, x + 6, z])
  }
  return {
    i,
    p,
    river,
    landings,
    stream,
    far,
    country: true,
    width,
    depth,
    free,
    edge,
    distance,
    blocks,
    roads,
    features: [],
    bridges: [],
    water: [],
    walks,
    trees,
    places,
    plots,
    stones,
    cave,
    stops: [],
    inTown: () => -1,
  }
}
