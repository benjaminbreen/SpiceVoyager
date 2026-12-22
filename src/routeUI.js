import { inline } from './world.js'
import { manifestPage, barReport, seaDecision } from './freightBook.js'
import { defaultBuyer } from './commerce.js'
import { entries, localKeys } from './gazetteer.js'
import { carriageNote } from './consignments.js'
import { lane } from './seaLanes.js'
import { shore } from './atlasShore.js'
import { cargoCut } from './prints.js'
import { allPorts as ports, regionOf } from './coasts.js'
import { button } from './journal.js'
import { gauges } from './ledger.js'
import {
  goodsForSale,
  requestFor,
  bid as nextBid,
  slots,
  invoice,
  schedule,
  outposts,
  location,
  station,
  offshore,
  farPort,
} from './trade.js'
const signed = (n) => (n >= 0 ? '+' + n : String(n))
const row = (a, b) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>'
const pin = ([x, y]) => [(x - 31) * 10, (31 - y) * 10].map((n) => +n.toFixed(1))
export function oceanChart(i, to, f = 0) {
  const path = 'M' + lane(i, to).path.map(pin).join('L')
  const offsets = [
    [10, 19],
    [10, 6],
    [18, -22],
    [12, -8],
    [10, 5],
    [11, 7],
    [-16, -14],
    [13, -4],
    [12, 1],
    [-11, -14],
    [8, -10],
    [-11, 24],
  ]
  return `<svg class="passmap atlasMap" viewBox="0 0 850 500" role="img" aria-label="${i === to ? 'Ports of the Indian Ocean' : 'Passage from ' + entries[i].name + ' to ' + entries[to].name}">
 <defs><pattern id="ruled" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 0H50V50" fill="none" stroke="#20564f" stroke-opacity=".23"/></pattern><pattern id="engrave" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V5" stroke="#875838" stroke-opacity=".24"/></pattern><path id="land" d="${shore}"/></defs>
 <rect width="850" height="500" fill="#a2c8b9"/><rect width="850" height="500" fill="url(#ruled)"/>
 <use href="#land" fill="#f5e4c4" stroke="#47887e" stroke-width="9" stroke-opacity=".5"/><use href="#land" fill="url(#engrave)" stroke="#564e38" stroke-width="1.6"/>
 <g font-family="Georgia,serif" font-style="italic" fill="#34584d" font-size="17"><text x="234" y="213">Arabian Sea</text><text x="533" y="164">Bay of Bengal</text><text x="292" y="425" letter-spacing="4" font-size="22">Indian Ocean</text></g>
 <path id="sailed" d="${path}" pathLength="100" fill="none" stroke="#912b20" stroke-width="4" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - f)}"/>
 <path d="${path}" fill="none" stroke="#912b20" stroke-width="2.5" stroke-dasharray="6 5"/>
 ${entries
   .map(({ name, id, lon, lat }) => {
     const [x, y] = pin([lon, lat]),
       [dx, dy] = offsets[id]
     return `<g transform="translate(${x} ${y})" data-a="destination-${id}"><circle r="${id === to ? 9 : 6}" fill="${id === to ? '#a6311c' : '#143c37'}" stroke="#fff5d3" stroke-width="2"/><text x="${dx}" y="${dy}" text-anchor="${id === 11 || id === 6 ? 'end' : id === 2 || id === 9 ? 'middle' : 'start'}" font-family="Georgia,serif" font-weight="bold" font-size="18" fill="${id === to ? '#9e221d' : '#312721'}" stroke="#f6e9ca" stroke-width="4" paint-order="stroke">${name}</text></g>`
   })
   .join('')}
 <g id="pinShip" visibility="${i === to ? 'hidden' : 'visible'}" transform="translate(${pin(lane(i, to).path[0])})" fill="#561c1a" stroke="#fff9d6" stroke-width="1.6"><path d="M-13 -2L13 -2L8 5H-8Z M-2 -23V-4H-11Z M1 -19L12 -4H1Z"/></g></svg>`
}
const tales = [
  [
    'Mari · pearl diver',
    'The shell heaps mark the old sorting floors. Bring me the three baskets the tide scattered. My brother will guide your next crossing.',
  ],
  [
    'Arul · shell cutter',
    'We work the thick lip of a chank. Find three good shells along the strand and I’ll trade you a pearl.',
  ],
  [
    'Selvi · fish curer',
    'We split the fish here and salt them before they go inland. Collect the three salt baskets. I can spare a few jars and mend your hull.',
  ],
  [
    'Antão · ferryman',
    'The chapel steps used to be our ferry landing. Find the three mooring ropes and I’ll send a pilot with you.',
  ],
  [
    'Luzia · bund keeper',
    'The bund keeps brackish water out of the rice plots. Open each of the three gates on the ebb. Watch for the change from flood to ebb.',
  ],
  [
    'Domingos · boatbuilder',
    'Laterite comes downriver on barges. Bring me three offcuts for the slip and I’ll see to your boat and your stores.',
  ],
]
export function stationPage(s) {
  const q = location(s),
    t = s.ship.trade
  if (!q) return ['Anchorage', 'Coast', button('close', 'Back')]
  const [person, text] = tales[q.i * 3 + q.j],
    done = t.calls[q.key] === t.legs,
    all = t.work?.key === q.key && t.work.mask === 7
  return [
    q.name,
    person,
    '<p>' +
      text +
      '</p><div class="tag">12 silver · ' +
      ['Pilot for one crossing', 'Gulf pearl', 'Full repairs and provisions'][q.j] +
      '</div><div class="flex">' +
      (q.key === '0-0' && !done && !all
        ? button('dive-camp', 'Dive instead · surface with 5 oysters for an extra pearl')
        : '') +
      (done
        ? button('track-outward', 'Return to sea', true)
        : button(
            all ? 'collect-call' : 'begin-call',
            all
              ? 'Collect wages'
              : q.key === '1-1'
                ? 'Tend the gates'
                : q.key === '0-0'
                  ? 'Gather baskets'
                  : 'Start work',
            true,
          )) +
      button('close', 'Leave') +
      '</div>',
  ]
}
export function stopsPage(s) {
  const i = regionOf(s),
    t = s.ship.trade
  return (
    '<div class="flex">' +
    button('track-outward', 'Open sea', true) +
    button('track-market', 'Home pier') +
    button('passages', 'Ocean chart') +
    '</div>' +
    outposts[i]
      .map(
        (q) =>
          '<button class="trek" data-a="moor-' +
          q.j +
          '"><b>' +
          q.name +
          (t.clear.includes(q.key) ? ' ✓' : '') +
          '</b><span>' +
          ['Local pilot', 'Shell trade', 'Repair & refill'][q.j] +
          ' · ' +
          Math.round(Math.hypot(s.x - q.x, s.z - q.z)) +
          ' paces</span></button>',
      )
      .join('')
  )
}
export function market(s, canBuy, printed = false) {
  if (s.openVoyage) return manifestPage(s, canBuy)
  const i = regionOf(s),
    to = s.destination != null && s.destination !== i ? s.destination : farPort(i),
    h = s.ship,
    t = h.trade,
    local = invoice(s, i),
    sale = t.cleared
  let content =
    '<div class="tag">Freight · ' +
    t.lots.length +
    '/' +
    slots(t) +
    ' lots · ' +
    t.lifetime +
    ' round trips</div>'
  if (sale)
    content +=
      '<div class="receiptLine">' +
      (sale.back
        ? (sale.partner == null
            ? 'Mannar → Goa → Mannar'
            : entries[i].name + ' → ' + entries[sale.partner].name + ' → ' + entries[i].name) + ' complete'
        : 'Account settled') +
      ' · ' +
      signed(sale.profit) +
      ' profit · ' +
      signed(t.profit) +
      ' to date</div>'
  if (sale?.back)
    content +=
      row('Round trip · best ' + t.best, signed(sale.trip) + ' silver') +
      (t.lifetime === 1 ? '<p class="caption">The brokers now trust you with a fourth lot.</p>' : '')
  if (canBuy && s.merchant && !t.legs && !t.lots.length)
    content +=
      '<p class="caption">Sell a cargo in Goa and bring a second one back to Mannar. Fill three spaces or keep silver for the shipwright.</p>'
  if (printed) {
    content +=
      '<div class="lotList">' +
      Array.from({ length: slots(t) }, (_, index) => {
        const lot = t.lots[index]
        if (!lot) return '<div class="emptyLot">Empty</div>'
        return (
          '<div>' +
          cargoCut(lot.key) +
          goodsForSale[lot.key][0] +
          (lot.owed ? ' · owe ' + lot.owed : '') +
          '</div>'
        )
      }).join('') +
      '</div>'
  }
  if (t.lots.length && !printed)
    content +=
      '<p class="caption">' +
      t.lots.map((l) => goodsForSale[l.key][0] + (l.owed ? ' (owe ' + l.owed + ')' : '')).join(' · ') +
      '</p>'
  const order = requestFor(s, i)
  if (order?.aboard)
    content += order.signed
      ? `<p>${order.buyer} approved the ${inline(order.item)}. The offer includes ${order.bonus} extra silver.</p>`
      : `<p>Before selling, show ${order.buyer} a sample of ${inline(order.item)} for ${order.bonus} more silver.</p>${button('track-door-' + i + '-' + order.j, 'Find ' + order.shop)}`
  if (local.count)
    content +=
      row('Buyer’s bid', local.gross) +
      row('Cost of lots', local.cost) +
      row('Pilotage / bonus', signed(local.premium - local.fee)) +
      (local.debt ? row('Credit due', local.debt) : '') +
      row('Net profit', signed(local.profit)) +
      (canBuy ? button('unload', 'Sell imports · ' + local.cash + ' silver', true) : '')
  if (canBuy) {
    content += '<div class="tag">For ' + ports[to].name + ' · ' + s.coins + ' silver in hand</div>'
    const available = localKeys(i)
    if (t.warrants?.[i]) available.unshift(i + 6)
    for (const k of available) {
      const [name, cost] = goodsForSale[k],
        bid = nextBid(s, k, to),
        warrant = k >= 6 && k < 9,
        credit = warrant || (s.coins < cost && k === localKeys(i)[1] && !t.lots.length),
        fee = credit && !warrant ? 5 : 0
      content +=
        '<div class="row lot">' +
        (printed ? cargoCut(k) : '') +
        '<span>' +
        name +
        (warrant ? ' · Agent’s order ×' + t.warrants[i] : '') +
        '<small class="caption"> · ' +
        ports[to].name +
        ' bids ' +
        bid +
        (printed
          ? ' &nbsp; <b class="' +
            (bid < cost + fee ? 'loss' : 'margin') +
            '">' +
            signed(bid - cost - fee) +
            ' margin</b>'
          : '') +
        '</small></span><button data-a="load-' +
        k +
        '" ' +
        (t.lots.length >= slots(t) || (!credit && s.coins < cost) ? 'disabled' : '') +
        '>' +
        (credit ? 'Consign · owe ' + (cost + fee) : 'Buy · ' + cost) +
        '</button></div>'
    }
    if (printed) content += '<small class="caption">Margins are per lot before voyage costs.</small>'
    if (t.lots.at(-1)?.from === i)
      content +=
        '<div class="caption">Each repeat lot fetches less. ' + button('unpack', 'Return last lot') + '</div>'
    if (h.water < 50 || h.food < 40 || h.hull < 50)
      content += button('provision', 'Repair & restock · ' + (h.courts.length === 3 ? 0 : 12))
    content +=
      '<div class="flex">' +
      button('depart', 'Walk to the pier', true) +
      button('passages', 'Compare passages') +
      '</div>'
  }
  return '<div class="freight">' + content + '</div>'
}
export function routePage(g, k) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    i = regionOf(s)
  if (k === 'station') return stationPage(s)
  if (k === 'hail')
    return [
      'The water boat',
      'Coastal traders',
      gauges(s) +
        '<p>“Water from the well, rice and salted fish. We can top up your stores for six silver.”</p><div class="flex">' +
        (s.coins >= 6 ? button('supplyboat', 'Fill up · 6 silver', true) : '') +
        button('close', 'Cast off') +
        '</div>',
    ]
  if (k === 'crossing') {
    const q = t.crossing,
      choice = q.phase === 'decision',
      from = q.from
    const issue = [
      'A sail has followed us since noon. Take the zigzag channel to shake them.',
      'Two sailors are ill. With fewer hands we’ll be slower. Catch the gusts.',
      'A squall covers the outer channel. Reef the sail to protect the hull.',
    ][q.risk]
    const penalty = ['hull', 'food', 'water'][q.risk]
    const actions =
      choice && q.merchant
        ? seaDecision(q)
        : choice
          ? '<p>' +
            issue +
            '</p><div class="nextWatch">' +
            (q.pass ? button('risk-pilot', 'Use your island pilot · keep bonus', true) : '') +
            button('risk-wait', 'Shelter · +2 days, forgo bonus') +
            button('risk-race', 'Race the tide · risk 12 ' + penalty, true) +
            '</div><p class="caption">Pass two marks and land within 22 seconds to keep ' +
            q.bonus +
            ' silver.</p>'
          : '<h3 id="watchDay">Under way</h3><p class="caption" id="logline"></p>' +
            button('skipsea', 'Skip ahead')
    return [
      choice ? q.riskName : ports[q.to].name + ' bound',
      'At sea · ' + q.days + ' days',
      '<div class="bookspread">' +
        oceanChart(from, q.to, choice || q.phase === 'in' ? 0.5 : 0) +
        '<div>' +
        actions +
        '</div></div>',
    ]
  }
  const to =
    g.nextPort === i || !ports[g.nextPort] ? (s.openVoyage ? defaultBuyer(s, i) : farPort(i)) : g.nextPort
  const fast = !!g.express,
    q = schedule(s, to, fast),
    v = invoice(s, to),
    can = s.port < 0 && offshore(s) && !h.run && !t.approach
  const order = requestFor(s, to)
  const localOrder = order
    ? `<p class="caption">${order.buyer} at ${order.shop} seeks ${inline(order.item)} from ${order.source}. Show a sample before selling for ${order.bonus} extra silver.${order.aboard ? ' You have it aboard.' : ''}</p>`
    : ''
  const destinations = entries
    .map((p, j) => (j === i ? '' : button('destination-' + j, p.name, j === to)))
    .join('')
  const modes = button('mode-0', 'Convoy', !fast) + button('mode-1', 'Express', fast)
  return [
    'Outward from ' + ports[i].name,
    'Sea chart · Day ' + (1 + Math.floor(h.day)) + ' · 1679',
    '<div class="laneBook"><div>' +
      oceanChart(i, to) +
      '<div class="portChoices">' +
      destinations +
      `</div></div><div><div class="tag">${entries[to].sub} · ${q.miles.toLocaleString('en')} nm</div><h3>${entries[to].name}</h3>
      <p class="caption">${entries[to].rule} · ${entries[to].note}</p><p><b>${localKeys(to)
        .map((k) => goodsForSale[k][0])
        .join(' · ')}</b></p>
      ${localOrder}${q.calls ? '<p class="caption">Includes ' + q.calls + ' watering stop' + (q.calls > 1 ? 's' : '') + ' en route.</p>' : ''}<div class="flex">` +
      modes +
      '</div><div class="tag">' +
      q.days +
      ' days · ' +
      (q.season ? q.season + ' · ' : '') +
      (q.following ? 'Fair wind' : 'Headwind') +
      (q.known ? ' · Charted' : '') +
      '</div>' +
      (q.wages
        ? row(
            s.coins < q.wages ? 'Short of crew wages' : 'Crew wages at departure',
            '−' + q.wages + ' silver',
          )
        : '') +
      carriageNote(s, to) +
      row('Water · ' + Math.floor(h.water) + ' aboard', '−' + q.water) +
      row('Food · ' + Math.floor(h.food) + ' aboard', '−' + q.food) +
      (v.count
        ? row((s.openVoyage ? 'Estimate for ' : 'Offer for ') + v.count + ' lots', v.gross) +
          row('Net after costs', signed(q.profit) + ' silver')
        : '<p class="caption">No freight for this port. Cabinet goods sell separately.</p>') +
      '<p class="caption">' +
      (s.openVoyage
        ? (fast
            ? 'Express · ' + q.fee + ' silver · ' + (q.rival ? 'distress signal' : q.riskName)
            : 'Convoy · ' + q.fee + ' silver') +
          (q.sponsored ? ' · stores assured' : '') +
          (q.cut != null ? '<br>' + barReport(s, q) : '')
        : fast
          ? q.riskName + ' · ' + (q.pass ? 'Pilot aboard' : 'Make the tide to protect the premium')
          : 'Protected passage · ' + q.fee + ' silver from the sale') +
      '</p>' +
      (!q.ok
        ? '<p class="caption">Keep ' +
          (fast ? '12 water and 8 food' : '6 water and 4 food') +
          ' in reserve and at least 12 hull.</p>'
        : '') +
      '<div class="flex">' +
      (can && q.ok
        ? button('ocean-go', 'Set sail for ' + ports[to].name, true)
        : !can && !t.approach && !h.run
          ? button('track-outward', 'Mark departure', true)
          : '') +
      button('close', s.port < 0 ? 'Stay local' : 'Back') +
      (station(s) && s.openVoyage ? button('market', 'Return to market') : '') +
      '</div></div></div>',
  ]
}
