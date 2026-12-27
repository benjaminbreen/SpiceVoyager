// The Cargo page. The player's own hold stands open behind it: what is aboard,
// what each lot would fetch and where, and the rare pieces, to turn and test.
import { mark, ownerKind } from './cargoMarks.js'
import { capacityOf, draft, occupied } from './hold.js'
import { regionOf, allPorts as ports } from './coasts.js'
import { goodInfo, tokenOf, valuables } from './goods.js'
import { heardAgo } from './market.js'
import { pledged, merchant } from './commerce.js'
import { invoice, schedule, setCourse } from './trade.js'
import { carried, quoteDeck } from './consignments.js'
import { resin } from './freightBook.js'
import { ledger } from './deals.js'
import { exchange, inspect, inventory, provedFalse, tryOwn } from './exchange.js'
import { titleOf } from './factors.js'
import {
  appraise,
  bench,
  finding,
  measure,
  provenance,
  sampleShows,
  sampleTrial,
  trials,
  verdict,
} from './lots.js'
import { pieceCut, pieceView } from './pieceArt.js'
import { stagePiece, closeStage, shownAfter } from './pieceStage.js'
import { cargoCut, tokenCut } from './prints.js'
import { button, pictureOf } from './character.js'
import { sheetHead } from './parts.js'

const port = (i) => ports[i].name
const signed = (n) => (n < 0 ? '−' : '+') + Math.abs(n)
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')

// ── What is aboard ──
// Everything that takes up a space, in the order it is stowed.
export function stowed(s) {
  const t = s.ship.trade,
    rare = carried(s)
  return [
    ...t.lots.map((lot) => ({
      id: String(lot.id),
      lot,
      name: goodInfo(lot.key).name,
      art: cargoCut(lot.key),
    })),
    ...(rare ? [{ id: 'quay', rare, name: rare.name, art: '' }] : []),
    ...(t.passenger ? [{ id: 'guest', guest: true, name: t.passenger, art: '' }] : []),
  ]
}
// What each port would pay for one lot, dearest first.
export function offers(s, item) {
  const { lot, rare } = item
  if (item.guest) return []
  const paid = lot ? (lot.owed ? (lot.baseCost ?? lot.cost) : lot.cost) : s.quay.lot.paid
  return ports
    .map((_, to) => {
      const value = lot
        ? (invoice(s, to).rows.find((r) => r.lot === lot)?.amount ?? 0)
        : s.quay.lot.id === to
          ? 0
          : quoteDeck(s, to, true)
      return { to, value, gain: value - paid + (lot?.advance || 0) }
    })
    .filter((o) => o.value > 0)
    .sort((a, b) => b.value - a.value)
}
// The port that would leave most in the purse for everything aboard.
export function bestPort(s) {
  const from = regionOf(s)
  const promises = s.ship.trade.lots.filter(pledged)
  const routes = []
  for (const to of ports.keys()) {
    if (to === from) continue
    const q = schedule(s, to, s.course?.to === to && s.course.fast)
    if (!q.count) continue
    const due = promises.filter((l) => (l.to ?? l.reserved?.to) === to).length
    routes.push({ to, gain: q.profit, due, fee: q.fee, wages: q.wages })
  }
  return routes.sort((a, b) => b.due - a.due || b.gain - a.gain)[0]
}
const next = (s) => s.course?.to ?? (s.goal === 'outward' ? s.destination : null)

function terms(s, { lot, rare, guest }) {
  if (guest) return `Going to ${port(9)} with Thomas’s letter. Pays ${s.ship.trade.letter?.pay ?? 16} there.`
  if (rare) {
    const q = s.quay.lot
    return `You paid ${q.paid}.${q.to != null && q.due === s.ship.trade.legs + 1 ? ` Sealed for ${merchant(q.to)} in ${port(q.to)}.` : ''}`
  }
  if (lot.share)
    return `Halves with ${lot.owner} · ${lot.cost} invested. Sell in ${port(lot.to)}. Keep half after duty plus ${lot.share.fee} for carriage.`
  if (lot.hire)
    return `${lot.sponsor ? lot.sponsor + ' · ' : ''}${lot.advance ? lot.advance + ' paid up front. ' : ''}Freight for ${merchant(lot.to)} in ${port(lot.to)}, who pays ${lot.hire}.`
  if (lot.reserved)
    return `${lot.reserved.name ?? merchant(lot.reserved.to)} in ${port(lot.reserved.to)} has agreed to pay ${lot.reserved.amount}.`
  return `${lot.owed ? 'You owe ' + lot.owed : 'You paid ' + lot.cost} in ${port(lot.from)}.`
}
function market(s, item) {
  const all = offers(s, item)
  if (!all.length) return ''
  const here = s.port,
    set = next(s)
  // The four dearest, with this port and the next one always among them.
  const shown = all.filter((o, j) => j < 4 || o.to === here || o.to === set),
    most = all[0].value
  return `<p class="about">Lot value and margin before shared voyage costs.</p><div class="fetch" role="group" aria-label="What it would fetch">${shown
    .map(({ to, value, gain }) => {
      const days = to === regionOf(s) ? 0 : schedule(s, to, false).days
      const away = to === here ? 'Here' : to === set ? 'Next port' : days ? plural(days, 'day') : 'Close by'
      const note = to === here ? away : away + ' · ' + heardAgo(s, to)
      return button(
        'bound-' + to,
        `<span>${port(to)}<small>${note}</small></span><i style="--share:${(value / most).toFixed(3)}"></i><b>${value}</b><em class="${gain < 0 ? 'bad' : 'good'}">${signed(gain)}</em>`,
        to === set ? 'on' : '',
        `aria-label="${port(to)}, ${note.toLowerCase()}. Pays about ${value} silver, ${signed(gain)}. ${to === here ? 'Find the merchant' : 'Sail there next'}"`,
      )
    })
    .join('')}</div>`
}
// A lot of what dealers trade can be opened and tried here.
function sample(s, lot) {
  const key = lot && !lot.share && !lot.hire && tokenOf(lot.key)
  if (!key || lot.reserved || lot.owed || lot.wet) return ''
  return lot.tried || (lot.flaw && lot.known)
    ? `<p class="about">You opened it. ${sampleShows(key, !!lot.flaw)}</p>`
    : `<div class="flex">${button('open-' + key, 'Open it · ' + trials[sampleTrial(key)].name)}</div>`
}
function row(s, h, item) {
  const on = h.pick === item.id,
    best = offers(s, item)[0],
    { lot } = item
  const more = !on
    ? ''
    : `<div class="opened">${lot?.wet ? '<p class="wet">The wrapper is wet, which takes 9 off the price. A merchant can rewrap it for 4 silver.</p>' : ''}${lot && !lot.hire && !lot.reserved ? `<p class="about">${goodInfo(lot.key).note}</p>` : ''}${lot?.resin ? resin(lot, false, s.port, s.ship.trade.furniture === 'cabinet') : ''}${sample(s, lot)}${market(s, item)}</div>`
  return `<div class="load ${on ? 'on' : ''}" data-lot="${item.id}">${button(
    'pick-' + item.id,
    `${item.art || '<i class="mark"></i>'}<span><b>${item.name}</b><small>${terms(s, item)}</small></span>${best ? `<em>${best.value}<small>${port(best.to)}</small></em>` : ''}`,
    '',
    `aria-expanded="${on}"`,
  )}${more}</div>`
}
function cargo(s, h) {
  const list = stowed(s),
    room = capacityOf(s.ship.trade) - occupied(s),
    deals = ledger(s).length,
    letter = s.ship.trade.letter
  const best = list.some((q) => q.lot) && bestPort(s),
    set = next(s)
  const advice = !best
    ? ''
    : `<div class="advice"><p>${best.due ? 'Delivery in' : 'Best estimate for'} <b>${port(best.to)}</b> · ${signed(best.gain)} after passage${best.wages ? ' and wages' : ''}.</p>${best.to === set ? '<span>Next port</span>' : button('bound-' + best.to, 'Sail there next', 'main')}</div>`
  const empty = list.length
    ? ''
    : `<div class="bare"><p>Your hold is empty. A merchant will sell you goods, or pay you to carry theirs.</p>${s.port >= 0 ? button('track-market', 'Find ' + merchant(s.port), 'main') : ''}</div>`
  return `${h.say ? `<p class="told" role="status">${h.say}</p>` : ''}${empty}${advice}${list.map((q) => row(s, h, q)).join('')}${
    letter && !s.ship.trade.passenger
      ? `<p class="also">Thomas’s letter for ${port(9)} pays ${letter.pay ?? 6} there.</p>`
      : ''
  }${list.length && room > 0 ? `<p class="also">Room for ${plural(room, 'more lot')}.</p>` : ''}${deals ? button('deals', `Your deals · ${deals}`, 'toDeals') : ''}`
}

// ── Rare pieces ──
// Those that go in the bag. The rest are lots, and stand on the other page.
export const rarities = (s) =>
  s.bourse ? Object.keys(inventory(s, 'you')).filter((t) => s.bourse.stones[t] || s.bag[t]) : []
const picture = (w, t) => (w.stones[t] ? pieceCut(w.stones[t]) : tokenCut(t))
function test(item, { key, done }, h) {
  const t = trials[key]
  return done
    ? `<li class="done ${h.scene?.fresh && h.scene.trial === key ? 'late' : ''}"><b>${t.name}</b><p>${finding(item, key)}</p></li>`
    : `<li>${button('test-' + key, `<b>${t.name}</b><small>${t.tells}</small>`)}</li>`
}
function rare(s, h) {
  const list = rarities(s)
  if (!list.length)
    return '<div class="bare"><p>You carry no rare pieces. Dealers trade bezoars, pearls and ambergris, and a few lie in caves and on beaches.</p></div>'
  const w = exchange(s),
    item = w.stones[h.piece]
  const shelf =
    list.length > 1
      ? `<div class="shelfRow">${list.map((t) => button('piece-' + t, picture(w, t), t === h.piece ? 'on' : '', `aria-label="${titleOf(t, w)}" aria-pressed="${t === h.piece}"`)).join('')}</div>`
      : ''
  if (!item) {
    const n = inventory(s, 'you')[h.piece],
      bad = provedFalse(s, h.piece)
    const trial = trials[sampleTrial(h.piece)]
    return `${shelf}<div class="pieceText"><h3>${titleOf(h.piece, w)}</h3><p>You carry ${n}${bad ? (bad === n ? ', and it is false' : `, of which ${bad} false`) : ''}. Dealers give most for it far from ${port(valuables[h.piece]?.homes[0] ?? 0)}.</p>
 ${h.tried ? `<p class="told" role="status">${h.tried}</p>` : ''}<ul class="tests"><li>${button('try-' + h.piece, `<b>${trial.name}</b><small>${trial.tells}</small>`)}</li></ul></div>`
  }
  const v = verdict(item),
    late = h.scene?.fresh ? ' late' : ''
  // Water and the hot iron change a piece for good, so those wait for a dealer's bench.
  const own = bench(item, true).filter((b) => b.done || !trials[b.key].own)
  return `${shelf}<div class="pieceText" ${late ? `style="--wait:${shownAfter(h.scene.trial)}s"` : ''}><h3>${titleOf(h.piece, w)}</h3><p>${provenance(item)}.</p>
 <div class="judged${late}" data-tone="${v.tone}"><b>${v.head}</b><p>${v.text}</p></div>
 <p class="worth${late}">Worth about <b>${Math.round(appraise(item, item.found))}</b> silver, as far as you can tell.</p>
 <ul class="tests">${own.map((b) => test(item, b, h)).join('')}</ul>
 <p class="book">${measure(item)}</p></div>`
}

export const openHold = (s) => {
  const list = stowed(s)
  return { tab: 'cargo', pick: list.length === 1 ? list[0].id : null, piece: rarities(s)[0], turn: 0 }
}
export function holdPage(s, h) {
  const list = stowed(s),
    many = rarities(s)
  if (h.tab === 'rare' && !many.includes(h.piece)) h.piece = many[0]
  const w = many.length ? exchange(s) : null,
    item = w?.stones[h.piece]
  const tabs = [
    ['cargo', `Cargo · ${occupied(s)} of ${capacityOf(s.ship.trade)}`],
    ['rare', 'Rare pieces' + (many.length ? ' · ' + many.length : '')],
  ]
    .map(([k, label]) =>
      button('tab-' + k, label, h.tab === k ? 'selected' : '', `aria-pressed="${h.tab === k}"`),
    )
    .join('')
  const show =
    h.tab !== 'rare'
      ? list
          .map((q) =>
            button(
              'pick-' + q.id,
              `<span>${q.lot ? mark(ownerKind(q.lot)) : ''}${q.name}</span>`,
              'bay ' + (h.pick === q.id ? 'on' : ''),
              `data-bay="${q.id}" tabindex="-1"`,
            ),
          )
          .join('')
      : item
        ? `<div class="glass"><div class="proof">${pieceView(item)}</div><small>Drag to turn · scroll or pinch to look closer</small></div>`
        : h.piece
          ? `<div class="glass"><div class="proof">${picture(w, h.piece)}</div></div>`
          : ''
  return `<section class="panel charPage holdPage" tabindex="-1" role="dialog" aria-label="Your cargo" data-tab="${h.tab}">
 <div class="doll">${show}</div>
 <div class="charSheet">${sheetHead('Your cargo', `The ship draws ${draft(s)} feet`, s.coins)}
 <nav class="charTabs">${tabs}</nav><div class="charBody">${h.tab === 'rare' ? rare(s, h) : cargo(s, h)}</div></div></section>`
}

// Pointing at a lot on either side lights it on the other.
export function connectHold(root, s, h, click) {
  const doll = root.querySelector('.doll'),
    sheet = root.querySelector('.charBody')
  if (h.tab === 'rare') {
    const item = s.bourse?.stones[h.piece]
    stagePiece(root, item, h.scene)
    if (!item) closeStage()
    if (h.scene) h.scene.fresh = false
    return
  }
  closeStage()
  const near = (e) => {
    let best = null,
      least = Math.min(150, innerWidth * 0.16)
    for (const [id, [x, y]] of Object.entries(h.marks ?? {})) {
      const d = Math.hypot(e.clientX - x, (e.clientY - y) * 0.8)
      if (d < least) [best, least] = [id, d]
    }
    return best
  }
  const over = (id) => {
    if (h.over === id) return
    h.over = id
    for (const el of root.querySelectorAll('[data-lot],[data-bay]'))
      el.classList.toggle('over', (el.dataset.lot ?? el.dataset.bay) === id)
  }
  let held = null
  doll.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return
    held = { x: e.clientX, y: e.clientY, turn: h.turn, far: 0 }
    doll.setPointerCapture(e.pointerId)
  })
  doll.addEventListener('pointermove', (e) => {
    if (!held) {
      over(near(e))
      doll.classList.toggle('found', !!h.over)
      return
    }
    held.far = Math.max(held.far, Math.hypot(e.clientX - held.x, e.clientY - held.y))
    h.turn = held.turn - (e.clientX - held.x) * 0.0016
  })
  doll.addEventListener('pointerup', (e) => {
    const tap = held && held.far < 7
    held = null
    if (tap) click(near(e) ? 'pick-' + near(e) : 'pick-')
  })
  doll.addEventListener('pointercancel', () => (held = null))
  doll.addEventListener('pointerleave', () => !held && over(null))
  sheet.addEventListener('pointerover', (e) => over(e.target.closest('[data-lot]')?.dataset.lot ?? null))
  sheet.addEventListener('pointerleave', () => over(null))
  h.over = null
}
// Each lot's name stands over it in the hold.
export function pinHold(root, h) {
  const size = innerWidth + 'x' + innerHeight,
    page = root.querySelector('.holdPage')
  if (page && h.size !== size) Object.assign(h, { size, frame: pictureOf(root) })
  if (!h.marks) return
  for (const el of root.querySelectorAll('[data-bay]')) {
    const m = h.marks[el.dataset.bay]
    if (m) el.style.transform = `translate(${m[0].toFixed(1)}px,${m[1].toFixed(1)}px) translate(-50%,-140%)`
  }
}

// Returns the sound to play and whether to save, or null for someone else's button.
export function holdAct(g, h, a) {
  const s = g.s,
    [verb, k] = a.split('-')
  h.say = ''
  if (verb === 'tab') {
    Object.assign(h, { tab: k, over: null, scene: null })
    return { sound: 'notch', focus: a }
  }
  if (verb === 'pick') {
    h.pick = h.pick === k || !k ? null : k
    return { sound: 'click', focus: k ? a : null }
  }
  if (verb === 'piece') {
    Object.assign(h, { piece: k, scene: null, tried: '' })
    return { sound: 'click', focus: a }
  }
  if (verb === 'test') {
    if (!inspect(s, 'you', h.piece, k)) return {}
    h.scene = { trial: k, fresh: true }
    return { sound: trials[k].sound ?? 'click', save: true }
  }
  if (verb === 'open' || verb === 'try') {
    const shown = tryOwn(s, k)
    if (!shown) return {}
    h.tried = verb === 'try' ? shown.text : ''
    return { sound: 'prick', save: true }
  }
  if (verb === 'bound') {
    const to = Number(k)
    // This port's merchant is here to be found.
    if (to === s.port) return null
    if (to === regionOf(s)) return {}
    if (setCourse(g, to, false)) h.say = `You sail for ${port(to)} next.`
    else {
      Object.assign(s, { course: null, destination: to, goal: 'outward' })
      h.say = `${port(to)} is your next port. Refill your food and water before you sail.`
    }
    return { sound: 'paper', save: true, focus: a }
  }
  return null
}
