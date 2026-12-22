import { button } from './journal.js'
import { mayHaggle } from './haggle.js'
import { actors } from './factors.js'
import { cargoCut } from './prints.js'
import { entries, localKeys } from './gazetteer.js'
import { regionOf } from './coasts.js'
import { carried, quoteDeck } from './consignments.js'
import { occupied, draft, capacityOf, fullHold } from './hold.js'
import { goodsForSale, invoice, schedule, requestFor, bid } from './trade.js'
import { defaultBuyer, merchant, freight, reservationPrice, priceAt, supply } from './commerce.js'
import { feet, tideNames, lighterOffer, transferPrice, surfStrength, barZ, barDepth } from './landfall.js'

const plus = (n) => (n >= 0 ? '+' + n : '−' + Math.abs(n))
const label = (k) => goodsForSale[k][0]
const port = (i) => entries[i].name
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
const note = (text) => '<p class="caption">' + text + '</p>'
const order = (title, body) =>
  '<details class="affair"><summary>' + title + '</summary>' + body + '</details>'
const record = (url, title, text) =>
  note('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + title + ' ↗</a> · ' + text)
const fort = record(
  'https://upload.wikimedia.org/wikipedia/commons/e/e9/Diary_and_consultation_book_..._%28serial%29_%28IA_diaryconsultatio78792madr%29.pdf#page=127',
  'Fort St George council, 19 August 1678, p. 105',
  'After a fatal night crossing the English council cleared the boatmen it questioned. Kaveri and this voyage are fictional.',
)
const shore = record(
  'https://sejarah-nusantara.anri.go.id/hartakarun/item/05/translation_en',
  'Report of Den Arent, 1689',
  'A Dutch account describes a shifting river mouth, a weighing house and buyers carrying cloth onward. Depths, prices and crews here are invented.',
)
const ort = record(
  'https://obrasraras.sibi.usp.br/xmlui/bitstream/handle/123456789/1956/S-263704-1-1_ORTA_Coloquios_dos_simples_e_drogas_da_India_1891.pdf?sequence=1#page=136',
  'García da Orta, ninth colloquy, 1563',
  'Two dark resins can look alike. Smell mattered to some buyers. A rubbed fragment cannot establish where the resin grew.',
)
function resin(l, canBuy, i, cabinet) {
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
function noteOfSale(t) {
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
export function manifestPage(s, canBuy) {
  const i = regionOf(s),
    to = defaultBuyer(s, i),
    h = s.ship,
    t = h.trade,
    local = invoice(s, i),
    q = schedule(s, to, false)
  const room = !fullHold(s),
    held = t.lots.some((l) => l.hire),
    o = requestFor(s, i)
  const freightJob = freight(i, to)
  let body =
    '<div class="freight bills"><div class="tag">' +
    occupied(s) +
    ' / ' +
    capacityOf(t) +
    ' spaces · ' +
    draft(s) +
    ' ft draught · ' +
    s.coins +
    ' silver</div>'
  if (t.arrival?.rival && t.arrival.to === i) {
    const a = t.arrival
    body += note(
      t.lostSail
        ? 'Red Kite was lost.'
        : a.rival.sold
          ? 'Aminah sold two lots of ' +
            label(a.rival.key).toLowerCase() +
            (a.won ? ' after your first sale.' : ' before you. Signed bids stand.')
          : 'You beat Red Kite to the scales.',
    )
    if (a.expense) body += note('Boat crews paid ' + a.expense + ' silver.')
  }
  if (canBuy && local.count > 1)
    body += note(
      'Each button shows what you get for selling that lot first. ' +
        (local.fee ? 'The first sale pays the passage.' : 'The passage is paid.'),
    )
  body += noteOfSale(t)
  if (canBuy && mayHaggle(s))
    body +=
      '<div class="haggleCall">' +
      button('haggle', 'Bargain with ' + actors[i + '-m'].name, true) +
      note('Sells everything of yours. Watch their hands and finish up to a fifth higher.') +
      '</div>'
  const privateDeal = t.lots.some((l) => l.reserved)
  for (const l of t.lots) {
    const value = local.rows.some((r) => r.lot === l) ? invoice(s, i, l.id).cash : null
    const signed = l.reserved
    const info = l.hire
      ? l.owner + ' → ' + port(l.to) + ' · fee ' + l.hire
      : (l.owed ? 'Owe ' + l.owed : 'Paid ' + l.cost) +
        (l.wet ? ' · wet wrap −9' : l.sample ? ' · marked swatch +6 at Aceh' : '') +
        (signed
          ? ' · ' + signed.name + ' signed for ' + signed.amount + ' at ' + port(signed.to)
          : ' · ' + port(l.from))
    const allow =
      canBuy &&
      (s.bourse?.people[to + '-m']?.cash ?? Infinity) >= reservationPrice(s, l, to) &&
      !l.sailed &&
      !privateDeal &&
      !l.hire &&
      l.from === i &&
      !l.wet
    body += line(
      label(l.key),
      info,
      canBuy && value !== null && s.coins + value >= 0
        ? action('sell', l.id, (l.hire ? 'Deliver' : 'Sell') + ' · ' + plus(value))
        : allow
          ? action('reserve', l.id, 'Fix at ' + reservationPrice(s, l, to))
          : '',
      l.key,
    )
    if (l.wet && canBuy && s.coins >= 4) body += action('wrap', l.id, 'Change wrapper · 4')
    if (l.resin) body += resin(l, canBuy, i, s.ship.trade.furniture === 'cabinet')
  }
  if (t.letter)
    body += note(
      (t.passenger ? 'Kaveri and the letter' : 'Thomas’s letter') +
        ' for Aceh · ' +
        (t.letter.pay ?? (t.passenger ? 16 : 6)) +
        ' silver',
    )
  if (carried(s))
    body += line(
      carried(s).name,
      'Quay clerk · paid ' +
        s.quay.lot.paid +
        ' · ' +
        (s.quay.lot.id !== i ? port(i) + ' ' + quoteDeck(s, i) : port(to) + ' ' + quoteDeck(s, to, true)),
      canBuy ? button('quayTrade', 'Clerk') : '',
    )
  if (canBuy && local.count) {
    if (o?.aboard)
      body += o.signed
        ? note(o.buyer + ' approved your sample · +' + o.bonus)
        : button('track-door-' + i + '-' + o.j, 'Show ' + o.buyer + ' a sample · +' + o.bonus)
    body += line(
      'Settle imports',
      'Gross ' +
        local.gross +
        ' · passage −' +
        local.fee +
        (local.debt ? ' · credit −' + local.debt : '') +
        (local.letter ? ' · letter +' + local.letter : '') +
        (local.premium > (local.letter || 0) ? ' · extras +' + (local.premium - (local.letter || 0)) : '') +
        ' · net ' +
        plus(local.profit - (t.settledLeg !== t.legs ? t.arrival?.expense || 0 : 0)),
      button('unload', 'Collect ' + local.cash, true),
    )
  }
  if (canBuy) {
    body +=
      '<div class="billRoute"><b>For ' + port(to) + '</b>' + button('passages', 'Change port') + '</div>'
    if (held && ![i, to].includes(t.lots.find((l) => l.hire).to))
      body += note(
        'Your paid freight is for ' +
          port(t.lots.find((l) => l.hire).to) +
          '. This passage earns no fee on it.',
      )
    if (!held && room)
      body += line(
        merchant(i) + '’s freight',
        'One space · stores advanced',
        action('carry', to, 'Carry · +' + freightJob.hire, !occupied(s)),
        freightJob.key,
      )
    const available = localKeys(i)
    if (i === 8) available.reverse()
    if (t.warrants?.[i]) available.unshift(i + 6)
    if (room)
      for (const k of available) {
        const cost = goodsForSale[k][1],
          next = bid(s, k, to),
          warrant = k >= 6 && k <= 8,
          credit = warrant || (s.coins < cost && k === localKeys(i)[1] && !t.lots.length)
        const tag = credit ? 'Owe ' + (cost + (warrant ? 0 : 5)) : 'Buy · ' + cost
        body += line(
          label(k),
          'Next bid ' +
            next +
            ' · ' +
            plus(next - cost - (credit && !warrant ? 5 : 0)) +
            ' margin' +
            (supply(s, k, to) ? ' · already supplied' : ''),
          credit || s.coins >= cost ? button('load-' + k, tag) : '<small>Need ' + cost + '</small>',
          k,
        )
      }
    if (
      t.lots.at(-1)?.from === i &&
      !t.lots.at(-1).reserved &&
      !t.lots.at(-1).advanced &&
      !t.lots.at(-1).sailed
    )
      body += button('unpack', 'Return last lot')
    if (q.count)
      body += note(
        'Convoy · ' +
          q.days +
          ' days · costs ' +
          q.fee +
          ' · estimated net ' +
          plus(q.profit) +
          (q.sponsored ? ' · provisions assured' : ''),
      )
    if (q.cut != null) body += note(barReport(s, q))
    if (!q.sponsored && (h.water < q.water + 11 || h.food < q.food + 8 || h.hull < 18))
      body += note('Short on stores for ' + port(to) + '. Refill here or carry paid freight for the voyage.')
    body +=
      '<div class="flex">' +
      button('depart', 'Walk to the pier', true) +
      button('yard', 'Refit') +
      (!q.ok || h.water < q.water + 11 || h.food < q.food + 8 || h.water < 50 || h.food < 40 || h.hull < 50
        ? button('provision', 'Refill · ' + (h.courts.length === 3 ? 0 : 12))
        : '') +
      '</div>'
    if (t.lots.some((l) => l.from === i && !l.sailed && !l.hire && !l.reserved) && !privateDeal)
      body += button('parley', 'Negotiate with ' + merchant(i))
    if (i === 8 && t.lots.some((l) => l.key === 20 && !l.reserved && !l.sample && !l.sailed))
      body += button('track-door-8-0', 'Ask Meenakshi for a marked swatch')
    if (i === 8 && !t.night && !t.letter)
      body += order(
        'The night boat · a letter for Aceh',
        '<p>“No more crossings in the dark.” The boatmen refuse Thomas’s order. Kaveri wants to take their account to her brother in Aceh. She’ll wait for daylight. Thomas wants his letter sent now.</p><div class="flex">' +
          action('night', 1, 'Letter only · 6') +
          (room ? action('night', 2, 'Take Kaveri · 1 space, 1 day · 16') : 'Free one space for Kaveri.') +
          '</div>' +
          fort,
      )
    if (i === 8 && t.night)
      body += note(
        t.night === 'witness'
          ? 'The crew remember Kaveri. They will see your bales through the breakers.'
          : 'The clerk has word that his letter arrived. The boatmen still want a witness.',
      )
    if (i === 9)
      body += order(
        'Black resin · a buyer in Goa',
        note(
          'Muthu will witness the opening of a dark lot of benzoin. Rub a shaving before you commit it to a buyer.',
        ) + ort,
      )
    const leads = available.map((k) => {
      const ranked = entries
        .filter((e) => e.id !== i)
        .map((e) => ({ to: e.id, value: bid(s, k, e.id) }))
        .sort((a, b) => b.value - a.value)
      const pick = ranked.find((r) => r.to !== to)
      const route = schedule(s, pick.to, false)
      return line(
        label(k),
        merchant(pick.to) + ' · ' + route.days + ' days · ' + route.season,
        button('quote-' + pick.to, port(pick.to) + ' · ' + pick.value),
      )
    })
    body += order(
      'Other buyers · day ' + (1 + Math.floor(h.day)),
      leads.join('') + note('Choose a correspondent to compare the next lot at their port.'),
    )
    body += order(
      'How bids work · day ' + (1 + Math.floor(h.day)),
      note(
        merchant(to) +
          '’s estimate for the next lot. Each delivery lowers open bids until the house sells on. Fix one price before sailing to commit that bale to the named port. Passage is deducted once at the scales. Sell a local cargo on the return trip to unlock a fourth space.',
      ) + (to === 9 ? shore : ''),
    )
  } else if (!occupied(s)) body += note('Your hold is empty. Find a freight contract at the market.')
  return body + '</div>'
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
      label(q.rival).toLowerCase() +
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
              : 'Aminah brings ' + label(r.key).toLowerCase() + '. Waiting gives her the first sale.',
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
