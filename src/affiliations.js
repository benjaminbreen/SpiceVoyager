// Port jurisdictions follow gazetteer.js. Merchants, introductions and contracts
// are for play. The two foreign courts have correspondents here, no local rule.
import { officerOf } from './cast.js'
import { entries } from './gazetteer.js'

export const patrons = {
  voc: { name: 'Dutch East India Company', short: 'Dutch VOC', ports: [0, 10, 11] },
  estado: { name: 'Portuguese Estado da Índia', short: 'Estado da Índia', ports: [1, 3, 4] },
  mughal: { name: 'Mughal Empire', short: 'Mughal Empire', ports: [7, 2] },
  qasimi: { name: 'Qasimi Yemen', short: 'Qasimi Yemen', ports: [5] },
  oman: { name: 'Yaʿrubi Oman', short: 'Yaʿrubi Oman', ports: [6] },
  eic: { name: 'English East India Company', short: 'English EIC', ports: [8] },
  aceh: { name: 'Sultanate of Aceh', short: 'Aceh', ports: [9] },
  ethiopia: { name: 'Ethiopian court', short: 'Ethiopian court', ports: [5, 7, 11], abroad: true },
  siam: { name: 'Kingdom of Siam', short: 'Siam', ports: [10, 8], abroad: true },
}
const authorities = entries.map(({ id }) =>
  Object.keys(patrons).find((k) => !patrons[k].abroad && patrons[k].ports.includes(id)),
)
const independent = { id: null, service: false }
const starts = [
  independent,
  independent,
  { id: 'estado', port: 1 },
  { id: 'eic', port: 8 },
  { id: 'eic', port: 8 },
  { id: 'mughal', port: 7, service: true },
  { id: 'ethiopia', port: 5, service: true },
  { id: 'mughal', port: 7 },
  independent,
]

// Absence of a saved decision gives older voyages their traveler's starting
// connection. Resigning is an explicit decision and survives a reload.
export const affiliation = (s) => s.affiliation ?? starts[s.id] ?? independent
export const hasTie = (s, id) => affiliation(s).id === id
export const status = (a) => (a.service ? 'In service' : a.id ? 'Connected' : 'Independent')
export function tiesLine(s) {
  const a = affiliation(s)
  return status(a) + (a.id ? ' · ' + patrons[a.id].short : '')
}
export function contact(s) {
  const a = affiliation(s)
  if (a.id === 'siam') return 'Kosa Lek, minister at Ayutthaya'
  if (a.id === 'ethiopia') return 'Emperor Yohannes I'
  if (a.id === 'mughal' && s.id === 5 && a.service) return 'Prince Muʿazzam, Shah Alam'
  if (a.id === 'eic' && s.id === 4) return 'Richard Burnaby in Ayutthaya'
  if (a.id === 'eic' && s.id === 3) return 'Thomas at the Madras warehouse'
  if (a.id === 'estado' && s.id === 2 && a.port === 1) return 'Rosa on the Rua Direita'
  if (a.id) return officerOf(a.port).name + ' at ' + entries[a.port].name
  return ''
}
export function affiliationContext(s) {
  const a = affiliation(s)
  return a.id ? tiesLine(s) + ' via ' + contact(s) + '.' : 'Independent merchant, no patron.'
}
export const recordAt = (s, i) => s.life?.records?.[i] ?? 0
const reliable = (s, i) => recordAt(s, i) >= 0

// Personal acquaintances stay local and do not bind a whole coast.
export function introductionPorts(s) {
  const a = affiliation(s)
  return a.id ? (a.service ? patrons[a.id].ports : [a.port]) : []
}
export const bearsSeal = (s, i) =>
  s.id === 6 && hasTie(s, 'ethiopia') && affiliation(s).service && patrons.ethiopia.ports.includes(i)
export function introduced(s, i) {
  const r = s.regard
  return (
    reliable(s, i) &&
    (introductionPorts(s).includes(i) ||
      (s.id === 1 && i === 9) ||
      (s.id === 8 && i === 4) ||
      !!s.ship?.trade?.friends?.[i] ||
      (s.port === i && r?.open?.at === i && r.open.key === i + '.' + s.ship.trade.legs))
  )
}
export function backing(s, from, to) {
  const a = affiliation(s)
  if (!a.service || from === to || !entries[from] || !entries[to]) return null
  const p = patrons[a.id]
  if (!p.ports.includes(from) && !p.ports.includes(to)) return null
  if (!reliable(s, from) || !reliable(s, to)) return null
  return { id: a.id, name: p.name }
}

const promised = (s) => s.ship.trade.lots.find((l) => l.patron)
const signed = (s, i) => !!s.ship.trade.friends?.[i] || recordAt(s, i) >= 4
export function canSupply(s) {
  const h = s.ship
  return (
    s.id === 0 &&
    s.port === 0 &&
    !s.mannarSupplied &&
    reliable(s, 0) &&
    (h.food < 100 || h.water < (h.gear.tank ? 150 : 100))
  )
}

// Offers are derived from the actual port and rechecked at the moment of signing.
// Service covers the passage only on a named consignment, never on private goods.
export function prospects(s) {
  const a = affiliation(s),
    i = s.port,
    local = authorities[i],
    lot = promised(s)
  if (lot)
    return {
      reason:
        'Deliver the sponsored parcel to ' +
        entries[lot.to].name +
        (lot.sailed ? '' : ' or return it at the market') +
        ' before changing patrons.',
    }
  if (!local) return { reason: 'Come ashore to change ties.' }
  const actions = []
  if (a.id)
    actions.push({ key: 'leave', label: a.service ? 'Leave service' : 'End connection', next: independent })
  if (!reliable(s, i)) return { actions, reason: 'Make good with the port before asking for backing.' }
  const eligible = signed(s, i)
  // Ruangsilp & Wibulsilp, JSS, p. 109, date the assignment to 1680.
  // A letter follows a successful delivery instead of assuming a court
  // appointment at the start. The change of employer is the player's choice.
  if (s.id === 4 && a.id === 'eic' && patrons.siam.ports.includes(i) && eligible) {
    actions.unshift({
      key: 'siam',
      label: 'Enter Siamese service',
      next: { id: 'siam', port: i, service: true },
    })
  }
  let reason = ''
  if (a.id === local) {
    if (!a.service && eligible)
      actions.unshift({
        key: 'serve',
        label: local === 'eic' ? 'Enter EIC service' : 'Enter service',
        next: { id: local, port: i, service: true },
      })
    else if (!a.service) reason = 'Deliver freight here or earn the port’s trust for an offer of service.'
  } else if (!a.id) {
    if (recordAt(s, i) > 0 || eligible)
      actions.push({ key: 'connect', label: 'Accept introduction', next: { id: local, port: i } })
    else reason = 'Sell a cargo here first. ' + officerOf(i).name + ' can introduce you.'
  } else if (!actions.some((o) => o.key === 'siam'))
    reason = 'Leave your current patron first to seek a local connection.'
  return { actions, reason }
}

export function acceptTie(s, key) {
  if (key === 'stores') {
    if (!canSupply(s)) return false
    s.ship.food = 100
    s.ship.water = s.ship.gear.tank ? 150 : 100
    s.mannarSupplied = true
    return true
  }
  const choice = prospects(s).actions?.find((c) => c.key === key)
  if (!choice) return false
  s.affiliation = { ...choice.next }
  return true
}
export const localPatron = (i) => patrons[authorities[i]]
