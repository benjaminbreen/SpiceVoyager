import { household } from './neighbours.js'
// The people are in neighbours.js. This file is the room they are met in.
export const resident = (s) => {
  const a = household(s)
  return [a.place, a.name, a.line, a.object, a.detail]
}
export const address = (p, i) => p + '-' + i
export const desk = { x: -2.65, z: -1.7 },
  shelf = { x: 3.25, z: -1.75 },
  threshold = { x: 0, z: 3.45 }
export function indoors(r) {
  if (Math.hypot(r.x - desk.x, r.z - desk.z) < 2.15) return 'host'
  if (Math.hypot(r.x - shelf.x, r.z - shelf.z) < 1.87) return 'shelf'
  if (Math.hypot(r.x, r.z - threshold.z) < 1.37) return 'exit'
}
export function freeSpace(x, z, side) {
  if (Math.abs(x) > 4.45 || z < -3.12 || z > 3.72) return false
  if (z < -0.98 && (x < -1.17 || x > 2.25)) return false
  if (z < -2.61 && Math.abs(x) < 2.6) return false
  if (x * side > 2.82 && z > 0.48) return false

  return true
}
