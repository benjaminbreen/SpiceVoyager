import { tiesLine } from './affiliations.js'
import { goalFor } from './factors.js'
import { inline } from './world.js'
import { mapSheet } from './mapSheet.js'
import { barZ, cutWidth } from './landfall.js'
import { province, neighbour, housesOf } from './neighbours.js'
import { homePage } from './homes.js'
export { opening } from './homes.js'
import { localLead } from './exchange.js'
import { oceanChart, seaChart, chartPage, portHead, wares } from './routeUI.js'
import { people } from './world.js'
import { entries, localId, localKeys } from './gazetteer.js'
import { regionOf } from './coasts.js'
import { caveLies, caveName } from './caves.js'
import { streetRoute } from './portWalk.js'
import { portPlan } from './portPlan.js'
import { requestFor, goodsForSale } from './trade.js'
import { button, note, group, row, fold } from './parts.js'
import { merchantOf, officerOf, grounds } from './cast.js'
import { face } from './portraits.js'
import { cut } from './prints.js'
import { trusted } from './goodname.js'

const details = [
  'The stone bastions command the channel. Beyond the ramparts, a small chapel faces the sea. Cloth comes ashore in bales bound with cord.',
  'The fort looks down onto a creek. The town’s merchants depend on coastwise dhow traffic as well as ships crossing the ocean. Pole timber is worth carrying where sound beams are scarce.',
  'The weight is checked at the landing. The price is settled elsewhere, over coffee in an upper room. The same building serves as residence, office and warehouse.',
  'A lookout on either headland can see a vessel entering this bay. Pack animals carry dates down through the pass. Frankincense comes north along the coast.',
  'A river pilot carries the manifests ashore. Much of the work of exporting cotton takes place outside these walls, in weaving and finishing villages.',
  'A surf boat flexes at the seams as its crew pulls through the breakers. The open beach leaves few places to shelter a large ship. Cloth can be spoiled in the last few yards.',
  'From the timber galleries, the roofs of the capital rise out of the trees. Pepper travels here by river and coast. Benzoin comes from trading networks farther south.',
  'The bridge joins two very different streets. Ships’ stores sit close to the water. The Company’s officers look down over the river from the fortified bank.',
  'Canal boats carry sacks from store to store. Company control of the nutmeg trade rests on the violent conquest of Banda and the forced labour of enslaved people.',
]
export function harbourBook(s, k, helm = false, state) {
  const local = localId(s),
    i = local >= 0 ? local : regionOf(s),
    p = entries[i]
  if ((k === 'folio' || k === 'host') && s.room) return homePage(s, k, helm, state)
  if (k === 'portVisit') return officerPage(s, i)
  // One stop: its number on the map, the place, who is there. Choosing it marks the way.
  const trek = (goal, title, subtitle, a, pin) => {
    const known = a && s.notes.includes(a.key)
    return `<button class="stop" data-a="track-${s.port < 0 ? 'market' : goal}" aria-pressed="${s.port >= 0 && s.goal === goal}">${pin ? `<i data-kind="${pin.kind}">${pin.n}</i>` : '<i></i>'}<span><b>${title}${known ? ' ✓' : ''}</b><small>${subtitle}</small>${known ? '<small>' + a.object + ' · ' + a.detail + '</small>' : ''}</span></button>`
  }
  const who = (a) => (a.mobile ? a.craft : a.name + ' · ' + a.craft)
  const lead = localLead(s, i)
  const order = requestFor(s, i)
  const wanted =
    i < 3 || s.country
      ? ''
      : `<div class="word"><p>${order.buyer} seeks ${inline(order.item)} from ${order.source}. ${order.signed ? 'Sample approved. Sell at the market.' : 'Show a sample at the ' + inline(order.shop) + ' for ' + order.bonus + ' extra silver.'}</p></div>`
  let title = p.name,
    about = p.note,
    directory
  if (i < 3) {
    const m = merchantOf(i)
    directory =
      '<div class="tag">By the water</div>' +
      trek('market', m.place, m.name + ' · ' + m.craft, null, { n: 1 }) +
      '<div class="tag">Houses</div>' +
      housesOf(i)
        .map((a, j) => trek('door-' + a.key, a.place, who(a), a, { n: j + 2, kind: 'house' }))
        .join('') +
      '<div class="tag">Out of town</div>' +
      trek('cave', caveName('port-' + i), caveLies('port-' + i))
  } else {
    const plan = portPlan(i, s.country),
      district = province(i),
      q = plan.p
    if (s.country) {
      title = district.name
      about = district.note
    }
    const row = (stop, j) => {
      const a = neighbour(i, stop.id)
      const subtitle = a
        ? who(a)
        : stop.kind === 'cave'
          ? caveLies('port-' + i)
          : stop.kind === 'pass'
            ? s.country
              ? p.name
              : district.name
            : j < 3
              ? q.contacts[j][0] + ' · ' + q.contacts[j][1]
              : officerOf(i).name + ' · ' + officerOf(i).craft
      return trek(stop.goal, stop.label, subtitle, a, j != null && { n: j + 1, kind: stop.kind })
    }
    directory =
      `<div class="tag">${s.country ? 'Along the road' : 'By the water'}</div>` +
      points(plan)
        .map(
          (stop, j) =>
            (j === 4 && !s.country ? '<div class="tag">Workshops and neighbours</div>' : '') + row(stop, j),
        )
        .join('') +
      `<div class="tag">${s.country ? p.name : district.name}</div><p class="caption">${s.country ? 'Return through the arch' : district.pass}. The marked way includes the crossing.</p>` +
      portPlan(i, !s.country)
        .places.filter((stop) => stop.id || stop.kind === 'cave')
        .map((stop) => row(stop))
        .join('')
  }
  return [
    title,
    p.sub + ' · ' + p.rule,
    chartPage(
      '<div class="seaMap townMap"><canvas id="map"></canvas></div>',
      `${s.country ? `<h3>${title}</h3><p class="caption">${p.sub} · ${p.rule}</p>` : portHead(i, p.sub + ' · ' + p.rule)}
    <div class="word"><p>${lead.text}</p>${s.port >= 0 ? '<div class="flex shopFoot">' + button('track-' + goalFor(lead.a.key), 'Find ' + lead.a.name) + '</div>' : ''}</div>
    ${wanted}${s.port < 0 ? note('Land to visit the port.') : ''}
    <div class="stops">${directory}</div>${fold('About ' + title, '<p>' + about + '</p>')}`,
      button('track-outward', 'To the pier') + button('passages', 'Ocean chart'),
    ),
  ]
}
// The landmark is where the port's officer sits. The page says who he is,
// what he takes, and sells a pilot and stores for the way out.
export const pilotFee = 18
function officerPage(s, i) {
  const p = entries[i],
    o = officerOf(i),
    t = s.ship.trade
  const done = t.calls['pilot-' + i] === t.legs
  const fee = trusted(s, i, 3) ? 12 : pilotFee
  return [
    o.name,
    o.craft + ' · ' + p.name,
    '<div class="freight bills"><p>' +
      o.name +
      ' is the ' +
      o.craft +
      ' of ' +
      p.name +
      ', ' +
      o.gloss +
      '. He takes ' +
      o.duty +
      ' in every hundred of what you sell here.</p>' +
      group(
        'For the way out',
        done
          ? note('A pilot is aboard and your stores are full.')
          : row(
              'A pilot and full stores',
              'Water and food to the brim, and a pilot who knows the way out.' +
                (fee < pilotFee
                  ? ' You are trusted here, so it costs ' + fee + ' and not ' + pilotFee + '.'
                  : ''),
              s.coins >= fee ? button('port-aid', 'Pay · ' + fee, true) : '<small>Costs ' + fee + '</small>',
            ),
      ) +
      fold('About ' + p.landmark, '<p>' + details[i - 3] + '</p><p>' + p.note + '</p>') +
      fold('Where this is from', grounds(o)) +
      '</div><div class="flex shopFoot">' +
      button('map', 'Port map') +
      '</div>',
  ]
}
const points = (plan) => [...plan.stops.slice(0, 4), ...plan.places]
const stopColour = { pass: '#a62e1c', walker: '#275769', house: '#164631', cave: '#3b2f2a' }
const districtSheet = mapSheet((ctx, plan, west, north, width, depth, dots) => {
  ctx.translate(-west, -north)
  const ground = (x, z, d, size) => {
    if (d < -6) return
    ctx.fillStyle = d < 0 ? '#508077' : d < 3 ? '#f8ddb0' : plan.inTown(x, z) >= 0 ? '#d3bd89' : '#a9a66b'
    ctx.fillRect(x, z, size, size)
  }
  // On the sharp chart the ground is painted finely along the shore, where it changes.
  const fine = 1 / dots
  const nearShore = (d) => dots > 1 && (Math.abs(d + 6) < 3 || Math.abs(d) < 3 || Math.abs(d - 3) < 3)
  for (let z = north; z < north + depth; z += 2) {
    for (let x = west; x < west + width; x += 2) {
      const d = plan.distance(x, z)
      if (!nearShore(d)) ground(x, z, d, 2)
      else
        for (let u = x; u < x + 1.99; u += fine)
          for (let v = z; v < z + 1.99; v += fine) ground(u, v, plan.distance(u, v), fine)
    }
  }
  ctx.globalCompositeOperation = 'source-atop'
  ctx.strokeStyle = '#fbe5b9'
  ctx.lineWidth = 4
  for (const road of plan.roads) {
    ctx.beginPath()
    for (const [x, z] of road) ctx.lineTo(x, z)
    ctx.stroke()
  }
  const rect = (q, color) => {
    ctx.fillStyle = color
    ctx.fillRect(q.x - q.w / 2, q.z - q.d / 2, q.w, q.d)
  }
  for (const q of plan.blocks) rect(q, '#95583c')
  for (const q of plan.features) rect(q, '#503b35')
  ctx.globalCompositeOperation = 'source-over'
  for (const q of plan.country || plan.i === 8
    ? plan.bridges
    : [...plan.bridges, { x: 0, z: -12, w: 5, d: 24 }])
    rect(q, '#f4e6c3')
}, 3)
// The large chart fits the town to the canvas, sea at the foot, and returns where
// each stop is so that the page can put a button there.
// Where the ship lies at anchor: a disc with a hull and mast on it, red while she drags.
export function shipMark(c, [x, y], { dragging }) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.arc(0, 0, 10, 0, Math.PI * 2)
  c.fillStyle = dragging ? '#b52d24' : '#173b42'
  c.fill()
  c.strokeStyle = '#fff1c4'
  c.lineWidth = 2
  c.stroke()
  c.beginPath()
  c.moveTo(-6, 2)
  c.quadraticCurveTo(0, 8, 6, 2)
  c.closePath()
  c.moveTo(0.5, -6.5)
  c.lineTo(5, 0)
  c.lineTo(0.5, 0)
  c.closePath()
  c.fillStyle = '#fff1c4'
  c.fill()
  c.restore()
}
export function portChart(canvas, s, large, localScale) {
  const i = localId(s),
    plan = portPlan(i, s.country),
    fine = large ? canvas.width / canvas.clientWidth : 1,
    w = canvas.width / fine,
    h = canvas.height / fine,
    c = canvas.getContext('2d')
  const scale = large ? Math.min(w / (plan.width * 2 + 40), h / (plan.depth + 100)) : localScale
  const quay = h / 2 + (scale * plan.depth) / 2
  c.setTransform(fine, 0, 0, fine, 0, 0)
  c.clearRect(0, 0, w, h)
  c.save()
  if (!large) {
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2)
    c.clip()
  }
  c.fillStyle = '#286266'
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, large ? quay : h / 2)
  if (!large) c.rotate(-s.yaw)
  c.scale(large ? -scale : scale, large ? -scale : scale)
  if (!large) c.translate(-s.x, -s.z)
  districtSheet(c, plan, s, large ? 0 : (w * 0.46) / scale + 2, [-342, -287, 684, 674])
  const approach = s.ship.trade.approach
  if (!large && approach?.cut != null && !approach.past && approach.surveyed) {
    c.fillStyle = '#cbd8a8a3'
    c.fillRect(approach.cut - cutWidth - 310, barZ - 6, 310, 12)
    c.fillRect(approach.cut + cutWidth, barZ - 6, 310, 12)
  }
  if (s.port >= 3) {
    c.beginPath()
    c.moveTo(s.x, s.z)
    for (const q of streetRoute(s)) c.lineTo(q.x, q.z)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.lineWidth = 4.8 / scale
    c.strokeStyle = '#ffedc1'
    c.stroke()
    c.lineWidth = 2.65 / scale
    c.strokeStyle = '#b52d24'
    c.stroke()
  }
  c.restore()
  c.save()
  if (!large) {
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.45, 0, Math.PI * 2)
    c.clip()
  }
  const pos = (q) =>
    large
      ? [w / 2 - scale * q.x, quay - scale * q.z]
      : [
          w / 2 + scale * ((q.x - s.x) * Math.cos(s.yaw) + (q.z - s.z) * Math.sin(s.yaw)),
          h / 2 + scale * ((q.z - s.z) * Math.cos(s.yaw) - (q.x - s.x) * Math.sin(s.yaw)),
        ]
  if (!large) {
    for (const q of points(plan)) {
      const [x, y] = pos(q)
      if (Math.hypot(x - w / 2, y - h / 2) > w * 0.44) continue
      c.beginPath()
      c.arc(x, y, 5, 0, Math.PI * 2)
      c.fillStyle = stopColour[q.kind] ?? '#702919'
      c.fill()
    }
    if (s.moor) shipMark(c, pos(s.moor), s.moor)
    c.restore()
    return
  }
  if (s.moor && !s.country) {
    const [u, v] = pos(s.moor)
    shipMark(c, [u, Math.min(h - 13, v)], s.moor)
  }
  const [x, y] = pos(s)
  c.translate(x, Math.min(h - 11, y))
  c.rotate(s.heading + Math.PI)
  c.fillStyle = '#fffbe4'
  c.strokeStyle = '#24180e'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(0, -10)
  c.lineTo(-7, 8)
  c.lineTo(0, 5)
  c.lineTo(7, 8)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
  return apart(
    points(plan).map((q, j) => {
      const [x, y] = pos(q)
      return { x, y, n: j + 1, kind: q.kind, goal: q.goal, label: q.label }
    }),
  )
}
// Stops that share a corner are moved just far enough apart to read and press.
export function apart(pins, gap = 27) {
  for (let k = 0; k < 40; k++)
    for (const a of pins)
      for (const b of pins) {
        if (a.n >= b.n) continue
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 0.01,
          push = (gap - d) / 2
        if (push <= 0) continue
        a.x -= (dx / d) * push
        a.y -= (dy / d) * push
        b.x += (dx / d) * push
        b.y += (dy / d) * push
      }
  return pins
}

export function beginnings(id, chosen, replace, helm = false) {
  const p = entries[chosen],
    m = merchantOf(chosen)
  if (helm)
    return [
      'Where to begin',
      'Indian Ocean',
      chartPage(
        seaChart(chosen, chosen, { act: 'embark-' }),
        portHead(chosen, p.rule) +
          row(m.name + ' trades at the landing', m.craft[0].toUpperCase() + m.craft.slice(1), '', face(m)) +
          '<div class="tag">Sold here</div>' +
          wares(chosen) +
          `<div class="travellerChoice"><button data-a="traveller-prev" aria-label="Previous traveler">‹</button>${face({ hero: id })}<span><b>${people[id].name}</b><small>${tiesLine({ id })}<br>${people[id].perk}</small></span><button data-a="traveller-next" aria-label="Next traveler">›</button></div>` +
          fold('About ' + p.name, note(p.note)),
        button('start-atlas', 'Begin in ' + p.name + cut('right'), true) +
          note(
            (replace ? 'This replaces your current voyage. ' : '') +
              'You start with a small ship, 96 silver and one bezoar to sell.',
          ),
      ),
    ]
  return [
    'Twelve ports',
    'Indian Ocean',
    `<div class="laneBook"><div>${oceanChart(chosen, chosen).replaceAll('destination-', 'embark-')}<div class="portChoices">${entries.map((q) => button('embark-' + q.id, q.name, q.id === chosen)).join('')}</div></div><div>
 <div class="tag">${p.rule}</div><h3>${p.name}</h3><p>${p.note}</p>
 <p class="caption">Sold here · ${localKeys(chosen)
   .map((j) => goodsForSale[j][0])
   .join(' · ')}</p>
 <div class="travellerChoice"><button data-a="traveller-prev" aria-label="Previous traveler">‹</button><b>${people[id].name}</b><button data-a="traveller-next" aria-label="Next traveler">›</button></div>
 <p class="caption">${tiesLine({ id })}. You begin with a small ship, 96 silver and one bezoar to sell. ${people[id].perk}.</p>
 <p class="caption">${merchantOf(chosen).name}, ${merchantOf(chosen).craft}, trades at the landing. Buy a cargo there or take freight to carry, then sail for another port.</p>
 ${replace ? '<p>Beginning here replaces your current voyage.</p>' : ''}
 <div class="flex">${button('start-atlas', (replace ? 'Replace save · ' : 'Begin in ') + p.name, true)} ${button('close', 'Back')}</div></div></div>`,
  ]
}
