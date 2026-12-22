import { leadMark } from './leads.js'
import { quayMark } from './quay.js'
import { navigation, gate } from './trade.js'
import { regionOf } from './coasts.js'
import { mouth, caveNames } from './caves.js'
import { outpost, route, trunk } from './field.js'
import { inns, lodge, provisionsAt, chores, ports, landHeight, solid, inland, bank } from './coasts.js'
import { households } from './households.js'
import { weather } from './squalls.js'
export const TAU = Math.PI * 2,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const pt = (x, z) => ({ x, z }),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function rng(seed) {
  let a = seed
  return () => {
    a = (Math.imul(1664525, a) + 1013904223) >>> 0
    return a / 4294967296
  }
}
export const people = [
  {
    name: 'Kit Ward',
    role: 'The castaway',
    origin: 'England  ·  Mannar',
    coat: '#285581',
    sash: '#de5634',
    skin: '#d68b57',
    hair: '#582a20',
    perk: 'Vault again in midair',
    goal: 'Earn 300 silver to secure a berth home.',
    story:
      'After years held in Kandy, you have reached the coast with a salt-stiff map and a promise of passage.',
    end: 'The captain counts out your fare. For the first time in nineteen years you can choose where to sleep.',
  },
  {
    name: 'Dewi',
    role: 'The pilot',
    origin: 'Makassar  ·  Sulawesi',
    coat: '#b23330',
    sash: '#ffbd3c',
    skin: '#aa5c31',
    hair: '#211526',
    perk: 'Surf twice as long on a gust',
    goal: 'Chart three harbours and sell ambergris.',
    story:
      'Your mother taught you to follow the blows of whales. The merchants in Mannar want a pilot who knows the western shore.',
    end: 'The harbour master unfolds your chart. By dawn there are three captains waiting to hire you.',
  },
  {
    name: 'Inês da Costa',
    role: 'The apothecary',
    origin: 'Goa  ·  Portuguese India',
    coat: '#0c726d',
    sash: '#dd4990',
    skin: '#bb6b40',
    hair: '#301823',
    perk: 'Longer reach and 25% better sales',
    goal: 'Supply the market with bark and bezoar.',
    story:
      'Your family’s botica in Goa has an empty cabinet. A letter from a Jesuit born in Bahia hints at a new arrival.',
    end: 'Your family hangs the painted shop sign over the door. A place in the cabinet is still empty for whatever comes next.',
  },
]
export const goods = {
  cinnamon: {
    label: 'Cinnamon',
    price: 75,
    img: 'cinnamon',
    info: 'Ceylon cinnamon was traded as thin rolled quills. The people who peeled the bark supplied an enormously profitable trade under coercive labour arrangements.',
  },
  ambergris: {
    label: 'Ambergris',
    price: 185,
    img: '',
    info: 'Waxy material from sperm whales can drift at sea and wash ashore. Following a whale to a floating piece is a game invention.',
  },
  bark: {
    label: 'Jesuit’s bark',
    price: 155,
    img: 'cinchona_bark',
    info: 'Cinchona came from the Andes. Jesuit networks carried bark overseas. Bento and his shipment to Goa are fictional.',
  },
  bezoar: {
    label: 'Goat bezoar',
    price: 220,
    img: 'bezoar_stone',
    info: 'A concretion sometimes found inside an animal. Garcia da Orta described merchants testing stones for fraud. The successful hunt here always yields one.',
  },
  pearl: {
    label: 'Gulf pearl',
    price: 24,
    img: 'pearls',
    info: 'The Gulf of Mannar linked diving grounds, seasonal fisheries and long-distance merchants.',
  },
}
export { ports } from './coasts.js'
export const scales = pt(-5, 2),
  priest = pt(-46, 950),
  goat = pt(-15, -1135)
export const tracks = [pt(-17, -1115), pt(-10, -1123), pt(-27, -1130)]
export const waves = [pt(22, -30), pt(29, -48), pt(19, -67), pt(-4, -74), pt(-21, -67)]
export const spawns = [pt(0, 9), pt(-50, 956), pt(-19, -1114)]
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
    title: households[p][i][0],
    name: households[p][i][1],
  })),
)
export function nearestDoor(s) {
  if (s.port < 0 || s.trial || s.y > 2.6) return null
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
export const pearlHeight = (i) => (i < 7 ? 1.93 : 0.84)
export const pearls = [
  pt(-10, -13),
  pt(11, 1),
  pt(2, 15),
  pt(-60, 937),
  pt(-39, 952),
  pt(-30, -1121),
  pt(-10, -1131),
  pt(12, -22),
  pt(26, -58),
  pt(-35, 916),
  pt(-34, -36),
]
// A goods name inside a sentence. Places and peoples keep their capitals.
const proper =
  /^(Mannar|Goa|Thatta|Kirimba|Martaban|Mocha|Muscat|Broach|Gujarat|Gujarati|Sumatran?|Perak|Banda|Surat|Madras|Aceh|Melaka|Batavia|Ceylon|Kandy|Malabar|Coromandel|Bengal|Persian|Chinese|Japanese|Javanese|Dutch|Basra|Hormuz|Zanzibar|Swahili|Yemeni|Omani|Deccan|Burma|Pegu|Siam|Siamese|Timor|Moluccan|Tamil)\b/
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
    id,
    atlas: 3,
    seed,
    mirrors: [(2 + (seed % 3)) % 4, 1 + (seed % 3)],
    room: null,
    notes: [],
    visits: [],
    order: null,
    work: [0, 0, 0],
    deliveries: 0,
    bestDive: 0,
    gusts: [],
    catches: [],
    mass: 2 + (seed % 5),
    weight: 0,
    weighed: false,
    port: 0,
    x: 0,
    z: 9,
    y: 1.22,
    yaw: 0,
    heading: 0,
    coins: 0,
    earned: 0,
    visited: [0],
    bag: {},
    sold: {},

    opened: false,
    asked: false,
    letter: false,
    hunt: 0,
    trail: 0,
    found: [],
    time: 0,
    upgrade: 0,
    done: false,
    goal: 'auto',
    wind: random() * TAU,
    bonus: Math.floor(random() * 3),
  }
}
export function qualifies(s) {
  return [s.earned >= 300, s.visited.length >= 3 && s.sold.ambergris, s.sold.bark && s.sold.bezoar][s.id]
}
export const has = (s, k) => s.bag[k] || s.sold[k]
export function price(s, k) {
  return Math.round(
    goods[k].price *
      (k === 'pearl' && s.port === 1
        ? 1.45
        : k === 'bark' && s.port === 0
          ? 1.35
          : k === 'cinnamon' && s.port === 1
            ? 1.32
            : 1) *
      (s.kit?.coat === 'broker' ? 1.12 : 1) *
      (s.id === 2 ? 1.25 : 1) *
      (s.port === s.bonus ? 1.2 : 1),
  )
}
export function whale(s) {
  const a = waves[Math.min(3, s.trail)],
    b = waves[Math.min(4, s.trail + 1)],
    f = Math.min(1, s.tail || 0)
  return pt(a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f)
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
  const watch = quayMark(s)
  if (watch) return watch
  const led = leadMark(s)
  if (led) return led
  if (s.skiff) return { ...s.skiff.home, goal: 'mooring', label: 'Return to the landing' }
  if (s.port >= 3 || (s.port < 0 && s.foreignSea >= 3)) return navigation(s)
  const visit = s.goal === 'garden' || s.goal?.startsWith('stall-')
  const local =
    s.port < 0 && visit && regionOf(s) === (s.goal === 'garden' ? 1 : Number(s.goal.split('-')[1]))
  const route = navigation((s.botica && s.goal === 'auto') || local ? { ...s, goal: 'market' } : s)
  if (route) return route
  const pt = quest(s)
  if (s.port < 0 && !s.ship?.run && Math.abs(pt.z - s.z) > 500) {
    return { ...gate(regionOf(s)), goal: pt.goal, label: 'Open sea · choose passage' }
  }
  return pt
}
function quest(s) {
  let goal = s.goal
  if (goal === 'caller' || goal === 'parcel') goal = 'auto'
  if (/^(door|stall)-(\d+)/.test(goal) && Number(goal.split('-')[1]) >= 3) goal = 'market'
  const run = s.ship?.run
  if (run && s.port < 0) {
    const next = run.points[run.leg]
    return next
      ? {
          ...next,
          label: 'Flag ' + (run.leg + 1) + ' / ' + run.points.length + ' · ' + ports[run.to].name,
          goal: 'passage',
        }
      : { ...ports[run.to].dock, label: 'Land at ' + ports[run.to].name, goal: 'passage', hint: 'E' }
  }
  if (goal === 'garden' || goal?.startsWith('stall-')) {
    const i = goal === 'garden' ? 1 : Number(goal.split('-')[1])
    if (s.port === i)
      return goal === 'garden'
        ? { ...priest, label: 'Bento · College garden', hint: 'E', goal }
        : { ...ports[i].market, label: 'Visit the market', hint: 'E', goal }
    if (s.port >= 0)
      return {
        ...(s.moor?.beach ?? ports[s.port].dock),
        goal,
        label: 'Board for ' + ports[i].name,
        hint: 'E',
      }
    return { ...ports[i].dock, goal, label: 'Land at ' + ports[i].name, hint: 'E' }
  }
  if (goal?.startsWith('job') && s.port === Number(goal.at(-1)))
    return { ...provisionsAt(s.port), goal, hint: 'E', label: chores[s.port] }
  if (goal?.startsWith('inn')) {
    const i = Number(goal.at(-1))
    if (s.port === i) return { ...lodge(i), goal, label: inns[i], hint: 'E' }
    return s.port < 0
      ? { ...ports[i].dock, goal, label: 'Land at ' + ports[i].name, hint: 'E' }
      : { ...(s.moor?.beach ?? ports[s.port].dock), goal, label: 'Board for ' + ports[i].name, hint: 'E' }
  }
  if (goal?.startsWith('hike') || goal?.startsWith('outer') || goal?.startsWith('cave')) {
    const i = Number(goal.slice(-1))
    if (s.port === i && goal.startsWith('cave'))
      return { ...mouth(i), goal, label: 'Join the ' + caveNames[i].slice(4), hint: 'E' }
    if (s.port === i) return goal.startsWith('outer') ? outpost(i) : route(s, i)
    if (s.port >= 0)
      return {
        ...(s.moor?.beach ?? ports[s.port].dock),
        label: 'Board for ' + ports[i].name,
        goal,
        hint: 'E',
      }
    return { ...ports[i].dock, label: 'Land at ' + ports[i].name, goal, hint: 'E' }
  }
  const wanted =
    goal === 'dispatch'
      ? s.order?.to
      : goal?.startsWith('door-')
        ? goal.slice(5).split('-').map(Number)
        : null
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
  if (goal === 'auto') {
    if (s.port === 0 && !s.opened) goal = 'cinnamon'
    else if (s.port === 1 && !has(s, 'bark')) goal = 'bark'
    else if (s.port === 2 && !has(s, 'bezoar')) goal = 'bezoar'
    else if (s.port >= 0 && Object.values(s.bag).some(Boolean)) goal = 'market'
    else goal = ['ambergris', 'bark', 'bezoar', 'cinnamon'].find((k) => !has(s, k)) || 'market'
  }
  let i = { trial: 0, cinnamon: 0, bark: 1, bezoar: 2, ambergris: -1, market: s.port < 0 ? 0 : s.port }[goal]
  if (s.port >= 0 && s.port !== i)
    return { ...(s.moor?.beach ?? ports[s.port].dock), label: 'Board your boat', hint: 'E', goal }
  if (s.port < 0 && i >= 0) return { ...ports[i].dock, label: 'Land at ' + ports[i].name, hint: 'E', goal }
  let t = (p, label, hint) => ({ ...p, label, hint, goal })
  if (goal === 'trial') {
    if (!s.trial) return t(runGate, 'Start the pearl run', 'F')
    return t(
      steps[Math.min(4, s.trial.step)],
      'Pearl run · ' + Math.max(0, 22 - s.trial.elapsed).toFixed(1) + ' s',
      '',
    )
  }
  if (goal === 'market') return t(ports[i].market, 'Trade at the striped stall', 'E')
  if (goal === 'cinnamon')
    return !s.weighed
      ? t(
          scales,
          s.weight === s.mass ? 'Lock the balance' : 'Balance the cinnamon',
          s.weight === s.mass ? 'E' : 'F',
        )
      : t(ports[0].tower, 'Reach the spice chest', 'E')
  if (goal === 'ambergris')
    return s.trail >= 4
      ? t(waves[4], 'Recover the ambergris', 'E')
      : t(whale(s), 'Follow the whale · ' + s.trail + '/4', '')
  if (goal === 'bark' && s.asked && !s.letter && !solved(s)) {
    let east = s.mirrors[0] === 1
    return t(vanes[east ? 1 : 0], east ? 'Turn the second mirror north' : 'Turn the first mirror east', 'F')
  }
  if (goal === 'bark')
    return !s.asked || s.letter
      ? t(priest, 'Speak to Father Bento', 'E')
      : t(ports[1].tower, 'Recover the sealed letter', 'E')
  return s.hunt < 3
    ? t(tracks[s.hunt], 'Read spoor ' + (s.hunt + 1) + ' of 3', 'E')
    : t(goat, 'Track the wild goat · walk slowly', 'E')
}

// The two vanes point along cardinal directions. The first receives light from the college.
export const vanes = [pt(-53, 945), pt(-46, 945)]
export const solved = (s) => s.mirrors[0] === 1 && s.mirrors[1] === 0
export const allSold = (s) => ['cinnamon', 'ambergris', 'bark', 'bezoar'].every((k) => s.sold[k])
export const fleetBerths = [
  [-18, -19, 0.76, 1],
  [8, 27, 0.54, 2],
  [-68, 973, 1.21, 2],
  [-117, 1005, 0.67, 1],
  [-88, 984, 1.33, 0],
  [-126, 993, 0.96, 1],
  [-148, 1007, 1.26, 2],
  [26, 980, 1.14, 0],
  [50, 972, 1.29, 1],
  [76, 974, 0.91, 2],
  [2, -1112, 0.68, 0],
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
export const runGate = pt(-16, 3)
export const steps = [
  { ...pt(-19.5, 2.6), y: 1.68 },
  { ...pt(-22.1, -0.65), y: 2.38 },
  { ...pt(-22.1, -4.8), y: 3.13 },
  { ...pt(-19.5, -8), y: 3.85 },
  { ...pt(-15.55, -9.45), y: 4.55 },
]
export function stepAt(x, z, y) {
  return steps.find((q) => Math.hypot(q.x - x, q.z - z) < 1.54 && q.y <= y + 0.075)
}

// Squalls are rain cells that cross the sea on their own track. This is the
// rain over the traveller, from 0 to 1. See squalls.js.
export function squall(s) {
  return weather(s).rain
}
// The way the wind blows at the traveller, as a heading.
export function windAngle(s) {
  return weather(s).angle
}
// Wind strength beside the prevailing breeze. It rises on a gust front and
// falls in the lee of a squall.
export const windForce = (s) => weather(s).force
export const gustFront = (s) => weather(s).front
export const windLull = (s) => weather(s).lull
export function tailwind(s) {
  return Math.cos(windAngle(s) - s.heading) > 0.64
}
// Running before a squall: the wind astern, and either the front or the rain.
export function surfing(s) {
  const air = weather(s)
  return (air.front > 0.4 || air.rain > 0.4) && tailwind(s)
}
