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
  // Round the corners by the width of a shoulder. Match the two worktops
  // and the side bench in rooms.js, leaving the middle aisle open.
  const near = (cx, cz, w, d) =>
    Math.hypot(Math.max(0, Math.abs(x - cx) - w / 2), Math.max(0, Math.abs(z - cz) - d / 2)) < 0.29
  if (near(-2.86, -1.85, 2.57, 1.08) || near(3.42, -1.97, 2.18, 1.13)) return false
  if (z < -2.3 && (x < -1.32 || x > 2.07)) return false
  if (z < -2.61 && Math.abs(x) < 2.6) return false
  if (near(side * 3.96, 2.07, 1.91, 2.99)) return false

  return true
}
