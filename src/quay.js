import { allPorts as ports } from './coasts.js'
import { portPlan } from './portPlan.js'
import { roofStart, approach } from './parkour.js'

const berths = []
export function workBoat(i) {
  if (!berths[i]) {
    const p = ports[i],
      x = p.x - (i < 3 ? 3.96 : 4.55)
    let z = p.z + p.sign * 23.95
    // Aceh's channel bends sharply at the foot of the quay.
    if (i >= 3) {
      const sea = portPlan(i).distance
      while (Math.abs(z - p.z) < 36 && sea(x, z) > -2.27) z += p.sign * 0.5
    }
    berths[i] = { x, z }
  }
  return berths[i]
}
// Room a hull needs to pass the lighter: a launch, or a ship of the given half-width.
export const passing = (beam = 1.36) => beam + 0.5
export function hitsLighter(i, x, z, prevX, prevZ, room = passing()) {
  const b = workBoat(i)
  const gap = (u, v) => Math.hypot(u - b.x, Math.max(0, Math.abs(v - b.z) - 1.53))
  const d = gap(x, z)
  return d < room && d < gap(prevX, prevZ)
}

// Keep the middle lane clear, including for a return from an old save.
export function quayObstacle(s, x, z) {
  if (s.port < 0 || s.country || s.skiff || s.y > 2.3 || s.room) return false
  const p = ports[s.port]
  const overlap = (u, v) => {
    const cross = u - p.x,
      along = (v - p.z) * p.sign
    if (cross < -0.74 && cross > -3.37 && Math.abs(along - (s.port < 3 ? 12 : 9)) < 1.59) return 1
    if (Math.abs(cross - 1.114) < 0.56 && Math.abs(along - 14.09) < 1.08) return 2
    return 0
  }
  const hit = overlap(x, z)
  return hit !== 0 && hit !== overlap(s.x, s.z)
}

const cache = new Map()
const counters = ports.map((p, i) => ({
  x: p.x - 0.72,
  z: p.z + p.sign * (i < 3 ? 12 : 9),
  y: i < 3 ? 1.24 : 1.36,
}))
export const counterPlace = (i) => counters[i]
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function watchSeed(s, i = s.port) {
  const n = (s.seed ^ Math.imul(7919, i + 1) ^ Math.imul(104729, s.ship?.trade?.legs ?? 0)) >>> 0
  const mixed = Math.imul(n ^ (n >>> 12), 0x45d9f3b)
  return (mixed ^ (mixed >>> 16)) >>> 0
}

// The quay's fixed places. A ship returning on a later passage finds another ladder.
export function stations(s, i = s.port) {
  const pick = watchSeed(s, i) % 3
  const key = 3 * i + pick
  if (!cache.has(key)) {
    const p = ports[i],
      y = i < 3 ? 1.24 : 1.36
    const climb = roofStart(i, pick)
    const lip = approach(climb)
    cache.set(key, {
      clerk: counterPlace(i),
      boat: { x: p.x - 0.72, z: p.z + p.sign * 19.4, y },
      climb,
      lip,
      roof: lip.top,
    })
  }
  return cache.get(key)
}
// The ladder to the roofs.
export function wayUp(s) {
  if (s.port < 0 || s.room || s.country || s.skiff) return
  const { climb } = stations(s)
  if (s.y > climb.y + 1.2 || distance(s, climb) > 2) return
  return climb
}
