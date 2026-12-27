// The ship page: how she sails, what she carries, and everything a yard can do
// to her. The player's own ship turns behind it, and tries on what is chosen.
import {
  capacityOf,
  currentFit,
  asFitted,
  changeFit,
  draft,
  fitBar,
  fitCost,
  occupied,
  outfits,
} from './hold.js'
import { yardFee, capacity, changeTrim, dyes, handling, victual } from './passage.js'
import { regionOf, allPorts as ports } from './coasts.js'
import { schedule } from './trade.js'
import { dayOf } from './factors.js'
import { button, pictureOf, turntable } from './character.js'
import { sheetHead } from './parts.js'
import { shape } from './hulls.js'
import { fitting } from './shipPlan.js'

const feet = (type) => Math.round(shape(type).length * 3.281)

// The parts of the ship, where each is on her, and how the camera looks at it:
// how close it comes, from 0 for all of her, and how high it stands.
export const parts = {
  rig: ['Sail', (h) => [0.6, h.masts[0].head[0] * 0.55, h.masts[0].head[1] - 1], 0, 0.16],
  deck: ['Deck', (h) => [0, h.deckAt(h.chest[1]) + 0.5, h.chest[1] - 1], 0.62, 0.62],
  stern: ['Stern', (h) => [0, h.railY(h.aft + 0.6), h.aft + 0.4], 0.5, 0.3],
  furniture: ['Rail', (h) => [h.half(h.gun, h.railY(h.gun)), h.railY(h.gun), h.gun], 0.58, 0.45],
  hullType: ['Hull', (h) => [h.half(-1, 0.5), 0.45, -1], 0.12, 0.1],
  paint: ['Paint', (h) => [h.half(4.2, 0.9), h.railY(4.2) - 0.25, 4.2], 0.12, 0.16],
}

const flags = (n) =>
  `<svg class="fitArt" viewBox="0 0 57 44" fill="none" stroke="currentColor" aria-hidden="true">${
    '<path d="M17 41V3"/>' +
    Array.from(
      { length: n + 1 },
      (_, i) =>
        `<path fill="${i === 1 ? '#ffe6b8' : '#bd2c1a'}" d="M17 ${5 + i * 11}Q28 ${2 + i * 11} 46 ${9 + i * 11} 29 ${10 + i * 11} 17 ${13 + i * 11}Z"/>`,
    ).join('')
  }</svg>`

// ── Her figures ──
// Name, how it is read off the ship, how it is said, and whether more is better.
const grade = (steps, words) => (v) => words[steps.filter((n) => v >= n).length]
const figures = {
  speed: ['Speed', (s) => handling(s).speed, (v) => Math.round(v) + ' knots', 1],
  turn: ['Turning', (s) => handling(s).turn, grade([1.6, 2.4], ['Slow', 'Steady', 'Quick']), 1],
  storm: ['In storms', (s) => 1 / handling(s).strain, grade([0.85, 1.3], ['Weak', 'Sound', 'Strong']), 1],
  hold: ['Cargo', (s) => capacityOf(s.ship.trade), (v, s) => occupied(s) + ' of ' + v + ' lots', 1],
  water: ['Water carried', (s) => capacity(s.ship), (v) => '' + v, 1],
  depth: ['Depth needed', (s) => draft(s), (v) => +v.toFixed(1) + ' ft', -1],
}
// These have no unit, so a change in one is told as a share.
const shares = ['speed', 'turn', 'storm']
const signed = (n) => (n < 0 ? '−' : '+') + Math.abs(+n.toFixed(1))
export function compare(s, other) {
  return Object.entries(figures).flatMap(([key, [name, read, , dir]]) => {
    const a = read(s),
      b = read(other),
      share = Math.round((b / a - 1) * 100)
    if (Math.abs(b - a) < 0.001 || !share) return []
    const by = shares.includes(key) ? signed(share) + '%' : signed(b - a) + (key === 'depth' ? ' ft' : '')
    return [{ key, name, by, good: (b - a) * dir > 0 }]
  })
}
// While something is being tried, what it would change shows its new value.
function stats(s, yard) {
  const other = yard.trial && asFitted(s, ...yard.trial),
    changes = other ? compare(s, other) : []
  return Object.entries(figures)
    .filter(([key]) => key !== 'water')
    .map(([key, [name, read, say]]) => {
      const change = changes.find((c) => c.key === key)
      const value = !change ? say(read(s), s) : shares.includes(key) ? change.by : say(read(other), s)
      return `<div><dt>${name}</dt><dd class="${change ? (change.good ? 'good' : 'bad') : ''}">${value}</dd></div>`
    })
    .join('')
}

// ── Stores ──
const list = (names) =>
  names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' or ' + names.at(-1)
export function reach(s) {
  if (s.ship.hull < 12) return 'The hull is too weak to leave.'
  const from = regionOf(s),
    others = ports.map((_, i) => i).filter((i) => i !== from)
  const far = others.filter((i) => !schedule(s, i, false).stored)
  if (!far.length) return 'Enough food and water to reach any port.'
  if (far.length === others.length) return 'Too little food or water to reach any port.'
  if (far.length < 4) return 'Too little food or water to reach ' + list(far.map((i) => ports[i].name)) + '.'
  const near = others.filter((i) => !far.includes(i))
  return near.length < 4
    ? 'Enough food and water only for ' + list(near.map((i) => ports[i].name)) + '.'
    : `Too little food or water for ${far.length} of the ${others.length} other ports.`
}
function condition(s) {
  const h = s.ship,
    full = h.hull >= 100 && h.food >= 100 && h.water >= capacity(h)
  const meter = (key, name) => {
    const most = key === 'water' ? capacity(h) : 100,
      share = h[key] / most
    return `<div class="store ${share < 0.25 ? 'low' : ''}" data-k="${key}"><small>${name}</small><b>${Math.ceil(h[key])}</b><i style="--at:${share.toFixed(3)}"></i></div>`
  }
  const mend =
    s.port < 0 || full
      ? ''
      : button(
          'victual',
          `Repair and refill · ${yardFee(s)} silver`,
          'main',
          s.coins < yardFee(s) ? 'disabled' : '',
        )
  return `<div class="stores">${meter('hull', 'Hull') + meter('water', 'Water') + meter('food', 'Food')}</div><div class="reach"><p>${reach(s)}</p>${mend}</div>`
}

// ── What can be fitted ──
const chips = (list) =>
  list.length
    ? `<span class="changes">${list.map((c) => `<i class="${c.good ? 'good' : 'bad'}">${c.name} ${c.by}</i>`).join('')}</span>`
    : ''
function option(s, yard, k, id) {
  const [name, , about] = outfits[k][id],
    t = s.ship.trade,
    on = currentFit(t, k) === id,
    mine = !fitCost(t, k, id),
    tried = !on && yard.pick === id && yard.on === k,
    bar = on ? null : fitBar(s, k, id)
  const note = on ? 'Fitted' : mine ? 'Yours' : fitCost(t, k, id) + ' silver'
  const art = fitting(k, id, t.hullType || 'standard', dyes[s.ship.dye]),
    kind = k === 'hullType' ? `A ${shape(id).about} ${feet(id)} feet long. ` : ''
  return `<div class="garment ${on ? 'worn' : ''} ${tried ? 'tried' : ''} ${yard.fresh === id ? 'fresh' : ''}" data-fit="${k}-${id}">${button(
    `outfit-${k}-${id}`,
    `${art}<span><b>${name}</b><small>${kind + about}</small>${on ? '' : chips(compare(s, asFitted(s, k, id)))}</span><em>${note}</em>`,
    '',
    `aria-pressed="${on}"`,
  )}${tried ? button('refit', bar ?? (mine ? 'Fit it' : `Buy and fit · ${fitCost(t, k, id)} silver`), 'main', bar ? 'disabled' : '') : ''}</div>`
}
const trimming = [
  ['full', 'Full sail', 'Steady cruising.'],
  ['reefed', 'Reefed', 'A third slower. Safe in a squall, and the rain fills your water jars.'],
  ['press', 'Pressing on', 'A third faster. Uses twice the water, and storms wear the hull.'],
]
function choices(s, yard) {
  const h = s.ship,
    k = yard.tab,
    sea = s.port < 0
  if (k === 'log')
    return `<p class="logDay">Day ${dayOf(s)} · ${h.trade.legs ? h.trade.legs + (h.trade.legs === 1 ? ' passage' : ' passages') + ' sailed' : 'no passages yet'}</p><ol class="logBook">${h.log.map((l) => `<li>${l}</li>`).join('')}</ol><div class="logLinks">${button('passages', 'Ocean chart')}${button('harbour', 'Ships in sight')}</div>`
  if (sea && k === 'rig')
    return trimming
      .map(
        ([art, name, about], n) =>
          `<div class="garment ${h.mode === n ? 'worn' : ''}">${button('trim-' + n, `${fitting('trim', art, h.trade.hullType || 'standard', dyes[h.dye])}<span><b>${name}</b><small>${about}</small></span><em>${h.mode === n ? 'Set' : ''}</em>`, '', `aria-pressed="${h.mode === n}"`)}</div>`,
      )
      .join('')
  const closed = '<p class="shut">You can change this in port.</p>'
  if (k === 'paint')
    return sea
      ? closed
      : `<div class="paints">${dyes.map((d, n) => button('dye-' + n, fitting('paint', '', h.trade.hullType || 'standard', d) + `<b>${d[0]}</b>`, h.dye === n ? 'on' : '', `aria-pressed="${h.dye === n}"`)).join('')}</div><h3>Pennants</h3><div class="paints">${['One', 'Two', 'Three'].map((label, n) => button('flag-' + n, flags(n) + `<b>${label}</b>`, h.burgee === n ? 'on' : '', `aria-pressed="${h.burgee === n}"`)).join('')}</div>`
  const groups = k === 'hullType' ? ['hullType', 'frame'] : [k]
  return (
    groups
      .map((g) =>
        sea
          ? option(s, yard, g, currentFit(h.trade, g))
          : Object.keys(outfits[g])
              .map((id) => option(s, yard, g, id))
              .join(''),
      )
      .join('<h3>Frames</h3>') + (sea ? closed : '')
  )
}

export const openShip = () => ({
  tab: 'rig',
  pick: null,
  trial: null,
  turn: -2.1,
  want: -1.11,
  spin: 0,
  near: 0,
})
export function shipPage(s, yard) {
  const t = s.ship.trade,
    type = t.hullType || 'standard'
  // Each part can be chosen on the ship herself.
  const doll = Object.entries(parts)
    .map(([k, [title]]) => {
      const name = k === 'paint' ? dyes[s.ship.dye][0] : outfits[k][currentFit(t, k)][0]
      return button(
        'slot-' + k,
        `<b>${title}</b>`,
        'spot ' + (yard.tab === k ? 'on' : ''),
        `data-slot="${k}" aria-label="${title}: ${name}"`,
      )
    })
    .join('')
  const tabs = [...Object.entries(parts).map(([k, [title]]) => [k, title]), ['log', 'Log']]
    .map(([k, title]) =>
      button('tab-' + k, title, yard.tab === k ? 'selected' : '', `aria-pressed="${yard.tab === k}"`),
    )
    .join('')
  return `<section class="panel charPage shipPage" tabindex="-1" role="dialog" aria-label="Your ship" data-tab="${yard.tab}">
 <div class="doll">${doll}<div class="dollTurn">${button('left', '‹', '', 'aria-label="Turn left"')}<span>Drag to turn</span>${button('right', '›', '', 'aria-label="Turn right"')}</div></div>
 <div class="charSheet">${sheetHead('Your ship', `${outfits.hullType[type][0]}, ${feet(type)} feet`, s.coins)}
 <div class="shipShape">${condition(s)}<dl class="shipStats">${stats(s, yard)}</dl></div>
 <nav class="charTabs">${tabs}</nav><div class="charBody">${choices(s, yard)}</div></div></section>`
}

// Pointing at a fitting tries it on the ship and shows what it would change.
export function connectShip(root, s, yard) {
  turntable(root.querySelector('.doll'), yard)
  const show = (trial) => {
    if (yard.trial?.join() === trial?.join()) return
    yard.trial = trial
    root.querySelector('.shipStats').innerHTML = stats(s, yard)
  }
  const body = root.querySelector('.charBody')
  const over = (e) => {
    const fit = e.target.closest?.('[data-fit]')?.dataset.fit.split('-')
    show(fit && currentFit(s.ship.trade, fit[0]) !== fit[1] ? fit : yard.pick ? [yard.on, yard.pick] : null)
  }
  body.addEventListener('pointerover', over)
  body.addEventListener('focusin', over)
  body.addEventListener('pointerleave', () => show(yard.pick ? [yard.on, yard.pick] : null))
}
// The marks on the ship follow her as she turns. One on her far side is hidden.
export function pinShip(root, yard) {
  const doll = root.querySelector('.shipPage .doll')
  if (!doll) return
  const size = innerWidth + 'x' + innerHeight
  if (yard.pinned !== doll || yard.size !== size) {
    Object.assign(yard, {
      pinned: doll,
      size,
      spots: [...doll.querySelectorAll('.spot')],
      frame: pictureOf(root),
    })
  }
  if (!yard.marks) return
  const [cx, cy, w, h] = yard.frame
  for (const el of yard.spots) {
    const [x, y] = yard.marks[el.dataset.slot]
    el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
    el.hidden = Math.abs(x / innerWidth - cx) > w / 2 - 0.02 || Math.abs(y / innerHeight - cy) > h / 2 - 0.02
  }
}

const facing = { rig: -1.11, deck: -0.62, stern: -2.45, furniture: -0.8, hullType: -1.11, paint: -1.5 }
// Returns the sound to play and whether to save, or null for someone else's button.
export function shipAct(g, yard, a) {
  const s = g.s,
    [verb, k, id] = a.split('-')
  yard.fresh = null
  if (a === 'left' || a === 'right') {
    yard.want = (yard.want ?? yard.turn) + (a === 'left' ? -0.8 : 0.8)
    return { still: true }
  }
  if (verb === 'tab' || verb === 'slot') {
    Object.assign(yard, { tab: k, pick: null, trial: null, looked: true })
    if (k in facing) yard.want = facing[k]
    return { sound: 'notch', focus: a }
  }
  const fitted = () => {
    const mine = !fitCost(s.ship.trade, yard.on, yard.pick)
    if (!changeFit(s, yard.on, yard.pick)) return {}
    const focus = `outfit-${yard.on}-${yard.pick}`
    Object.assign(yard, { fresh: yard.pick, pick: null, trial: null, knock: 1 })
    return { sound: mine ? 'cloth' : 'silver', knock: true, save: true, focus }
  }
  if (verb === 'outfit') {
    if (currentFit(s.ship.trade, k) === id) {
      Object.assign(yard, { pick: null, trial: null })
      return { sound: 'click', focus: a }
    }
    Object.assign(yard, { on: k, pick: id, trial: [k, id] })
    // A boat in tow lies astern, so she turns to show it.
    if (k === 'deck') yard.want = id === 'tow' ? 2.7 : facing.deck
    return !fitCost(s.ship.trade, k, id) && !fitBar(s, k, id)
      ? fitted()
      : { sound: 'click', focus: fitBar(s, k, id) ? a : 'refit' }
  }
  if (a === 'refit') return yard.pick ? fitted() : {}
  if (a === 'victual') return victual(s) ? { sound: 'silver', save: true } : {}
  if (verb === 'trim') {
    changeTrim(g, +k)
    return { save: true, focus: a }
  }
  if (s.port >= 0 && (verb === 'dye' || verb === 'flag')) {
    s.ship[verb === 'dye' ? 'dye' : 'burgee'] = +k
    return { sound: 'cloth', save: true, focus: a }
  }
  return null
}
