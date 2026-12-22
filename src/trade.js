import { vouch, present } from './goodname.js'
import { company, arrival, ashore, hands, wages } from './company.js'
import { deliver, accounts, loadFreight, priceAt, settle, stamp, reserve, inspect } from './commerce.js'
import { fullHold, capacityOf, prepareHold } from './hold.js'
import { arriveAtBar, portWatch, finishLanding, sailingTerms, onDecision, loadNightBoat } from './landfall.js'
import { carried } from './consignments.js'
import { markFor } from './country.js'
import { portPlan } from './portPlan.js'
import { lane } from './seaLanes.js'
import { overseas, entries, homeOf, foreign } from './gazetteer.js'
import { fairway } from './pilotage.js'
import { bank, allPorts as ports, regionOf, site, landHeight, solid, inland } from './coasts.js'
import { banks } from './banks.js'
const { min, max, round, hypot, sin, cos } = Math
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const goodsForSale = [
  ['Seed pearls', 42, 0, 96, 77],
  ['Coir rope', 18, 0, 44, 40],
  ['Printed cotton', 36, 87, 0, 66],
  ['Bottled cordials', 57, 104, 0, 120],
  ['Indigo cakes', 31, 62, 82, 0],
  ['Cotton yarn', 19, 56, 41, 0],
  // A completed commission earns the right to carry one of these lots.
  ['Chank shells', 32, 0, 88, 84],
  ['Black pepper', 56, 125, 0, 136],
  ['Thatta cloth', 44, 112, 108, 0],
]
// The first nine IDs are part of old cargo manifests, including three warrants.
for (const {
  wares: [a, p, b, q],
} of overseas)
  goodsForSale.push([a, p], [b, q])
for (const [k, g] of goodsForSale.entries()) {
  for (const { id } of entries) {
    if (g[id + 2] != null) continue
    const from = homeOf(k)
    const distance = lane(from, id).miles
    g[id + 2] =
      id === from ? 0 : round(g[1] * (1.56 + Math.min(1.47, distance / 1960) + 0.14 * ((id + k * 5) % 4)))
  }
}
// Each pair names an import for the second and third dealers at a port.
// An introduction before sale unlocks their premium on one matching lot.
const orders = [
  [19, 3],
  [10, 20],
  [17, 1],
  [11, 17],
  [15, 0],
  [4, 0],
  [19, 5],
  [1, 3],
  [20, 24],
]
export function requestFor(s, i) {
  const p = foreign(i)
  if (!p) return null
  const t = s.ship.trade
  const j =
    t.lock?.to === i && t.lock.buyer != null ? t.lock.buyer : (s.seed + i + Math.floor(t.legs / 2)) & 1
  const [buyer, , shop] = p.contacts[j + 1]
  const key = orders[i - 3][j]
  const [item, cost] = goodsForSale[key]
  const bonus = round(cost * 0.55) + 7
  const aboard = t.lots.some((l) => l.key === key && !l.hire && !l.reserved)
  return {
    buyer,
    shop,
    key,
    item,
    j,
    bonus,
    aboard,
    source: entries[homeOf(key)].name,
    signed: aboard && t.introduction === i + '-' + j + '-' + t.legs,
  }
}
export function showSample(s, j) {
  const order = requestFor(s, s.port)
  if (!order?.aboard || order.signed || j !== order.j) return false
  s.ship.trade.introduction = s.port + '-' + j + '-' + s.ship.trade.legs
  return order
}
export const skippers = ['Mari', 'Antão', 'Hamid']
export const outposts = banks.map((list, i) =>
  list
    .filter((b) => b[6])
    .map(([u, v, , , , , name], j) => ({ ...site(i, u, v), i, j, name, key: i + '-' + j })),
)
for (const p of overseas) outposts.push([])
export function markers(q) {
  return [
    [-10, 3],
    [1, 10],
    [10, 1],
  ].map(([x, z], j) => ({ x: q.x + x, z: q.z + z, j }))
}
export function taskMarker(s) {
  const t = s.ship.trade,
    w = t.work,
    q = outposts[s.port]?.[t.stop - 1]
  if (!q || s.goal !== 'anchorage' || w?.key !== q.key) return
  return markers(q).find((p) => !(w.mask & (1 << p.j)))
}
function tide(s, j) {
  return sin(s.time * 2.75 + j * 1.9)
}
export function taskLabel(s, p) {
  const k = s.ship.trade.work?.key
  if (k === '1-1') return tide(s, p.j) < 0.06 ? 'Ebb · open sluice' : 'Flood · wait for ebb'
  return {
    '0-0': 'Lift oyster basket',
    '0-1': 'Take a chank',
    '0-2': 'Carry the salt',
    '1-0': 'Coil mooring rope',
    '1-2': 'Recover timber',
  }[k]
}
export function settleMarker(g) {
  const s = g.s,
    p = taskMarker(s)
  if (!p || distance(p, s) > 2.25 || g.jumpCount) return false
  if (s.ship.trade.work.key === '1-1' && tide(s, p.j) >= 0.06) {
    g.notice('Wait until the tide turns')
    return false
  }
  s.ship.trade.work.mask |= 1 << p.j
  g.emit('pluck', p.j + 2)
  g.notice(p.j === 2 ? 'Return to the keeper' : p.j + 1 + ' of 3 · follow the next marker')
  g.emit('save')
  return true
}
export const at = (i, x, d) => ({ x: ports[i].x + x, z: ports[i].z + ports[i].sign * d })
// The coastal run to Goa comes upriver from the west, then turns into the quay.
export function channel(i, side, d) {
  if (i !== 1) return at(i, side, d)
  return at(i, (d - 24) * 0.866 + side * 0.5, 24 + (d - 24) * 0.5 - side * 0.866)
}
export const gate = (i) => (i === 1 ? at(i, 188, 93) : channel(i, 0, 236))
export const reefs = [
  [
    [-42, 86, 6],
    [48, 52, 4],
    [70, 127, 8],
    [-145, 59, 7],
    [162, 89, 9],
    [-119, -8, 6],
    [-57, 129, 4],
  ],
  [
    [37, 91, 5],
    [-43, 58, 6],
    [56, 115, 4],
    [-98, 93, 6],
    [148, 31, 7],
    [-35, 127, 6],
    [181, 57, 7],
  ],
  [],
].map((row, i) => row.map(([x, d, r]) => ({ ...at(i, x, d), r })))
// A broken lighter's stores drift either side of the departure channel.
// The three pickups stay exhausted until the next passage, including on reload.
// Local shoals keep the central fairway navigable. The open Madras
// roadstead has no rock barriers in front of the surf landing.
const shoals = [
  [
    [-72, -68, 5.5],
    [96, -125, 4],
    [-38, -148, 4],
  ],
  [
    [61, -89, 5.4],
    [-68, -72, 4.5],
  ],
  [
    [-102, -98, 4],
    [88, -122, 4.7],
  ],
  [
    [-117, -92, 7],
    [131, -112, 9],
    [-38, -73, 3],
  ],
  [
    [-88, -73, 4.5],
    [122, -69, 3],
  ],
  [],
  [
    [107, -113, 3],
    [-96, -82, 4.5],
  ],
  [
    [-72, -84, 5.4],
    [75, -162, 3],
  ],
  [
    [-123, -135, 3],
    [144, -156, 4],
  ],
]
for (const row of shoals) reefs.push(row.map(([x, z, r]) => ({ x, z, r })))
export function drift(s, i, j) {
  const phase = s.seed + i * 2 + s.ship.trade.legs
  const side = (phase % 2 ? 1 : -1) * [1, -1, 1][j]
  return channel(i, side * (11 + 3 * sin(phase * 2 + j) + 2 * cos(0.37 * s.time + j)), [62, 124, 183][j])
}
export function traffic(i, t) {
  const f = t * 0.059 + i
  return {
    ...at(i, -26 + 7 * sin(f), 52 + 14 * cos(f)),
    angle: Math.atan2(7 * cos(f), -ports[i].sign * 14 * sin(f)),
  }
}
export function ensureTrade(s) {
  const h = s.ship
  if ((s.atlas ?? 1) < 2) {
    // Old saves share one sea. Recover a ship in transit at its own harbour.
    if (s.port === -1) {
      const p = ports[h.from]
      Object.assign(s, {
        ...p.dock,
        heading: p.sign === 1 ? Math.PI : 0,
        yaw: p.sign === 1 ? Math.PI : 0,
        moor: null,
      })
      h.run = null
    } else {
      const dz = [0, 1000, -1000][s.port]
      s.z += dz
      if (s.moor) {
        s.moor.z += dz
        s.moor.beach.z += dz
      }
    }
    s.atlas = 2
  }
  h.trade ??= {
    lots: [],
    legs: 0,
    profit: 0,
    charts: [],
    calls: {},
    clear: [],
    lifetime: 0,
    guide: {},
    demand: {},
    chain: 0,
  }
  if (s.atlas === 2) {
    // Old Goa's southern beaches are now inland. Move only invalid positions,
    // and retain the manifest, sales and current watch.
    if (regionOf(s) === 1) {
      const p = ports[1]
      if (s.port === -1 && !h.trade.crossing && bank(1, s.x, s.z) > -2) {
        Object.assign(s, channel(1, 0, 206), { heading: -Math.PI / 3, yaw: -Math.PI / 3 })
        if (h.trade.approach) Object.assign(h.trade.approach, { index: 0, marks: 0, elapsed: 0 })
      }
      if (s.port === 1 && !s.room && !s.below && !s.trial) {
        const stranded = s.moor && bank(1, s.moor.x, s.moor.z) > -2
        if (stranded || bank(1, s.x, s.z) < -18 || solid(1, ...inland(1, s.x, s.z))) {
          Object.assign(s, { x: p.x, z: p.z + 21, y: 1.24, heading: 0, yaw: 0, moor: null })
        } else if (landHeight(1, s.x, s.z) > s.y + 0.38) s.y = landHeight(1, s.x, s.z)
      }
    }
    s.atlas = 3
  }
  prepareHold(s)
  company(s)
  if (s.openVoyage) for (const lot of h.trade.lots) if (!lot.id) stamp(s, lot)
  return h.trade
}
export const farPort = (i) => (i === 0 ? 1 : 0)
export function location(s) {
  const i = regionOf(s)
  return outposts[i].find((q) => distance(s, q) < 4.2)
}
export function station(s) {
  return s.port >= 0 && !s.country && !s.room && !s.below && distance(s, ports[s.port].market) < 4.1
}
export function offer(s, key, to, legs = s.ship.trade.legs) {
  const t = s.ship.trade,
    g = goodsForSale[key],
    base = g[2 + to]
  if (s.openVoyage) return priceAt(s, key, to, g[1])
  if (!base) return 0
  const roll = (s.seed + legs * 7 + key * 3 + to * 5) % 11
  const glut = t.demand[to + '-' + key] ?? -10
  const demand = glut >= legs - 2 ? 0.76 : roll < 3 ? 1.25 : roll < 6 ? 0.91 : 1
  return round(base * demand * (s.id === 2 ? 1.1 : 1) * (s.kit.coat === 'broker' ? 1.07 : 1))
}
export function slots(t) {
  return capacityOf(t)
}
function lotBid(base, index) {
  return round(base * [1, 0.77, 0.57, 0.45][Math.min(index, 3)])
}
export function bid(s, key, to) {
  if (s.openVoyage)
    return priceAt(
      s,
      key,
      to,
      goodsForSale[key][1],
      s.ship.trade.lots.filter((l) => l.key === key && !l.hire).length,
    )
  return lotBid(offer(s, key, to), s.ship.trade.lots.filter((l) => l.key === key).length)
}
export function returnLot(s) {
  const t = s.ship.trade,
    lot = t.lots.at(-1)
  if (!station(s) || lot?.from !== s.port || lot.reserved || lot.sailed || lot.advanced) return false
  if (lot.warrant) t.warrants[lot.from]++
  else if (!lot.owed) s.coins += lot.cost
  t.lots.pop()
  if (lot.resin) t.batch = Math.max(0, t.batch - 1)
  if (!t.lots.length) s.goal = 'auto'
  return true
}
export function buy(s, key) {
  const t = ensureTrade(s),
    g = goodsForSale[key]
  if (!station(s) || !g || (s.openVoyage ? fullHold(s) : t.lots.length >= slots(t))) return false
  if (key >= 6 && key < 9) {
    if (key !== 6 + s.port || !(t.warrants?.[s.port] > 0)) return false
    t.warrants[s.port]--
    t.lots.push({ key, from: s.port, cost: g[1], owed: g[1], warrant: true })
  } else {
    if (s.port !== homeOf(key)) return false
    const credit = s.coins < g[1]
    if (credit && (t.lots.length || (key >= 9 ? key % 2 === 1 : key % 2 === 0))) return false
    if (!credit) s.coins -= g[1]
    t.lots.push({ key, from: s.port, cost: g[1], owed: credit ? g[1] + 5 : 0 })
  }
  if (s.openVoyage) stamp(s, t.lots.at(-1))
  else t.cleared = null
  s.goal = 'outward'
  return true
}
export function commissionLot(s, to) {
  if (!station(s) || !loadFreight(s, to)) return false
  stamp(s, s.ship.trade.lots.at(-1))
  return true
}
export function marketAction(s, op, id, to) {
  if (!s.openVoyage || !station(s)) return false
  const l = s.ship.trade.lots.find((l) => l.id === id)
  if (op === 'carry') return commissionLot(s, to)
  if (op === 'sell') return sellLots(s, id)
  if (op === 'reserve') return !!l && reserve(s, l, to)
  if (op === 'night') return loadNightBoat(s, id)
  if (op === 'wrap' && l?.wet && s.coins >= 4) {
    s.coins -= 4
    l.wet = false
    l.baseCost = l.cost
    l.cost += 4
    return true
  }
  return inspect(s, id, op)
}
export function invoice(s, to, only = null) {
  if (s.openVoyage) return accounts(s, to, requestFor(s, to), only)
  const t = s.ship.trade
  const rows = t.lots.filter((q) => q.from !== to)
  const locked = t.lock?.to === to ? t.lock : null
  let gross = 0,
    cost = 0,
    debt = 0
  const counts = {}
  for (const lot of rows) {
    const index = counts[lot.key] ?? 0
    gross += lotBid(locked?.offers[lot.key] ?? offer(s, lot.key, to), index)
    counts[lot.key] = index + 1
    cost += lot.cost
    debt += lot.owed
  }
  const fee = locked?.fee || 0
  const order = requestFor(s, to)
  const extra = order?.signed ? order.bonus : 0
  const premium = (locked?.bonus || 0) + extra
  return {
    gross,
    cost,
    count: rows.length,
    origins: rows.map((l) => l.from),
    debt,
    fee,
    premium,
    cash: gross - debt - fee + premium,
    profit: gross - fee - cost + premium - rows.reduce((n, q) => n + (q.owed ? q.owed - q.cost : 0), 0),
  }
}
export function sellLots(s, only = null) {
  if (!station(s)) return false
  if (s.openVoyage) return settle(s, invoice(s, s.port, only), requestFor(s, s.port))
  const v = invoice(s, s.port),
    t = s.ship.trade
  if (!v.count) return false
  s.coins += v.cash
  s.earned += max(0, v.profit)
  t.profit += v.profit
  for (const q of t.lots) if (q.from !== s.port) t.demand[s.port + '-' + q.key] = t.legs
  t.lots = t.lots.filter((q) => q.from === s.port)
  t.lock = null
  t.introduction = null
  const back = t.lastSale === 1 && s.port === 0 && t.started && t.arrival?.from === 1 && t.arrival.to === 0
  if (s.port === 1) {
    t.started = t.arrival?.from === 0 && t.arrival.to === 1
    t.outProfit = v.profit
  }
  if (back) {
    t.lifetime++
    v.trip = v.profit + (t.outProfit || 0)
    t.best = Math.max(t.best || 0, v.trip)
    t.started = false
  }
  t.lastSale = s.port
  t.cleared = { ...v, back }
  s.goal = 'auto'
  return true
}
export function schedule(s, to, fast) {
  const i = regionOf(s),
    h = s.ship,
    t = h.trade
  const known = t.charts.includes(i + '-' + to)
  const long = i + to === 2
  const extended = s.openVoyage || i >= 3 || to >= 3
  const miles = lane(i, to).miles
  // The game year comprises two sailing seasons. Weight north/south
  // travel as well as longitude on the African and Indian coasts.
  const southwest = (Math.floor(h.day) + s.seed) % 360 < 180
  const season = extended ? (southwest ? 'SW monsoon' : 'NE monsoon') : null
  const projection = entries[to].lon - entries[i].lon + 0.63 * (entries[to].lat - entries[i].lat)
  const following = extended
    ? southwest === projection > 0
    : (Math.floor(h.day / 9) + s.seed) % 2 === (to > i ? 0 : 1)
  const days = Math.max(
    3,
    (extended ? Math.max(6, Math.round(miles / 100) + 2) : long ? 13 : i + to === 3 ? 7 : 9) +
      (following ? -2 : 1) +
      (fast ? -2 : 2) -
      (known ? 1 : 0),
  )
  // Long routes include calls for fresh water. Charge stores for the longest leg.
  const calls = extended
    ? Math.max(0, Math.ceil(days / (s.openVoyage && t.deck === 'jars' ? 39 : 24)) - 1)
    : 0
  const stores = Math.ceil(days / (calls + 1))
  const special = carried(s)
  const food = max(0, Math.ceil(stores * 2 * (1 - 0.25 * hands(s, 'cook'))) + (special?.food ?? 0)),
    water = max(0, stores * 3 + (special?.water ?? 0))
  const v = invoice(s, to)
  const terms = s.openVoyage ? sailingTerms(s, i, to, fast, days) : null
  const fee = terms
    ? max(0, terms.fee - 5 * hands(s, 'purser'))
    : !fast && v.count
      ? min(12, max(0, v.cash))
      : 0
  const bonus = !terms && fast && v.count ? 10 + 6 * v.count : 0
  const risk = (s.seed + Math.floor(t.legs / 2) + to) % 3
  const riskName = ['Sail astern', 'Fever aboard', 'Squall line'][risk]
  const pass = !!t.guide[i]
  const pay = wages(s)
  const ok =
    s.coins >= pay &&
    (terms?.sponsored ||
      (h.water >= water + (fast ? 12 : 6) && h.food >= food + (fast ? 8 : 4) && h.hull >= 12))
  return {
    to,
    from: i,
    miles,
    calls,
    season,
    ...terms,
    fast,
    known,
    days,
    food,
    water,
    bonus,
    fee,
    ok,
    risk,
    riskName,
    pass,
    following,
    wages: pay,
    profit: v.profit - fee + bonus - pay,
    count: v.count,
  }
}
export function offshore(s) {
  if (s.skiff) return false
  const i = regionOf(s),
    p = ports[i],
    side = Math.abs(s.x - p.x)
  const d = (s.z - p.z) * p.sign
  if (i >= 3) return d > 222 || (side > 276 && d > 55)
  if (i === 1) return ((s.x - p.x >= 171 && d > 74) || side > 433 || d > 320) && bank(i, s.x, s.z) < -8
  return ((d >= 223 && side < 74) || side > 447 || d > 322 || d < -306) && bank(i, s.x, s.z) < -8
}
export function castOff(g, to, fast) {
  const s = g.s,
    h = s.ship,
    t = h.trade
  if (s.port !== -1 || !ports[to] || regionOf(s) === to || !offshore(s) || h.run || t.crossing || t.approach)
    return false
  const q = schedule(s, to, fast)
  if (!q.ok) return false
  if (q.wages) s.coins -= q.wages
  if (s.openVoyage && t.lock?.fee) {
    // A captain who carries a parcel onward still owes for the first passage.
    const paid = Math.min(s.coins, t.lock.fee)
    s.coins -= paid
    t.profit -= paid
    q.fee += t.lock.fee - paid
    t.lock.fee = 0
  }
  if (s.openVoyage && t.arrival?.rival && !t.lostSail && !t.arrival.rival.sold) {
    const r = t.arrival.rival
    deliver(s, r.key, 9, r.quantity)
    r.sold = true
  }
  if (q.sponsored) {
    h.water = Math.max(h.water, q.water + 16)
    h.food = Math.max(h.food, q.food + 10)
    h.hull = Math.max(24, h.hull)
  }
  if (s.openVoyage) for (const lot of t.lots) lot.sailed = true
  t.crossing = {
    ...q,
    phase: 'out',
    buyer: requestFor(s, to)?.j,
    offers: s.openVoyage ? null : Object.fromEntries(t.lots.map((l) => [l.key, offer(s, l.key, to)])),
  }
  g.speed = 0
  g.emit('save')
  return true
}
// Progress is durable at each choice. Supplies and the date settle together once.
export function passageChoice(g, answer) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    q = t.crossing
  if (!q || q.phase !== 'decision') return false
  if (q.merchant) return onDecision(g, q, answer)
  if (answer === 'pilot' && q.pass) {
    delete t.guide[q.from]
  } else if (answer === 'wait') {
    q.days += 2
    q.food += 4
    q.water += 6
    q.bonus = 0
  } else if (answer === 'race') {
    q.racing = true
  } else return false
  q.phase = 'in'
  g.emit('save')
  return true
}
export function advancePassage(g) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    q = t.crossing
  if (!q || q.phase === 'decision') return false
  if (q.phase === 'out' && q.fast) {
    q.phase = 'decision'
    g.emit('save')
    return true
  }
  const p = ports[q.to],
    yaw = q.to === 1 ? -Math.PI / 3 : p.sign === 1 ? 0 : Math.PI
  Object.assign(s, channel(q.to, 0, 206), { heading: yaw, yaw, y: 0, moor: null })
  s.network = true
  s.foreignSea = q.to >= 3 ? q.to : null
  h.day += q.days
  h.food -= q.food
  h.water -= q.water
  h.mode = 0
  h.chain = 0
  t.legs++
  if (s.quay) {
    delete s.quay.job
    if (s.goal === 'quay') s.goal = 'market'
  }
  t.salvage = 0
  t.lock = { to: q.to, buyer: q.buyer, offers: q.offers, fee: q.fee, bonus: q.racing ? 0 : q.bonus }
  t.approach = {
    to: q.to,
    from: q.from,
    racing: q.racing,
    risk: q.risk,
    bonus: q.bonus,
    elapsed: 0,
    marks: 0,
    index: 0,
    days: q.days,
  }
  if (q.merchant) {
    arrival(s, q)
    arriveAtBar(s, q)
    t.approach.expense = (t.approach.expense || 0) + (q.wages || 0)
  }
  const key = q.from + '-' + q.to
  if (!t.charts.includes(key)) t.charts.push(key)
  t.crossing = null
  t.declined = false
  t.stop = null
  g.local = null
  g.vx = g.vz = g.boost = g.cool = g.rudder = g.heel = 0
  g.speed = 5
  h.log.unshift(ports[q.from].name + ' → ' + p.name + ' · ' + q.days + ' days')
  h.log.length = Math.min(h.log.length, 5)
  g.emit('save')
  return true
}
export function approachMark(a) {
  if (!a || a.index >= 3) return null
  if (a.merchant) return a.cut != null && !a.past ? { x: a.cut, z: -79 } : null
  const offsets = a.racing
    ? [
        [15, -15, 9],
        [9, -9, 6],
        [12, 4, -13],
      ][a.risk]
    : [13, -12, 8]
  return channel(a.to, offsets[a.index] * (a.to ? 1 : -1), [165, 108, 56][a.index])
}
export function landed(g) {
  const s = g.s,
    t = s.ship.trade,
    a = t.approach
  if (!a) return
  if (a.merchant) {
    finishLanding(g, a)
    ashore(s)
    present(s)
    if (t.arrival?.won) vouch(s, 'sea')
    return
  }
  const extra = a.marks * 3
  const won = a.marks >= 2 && a.elapsed <= 22
  if (a.racing && !won) {
    const k = ['hull', 'food', 'water'][a.risk]
    s.ship[k] = max(1, s.ship[k] - 12)
  }
  const rush = a.racing && won ? a.bonus : 0
  if (t.lock && a.to === s.port) t.lock.bonus += rush
  s.coins += extra
  s.earned += extra
  if (carried(s)) s.goal = 'quay'
  else if (t.lots.length || s.merchant) s.goal = 'market'
  t.arrival = { ...a, won, rush, extra }
  present(s)
  if (won) vouch(s, 'sea')
  t.approach = null
  if (s.arrivalGoal) {
    s.goal = s.arrivalGoal
    s.arrivalGoal = null
  }
  g.notice(
    (a.racing
      ? (won
          ? 'Made the tide · +' + rush + ' at market'
          : 'Missed the tide · −12 ' + ['hull', 'food', 'water'][a.risk]) + ' · '
      : '') +
      a.marks +
      '/3 marks · +' +
      extra +
      ' silver',
  )
}
export function roadstead(g, dt) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    i = regionOf(s),
    p = ports[i]
  if (h.run) return
  const a = t.approach
  if (!a && s.goal === 'outward' && i < 2) {
    for (let j = 0; j < 3; j++) {
      if (t.salvage & (1 << j) || distance(s, drift(s, i, j)) > 5) continue
      t.salvage = (t.salvage || 0) | (1 << j)
      g.boost = 1.42
      g.cool = 0
      h.water = min(h.gear.tank ? 150 : 100, h.water + 5)
      h.food = min(100, h.food + 3)
      const pay = t.salvage === 7 ? 12 : 3
      s.coins += pay
      s.earned += pay
      g.emit('pluck', j + 3)
      g.notice(
        (t.salvage === 7 ? 'All three recovered' : 'Stores recovered') + ' · +' + pay + ' silver · tailwind',
      )
    }
  }
  if (s.openVoyage) portWatch(g, i, dt)
  if (a && !a.merchant) {
    a.elapsed += dt
    const m = approachMark(a)
    if (m) {
      if (distance(s, m) < 5.6) {
        a.index++
        a.marks++
        g.cool = 0
        g.boost = max(g.boost, 0.65)
        g.emit('pluck', a.marks + 2)
        g.notice('Clean pass · +3 silver · Gust ready')
      } else if ((i === 1 ? 0.866 * (s.x - m.x) + 0.5 * (s.z - m.z) : (s.z - m.z) * p.sign) < -6) a.index++
    }
  }
  t.rockWait = max(0, (t.rockWait || 0) - dt)
  for (const rock of reefs[i]) {
    const d = distance(s, rock)
    if (d > rock.r + 1) continue
    const angle = Math.atan2(s.x - rock.x, s.z - rock.z)
    s.x = rock.x + sin(angle) * (rock.r + 1)
    s.z = rock.z + cos(angle) * (rock.r + 1)
    if (!t.rockWait && g.speed > 3) {
      h.hull = max(0, h.hull - (h.gear.ribs ? 3 : 7))
      g.speed *= 0.21
      t.rockWait = 1.2
      g.emit('thud', 2)
      g.notice('Reef strike · hull ' + Math.ceil(h.hull))
    }
  }
  const open = offshore(s)
  if (!open) t.declined = false
  if (open && !t.declined && !t.crossing && !a && !(t.stop && s.goal === 'anchorage')) {
    t.declined = true
    g.speed = 0
    g.emit('passages')
  }
}
export function navigation(s) {
  const t = s.ship?.trade
  if (!t || s.ship.run) return
  const i = regionOf(s),
    p = ports[i]
  if (i >= 3) {
    if (s.port < 0) {
      if (!t.approach && s.goal === 'outward')
        return { ...gate(i), label: 'Open sea · choose passage', goal: 'outward' }
      const approach = approachMark(t.approach)
      return {
        ...(approach || p.dock),
        label: (approach ? 'Channel · ' : 'Land at ') + p.name,
        goal: 'landing',
      }
    }
    if (!s.country && (s.goal === 'outward' || s.goal === 'returnPier'))
      return { x: 0, z: -16, label: i === 8 ? 'Take the surf boat' : 'Board your boat', goal: 'outward' }
    const spot = markFor(s, portPlan(i, s.country))
    return { ...spot, label: spot.label ?? p.contacts[0][2], goal: s.goal }
  }
  if (!t.approach && t.stop && s.goal === 'anchorage') {
    const q = outposts[i][t.stop - 1]
    if (q) {
      if (s.port < 0) return fairway(s, i, { ...q, goal: s.goal, label: q.name }, reefs[i])
      const marker = taskMarker(s)
      if (marker) return { ...marker, goal: s.goal, label: q.name + ' · ' + (marker.j + 1) + ' / 3' }
      if (s.port >= 0 && ((!s.moor && distance(s, q) > 52) || distance(s, q) > 95))
        return { ...(s.moor?.beach ?? p.dock), goal: s.goal, label: 'Board for ' + q.name }
      return { ...q, goal: s.goal, label: q.name }
    }
  }
  if (s.port >= 0) {
    if (s.goal === 'market' && !s.moor)
      return { ...p.market, label: 'Trade at the striped stall', goal: s.goal }
    if (s.goal === 'market' && s.moor)
      return { ...s.moor.beach, label: 'Board for the market', goal: 'market' }
    if (s.goal === 'outward')
      return { ...(s.moor?.beach ?? p.dock), label: 'Board for open water', goal: s.goal }
    if (s.goal === 'returnPier') return { ...p.market, label: 'Trade at the striped stall', goal: 'market' }
    return
  }
  if (t.approach) {
    const a = t.approach
    if (a.elapsed > 28)
      return fairway(s, i, { ...p.dock, goal: 'landing', label: 'Land at ' + p.name }, reefs[i])
    return {
      ...(approachMark(a) ?? p.dock),
      goal: 'landing',
      label: approachMark(a) ? 'Pilot mark ' + (a.index + 1) + ' / 3 · ' + p.name : 'Land at ' + p.name,
    }
  }
  if (s.goal === 'returnPier' || s.goal === 'market')
    return fairway(s, i, { ...p.dock, label: 'Return to ' + p.name, goal: s.goal }, reefs[i])
  if (s.goal === 'outward')
    return fairway(s, i, { ...gate(i), label: 'Open sea · choose passage', goal: s.goal }, reefs[i])
}
export function callAt(g) {
  const s = g.s,
    t = s.ship.trade,
    q = location(s)
  if (!q || t.calls[q.key] === t.legs || t.work?.key !== q.key || t.work.mask !== 7) return false
  t.calls[q.key] = t.legs
  if (!t.clear.includes(q.key)) t.clear.push(q.key)
  if (t.work.bonus) s.bag.pearl = (s.bag.pearl || 0) + t.work.bonus
  if (q.j === 0) t.guide[s.port] = true
  if (q.j === 1) {
    s.bag.pearl = (s.bag.pearl || 0) + 1
  }
  if (q.j === 2) {
    s.ship.food = 100
    s.ship.water = s.ship.gear.tank ? 150 : 100
    s.ship.hull = 100
  }
  s.coins += 12
  s.earned += 12
  vouch(s, 'wild', q.name)
  t.stop = null
  t.work = null
  s.goal = 'outward'
  g.emit('silver')
  g.emit('save')
  return true
}
