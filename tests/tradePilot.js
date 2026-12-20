import { ports, dist, bearing, target, clamp, wrap } from '../src/world.js'
import { regionOf } from '../src/coasts.js'
import { gate, approachMark, offshore } from '../src/trade.js'
export function steer(s, p) {
  const a = wrap(bearing(s, p) - s.heading)
  return { x: clamp(a * 4.1, -1, 1), z: Math.abs(a) < 0.58 ? 1 : 0 }
}
export function walkTo(s, p) {
  const a = bearing(s, p) - s.yaw
  return { x: Math.sin(a), z: Math.cos(a) }
}
export function runPilot(g, leg) {
  const s = g.s,
    i = regionOf(s),
    p = ports[i]
  if (s.port >= 0) {
    if (leg === 'out') {
      if (g.action?.[1] === 'sail') return 'board'
      if (Math.abs(s.x - p.x) > 1 && Math.abs(s.z - p.z) < 9) return walkTo(s, { x: p.x, z: p.z })
      return walkTo(s, p.dock)
    }
    if (g.action?.[1] === 'market') return 'trade'
    if (Math.abs(s.z - p.z) > 6) return walkTo(s, p)
    return walkTo(s, p.market)
  }
  if (leg === 'out') {
    if (offshore(s)) return 'passage'
    return steer(s, gate(i))
  }
  const approach = s.ship.trade.approach
  if (g.action?.[1] === 'land' && dist(s, p.dock) < 2.9) return 'land'
  return steer(s, approachMark(approach) ?? p.dock)
}
