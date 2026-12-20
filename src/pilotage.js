import { bank, ports } from './coasts.js'
// Soundings are sampled once per chart. Keep the intended course clear of the
// reef's collision radius even when a heavy boat slides through a turn.
const charts = [],
  plans = new WeakMap(),
  step = 6,
  w = 171,
  h = 127
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function chart(i, reefs) {
  const p = ports[i],
    x0 = p.x - 510,
    z0 = p.z - 378
  function safe(x, z, margin) {
    return bank(i, x, z) < -margin && !reefs.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + margin)
  }
  const points = Array.from({ length: w * h }, (_, k) => {
    const x = x0 + (k % w) * step,
      z = z0 + Math.floor(k / w) * step
    if (safe(x, z, 5)) return { x, z, k }
  })
  const edges = [1, -1, w, -w, w + 1, w - 1, 1 - w, -1 - w]
  function line(a, b) {
    const n = Math.ceil(distance(a, b) / 2)
    for (let j = 1; j < n; j++)
      if (!safe(a.x + ((b.x - a.x) * j) / n, a.z + ((b.z - a.z) * j) / n, Math.min(3.8, j * 0.7 + 1.6)))
        return false
    return true
  }
  function course(s, dest) {
    let first,
      near = Infinity
    for (const a of points)
      if (a) {
        const d = distance(a, s)
        if (d < near) {
          near = d
          first = a
        }
      }
    const prev = new Int32Array(points.length).fill(-1)
    const queue = [first]
    prev[first.k] = first.k
    let end = first,
      best = distance(first, dest)
    for (let j = 0; j < queue.length; j++) {
      const a = queue[j]
      const r = distance(a, dest)
      if (r < best) {
        end = a
        best = r
      }
      if (best < 3) break
      for (const offset of edges) {
        const k = a.k + offset,
          b = points[k]
        if (!b || prev[k] !== -1 || Math.abs(b.x - a.x) > step) continue
        prev[k] = a.k
        queue.push(b)
      }
    }
    const path = []
    while (end !== first) {
      path.push(end)
      end = points[prev[end.k]]
    }
    if (distance(s, first) > 4) path.push(first)
    const route = []
    let pos = s
    for (let k = path.length - 1; k >= 0; ) {
      let j = 0
      while (j < k && !line(pos, path[j])) j++
      pos = path[j]
      route.push(pos)
      k = j - 1
    }

    return route
  }
  return { course, line }
}
export function fairway(s, i, dest, reefs) {
  if (i === 2) return dest
  const owner = s.ship.trade,
    c = (charts[i] ??= chart(i, reefs))
  let plan = plans.get(owner)
  if (!plan || distance(plan.dest, dest) > 1 || distance(s, plan) > 32) {
    plan = { x: s.x, z: s.z, dest, path: c.course(s, dest) }

    plans.set(owner, plan)
  }
  while (plan.path.length && distance(plan.path[0], s) < 4.3) plan.path.shift()
  return plan.path.length ? { ...dest, ...plan.path[0] } : dest
}
