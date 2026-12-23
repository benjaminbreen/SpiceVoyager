import { inline } from './world.js'
import { barReport, seaDecision } from './freightBook.js'
import { defaultBuyer } from './commerce.js'
import { entries, localKeys } from './gazetteer.js'
import { carriageNote } from './consignments.js'
import { lane } from './seaLanes.js'
import { shore } from './atlasShore.js'
import { allPorts as ports, regionOf } from './coasts.js'
import { button } from './parts.js'
import { gauges } from './ledger.js'
import { goodsForSale, requestFor, invoice, schedule, station, offshore } from './trade.js'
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
export function routePage(g, k) {
  const s = g.s,
    h = s.ship,
    t = h.trade,
    i = regionOf(s)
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
    const actions = choice
      ? seaDecision(q)
      : '<h3 id="watchDay">Under way</h3><p class="caption" id="logline"></p>' +
        button('skipsea', 'Skip ahead')
    return [
      choice ? (q.rival ? 'A ship in distress' : q.riskName) : 'Bound for ' + ports[q.to].name,
      'At sea · ' + q.days + ' days',
      '<div class="bookspread">' +
        oceanChart(from, q.to, choice || q.phase === 'in' ? 0.5 : 0) +
        '<div>' +
        actions +
        '</div></div>',
    ]
  }
  const to = g.nextPort === i || !ports[g.nextPort] ? defaultBuyer(s, i) : g.nextPort
  const fast = !!g.express,
    q = schedule(s, to, fast),
    v = invoice(s, to),
    can = s.port < 0 && offshore(s) && !t.approach
  const order = requestFor(s, to)
  const localOrder = order
    ? `<p class="caption">${order.buyer} at the ${inline(order.shop)} seeks ${inline(order.item)} from ${order.source}. Show a sample there before you sell and it fetches ${order.bonus} more.${order.aboard ? ' You have it aboard.' : ''}</p>`
    : ''
  const destinations = entries
    .map((p, j) => (j === i ? '' : button('destination-' + j, p.name, j === to)))
    .join('')
  const modes = button('mode-0', 'With the convoy', !fast) + button('mode-1', 'Alone', fast)
  const lots = v.count + ' lot' + (v.count > 1 ? 's' : '')
  return [
    'Sail from ' + ports[i].name,
    'Day ' + (1 + Math.floor(h.day)) + ' · ' + q.season,
    '<div class="laneBook"><div>' +
      oceanChart(i, to) +
      '<div class="portChoices">' +
      destinations +
      `</div></div><div><div class="tag">${entries[to].sub} · ${q.miles.toLocaleString('en')} nautical miles</div><h3>${entries[to].name}</h3>
      <p class="caption">${entries[to].rule} · ${entries[to].note}</p><p>Sold there: <b>${localKeys(to)
        .map((k) => goodsForSale[k][0])
        .join(' · ')}</b></p>
      ${localOrder}<div class="flex">` +
      modes +
      '</div><p><b>' +
      q.days +
      ' days</b>, ' +
      (q.following ? 'with the wind behind you' : 'against the wind') +
      (q.known ? ', on a route you have sailed' : '') +
      (q.calls ? ', with ' + q.calls + ' stop' + (q.calls > 1 ? 's' : '') + ' for water' : '') +
      '. ' +
      (fast
        ? 'You sail alone, four days sooner. One thing will go wrong on the way and you choose how to meet it.'
        : 'You sail in company with other ships. Slower, and nothing troubles you on the way.') +
      '</p>' +
      (q.wages
        ? row(
            s.coins < q.wages ? 'Crew’s pay, which you cannot cover' : 'Crew’s pay, on leaving',
            q.wages + ' silver',
          )
        : '') +
      carriageNote(s, to) +
      row('Water', Math.floor(h.water) + ' aboard · ' + q.water + ' needed') +
      row('Food', Math.floor(h.food) + ' aboard · ' + q.food + ' needed') +
      (q.fee ? row('Cost of the passage', q.fee + ' silver, taken from your sale there') : '') +
      (v.count
        ? row('Your ' + lots + ' there', 'about ' + v.gross + ' silver') +
          row('Left after what you paid and the costs above', signed(q.profit) + ' silver')
        : '<p class="caption">You have no cargo for this port.</p>') +
      (q.sponsored ? '<p class="caption">The freight you carry pays for your stores.</p>' : '') +
      (q.cut != null ? '<p class="caption">' + barReport(s, q) + '</p>' : '') +
      (!q.ok
        ? '<p class="caption">You need ' +
          (fast ? '12 water and 8 food' : '6 water and 4 food') +
          ' to spare beyond the passage, and a hull of at least 12.</p>'
        : '') +
      (can || t.approach
        ? ''
        : '<p class="caption">Board at the pier and sail out of the harbour. The passage begins in open water.</p>') +
      '<div class="flex">' +
      (can && q.ok
        ? button('ocean-go', 'Set sail for ' + ports[to].name, true)
        : !can && !t.approach
          ? button('track-outward', 'Show the way to the pier', true)
          : '') +
      button('close', s.port < 0 ? 'Stay here' : 'Back') +
      (station(s) ? button('market', 'Return to the merchant') : '') +
      '</div></div></div>',
  ]
}
