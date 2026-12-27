// One ledger of everything the player has agreed to. A deal is anything agreed
// with a person, and there is one list of them.
//
// The older systems still keep their own state. `ledger` reads each of them
// into one shape so that one screen can show them all. New kinds of deal are
// stored directly in `s.deals`.
//
// A deal:
//   id     stable within a save
//   kind   carry, sale, sealed, order, report, guard, introduce, pledge, agent
//   who    the other party's name
//   role   their role, in a few words
//   what   one plain sentence that starts with a verb
//   where  the port where it is completed, or null
//   pay    silver the player receives when it is completed, or null if not fixed
//   due    { days } game days left, { direct: true } if the next port called at
//          must be `where`, or null
//   go     where it is completed: 'market', 'company', or null for by speaking
import { entries } from './gazetteer.js'
import { regionOf } from './coasts.js'
import { goodsForSale } from './trade.js'
import { consignments, quoteDeck } from './consignments.js'
import { cast } from './cast.js'
import { titleOf } from './factors.js'
import { terms } from './exchange.js'

const port = (i) => entries[i].name
const today = (s) => Math.floor(s.ship.day) + 1
const cargo = (k) => goodsForSale[k][0].toLowerCase()
const of = (key) => ({ who: cast[key].name, role: cast[key].craft })

function freight(s) {
  return s.ship.trade.lots
    .filter((l) => l.hire || l.share)
    .map((l) => ({
      id: 'carry-' + l.from + '-' + l.to + (l.extra ? '-extra' : ''),
      kind: 'carry',
      ...of(l.to + '-m'),
      what: l.share
        ? 'Sell ' +
          cargo(l.key) +
          ' in ' +
          port(l.to) +
          ' and split the proceeds with ' +
          l.owner +
          ' · ' +
          l.share.fee +
          ' for carriage'
        : 'Carry one lot of ' +
          cargo(l.key) +
          ' to ' +
          port(l.to) +
          (l.sponsor ? ' for ' + l.sponsor : '') +
          (l.advance ? ' · ' + l.advance + ' already paid' : ''),
      where: l.to,
      pay: l.hire ?? null,
      due: null,
      go: 'market',
    }))
}
function fixed(s) {
  return s.ship.trade.lots
    .filter((l) => l.reserved)
    .map((l) => ({
      id: 'sale-' + l.from + '-' + l.reserved.to,
      kind: 'sale',
      ...of(l.reserved.company ? '8-1' : l.reserved.to + '-m'),
      what: 'Deliver your ' + cargo(l.key) + ' to ' + port(l.reserved.to) + ' at the price agreed',
      where: l.reserved.to,
      pay: l.reserved.amount,
      due: null,
      go: 'market',
    }))
}
function sealed(s) {
  const lot = s.quay?.lot
  const legs = s.ship.trade.legs
  // The seal holds only for a direct crossing to the named port.
  if (lot?.to == null || (lot.due !== legs + 1 && !(lot.due === legs && regionOf(s) === lot.to))) return []
  return [
    {
      id: 'sealed-' + lot.id + '-' + lot.due,
      kind: 'sealed',
      ...of(lot.to + '-m'),
      what: 'Deliver the sealed ' + consignments[lot.id].name + ' to ' + port(lot.to),
      where: lot.to,
      pay: quoteDeck(s, lot.to, lot.due === legs + 1),
      due: lot.due === legs + 1 ? { direct: true } : null,
      go: 'market',
    },
  ]
}
function letters(s) {
  const t = s.ship.trade
  if (!t.letter) return []
  return [
    {
      id: 'letter-' + t.letter.from + '-' + t.letter.to,
      kind: 'carry',
      ...of(t.letter.to + '-m'),
      what:
        (t.passenger ? 'Take ' + t.passenger + ' and Thomas’s letter to ' : 'Carry a letter to ') +
        port(t.letter.to),
      where: t.letter.to,
      pay: t.letter.pay ?? (t.passenger ? 16 : 6),
      due: null,
      go: 'market',
    },
  ]
}
function introductions(s) {
  const l = s.regard?.letter
  if (!l || !cast[l.to + '-m']) return []
  const key = cast[l.recipient]?.port === l.to ? l.recipient : l.to + '-m'
  return [
    {
      id: 'introduce-' + l.from + '-' + l.to,
      kind: 'introduce',
      ...of(key),
      what: 'Take a letter of introduction to ' + cast[key].name + ' in ' + port(l.to),
      where: l.to,
      pay: null,
      due: null,
      go: cast[key].kind === 'merchant' ? 'market' : null,
    },
  ]
}
function captains(s) {
  const f = s.company
  if (!f) return []
  return f.jobs.map((j) => {
    const c = f.captains[j.by]
    const what =
      j.kind === 'freight'
        ? j.source != null
          ? 'Buy a lot of ' + cargo(j.key) + ' in ' + port(j.source) + ' and bring it to ' + port(j.to)
          : 'Bring a lot of ' + cargo(j.key) + ' to ' + port(j.to)
        : j.kind === 'news'
          ? 'Bring word of prices in ' + port(j.to)
          : j.kind === 'mate'
            ? 'Bring word of ' + port(j.to) + ' and be introduced to a hand'
            : 'Drive off ' +
              (j.foe === 'raider'
                ? 'the corsair ' + j.raider
                : j.foe === 'patrol'
                  ? 'the patrol'
                  : 'a rival') +
              ' outside ' +
              port(j.to)
    return {
      id: 'captain-' + j.id,
      kind: j.kind === 'freight' ? 'order' : j.kind === 'guard' ? 'guard' : 'report',
      who: c.name,
      role: 'master of the ' + c.ship,
      what,
      where: j.kind === 'guard' || j.kind === 'freight' ? j.to : null,
      pay: j.pay || null,
      due: { days: j.due - today(s) },
      go: 'company',
    }
  })
}
function pledges(s) {
  const w = s.bourse
  if (!w) return []
  const list = []
  for (const [key, p] of Object.entries(w.people)) {
    const o = p.offer
    if (!o?.signed || !cast[key]) continue
    list.push({
      id: 'pledge-' + key,
      kind: 'pledge',
      ...of(key),
      what: terms(o, w),
      where: cast[key].port,
      pay: o.pay,
      due: { days: o.due - today(s) },
      go: null,
    })
  }
  for (const [t, item] of Object.entries(w.stones ?? {})) {
    if (!item?.sale || !cast[item.sale.by]) continue
    list.push({
      id: 'agent-' + t,
      kind: 'agent',
      ...of(item.sale.by),
      what: 'Wait for the sale of your ' + titleOf(t, w).toLowerCase(),
      where: cast[item.sale.by].port,
      pay: null,
      due: { days: item.sale.due - today(s) },
      go: null,
    })
  }
  return list
}

const urgency = (d) => (d.due?.days != null ? d.due.days : d.due?.direct ? 0.5 : 999)
export function ledger(s) {
  if (!s.ship?.trade) return []
  return [
    ...freight(s),
    ...fixed(s),
    ...sealed(s),
    ...letters(s),
    ...introductions(s),
    ...captains(s),
    ...pledges(s),
    ...(s.deals ?? []),
  ].sort((a, b) => urgency(a) - urgency(b))
}
// "3 days left", "next port must be Surat", or nothing.
export function deadline(d) {
  if (d.due?.days != null)
    return d.due.days < 0
      ? 'overdue'
      : d.due.days === 0
        ? 'due today'
        : d.due.days + (d.due.days === 1 ? ' day left' : ' days left')
  if (d.due?.direct) return 'sail straight to ' + port(d.where)
  return ''
}
