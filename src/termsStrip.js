import { mark, ownerKind } from './cargoMarks.js'
// Everything on a merchant's counter is quoted against the current manifest.
// Use the sailing calculation on a temporary hold. No sale or loading takes place.
import { invoice, schedule, bid, canReturn } from './trade.js'
import { contract, merchant, pledged, shelf } from './commerce.js'
import { goodInfo } from './goods.js'
import { quayDay } from './daily.js'
import { occupied, capacityOf, draft } from './hold.js'
import { entries } from './gazetteer.js'
import { cargoCut } from './prints.js'
import { heardAgo, lastWord } from './market.js'
import { rivalLabel } from './landfall.js'

const signed = (n) => (n < 0 ? '−' + -n : '+' + n)
const text = (v) => String(v).replace(/[<>&]/g, (c) => '&#' + c.charCodeAt(0) + ';')
const port = (i) => entries[i].name
const gain = (n) => '<strong class="voyageFigure' + (n < 0 ? ' loss' : '') + '">' + signed(n) + '</strong>'
export function forecastLot(s, to, lot) {
  const trade = s.ship.trade
  const h = { ...s, ship: { ...s.ship, trade: { ...trade, lots: [...trade.lots, lot] } } }
  return schedule(h, to, s.course?.to === to && s.course.fast)
}

export function manifestLine(s, to) {
  const t = s.ship.trade
  if (!occupied(s) && !t.lots.length) return ''
  const q = schedule(s, to, s.course?.to === to && s.course.fast)
  const marked = t.lots.find((l) => l.share || l.hire || l.reserved)
  const route = marked?.to ?? marked?.reserved?.to
  const other = t.lots.find((l) => pledged(l) && (l.to ?? l.reserved?.to) !== to)
  const marks = t.lots.map((l) => '<span>' + mark(ownerKind(l)) + goodInfo(l.key).name + '</span>').join('')
  const lastLot = t.lots.at(-1)
  let warning = ''
  if (lastLot && t.lots.some((l) => l !== lastLot && l.key === lastLot.key) && canReturn(s)) {
    const before = { ...s, ship: { ...s.ship, trade: { ...t, lots: t.lots.slice(0, -1) } } }
    const change = q.profit - schedule(before, to, s.course?.to === to && s.course.fast).profit
    if (change < 0)
      warning =
        '<small>' +
        merchant(to) +
        ' pays less for another lot. This one cuts your profit by ' +
        -change +
        '.</small>'
  }
  const note = other
    ? ((other.to ?? other.reserved.to) === s.port ? 'Ready to deliver in ' : 'Still due in ') +
      port(other.to ?? other.reserved.to)
    : !marked
      ? 'Private cargo'
      : marked.share
        ? 'Halves with ' + marked.owner + ' · ' + port(route)
        : marked.hire
          ? 'Carrying for ' + marked.owner + ' · ' + port(route)
          : 'Promised to ' + marked.reserved.name
  const undo = canReturn(s)
  const v = invoice(s, to)
  const split = v.rows.find((r) => r.share)
  const subtotal = split
    ? 'Joint sale ' +
      split.share.gross +
      ' − ' +
      split.share.duty +
      ' duty. Your half ' +
      (split.amount - split.share.fee) +
      ' plus ' +
      split.share.fee +
      ' carriage. '
    : ''
  const lines = [
    'Receipts ' + v.gross,
    v.duty && 'duty −' + v.duty,
    v.premium && 'extras +' + v.premium,
    v.debt && 'owed −' + v.debt,
    v.advanced && 'advance +' + v.advanced,
    'passage −' + q.fee,
    q.wages && 'wages −' + q.wages,
    q.bonus && 'bonus +' + q.bonus,
    'invested −' + v.invested,
  ].filter(Boolean)
  return (
    '<section class="stowNote" aria-live="polite"><div class="stowTop"><div><b>' +
    occupied(s) +
    ' / ' +
    capacityOf(t) +
    ' aboard · ' +
    draft(s) +
    ' ft draft</b><small>' +
    text(note) +
    '</small></div>' +
    (undo ? '<button data-a="unpack">Undo load</button>' : '') +
    '</div>' +
    (marks ? '<div class="cargoMarks">' + marks + '</div>' : '') +
    (q.count
      ? '<details><summary class="stowTotal"><span>Est. cargo profit in ' +
        port(to) +
        '</span>' +
        gain(q.profit) +
        '</summary><small>' +
        subtotal +
        lines.join(' · ') +
        '. Excludes optional landing costs.</small></details>'
      : '') +
    warning +
    (q.rival ? '<small>Competing shipment · ' + text(rivalLabel(s, q.rival)) + '</small>' : '') +
    '</section>'
  )
}
export function termsStrip(s, to) {
  const lot = contract(s, to) || contract(s, to, 'extra')
  if (!lot) return ''
  const k = lot.key,
    info = goodInfo(k),
    q = quayDay(s),
    featured = q.key === k
  const cost = featured ? q.price : info.cost
  const share = contract(s, to, 'share'),
    advance = contract(s, to, 'advance')
  const current = bid(s, k, to)
  const privateLot = { key: k, from: s.port, cost, baseCost: info.cost, owed: 0 }
  const last = lastWord(s, to)
  const quote = forecastLot(s, to, lot)
  const row = (kind, lot, verb, terms) => {
    const outlay = lot.cost,
      q = forecastLot(s, to, lot)
    const cash = s.coins - outlay + (lot.advance || 0)
    const action = kind === 'buy' ? 'load-' + k : 'book-' + kind + '-' + to
    return (
      '<button class="termChoice" data-a="' +
      action +
      '"' +
      (cash < 0 ? ' disabled' : '') +
      '>' +
      mark(kind) +
      '<span><b>' +
      verb +
      '</b><small>' +
      terms +
      '</small></span><span class="termPrice">' +
      (cash < 0 ? -cash + ' short' : lot.advance ? 'Get ' + lot.advance : outlay ? 'Pay ' + outlay : '0') +
      (cash >= 0 && (lot.advance || outlay) ? '<small>' + cash + ' left</small>' : '') +
      '</span>' +
      gain(q.profit) +
      '</button>'
    )
  }
  let list = row(
    lot.extra ? 'extra' : 'carry',
    lot,
    lot.extra ? 'Take extra freight' : 'Carry',
    lot.hire + ' on delivery to ' + merchant(to),
  )
  if (advance)
    list += row(
      'advance',
      advance,
      'Ask for an advance',
      advance.advance + ' now, ' + advance.hire + ' on delivery',
    )
  if (share)
    list += row('share', share, 'Go halves', 'Half after duty + ' + share.share.fee + ' for carriage')
  if (!lot.extra) list += row('buy', privateLot, 'Buy', 'Keep it or sell in any port')
  const ref = s.ship.trade.references?.[s.port]
  const source =
    ref && share ? 'Word from ' + merchant(ref.by) + ' in ' + port(ref.by) + ' · day ' + (ref.day + 1) : ''
  const hint = lot.sponsor
    ? lot.sponsor + ' covers the direct passage if you carry this freight.'
    : lot.extra
      ? 'Your clients have a second parcel. Loading it adds 1½ ft of draft.'
      : share
        ? source || lot.owner + ' keeps half. Both of you risk your stake.'
        : 'Deliver for ' + lot.owner + ' to earn a partnership. Freight includes stores.'
  return (
    '<section class="lotTerms"><div class="termHead">' +
    cargoCut(k) +
    '<div><h3>' +
    info.name +
    '</h3><small>' +
    port(s.port) +
    ' → ' +
    port(to) +
    ' · ' +
    quote.days +
    ' days · ' +
    shelf(s, k) +
    ' left</small></div><button data-a="passages">Change port</button></div>' +
    '<div class="termNews">' +
    merchant(to) +
    ' · about ' +
    current +
    ' silver · ' +
    heardAgo(s, to) +
    (last.by ? ' from ' + text(last.by) : '') +
    '</div>' +
    '<div class="termCols"><span>Load one lot</span><span>Now</span><span>Est. net</span></div>' +
    list +
    '<p>' +
    hint +
    ' <span>Estimates cover the whole load after duty and passage.</span></p></section>'
  )
}
