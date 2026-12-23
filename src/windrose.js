import { province } from './neighbours.js'
import { allPorts as ports } from './coasts.js'
import { face, star, coins, horizon, sign, eclipse, arrow, divider } from './windArt.js'
import { people, wrap } from './world.js'
import { regionOf } from './coasts.js'
import { cut } from './prints.js'
import { dayOf } from './factors.js'

const button = (key, label, cls = '') =>
  `<button type="button" class="${cls}" data-a="${key}">${label}</button>`
const eyebrow = (str) => `<small class="legend">${str}</small>`
const place = (s) => (s.port < 0 ? 'At sea' : ports[s.port].name)
const cash = (n) => `<span class="coinMark">${coins} ${n} silver</span>`
export const nightKey = () =>
  `<button class="tideKey" type="button" data-a="flip-tone" aria-label="Switch light and dark modes" title="Switch light and dark modes">${eclipse}</button>`
const actions = [
  ['map', 'Port map', 'M', 'Find a person or a place'],
  ['survey', 'Lookout', 'Z', 'See the coast from above'],
  ['bag', 'Cargo', 'B', 'Inspect your cabinet and hold'],
  ['kit', 'Outfit', 'G', 'Change clothes and equipment'],
  ['orders', 'Ship', 'V', 'Sails, provisions and charters'],
  ['help', 'Controls', 'H', 'Movement and field guide'],
  ['settings', 'Settings', '', 'Display, sound and interface'],
]
const round = (v) => Number(v.toFixed(3))
const labelFor = (key) => actions.find((a) => a[0] === key)?.[1]
const disabledAt = (key, s, g) =>
  (key === 'orders' && !!(g.motion || g.reel || s.room)) || (key === 'survey' && !!s.room)
export function wheel(game, excursion) {
  const s = game.s,
    radius = 32.3
  const wedges = actions
    .map(([key, label, hot, tip], i) => {
      const theta = (i * Math.PI) / 4
      const disabled = disabledAt(key, s, game)
      return `<button class="point" type="button" data-point="${i}" data-a="${key}" ${disabled ? 'disabled' : ''} style="--x:${round(50 + radius * Math.sin(theta))}%;--y:${round(50 - radius * Math.cos(theta))}%;--i:${i}" aria-label="${label}${hot ? ' (' + hot + ')' : ''}" title="${disabled ? 'Unavailable here' : tip}">
    ${sign(key)}<span>${label}</span>${hot ? '<kbd>' + hot + '</kbd>' : ''}</button>`
    })
    .join('')
  return `<section class="panel binnacle" role="dialog" aria-label="Voyage menu">
  <div class="rimTop">${nightKey()}<div>${eyebrow('Day ' + dayOf(s) + ' · 1679')}<strong>${place(s)}</strong></div>${cash(s.coins)}</div>
  <div class="windWheel" aria-label="Choose an action">${face}${wedges}${button('close', 'Resume', 'hub')}</div>
  <div class="wheelCaption" aria-live="polite">Tap the centre to resume</div>
  <nav class="rimFoot">${button('title', excursion ? 'End outing' : 'Save & title')}</nav>
 </section>`
}
// The printed sectors respond over their full arc, including the space between labels.
export function connectWheel(el, click) {
  const wheel = el.querySelector('.windWheel'),
    points = [...wheel.querySelectorAll('.point')]
  const caption = el.querySelector('.wheelCaption'),
    initial = caption.textContent
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const hub = wheel.querySelector('.hub')
  if (!still) {
    wheel.animate(
      [
        { transform: 'translate(44vw,-42vh) scale(.094) rotate(36deg)', opacity: 0.6 },
        { transform: 'translate(-1vw,1vh) scale(1.03) rotate(-2deg)', opacity: 1, offset: 0.77 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 390, easing: 'cubic-bezier(.18,.86,.28,1)' },
    )
  }
  let current = -1,
    angle = 0
  const highlight = (i) => {
    if (i === current) return
    points[current]?.classList.remove('selected')
    current = i
    const b = points[i]
    if (b) {
      b.classList.add('selected')
      angle += ((((i * 45 - angle) % 360) + 540) % 360) - 180
      wheel.style.setProperty('--angle', angle + 'deg')
    }
    caption.textContent = b ? (b.disabled ? 'Unavailable here' : actions[i][3]) : initial
  }
  const choose = (e) => {
    if (e.target.closest('button'))
      return e.target.closest('button') === hub ? -1 : +e.target.closest('button').dataset.point
    const r = wheel.getBoundingClientRect()
    const x = (e.clientX - r.x) / r.width - 0.5,
      y = (e.clientY - r.y) / r.height - 0.5
    if (Math.hypot(x, y) < 0.177) return -1
    return (Math.round((Math.atan2(x, -y) * 4) / Math.PI) + 8) % 8
  }
  // Aim against the resting center, even while the dial opens.
  const atPointer = (x, y) => {
    const dx = x - innerWidth / 2,
      dy = y - innerHeight / 2
    return Math.hypot(dx, dy) < wheel.offsetWidth * 0.175
      ? -1
      : (Math.round((Math.atan2(dx, -dy) * 4) / Math.PI) + 8) % 8
  }
  wheel.onpointermove = (e) => highlight(atPointer(e.clientX, e.clientY))
  const armed = { down: false }
  wheel.onpointerdown = (e) => {
    armed.down = true
    armed.x = e.clientX
    armed.y = e.clientY
  }
  wheel.onpointercancel = () => (armed.down = false)
  wheel.onpointerup = (e) => {
    if (!armed.down) return
    armed.down = false
    if (Math.hypot(armed.x - e.clientX, armed.y - e.clientY) < 12) return
    const i = atPointer(e.clientX, e.clientY)
    if (i >= 0 && !points[i].disabled) {
      // A drag beginning and ending on two different controls can synthesize a click on their parent.
      e.preventDefault()
      wheel.onclick = null
      click(actions[i][0])
    }
  }
  wheel.onpointerleave = () => {
    armed.down = false
    if (!wheel.contains(document.activeElement)) highlight(-1)
  }
  wheel.addEventListener('focusin', (e) => highlight(choose(e)))
  wheel.onclick = (e) => {
    if (e.target.closest('button')) return
    const i = choose(e)
    if (i < 0) click('close')
    else if (!points[i].disabled) click(actions[i][0])
  }
  return (key, event) => {
    if (key === 'aim') return highlight(atPointer(event.clientX, event.clientY))
    if (key === 'accept') {
      if (current >= 0 && !points[current].disabled) click(actions[current][0])
      else click('close')
      return
    }
    if (key === 'escape') return click('close')
    if (key.startsWith('arrow')) {
      const step = ['arrowleft', 'arrowup'].includes(key) ? -1 : 1
      let i = current === -1 ? (step === 1 ? -1 : 0) : current
      do {
        i = (i + 8 + step) % 8
      } while (points[i].disabled)
      highlight(i)
      points[i].focus()
      return
    }
    if (key === 'enter' || key === ' ') {
      const focused = points.indexOf(document.activeElement)
      if (focused >= 0) return click(actions[focused][0])
      if (current !== -1 && !points[current].disabled) click(actions[current][0])
      else if (current === -1) click('close')
      return
    }
    const index = actions.findIndex((a) => a[2] && a[2] === key.toUpperCase())
    if (index !== -1 && !points[index].disabled) click(actions[index][0])
  }
}

export function titleStage(id, save, btn) {
  const h = people[id]
  const entries = [
    ...(save
      ? [['continue', 'Continue', people[save.id].name + ' · ' + (ports[save.port]?.name ?? 'at sea')]]
      : []),
    ['atlas', save ? 'New voyage' : 'Set sail', 'Twelve ports and one small ship'],
  ]
  return `<div class="arrival">
 <header>${eyebrow('Indian Ocean &nbsp; / &nbsp; 1679')}<nav>${nightKey() + btn('help', 'Controls') + btn('settings', 'Settings')}</nav></header>
 <article><h1>Monsoon</h1>${divider}<p>Indian Ocean · 1679</p></article>
 <section class="cast">${eyebrow('0' + (id + 1) + ' / 03 &nbsp; &nbsp; ' + h.role)}
 <div>${btn('prev', 'Previous traveler')}<h2>${h.name}</h2>${btn('next', 'Next traveler')}</div>
 <i>${h.origin}</i><p>${h.story}</p><small>${h.perk}</small></section>
 <nav class="routes" aria-label="Voyages">${entries.map(([action, title, note], i) => button(action, arrow + '<span>' + title + (note ? '<small>' + note + '</small>' : '') + '</span>', i ? '' : 'first')).join('')}</nav>

 </div>`
}

// The choice of interface in Settings.
const block = (id, title, mark, caption, primary = false) =>
  `<button data-a="${id}" class="settingChoice${primary ? ' chosen' : ''}" aria-pressed="${primary}">${mark}<span><strong>${title}</strong><small>${caption}</small></span>${primary ? cut('check') : ''}</button>`
const helmMark =
  '<svg class="cut" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="13" r="8" opacity=".35"/><path d="M13 5a8 8 0 1 1-8 8M27 9h9M27 15h6"/><path d="M5 31h30" opacity=".35"/><path d="M5 31h19" stroke-width="4.4"/></svg>'
export function switcher(layout) {
  return `<div class="chooseLayout">${
    block('layout-helm', 'Helm', helmMark, 'Live instruments', layout === 'helm') +
    block('layout-windrose', 'Windrose', star, 'Compass menu', layout === 'windrose')
  }</div>`
}
export function tones(cfg) {
  return `<div class="toneOptions" role="group" aria-label="Windrose appearance">
 ${['light', 'dark'].map((t) => `<button data-a="tone-${t}" class="toneChoice" aria-pressed="${cfg.tone === t}">${eclipse}${t === 'light' ? 'Light' : 'Dark'}${cut('check')}</button>`).join('')}
 <label>Local map<input type="checkbox" data-field="localMap" ${cfg.localMap ? 'checked' : ''}></label>
 </div>`
}

const transit = [
  'atlas',
  'map',
  'bag',
  'settings',
  'help',
  'sources',
  'market',
  'orders',
  'trails',
  'caves',
  'passages',
  'crossing',
  'receipt',
]
const portrait = ['host', 'talk', 'kit', 'yard']
// `crest` is a heading with a face in it, where the page has a person to show.
export function page(k, name, sub, body, g, menu, close, crest = '') {
  const s = g.s
  const full = transit.includes(k)
  const canBrowse = !menu && !g.fight && ['map', 'bag', 'orders'].includes(k)
  const browse = canBrowse
    ? `<nav class="pageLinks">${['map', 'bag', 'orders']
        .filter((key) => !disabledAt(key, s, g))
        .map((key) => button(key, sign(key) + labelFor(key), key === k ? 'selected' : ''))
        .join('')}</nav>`
    : ''
  const pic = portrait.includes(k) || (k === 'market' && !!g.counter)
  const center = k === 'crossing'
  return `<section class="panel windPage ${pic ? 'scenePage' : center ? 'watchPage' : full ? 'fullPage' : 'minorPage'}" role="dialog" aria-label="${name}">
 <header class="pageCrown">${k === 'crossing' || k === 'rendezvous' ? '' : nightKey()}${browse}${close}</header>
 <div class="frontTitle">${crest || `${eyebrow(sub)}<h2>${name}</h2>`}${pic || center || crest ? '' : (horizon[s.port < 0 ? 3 : s.port] ?? horizon[3])}</div>
 <div class="leafBody">${body}</div></section>`
}

// Compass ticks remain mounted. Only the strip and the bearing index move.
const ribbons = Array.from(
  { length: 17 },
  (_, i) => `<span><b>${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i % 8]}</b></span>`,
).join('')
export function mountBridge(hud) {
  const root = document.createElement('div')
  root.className = 'windHUD'
  root.innerHTML = `<button class="openRose" type="button" data-a="pause" aria-label="Voyage menu (Tab)" title="Voyage menu (Tab)">${star}<span>Menu</span></button>
 <button class="bearingRail" type="button" data-a="map" aria-label="Open chart">
 <div class="tape"><div>${ribbons}</div></div><div class="indexPoint"></div><div class="vector"></div>
 <div class="course"><strong></strong> <em></em></div></button>
 <div class="landName"><strong></strong>
 <div class="landDetails"><button type="button" data-a="survey" title="Lookout (Z)" aria-label="Toggle lookout"></button><small></small>${cash(0)}</div></div>`
  hud.prepend(root)
  const q = (s) => root.querySelector(s)
  const title = q('.landName strong'),
    sun = q('.landName small'),
    coin = q('.landName .coinMark'),
    emblem = q('.landName button')
  const course = q('.course strong'),
    range = q('.course em'),
    line = q('.tape>div'),
    pointer = q('.vector')
  let last,
    prev = '',
    saved = '',
    tape,
    idx
  return (s, desc, d, offset, special) => {
    root.classList.toggle('plain', special)
    if (special) return
    const region = regionOf(s),
      port = s.port < 0 ? 3 : region,
      day = dayOf(s),
      key = [s.port, day, s.coins, region, s.country].join('/')
    if (key !== last) {
      title.textContent = s.country
        ? province(s.port).name
        : s.port < 0
          ? ports[region].sub.split(' · ')[0]
          : ports[region].name
      sun.textContent = 'Day ' + day
      coin.innerHTML = coins + ' ' + s.coins + ' silver'
      if (emblem.dataset.port !== String(port)) {
        emblem.innerHTML = horizon[port] ?? horizon[3]
        emblem.dataset.port = port
      }
      last = key
    }
    if (prev !== desc) {
      course.textContent = desc
      prev = desc
    }
    const n = Math.ceil(d)
    const value = s.skiff ? 'Home ' + n + ' m' : n + (n === 1 ? ' pace' : ' paces')
    if (saved !== value) {
      range.textContent = value
      saved = value
    }
    const yaw = wrap(s.yaw + (region === 1 ? Math.PI : 0))
    const shift = (-50 - (yaw * 400) / (Math.PI * 17)).toFixed(3)
    if (shift !== tape) {
      line.style.transform = 'translateX(' + shift + '%)'
      tape = shift
    }
    const x = Math.max(-1, Math.min(1, offset / (Math.PI * 0.375)))
    const at = (50 + 48 * x).toFixed(2)
    if (at !== idx) {
      pointer.style.left = at + '%'
      pointer.dataset.side = Math.abs(x) < 1 ? 'center' : x < 0 ? 'left' : 'right'
      idx = at
    }
  }
}

// Dialogue and examination share the same exchange state. No second set of offers.
import { actors, titleOf } from './factors.js'
import { pieceCut, pieceView, cargoCut } from './prints.js'
import { ready, inventory, quote, errand, reckon } from './exchange.js'
import { greeting, referral, remark } from './homes.js'
import { asset } from './assets.js'
import {
  bench,
  finding,
  label,
  measure,
  provenance,
  state,
  sworn,
  trials,
  trialsFor,
  unchecked,
  verdict,
} from './lots.js'
const esc = (v) =>
  String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const op = (action, label, cls = '') =>
  `<button type="button" class="${cls}" data-p="${action}">${label}</button>`
// Terms on the table, and what each side holds.
const act = (key, text, cls = '', icon = '') =>
  `<button type="button" data-p="${key}" class="${cls}">${icon ? cut(icon) : ''}${text}</button>`
const rubric = (t) => '<div class="rubric">' + t + '</div>'
const money = (n) => `<span class="money">${cut('silver')} ${n} <span>silver</span></span>`
const goodsArt = { bark: 'cinchona_bark', bezoar: 'bezoar_stone', cinnamon: 'cinnamon' }
const picture = (w, key) =>
  key === 'pearl'
    ? cargoCut(0)
    : w.stones[key]
      ? pieceCut(w.stones[key])
      : goodsArt[key]
        ? `<img loading="eager" alt="" src="${asset(goodsArt[key] + '_icon.webp')}">`
        : cut(key === 'silver' ? 'silver' : 'case')
function sides(w, k, n, c, label) {
  const goods = n ? [n + ' × ' + titleOf(k, w)] : []
  if (c > 0) goods.push(c + ' silver')
  return `<div class="side"><i>${picture(w, n ? k : 'silver')}</i><div>${rubric(label)}<strong>${goods.join(' + ')}</strong></div></div>`
}
function deal(s, p, w, canSpeak) {
  const o = p.offer
  if (!o) return ''
  const due = o.due === w.day ? 'today' : 'by day ' + o.due
  return `<section class="termsSlip">${rubric((o.signed ? 'Pledged' : o.posted ? 'Counter price' : 'Offer') + ' · ' + due)}
 <div class="swap">${sides(w, o.take, o.takeCount, -o.pay, 'You give')}${cut('right')}${sides(w, o.give, o.giveCount, o.pay, 'You receive')}</div>
 ${o.warrant ? '<p class="bondLine">Warranted sound. If warm water shows paste under the coats, the stone comes back to you and the silver goes back.</p>' : ''}
 <div class="paperActions">${ready(s, o) ? act('settle', 'Exchange now', 'main', 'stock') : '<small>Missing goods or silver</small>'}
 ${!o.signed && o.days ? act('promise', 'Pledge delivery') : ''}${!o.signed && canSpeak ? act('counter', 'Counter', 'textAction') : ''}
 ${act('decline', o.signed ? 'Break pledge' : 'Decline', 'textAction')}</div></section>`
}
function shelves(s, a, p, w, armed) {
  const mine = inventory(s, 'you'),
    stock = inventory(s, a.key)
  return `<div class="shelfTitle">${rubric(a.name + '’s purse')} ${money(p.cash)}</div>
 <section class="shelves">${Object.keys(p.need ? { ...mine, ...stock } : stock)
   .map((t) => {
     const buy = stock[t] && quote(s, a.key, t, true),
       sell = mine[t] && quote(s, a.key, t),
       bond = sell && quote(s, a.key, t, false, true)
     return `<div class="stockLine"><i>${picture(w, t)}</i><div><strong>${titleOf(t, w)}</strong><small>You × ${mine[t] || 0} &nbsp; ${a.name} × ${stock[t] || 0}${unchecked(w.stones[t], a.key) ? ' &nbsp; Priced as described' : ''}</small></div><div>${p.offer?.signed ? '' : (sell ? act('price-' + t, (bond ? 'As it is · ' : 'Sell · ') + sell.pay) + (bond ? act('bond-' + t, 'Warranted · ' + bond.pay) : '') : errand(s, a.key, t) ? act('send-' + t, armed === 'send-' + t ? 'Confirm' : 'Send to be sold', armed === 'send-' + t ? 'main' : '') : '') + (buy ? act('buy-' + t, 'Buy · ' + -buy.pay) : '')}</div></div>`
   })
   .join('')}</section>
 <div class="tomorrow">${act('day', 'Wait until tomorrow', 'textAction', 'right')}<small>Orders and prices may change.</small></div>`
}

const tabList = [
  ['talk', 'Speak'],
  ['inspect', 'Examine'],
  ['stock', 'Trade'],
  ['book', 'Record'],
]
// Helm's Examine page. The piece stands on the left. Beside it: what the
// trials so far come to, what the piece fetches at this counter, and each
// trial as a row that becomes its finding. `fresh` is the trial just made:
// its finding, the verdict and the price wait until the piece has shown it.
function assay(item, a, armed, cases, { tally, scene, trades }) {
  const mine = item.owner === 'you',
    v = verdict(item),
    fresh = scene?.fresh ? scene.trial : ''
  const late = fresh ? ' late' : ''
  const row = ({ key, done, barred }) => {
    const t = trials[key],
      on = armed === key
    // Water changes the weight, so the balance's line waits with it.
    return done
      ? `<div class="trial done${fresh === key || (fresh === 'steep' && key === 'weigh') ? ' late' : ''}">${cut(t.mark)}<p>${esc(finding(item, key))}</p></div>`
      : barred
        ? `<div class="trial barred">${cut(t.mark)}<p><b>${t.name}</b><small>For its owner to try.</small></p></div>`
        : op(
            key,
            `${cut(t.mark)}<span><b>${on ? 'Confirm: ' + t.name.toLowerCase() : t.name}</b><small>${t.tells}</small>${t.cost ? ` <em>${t.cost}</em>` : ''}</span>`,
            'trial' + (on ? ' main' : ''),
          )
  }
  const said = item.found.filter((k) => !trials[k]),
    name = label(item)
  // A name the trial has changed gives way to the new one when the answer shows.
  const title =
    fresh && scene.named !== name
      ? `<h3 class="late"><span class="was" aria-hidden="true">${scene.named}</span><span>${name}</span></h3>`
      : `<h3>${name}</h3>`
  const was = tally && scene?.was != null && scene.was !== tally.pay ? `<s>${scene.was}</s>` : ''
  const worth = !tally
    ? ''
    : `<div class="worth${late}"><span>${tally.deal ? a.name + (tally.deal === 'sell' ? ' offers' : ' asks') : 'Worth about'}</span><strong>${was}${tally.pay}<small>silver</small></strong>${tally.bond ? `<small>or ${tally.bond} warranted sound</small>` : ''}${tally.deal && trades ? op('stock', 'Trade ' + arrow) : ''}</div>`
  return `<section class="specimen assay"${scene?.wait ? ` style="--wait:${scene.wait}s"` : ''}>
 <div class="stand"><div class="proof${late}" data-tone="${v.tone}">${pieceView(item)}</div><small class="turnHint">Drag to turn · scroll or pinch to look closer</small>${cases}</div>
 <div class="reading"><header>${eyebrow(mine ? 'Your piece' : a.name + '’s piece')}${title}<i>${provenance(item)}</i></header>
 <div class="verdict${late}" data-tone="${v.tone}"><strong>${v.head}</strong><p>${esc(v.text)}</p></div>${worth}
 <div class="trialList" role="group" aria-label="Trials">${bench(item, mine).map(row).join('')}${said.map((k) => `<div class="trial done">${cut('inspect')}<p>${esc(finding(item, k))}</p></div>`).join('')}</div>
 <details class="bookLine"><summary>By the book</summary><p>${esc(measure(item))}</p></details></div></section>`
}
function specimen(item, a, armed, cases, helm) {
  if (!item) return '<p>Neither of you has a single piece to examine. Ask who holds one.</p>'
  if (helm) return assay(item, a, armed, cases, helm)
  const mine = item.owner === 'you'
  const tools = trialsFor(item).filter((k) => mine || !trials[k].own)
  return `<section class="specimen">
 <div>${eyebrow((mine ? 'Your piece' : a.name + '’s piece') + ' / ' + state(item))}<h3>${label(item)}</h3><i>${provenance(item)}</i>${sworn(item) ? `<p class="sworn">${esc(sworn(item))}</p>` : ''}${cases}</div>
 <div class="proof">${pieceView(item)}</div>
 <div class="notes">${eyebrow('Trials')}
 ${
   item.found.length
     ? item.found
         .slice()
         .reverse()
         .map(
           (k) => `<div class="finding">${cut(trials[k]?.mark ?? 'inspect')}${esc(finding(item, k))}</div>`,
         )
         .join('')
     : '<p>Nothing has been tried on it yet.</p>'
 }
 <div class="bookLine">${eyebrow('By the book')}<p>${esc(measure(item))}</p></div>
 <small>${a.name} sees each trial. Water and the hot iron cannot be undone.</small></div>
 <div class="instruments">${tools.map((key) => op(key, cut(trials[key].mark) + (armed === key ? 'Confirm' : trials[key].name), armed === key ? 'main' : item.found.includes(key) ? 'tested' : '')).join('')}</div></section>`
}
export function exchangeStage({
  s,
  w,
  p,
  a,
  source,
  mode,
  trades,
  focus,
  active,
  busy,
  blade,
  message,
  status,
  compose,
  record,
  helm,
  scene,
}) {
  const item = w.stones[focus],
    last = p.history.at(-1),
    news = p.heard.at(-1)
  const lead =
    a.line && !news
      ? '“' + a.line + '”'
      : news
        ? actors[news.from].name + ' has sent ' + a.name + ' word about ' + titleOf(news.subject, w) + '.'
        : p.need
          ? a.name + ' wants ' + titleOf(p.need) + ' by day ' + p.deadline + '.'
          : 'Rare goods are not ' + a.name + '’s trade.'
  const cases =
    active.length > 1
      ? `<div class="caseChoice">${active.map((k) => op('lot-' + k, label(w.stones[k]) + (w.stones[k].owner === 'you' ? ' · yours' : ' · ' + a.name + '’s'), k === focus ? 'on' : '')).join('')}</div>`
      : ''
  const other =
    source === 'factor'
      ? 'Local chart'
      : source === 'host'
        ? 'Back to the house'
        : source === 'market'
          ? 'Market'
          : 'Other business'
  const offer = deal(s, p, w, status.enabled)
  const openingText = helm
    ? `<div class="openingText"><p>“${greeting(s, a)}”</p>${news ? `<small>${lead}</small>` : ''}
 <div class="freight bills">${source === 'factor' ? referral(s, a) : ''}${remark(a)}</div></div>`
    : `<div class="openingText">${eyebrow(a.line ? a.place : 'At the counter')}<p>${lead}</p>
 <small>${a.line && p.need ? 'Wanted by day ' + p.deadline + ' · ' + titleOf(p.need) + ' &nbsp; / &nbsp; ' : ''}Knows ${p.links.map((k) => actors[k].name).join(' and ')}</small></div>`
  const talk =
    mode !== 'talk'
      ? ''
      : `<div class="talkGrid"><div class="conversation">
 ${last?.reply ? `<div class="lastWord"><details><summary>Your words</summary><i>${esc(last.player)}</i></details><blockquote>“${esc(last.reply)}”</blockquote></div>` : openingText}
 </div><div class="pen">
 ${offer || (item ? op('inspect', pieceCut(item) + '<span>' + label(item) + ' · ' + (helm ? verdict(item).head.toLowerCase() : state(item)) + '</span>' + arrow, 'relic') : '')}
 ${compose()}</div></div>`
  const stock =
    mode !== 'stock'
      ? ''
      : `<div class="supplyGrid"><div><h3>Goods</h3>${shelves(s, a, p, w, blade)}</div>
 <div>${offer || (horizon[a.port] ?? horizon[3]) + (p.need ? eyebrow('Wanted by day ' + p.deadline) + '<h3>' + titleOf(p.need) + '</h3><p>Ask for different terms or pledge delivery in conversation.</p>' + op('talk', 'Make an offer ' + arrow, 'main') : '<p>Rare goods are not ' + a.name + '’s trade. This one piece is for sale.</p>')}</div></div>`
  const body =
    mode === 'talk'
      ? talk
      : mode === 'inspect'
        ? specimen(item, a, blade, cases, helm && { tally: reckon(s, a.key, focus), scene, trades })
        : mode === 'stock'
          ? stock
          : `<div class="contactBook"><div>${horizon[a.port] ?? horizon[3]}<h3>Port map</h3>${op('journal', 'Everyone in the port ' + arrow)}</div><div>${record()}</div></div>`
  return `<section class="panel counter stage" role="dialog" aria-label="Private trade with ${esc(a.name)}" data-leaf="${mode}" aria-busy="${busy}">
 <header class="stageHead">${op('leave', cut('back') + ' Leave')}${eyebrow(ports[s.port].name + ' · ' + a.place + ' · Day ' + w.day)}${cash(s.coins)}${nightKey()}
 <button title="Settings" aria-label="Settings" data-p="settings">${sign('settings')}</button></header>
 <div class="speaker">${eyebrow(a.craft)}<h2>${a.name}</h2></div>
 <div class="scroll" tabindex="0">${body}</div>
 <div class="counterNotice" role="status">${esc(message)}</div>
 <nav class="tabs" aria-label="Actions">${tabList
   .filter(([key]) => key !== 'stock' || trades)
   .map(
     ([key, label], i) =>
       `<button data-p="${key}" aria-pressed="${key === mode}" aria-keyshortcuts="${i + 1}"><kbd>${i + 1}</kbd> ${label}</button>`,
   )
   .join('')}
 ${other ? op('normal', other + arrow, 'otherWork') : ''}${mode !== 'book' ? op('journal', cut('book') + ' Port map', 'houseLink') : ''}</nav></section>`
}
