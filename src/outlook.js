// From the top of a landmark you can see the whole port. The first time up you
// look for something you know: your boat, the market or the next landmark.
import { sightsIn, clearAt } from './leads.js'
import { regard, vouch, visit } from './goodname.js'
import { allPorts as ports } from './coasts.js'
import { portPlan } from './portPlan.js'
import { bearing, wrap, towards } from './world.js'
const { hypot, abs, max, min } = Math

export const boatIn = (i) => {
  const p = ports[i]
  return i < 3
    ? { x: p.dock?.x ?? p.x, z: p.dock?.z ?? p.z + p.sign * p.r }
    : { x: 6.8, z: i === 8 ? -36 : -27.2 }
}
export function thingsFrom(s, q) {
  const i = s.port,
    r = regard(s)
  const stall = i < 3 ? ports[i].market : portPlan(i).stops[0]
  const list = [
    ...sightsIn(i)
      .filter((o) => o.key !== q.key)
      .map((o) => ({
        name: o.name,
        x: o.X,
        z: o.Z,
        y: o.top * 0.6,
        sight: true,
        fresh: !r.seen.includes(o.key),
      })),
    { name: 'your boat', x: boatIn(i).x, z: boatIn(i).z, y: 2, fresh: true },
    { name: 'the market awning', x: stall.x, z: stall.z, y: 3, fresh: true },
  ]
  return list
    .map((o) => ({ ...o, way: bearing({ x: q.X, z: q.Z }, o), gap: hypot(o.x - q.X, o.z - q.Z) }))
    .filter((o) => o.gap > 13 && o.gap < 170)
}
export const unseen = (s, key) =>
  !regard(s).seen.includes(key) || !visit(s)?.seals.some((q) => q.kind === 'sight')
// The view opens facing away from what you are looking for.
export function climbUp(s, q) {
  const list = thingsFrom(s, q),
    fresh = list.filter((o) => o.fresh)
  if (!list.length) return null
  const from = fresh.length ? fresh : list
  const target = from[(regard(s).seen.length + s.ship.trade.legs) % from.length]
  const side = (s.seed + q.key.length + regard(s).seen.length) % 2 ? 1 : -1
  // How far down you will have to look to see it.
  const dip = Math.atan2(max(10.5, q.top) - target.y, target.gap)
  return { target, dip, yaw: wrap(target.way + side * 2.1), pitch: 0.2, t: 0, held: 0, found: false }
}
export const reach = 0.11
export function tickOutlook(o, dt, turn = 0) {
  if (o.found) return false
  o.t += dt
  if (o.t > 0.9) o.yaw = wrap(o.yaw + turn * dt * 1.35)
  o.off = wrap(o.target.way - o.yaw)
  if (abs(o.off) < 0.6) o.pitch += (o.dip - o.pitch) * min(1, dt * 2.4)
  o.held = abs(o.off) < reach && o.t > 1 ? o.held + dt : max(0, o.held - dt * 2)
  return o.held > 0.5 ? (o.found = true) : false
}
// Ask twice and the answer gets plainer.
export const clue = (o) =>
  o.t < 7
    ? 'You face ' + towards(o.yaw) + '.'
    : 'You face ' +
      towards(o.yaw) +
      '. Look ' +
      towards(o.target.way) +
      ', ' +
      Math.round(o.target.gap) +
      ' paces off.'
// The seal belongs to the finding, not to the climb.
export function sighted(game, q) {
  const s = game.s,
    r = regard(s)
  if (!r.seen.includes(q.key)) r.seen.push(q.key)
  vouch(s, 'sight')
  if (s.goal === q.goal) s.goal = 'auto'
  game.emit('save')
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
