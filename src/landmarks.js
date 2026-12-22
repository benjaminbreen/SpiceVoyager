// The landmarks of each port: where they stand, where a person can stop in
// front of one, and the marker for walking to one chosen on the map.
import { ports, landHeight, solid } from './coasts.js'
import { portPlan } from './portPlan.js'
import { postAt } from './habitat.js'
import { sitesOf } from './sights.js'
import { landmarks } from './velha.js'
import { caller } from './manners.js'
const { hypot, abs, max, cos, sin, PI, min } = Math

const lists = []
// Every landmark in a port, with a clear place to stand in front of it.
// Open ground a person could stand on.
export function clearAt(i) {
  const o = i < 3 ? ports[i] : { x: 0, z: 0 },
    plan = i >= 3 && portPlan(i)
  return (x, z) =>
    plan
      ? plan.free(x, z) && !postAt(i, false, x, z)
      : landHeight(i, x, z) > 0.7 &&
        !solid(i, ...(i === 0 ? [x - o.x, z - o.z] : i === 1 ? [o.x - x, z - o.z] : [o.z - z, x - o.x]))
}
export function sightsIn(i) {
  if (lists[i]) return lists[i]
  const o = i < 3 ? ports[i] : { x: 0, z: 0 }
  const raw =
    i === 1
      ? landmarks.map((p, n) => ({
          x: p.x,
          z: p.z,
          w: p.w ?? 8,
          d: p.d ?? 6,
          name: p.name,
          about: p.note,
          top: p.h,
          key: '1-' + n,
          goal: 'sight-1-' + n,
        }))
      : sitesOf(i).filter((q) => q.name && q.type !== 'townwall')
  const clear = clearAt(i)
  return (lists[i] = raw.flatMap((q) => {
    let best
    for (let j = 0; j < 40; j++) {
      const a = (j / 40) * PI * 2,
        r = hypot(q.w, q.d) / 2 + 1.6
      const x = max(-q.w / 2 - 2.4, min(q.w / 2 + 2.4, r * cos(a) * 1.3)),
        z = max(-q.d / 2 - 2.4, min(q.d / 2 + 2.4, r * sin(a) * 1.3))
      const X = o.x + q.x + x,
        Z = o.z + q.z + z
      if (![-0.6, 0, 0.6].every((u) => clear(X + u, Z) && clear(X, Z + u))) continue
      const d = hypot(X - o.x, Z - o.z)
      if (!best || d < best.d) best = { x: X, z: Z, d }
    }
    return best ? [{ ...q, X: o.x + q.x, Z: o.z + q.z, point: best }] : []
  }))
}
export function nearSight(s) {
  if (!s.openVoyage || s.port < 0 || s.country || s.room || s.below || s.trial || s.y > (s.port < 3 ? 30 : 3))
    return
  let near,
    d = 6.5
  for (const q of sightsIn(s.port)) {
    const gap = hypot(max(0, abs(s.x - q.X) - q.w / 2), max(0, abs(s.z - q.Z) - q.d / 2))
    if (gap < d) {
      near = q
      d = gap
    }
  }
  return near
}
// The marker for a friend who is calling, or for a landmark picked on the map.
export function placeMark(s) {
  if (s.port < 0 || s.country || s.room || s.below || s.trial) return
  if (s.goal === 'caller') {
    const q = caller(s)
    return q && { x: q.x, z: q.z, label: q.name + ' is calling you', goal: s.goal, point: q.spot }
  }
  if (!s.goal?.startsWith('sight-' + s.port + '-')) return
  const q = sightsIn(s.port).find((q) => q.goal === s.goal)
  return q && { x: q.point.x, z: q.point.z, label: q.name, goal: s.goal, point: q.point }
}
// Two people who know the place, a little to one side of where you stop.
const pairs = new Map()
export function idlers(i, q) {
  if (pairs.has(q.key)) return pairs.get(q.key)
  const free = clearAt(i)
  let best = null
  for (let n = 0; n < 32 && !best; n++) {
    const a = n * 2.4,
      r = 2.5 + (n % 4) * 0.6
    const x = q.point.x + r * Math.cos(a),
      z = q.point.z + r * Math.sin(a)
    const inside = abs(x - q.X) < q.w / 2 + 0.8 && abs(z - q.Z) < q.d / 2 + 0.8
    const pair = [
      { x: x - 0.62, z },
      { x: x + 0.62, z },
    ]
    if (!inside && pair.every((p) => free(p.x, p.z) && hypot(p.x - q.point.x, p.z - q.point.z) > 1.7))
      best = pair
  }
  pairs.set(q.key, best)
  return best
}
