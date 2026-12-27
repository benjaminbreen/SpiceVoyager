import { restoreLot, quayDay } from './daily.js'
import { daysSaved } from './skills.js'
import { fetchUp } from './aground.js'
import { hasTie } from './affiliations.js'
import { exchange } from './exchange.js'
import { toolOf } from './tools.js'
import { vouch, present } from './goodname.js'
import { company, arrival, ashore, hands, wages } from './company.js'
import {
  accounts,
  loadFreight,
  priceAt,
  settle,
  stamp,
  reserve,
  inspect,
  escrow,
  pledged,
  shelf,
  takeStock,
  freeCash,
} from './commerce.js'
import { fullHold, capacityOf, prepareHold } from './hold.js'
import {
  unloadRival,
  arriveAtBar,
  portWatch,
  finishLanding,
  sailingTerms,
  mastLight,
  onDecision,
  loadNightBoat,
} from './landfall.js'
import { carried, quoteDeck } from './consignments.js'
import { markFor } from './country.js'
import { portPlan } from './portPlan.js'
import { lane } from './seaLanes.js'
import { overseas, entries, homeOf, foreign, localKeys } from './gazetteer.js'
import { catalog } from './goods.js'
import { fairWind, southwest } from './market.js'
import { fairway } from './pilotage.js'
import { bank, allPorts as ports, regionOf, site, landHeight, solid, inland } from './coasts.js'
import { banks } from './banks.js'
const { min, max, round, hypot, sin, cos } = Math
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const goodsForSale = catalog.map((g) => (g.fixed ? [g.name, g.cost, ...g.fixed] : [g.name, g.cost]))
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
  const aboard = t.lots.some((l) => l.key === key && !pledged(l))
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
export const outposts = banks.map((list, i) =>
  list
    .filter((b) => b[6])
    .map(([u, v, , , , , name], j) => ({ ...site(i, u, v), i, j, name, key: i + '-' + j })),
)
for (const p of overseas) outposts.push([])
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
      s.moor = null
    }
    s.atlas = 2
  }
  h.trade ??= {
    lots: [],
    legs: 0,
    profit: 0,
    charts: [],
    calls: {},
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
        if (h.trade.approach) h.trade.approach.elapsed = 0
      }
      if (s.port === 1 && !s.room) {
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
  for (const lot of h.trade.lots) if (!lot.id) stamp(s, lot)
  return h.trade
}
export function station(s) {
  return s.port >= 0 && !s.country && !s.room && distance(s, ports[s.port].market) < 4.1
}
export function slots(t) {
  return capacityOf(t)
}
export function bid(s, key, to) {
  return priceAt(
    s,
    key,
    to,
    goodsForSale[key][1],
    s.ship.trade.lots.filter((l) => l.key === key && (!pledged(l) || (l.to ?? l.reserved?.to) === to)).length,
  )
}
export function canReturn(s) {
  const lot = s.ship.trade.lots.at(-1)
  return !!(
    lot &&
    station(s) &&
    lot.from === s.port &&
    !lot.reserved &&
    !lot.sailed &&
    !lot.released &&
    !lot.advanced &&
    (lot.advance || 0) <= s.coins &&
    (lot.quayDay != null || lot.shelfDay != null || lot.warrant || lot.hire || lot.share || lot.stolen)
  )
}
export function returnLot(s) {
  if (!canReturn(s)) return false
  const t = s.ship.trade,
    lot = t.lots.at(-1)
  if (lot.advance) s.coins -= lot.advance
  const sender = s.bourse?.people[lot.fundedBy]
  if (sender) sender.cash += escrow(lot)
  if (lot.warrant) t.warrants[lot.from]++
  else if (!lot.owed) s.coins += lot.cost
  restoreLot(s, lot)
  if (lot.shelfDay != null && lot.shelfDay === t.shelf?.day && t.shelf.used[lot.key] > 0)
    t.shelf.used[lot.key]--
  t.lots.pop()
  if (lot.resin) t.batch = Math.max(0, t.batch - 1)
  if (!t.lots.length) s.goal = 'auto'
  return true
}
export function buy(s, key) {
  const t = ensureTrade(s),
    g = goodsForSale[key]
  if (!station(s) || !g || fullHold(s)) return false
  if (key >= 6 && key < 9) {
    if (key !== 6 + s.port || !(t.warrants?.[s.port] > 0)) return false
    t.warrants[s.port]--
    t.lots.push({ key, from: s.port, cost: g[1], owed: g[1], warrant: true })
  } else {
    if (s.port !== homeOf(key)) return false
    const quay = quayDay(s)
    const featured = key === quay.key
    if (shelf(s, key) <= 0) return false
    const cost = featured ? quay.price : g[1]
    const credit = s.coins < cost
    if (credit && (t.lots.length || key !== localKeys(s.port)[1])) return false
    if (!credit) s.coins -= cost
    const lot = { key, from: s.port, cost, owed: credit ? cost + 5 : 0 }
    if (featured) {
      lot.baseCost = g[1]
      if (credit) lot.financed = cost
    }
    takeStock(s, lot)
    t.lots.push(lot)
  }
  stamp(s, t.lots.at(-1))
  s.goal = 'outward'
  return true
}
export function commissionLot(s, to, kind = 'carry') {
  return station(s) && loadFreight(s, to, kind)
}
// The Company's warehouse clerk has his own budget. A fresh quote is
// recomputed at signing and set aside here, just like a reserved sale.
export function companyBid(s, l) {
  if (
    !l ||
    l.released ||
    s.id !== 3 ||
    !hasTie(s, 'eic') ||
    !station(s) ||
    l.from !== s.port ||
    l.sailed ||
    l.wet ||
    pledged(l) ||
    ![7, 21].includes(l.key) ||
    s.ship.trade.lots.some((q) => q.reserved)
  )
    return 0
  const offer = priceAt(s, l.key, 8, l.baseCost ?? l.cost)
  return freeCash(s.bourse?.people['8-1']) >= offer ? offer : 0
}
// A promised sale can be called off with a payment to the buyer. After
// departure the only way to divert a joint shipment is to buy out its owner.
export function releaseTerms(s, l) {
  if (!l || !station(s)) return null
  const r = l.reserved
  const share = l.share && l.sailed
  if (!r && !share) return null
  const fundedBy = r?.funded ?? l.fundedBy,
    p = s.bourse?.people[fundedBy]
  if (!p) return null
  const name = r?.name ?? l.owner
  const cost = 4 + (share ? l.share.stake : 0)
  return { name, cost, fundedBy, refund: r?.amount ?? l.share.fee }
}
function release(s, l) {
  const offer = releaseTerms(s, l)
  if (!offer || s.coins < offer.cost) return false
  const p = s.bourse.people[offer.fundedBy]
  s.coins -= offer.cost
  l.baseCost ??= l.cost
  l.cost += offer.cost
  p.cash += offer.refund + offer.cost
  p.trust = Math.max(-4, p.trust - 1)
  // The payment is final. Don't allow a refund of it via Undo load.
  l.released = true
  delete l.reserved
  delete l.share
  delete l.owner
  delete l.fundedBy
  delete l.to
  return true
}
export function marketAction(s, op, id, to) {
  if (!station(s)) return false
  const l = s.ship.trade.lots.find((l) => l.id === id)
  if (['carry', 'share', 'extra', 'advance'].includes(op)) return id === to && commissionLot(s, to, op)
  if (op === 'release') return release(s, l)
  if (op === 'company') {
    const buyer = exchange(s).people['8-1']
    const amount = companyBid(s, l)
    if (!amount || buyer.cash < amount) return false
    buyer.cash -= amount
    l.reserved = { to: 8, name: 'Thomas', amount, funded: '8-1', company: true }
    s.destination = 8
    if (s.course && s.course.to !== 8) s.course = null
    return true
  }
  if (op === 'private') return sellLots(s, (lot) => !pledged(lot))
  if (op === 'sell') return sellLots(s, id)
  if (op === 'reserve') return !!l && reserve(s, l, to)
  if (op === 'night') return loadNightBoat(s, id)
  if (op === 'wrap' && l?.wet && s.coins >= 4) {
    s.coins -= 4
    l.wet = false
    l.baseCost ??= l.cost
    l.cost += 4
    return true
  }
  return inspect(s, id, op)
}
export function invoice(s, to, only = null) {
  return accounts(s, to, requestFor(s, to), only)
}
// What the player could sell at a port that the harbour officer takes a share of.
export const dutiable = (s, i = s.port, local = invoice(s, i)) =>
  local.taxed + (carried(s) && s.quay.lot.id !== i ? quoteDeck(s, i) : 0)
export function sellLots(s, only = null) {
  if (!station(s)) return false
  return settle(s, invoice(s, s.port, only), requestFor(s, s.port))
}
export function schedule(s, to, fast) {
  const i = regionOf(s),
    h = s.ship,
    t = h.trade
  const known = t.charts.includes(i + '-' + to)
  const miles = lane(i, to).miles
  const season = southwest(s.seed, h.day) ? 'SW monsoon' : 'NE monsoon'
  const following = fairWind(s.seed, h.day, i, to)
  const days = Math.max(
    3,
    Math.max(6, Math.round(miles / 100) + 2) +
      (following ? -2 : 1) +
      (fast ? -2 : 2) -
      (known ? 1 : 0) -
      daysSaved(s),
  )
  // Long routes include calls for fresh water. Charge stores for the longest leg.
  const calls = Math.max(0, Math.ceil(days / (t.deck === 'jars' ? 39 : 24)) - 1)
  const stores = Math.ceil(days / (calls + 1))
  const special = carried(s)
  const food = max(
      0,
      Math.ceil(stores * 2 * (1 - 0.25 * hands(s, 'cook')) * (toolOf(s).fish ?? 1)) + (special?.food ?? 0),
    ),
    water = max(0, stores * 3 + (special?.water ?? 0))
  const v = invoice(s, to)
  const terms = sailingTerms(s, i, to, fast, days)
  const covered = t.lots.find((l) => l.patron && l.hire && l.from === i && l.to === to && !l.sailed)
  const fee = covered
    ? 0
    : terms
      ? max(0, terms.fee - 5 * hands(s, 'purser'))
      : !fast && v.count
        ? min(12, max(0, v.cash))
        : 0
  const bonus = !terms && fast && v.count ? 10 + 6 * v.count : 0
  const risk = (s.seed + Math.floor(t.legs / 2) + to) % 3
  const riskName = ['A patrol', 'Fever aboard', 'Squalls'][risk]
  const pass = !!t.guide[i]
  const pay = wages(s)
  // The approach to open water consumes stores in real time. Allow for
  // the run out of harbour in the shore quote, but never deduct it twice.
  const waterNeeded = water + (fast ? 12 : 6) + (s.port >= 0 ? 8 : 0)
  const foodNeeded = food + (fast ? 8 : 4) + (s.port >= 0 ? 5 : 0)
  const stored = h.water >= waterNeeded && h.food >= foodNeeded && h.hull >= 12
  const ok = s.coins >= pay && (terms?.sponsored || stored)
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
    stored: !!terms?.sponsored || stored,
    waterNeeded,
    foodNeeded,
    risk,
    riskName,
    pass,
    following,
    wages: pay,
    sponsor: covered?.sponsor,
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
// A course is a port chosen on the chart, and whether to sail there alone. It
// lasts until the passage begins. The ship makes for open water by herself
// (steerCourse in passage.js), and the passage begins there without asking.
export function setCourse(g, to, fast) {
  const s = g.s
  if (!entries[to] || to === regionOf(s) || !schedule(s, to, fast).ok) return false
  s.course = { to, fast: !!fast }
  s.destination = to
  s.goal = 'outward'
  g.helm = 0
  return true
}
export const boardFor = (s, plain) => (s.course ? 'Sail for ' + ports[s.course.to].name : plain)
const seaward = (s) => (s.course ? 'Bound for ' + ports[s.course.to].name : 'Open sea · choose passage')
export function castOff(g, to, fast) {
  const s = g.s,
    h = s.ship,
    t = h.trade
  if (s.port !== -1 || !ports[to] || regionOf(s) === to || !offshore(s) || t.crossing || t.approach)
    return false
  const q = schedule(s, to, fast)
  if (!q.ok) return false
  if (q.wages) s.coins -= q.wages
  if (t.lock?.fee) {
    // A captain who carries a parcel onward still owes for the first passage.
    const paid = Math.min(s.coins, t.lock.fee)
    s.coins -= paid
    t.profit -= paid
    q.fee += t.lock.fee - paid
    t.lock.fee = 0
  }
  unloadRival(s, t.arrival?.rival)
  if (q.sponsored) {
    h.water = Math.max(h.water, q.water + 16)
    h.food = Math.max(h.food, q.food + 10)
    h.hull = Math.max(24, h.hull)
  }
  for (const lot of t.lots) lot.sailed = true
  s.course = null
  t.crossing = {
    ...q,
    phase: 'out',
    buyer: requestFor(s, to)?.j,
  }
  t.crossing.light = mastLight(s, t.crossing)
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
  return onDecision(g, q, answer)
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
  s.foreignSea = q.to >= 3 ? q.to : null
  h.day += q.days
  h.food -= q.food
  h.water -= q.water
  h.mode = 0
  h.chain = 0
  t.legs++
  t.lock = { to: q.to, buyer: q.buyer, fee: q.fee, bonus: q.racing ? 0 : q.bonus }
  t.approach = {
    to: q.to,
    from: q.from,
    racing: q.racing,
    risk: q.risk,
    bonus: q.bonus,
    elapsed: 0,
    days: q.days,
  }
  arrival(s, q)
  arriveAtBar(s, q)
  t.approach.expense = (t.approach.expense || 0) + (q.wages || 0)
  if (q.carriage) t.approach.carriage = q.carriage
  const key = q.from + '-' + q.to
  if (!t.charts.includes(key)) t.charts.push(key)
  t.crossing = null
  t.declined = false
  g.local = null
  g.vx = g.vz = g.boost = g.cool = g.rudder = g.heel = 0
  g.speed = 5
  h.log.unshift(ports[q.from].name + ' → ' + p.name + ' · ' + q.days + ' days')
  h.log.length = Math.min(h.log.length, 5)
  g.emit('save')
  return true
}
export function approachMark(a) {
  if (!a) return null
  return a.cut != null && !a.past ? { x: a.cut, z: -79 } : null
}
export function landed(g) {
  const s = g.s,
    t = s.ship.trade,
    a = t.approach
  if (!a) return
  finishLanding(g, a)
  ashore(s)
  present(s)
  if (t.arrival?.won) vouch(s, 'sea')
}
export function roadstead(g, dt, vx, vz) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    i = regionOf(s),
    p = ports[i]
  if (h.run) return
  const a = t.approach
  portWatch(g, i, dt)
  for (const rock of reefs[i]) {
    const d = distance(s, rock)
    if (d > rock.r + 1) continue
    const angle = Math.atan2(s.x - rock.x, s.z - rock.z)
    s.x = rock.x + sin(angle) * (rock.r + 1)
    s.z = rock.z + cos(angle) * (rock.r + 1)
    fetchUp(g, 'rock', sin(angle), cos(angle), vx, vz, dt)
    if (s.life.wreck) return
  }
  const open = offshore(s)
  if (!open) t.declined = false
  if (open && !t.declined && !t.crossing && !a) {
    t.declined = true
    g.speed = 0
    g.emit(s.course && castOff(g, s.course.to, s.course.fast) ? 'crossing' : 'passages')
  }
}
export function navigation(s) {
  const t = s.ship?.trade
  if (!t) return
  const i = regionOf(s),
    p = ports[i]
  if (i >= 3) {
    if (s.port < 0) {
      if (!t.approach && s.goal === 'outward') return { ...gate(i), label: seaward(s), goal: 'outward' }
      const approach = approachMark(t.approach)
      return {
        ...(approach || p.dock),
        label: (approach ? 'Channel · ' : 'Land at ') + p.name,
        goal: 'landing',
      }
    }
    if (!s.country && s.moor && (s.goal === 'outward' || s.goal === 'returnPier'))
      return { ...s.moor.beach, label: 'Row out to your ship', goal: 'outward' }
    if (!s.country && (s.goal === 'outward' || s.goal === 'returnPier'))
      return {
        x: 0,
        z: -16,
        label: boardFor(s, i === 8 ? 'Take the surf boat' : 'Board your boat'),
        goal: 'outward',
      }
    const spot = markFor(s, portPlan(i, s.country))
    return { ...spot, label: spot.label ?? p.contacts[0][2], goal: s.goal }
  }
  if (s.port >= 0) {
    if (s.goal === 'market' && (!s.moor || s.moor.linked))
      return { ...p.market, label: 'Trade at the striped stall', goal: s.goal }
    if (s.goal === 'market' && s.moor)
      return { ...s.moor.beach, label: 'Row out to your ship', goal: 'market' }
    if (s.goal === 'outward')
      return {
        ...(s.moor?.beach ?? p.dock),
        label: s.moor ? 'Row out to your ship' : boardFor(s, 'Board for open water'),
        goal: s.goal,
      }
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
      label: approachMark(a) ? 'The cut through the bar · ' + p.name : 'Land at ' + p.name,
    }
  }
  if (s.goal === 'returnPier' || s.goal === 'market')
    return fairway(s, i, { ...p.dock, label: 'Return to ' + p.name, goal: s.goal }, reefs[i])
  if (s.goal === 'outward') return fairway(s, i, { ...gate(i), label: seaward(s), goal: s.goal }, reefs[i])
}
