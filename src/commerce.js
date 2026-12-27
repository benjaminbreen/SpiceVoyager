import { earn, salesSkill } from './skills.js'
import { vouch, letterGain, spendLetter } from './goodname.js'
import { entries, homeOf, localKeys, foreign } from './gazetteer.js'
import { goodInfo, tokenOf } from './goods.js'
import { falseShare } from './lots.js'
import { glut, hear, lastWord, markup } from './market.js'
import { fullHold } from './hold.js'
import { dutyOn } from './customs.js'
import { drawLot, quayDay } from './daily.js'
import { backing, introduced } from './affiliations.js'
import { exchange } from './exchange.js'
const jobs = [1, 0, 7, 4, 6, 7, 5, 2, 9, 8, 11, 10]
export const regularBuyer = (i) => jobs[i]
export const defaultBuyer = (s, i) =>
  entries[s.destination] && s.destination !== i ? s.destination : jobs[i]
export const merchant = (i) => foreign(i)?.contacts[0][0] ?? ['Ana', 'Rosa', 'Farid'][i]
export function freight(i, to) {
  const key = localKeys(i)[0]
  return { from: i, to, key, cost: 0, owed: 0, hire: jobs[i] === to ? 18 : 15, owner: merchant(i) }
}
export const pledged = (l) => !!(l.hire || l.share || l.reserved)
// Signed shop promises still sit in the seller's purse. Freight and fixed
// bids are deducted when signed, so they need no second deduction here.
export const freeCash = (p) => (p ? p.cash - (p.offer?.signed ? Math.max(0, p.offer.pay || 0) : 0) : 0)
export const escrow = (l) => (l.share ? l.share.fee + l.share.stake : (l.hire || 0) + (l.advance || 0))
// A quote can be displayed without changing the manifest, stock or anybody's purse.
// The merchant has the goods already. Reserve the carriage fee from their cash.
export function contract(s, to, kind = 'carry') {
  const i = s.port,
    t = s.ship.trade
  if (!Number.isInteger(to) || !entries[to] || to === i || i < 0 || fullHold(s)) return null
  const existing = t.lots.find((l) => l.hire || l.share)
  const extra = kind === 'extra'
  if (extra) {
    if (
      s.id !== 7 ||
      !existing ||
      existing.to !== to ||
      existing.from !== i ||
      existing.sailed ||
      t.lots.some((l) => l.extra)
    )
      return null
  } else if (existing) return null
  const lot = freight(i, to),
    q = quayDay(s)
  const sender = s.bourse?.people[i + '-m']
  if (sender && freeCash(sender) < lot.hire && !extra && kind === 'advance') return null
  if (extra) {
    lot.extra = true
    lot.key = localKeys(i)[1]
    lot.hire = 10
  }
  if (shelf(s, lot.key) <= 0) return null
  const patron = !extra && backing(s, i, to)
  // Regular orders travel even in a poor market. Elsewhere the house
  // looks for an established outlet, a correspondent or a credible margin.
  const info = goodInfo(lot.key)
  if (
    !extra &&
    !patron &&
    jobs[i] !== to &&
    !info.outlets.includes(to) &&
    !introduced(s, to) &&
    !sender?.links?.some((k) => k.startsWith(to + '-')) &&
    priceAt(s, lot.key, to, info.cost) < info.cost + lot.hire
  )
    return null
  if (kind === 'share') {
    if (!introduced(s, i) || sender?.trust < 0) return null
    const base = info.cost
    const price = q.key === lot.key ? q.price : base
    lot.baseCost = base
    lot.cost = Math.ceil(price / 2)
    lot.share = { fee: Math.floor(lot.hire / 2), stake: price - lot.cost }
    delete lot.hire
  } else if (kind === 'advance') {
    if (s.id !== 4) return null
    // Leave enough due to meet the cost of even the longest direct
    // passage in the network, in case the advance has been spent.
    lot.advance = Math.min(6, lot.hire - 2 - 10)
    lot.hire -= lot.advance + 2
  } else if (kind !== 'carry' && !extra) return null
  if (patron && lot.hire) {
    lot.patron = patron.id
    lot.sponsor = patron.name
  }
  if (sender && freeCash(sender) < escrow(lot)) return null
  if (sender) lot.fundedBy = i + '-m'
  return lot
}
export function loadFreight(s, to, kind = 'carry') {
  exchange(s)
  const t = s.ship.trade,
    lot = contract(s, to, kind)
  if (!lot || s.coins < lot.cost) return false
  const sender = s.bourse?.people[lot.fundedBy]
  if (sender) sender.cash -= escrow(lot)
  s.coins += (lot.advance || 0) - lot.cost
  takeStock(s, lot)
  t.lots.push(stamp(s, lot))
  if (s.course && s.course.to !== to) s.course = null
  s.destination = to
  s.goal = 'outward'
  return true
}
// The daily quay tally counts one major export. For the other local goods
// the counter has a smaller shelf of its own. Keep only today's withdrawals.
export function shelf(s, key) {
  const q = quayDay(s)
  if (!q) return 0
  if (q.key === key) return q.stock
  const stock = s.ship.trade.shelf
  return 3 - (stock?.day === Math.floor(s.ship.day) ? stock.used[key] || 0 : 0)
}
export function takeStock(s, lot) {
  if (lot.key === quayDay(s).key) return drawLot(s, lot)
  const t = s.ship.trade,
    day = Math.floor(s.ship.day)
  if (t.shelf?.day !== day) t.shelf = { day, used: {} }
  const u = t.shelf.used
  u[lot.key] = (u[lot.key] || 0) + 1
  lot.shelfDay = day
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
// What a traveler's own way with buyers adds to a sale.
export const sellSkill = (s, k, to = s.port) =>
  salesSkill(s, goodInfo(k)?.category === 'drug', to) * (s.kit?.coat === 'broker' ? 1.1 : 1)
// The price where the player stands is today's. Anywhere else it is the last heard.
export function priceAt(s, k, to, cost, number = 0, word = lastWord(s, to)) {
  if (homeOf(k) === to) return 0
  const n = (word.landed[k] || 0) + number
  return Math.round(cost * markup(s.seed, k, to, word.day) * glut(n) * sellSkill(s, k, to))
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
export const reservationPrice = (s, l, to) => Math.round(priceAt(s, l.key, to, l.baseCost ?? l.cost) * 0.8)
export function reserve(s, l, to, amount = reservationPrice(s, l, to)) {
  const t = s.ship.trade
  if (
    !l ||
    pledged(l) ||
    l.released ||
    l.from !== s.port ||
    l.wet ||
    l.sailed ||
    to === s.port ||
    !entries[to] ||
    !t.lots.includes(l) ||
    t.lots.some((q) => q.reserved) ||
    amount < 1 ||
    amount > reservationPrice(s, l, to) + 4
  )
    return false
  const buyer = exchange(s).people[to + '-m']
  if (freeCash(buyer) < amount) return false
  buyer.cash -= amount
  l.reserved = { to, amount, name: merchant(to), funded: to + '-m' }
  return true
}
export function quoteRow(s, l, to, n, old) {
  if (l.hire) return l.to === to ? l.hire : 0
  if (l.share && l.to !== to) return 0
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
  // The buyer opens every lot. Elsewhere it is priced by what is known of it.
  const honest = l.flaw && (l.known || s.port === to) ? falseShare(tokenOf(l.key)) : 1
  return Math.max(
    1,
    Math.round(priceAt(s, l.key, to, l.baseCost ?? l.cost, n) * honest) +
      aroma +
      (l.sample && to === 9 ? 6 : 0) -
      (l.wet ? 9 : 0),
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
    const gross = quoteRow(s, lot, to, n, locked)
    if (!gross) continue
    counts[lot.key] = n + 1
    if (lot.share) {
      const duty = dutyOn(s, gross, to)
      const fee = lot.share.fee
      const amount = Math.ceil((gross - duty) / 2) + fee
      rows.push({ lot, amount, share: { gross, duty, fee } })
    } else rows.push({ lot, amount: gross })
  }
  const sum = (fn) => rows.reduce((v, r) => v + fn(r), 0)
  const cost = sum((r) => r.lot.cost),
    debt = sum((r) => r.lot.owed),
    gross = sum((r) => r.amount)
  const fee = rows.length ? locked?.fee || 0 : 0
  const letter = letterGain(
    s,
    to,
    sum((r) => (pledged(r.lot) ? 0 : r.amount)),
  )
  const premium =
    letter +
    (rows.length ? locked?.bonus || 0 : 0) +
    (order?.signed && rows.some((r) => r.lot.key === order.key && !pledged(r.lot)) ? order.bonus : 0)
  // Freight is its owner's to answer for at the customs house.
  const taxed = sum((r) => (r.lot.hire ? 0 : (r.share?.gross ?? r.amount))),
    duty = sum((r) => (r.lot.hire || r.share ? 0 : dutyOn(s, r.amount, to)))
  const cash = gross + premium - debt - fee - duty
  const invested = sum(({ lot: l }) => (l.owed ? l.cost - (l.financed ?? l.baseCost ?? l.cost) : l.cost))
  const advanced = sum((r) => r.lot.advance || 0)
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
    advanced,
    invested,
    profit: cash + advanced - invested,
  }
}
export function settle(s, v, order) {
  const t = s.ship.trade,
    i = s.port
  if (!v.count || s.coins + v.cash < 0 || v.rows.some((r) => !t.lots.includes(r.lot))) return false
  const { rows, ...receipt } = v
  for (const { lot, share } of rows) {
    const sender = s.bourse?.people[lot.fundedBy]
    if (sender) {
      if (share) sender.cash += Math.floor((share.gross - share.duty) / 2)
      else {
        const gross = priceAt(s, lot.key, i, goodInfo(lot.key).cost)
        sender.cash += Math.max(0, gross - dutyOn(s, gross, i) - goodInfo(lot.key).cost)
      }
      sender.trust = Math.min(4, sender.trust + 1)
    }
    deliver(s, lot.key, i)
    if (lot.reserved?.funded) {
      const person = s.bourse?.people[lot.reserved.funded]
      if (person) person.trust = Math.min(4, person.trust + 1)
    }
    if (!pledged(lot) && lot.key === order?.key && order.signed) t.introduction = null
    if (pledged(lot)) {
      const clients = (t.friends ??= {})
      clients[i] = clients[lot.from] = true
      const refs = (t.references ??= {})
      refs[lot.from] = { by: i, day: Math.floor(s.ship.day) }
      refs[i] = { by: lot.from, day: Math.floor(s.ship.day) }
    }
    t.lots.splice(t.lots.indexOf(lot), 1)
  }
  if (t.lock?.to === i) {
    t.lock.fee = 0
    t.lock.bonus = 0
  }
  if (v.letter) spendLetter(s)
  vouch(s, 'trade')
  if (v.duty > 0 || rows.some((r) => r.share?.duty > 0)) vouch(s, 'duty')
  if (rows.some(({ lot }) => lot.hire || lot.share)) vouch(s, 'freight')
  s.coins += v.cash
  t.profit += v.profit
  earn(s, 6 + Math.max(0, Math.min(24, v.profit / 4)), 'Sale')
  const a = t.arrival,
    from = a?.from
  const direct = a?.to === i && v.origins.includes(from)
  if (
    a?.to === i &&
    a.rival &&
    !a.rival.sold &&
    rows.some(({ lot }) => lot.key === a.rival.key && !lot.hire && !lot.reserved)
  )
    a.rival.beaten = true
  if (t.settledLeg !== t.legs) {
    t.settledLeg = t.legs
    t.legProfit = -(a?.expense || 0) + (a?.letterPay || 0) + (a?.carriage || 0)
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
    lines: rows.map(({ lot, amount, share }) => ({
      share,
      advance: lot.advance,
      key: lot.key,
      amount,
      owner: lot.owner,
      agreed: !!lot.reserved,
      wet: lot.wet,
    })),
  }
  hear(s, i, s.ship.day)
  s.goal = 'auto'
  return true
}
