import { vouch, letterGain, spendLetter } from './goodname.js'
import { entries, homeOf, localKeys, foreign } from './gazetteer.js'
import { fullHold } from './hold.js'
import { dutyOn } from './customs.js'

// Buyers for each export. A house turns over a finite number of lots, then
// the player can take the re-exporter's lower price or keep sailing.
const outlets = [
  [1, 7],
  [8, 9],
  [0, 3],
  [2, 6],
  [7, 8],
  [1, 8],
  [1, 7],
  [2, 5],
  [6, 3],
  [1, 7],
  [4, 8],
  [6, 5],
  [7, 1],
  [7, 8],
  [1, 2],
  [7, 8],
  [0, 4],
  [5, 3],
  [9, 11],
  [9, 3],
  [9, 11],
  [8, 10],
  [1, 10],
  [8, 11],
  [9, 1],
  [7, 1],
  [5, 8],
]
const jobs = [1, 0, 7, 4, 6, 7, 5, 2, 9, 8, 11, 10]
export const defaultBuyer = (s, i) =>
  entries[s.destination] && s.destination !== i ? s.destination : jobs[i]
export const merchant = (i) => foreign(i)?.contacts[0][0] ?? ['Ana', 'Rosa', 'Farid'][i]
export function freight(i, to) {
  const key = localKeys(i)[0]
  return { from: i, to, key, cost: 0, owed: 0, hire: jobs[i] === to ? 18 : 15, owner: merchant(i) }
}
export function loadFreight(s, to) {
  const t = s.ship.trade
  if (!entries[to] || s.port === to || s.port < 0 || fullHold(s) || t.lots.some((l) => l.hire)) return false
  t.lots.push(freight(s.port, to))
  s.destination = to
  s.goal = 'outward'
  return true
}
const marketKey = (k, i) => i + '-' + k
export function supply(s, k, i, at = s.ship.day) {
  const sales = s.ship.trade.sales?.[marketKey(k, i)] || []
  return sales.filter((d) => d > at).length
}
export function deliver(s, k, i, n = 1, date = s.ship.day) {
  const t = s.ship.trade,
    id = marketKey(k, i),
    sales = (t.sales ??= {})
  const queue = (sales[id] = (sales[id] || []).filter((d) => d > date))
  // The house resells one lot at a time.
  const interval = 14 + ((k * 7 + i * 5) % 17)
  for (let j = 0; j < n; j++) queue.push((queue.at(-1) ?? date) + interval)
}
export function priceAt(s, k, to, cost, number = 0) {
  if (homeOf(k) === to) return 0
  const n = supply(s, k, to) + number
  if (k === 20 && to === 9) return [54, 42, 28, 20][Math.min(3, n)]
  const local = outlets[k].includes(to)
  const t = s.ship.trade
  // An outstanding purchase order draws stock until the requested quantity arrives.
  const roll =
    ((s.seed >>> 0) +
      k * 23 +
      to * 17 +
      Math.floor((t.legs - (t.approach?.to === to || t.arrival?.to === to ? 1 : 0) + 1) / 2) * 7) %
    11
  const value = k === 19 && to === 9 ? 1.32 + roll * 0.027 : local ? 1.6 + roll * 0.036 : 1.03 + roll * 0.053
  const depth = local ? 2 : 1
  const discount = n >= depth ? (n === 1 ? 0.79 : 0.62) : n === 1 ? 0.81 : 1
  const skill = (s.id === 2 ? 1.055 : 1) * (s.kit?.coat === 'broker' ? 1.06 : 1)
  return Math.round(cost * value * discount * skill)
}
export function advanceStores(s) {
  // Consume the shipper's allowance once, on boarding. It cannot be sold
  // back as freight after the ship has made use of the advance.
  const h = s.ship,
    job = h.trade.lots.find((l) => l.hire && !l.advanced)
  if (!job) return
  job.advanced = true
  h.water = Math.max(28, h.water)
  h.food = Math.max(20, h.food)
  h.hull = Math.max(24, h.hull)
}
export function stamp(s, lot) {
  const t = s.ship.trade
  if (!lot.id) lot.id = t.serial = (t.serial || 0) + 1
  if (lot.key === 22 && !lot.hire && !lot.resin) {
    const batch = t.batch || 0
    lot.resin = { fragrant: ((s.seed + batch + t.legs) & 1) === 0, marked: batch % 2 === 0 }
    t.batch = batch + 1
  }
  return lot
}
export function inspect(s, id, method) {
  const t = s.ship.trade,
    l = t.lots.find((l) => l.id === id)
  if (!l?.resin || !['crack', 'rub', 'witness'].includes(method) || l.resin[method]) return false
  if (method === 'witness' && (!l.resin.rub || s.port !== 9)) return false
  l.resin[method] = true
  return true
}
export const reservationPrice = (s, l, to) => Math.round(priceAt(s, l.key, to, l.cost) * 0.8)
export function reserve(s, l, to, amount = reservationPrice(s, l, to)) {
  const t = s.ship.trade
  if (
    !l ||
    l.hire ||
    l.from !== s.port ||
    l.wet ||
    l.sailed ||
    l.reserved ||
    to === s.port ||
    !entries[to] ||
    !t.lots.includes(l) ||
    t.lots.some((q) => q.reserved) ||
    amount < 1 ||
    amount > reservationPrice(s, l, to) + 4
  )
    return false
  const buyer = s.bourse?.people?.[to + '-m']
  if (buyer && buyer.cash < amount) return false
  if (buyer) buyer.cash -= amount
  l.reserved = { to, amount, name: merchant(to), funded: buyer ? to + '-m' : null }
  return true
}
export function quoteRow(s, l, to, n, old) {
  if (l.hire) return l.to === to ? l.hire : 0
  if (l.reserved) return l.reserved.to === to ? l.reserved.amount : 0
  if (l.from === to) return 0
  // A voyage saved mid-passage by an older version carries the prices it was promised.
  if (old?.offers?.[l.key] != null)
    return Math.round(old.offers[l.key] * [1, 0.77, 0.57, 0.45][Math.min(3, n)])
  const resin = l.resin
  const aroma =
    to === 1 && resin?.rub && resin.fragrant
      ? (resin.witness ? 24 : 12) + (s.ship.trade.furniture === 'cabinet' ? 9 : 0)
      : 0
  return Math.max(
    1,
    priceAt(s, l.key, to, l.baseCost ?? l.cost, n) + aroma + (l.sample && to === 9 ? 6 : 0) - (l.wet ? 9 : 0),
  )
}
export function accounts(s, to, order, only = null) {
  const t = s.ship.trade,
    locked = t.lock?.to === to ? t.lock : null
  const counts = {},
    rows = []
  for (const lot of t.lots) {
    if (typeof only === 'function' ? !only(lot) : only != null && only !== lot.id) continue
    const n = counts[lot.key] || 0
    const amount = quoteRow(s, lot, to, n, locked)
    if (!amount) continue
    if (!lot.hire) counts[lot.key] = n + 1
    rows.push({ lot, amount })
  }
  const sum = (fn) => rows.reduce((v, r) => v + fn(r), 0)
  const cost = sum((r) => r.lot.cost),
    debt = sum((r) => r.lot.owed),
    gross = sum((r) => r.amount)
  const fee = rows.length ? locked?.fee || 0 : 0
  const letter = letterGain(
    s,
    to,
    sum((r) => (r.lot.hire || r.lot.reserved ? 0 : r.amount)),
  )
  const premium =
    letter +
    (rows.length ? locked?.bonus || 0 : 0) +
    (order?.signed && rows.some((r) => r.lot.key === order.key && !r.lot.hire && !r.lot.reserved)
      ? order.bonus
      : 0)
  // Freight is its owner's to answer for at the customs house.
  const taxed = sum((r) => (r.lot.hire ? 0 : r.amount)),
    duty = sum((r) => (r.lot.hire ? 0 : dutyOn(s, r.amount, to)))
  const cash = gross + premium - debt - fee - duty
  return {
    rows,
    count: rows.length,
    origins: rows.map((r) => r.lot.from),
    cost,
    debt,
    fee,
    gross,
    taxed,
    duty,
    premium,
    letter,
    cash,
    profit: cash - sum((r) => (r.lot.owed ? r.lot.cost - (r.lot.baseCost ?? r.lot.cost) : r.lot.cost)),
  }
}
export function settle(s, v, order) {
  const t = s.ship.trade,
    i = s.port
  if (!v.count || s.coins + v.cash < 0) return false
  const { rows, ...receipt } = v
  for (const { lot } of rows) {
    if (!lot.hire) deliver(s, lot.key, i)
    if (lot.reserved?.funded) {
      const person = s.bourse?.people[lot.reserved.funded]
      if (person) person.trust = Math.min(4, person.trust + 1)
    }
    if (!lot.hire && !lot.reserved && lot.key === order?.key && order.signed) t.introduction = null
    if (lot.hire || lot.reserved) (t.friends ??= {})[i] = true
    t.lots.splice(t.lots.indexOf(lot), 1)
  }
  if (t.lock?.to === i) {
    t.lock.fee = 0
    t.lock.bonus = 0
  }
  if (v.letter) spendLetter(s)
  vouch(s, 'trade')
  if (v.duty > 0) vouch(s, 'duty')
  if (rows.some(({ lot }) => lot.hire)) vouch(s, 'freight')
  s.coins += v.cash
  s.earned += Math.max(0, v.profit)
  t.profit += v.profit
  const a = t.arrival,
    from = a?.from
  const direct = a?.to === i && v.origins.includes(from)
  if (t.settledLeg !== t.legs) {
    t.settledLeg = t.legs
    t.legProfit = -(a?.expense || 0) + (a?.letterPay || 0)
    t.legBack = false
    t.legDirect = false
  }
  t.legProfit += v.profit
  if (direct && !t.legDirect) {
    t.legDirect = true
    t.legBack = t.returnTo === i && t.lastSale === from
    t.returnTo = t.legBack ? null : from
    t.lastSale = i
    if (t.legBack) t.lifetime++
  }
  if (t.legBack) {
    receipt.trip = t.legProfit + (t.outProfit || 0)
    receipt.partner = from
    t.best = Math.max(t.best ?? -Infinity, receipt.trip)
  } else if (t.legDirect) t.outProfit = t.legProfit
  t.cleared = {
    ...receipt,
    back: t.legBack,
    legProfit: t.legProfit,
    lines: rows.map(({ lot, amount }) => ({
      key: lot.key,
      amount,
      owner: lot.owner,
      agreed: !!lot.reserved,
      wet: lot.wet,
    })),
  }
  s.goal = 'auto'
  return true
}
