// How often the rare things of a passage happen: the lucky ones, a great storm
// and a reef in the dark. The same voyage always meets the same things, so a
// reload changes nothing.
import { rng } from './world.js'
import { roll, hands } from './company.js'
import { lane } from './seaLanes.js'
import { wildIslands } from './islands.js'
const { cos, floor, hypot, max, min, PI } = Math

export const luck = (s, q, what) => rng(roll(s, 'sea', s.ship.trade.legs, q.to, what))
export const damage = (s, n) => (s.ship.hull = max(1, s.ship.hull - n))

// The great storms come when one monsoon gives way to the other.
export function turning(s) {
  const at = (floor(s.ship.day) + s.seed) % 180
  return min(at, 180 - at) < 28
}
// The wild island nearest to a passage, and how many miles off the way it lies.
const nearest = new Map()
export function islandNear(q) {
  const key = min(q.from, q.to) + '-' + max(q.from, q.to)
  if (nearest.has(key)) return nearest.get(key)
  const { path } = lane(q.from, q.to)
  let best
  for (let k = 1; k < path.length; k++)
    for (let u = 0; u <= 1; u += 0.05) {
      const [x, y] = [0, 1].map((j) => path[k - 1][j] + (path[k][j] - path[k - 1][j]) * u)
      for (const isle of wildIslands) {
        const miles = 60 * hypot((x - isle.lon) * cos((isle.lat * PI) / 180), y - isle.lat)
        if (!best || miles < best.miles) best = { isle, miles }
      }
    }
  nearest.set(key, best)
  return best
}
export const byReefs = (q) => islandNear(q).miles < 300

// Every ship needs a rest from both. A lucky find grows likelier the longer
// there has been none.
const finds = ['amber', 'hulk', 'pilgrims']
const pilgrimPorts = [1, 2, 5, 6, 7]
export function fate(s, q) {
  const t = s.ship.trade,
    r = luck(s, q, 'fate'),
    [reef, storm, find, which] = [r(), r(), r(), r()]
  const calm = t.legs - (t.peril ?? 0) < 4
  if (!calm && byReefs(q) && q.sight?.grade !== 'true')
    if (reef < (q.fast ? 0.17 : 0.07) * (hands(s, 'pilot') ? 0.5 : 1)) return { night: 'reef' }
  if (!calm && !(q.fast && q.risk === 2))
    if (storm < (q.fast ? 0.11 : 0.04) * (turning(s) ? 2 : 1)) return { day: 'storm' }
  const since = t.legs - (t.find?.leg ?? -2)
  if (since < 3 || find > min(0.3, 0.05 * since)) return {}
  const open = finds.filter(
    (k) =>
      k !== t.find?.kind &&
      (k !== 'pilgrims' ||
        ([q.from, q.to].some((i) => pilgrimPorts.includes(i)) && s.ship.water - q.water >= 8)),
  )
  return { day: open[floor(which * open.length)] }
}
// What to say of the way before setting out. Null when there is nothing to fear,
// as on the first few voyages.
export function warning(s, q) {
  if (s.ship.trade.legs < 4) return null
  const list = [
    turning(s) && 'The monsoon is turning, which is when the great storms come.',
    byReefs(q) && `The way passes the reefs of ${islandNear(q).isle.name}.`,
  ].filter(Boolean)
  return list.length ? list.join(' ') : null
}
