import { inline } from './world.js'
import { mapSheet } from './mapSheet.js'
import { barZ, cutWidth } from './landfall.js'
import { province, neighbour } from './neighbours.js'
import { workbench, receipt } from './workbench.js'
import { localLead } from './exchange.js'
import { oceanChart } from './routeUI.js'
import { people } from './world.js'
import { entries, localId, localKeys } from './gazetteer.js'
import { streetRoute } from './portWalk.js'
import { portPlan } from './portPlan.js'
import { requestFor, goodsForSale } from './trade.js'
import { button } from './journal.js'
import { namePanel } from './letterUI.js'
import { trusted } from './goodname.js'

const details = [
  'The stone bastions command the channel. Beyond the ramparts, a small chapel faces the sea. Cloth comes ashore in bales bound with cord.',
  'The fort looks down onto a creek. The town’s merchants depend on coastwise dhow traffic as well as ships crossing the ocean. Pole timber is worth carrying where sound beams are scarce.',
  'The landing clerk checks the weight. The price is settled elsewhere, over coffee in an upper room. The same building serves as residence, office and warehouse.',
  'A lookout on either headland can see a vessel entering this bay. Pack animals carry dates down through the pass. Frankincense comes north along the coast.',
  'A river pilot carries the manifests ashore. Much of the work of exporting cotton takes place outside these walls, in weaving and finishing villages.',
  'A surf boat flexes at the seams as its crew pulls through the breakers. The open beach leaves few places to shelter a large ship. Cloth can be spoiled in the last few yards.',
  'From the timber galleries, the roofs of the capital rise out of the trees. Pepper travels here by river and coast. Benzoin comes from trading networks farther south.',
  'The bridge joins two very different streets. Ships’ stores sit close to the water. The Company’s officers look down over the river from the fortified bank.',
  'Canal boats carry sacks from store to store. Company control of the nutmeg trade rests on the violent conquest of Banda and the forced labour of enslaved people.',
]
export function harbourBook(s, k) {
  const i = localId(s),
    plan = portPlan(i, s.country),
    { p } = plan,
    district = province(i)
  if ((k === 'folio' || k === 'host') && s.room) return workbench(s, k)
  const t = s.ship.trade
  const order = requestFor(s, i)
  if (k === 'portVisit') {
    const done = t.calls['pilot-' + i] === t.legs
    return [
      p.landmark,
      p.name + ' · ' + p.rule,
      '<p>' +
        details[i - 3] +
        '</p><p>' +
        p.note +
        '</p><div class="flex">' +
        (done
          ? '<span>Stores loaded · pilot aboard</span>'
          : button(
              'port-aid',
              trusted(s, i, 3)
                ? 'Pilot and full stores · as a friend'
                : 'Work a watch · pilot and full stores',
              true,
            )) +
        button('map', 'See the district') +
        button('close', 'Return') +
        '</div>',
    ]
  }
  const row = (q, j) => {
    const a = neighbour(i, q.id)
    const known = a && s.notes.includes(a.key)
    const subtitle = a
      ? a.mobile
        ? a.craft
        : a.name + ' · ' + a.craft
      : q.kind === 'pass'
        ? s.country
          ? p.name
          : district.name
        : j < 3
          ? p.contacts[j][0] + ' · ' + p.contacts[j][1]
          : 'Pilot and provisions'
    return `<button class="trek" data-a="track-${s.port < 0 ? 'market' : q.goal}"><b>${j != null ? j + 1 + ' · ' : ''}${q.label}${known ? ' ✓' : ''}</b><span>${subtitle}</span></button>${known && k === 'journal' ? '<p class="caption">' + a.object + ' · ' + a.detail + '</p>' : ''}`
  }
  const lead = localLead(s, i)
  const local = points(plan)
  const other = portPlan(i, !s.country).places.filter((q) => q.id)
  return [
    s.country ? district.name : p.name,
    p.sub + ' · ' + p.rule,
    `<div class="portGuide"><section><canvas id="map" width="600" height="424"></canvas>
    ${receipt(s)}
    ${s.country ? '' : namePanel(s, i)}
    <p>${s.country ? district.note : p.note}</p><p class="caption">Word going round · ${lead.text}</p>${s.port >= 3 ? button('track-door-' + lead.a.key, 'Find ' + lead.a.name) : ''}
    ${s.country ? '' : `<p>${order.buyer} seeks ${inline(order.item)} from ${order.source}. ${order.signed ? 'Sample approved. Sell at the quay.' : 'Show a sample at ' + order.shop + ' for ' + order.bonus + ' extra silver.'}</p>`}
    <small>${s.port < 0 ? 'Land to visit the district.' : 'Select a stop. Q or Look faces the next turn. Use E at a striped doorway or travel arch.'}</small></section>
    <section class="directory"><div class="flex">${button('passages', 'Ocean chart')} ${button('track-outward', 'To the pier')}</div>
    <h3>${s.country ? 'Along the road' : 'By the water'}</h3>
    ${local.map((q, j) => (j === 4 && !s.country ? '<h3>Workshops and neighbours</h3>' : '') + row(q, j)).join('')}
    <h3>${s.country ? p.name : district.name}</h3><small>${s.country ? 'Return through the arch' : district.pass} · the route includes the crossing</small>
    ${other.map((q) => row(q)).join('')}</section></div>`,
  ]
}
const points = (plan) => [...plan.stops.slice(0, 4), ...plan.places]
const districtSheet = mapSheet((ctx, plan, west, north, width, depth) => {
  ctx.translate(-west, -north)
  for (let z = north; z < north + depth; z += 2) {
    for (let x = west; x < west + width; x += 2) {
      const d = plan.distance(x, z)
      if (d < -6) continue
      ctx.fillStyle = d < 0 ? '#508077' : d < 3 ? '#f8ddb0' : plan.inTown(x, z) >= 0 ? '#d3bd89' : '#a9a66b'
      ctx.fillRect(x, z, 2, 2)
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
})
export function portChart(canvas, s, large, localScale) {
  const i = localId(s),
    plan = portPlan(i, s.country),
    w = canvas.width,
    h = canvas.height,
    c = canvas.getContext('2d')
  const scale = large ? Math.min(w / (plan.width * 2 + 40), h / (plan.depth + 100)) : localScale
  c.clearRect(0, 0, w, h)
  c.save()
  if (!large) {
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2)
    c.clip()
  }
  c.fillStyle = '#286266'
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, large ? h - 54 : h / 2)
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
      ? [w / 2 - scale * q.x, h - 54 - scale * q.z]
      : [
          w / 2 + scale * ((q.x - s.x) * Math.cos(s.yaw) + (q.z - s.z) * Math.sin(s.yaw)),
          h / 2 + scale * ((q.z - s.z) * Math.cos(s.yaw) - (q.x - s.x) * Math.sin(s.yaw)),
        ]
  c.textAlign = 'center'
  c.font = 'bold 16px Georgia'
  points(plan).forEach((q, j) => {
    const [x, y] = pos(q)
    if (!large && Math.hypot(x - w / 2, y - h / 2) > w * 0.44) return
    c.beginPath()
    c.arc(x, y, large ? 12 : 5, 0, Math.PI * 2)
    c.fillStyle =
      q.kind === 'pass'
        ? '#a62e1c'
        : q.kind === 'walker'
          ? '#275769'
          : q.kind === 'house'
            ? '#164631'
            : '#702919'
    c.fill()
    if (large) {
      c.fillStyle = '#fff'
      c.fillText(j + 1, x, y + 5)
    }
  })
  if (!large) {
    c.restore()
    return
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
}

export function beginnings(id, chosen, replace) {
  const p = entries[chosen]
  return [
    'Twelve ports',
    'Indian Ocean · 1679',
    `<div class="laneBook"><div>${oceanChart(chosen, chosen).replaceAll('destination-', 'embark-')}<div class="portChoices">${entries.map((q) => button('embark-' + q.id, q.name, q.id === chosen)).join('')}</div></div><div>
 <div class="tag">${p.rule}</div><h3>${p.name}</h3><p>${p.note}</p>
 <p class="caption">At the quay · ${localKeys(chosen)
   .map((j) => goodsForSale[j][0])
   .join(' · ')}</p>
 <div class="travellerChoice"><button data-a="traveller-prev" aria-label="Previous traveler">‹</button><b>${people[id].name}</b><button data-a="traveller-next" aria-label="Next traveler">›</button></div>
 <p class="caption">${people[id].perk} · 96 silver and a dealer’s bezoar. ${chosen === 8 ? 'Venkata pays 18 silver to carry cloth to Aceh. Buy a bale of your own if you want a share of the sale.' : 'Load freight and sail offshore to choose another port.'}</p>
 ${replace ? '<p>Beginning here replaces your current voyage.</p>' : ''}
 <div class="flex">${button('start-atlas', (replace ? 'Replace save · ' : 'Begin in ') + p.name, true)} ${button('close', 'Back')}</div></div></div>`,
  ]
}
