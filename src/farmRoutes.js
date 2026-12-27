import { roundup } from './herding.js'
import { dayPlanFor, localHour, clockTime, quayDay, suppliedFee } from './daily.js'
import { ports, site, trail, smooth } from './coasts.js'
import { portPlan } from './portPlan.js'
import { surfaceHeight } from './habitat.js'

const { hypot, atan2, sin, cos, PI, min, max } = Math

// The first three roads use coordinates along and across the inland trail.
// Elsewhere these bends lead from the town side of the pass to the open
// end of the market. Keep clear of the scales, shop doors and bridge posts.
const streets = [
  [
    [21, 0],
    [17, 2.7],
    [10.15, 2.8],
  ],
  [
    [19, 0],
    [14, 1.6],
    [10.25, 0.73],
  ],
  [
    [19, 0],
    [11, -4.04],
    [8, -4.17],
    [-2.55, -4.1],
  ],
  [
    [17, 1],
    [13, 2],
  ],
  [
    [-31, 1.95],
    [-20, 0],
    [-6, 0],
    [1, 3],
  ],
  [
    [9, 100],
    [1, 73],
    [0, 42],
    [1, 7],
  ],
  [
    [9, 79],
    [8, 57],
    [4, 19],
    [1, 7],
  ],
  [
    [43, 76],
    [12, 75],
    [12, 8],
  ],
  [
    [-41, 104],
    [-2, 102],
    [-2, 47],
    [1, 7],
  ],
  [
    [11, 85],
    [16, 70],
    [11, 26],
    [12, 14],
  ],
  [
    [35, 2],
    [23, 1],
    [15, 1],
  ],
  [
    [44, 80],
    [0, 80],
    [1, 7],
  ],
]
const paths = new WeakMap()
function path(points, country = false) {
  let length = 0
  const legs = []
  for (let j = 1; j < points.length; j++) {
    const { x, z } = points[j - 1],
      dx = points[j].x - x,
      dz = points[j].z - z
    const d = hypot(dx, dz)
    legs.push({ x, z, dx: dx / d, dz: dz / d, start: length, end: length + d })
    length += d
  }
  return { legs, length, country }
}
export function deliveryRoute(q) {
  if (paths.has(q)) return paths.get(q)
  const i = q.i
  let field, town
  if (i < 3) {
    const road = [q, site(i, 194, 6)]
    for (let u = 154; u >= 22; u -= 2) road.push(site(i, u, trail(i, u)))
    town = path([...road, ...streets[i].map(([u, v]) => site(i, u, v))])
  } else {
    const gate = (country) => portPlan(i, country).places.find((p) => p.kind === 'pass')
    const approach = [q]
    if (q.kind === 'well') approach.push({ x: -6, z: 11 })
    if (q.kind === 'falaj') approach.push({ x: -3, z: 12 })
    if (i === 7 && q.worker === 1) approach.push({ x: -12, z: 77 }, { x: 0, z: 45 })
    field = path([...approach, gate(true)], true)
    town = path([gate(false), ...streets[i].map(([x, z]) => ({ x, z })), { x: 11.47, z: 6.45 }])
  }
  const stall = point(town, town.length)
  const market = ports[q.i]?.market ?? { x: 7, z: 10 }
  stall.yaw = atan2(market.x - stall.x, market.z - stall.z)
  stall.y = surfaceHeight(q.i, stall.x, stall.z) + 0.012
  const lanes = { field, town, stall, length: (field?.length ?? 0) + town.length }
  paths.set(q, lanes)
  return lanes
}
function point(lane, d) {
  const leg = lane.legs.find((l) => d <= l.end) ?? lane.legs.at(-1)
  return { x: leg.x + (d - leg.start) * leg.dx, z: leg.z + (d - leg.start) * leg.dz }
}
function along(lane, d, dir) {
  const a = point(lane, d - dir * 0.46),
    b = point(lane, d + dir * 0.46)
  return { ...point(lane, d), yaw: atan2(b.x - a.x, b.z - a.z) }
}
function turn(from, to, f) {
  return from + atan2(sin(to - from), cos(to - from)) * f
}
function delivery(q, run, h) {
  const { field, town, length, stall } = deliveryRoute(q)
  const back = h >= run.leave,
    dir = back ? -1 : 1
  const stand = h >= run.arrive && !back
  const walk = back ? run.home - h : h - run.depart
  const duration = back ? run.home - run.leave : run.arrive - run.depart
  // Reserve time for the lift in the field, then use distance for every footfall.
  const distance = stand ? length : (length * max(0, walk - 0.03)) / (duration - 0.03)
  const lane = field && distance < field.length ? field : town
  const d = lane === field ? distance : distance - (field?.length ?? 0)
  const pos = along(lane, d, dir)
  const progress = stand ? (h - run.arrive) / (run.leave - run.arrive) : 0
  const corner = back ? 0 : stand ? 1 - smooth(0.92, 1, progress) : 1 - smooth(0, 1.25, length - distance)
  const bearing = stand && progress > 0.92 ? pos.yaw + PI : pos.yaw
  const yaw = turn(q.yaw, turn(bearing, stall.yaw, corner), smooth(0, 0.035, walk))
  const pace = stand ? 0 : smooth(0, 0.46, min(distance, length - distance))
  return {
    ...pos,
    yaw,
    run,
    stall,
    lane,
    d,
    dir,
    progress,
    pace,
    phase: ((back ? length - distance : distance) * PI) / 0.469,
    country: lane.country,
    mode: stand ? 'market' : back ? 'return' : 'outbound',
    lift: smooth(0, 0.03, walk),
  }
}

// A circuit of the pasture with stops for browsing. Followers use earlier
// points of the same circuit, so they file around a bend one after another.
function pasture(q, a) {
  const side = Math.sign(q.herd.x - q.x)
  return {
    x: q.x + side * 3.15 * (1 - cos(a)),
    z: q.z + 3.02 * sin(a),
    yaw: atan2(side * 3.15 * sin(a), 3.02 * cos(a)),
  }
}
function graze(q, h, start) {
  const lap = (h - start) % 0.83
  const u = min(1, lap / 0.65)
  const a = 2 * PI * u
  const pos = pasture(q, a)
  const pace = smooth(0, 0.026, min(lap, 0.65 - lap))
  return {
    ...pos,
    yaw: turn(q.yaw, pos.yaw, smooth(0, 0.04, min(lap, 0.65 - lap))),
    country: q.i >= 3,
    pace,
    phase: (a * 3.09 * PI) / 0.469,
    mode: 'graze',
    a,
  }
}

export function follower(q, p, n) {
  if (p.mode === 'work') return
  const gap = 1.48 + 0.77 * n
  let target
  if (p.lane) {
    // Turn at the same place as the shepherd, a few paces later.
    const edge = p.lane.length
    const d = p.dir < 0 && !p.country ? min(p.d + gap, 2 * edge - p.d - gap) : p.d - p.dir * gap
    const dir = p.dir < 0 && !p.country && p.d + gap > edge ? 1 : p.dir
    target = along(p.lane, d, dir)
  } else target = pasture(q, p.a - gap / 3.09)
  const side =
    (n % 2 ? -1 : 1) *
    (0.39 + 0.12 * (n % 3)) *
    (p.lane && p.dir < 0 && !p.country && p.d + gap <= p.lane.length ? -1 : 1)
  target.x += cos(target.yaw) * side
  target.z -= sin(target.yaw) * side
  target.blend = p.lane
    ? smooth(0, 3.5, p.lane.country || q.i < 3 ? p.d : 4)
    : smooth(0, 1.2, min(p.a, 2 * PI - p.a))
  return target
}

// Do not mutate the householder. The same identity is used for Watch, scene
// culling and saved-game re-entry, including either side of a map transition.
export function fieldPosition(q, s, scheduled = false) {
  if (q.herd && !scheduled) {
    const p = roundup(q, s)
    if (p) return p
  }
  const h = localHour(s) + 1e-8
  const run = dayPlanFor(s, q.i).runs[q.worker]
  const a = s.spill
  if (!scheduled && a && a.port === q.i && a.worker === q.worker && a.day === Math.floor(s.ship.day))
    return {
      x: a.x,
      y: a.y,
      z: a.z,
      yaw: a.yaw,
      phase: a.phase,
      pace: a.pace,
      country: a.country,
      mode: 'spilled',
      spill: a,
      run,
    }
  let p
  if (run && h >= run.depart && h < run.home) p = delivery(q, run, h)
  else if (h < 5.5 || h >= 19.5) return
  else if (q.herd && h >= (run?.home ?? 8.15) + 0.05) p = graze(q, h, (run?.home ?? 8.15) + 0.05)
  else return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, mode: 'work', pace: 0, phase: 0, country: q.i >= 3 }
  p.y = surfaceHeight(q.i, p.x, p.z, p.country) + 0.012
  return p
}
export function fieldAction(q, s) {
  const p = fieldPosition(q, s)
  if (p?.mode === 'roundup')
    return {
      task: 'gather the flock',
      detail: 'Give the animals room and guide them back towards ' + q.name + '.',
    }
  if (p?.spill)
    return {
      task: 'recover the load',
      detail: p.spill.recovered + ' of ' + p.spill.count + ' recovered. Step back to lend a hand.',
    }
  if (!p?.run)
    return p?.mode === 'graze'
      ? {
          task: 'lead the flock',
          detail: 'The animals follow the crook from one patch of grass to the next.',
        }
      : q
  const { produce, goods } = p.run
  if (p.run.loss === 2 && p.mode !== 'return')
    return {
      task: 'walk to market',
      detail: q.name + ' lost the load on the road. Nothing from this trip will reach the stalls.',
    }
  if (p.mode === 'return')
    return {
      task: 'head home',
      detail:
        q.name +
        (p.run.loss
          ? ' is on the way home after a loss on the road.'
          : ' has delivered the ' + produce + ' and is on the way back from market.'),
    }
  if (p.mode === 'market') {
    const day = quayDay(s, q.i)
    const stock =
      day.name + ' · ' + day.stock + ' left' + (day.stock ? ' at ' + day.price + ' silver each.' : '.')
    const food = day.provisions
      ? 'The yard can refill the ship and mend the hull for ' + suppliedFee + ' silver.'
      : 'The shipyard has used the last basket.'
    return {
      task: 'deliver ' + produce,
      detail: q.name + ' brought ' + produce + '. ' + (goods ? stock : food),
    }
  }
  return {
    task: (q.herd ? 'lead the ' : 'carry ') + produce + ' to market',
    detail:
      q.name +
      ' is taking ' +
      produce +
      ' to the ' +
      (goods ? 'merchant’s warehouse' : 'provisioners by the quay') +
      ' by ' +
      clockTime(p.run.arrive) +
      '.',
  }
}
