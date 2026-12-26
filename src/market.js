// What a good is worth, where and when, and how old the word of it is.
// Merchants and dealers in rare goods all reckon from here. A good is cheap
// where it comes from and dearer the farther it has sailed. It falls while the
// monsoon is bringing ships in with it, climbs while they cannot come, and
// drops with every lot landed.
import { goodInfo, valuables } from './goods.js'
import { entries } from './gazetteer.js'
import { lane } from './seaLanes.js'
const { min, floor, round, imul } = Math

// Where a good comes from, what it costs there, and who looks out for it.
const source = (k) => {
  const g = typeof k === 'number' ? goodInfo(k) : valuables[k]
  return { homes: g.homes ?? [g.home], cost: g.cost, outlets: g.outlets, id: g.id }
}
export const madeAt = (k, port) => source(k).homes.includes(port)

// The game year comprises two sailing seasons. Weight north/south travel as
// well as longitude on the African and Indian coasts.
export const southwest = (seed, day) => (floor(day) + seed) % 360 < 180
export function fairWind(seed, day, from, to) {
  const projection = entries[to].lon - entries[from].lon + 0.63 * (entries[to].lat - entries[from].lat)
  return southwest(seed, day) === projection > 0
}

function noise(...parts) {
  let n = 2166136261
  for (const p of parts) n = imul(n ^ p, 16777619)
  n = imul(n ^ (n >>> 15), 0x85ebca6b)
  n = imul(n ^ (n >>> 13), 0xc2b2ae35)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
// Demand wanders a little of its own accord, over weeks.
const spell = 20
function drift(seed, id, to, day) {
  const n = floor(day / spell),
    f = day / spell - n,
    at = (j) => 2 * noise(seed, id * 131 + to, j) - 1
  return at(n) + (at(n + 1) - at(n)) * f * f * (3 - 2 * f)
}
// The price in a port as a multiple of the price at the source.
export function markup(seed, k, to, day) {
  const { homes, outlets, id } = source(k)
  if (homes.includes(to)) return 1
  const from = homes.reduce((a, b) => (lane(a, to).miles <= lane(b, to).miles ? a : b)),
    { miles } = lane(from, to),
    far = min(1, miles / 5200) ** 0.6
  const value = outlets.includes(to) ? 1.18 + 1.02 * far : 0.76 + 0.86 * far
  const gone = ((floor(day) + seed) % 180) / 180,
    stock = fairWind(seed, day, from, to) ? 1 - 2 * gone : 2 * gone - 1
  return value * (1 + 0.2 * stock * min(1, miles / 1500)) * (1 + 0.2 * drift(seed, id, to, day))
}
// What each lot already landed takes off the next.
export const glut = (n) => [1, 0.8, 0.62, 0.5][min(3, n)]

// ── Word of prices ──
// Lots landed at a port that its buyers have not yet sold on, as { good: count }.
export function landedAt(s, port, day = s.ship.day) {
  const list = {}
  for (const [key, sales] of Object.entries(s.ship.trade.sales ?? {})) {
    const [i, k] = key.split('-').map(Number),
      n = i === port ? sales.filter((d) => d > day).length : 0
    if (n) list[k] = n
  }
  return list
}
// Keep the newest word of a port, and who brought it.
export function hear(s, port, day, by = '', landed = landedAt(s, port, day)) {
  const t = s.ship.trade,
    old = t.heard?.[port]
  if (old && old.day >= day) return false
  ;(t.heard ??= {})[port] = { day: floor(day), by, landed }
  return true
}
// In port the price is today's. Of anywhere else you know what you last heard.
export function lastWord(s, port) {
  if (s.port === port) return { day: s.ship.day, landed: landedAt(s, port), here: true }
  return s.ship.trade.heard?.[port] ?? { day: floor(s.ship.day) - 20, landed: {}, by: '' }
}
export const wordAge = (s, port) => floor(s.ship.day) - floor(lastWord(s, port).day)
export function heardAgo(s, port) {
  const n = wordAge(s, port)
  return n <= 0 ? 'today' : n === 1 ? 'heard yesterday' : 'heard ' + n + ' days ago'
}
// How long word takes to sail from one port to another.
export const wordTime = (from, to) => 3 + round(lane(from, to).miles / 110)
