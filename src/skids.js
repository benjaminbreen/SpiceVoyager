import { rng } from './chance.js'
import { dayPlan } from './daily.js'
import { shoreDay } from './daylight.js'
import { surfaceHeight } from './habitat.js'
import { loose } from './looseCargo.js'
import { shapes } from './rigid.js'
import { site } from './coasts.js'
import { weather } from './squalls.js'
import { bearing, dist } from './world.js'

const { sin, cos, hypot, abs, max, min, floor, round } = Math
const sites = [
  [9.68, -5.83, -0.075, 'keg'],
  [8.02, -6.15, -0.006, 'barrel'],
  [9.12, -9.01, 1.57, 'keg'],
  [9.64, -4.14, -0.21, 'melon'],
  [3.19, -3.44, 0.163, 'barrel'],
  [10.14, -3.47, 0.081, 'keg'],
  [7.76, -3.11, -0.316, 'keg'],
  [8.77, -3.75, -0.147, 'barrel'],
  [-3.18, -4.5, -0.112, 'barrel'],
  [-5.32, -1.66, 0.34, 'melon'],
  [10.61, -3.95, 0.155, 'keg'],
  [6.47, -1.35, -0.111, 'barrel'],
]
const cache = []
export function skidSite(i) {
  if (cache[i]) return cache[i]
  const [u, v, yaw, kind] = sites[i],
    { x, z } = i < 3 ? site(i, u, v) : { x: u, z: v }
  const dx = sin(yaw),
    dz = cos(yaw),
    length = 3.18
  const y = surfaceHeight(i, x, z),
    toe = surfaceHeight(i, x + length * dx, z + length * dz)
  const top = y + 1.26,
    slope = (top - toe) / length
  return (cache[i] = { i, x, y, z, dx, dz, yaw, kind, length, top, slope })
}

// Only the current skid load rests on the paired timbers. Its ground plane
// is sampled by the same rigid solver as a dropped or pushed cask.
export function skidTop(i, x, z) {
  const p = skidSite(i),
    a = x - p.x,
    b = z - p.z
  if (abs(a) > 4 || abs(b) > 4) return -Infinity
  const d = a * p.dx + b * p.dz
  if (d < -0.61 || d > p.length || abs(a * p.dz - b * p.dx) > 0.63) return -Infinity
  return p.top - p.slope * d
}
export function skidHeight(ramp, x, z) {
  const i = ramp - 1
  return max(surfaceHeight(i, x, z), skidTop(i, x, z))
}

// The loading crew keep to the published delivery hour, even if a flock
// runs late. Reuse the same watch between the simulation and the renderer.
const period = 73,
  schedules = []
export function skidWatch(s, i) {
  const day = floor(s.ship.day)
  const clock = (s.ship.day - day) * shoreDay
  const runs = dayPlan(i).runs
  const anchor = ((runs.find((r) => r.cargo === 'goat') || runs[0]).arrive - 8) * (shoreDay / 24) - 6.1
  const watch = round((clock - anchor) / period)
  const last = schedules[i]
  if (last?.seed === s.seed && last.day === day && last.watch === watch) return last.job
  const entry = (schedules[i] = { seed: s.seed, day, watch })
  const R = rng((s.seed ^ Math.imul(i + 1, 41971) ^ Math.imul(day, 137813) ^ Math.imul(watch, 51671)) >>> 0)
  const offset = (R() - 0.5) * 4
  const speed = 0.78 + R() * 0.92
  const angle = (R() - 0.5) * 0.115
  // Some loads take longer to prepare. Most leave close to the hour,
  // others miss the passing traffic entirely.
  const release = anchor + period * watch + offset + round((R() + R() - 1) * 9)
  if (release < 0 || release > 418) return
  return (entry.job = {
    id: 'skid.' + i + '.' + day + '.' + watch,
    at: day + release / shoreDay,
    speed,
    angle,
  })
}

function stageLoad(items, s, p, job) {
  const { kind, x, z, yaw, top, slope, i } = p
  const { r } = shapes[kind]
  const id = job.id
  const o = {
    kind,
    x,
    z,
    y: top + r * hypot(1, slope),
    axis: yaw,
    country: false,
    source: 'skid',
    ramp: i + 1,
    skid: id,
    at: job.at,
    waiting: true,
    sleep: true,
    vx: 0,
    vy: 0,
    vz: 0,
    cause: { id, player: false, until: s.time + 16 },
  }
  if (kind === 'melon') o.c = i === 3 ? '#71914b' : '#e48634'
  items.push(o)
  ;(s.skids ??= {})[i] = { id, index: items.length - 1 }
  return o
}

function release(g, p, o, job) {
  delete o.waiting
  const s = g.s
  if (o.held || !o.sleep || hypot(o.x - p.x, o.z - p.z) > 0.2) return
  // A passing squall can shift the initial shove across the slats.
  const air = weather({ ...s, x: p.x, z: p.z })
  const yaw = p.yaw + job.angle + air.front * 0.067 * sin(air.angle + p.yaw)
  const v = job.speed * (1 + 0.18 * air.front),
    r = shapes[o.kind].r
  o.vx = v * sin(yaw)
  o.vz = v * cos(yaw)
  o.vy = -v * p.slope
  const speed = (v * hypot(1, p.slope)) / r
  o.w = [speed * p.dz, 0, -speed * p.dx]
  o.sleep = false
  o.cause = { id: job.id, player: false, until: s.time + 16 }
  g.emit('thud', { kind: 'cask', force: 1, pan: sin(bearing(s, p) - s.yaw), distance: dist(s, p) })
}

export function skidTick(g, dt) {
  const s = g.s,
    i = s.port
  if (
    i < 0 ||
    s.room ||
    s.country ||
    s.wild ||
    s.skiff ||
    s.life.over ||
    s.life.wreck ||
    s.ship.trade.crossing ||
    g.fight
  )
    return
  const p = skidSite(i)
  const items = s.waters?.i === i ? s.waters.loose : null
  const record = s.skids?.[i]
  let o
  if (record?.index >= 0 && items) {
    // A swept-up spill can move a cask in the district's cargo array.
    if (items[record.index]?.skid !== record.id) record.index = items.findIndex((q) => q.skid === record.id)
    o = items[record.index]
  }
  if (o) {
    if (o.held) {
      o.at = s.ship.day
      delete o.waiting
      delete o.ramp
      return
    }
    if (o.waiting && (!o.sleep || o.cause?.player)) delete o.waiting
    const age = (s.ship.day - o.at) * shoreDay
    if (o.gone || age > 31 || (age > 18 && o.sleep) || (o.waiting && age > 0.35)) {
      // Heap.step removes the corresponding rigid body on this frame.
      items.splice(record.index, 1)
      record.index = -1
      o = null
    } else if (!o.waiting) return !o.sleep && age < 4.5 && dist(s, o) < 22
  }
  if (hypot(s.x - p.x, s.z - p.z) > 38) return
  const job = skidWatch(s, i)
  if (!job) return
  const age = (s.ship.day - job.at) * shoreDay
  if (age < -16 || age > min(0.35, max(0.13, dt * 5))) return
  if (!o) {
    if (job.id === record?.id || dist(s, p) < shapes[p.kind].r + 0.35) return
    o = stageLoad(loose(s), s, p, job)
  }
  if (age >= 0) release(g, p, o, job)
  return age > -0.6 && dist(s, p) < 22
}
