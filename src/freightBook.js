import { nurses } from './gifts.js'
import { inline } from './world.js'
import { button } from './parts.js'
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
    (v.back
      ? 'Made on the round trip ' + plus(v.trip)
      : 'Made on this sale ' + plus(v.legProfit ?? v.profit)) + ' silver',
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
    'The river bar at Aceh: ' +
    tideNames[q.tide].toLowerCase() +
    ' water, ' +
    feet[q.tide] +
    ' feet in the channel. Your ship draws ' +
    d +
    ' feet. ' +
    (n
      ? 'Wait for the tide, or move ' +
        n +
        ' lot' +
        (n > 1 ? 's' : '') +
        ' into boats for ' +
        transferPrice(s.ship.trade, q.tide, n) +
        ' silver.'
      : 'You can cross.')
  if (q.rival) {
    const l = s.ship.trade.lots.find((l) => l.key === q.rival && !l.reserved && !l.hire)
    message +=
      ' The Red Kite is carrying ' +
      inline(label(q.rival)) +
      ' there too' +
      (l ? '. If she sells first, expect ' + priceAt(s, l.key, 9, l.cost, 2) + ' for your first lot.' : '.')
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
    tideNames[a.tide] + ' water',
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
      (() => {
        const cloth = s.ship.trade.lots.find((l) => l.key === 20 && !l.hire)
        const price = cloth ? reservationPrice(s, cloth, 9) : 0
        return !a.sample &&
          cloth &&
          (s.bourse?.people['9-m']?.cash ?? Infinity) >= price &&
          r &&
          !r.sold &&
          !s.ship.trade.lostSail &&
          !s.ship.trade.lots.some((l) => l.reserved)
          ? button('bar-sample', 'Send a swatch · fix one bale at ' + price)
          : ''
      })() +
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
  if (!a) return ''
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
export function seaDecision(q, s) {
  const ahead = [
    'A patrol ship signals you to stop and be searched. If you press on she fires as you pull away.',
    'Two of the crew have a fever. If you press on, the ship will be slow to handle when you make land.',
    q.light === 'aloft'
      ? 'Squalls all night, and now a small pale light stands at the masthead. Seamen say that when it is seen aloft the worst of the storm is past.'
      : q.light === 'deck'
        ? 'Squalls all night, and a small pale light creeps along the deck. Seamen say that is a bad sign. If you press on, the wrapper of one bale will take water.'
        : 'Squalls lie ahead. If you press on, the wrapper of one bale will take water.',
  ][q.risk]
  const reason = q.rival
    ? 'Aminah, master of the Red Kite, signals you. Her spar has split. Tow her to Aceh and she will lend you one of her boats at the river bar.</p><p>' +
      ahead
    : ahead
  const cost = [
    '7 hull damage',
    'short-handed at landfall',
    q.light === 'aloft' ? 'the worst is past' : 'one wet wrapper',
  ][q.risk]
  return (
    '<p>' +
    reason +
    '</p><div class="nextWatch">' +
    (q.pass ? button('risk-pilot', 'Let your pilot find a way round · no loss', true) : '') +
    (nurses(s, q) ? button('risk-treat', 'Treat them yourself · no loss', true) : '') +
    (q.rival ? button('risk-tow', 'Tow her · 1 day more, and a boat at the bar') : '') +
    button('risk-race', (q.rival ? 'Leave her and press on · ' : 'Press on · ') + cost, true) +
    button(
      'risk-wait',
      ['Stop for the search', 'Rest the crew at anchor', 'Wait for it to pass'][q.risk] +
        ' · 2 days more' +
        (q.cut != null ? ', and high water at the bar' : '') +
        (q.rival ? ', but the Red Kite sells first' : ''),
    ) +
    '</div>'
  )
}
