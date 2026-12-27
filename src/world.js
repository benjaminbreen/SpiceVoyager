import { rng } from './chance.js'
import { travelers } from './travelers.js'
import { placeMark } from './landmarks.js'
import { navigation, gate } from './trade.js'
import { regionOf } from './coasts.js'
import { mouthOf } from './mouths.js'
import { caveName } from './caves.js'
import { outpost, trunk } from './field.js'
import { ports, landHeight, solid, inland } from './coasts.js'
import { neighbour } from './neighbours.js'
import { weather } from './squalls.js'
export const TAU = Math.PI * 2,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const pt = (x, z) => ({ x, z }),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export { rng }
// What a traveler is called in passing: a surname, for a man known by one.
export const shortName = (p) => p.short ?? p.name.split(' ')[0]
export const people = [
  {
    name: 'Kit Ward',
    role: 'The sailor',
    origin: 'England',
    coat: '#285581',
    sash: '#de5634',
    skin: '#d68b57',
    hair: '#582a20',
    tool: 'boathook',
    perk: 'Hooks slipping lines at the quay and reaches twice as far for salvage',
    story: 'He escaped captivity in Kandy. The Dutch at Mannar offered him food and water.',
  },
  {
    name: 'Dewi',
    role: 'The pilot',
    origin: 'Makassar  ·  Sulawesi',
    coat: '#b23330',
    sash: '#ffbd3c',
    skin: '#aa5c31',
    hair: '#211526',
    tool: 'paddle',
    perk: 'Rides longer gusts and keeps a crest streak through one near miss',
    story: 'A pilot from Makassar. Daud at the Aceh landing knows her from the river.',
  },
  {
    name: 'Inês da Costa',
    role: 'The apothecary',
    origin: 'Goa  ·  Portuguese India',
    coat: '#0c726d',
    sash: '#dd4990',
    skin: '#bb6b40',
    hair: '#301823',
    tool: 'pestle',
    perk: 'Tests a whole shelf of drugs at once, even when short of silver',
    story: 'An apothecary from Goa. Rosa will vouch for her on the Rua Direita.',
  },
  ...travelers,
]
export { ports } from './coasts.js'
// Bento, a Jesuit of the college, keeps to its garden in Goa.
export const priest = pt(-46, 950)
export const homes = [
  [
    [-11, 6.5, 6.6, 5.7, 1.15],
    [12.7, 8, 6.6, 5.5, -1.75],
    [15.1, -2.5, 6.1, 5.6, -1.4],
    [10.4, -11.8, 6, 5.1, -0.6],
    [-5.55, 14.2, 6.2, 5.1, 3],
    [5.55, 14.2, 6.2, 5.1, 3],
  ],
  [
    [-13.3, -3.6, 6.4, 5.6, 1.35],
    [-5, -10, 6.4, 5, 0],
    [3.7, -12, 6.5, 5.4, 0],
    [12.4, 4, 7, 5.3, -1.45],
    [-13.6, 7, 6.6, 5.6, 1.8],
  ],
  [
    [-12.4, 1.5, 6, 5.4, 1.6],
    [0.7, -5.4, 6.1, 5.4, 0.3],
    [11, 6, 6.4, 5.2, -1.8],
  ],
]
export function clearOfBuildings(i, x, z, pad = 0) {
  const p = ports[i]
  if (
    Math.hypot(x - p.market.x, z - p.market.z) < 3.3 + pad ||
    Math.hypot(x - p.tower.x, z - p.tower.z) < 3.4 + pad
  )
    return false
  return !homes[i].some(([a, b, w, d, r]) => {
    const dx = x - p.x - a,
      dz = z - p.z - b
    const u = Math.abs(dx * Math.cos(r) - dz * Math.sin(r)),
      v = dz * Math.cos(r) + dx * Math.sin(r)
    return (
      (u < w * 0.5 + pad + 0.8 && Math.abs(v) < d * 0.5 + pad + 0.8) ||
      (u < 1.42 + pad && v > 0 && v < d * 0.5 + 3.2 + pad)
    )
  })
}
export const doors = homes.map((row, p) =>
  row.map(([x, z, w, d, a], i) => ({
    x: ports[p].x + x + Math.sin(a) * (d / 2 + 0.64),
    z: ports[p].z + z + Math.cos(a) * (d / 2 + 0.64),
    a,
    id: i,
    title: neighbour(p, i).place,
    name: neighbour(p, i).name,
  })),
)
export function nearestDoor(s) {
  if (s.port < 0 || s.y > 2.6) return null
  return doors[s.port].reduce((a, b) => (dist(s, a) < dist(s, b) ? a : b))
}
export function floor(i, x, z) {
  if (i >= 3) return 1.36
  let p = ports[i],
    d = Math.hypot(x - p.x, z - p.z)
  if (Math.hypot(x - p.tower.x, z - p.tower.z) < 3.05) return 4.8
  if (Math.abs(x - p.x) < 1.65 && (z - p.z) * p.sign > 14 && (z - p.z) * p.sign <= p.r + 3) return 1.24
  return landHeight(i, x, z)
}
export function walkable(i, x, z, y) {
  let p = ports[i]
  if (
    landHeight(i, x, z) < 0.16 &&
    !(Math.abs(x - p.x) < 1.46 && (z - p.z) * p.sign > 0 && (z - p.z) * p.sign <= p.r + 2.5)
  )
    return false
  if (floor(i, x, z) > y + 0.39) return false
  if (solid(i, ...inland(i, x, z)) || trunk(i, x, z)) return false
  if (Math.abs(x - p.market.x) < 2.06 && Math.abs(z - p.market.z) < 0.86) return false
  return !homes[i].some(([a, b, w, h, t]) => {
    let u = x - a - p.x,
      v = z - b - p.z
    return (
      Math.abs(u * Math.cos(t) - v * Math.sin(t)) < w * 0.5 + 0.26 &&
      Math.abs(v * Math.cos(t) + u * Math.sin(t)) < h * 0.5 + 0.26
    )
  })
}
// A goods name inside a sentence. Places and peoples keep their capitals.
const proper =
  /^(Gulf|Mannar|Goa|Thatta|Kirimba|Martaban|Mocha|Muscat|Broach|Gujarat|Gujarati|Sumatran?|Perak|Banda|Surat|Madras|Aceh|Melaka|Batavia|Ceylon|Kandy|Malabar|Coromandel|Bengal|Persian|Chinese|Japanese|Javanese|Dutch|Basra|Hormuz|Zanzibar|Swahili|Yemeni|Omani|Deccan|Burma|Pegu|Siam|Siamese|Timor|Moluccan|Tamil|Jesuit|Bornean|Kashmiri|Malwa|Socotrine|China)\b/
export const inline = (name) => (proper.test(name) ? name : name[0].toLowerCase() + name.slice(1))
export const towards = (a) =>
  ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][
    ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8
  ]
export const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const wrap = (t) => Math.atan2(Math.sin(t), Math.cos(t))
export function newRun(id, seed) {
  let random = rng(seed)
  return {
    version: 2,
    id,
    atlas: 3,
    seed,
    room: null,
    notes: [],
    visits: [],
    gusts: [],
    port: 0,
    x: 0,
    z: 9,
    y: 1.22,
    yaw: 0,
    heading: 0,
    coins: 0,
    visited: [0],
    bag: {},
    sold: {},
    time: 0,
    upgrade: 0,
    goal: 'market',
    wind: random() * TAU,
  }
}
// A whale works a slow circuit off Mannar. `to` is the point it is making for.
const whaleRun = [pt(22, -30), pt(29, -48), pt(19, -67), pt(-4, -74), pt(-21, -67)]
export function whale(s) {
  const u = (s.time / 48) % whaleRun.length,
    j = Math.floor(u),
    a = whaleRun[j],
    to = whaleRun[(j + 1) % whaleRun.length],
    f = u - j
  return { x: a.x + (to.x - a.x) * f, z: a.z + (to.z - a.z) * f, to }
}
export function target(s) {
  if (s.life?.wreck) return { ...s.life.wreck.shore, goal: 'survive', label: 'Swim to shore' }
  if (s.port < 0 && s.company?.jobs.length) {
    const b = s.waters?.ships.find((b) => b.job && b.hp && s.company.jobs.some((j) => j.id === b.job))
    if (b) return { x: b.x, z: b.z, label: 'Drive off ' + b.name, goal: 'guard' }
  }
  // People in the water come before any errand.
  if (s.port < 0 && !s.skiff) {
    const b = s.waters?.salvage?.find((b) => s.time - b.at > 1.2 && Math.hypot(b.x - s.x, b.z - s.z) < 70)
    if (b) return { x: b.x, z: b.z, label: 'Survivors in the water', goal: 'flotsam' }
  }
  const led = placeMark(s)
  if (led) return led
  if (s.skiff) {
    const { own, home } = s.skiff,
      label = !own ? 'Return to the landing' : s.moor?.landed ? 'Your ship' : 'The beach'
    return { x: home.x, z: home.z, goal: 'mooring', label }
  }
  // A ship that is dragging her anchor cannot wait for any other errand.
  if (s.moor?.dragging && s.moor.beach && s.port === s.moor.port && !s.country && !s.wild)
    return { x: s.moor.beach.x, z: s.moor.beach.z, goal: 'outward', label: 'Row out to your ship' }
  if (s.port >= 3 || (s.port < 0 && s.foreignSea >= 3)) return navigation(s)
  const local = s.port < 0 && s.goal?.startsWith('stall-') && regionOf(s) === Number(s.goal.split('-')[1])
  const route = navigation(local ? { ...s, goal: 'market' } : s)
  if (route) return route
  const pt = quest(s)
  if (s.port < 0 && Math.abs(pt.z - s.z) > 500) {
    return { ...gate(regionOf(s)), goal: pt.goal, label: 'Open sea · choose passage' }
  }
  return pt
}
function quest(s) {
  let goal = s.goal
  if (goal === 'caller' || goal === 'parcel') goal = 'auto'
  if (/^(door|stall)-(\d+)/.test(goal) && Number(goal.split('-')[1]) >= 3) goal = 'market'
  if (goal === 'cave' && s.port >= 0 && s.port < 3)
    return { ...mouthOf(s.port), label: caveName('port-' + s.port), goal }
  if (goal === 'garden') {
    if (s.port === 1) return { ...priest, label: 'Speak with Bento · College garden', hint: 'E', goal }
    if (s.port >= 0)
      return {
        ...(s.moor?.beach ?? ports[s.port].dock),
        goal,
        label: 'Board for ' + ports[1].name,
        hint: 'E',
      }
    return { ...ports[1].dock, goal, label: 'Land at ' + ports[1].name, hint: 'E' }
  }
  if (goal?.startsWith('stall-')) {
    const i = Number(goal.split('-')[1])
    if (s.port === i) return { ...ports[i].market, label: 'Visit the market', hint: 'E', goal }
    if (s.port >= 0)
      return {
        ...(s.moor?.beach ?? ports[s.port].dock),
        goal,
        label: 'Board for ' + ports[i].name,
        hint: 'E',
      }
    return { ...ports[i].dock, goal, label: 'Land at ' + ports[i].name, hint: 'E' }
  }
  if (goal?.startsWith('outer')) {
    const i = Number(goal.slice(-1))
    if (s.port === i) return outpost(i)
    if (s.port >= 0)
      return {
        ...(s.moor?.beach ?? ports[s.port].dock),
        label: 'Board for ' + ports[i].name,
        goal,
        hint: 'E',
      }
    return { ...ports[i].dock, label: 'Land at ' + ports[i].name, goal, hint: 'E' }
  }
  const wanted = goal?.startsWith('door-') ? goal.slice(5).split('-').map(Number) : null
  if (wanted) {
    const [port, i] = wanted,
      door = doors[port][i]
    if (s.port === port) return { ...door, label: 'Visit ' + door.name + ' · ' + door.title, hint: 'E', goal }
    if (s.port >= 0)
      return {
        ...(s.moor?.beach ?? ports[s.port].dock),
        label: 'Board for ' + ports[port].name,
        hint: 'E',
        goal,
      }
    return { ...ports[port], label: 'Land at ' + ports[port].name, hint: 'E', goal }
  }
  // With nothing else in hand the way leads to the merchant of the port.
  const i = s.port < 0 ? regionOf(s) : s.port
  if (s.port < 0) return { ...ports[i].dock, label: 'Land at ' + ports[i].name, hint: 'E', goal: 'market' }
  return { ...ports[i].market, label: 'Trade at the striped stall', hint: 'E', goal: 'market' }
}
export const fleetBerths = [
  [-18, -19, 'fisher', 1],
  [8, 27, 'fisher', 2],
  [-68, 973, 'standard', 2],
  [-117, 1005, 'fisher', 1],
  [-88, 984, 'trader', 0],
  [-126, 993, 'coaster', 1],
  [-148, 1007, 'dhow', 2],
  [26, 980, 'standard', 0],
  [50, 972, 'trader', 1],
  [76, 974, 'coaster', 2],
  [2, -1112, 'fisher', 0],
]
export const currents = [
  pt(-11, -26),
  pt(-26, -29),
  pt(-40, 969),
  pt(-26, -82),
  pt(-23, -1096),
  pt(22, -36),
  pt(9, -72),
  pt(25, -59),
]
// Squalls are rain cells that cross the sea on their own track. This is the
// rain over the traveller, from 0 to 1. See squalls.js.
export function squall(s) {
  return weather(s).rain
}
// Rain of any kind on the traveller, a squall's or a drizzle's.
export const wetness = (s) => weather(s).wet
// How far the weather has raised the swell. Light airs lay it, below 0. Whatever
// floats has to use this figure, because the sea is drawn with it.
export const seaState = (s) => weather(s).sea
// The way the wind blows at the traveller, as a heading.
export function windAngle(s) {
  return weather(s).angle
}
// Wind strength beside the prevailing breeze. It rises on a gust front and
// falls in the lee of a squall.
export const windForce = (s) => weather(s).force
export const gustFront = (s) => weather(s).front
export function tailwind(s) {
  return Math.cos(windAngle(s) - s.heading) > 0.64
}
// Running before a squall: the wind astern, and either the front or the rain.
export function surfing(s) {
  const air = weather(s)
  return (air.front > 0.4 || air.rain > 0.4) && tailwind(s)
}
