import { inline } from './world.js'
import { button } from './journal.js'
import { cargoCut } from './prints.js'
import { entries } from './gazetteer.js'
import { draft } from './hold.js'
import { goodsForSale } from './trade.js'
import { reservationPrice, priceAt } from './commerce.js'
import { feet, tideNames, lighterOffer, transferPrice, surfStrength, barZ } from './landfall.js'

export const plus = (n) => (n >= 0 ? '+' + n : '−' + Math.abs(n))
export const label = (k) => goodsForSale[k][0]
export const port = (i) => entries[i].name
const action = (op, id, text, main = false) => button('book-' + op + '-' + id, text, main)
const line = (name, note, btn, key) =>
  '<div class="cargoLine">' +
  (key != null ? cargoCut(key) : '') +
  '<div><b>' +
  name +
  '</b><small>' +
  note +
  '</small></div>' +
  btn +
  '</div>'
export const note = (text) => '<p class="caption">' + text + '</p>'
export const order = (title, body) =>
  '<details class="affair"><summary>' + title + '</summary>' + body + '</details>'
const record = (url, title, text) =>
  note('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + title + ' ↗</a> · ' + text)
export const fort = record(
  'https://upload.wikimedia.org/wikipedia/commons/e/e9/Diary_and_consultation_book_..._%28serial%29_%28IA_diaryconsultatio78792madr%29.pdf#page=127',
  'Fort St George council, 19 August 1678, p. 105',
  'After a fatal night crossing the English council cleared the boatmen it questioned. Kaveri and this voyage are fictional.',
)
export const shore = record(
  'https://sejarah-nusantara.anri.go.id/hartakarun/item/05/translation_en',
  'Report of Den Arent, 1689',
  'A Dutch account describes a shifting river mouth, a weighing house and buyers carrying cloth onward. Depths, prices and crews here are invented.',
)
export const ort = record(
  'https://obrasraras.sibi.usp.br/xmlui/bitstream/handle/123456789/1956/S-263704-1-1_ORTA_Coloquios_dos_simples_e_drogas_da_India_1891.pdf?sequence=1#page=136',
  'García da Orta, ninth colloquy, 1563',
  'Two dark resins can look alike. Smell mattered to some buyers. A rubbed fragment cannot establish where the resin grew.',
)
export function resin(l, canBuy, i, cabinet) {
  const r = l.resin
  let text = r.marked ? 'The seller’s mark is intact.' : 'No mark on the wrapper.'
  if (r.crack) text += r.fragrant ? ' Pale flecks in a dark break.' : 'Bark chips in the fracture.'
  if (r.rub)
    text += r.fragrant
      ? ' A sweet scent clings to your thumb. Rosa in Goa offers ' +
        ((r.witness ? 24 : 12) + (cabinet ? 9 : 0)) +
        ' extra.'
      : 'The faint scent fades. Try the Melaka buyers.'
  if (r.witness) text += ' Muthu saw the sample opened.'
  return (
    '<div class="resin">' +
    note(text) +
    (canBuy
      ? '<div class="flex">' +
        (!r.crack ? action('crack', l.id, 'Split a piece') : '') +
        (!r.rub ? action('rub', l.id, 'Rub a shaving') : '') +
        (r.rub && !r.witness && i === 9 ? action('witness', l.id, 'Ask Muthu to witness') : '') +
        '</div>'
      : '') +
    '</div>'
  )
}
export function noteOfSale(t) {
  const v = t.cleared
  if (!v) return ''
  const bonus = v.premium ? ' · extras ' + plus(v.premium) : ''
  return order(
    (v.back ? 'Round trip ' + plus(v.trip) : 'At the scales ' + plus(v.legProfit ?? v.profit)) + ' silver',
    note(
      (v.lines || [])
        .map(
          (l) =>
            label(l.key) +
            ' ' +
            l.amount +
            (l.owner ? ' for carriage' : l.agreed ? ' signed' : l.wet ? ' damp' : ''),
        )
        .join(' · '),
    ) +
      note(
        'Last sale ' +
          v.gross +
          ' · credit −' +
          v.debt +
          ' · passage −' +
          v.fee +
          (v.duty ? ' · duty −' + v.duty : '') +
          bonus +
          ' · in hand ' +
          plus(v.cash),
      ) +
      note(
        'Trading profit to date ' +
          plus(t.profit) +
          (v.back && t.lifetime === 1 ? ' · Brokers now allow a fourth lot.' : ''),
      ),
  )
}
export function barReport(s, q) {
  const d = draft(s),
    n = Math.max(0, Math.ceil((d - feet[q.tide]) / 1.5))
  let message =
    tideNames[q.tide] +
    ' water · ' +
    feet[q.tide] +
    ' ft in the cut · draw ' +
    d +
    ' ft. ' +
    (n
      ? 'Wait or transfer ' +
        n +
        ' lot' +
        (n > 1 ? 's' : '') +
        ' for ' +
        transferPrice(s.ship.trade, q.tide, n) +
        ' silver.'
      : 'You can cross.')
  if (q.rival) {
    const l = s.ship.trade.lots.find((l) => l.key === q.rival && !l.reserved && !l.hire)
    message +=
      ' Red Kite carries ' +
      inline(label(q.rival)) +
      (l ? ' · if she sells first, expect ' + priceAt(s, l.key, 9, l.cost, 2) + ' for your first lot.' : '.')
  }
  return message
}
export function sandbarPage(s) {
  const a = s.ship.trade.approach,
    o = lighterOffer(s)
  if (!o) return ['River mouth', 'Aceh', button('close', 'Resume')]
  const r = a.rival
  return [
    'The Aceh bar',
    tideNames[a.tide] + ' water · ' + s.coins + ' silver',
    '<div class="bills">' +
      line(
        'Deepest cut · ' + o.depth + ' ft',
        'Your draught · ' + o.d + ' ft',
        Math.abs(a.cut - s.x) < 8 ? 'In line' : 'Steer ' + (a.cut > s.x ? 'east' : 'west'),
      ) +
      note(
        '“Look for the dark water between the white combs. I’ll send the shallow boats ahead if you want them.”',
      ) +
      (r && !s.ship.trade.lostSail
        ? note(
            r.sold
              ? 'Aminah has delivered two bales.'
              : 'Aminah brings ' + inline(label(r.key)) + '. Waiting gives her the first sale.',
          )
        : '') +
      (o.possible
        ? button(
            'bar-boats',
            'Transfer ' + o.need + ' lot' + (o.need > 1 ? 's' : '') + ' · 1 hour · ' + o.cost + ' silver',
            true,
          )
        : o.need
          ? note('The crews need ' + o.cost + ' silver or more bales to lift.')
          : '') +
      (!a.sample &&
      (s.bourse?.people['9-m']?.cash ?? Infinity) >= 43 &&
      r &&
      !r.sold &&
      !s.ship.trade.lostSail &&
      !s.ship.trade.lots.some((l) => l.reserved) &&
      s.ship.trade.lots.some((l) => l.key === 20 && !l.hire)
        ? button(
            'bar-sample',
            'Send a swatch · fix one bale at ' +
              reservationPrice(
                s,
                s.ship.trade.lots.find((l) => l.key === 20),
                9,
              ),
          )
        : '') +
      (a.tide < 2 ? button('bar-wait', 'Wait 4 hours · 8½ ft') : '') +
      button('close', 'Steer myself') +
      shore +
      '</div>',
  ]
}
export function pilotCall(s, touch = false) {
  const t = s.ship.trade,
    a = t.approach
  if (t.surf)
    return s.ship.mode === 1
      ? 'Reefed · clear to cross'
      : surfStrength(s.time) < 0.5
        ? 'Lull · cross now'
        : touch
          ? 'Breakers · tap Trim or wait'
          : 'Breakers · reef with F or wait for a lull'
  if (!a?.merchant) return ''
  if (a.cut == null || a.past)
    return a.rival && !a.rival.sold && !t.lostSail ? 'Make the quay before Red Kite' : 'Make for the quay'
  const d = draft(s, a.off.length)
  if (a.cast && s.time - a.cast.at < 3) return a.cast.low + ' ft ahead · draught ' + d + ' ft'
  return (
    (a.surveyed || s.z > barZ - 55 ? feet[a.tide] + ' ft in cut' : 'Sound ahead') +
    ' · draw ' +
    d +
    ' ft · ' +
    (touch ? 'Tap Lead' : 'Hold R to sound')
  )
}
export function seaDecision(q) {
  const reason = q.rival
    ? 'Aminah signals from Red Kite. Her spar has split. She offers a boat at the Aceh bar for a tow.'
    : [
        'The patrol wants to inspect the hold. Press through and risk seven points of hull damage.',
        'Two hands are feverish. Press on with a smaller crew at landfall.',
        'Squalls ahead. The first exposed cloth wrapper could take water.',
      ][q.risk]
  return (
    '<p>' +
    reason +
    '</p><div class="nextWatch">' +
    (q.pass ? button('risk-pilot', 'Use your pilot', true) : '') +
    (q.rival ? button('risk-tow', 'Tow Red Kite · +1 day, one boat free') : '') +
    button(
      'risk-race',
      q.rival ? 'Leave her astern · ' + ['−7 hull', 'short crew', 'risk wet cloth'][q.risk] : 'Press on',
      true,
    ) +
    button('risk-wait', 'Shelter · +2 days' + (q.cut != null ? ' · high water' : '')) +
    '</div>'
  )
}
