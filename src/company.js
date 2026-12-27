import { shipped, dayPlan } from './daily.js'
import { goodInfo } from './goods.js'
import { earn } from './skills.js'
import { vouch } from './goodname.js'
import { entries, localKeys, homeOf } from './gazetteer.js'
import { actors, dealer } from './factors.js'
import { lane } from './seaLanes.js'
import { goodsForSale } from './trade.js'
import { supply, deliver, priceAt, pledged } from './commerce.js'
import { hear, landedAt, wordTime } from './market.js'
import { rankIn } from './goodname.js'

// No wall time, frame ticks or calls to Math.random. The same save and
// decisions produce the same shipping news, including after a reload.
export function roll(s, ...parts) {
  let n = s.seed >>> 0
  for (const ch of parts.join('/')) n = Math.imul(n ^ ch.charCodeAt(0), 16777619)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (n ^ (n >>> 16)) >>> 0
}
const names = [
  'Arulan Savari Gabriel Raman Francisca Muthu',
  'Catarina Diogo Gaspar Leonor Inês Baltasar',
  'Rahim Karim Daud Nasir Safiya Saleh',
  'Bento Lourenço Tomé Simão Catarina Isuf',
  'Bakari Pendo Salim Fatuma Rashid Omari',
  'Nura Yusuf Salih Mansur Maryam Ali',
  'Hamid Khalfan Saif Masud Khalil Aisha',
  'Ratan Virji Shanti Bhimji Nathu Jivan',
  'Kannan Chinna Mariappa Ananda Muthu Kamala',
  'Iskandar Siti Hamzah Daud Lela Mansur',
  'Sulaiman Latif Hasan Tun Ibrahim Lim',
  'Jan Cornelis Hendrik Pieter Willem Tan',
].map((r) => r.split(' '))
export const women = new Set(
  'Francisca Catarina Leonor Inês Safiya Pendo Fatuma Nura Maryam Aisha Shanti Kamala Siti Lela Aminah'.split(
    ' ',
  ),
)
const hullNames =
  'Sandpiper Pearl Palm Serpent Swallow Mango Sunbird Dolphin Peacock Betel Cormorant Mullet Tern Sparrow Moon Frigatebird Mace Lotus Marlin Shrimp Heron Cinnamon Bamboo Tamarind Conch Kingfisher Whale Coral Orchid Egret'.split(
    ' ',
  )
export const roles = {
  pilot: ['Pilot', 'Turn 18% faster'],
  carpenter: ['Carpenter', 'Repair 9 hull on each arrival'],
  cook: ['Cook', 'Use a quarter less food on passage'],
  gunner: ['Gunner', 'Reload 25% faster'],
  purser: ['Purser', 'Save up to 5 silver on pilotage'],
  topman: ['Topman', 'Gain 9% under sail'],
  monkey: ['Macaque', 'Retrieve 6 food from the stores on arrival'],
  parrot: ['Parakeet', 'Call out hostile sails within 80 paces and cut reload time by 12%'],
}
const profiles = [
  ['Trading dhow', 'dhow', 88, 'pilot'],
  ['Trading pinnace', 'pinnace', 66, 'escort'],
  ['Coastal junk', 'junk', 108, 'carpenter'],
  ['River transport', 'barge', 121, 'carpenter'],
]
// Broad replacement panels identify a master across ports, even after a change of cargo.
export const patches = [
  { name: 'indigo', dye: '#233872' },
  { name: 'madder', dye: '#ac3223' },
  { name: 'green', dye: '#176556' },
  { name: 'ochre', dye: '#b3641b' },
  { name: 'black', dye: '#352932' },
]
export function vessel(s, c) {
  const types = c.home >= 8 ? [2, 2, 0, 1] : [0, 0, 1, 3]
  const [kind, shape, max, skill] = profiles[types[roll(s, c.id, 'vessel') % 4]]
  return { kind, shape, max, skill, crew: 5 + (roll(s, c.id, 'hands') % 10) }
}
const human = Object.keys(roles).slice(0, 6)
export const aboard = (s, key) => s.company?.crew.some((p) => p.key === key)
export const hands = (s, role) => s.company?.crew.filter((p) => p.role === role).length || 0
export const wages = (s) => s.company?.crew.reduce((sum, p) => sum + p.wage, 0) || 0
export const day = (s) => Math.floor(s.ship.day) + 1
export const shipName = (c) => c.name + ' · ' + c.ship
const place = (i) => entries[i].name
const clamp = (n) => Math.min(6, Math.max(-6, n))
function person(s, key, name, port, role, craft) {
  const run = roll(s, 'home', key)
  const former = s.company?.former?.[key]
  if (former) return { ...former }
  return {
    key,
    name,
    port,
    craft,
    role,
    wage: role === 'monkey' || role === 'parrot' ? 0 : 2 + (roll(s, key, 'pay') % 3),
    wish: (port + 1 + (run % 11)) % 12,
    voyages: 0,
    loyalty: 1,
  }
}
// A local signs on only if their trade is a ship's trade, and in that berth.
// A merchant or a dealer in rare goods has a business ashore and does not.
const berths = [
  ['carpenter', /carpenter|builder|wright/],
  ['pilot', /pilot|boatman|navigator|sailor|canoe|ferryman|lighter/],
  ['cook', /cook|baker|victualler/],
  ['gunner', /guard|gunner/],
  ['purser', /bookkeeper|scribe|letter writer/],
  ['topman', /sail cutter|sailmaker|palm climber|rigger/],
]
export const berth = (a) =>
  a.key.endsWith('-m') || dealer(a) ? null : (berths.find(([, trade]) => trade.test(a.craft))?.[0] ?? null)
export function localPerson(s, id) {
  const a = actors[id]
  // Kaveri's berth is the one offered in the Madras night boat deal.
  const role = a && (id === '8-5' ? 'topman' : berth(a))
  return role ? person(s, id, a.name, a.port, role, a.craft) : undefined
}
export function animal(s, port, type) {
  const key = type + '-' + port
  const pool =
    type === 'monkey'
      ? ['Pip', 'Kopi', 'Tamarind', 'Pepper', 'Bean', 'Mango']
      : ['Lime', 'Chilli', 'Guava', 'Leaf', 'Pandan', 'Pistachio']
  return person(s, key, pool[roll(s, key) % pool.length], port, type, roles[type][0])
}
export function mate(s, c) {
  const port = c.home,
    n = roll(s, 'mate', c.id)
  return person(s, 'mate-' + c.id, names[port][(c.slot + 3) % 6], port, human[n % 6], 'From ' + c.ship)
}
export function log(s, text) {
  const f = s.company
  f.news.unshift({ day: f.day, text })
  f.news.length = Math.min(28, f.news.length)
}
// An earlier save assigned one master a permanent run and no sailing time.
// Keep the person's history and any cargo already under way on that run.
function resumeRun(s, c) {
  const t = s.ship.trade,
    q = t.crossing ?? t.approach ?? t.arrival
  const r = typeof q?.rival === 'number' ? { key: q.rival, quantity: 2 } : q?.rival
  c.ship = hullNames.at(-1)
  c.duration = 3 + Math.ceil(lane(c.home, c.to).miles / 105)
  if (!r || r.sold || c.wreck || c.retired || t.lostSail) return
  c.cargo = r.key
  c.loaded = r.quantity
  c.port = -1
  c.wake = day(s) + 1
  q.rival = { ...r, master: c.id, trip: c.trip, to: c.to }
  const b = s.waters?.ships.find((b) => b.master === c.id)
  if (b) Object.assign(b, { name: shipName(c), manifest: c.cargo, patch: c.paint, racing: true })
}
export function company(s) {
  if (s.company) {
    const old = s.company.captains?.[29]
    if (old && !old.duration) resumeRun(s, old)
    return s.company
  }
  const port = s.port < 0 ? (s.foreignSea ?? s.ship.from ?? 0) : s.port
  const f = (s.company = {
    crew: [],
    captains: [],
    news: [],
    charts: {},
    fed: {},
    jobs: [],
    settled: {},
    friends: {},
    day: day(s),
  })
  const first = roll(s, 'name') % hullNames.length
  for (let i = 0; i < 30; i++) {
    const home = i % 12,
      slot = (roll(s, home, 'face') + Math.floor(i / 12)) % 6
    const c = {
      id: i,
      home,
      slot,
      port: home,
      name: names[home][slot],
      ship: hullNames[(i + first) % hullNames.length],
      temper: ['prudent', 'daring', 'patient', 'sharp'][roll(s, 'temper', i) % 4],
      cash: 88 + (roll(s, i, 'coin') % 85),
      relation: 0,
      history: [],
      trip: 0,
      hp: 100,
      arm: ['swivel', 'chain', 'darts', 'chase'][roll(s, 'guns', i) % 4],
      wake: f.day + 2 + (roll(s, i, 'leave') % 6),
      paint: roll(s, i, 'paint') % 5,
      report: { port: home, day: f.day },
      at: home,
    }
    plan(s, c)
    f.captains.push(c)
  }
  // One master per port has already paid for stock from a private warehouse.
  // This is separate from today's finite lighter, which can still be bought out.
  for (const { id } of entries) {
    const local = captainsAt(s, id)
    bookWarehouse(s, local[roll(s, id, 'master') % local.length])
  }
  visit(s, port)
  post(s, port)
  return f
}
export function remember(s, c, delta, what) {
  c.relation = clamp(c.relation + delta)
  c.history.unshift({ day: s.company.day, what })
  c.history.length = Math.min(c.history.length, 4)
  log(s, c.name + ' · ' + what)
}
function plan(s, c, quay) {
  const i = c.port,
    choices = localKeys(i)
  let best = -Infinity
  for (const k of choices) {
    const cost = goodsForSale[k][1]
    const aboard = quay?.key === k
    if (aboard && !quay.left) continue
    // The first solvent skipper takes the scheduled consignment. Later
    // skippers can book any space left, at the usual wholesale rate.
    const first = aboard && quay.first && cost <= c.cash
    for (const { id } of entries) {
      if (id === i) continue
      const days = 3 + Math.ceil(lane(i, id).miles / 105)
      const rivalry = id === s.destination && competingLot(s, k, id)
      const glut = supply(s, k, id, s.company.day - 1)
      const score =
        (first ? 95 : 0) +
        (aboard && goodInfo(k).outlets.includes(id) ? 18 : 0) +
        (roll(s, c.id, c.trip, k, id) % 46) -
        days * (c.temper === 'daring' ? 0.55 : c.temper === 'prudent' ? 2 : 1.45) -
        glut * (c.temper === 'sharp' ? 42 : 19) +
        (id === c.intel ? 23 : 0) +
        (id === c.home ? 9 : 0) +
        (rivalry ? (c.relation > 0 ? -24 : 20) : 0) +
        (cost <= c.cash ? 35 : 0)
      if (score > best) {
        best = score
        Object.assign(c, { cargo: k, to: id, duration: days })
      }
    }
  }
}
function bookWarehouse(s, c) {
  const i = c.port
  const choices = localKeys(i).filter((k) => k !== dayPlan(i).key && goodInfo(k).cost <= c.cash)
  if (!choices.length) return
  const pick = roll(s, i, 'parcel', c.trip) % 100
  const key = choices[pick < 65 ? 0 : pick % choices.length]
  const { cost, outlets } = goodInfo(key)
  const port = roll(s, i, 'outlet', c.trip) % 100
  const to = outlets[port < 75 ? 0 : port % outlets.length]
  if (supply(s, key, to, s.company.day - 1) >= 2) return
  const loaded = cost * 2 <= c.cash && roll(s, i, 'value', c.trip) % 100 < 55 ? 2 : 1
  c.cash -= cost * loaded
  Object.assign(c, { to, cargo: key, loaded, duration: 3 + Math.ceil(lane(i, to).miles / 105) })
}

// A signed freight fee is unaffected by competition. A partnership still has
// money at stake. Only a loaded vessel in this sailing window can contest it.
const competingLot = (s, key, to) =>
  s.ship.trade.lots.some((l) => l.key === key && !l.hire && !l.reserved && (!l.share || l.to === to))
export function competitor(s, from, to, days) {
  const f = s.company
  if (!f) return null
  const locals = captainsAt(s, from)
  for (const c of f.captains) {
    if (c.wreck || c.retired || !c.loaded || c.to !== to || c.laidUp || f.jobs.some((j) => j.target === c.id))
      continue
    if (
      c.port < 0
        ? Math.abs(c.wake - day(s) - days) > 2
        : c.port !== from || locals.length < 2 || c.wake > day(s) + 7
    )
      continue
    if (!competingLot(s, c.cargo, to)) continue
    return { master: c.id, trip: c.trip, key: c.cargo, quantity: c.loaded, to }
  }
  return null
}

// The animated approach and the daily fleet settle through the same manifest.
// The trip number guards against settling a stale sighting after a reload.
export function landCargo(s, c, d, loss = false) {
  const i = c.to,
    cost = goodsForSale[c.cargo][1],
    quantity = c.loaded ?? 1
  const glut = supply(s, c.cargo, i, d - 1)
  const receipt =
    loss || !quantity
      ? 0
      : Math.round(cost * quantity * (1.37 - (glut ? 0.36 : 0))) - Math.ceil(c.duration / 4)
  c.cash = Math.max(0, c.cash + receipt)
  if (!loss && quantity) {
    deliver(s, c.cargo, i, quantity, d - 1)
    c.lastSale = { port: i, key: c.cargo, day: d, quantity }
  }
  delete c.loaded
  c.trip++
  c.port = i
  c.loss = loss
  c.wake = d + (c.temper === 'patient' ? 6 : 2) + (roll(s, c.id, c.trip, 'stay') % 6)
  c.hp = Math.min(100, c.hp + 12)
  plan(s, c)
  if (!loss && roll(s, c.id, c.trip, 'warehouse') % 3 === 0 && !captainsAt(s, i).some((b) => b.loaded))
    bookWarehouse(s, c)
}
// Captains trade on game days. The last skipper at a port waits for relief.
export function advanceFleet(s) {
  const f = company(s)
  if (!f) return
  const now = day(s)
  const t = s.ship.trade
  const racing = (t.crossing ?? t.approach ?? t.arrival)?.rival
  while (f.day < now) {
    const d = ++f.day
    const quays = []
    for (const c of f.captains) {
      if (c.wreck || c.retired || c.wake > d || f.jobs.some((j) => j.target === c.id)) continue
      if (racing?.master === c.id && racing.trip === c.trip && !racing.sold) continue
      if (c.port >= 0) {
        if (
          s.port < 0 &&
          !s.ship.trade.crossing &&
          s.waters?.ships.some((b) => b.master === c.id && b.hp > 0 && Math.hypot(s.x - b.x, s.z - b.z) < 42)
        )
          continue
        if (!f.captains.some((q) => q !== c && !q.retired && !q.wreck && q.port === c.port)) {
          c.wake = d + 1
          continue
        }
        const quay = (quays[c.port] ??= {
          key: dayPlan(c.port).key,
          left: shipped(s, c.port, d - 2),
          first: true,
        })
        if (!c.loaded) plan(s, c, quay)
        delete c.intel
        const price = c.loaded ? 0 : goodsForSale[c.cargo][1]
        if (price > c.cash) {
          c.laidUp = true
          c.wake = d + 8
          c.cash += 12
          continue
        }
        c.laidUp = false
        if (s.port === c.port && (c.cargo === quay.key || (!quay.left && quay.first))) {
          const lack = c.cargo !== quay.key ? 'No ' + goodInfo(quay.key).name.toLowerCase() + ' left. ' : ''
          log(
            s,
            lack +
              c.ship +
              ' sailed for ' +
              place(c.to) +
              ' with ' +
              goodInfo(c.cargo).name.toLowerCase() +
              '.',
          )
          quay.first = false
        }
        if (c.cargo === quay.key) {
          quay.left--
          quay.first = false
        }
        c.cash -= price
        c.loaded ??= 1
        const witness = f.captains.find((q) => q !== c && q.port === c.port && !q.retired && !q.wreck)
        c.sighting = {
          id: witness.id,
          port: c.port,
          day: d,
          to: witness.to,
          cargo: witness.cargo,
          landed: landedAt(s, c.port, d - 1),
        }
        c.at = c.port
        c.port = -1
        c.wake = d + c.duration
      } else {
        const loss = roll(s, c.id, c.trip, 'loss') % 100 < (c.temper === 'daring' ? 17 : 6)
        landCargo(s, c, d, loss)
      }
    }
    if (s.port >= 0) visit(s, s.port, d)
    for (const j of [...f.jobs]) if (d > j.due) finish(s, j, false, 'The deadline passed')
  }
  for (const b of s.waters?.ships ?? []) {
    const c = f.captains[b.master]
    if (
      c &&
      !c.wreck &&
      c.port !== s.waters.i &&
      !b.job &&
      !(b.racing && c.id === racing?.master && !racing.sold)
    ) {
      delete b.master
      delete b.manifest
      delete b.patch
      s.waters.appearance = (s.waters.appearance || 0) + 1
      b.name = mate(s, c).name + ' · harbour lighter'
    }
  }
}
export function captainsAt(s, i) {
  return (s.company?.captains ?? []).filter((c) => !c.retired && !c.wreck && c.port === i)
}
export function visit(s, i, d = day(s)) {
  const f = s.company
  if (!f || !entries[i]) return
  const imports = [21, 25, 15, 22, 13, 27, 30, 32, 39, 43, 44, 48, 53, 54].filter((k) => homeOf(k) !== i)
  const key = imports[(i + s.ship.trade.legs) % imports.length]
  f.charts[i] = { day: d, key, bid: priceAt(s, key, i, goodsForSale[key][1]) }
  hear(s, i, d - 1)
  const locals = captainsAt(s, i)
  for (const c of locals) {
    c.report = { port: i, day: d, to: c.to, cargo: c.cargo }
    if (c.loss && c.warned !== c.trip) {
      log(s, c.ship + ' lost a cargo on the run from ' + place(c.at) + '.')
      c.warned = c.trip
    }
    if (c.lastSale?.port === i && d - c.lastSale.day <= 6 && c.lastSale.day !== c.told) {
      log(
        s,
        c.ship + ' landed ' + goodsForSale[c.lastSale.key][0] + ' at ' + place(i) + '. Buyers have stock.',
      )
      c.told = c.lastSale.day
    }
  }
  // A visiting master brings the prices of the previous harbour and one dated sighting.
  for (const c of locals) {
    const from = c.sighting?.port
    if (from >= 0 && from !== i) hear(s, from, c.sighting.day - 1, shipName(c), c.sighting.landed)
    const seen = f.captains[c.sighting?.id]
    if (seen && seen.report.day < c.sighting.day) seen.report = { ...c.sighting }
  }
}
export function enrol(s, p) {
  const f = company(s)
  if (!f || !p || f.crew.length >= 2 || aboard(s, p.key) || s.port < 0 || s.skiff) return false
  if (p.key === '8-5' && s.ship.trade.passenger) return false
  if (f.former) delete f.former[p.key]
  f.crew.push(p)
  log(s, p.name + ' signed on at ' + place(s.port))
  return true
}
function pedestrian(s, look) {
  const n = roll(s, 'pedestrian', look.key),
    port = look.port
  const job = look.key.match(/-watch-(ledger|sling|deck|roof)|-(porter)-/)
  // People on the street who will sign on are seamen between ships. What
  // they are doing when met suggests the berth, and the trade named fits it.
  const jobs = { ledger: 'purser', sling: 'carpenter', deck: 'pilot', roof: 'topman', porter: 'cook' }
  const role = jobs[job?.[1] ?? job?.[2]] ?? human[(n >>> 5) % 6]
  const craft = {
    pilot: 'boatman',
    carpenter: 'ship’s carpenter',
    cook: 'ship’s cook',
    gunner: 'gunner',
    purser: 'ship’s bookkeeper',
    topman: 'rigger',
  }[role]
  return {
    ...person(s, look.key, look.benchName ?? names[port][n % 6], port, role, look.craft ?? craft),
    look,
  }
}
// The seamen met on one street. No two share a name with each other, with the
// crew or with the port's own people: a name already heard passes to the next.
export function strangers(s, looks) {
  const heard = new Set([
    ...(s.company?.crew ?? []).map((p) => p.name),
    ...Object.values(actors)
      .filter((a) => a.port === s.port)
      .map((a) => a.name),
  ])
  const reserved = new Set(looks.map((q) => q.benchName).filter(Boolean))
  return looks.map((look) => {
    const p = pedestrian(s, look)
    const pool = [0, 1, 2, 3].flatMap((n) => names[(p.port + n) % 12]),
      fits = (n) =>
        !heard.has(n) && (!reserved.has(n) || look.benchName === n) && women.has(n) === (look.id === 5)
    if (!fits(p.name)) p.name = pool.find(fits) ?? p.name
    heard.add(p.name)
    return p
  })
}
export function recruit(s, id, walkers = []) {
  const p = localPerson(s, id) ?? walkers.find((p) => p.key === id),
    f = company(s)
  if (!p || !f || p.port !== s.port || (!f.friends[id] && !(s.bourse?.people[id]?.trust >= 1))) return false
  return enrol(s, p)
}
export function share(s, id, walkers = []) {
  const a = localPerson(s, id) ?? walkers.find((p) => p.key === id)
  const f = company(s)
  if (
    !f ||
    a?.port !== s.port ||
    f.crew.length >= 2 ||
    f.friends[id] ||
    s.ship.food < 12 ||
    s.port < 0 ||
    aboard(s, id)
  )
    return false
  s.ship.food -= 8
  f.friends[id] = true
  log(s, 'Shared supper with ' + a.name)
  return true
}
export function part(s, key) {
  const f = company(s),
    n = f?.crew.findIndex((p) => p.key === key)
  if (!f || n < 0 || s.port < 0 || s.skiff) return false
  const [p] = f.crew.splice(n, 1)
  ;(f.former ??= {})[p.key] = p
  if (key.startsWith('master-')) {
    const c = f.captains[Number(key.slice(7))]
    c.retired = false
    c.port = s.port
    c.wake = day(s) + 3
    plan(s, c)
  }
  log(s, p.name + ' went ashore at ' + place(s.port))
  return true
}
export function feed(s, type) {
  const f = company(s)
  if (!f || s.port < 0 || s.skiff || !['parrot', 'monkey'].includes(type)) return false
  const p = animal(s, s.port, type)
  if (aboard(s, p.key)) return false
  if (f.crew.length >= 2) return false
  if (!f.fed[p.key]) {
    if (s.ship.food < 5) return false
    s.ship.food -= 4
    f.fed[p.key] = true
    return true
  }
  return enrol(s, p)
}
export function payCrew(s) {
  const f = company(s)
  if (!f) return
  for (const p of f.crew) {
    p.voyages++
    if (p.role === 'monkey') s.ship.food = Math.min(100, s.ship.food + 6)
    if (p.role === 'carpenter') s.ship.hull = Math.min(100, s.ship.hull + 9)
    if (!p.visited && p.wish === s.port) {
      p.visited = true
      p.loyalty++
      p.wage = Math.max(0, p.wage - 1)
      log(
        s,
        p.name + ' reached ' + place(s.port) + '. ' + (p.wage ? 'Future wage reduced.' : 'At home aboard.'),
      )
    }
  }
}

// Every posting belongs to a named ship. Signing copies the conditions,
// so a master leaving harbour never moves the goalposts on a delivery.
export function offers(s, c) {
  const f = company(s)
  if (!f || !c || c.wreck || c.retired || c.relation <= -3) return []
  const leg = s.ship.trade.legs
  const i = c.port
  if (i < 0) return []
  const n = roll(s, c.id, leg, 'papers')
  const to = c.to === i ? (i + 1) % 12 : c.to
  const seal = c.id + '-' + leg
  const local = localKeys(i)
  const key = local[n % local.length]
  const days = Math.ceil(lane(i, to).miles / 100) + 13
  const list = []
  function add(kind, fields) {
    const id = seal + '-' + kind
    if (f.settled[id] || f.jobs.some((q) => q.id === id)) return
    list.push({ id, kind, by: c.id, from: i, to, due: day(s) + days, ...fields })
  }
  const tip = Math.max(0, c.relation) * 2
  const destGoods = localKeys(to)
  const k = destGoods[(n >>> 4) % destGoods.length]
  const fresh = Object.keys(f.charts)
    .map(Number)
    .filter((j) => j !== i && day(s) - f.charts[j].day <= 48 && f.charts[j].day > (c.bought?.[j] ?? 0))
    .sort((a, b) => f.charts[b].day - f.charts[a].day)
  const intel = fresh[0] ?? to
  const rival = captainsAt(s, i).find((b) => b !== c && b.relation < 2 && !f.jobs.some((j) => j.by === b.id))
  const foe = n % 3 === 2 && rival ? 'rival' : n % 3 === 1 ? 'patrol' : 'raider'
  const raider = ['Black Fin', 'Hookbill', 'Reef Heron', 'The Three Brothers', 'Red Wake', 'Needlefish'][
    (n >>> 9) % 6
  ]
  const premium = c.quoteLeg === leg ? c.quote : tip
  if (c.id >= 12 && (leg + c.id) % 2 === 0) {
    const spices = [21, 25, 22, 13, 15, 27, 30, 32, 39, 44, 48, 53, 54].filter((k) => homeOf(k) !== i)
    const spice = spices[(n >>> 6) % spices.length]
    const source = homeOf(spice)
    add('freight', {
      key: spice,
      pay: goodsForSale[spice][1] + 36 + premium,
      to: i,
      source,
      due: day(s) + Math.ceil(lane(i, source).miles / 100) * 2 + 22,
    })
  } else add('freight', { key, pay: goodsForSale[key][1] + 13 + (n % 10) + premium })
  add('news', { to: intel, pay: 8 + (n % 6) + tip, due: day(s) + Math.ceil(lane(i, intel).miles / 100) + 15 })
  if (!f.settled['mate-' + c.id])
    add('mate', { key: k, pay: 0, to: intel, due: day(s) + Math.ceil(lane(i, intel).miles / 100) + 15 })
  if (!f.jobs.some((q) => q.kind === 'guard') && !f.settled['guard-' + leg]) {
    add('guard', {
      to: i,
      foe,
      raider,
      target: foe === 'rival' ? rival.id : null,
      pay: foe === 'raider' ? 26 : 33,
      due: day(s) + 6,
    })
  }
  return list
}
const patrols = [
  'Dutch Company patrol',
  'Portuguese guardship',
  'Mughal customs boat',
  'Portuguese guardship',
  'Portuguese guardship',
  'Yemeni customs boat',
  'Omani patrol',
  'Mughal customs boat',
  'English Company patrol',
  'Acehnese patrol',
  'Dutch Company patrol',
  'Dutch Company patrol',
]
export const targetName = (s, j) =>
  j.foe === 'rival'
    ? s.company.captains[j.target].ship
    : j.foe === 'patrol'
      ? patrols[j.from]
      : (j.raider ?? 'Black Fin')
export const validLot = (s, j) =>
  s.ship.trade.lots.find((l) => l.key === j.key && !l.owed && !l.wet && !pledged(l))
export const validIntel = (s, j) => {
  const seen = s.company.charts[j.to]?.day
  return seen != null && day(s) - seen <= 48 && seen > (s.company.captains[j.by].bought?.[j.to] ?? 0)
}
export function availableHere(s, c) {
  if (!c || c.retired || c.wreck) return false
  if (s.port >= 0) return c.port === s.port && !s.country
  return !!s.waters?.ships.some((b) => b.master === c.id && b.hp > 0 && Math.hypot(b.x - s.x, b.z - s.z) < 16)
}
export function accept(s, id) {
  const f = company(s),
    c = f?.captains[Number(id.split('-')[0])]
  if (!f || !availableHere(s, c) || f.jobs.length >= 3) return false
  const j = offers(s, c).find((q) => q.id === id)
  if (!j || f.jobs.some((q) => q.by === j.by && q.kind === j.kind)) return false
  if (
    j.kind === 'guard' &&
    (s.port < 0 ||
      (!s.waters?.ships.some((b) => b.id === 'lane-1' && b.hp > 0 && !b.withdrawn) && s.waters?.ships.length))
  )
    return false
  f.jobs.push(j)
  if (j.kind === 'guard') bindTarget(s, s.waters?.ships)
  if (j.kind === 'freight' || (j.kind === 'news' && !validIntel(s, j)))
    s.destination = j.source != null && !validLot(s, j) ? j.source : j.to
  log(s, c.name + ' · gave your word until day ' + j.due)
  return true
}
export function finish(s, j, ok, note) {
  const f = s.company,
    c = f.captains[j.by]
  if (!f.jobs.includes(j)) return false
  f.jobs.splice(f.jobs.indexOf(j), 1)
  f.settled[j.id] = true
  if (j.kind === 'guard') {
    const b = s.waters?.ships.find((b) => b.job === j.id)
    if (b) {
      if (!ok && b.beforeJob && b.hp > 0) {
        Object.assign(b, b.beforeJob)
        s.waters.appearance = (s.waters.appearance || 0) + 1
      }
      delete b.beforeJob
      delete b.job
      delete b.threshold
    }
  }
  if (ok) {
    vouch(s, 'captain', c.name)
    earn(s, 12, 'Promise kept')
    s.coins += j.pay
    if (j.kind !== 'freight') s.ship.trade.profit += j.pay
    if (j.kind === 'guard') f.settled['guard-' + s.ship.trade.legs] = true
    // The factor sells on the parcel. Premiums and intelligence come out of working capital.
    c.cash = Math.max(0, c.cash - j.pay + (j.kind === 'freight' ? goodsForSale[j.key][1] : 0))
  }
  remember(s, c, ok ? 2 : -2, note + (ok && j.pay ? ' · +' + j.pay + ' silver' : ''))
  return true
}
export function fulfil(s, id, method) {
  const f = company(s),
    j = f?.jobs.find((q) => q.id === id)
  if (!j || day(s) > j.due) return false
  const c = f.captains[j.by]
  if (method === 'break') return finish(s, j, false, 'You broke your word')
  if (s.port < 0 || s.skiff || s.country) return false
  const lot = validLot(s, j)
  if (j.kind === 'freight' && method === 'lot' && lot && j.to === s.port) {
    s.ship.trade.lots.splice(s.ship.trade.lots.indexOf(lot), 1)
    s.ship.trade.profit += j.pay - lot.cost
    deliver(s, j.key, s.port)
    return finish(s, j, true, goodsForSale[j.key][0] + ' delivered to my factor at ' + place(j.to))
  }
  if (j.kind === 'mate') {
    if (method === 'lot' ? !lot : method !== 'news' || !validIntel(s, j)) return false
    if (f.settled['mate-' + j.by] || !enrol(s, mate(s, c))) return false
    if (method === 'lot') {
      s.ship.trade.lots.splice(s.ship.trade.lots.indexOf(lot), 1)
      s.ship.trade.profit -= lot.cost
      c.cash += goodsForSale[j.key][1]
    }
    f.settled['mate-' + j.by] = true
  } else if (j.kind !== 'news' || method !== 'news' || !validIntel(s, j)) return false
  if (method === 'news') {
    ;(c.bought ??= {})[j.to] = f.charts[j.to].day
    c.intel = j.to
  }
  return finish(
    s,
    j,
    true,
    method === 'news' ? 'Received your account of ' + place(j.to) : 'Introduced you to ' + mate(s, c).name,
  )
}
export function hireCaptain(s, id) {
  const c = s.company?.captains[id]
  if (
    !c ||
    !availableHere(s, c) ||
    s.port < 0 ||
    c.relation < 3 ||
    s.company.jobs.some((j) => j.by === id || j.target === id)
  )
    return false
  if (!enrol(s, person(s, 'master-' + id, c.name, c.home, 'pilot', 'Master of ' + c.ship))) return false
  c.retired = true
  // The mate takes over any paid cargo at cost. It stays with that ship.
  if (c.loaded) c.cash += goodInfo(c.cargo).cost * c.loaded
  delete c.loaded
  const b = s.waters?.ships.find((b) => b.master === id)
  if (b) {
    delete b.master
    delete b.patch
    delete b.manifest
    s.waters.appearance = (s.waters.appearance || 0) + 1
    b.name = mate(s, c).name + ' · ' + c.ship
  }
  return true
}
export function bindMaster(s, b, c) {
  if (!c) return
  Object.assign(b, vessel(s, c))
  Object.assign(b, {
    master: c.id,
    home: c.home,
    name: shipName(c),
    patch: c.paint,
    manifest: c.loaded ? c.cargo : null,
    ...(c.loaded ? { hold: c.loaded } : {}),
    cargo: homeOf(c.cargo),
    to: c.to,
    cloth: c.paint % 3,
    arm: c.arm,
    hp: Math.max(1, Math.round((b.max * c.hp) / 100)),
    mood: 0,
  })
}
export function bindTarget(s, ships) {
  const f = s.company,
    j = f?.jobs.find((q) => q.kind === 'guard')
  const b = ships?.find((b) => b.id === 'lane-1')
  if (!b || !j || s.waters?.i !== j.from || ships.some((q) => q.job === j.id)) return
  // A spare lane is reserved for interventions. Do not clone a known rival.
  const target = j.target != null ? (ships.find((q) => q.master === j.target) ?? b) : b
  if (target.master !== j.target) {
    target.beforeJob = Object.fromEntries(
      [
        'name',
        'kind',
        'arm',
        'angry',
        'home',
        'master',
        'manifest',
        'patch',
        'hold',
        'cargo',
        'to',
        'cloth',
        'mood',
        'hp',
        'max',
        'skill',
        'shape',
        'crew',
      ].map((k) => [k, target[k] ?? null]),
    )
  }
  if (j.target != null) bindMaster(s, target, f.captains[j.target])
  else {
    delete target.master
    Object.assign(target, {
      shape: j.foe === 'raider' ? 'galley' : 'pinnace',
      skill: 'escort',
      name: targetName(s, j),
      kind: j.foe === 'raider' ? 'Corsair' : 'Patrol pinnace',
      home: j.from,
      arm: j.foe === 'raider' ? 'hook' : 'chase',
      angry: j.foe === 'raider',
    })
  }
  s.waters.appearance = (s.waters.appearance || 0) + 1
  target.job = j.id
  target.threshold = Math.max(0, target.hp - 36)
}
export function recordHit(g, b, blame) {
  const s = g.s,
    f = s.company
  if (!f) return
  const c = f.captains[b.master]
  if (c) {
    c.hp = (100 * b.hp) / b.max
    if (!b.hp) c.wreck = true
    if (blame && b.grudge !== s.ship.trade.legs) {
      b.grudge = s.ship.trade.legs
      remember(s, c, -4, 'You fired on my ship')
      for (const j of [...f.jobs]) if (j.by === c.id) finish(s, j, false, 'I withdrew my order')
    }
  }
  const j = f.jobs.find((q) => q.kind === 'guard' && q.id === b.job)
  if (!j || !blame || b.hp > b.threshold || day(s) > j.due) return
  b.withdrawn = true
  b.angry = false
  delete b.defend
  finish(s, j, true, targetName(s, j) + ' driven off')
  g.notice(targetName(s, j) + ' yields · +' + j.pay + ' silver')
}
export function takeNotice(s, b, op) {
  const c = s.company?.captains[b.master]
  if (!c) return
  const key = s.ship.trade.legs + '-' + op
  if (c.lastDeal?.includes(key)) return
  ;(c.lastDeal ??= []).unshift(key)
  c.lastDeal.length = Math.min(c.lastDeal.length, 6)
  if (op === 'peace') c.relation = Math.max(-1, c.relation)
  remember(
    s,
    c,
    op === 'peace' ? 0 : op === 'aid' || op === 'share' ? 2 : 1,
    {
      aid: 'You shared water',
      share: 'You shared water',
      peace: 'You paid for safe conduct',
      sell: 'Bought your cargo',
      freight: 'Sold you freight',
      stores: 'You bought provisions',
    }[op],
  )
}
export function arrival(s, q) {
  const f = company(s)
  const c = f.captains[q.rival?.master]
  if (c && c.trip === q.rival.trip && !c.wreck && !c.retired) {
    if (c.port >= 0) c.at = c.port
    c.port = -1
    c.wake = day(s) + 1
    if (q.aided) remember(s, c, 2, 'You took my ship in tow')
  }
  advanceFleet(s)
  for (const k of Object.keys(f.settled)) if (/^(?:guard|\d+)-\d+/.test(k)) delete f.settled[k]
  if (q.wages) log(s, 'Paid ' + q.wages + ' silver to the crew')
}
// What the port's own merchant has heard of the others. Letters come straight
// from a port where the player is known. Other word waits for a ship.
function post(s, i) {
  for (const { id } of entries) {
    if (id === i) continue
    const known = rankIn(s, id) >= 2
    const late = known ? 0 : 8 + (roll(s, 'post', i, id, s.ship.trade.legs) % 25)
    hear(s, id, s.ship.day - wordTime(i, id) - late, known ? 'a letter' : '')
  }
}
export function ashore(s) {
  // What was expected here, to set beside what is offered.
  s.ship.trade.hoped = { port: s.port, word: s.ship.trade.heard?.[s.port] ?? null }
  advanceFleet(s)
  post(s, s.port)
  visit(s, s.port)
  payCrew(s)
  const f = s.company
  if (s.ship.trade.night === 'witness' && !f.settled.kaveri) f.kaveri = true
}
// Do not award a recruit for attacking a ship and then rescuing its people.
export function survivor(s, b) {
  const f = s.company
  if (!f || b.blame || f.rescued) return
  const key = 'survivor-' + b.home + '-' + s.ship.trade.legs
  if (f.settled[key]) return
  const n = roll(s, key, 'rescue')
  f.rescued = person(s, key, names[b.home][n % 6], b.home, human[(n >>> 3) % 6], 'Rescued at sea')
  log(s, f.rescued.name + ' survived the wreck. Ask about a berth in port.')
}
export function hireSurvivor(s) {
  const f = s.company
  if (!f?.rescued || !enrol(s, f.rescued)) return false
  f.settled[f.rescued.key] = true
  delete f.rescued
  return true
}
export function questMate(s) {
  if (!s.company?.kaveri || s.company.settled.kaveri || !enrol(s, localPerson(s, '8-5'))) return false
  s.company.settled.kaveri = true
  return true
}
