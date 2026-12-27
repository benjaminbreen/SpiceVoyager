import { yardFee } from './passage.js'
import { inline } from './world.js'
import { barReport, seaDecision } from './freightBook.js'
import { defaultBuyer, pledged } from './commerce.js'
import { byWhom } from './merchantBook.js'
import { entries, localKeys } from './gazetteer.js'
import { carriageNote } from './consignments.js'
import { lane } from './seaLanes.js'
import { shore } from './atlasShore.js'
import { allPorts as ports, regionOf } from './coasts.js'
import { button, fold, note, row as line } from './parts.js'
import { merchantOf, person } from './cast.js'
import { face } from './portraits.js'
import { cargoCut, cut } from './prints.js'
import { portScene } from './portScenes.js'
import { gauges } from './ledger.js'
import { captainsAt, patches } from './company.js'
import { rivalLabel } from './landfall.js'
import { wildIslands, islandSchedule } from './islands.js'
import { warning } from './seaLuck.js'
import {
  goodsForSale,
  requestFor,
  invoice,
  schedule,
  station,
  offshore,
  castOff,
  setCourse,
} from './trade.js'
const signed = (n) => (n >= 0 ? '+' + n : String(n))
const row = (a, b) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>'
// Loading a parcel is optional. Only the named course earns its carriage.
function freightNote(s, q) {
  const other = s.ship.trade.lots.find((l) => pledged(l) && (l.to ?? l.reserved?.to) !== q.to)
  return (
    (q.sponsor ? note(q.sponsor + ' covers this direct passage.') : '') +
    (other
      ? note(
          'You still owe a delivery in ' +
            entries[other.to ?? other.reserved.to].name +
            '. No payment for it on this passage.',
        )
      : '') +
    (q.carriage ? note('Other merchants owe you ' + q.carriage + ' silver on arrival.') : '')
  )
}
const pin = ([x, y]) => [(x - 31) * 10, (31 - y) * 10].map((n) => +n.toFixed(1))
export function oceanChart(i, to, f = 0, islandId = null) {
  const origin = entries[i]
  const isl = islandId != null ? wildIslands[islandId] : null
  const path = isl
    ? 'M' + pin([origin.lon, origin.lat]) + 'L' + pin([isl.lon, isl.lat])
    : 'M' + lane(i, to).path.map(pin).join('L')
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
  const wildPins = wildIslands
    .map((w) => {
      const [x, y] = pin([w.lon, w.lat]),
        on = islandId === w.id
      return `<g transform="translate(${x} ${y})" data-a="island-${w.id}" style="cursor:pointer"><path d="M0 ${on ? -10 : -7}L${on ? 10 : 7} 0L0 ${on ? 10 : 7}L${on ? -10 : -7} 0Z" fill="${on ? '#38c6be' : '#d8a948'}" stroke="#10252c" stroke-width="2"/><text x="11" y="5" font-family="Georgia,serif" font-style="italic" font-size="14" fill="${on ? '#146b68' : '#5e4314'}" stroke="#f6e9ca" stroke-width="3.5" paint-order="stroke">${w.name}</text></g>`
    })
    .join('')
  return `<svg class="passmap atlasMap" viewBox="0 0 850 500" role="img" aria-label="${isl ? 'Passage from ' + origin.name + ' to ' + isl.name : i === to ? 'Ports of the Indian Ocean' : 'Passage from ' + origin.name + ' to ' + entries[to].name}">
 <defs><pattern id="ruled" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 0H50V50" fill="none" stroke="#20564f" stroke-opacity=".23"/></pattern><pattern id="engrave" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V5" stroke="#875838" stroke-opacity=".24"/></pattern><path id="land" d="${shore}"/></defs>
 <rect width="850" height="500" fill="#a2c8b9"/><rect width="850" height="500" fill="url(#ruled)"/>
 <use href="#land" fill="#f5e4c4" stroke="#47887e" stroke-width="9" stroke-opacity=".5"/><use href="#land" fill="url(#engrave)" stroke="#564e38" stroke-width="1.6"/>
 <g font-family="Georgia,serif" font-style="italic" fill="#34584d" font-size="17"><text x="234" y="213">Arabian Sea</text><text x="533" y="164">Bay of Bengal</text><text x="292" y="425" letter-spacing="4" font-size="22">Indian Ocean</text></g>
 <path id="sailed" d="${path}" pathLength="100" fill="none" stroke="#912b20" stroke-width="4" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - f)}"/>
 <path d="${path}" fill="none" stroke="${isl ? '#198780' : '#912b20'}" stroke-width="2.5" stroke-dasharray="6 5"/>
 ${entries
   .map(({ name, id, lon, lat }) => {
     const [x, y] = pin([lon, lat]),
       [dx, dy] = offsets[id],
       picked = !isl && id === to
     return `<g transform="translate(${x} ${y})" data-a="destination-${id}"><circle r="${picked ? 9 : 6}" fill="${picked ? '#a6311c' : '#143c37'}" stroke="#fff5d3" stroke-width="2"/><text x="${dx}" y="${dy}" text-anchor="${id === 11 || id === 6 ? 'end' : id === 2 || id === 9 ? 'middle' : 'start'}" font-family="Georgia,serif" font-weight="bold" font-size="18" fill="${picked ? '#9e221d' : '#312721'}" stroke="#f6e9ca" stroke-width="4" paint-order="stroke">${name}</text></g>`
   })
   .join('')}
 ${wildPins}
 <g id="pinShip" visibility="${!isl && i === to ? 'hidden' : 'visible'}" transform="translate(${pin([origin.lon, origin.lat])})" fill="#561c1a" stroke="#fff9d6" stroke-width="1.6"><path d="M-13 -2L13 -2L8 5H-8Z M-2 -23V-4H-11Z M1 -19L12 -4H1Z"/></g></svg>`
}
// Helm's chart. The map is the list of ports: each one is a button on the
// coast it belongs to. `side` is where its name has room.
const side = [
  'right',
  'right',
  'top',
  'right',
  'right',
  'right',
  'left',
  'right',
  'right',
  'top',
  'right',
  'left',
]
// Light airs drawn on the water, blowing the way the monsoon does.
const airs = Array.from({ length: 30 }, (_, j) => {
  const x = (j * 263) % 850,
    y = (j * 151) % 560
  return `<path d="M${x - 45} ${y}q22 -9 45 0t45 0" pathLength="100" style="--at:${-((j * 1.37) % 7).toFixed(2)}s"/>`
}).join('')
// High ground, as a chart of the time marks it: [longitude, latitude].
const hills = [
  [37, 8],
  [38.6, 10.4],
  [37.4, 12.8],
  [44.4, 15.6],
  [45, 17.8],
  [48, 32.5],
  [50.4, 31.2],
  [53, 29.6],
  [56.6, 29.8],
  [66.4, 30],
  [74.4, 18.4],
  [75, 16.2],
  [76.2, 12.2],
  [77, 10],
  [79, 31.6],
  [82.4, 30.2],
  [86, 29.2],
  [90, 29.4],
  [94.6, 29.4],
  [98.4, 25.8],
  [98.2, 20.6],
  [103, 21.6],
  [106.4, 16.6],
  [102, 5],
  [100.6, -0.4],
  [103, -3.4],
  [35.4, -2.6],
  [35, -9],
  [34.6, -14],
  [47, -18.6],
]
  .map(([lon, lat]) => {
    const [x, y] = pin([lon, lat])
    return `M${x - 9} ${y + 5}l6 -11 4 6 3 -4 6 9M${x - 3} ${y - 6}l-1 8M${x + 4} ${y - 4}l0 6`
  })
  .join('')
// The coast runs on past the edge of the sheet, so the page has no border.
const beyond =
  'M-900 -900H1700V1H-900ZM-900 0H1V500H47L38 511 45 530 45 548 25 560 19 571 14 596 0 612 -40 690 -120 760H-900Z' +
  'M849 0H1700V88H849ZM129 499L124 522 126 546 138 566 148 562 163 534 183 499Z'
export function seaChart(
  i,
  to,
  { f = 0, season = '', act = 'destination-', quiet = false, islandId = null } = {},
) {
  const isl = !quiet && islandId != null ? wildIslands[islandId] : null
  const points = isl
    ? [pin([entries[i].lon, entries[i].lat]), pin([isl.lon, isl.lat])]
    : lane(i, to).path.map(pin)
  const path = 'M' + points.join('L'),
    [from, next = from] = points
  // Under way the chart closes in on the passage itself.
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const wide = quiet
    ? Math.min(
        850,
        Math.max(
          230,
          Math.max(...xs) - Math.min(...xs) + 150,
          (Math.max(...ys) - Math.min(...ys) + 90) * 1.7,
        ),
      )
    : 850
  const high = wide / 1.7,
    left = quiet ? (Math.max(...xs) + Math.min(...xs) - wide) / 2 : 0,
    top = quiet ? (Math.max(...ys) + Math.min(...ys) - high) / 2 : 0
  // She lies a little off her port, on the side she will leave by.
  const off = Math.hypot(next[0] - from[0], next[1] - from[1]) || 1,
    berth = from.map((n, k) => +(n + ((next[k] - from[k]) / off) * (quiet ? 0 : 21)).toFixed(1))
  const places = entries
    .filter((p) => !quiet || p.id === i || p.id === to)
    .map((p) => {
      const [x, y] = pin([p.lon, p.lat]),
        here = p.id === i && (i !== to || !!isl)
      const at = `class="berth" data-side="${side[p.id]}" style="left:${(((x - left) / wide) * 100).toFixed(2)}%;top:${(((y - top) / high) * 100).toFixed(2)}%"`
      return quiet || here
        ? `<span ${at}${here ? ' data-here' : ' data-bound'}><i></i><b>${p.name}</b></span>`
        : `<button type="button" ${at} data-a="${act}${p.id}" aria-pressed="${!isl && p.id === to}"><i></i><b>${p.name}</b></button>`
    })
    .join('')
  const islands =
    quiet || act !== 'destination-'
      ? ''
      : wildIslands
          .map((w) => {
            const [x, y] = pin([w.lon, w.lat])
            const dir = w.id === 3 ? 'left' : 'right'
            const at = `class="berth wildPin" data-side="${dir}" style="left:${(((x - left) / wide) * 100).toFixed(2)}%;top:${(((y - top) / high) * 100).toFixed(2)}%"`
            return `<button type="button" ${at} data-a="island-${w.id}" aria-pressed="${islandId === w.id}"><i></i><b>${w.name}</b></button>`
          })
          .join('')
  return `<div class="seaMap${quiet ? ' quiet' : ''}"><div class="seaSheet"><svg class="passmap" viewBox="${[left, top, wide, high].map((n) => +n.toFixed(1)).join(' ')}" aria-hidden="true">
 <defs><path id="land" d="${shore}${beyond}"/></defs>
 ${season ? `<g class="airs ${season.startsWith('SW') ? 'southwest' : 'northeast'}">${airs}</g>` : ''}
 <g class="shoal"><use href="#land"/><use href="#land"/><use href="#land"/></g><use class="coast" href="#land"/><use class="ground" href="#land"/><path class="hills" d="${hills}"/>
 <g class="seas"><text x="312" y="232">Arabian Sea</text><text x="573" y="142">Bay of Bengal</text><text x="410" y="408">Indian Ocean</text></g>
 ${!isl && i === to ? '' : `<path class="lane" d="${path}"/>`}
 <path id="sailed" d="${path}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - f)}"/>
 <g id="pinShip" visibility="${!isl && i === to ? 'hidden' : 'visible'}" transform="translate(${berth})"><g style="--k:${(quiet ? (wide / 850) * 2.6 : 1).toFixed(2)}"><path d="M-15 -1Q0 3 16 -4Q12 7 5 8H-7Q-13 6 -15 -1Z"/><path d="M-9 -4Q-2 -20 11 -29Q15 -14 10 -5Q1 -2 -9 -4Z"/></g></g></svg>${places}${islands}</div></div>`
}
// A port at the head of its sheet: its name, a line about it, and its picture.
export const portHead = (i, line) =>
  `<h3>${entries[i].name}</h3><p class="caption">${line}</p>${portScene(i)}`
// The page both charts share: the map, what is there, and one thing to press.
export const chartPage = (map, about, foot) =>
  `<div class="laneBook voyage">${map}<section class="landfall"><div class="landfallBody">${about}</div><footer>${foot}</footer></section></div>`
export const wares = (i) =>
  '<div class="wares">' +
  localKeys(i)
    .map((k) => `<span>${cargoCut(k)}${goodsForSale[k][0]}</span>`)
    .join('') +
  '</div>'

function rivalPresence(s, to, q) {
  const c = s.company?.captains[q.rival?.master]
  if (c) {
    const patch = patches[c.paint]
    return note(
      '<b>' +
        rivalLabel(s, q.rival) +
        '</b> · ' +
        q.rival.quantity +
        (q.rival.quantity === 1 ? ' lot. ' : ' lots. ') +
        'Look for the ' +
        patch.name +
        ' patch on the sail. A first sale here lowers the next bid.',
    )
  }
  const anchored = captainsAt(s, to)
  const bound = (s.company?.captains ?? []).filter((c) => !c.retired && !c.wreck && c.port < 0 && c.to === to)
  const lines = []
  if (anchored.length)
    lines.push(
      'In port: ' +
        anchored
          .slice(0, 2)
          .map((c) => c.name + ' (' + c.ship + ')')
          .join(', ') +
        '.',
    )
  if (bound.length)
    lines.push(
      'Bound there: ' +
        bound
          .slice(0, 2)
          .map((c) => c.ship + ' with ' + inline(goodsForSale[c.cargo][0]))
          .join(', ') +
        '.',
    )
  return lines.length ? note(lines.join(' ')) : ''
}
// Who is waiting at the far end, and what the hold is worth to them.
function prospect(s, i, to, v) {
  const order = requestFor(s, to),
    who = order ? person(to + '-' + order.j) : merchantOf(to),
    lots = s.ship.trade.lots.length
  const wants = !order
    ? 'buys at the landing'
    : (order.aboard ? 'wants your ' : 'wants ') + inline(order.item)
  const fetches = v.count
    ? 'Your ' +
      v.count +
      (v.count > 1 ? ' lots' : ' lot') +
      ' should fetch about ' +
      v.gross +
      ' silver, by prices ' +
      byWhom(s, to) +
      '.'
    : (lots ? 'Nothing you carry sells there.' : 'Your hold is empty.') +
      (order && !order.aboard ? ' You can buy it in ' + order.source + '.' : '')
  return line(who.name + ' ' + wants, fetches, '', face(who))
}
// What stands between the player and leaving, with the way to put it right.
function hindrance(s, q) {
  const h = s.ship,
    [water, food] = q.fast ? [12, 8] : [6, 4]
  const short = [
    ['water', (q.waterNeeded ?? q.water + water) - h.water],
    ['food', (q.foodNeeded ?? q.food + food) - h.food],
  ].filter(([, n]) => n > 0)
  if (s.coins < q.wages)
    return note('Your crew want ' + q.wages + ' silver before they sail. You have ' + s.coins + '.')
  const why =
    h.hull < 12
      ? 'The hull is too badly damaged to sail.'
      : 'You need ' + short.map(([k, n]) => Math.ceil(n) + ' more ' + k).join(' and ') + ' for this passage.'
  if (s.port < 0)
    return note(why + ' Land for stores and repairs.') + button('track-market', 'Head for the landing', true)
  return (
    note(why) +
    button('victual', 'Fill stores and repair · ' + yardFee(s) + ' silver', true, s.coins < yardFee(s))
  )
}
// The port and the manner of sailing picked on the chart.
function chosen(g) {
  const i = regionOf(g.s)
  return [
    g.nextPort === i || !ports[g.nextPort] ? defaultBuyer(g.s, i) : g.nextPort,
    !!(g.express ?? g.s.course?.fast),
  ]
}
// The buttons at the foot of the chart. Returns the page to open next, if there is one.
export function embark(g, action) {
  const s = g.s,
    [to, fast] = chosen(g)
  if (action === 'ocean-stay') {
    s.course = null
    return g.notice('Course dropped')
  }
  if (castOff(g, to, fast)) return 'crossing'
  if (!setCourse(g, to, fast)) return 'passages'
  g.notice(
    s.port < 0
      ? 'Under way for ' + ports[to].name
      : 'Course set for ' + ports[to].name + ' · your ship is at the pier',
  )
}
function islandPage(g, helm) {
  const s = g.s,
    h = s.ship,
    i = regionOf(s),
    q = islandSchedule(s, g.nextIsland)
  const isl = q.island,
    cleared = !!s.wildCleared?.['isl-' + isl.id]?.stash
  const about =
    `<h3>${isl.name}</h3><p class="caption">${isl.sub}</p>` +
    `<p>${isl.note}</p>` +
    note('<b>Rumoured finds:</b> ' + isl.rumour) +
    (cleared ? note('You have already had the smugglers’ goods from this cave.') : '') +
    row('Distance', q.miles + ' nautical miles · ' + q.days + ' days') +
    row('Water', Math.floor(h.water) + ' aboard · ' + (q.waterNeeded ?? q.water) + ' needed') +
    row('Food', Math.floor(h.food) + ' aboard · ' + (q.foodNeeded ?? q.food) + ' needed')
  const approach = !!h.trade.approach
  const foot =
    (approach
      ? note('Clear the sandbar approach before charting a wild expedition.')
      : q.ok
        ? button('sail-island-' + isl.id, 'Sail to ' + isl.name + cut('right'), true)
        : s.port >= 0
          ? note('Refill your stores before sailing to this wild island.') +
            button('victual', 'Fill stores & repairs · ' + yardFee(s) + ' silver', true, s.coins < yardFee(s))
          : note('Return to a port to refill stores and repair before sailing to this wild island.')) +
    button('destination-' + defaultBuyer(s, i), 'View ports')
  return [
    'Uncharted island · ' + isl.name,
    'Day ' + (1 + Math.floor(h.day)) + ' · Wild expedition',
    helm
      ? chartPage(seaChart(i, i, { islandId: isl.id }), about, foot)
      : '<div class="laneBook"><div>' +
        oceanChart(i, i, 0, isl.id) +
        '<div class="portChoices">' +
        wildIslands.map((w) => button('island-' + w.id, '◆ ' + w.name, w.id === isl.id)).join('') +
        entries.map((p, j) => (j === i ? '' : button('destination-' + j, p.name, false))).join('') +
        '</div></div><div>' +
        about +
        '<div class="flex">' +
        foot +
        '</div></div></div>',
  ]
}
function voyagePage(g) {
  if (g.nextIsland != null && wildIslands[g.nextIsland]) return islandPage(g, true)
  const s = g.s,
    h = s.ship,
    t = h.trade,
    i = regionOf(s),
    p = ports[i]
  const [to, fast] = chosen(g),
    q = schedule(s, to, fast),
    v = invoice(s, to),
    there = entries[to]
  const manner = [false, true]
    .map((alone) => {
      const { days } = schedule(s, to, alone)
      return `<button type="button" data-a="mode-${+alone}" aria-pressed="${alone === fast}"><strong>${days}<small>days</small></strong><span><b>${alone ? 'Alone' : 'With other ships'}</b><small>${alone ? 'Faster, and more dangerous.' : 'Slower and safer.'}</small></span></button>`
    })
    .join('')
  const costs =
    row('Water', Math.floor(h.water) + ' aboard · ' + (q.waterNeeded ?? q.water) + ' needed') +
    row('Food', Math.floor(h.food) + ' aboard · ' + (q.foodNeeded ?? q.food) + ' needed') +
    (q.wages ? row('Crew’s pay, on leaving', q.wages + ' silver') : '') +
    (q.fee ? row('Cost of the passage', q.fee + ' silver, taken from your sale there') : '') +
    (v.count ? row('Left after what you paid and these costs', signed(q.profit) + ' silver') : '') +
    carriageNote(s, to) +
    (q.sponsored ? note('The freight you carry pays for your stores.') : '') +
    note(
      q.miles.toLocaleString('en') +
        ' nautical miles, ' +
        (q.following ? 'with the wind behind you' : 'against the wind') +
        (q.known ? ', on a route you have sailed' : '') +
        (q.calls ? ', with ' + q.calls + ' stop' + (q.calls > 1 ? 's' : '') + ' for water' : '') +
        '.',
    )
  const ashore = s.port >= 0
  const about =
    portHead(to, there.sub) +
    prospect(s, i, to, v) +
    rivalPresence(s, to, q) +
    `<div class="manner" role="group" aria-label="How to sail">${manner}</div>` +
    peril(s, i, to) +
    freightNote(s, q) +
    (q.cut != null ? note(barReport(s, q)) : '') +
    fold('Stores and costs', costs) +
    fold(
      'About ' + there.name,
      note(there.rule + '. ' + there.note) + '<div class="tag">Sold there</div>' + wares(to),
    )
  const go = !q.ok
    ? hindrance(s, q)
    : button('ocean-go', (ashore ? 'Set course for ' : 'Set sail for ') + there.name + cut('right'), true) +
      (ashore ? note('Your ship leaves when you board her at the pier.') : '')
  const foot =
    go +
    (s.course ? button('ocean-stay', 'Stay in ' + p.name) : '') +
    (station(s)
      ? button('market', 'Back to ' + merchantOf(i).name)
      : ashore && !t.lots.length
        ? button('track-market', 'Buy a cargo first')
        : '')
  return [
    'Sail from ' + p.name,
    'Day ' +
      (1 + Math.floor(h.day)) +
      ' · ' +
      (q.season.startsWith('SW') ? 'South-west' : 'North-east') +
      ' monsoon',
    chartPage(seaChart(i, to, { season: q.season }), about, foot),
  ]
}
function peril(s, from, to) {
  const w = warning(s, { from, to })
  return w ? note(w) : ''
}
// `helm` asks for Helm's page. Windrose keeps the one under it.
export function routePage(g, k, helm = false) {
  if (helm && k === 'passages') return voyagePage(g)
  if (!helm && k === 'passages' && g.nextIsland != null && wildIslands[g.nextIsland])
    return islandPage(g, false)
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
      ? seaDecision(q, s)
      : '<h3 id="watchDay">Under way</h3><p class="caption" id="logline"></p>' +
        button('skipsea', 'Skip ahead')
    return [
      choice ? (q.rival ? 'A ship in distress' : q.riskName) : 'Bound for ' + ports[q.to].name,
      'At sea · ' + q.days + ' days',
      '<div class="bookspread">' +
        (helm
          ? seaChart(from, q.to, { f: choice || q.phase === 'in' ? 0.5 : 0, season: q.season, quiet: true })
          : oceanChart(from, q.to, choice || q.phase === 'in' ? 0.5 : 0)) +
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
  const destinations =
    entries.map((p, j) => (j === i ? '' : button('destination-' + j, p.name, j === to))).join('') +
    wildIslands.map((w) => button('island-' + w.id, '◆ ' + w.name, false)).join('')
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
      ${localOrder}${rivalPresence(s, to, q)}<div class="flex">` +
      modes +
      '</div><p><b>' +
      q.days +
      ' days</b>, ' +
      (q.following ? 'with the wind behind you' : 'against the wind') +
      (q.known ? ', on a route you have sailed' : '') +
      (q.calls ? ', with ' + q.calls + ' stop' + (q.calls > 1 ? 's' : '') + ' for water' : '') +
      '. ' +
      (fast
        ? 'You sail alone, four days sooner. Something will go wrong on the way, and nobody is near to help.'
        : 'You sail in company with other ships. It is slower and safer.') +
      '</p>' +
      peril(s, i, to) +
      (q.wages
        ? row(
            s.coins < q.wages ? 'Crew’s pay, which you cannot cover' : 'Crew’s pay, on leaving',
            q.wages + ' silver',
          )
        : '') +
      freightNote(s, q) +
      carriageNote(s, to) +
      row('Water', Math.floor(h.water) + ' aboard · ' + (q.waterNeeded ?? q.water) + ' needed') +
      row('Food', Math.floor(h.food) + ' aboard · ' + (q.foodNeeded ?? q.food) + ' needed') +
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
