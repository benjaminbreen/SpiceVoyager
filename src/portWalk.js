import { markFor } from './country.js'
import { placeMark } from './landmarks.js'
import { portPlan } from './portPlan.js'
import { bankObstacle } from './habitat.js'

// Walk a two-metre grid on the same surface used by collision detection.
// Expand from the shop as needed, so a detour only extends an existing search.
const { abs, round, hypot } = Math
// Open-sided stores stand beside the lanes. Walk around their posts.
const free = (plan, x, z) => plan.open(x, z) && !bankObstacle(plan.i, !!plan.country, x, z)
function clear(plan, a, b, starting = false, limit = Infinity) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const steps = Math.ceil(hypot(dx, dz) / 0.5)
  // A tight turn beside a slender trunk can cross its edge and come
  // back out within the first half metre. Check that stride more closely
  // on the player's path, without slowing the district grid search.
  if (starting && steps)
    for (let j = 1; j < 4; j++)
      if (!free(plan, a.x + (dx * j) / (4 * steps), a.z + (dz * j) / (4 * steps))) return false
  for (let j = 1; j <= Math.min(steps, limit); j++)
    if (!free(plan, a.x + (dx * j) / steps, a.z + (dz * j) / steps)) return false
  return true
}
function nearest(plan, p, starting = false) {
  const x = round(p.x / 2) * 2,
    z = round(p.z / 2) * 2
  let best,
    score = Infinity
  for (let u = x - 2; u <= x + 2; u += 2)
    for (let v = z - 2; v <= z + 2; v += 2) {
      const d = hypot(p.x - u, p.z - v)
      if (d < score && clear(plan, p, { x: u, z: v }, starting)) {
        best = { x: u, z: v }
        score = d
      }
    }
  return best
}
const code = (x, z) => x * 1024 + z
function field(plan, goal) {
  const first = nearest(plan, goal)
  if (!first) return () => null
  const seen = new Map([[code(first.x, first.z), first]])
  const queue = [first]
  let front = 0
  return (start) => {
    const key = code(start.x, start.z)
    while (!seen.has(key) && front < queue.length) {
      const prev = queue[front++]
      for (const dx of [-2, 0, 2])
        for (const dz of [-2, 0, 2]) {
          if (abs(dx) === abs(dz)) continue
          const x = prev.x + dx,
            z = prev.z + dz,
            id = code(x, z)
          if (seen.has(id)) continue
          if (!free(plan, x, z)) {
            seen.set(id, null)
            continue
          }
          if (!clear(plan, prev, { x, z })) continue
          const next = { x, z, prev }
          queue.push(next)
          seen.set(id, next)
        }
    }
    return seen.get(key)
  }
}
let active
export function streetRoute(s) {
  const plan = portPlan(s.port, s.country)
  const goal = placeMark(s)?.point ?? markFor(s, plan)
  if (active?.goal !== goal) active = { goal }
  if (
    active.last &&
    hypot(active.last.x - s.x, active.last.z - s.z) < 0.85 &&
    (active.path.length === 1 || hypot(active.path[0].x - s.x, active.path[0].z - s.z) > 1) &&
    // Momentum through a turn can carry us off the clear line before the
    // next route update. Check the first metre before reusing the path.
    clear(plan, s, active.path[0], true, 2)
  )
    return active.path
  active.last = { x: s.x, z: s.z }
  if (clear(plan, s, goal, true)) return (active.path = [goal])
  active.search ??= field(plan, goal)
  const at = nearest(plan, s, true)
  let cursor = at && active.search(at)
  if (!cursor) return (active.path = [goal])
  const path = []
  while (cursor) {
    path.push({ x: cursor.x, z: cursor.z })
    cursor = cursor.prev
  }
  // Aim at a visible bend in the street. Skip intermediate points on long straights.
  let n = 0
  for (let j = 1; j < Math.min(path.length, 19); j++) if (clear(plan, s, path[j], true)) n = j
  path.splice(0, n)
  path.push(goal)
  return (active.path = path)
}
