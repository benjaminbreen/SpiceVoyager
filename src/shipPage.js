// The ship page: how she sails, what she carries, and everything a yard can do
// to her. The player's own ship turns behind it, and tries on what is chosen.
import { capacityOf, currentFit, asFitted, changeFit, fitBar, fitCost, occupied, outfits } from './hold.js'
import { draft } from './hold.js'
import { YARD_FEE, capacity, changeTrim, dyes, handling, victual } from './passage.js'
import { regionOf, allPorts as ports } from './coasts.js'
import { schedule } from './trade.js'
import { dayOf } from './factors.js'
import { sheetHead, button, turntable } from './character.js'

// The parts of the ship, and where each is on the model (x is out to one side).
export const parts = {
  rig: ['Sail', [0.5, 4.4, 0.4]],
  deck: ['Deck', [0, 1.15, 1.7]],
  stern: ['Stern', [0, 1.5, -4.2]],
  furniture: ['Rail', [0.98, 1.05, 0.9]],
  hullType: ['Hull', [1.12, 0.35, -1.2]],
  paint: ['Paint', [1.08, 0.72, 2.6]],
}

// ── Small drawings ──
const hull = '<path class="body" d="M5 29Q9 38 18 39H37Q47 38 52 26Q41 32 28 32 14 32 5 29Z"/>'
const plate = (d) =>
  `<svg class="fitArt" viewBox="0 0 57 44" fill="none" stroke="currentColor" aria-hidden="true">${d}</svg>`
const lateen = '<path class="sail" d="M46 27 15 5 13 27Q29 31 46 27Z"/><path d="M27 32V13"/>'
const section = (d) => `<path class="body" d="${d}"/><path class="water" d="M2 24H8M49 24H55"/>`
const drawings = {
  plain: hull + lateen,
  spread:
    hull +
    '<path class="sail" d="M49 27 10 1 7 28Q29 32 49 27Z"/><path class="sail" d="M54 25 45 9 47 24Z"/><path d="M27 32V11"/>',
  handy: hull + '<path class="sail" d="M42 26 21 9 19 27Q30 30 42 26Z"/><path d="M28 32V14M3 25 19 28"/>',
  clear: hull + '<path d="M13 27 45 26M20 27V31M28 27V32M36 27V31"/>',
  jars:
    hull +
    '<path class="sail" d="M20 31Q14 27 18 21V17H24V21Q28 27 22 31ZM35 31Q29 27 33 21V17H39V21Q43 27 37 31Z"/><path d="M17 17H25M32 17H40"/>',
  chest: hull + '<path class="sail" d="M18 16H39V31H18Z"/><path d="M18 21H39M28 19V24M18 16Q28 10 39 16"/>',
  tow: '<path class="body" d="M23 25Q26 33 33 34H45Q52 33 55 22 47 28 39 28 30 28 23 25Z"/><path class="sail" d="M50 23 32 6 30 24Q41 27 50 23Z"/><path class="body" d="M2 32Q4 38 9 38H14Q18 37 20 31 11 35 2 32Z"/><path d="M19 32Q21 27 24 27"/>',
  open: hull + '<path d="M11 31V23M20 32V24M29 32V24M38 32V24M47 30V21M9 23Q29 26 50 20"/>',
  gun: hull + '<path class="sail" d="M18 18 41 13 42 18 19 24Z"/><path d="M29 21V32M25 32H33M13 22 18 21"/>',
  cabinet:
    hull +
    '<path class="sail" d="M17 11H40V31H17Z"/><path d="M17 18H40M17 24.500H40M28.500 11V31M22 14.500H24M33 14.500H35M22 21H24M33 21H35M22 28H24M33 28H35"/>',
  standard: section('M9 15Q11 34 28 36 46 34 48 15Z'),
  coaster: section('M6 16Q8 28 28 29 49 28 51 16Z'),
  trader:
    section('M9 9Q9 38 28 41 48 38 48 9Z') + '<path class="sail" d="M18 12H27V21H18ZM30 12H39V21H30Z"/>',
  frame: section('M9 15Q11 34 28 36 46 34 48 15Z'),
  ribs:
    section('M9 15Q11 34 28 36 46 34 48 15Z') +
    '<path d="M14 15 17 31M22 15 23 35M34 15 33 35M43 15 40 31M12 22H45M14 28H43"/>',
  bare: '<path class="body" d="M55 24Q40 25 30 17L20 9 17 12Q18 35 34 38H55Z"/><path d="M24 14 21 38"/>',
  net: '<path class="body" d="M55 24Q40 25 30 17L20 9 17 12Q18 35 34 38H55Z"/><path class="sail" d="M17 12 3 9Q2 27 14 36L20 32Z"/><path d="M12 11 9 33M7 10 5 26M3 16 18 19M4 23 19 26M7 29 20 31"/>',
  full: hull + lateen,
  reefed:
    hull +
    '<path class="sail" d="M46 27 15 5 17 15Q31 24 46 27Z"/><path d="M27 32V13M20 9 21 17M27 14 28 21M34 19 35 24"/>',
  press:
    hull + '<path class="sail" d="M49 27 14 3Q3 17 9 28 29 32 49 27Z"/><path d="M27 32V11M1 8H9M0 14H6"/>',
}
const painted = ([, sail, cloth, band]) =>
  `<svg class="fitArt" viewBox="0 0 57 44" fill="none" stroke="currentColor" aria-hidden="true"><path fill="#7b4a2c" d="M5 29Q9 38 18 39H37Q47 38 52 26Q41 32 28 32 14 32 5 29Z"/><path fill="${band}" d="M5 29Q14 32 28 32 41 32 52 26L51 29Q41 36 28 36 14 36 7 33Z"/><path fill="${cloth}" d="M46 27 15 5 13 27Q29 31 46 27Z"/><path fill="${sail}" d="M15 5 20 8.500 18 28 13 27ZM40 23 46 27 38 28.500Z"/><path d="M27 32V29"/></svg>`
const flags = (n) =>
  plate(
    '<path d="M17 41V3"/>' +
      Array.from(
        { length: n + 1 },
        (_, i) =>
          `<path class="${i === 1 ? 'pale' : 'sail'}" d="M17 ${5 + i * 11}Q28 ${2 + i * 11} 46 ${9 + i * 11} 29 ${10 + i * 11} 17 ${13 + i * 11}Z"/>`,
      ).join(''),
  )

// ── Her figures ──
// Name, how it is read off the ship, the ends of its bar, its words, and
// whether more is better.
const figures = {
  speed: ['Speed', (s) => handling(s).speed, 7, 15.5, (v) => Math.round(v) + ' knots', 1],
  turn: ['Turning', (s) => handling(s).turn, 0.9, 3.4, null, 1],
  storm: ['Storm strength', (s) => 1 / handling(s).strain, 0.3, 2.5, null, 1],
  hold: ['Cargo', (s) => capacityOf(s.ship.trade), 0, 7, (v, s) => occupied(s) + ' of ' + v + ' lots', 1],
  water: ['Water carried', (s) => capacity(s.ship), 0, 160, (v) => '' + v, 1],
  depth: ['Depth needed', (s) => draft(s), 0, 10, (v) => +v.toFixed(1) + ' ft', -1],
}
const signed = (n) => (n < 0 ? '−' : '+') + Math.abs(+n.toFixed(1))
export function compare(s, other) {
  return Object.entries(figures).flatMap(([key, [name, read, , , say, dir]]) => {
    const a = read(s),
      b = read(other),
      share = Math.round((b / a - 1) * 100)
    if (Math.abs(b - a) < 0.001 || !share) return []
    const by = ['speed', 'turn', 'storm'].includes(key)
      ? signed(share) + '%'
      : signed(b - a) + (key === 'depth' ? ' ft' : '')
    return [{ key, name, by, good: (b - a) * dir > 0, told: !!say }]
  })
}
function stats(s, yard) {
  const other = yard.trial && asFitted(s, ...yard.trial),
    changes = other ? compare(s, other) : []
  return Object.entries(figures)
    .map(([key, [name, read, lo, hi, say]]) => {
      const now = read(s),
        then = other ? read(other) : now
      const at = (v) => Math.max(0.03, Math.min(1, (v - lo) / (hi - lo)))
      const change = changes.find((c) => c.key === key)
      const was = yard.before?.[key] ?? now
      const bar =
        key === 'hold'
          ? `<span class="spaces">${Array.from({ length: Math.max(now, then) }, (_, i) => `<i class="${i < occupied(s) ? 'full' : ''} ${i >= now ? 'more' : i >= then ? 'less' : ''}"></i>`).join('')}</span>`
          : `<span class="gaugeBar ${change ? (change.good ? 'good' : 'bad') : ''}" style="--was:${at(was).toFixed(3)};--at:${Math.min(at(now), at(then)).toFixed(3)};--to:${Math.max(at(now), at(then)).toFixed(3)}"><i></i><u></u></span>`
      return `<div class="figure"><dt>${name}</dt><dd>${bar}<b>${say ? say(now, s) : ''}</b><em class="${change?.good ? 'good' : 'bad'}">${change ? change.by : ''}</em></dd></div>`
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
  const dial = (key, name) => {
    const most = key === 'water' ? capacity(h) : 100,
      share = (100 * h[key]) / most
    return `<div class="store ${share < 25 ? 'low' : ''}" data-k="${key}"><svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle r="20" cx="24" cy="24"/><circle class="left" r="20" cx="24" cy="24" pathLength="100" stroke-dasharray="${share.toFixed(1)} 100" transform="rotate(-90 24 24)"/></svg><b>${Math.ceil(h[key])}</b><small>${name}</small></div>`
  }
  const mend =
    s.port < 0 || full
      ? ''
      : button(
          'victual',
          `Repair and refill · ${YARD_FEE} silver`,
          'main',
          s.coins < YARD_FEE ? 'disabled' : '',
        )
  return `<div class="stores">${dial('hull', 'Hull') + dial('water', 'Water') + dial('food', 'Food')}<div class="reach"><p>${reach(s)}</p>${mend}</div></div>`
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
  const art = drawings[k === 'frame' && id === 'plain' ? 'frame' : id]
  return `<div class="garment ${on ? 'worn' : ''} ${tried ? 'tried' : ''} ${yard.fresh === id ? 'fresh' : ''}" data-fit="${k}-${id}">${button(
    `outfit-${k}-${id}`,
    `${plate(art)}<span><b>${name}</b><small>${about}</small>${on ? '' : chips(compare(s, asFitted(s, k, id)))}</span><em>${note}</em>`,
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
          `<div class="garment ${h.mode === n ? 'worn' : ''}">${button('trim-' + n, `${plate(drawings[art])}<span><b>${name}</b><small>${about}</small></span><em>${h.mode === n ? 'Set' : ''}</em>`, '', `aria-pressed="${h.mode === n}"`)}</div>`,
      )
      .join('')
  const closed = '<p class="shut">You can change this in port.</p>'
  if (k === 'paint')
    return sea
      ? closed
      : `<div class="paints">${dyes.map((d, n) => button('dye-' + n, painted(d) + `<b>${d[0]}</b>`, h.dye === n ? 'on' : '', `aria-pressed="${h.dye === n}"`)).join('')}</div><h3>Pennants</h3><div class="paints">${['One', 'Two', 'Three'].map((label, n) => button('flag-' + n, flags(n) + `<b>${label}</b>`, h.burgee === n ? 'on' : '', `aria-pressed="${h.burgee === n}"`)).join('')}</div>`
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
  const t = s.ship.trade
  const doll = Object.entries(parts)
    .map(([k, [title]]) => {
      const name = k === 'paint' ? dyes[s.ship.dye][0] : outfits[k][currentFit(t, k)][0]
      const art = k === 'paint' ? painted(dyes[s.ship.dye]) : plate(drawings[currentFit(t, k)])
      return button(
        'slot-' + k,
        `${art}<span><small>${title}</small><b>${name}</b></span>`,
        'slot ' + (yard.tab === k ? 'on' : ''),
        `data-slot="${k}" aria-label="${title}: ${name}"`,
      )
    })
    .join('')
  const pins = `<svg class="pins" aria-hidden="true">${Object.keys(parts)
    .map((k) => `<g data-pin="${k}" class="${yard.tab === k ? 'on' : ''}"><path/><circle r="4"/></g>`)
    .join('')}</svg>`
  const tabs = [...Object.entries(parts).map(([k, [title]]) => [k, title]), ['log', 'Log']]
    .map(([k, title]) =>
      button('tab-' + k, title, yard.tab === k ? 'selected' : '', `aria-pressed="${yard.tab === k}"`),
    )
    .join('')
  const place = s.port < 0 ? 'At sea' : ports[s.port].name
  return `<section class="panel charPage shipPage" tabindex="-1" role="dialog" aria-label="Your ship" data-tab="${yard.tab}">
 <div class="doll">${pins}${doll}<div class="dollTurn">${button('left', '‹', '', 'aria-label="Turn left"')}<span>Drag to turn</span>${button('right', '›', '', 'aria-label="Turn right"')}</div></div>
 <div class="charSheet">${sheetHead('Your ship', `${place} · ${s.coins} silver`)}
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
  yard.before = null
}
// Each label keeps a line to its part of the ship as she turns.
export function pinShip(root, yard) {
  const pins = root.querySelector('.pins')
  if (!pins || !yard.marks) return
  const size = innerWidth + 'x' + innerHeight
  if (yard.pinned !== pins || yard.size !== size) {
    yard.pinned = pins
    yard.size = size
    yard.ends = Object.keys(parts).map((k) => {
      const el = root.querySelector(`.slot[data-slot="${k}"]`),
        left = el.offsetLeft < pins.clientWidth / 2
      return [
        k,
        pins.querySelector(`[data-pin="${k}"]`),
        el.offsetLeft + (left ? el.offsetWidth : 0),
        el.offsetTop + el.offsetHeight / 2,
      ]
    })
  }
  for (const [k, g, x, y] of yard.ends) {
    const [u, v] = yard.marks[k]
    g.firstChild.setAttribute('d', `M${x} ${y}L${u.toFixed(1)} ${v.toFixed(1)}`)
    g.lastChild.setAttribute('cx', u.toFixed(1))
    g.lastChild.setAttribute('cy', v.toFixed(1))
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
    yard.before = Object.fromEntries(Object.entries(figures).map(([key, [, read]]) => [key, read(s)]))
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
