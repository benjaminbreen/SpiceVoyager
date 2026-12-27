// What happens when a hull meets the shore. There is one rule for the ship and
// for every small boat: the faster she runs in the more it hurts, and rock hurts
// more than sand. She is thrown back, and it takes the crew a moment to get way
// on her again. Dampier's ship lay two hours on a rock in February 1687 and lost
// a great piece of her rudder (New Voyage, ch. 15).
import { ports, clamp } from './world.js'
import { portPlan } from './portPlan.js'
import { damagePlayer } from './shipping.js'
import { hullWear } from './skills.js'
import { waveHeight } from './tide.js'
import { puff } from './contact.js'

const { sin, cos, max, min, abs, ceil, hypot, exp } = Math
// free: the speed she can touch at and take no harm. weight: hull lost for each
// unit of speed above that. A sound ship at full sail stands about five rocks,
// or a dozen beaches.
export const grounds = {
  rock: { free: 2, weight: 1.6, said: 'Struck a rock', lost: 'Broke up on a rock' },
  sand: { free: 3.5, weight: 0.77, said: 'Ran onto the sand', lost: 'Broke up on the shore' },
}
// Hull braces and a careful hand with the lead save a ship. A boat is light,
// and strikes with less weight behind her.
export function blow(s, kind, speed, boat = !!s.skiff) {
  const { free, weight } = grounds[kind],
    kept = boat ? 0.75 : (s.ship.gear?.ribs ? 0.5 : 1) * hullWear(s)
  return speed <= free ? 0 : ceil((speed - free) * weight * kept)
}
// After a blow she is clear of the ground for a moment, however hard she is driven.
const CLEAR = 1.1
export const stunned = (g) => !!g.jar && g.s.time >= g.jar.at && g.s.time - g.jar.at < CLEAR

// (nx, nz) points from the ground to open water. `speed` is how fast she ran in.
// Where boatmen fend her off, at a landing, she stops and takes no harm.
export function strike(g, kind, nx, nz, speed, fended = false) {
  const s = g.s,
    { said, lost, free } = grounds[kind]
  if (speed <= (fended ? 7 : free) || stunned(g)) return false
  const hurt = fended ? 0 : blow(s, kind, speed),
    force = min(1, speed / 15) * (fended ? 0.4 : 1),
    // Which side of her the ground lies on, from -1 to 1.
    side = -(cos(s.heading) * nx + sin(s.heading) * nz)
  g.jar = { at: s.time, kind, force, side, hurt, nx, nz }
  g.emit('aground', { kind, force, pan: 0.6 * side })
  g.boost = 0
  if (!hurt) return true
  const reach = s.skiff ? 1.2 : 2.4,
    x = s.x - nx * reach,
    z = s.z - nz * reach,
    y = waveHeight(x, z, s.time, 0)
  g.splashes.push({ x, z, y, t: s.time, a: s.heading, port: s.port, vx: nx * 2, vz: nz * 2, power: 0.5 + 1.6 * force, kind: 'strike', side: 0 }) // prettier-ignore
  if (g.splashes.length > 8) g.splashes.shift()
  // Splinters from a rock, and churned sand from a beach.
  for (const k of [-1, 0, 1])
    puff(g, { x: x - nz * k * 0.9, y: 0.35 + 0.2 * k * k, z: z + nx * k * 0.9 }, kind === 'rock' ? 'wood' : 'dust', nx, nz, force) // prettier-ignore
  damagePlayer(g, hurt, lost, true)
  if (!s.life.wreck) g.notice(said + ' · hull ' + ceil((s.skiff ?? s.ship).hull))
  return true
}
// A ship under sail has been stopped by the ground. (vx, vz) is how she was
// moving. A square blow throws her back. A glancing one takes some way off her.
export function fetchUp(g, kind, nx, nz, vx, vz, dt, fended) {
  const s = g.s,
    head = (sin(s.heading) * nx - cos(s.heading) * nz) * (g.speed < 0 ? 1 : -1),
    square = clamp(head, 0, 1)
  if (strike(g, kind, nx, nz, -(vx * nx + vz * nz), fended)) {
    g.speed *= 1 - 1.34 * square
    g.rudder += 1.9 * square * -Math.sign(g.jar.side || 1)
  } else if (!stunned(g)) g.speed *= (1 - square * square) ** (dt * 60)
}
// She rocks from the blow and comes upright again.
export function rocked(g) {
  const j = g.jar
  if (!j) return 0
  const t = g.s.time - j.at
  return t < 0 || t > 2 ? 0 : j.force * exp(-2.7 * t) * sin(8.4 * t) * 0.2 * (j.side < 0 ? 1 : -1)
}
// How much of the sail's drive she has back since the blow, from 0 to 1.
export const recovered = (g) => (stunned(g) ? max(0, (g.s.time - g.jar.at) / CLEAR - 0.25) : 1)

// Boatmen meet a ship at a port's own landing, and fend her off the piles.
export function atLanding(s, i) {
  const q = i >= 3 ? { x: 0, z: -22 } : ports[i].dock
  return hypot(s.x - q.x, s.z - q.z) < 16
}
// The side of the land that faces the water at a point near a port's shore.
export function seawardOf(i, x, z) {
  const { distance } = portPlan(i),
    a = distance(x + 0.5, z) - distance(x - 0.5, z),
    b = distance(x, z + 0.5) - distance(x, z - 0.5),
    n = hypot(a, b)
  return n > 1e-4 ? [-a / n, -b / n] : [0, -1]
}
