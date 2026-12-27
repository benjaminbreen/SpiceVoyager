import { entries } from './gazetteer.js'
import { merchant, defaultBuyer, inspect, reservationPrice, reserve, freeCash } from './commerce.js'
import { actors, dayOf } from './factors.js'
import { fullHold } from './hold.js'
import { loadNightBoat } from './landfall.js'
import { goodsForSale } from './trade.js'

// This list is both the model's commercial authority and the offline menu.
// Generate it again at acceptance so a saved proposal cannot refer to sold goods.
export function freightTerms(s, id) {
  if (s.port < 0 || actors[id]?.port !== s.port) return []
  const p = s.bourse?.people[id],
    t = s.ship.trade,
    to = defaultBuyer(s, s.port)
  if (!p) return []
  const list = []
  if (
    id === '8-1' &&
    !t.night &&
    !t.letter &&
    !fullHold(s) &&
    !s.company?.crew?.some((p) => p.key === '8-5')
  ) {
    list.push({
      action: 'passage',
      lot: 0,
      subject: 'Kaveri to Aceh by daylight, one space, one day to wait',
      minimum: 16,
      maximum: 18,
    })
  }
  const signed = t.lots.some((l) => l.reserved)
  for (const l of t.lots) {
    if (l.hire || l.share || l.reserved) continue
    const subject = goodsForSale[l.key][0]
    if (id === '9-1' && l.resin?.rub && !l.resin.witness)
      list.push({
        action: 'witness',
        lot: l.id,
        subject: subject + ' · ' + (l.resin.fragrant ? 'sweet scent' : 'faint scent'),
        minimum: 0,
        maximum: 0,
      })
    if (id === '8-0' && l.key === 20 && !l.sample && !l.wet)
      list.push({
        action: 'sample',
        lot: l.id,
        subject: 'Blue cloth · send a marked swatch to Nur for an extra 6 at Aceh',
        minimum: 0,
        maximum: 0,
      })
    if (id === s.port + '-m' && !l.released && !signed && l.from === s.port && !l.sailed && !l.wet) {
      const price = reservationPrice(s, l, to),
        max = Math.min(
          price + Math.min(4, Math.max(0, 2 + p.trust + Number(!!t.friends?.[to]))),
          freeCash(s.bourse.people[to + '-m']),
        )
      if (max >= price - 2)
        list.push({
          action: 'reserve',
          lot: l.id,
          buyer: merchant(to),
          port: entries[to].name,
          subject: subject + ' for ' + merchant(to) + ' in ' + entries[to].name,
          minimum: price - 2,
          maximum: max,
        })
    }
  }
  return list
}
export function validFreight(s, id, offer) {
  return (
    !!offer &&
    Number.isSafeInteger(offer.silver) &&
    freightTerms(s, id).some(
      (o) =>
        o.lot === offer.lot &&
        o.action === offer.action &&
        o.minimum <= offer.silver &&
        o.maximum >= offer.silver,
    )
  )
}
// A speaker can improvise the bargain, but a second buyer or price in
// the response must not follow a real reservation into the ledger.
export function bindReservation(s, turn) {
  if (turn.freight?.action !== 'reserve') return turn
  const to = defaultBuyer(s, s.port)
  const name = merchant(to)
  const { silver } = turn.freight
  const numbers = turn.speech.match(/\d+/g) || []
  if (
    turn.speech.split(/[^\p{L}]+/u).includes(name) &&
    numbers.length &&
    numbers.every((n) => Number(n) === silver)
  )
    return turn
  const terms = name + ' in ' + entries[to].name + ' can hold ' + silver + ' silver for that one lot.'
  return { ...turn, speech: terms + ' Shall I send word?', memory: 'I offered terms. ' + terms }
}
export function proposal(s, id) {
  const p = s.bourse.people[id],
    o = p.shipment
  if (o && o.to === (s.destination ?? null) && o.day === dayOf(s) && validFreight(s, id, o)) return o
  const option = freightTerms(s, id).find((x) => x.action !== 'passage') ?? freightTerms(s, id)[0]
  if (option)
    return {
      action: option.action,
      lot: option.lot,
      silver: option.action === 'reserve' ? Math.min(option.maximum, option.minimum + 2) : option.minimum,
      posted: true,
    }
}
export const proposalKey = (o) => [o.action, o.lot, o.silver].join('-')
export function agree(s, id, key) {
  const p = s.bourse.people[id],
    o = proposal(s, id)
  if (!o || (key != null && proposalKey(o) !== key)) return false
  const t = s.ship.trade,
    l = t.lots.find((l) => l.id === o.lot)
  if (o.action === 'reserve') {
    if (!reserve(s, l, defaultBuyer(s, s.port), o.silver)) return false
    l.reserved.broker = id
  } else if (o.action === 'sample') l.sample = true
  else if (o.action === 'passage') {
    if (!loadNightBoat(s, 2)) return false
    t.letter.pay = o.silver
  } else if (!inspect(s, o.lot, 'witness')) return false
  p.shipment = null
  p.history.push({
    event:
      'Agreed to ' +
      o.action +
      ' · ' +
      (l ? goodsForSale[l.key][0] : 'Kaveri') +
      ' · ' +
      o.silver +
      ' silver.',
  })
  if (p.history.length > 4) p.history.shift()
  return true
}
