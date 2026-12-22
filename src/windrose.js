import { province } from './neighbours.js'
import { allPorts as ports } from './coasts.js'
import { face, star, coins, horizon, sign, eclipse, arrow, divider } from './windArt.js'
import { people, wrap } from './world.js'
import { regionOf } from './coasts.js'
import { cut } from './prints.js'
import { dayOf } from './factors.js'

export const windActive = () => document.body.dataset.layout === 'windrose'
const button = (key, label, cls = '') =>
  `<button type="button" class="${cls}" data-a="${key}">${label}</button>`
const eyebrow = (str) => `<small class="legend">${str}</small>`
const place = (s) => (s.port < 0 ? 'At sea' : ports[s.port].name)
const cash = (n) => `<span class="coinMark">${coins} ${n} silver</span>`
const nightKey = () =>
  `<button class="tideKey" type="button" data-a="flip-tone" aria-label="Switch light and dark modes" title="Switch light and dark modes">${eclipse}</button>`
const actions = [
  ['map', 'Chart', 'M', 'Choose a destination'],
  ['survey', 'Lookout', 'Z', 'See the coast from above'],
  ['bag', 'Cargo', 'B', 'Inspect your cabinet and hold'],
  ['kit', 'Outfit', 'G', 'Change clothes and equipment'],
  ['orders', 'Ship', 'V', 'Sails, provisions and charters'],
  ['journal', 'Houses', 'J', 'Find a person or a trade'],
  ['help', 'Controls', 'H', 'Movement and field guide'],
  ['settings', 'Settings', '', 'Display, sound and interface'],
]
const round = (v) => Number(v.toFixed(3))
const labelFor = (key) => actions.find((a) => a[0] === key)?.[1]
const disabledAt = (key, s, g) =>
  (key === 'orders' && !!(g.motion || g.reel || s.trial || s.room || s.below)) ||
  (key === 'survey' && !!(s.room || s.below))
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
  <nav class="rimFoot">${button('title', excursion ? 'End outing' : 'Save & title')}${s.botica ? button('new-ledger', 'Start a fresh trade') : ''}</nav>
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

export function titleStage(id, save, btn, ongoing) {
  const h = people[id]
  const entries = [
    ...(save
      ? [
          [
            'continue',
            'Continue',
            people[save.id].name + (save.openVoyage ? ' · ' + (ports[save.port]?.name ?? 'at sea') : ''),
          ],
        ]
      : []),
    ['atlas', save ? 'New captain' : 'Set sail', 'Twelve ports, a boat and a name to make'],
  ]
  // The shorter games stay close by without competing with the voyage.
  const shorter = [
    ['new', 'Original story'],
    ['trader', 'Merchant voyage'],
    ['botica', ongoing ? 'Resume private trade' : 'Private trade'],
    ['trails', 'Explore'],
    ['regatta', 'Sailing'],
    ['caves', 'Expeditions'],
    ['bandits', 'Bandit road'],
    ...(save ? [] : [['visit', 'Diving']]),
  ]
  return `<div class="arrival">
 <header>${eyebrow('Indian Ocean &nbsp; / &nbsp; 1679')}<nav>${nightKey() + btn('help', 'Controls') + btn('settings', 'Settings')}</nav></header>
 <article><h1>Monsoon</h1>${divider}<p>Indian Ocean · 1679</p></article>
 <section class="cast">${eyebrow('0' + (id + 1) + ' / 03 &nbsp; &nbsp; ' + h.role)}
 <div>${btn('prev', 'Previous traveler')}<h2>${h.name}</h2>${btn('next', 'Next traveler')}</div>
 <i>${h.origin}</i><p>${h.story}</p><small>${h.perk}</small></section>
 <nav class="routes" aria-label="Voyages">${entries.map(([action, title, note], i) => button(action, arrow + '<span>' + title + (note ? '<small>' + note + '</small>' : '') + '</span>', i ? '' : 'first')).join('')}</nav>
 <footer>${eyebrow('Shorter games') + shorter.map(([action, title]) => button(action, title)).join('')}</footer>
 </div>`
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
  'journal',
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
const portrait = ['host', 'wages', 'delivered', 'line', 'talk', 'kit', 'yard']
export function page(k, name, sub, body, g, menu, close) {
  const s = g.s
  const full = transit.includes(k)
  const canBrowse =
    !menu && !s.below && !g.dive && !g.fight && !g.kites && ['map', 'journal', 'bag', 'orders'].includes(k)
  const browse = canBrowse
    ? `<nav class="pageLinks">${['map', 'journal', 'bag', 'orders']
        .filter((key) => !disabledAt(key, s, g))
        .map((key) => button(key, sign(key) + labelFor(key), key === k ? 'selected' : ''))
        .join('')}</nav>`
    : ''
  const pic = portrait.includes(k) || (k === 'market' && !!g.counter) || (k === 'quay' && !!g.desk)
  const center = k === 'crossing'
  return `<section class="panel windPage ${pic ? 'scenePage' : center ? 'watchPage' : full ? 'fullPage' : 'minorPage'}" role="dialog" aria-label="${name}">
 <header class="pageCrown">${k === 'crossing' || k === 'rendezvous' ? '' : nightKey()}${browse}${close}</header>
 <div class="frontTitle">${eyebrow(sub)}<h2>${name}</h2>${pic || center ? '' : (horizon[s.port < 0 ? 3 : s.port] ?? horizon[3])}</div>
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
    const value = s.skiff ? 'Home ' + Math.ceil(d) + ' m' : Math.ceil(d) + ' paces'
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
import { pieceCut, pieceView } from './prints.js'
import { deal, shelves } from './calico.js'
import { finding, label, measure, provenance, state, sworn, trials, trialsFor } from './lots.js'
const esc = (v) =>
  String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const op = (action, label, cls = '') =>
  `<button type="button" class="${cls}" data-p="${action}">${label}</button>`
const tabList = [
  ['talk', 'Speak'],
  ['inspect', 'Examine'],
  ['stock', 'Trade'],
  ['book', 'Record'],
]
function specimen(item, a, armed, cases, scene) {
  if (!item) return '<p>Neither of you has a single piece to examine. Ask who holds one.</p>'
  const mine = item.owner === 'you'
  const tools = trialsFor(item).filter((k) => mine || !trials[k].own)
  return `<section class="specimen">
 <div>${eyebrow((mine ? 'Your piece' : a.name + '’s piece') + ' / ' + state(item))}<h3>${label(item)}</h3><i>${provenance(item)}</i>${sworn(item) ? `<p class="sworn">${esc(sworn(item))}</p>` : ''}${cases}</div>
 <div class="proof">${pieceView(item, scene)}</div>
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
  focus,
  active,
  busy,
  blade,
  scene,
  message,
  status,
  compose,
  record,
}) {
  const item = w.stones[focus],
    last = p.history.at(-1),
    news = p.heard.at(-1)
  const opening = s.botica && !w.turn && w.day === 1 && a.key === '1-0' && item?.owner === 'you'
  const lead =
    a.line && !news
      ? '“' + a.line + '”'
      : news
        ? actors[news.from].name + ' has sent ' + a.name + ' word about ' + titleOf(news.subject, w) + '.'
        : opening
          ? 'A dealer sold you this as a ' +
            label(item).toLowerCase() +
            '. Find out what it is before you sell it on.'
          : a.name + ' wants ' + titleOf(p.need) + ' by day ' + p.deadline + '.'
  const cases =
    active.length > 1
      ? `<div class="caseChoice">${active.map((k) => op('lot-' + k, label(w.stones[k]) + (w.stones[k].owner === 'you' ? ' · yours' : ' · ' + a.name + '’s'), k === focus ? 'on' : '')).join('')}</div>`
      : ''
  const other =
    source === 'factor'
      ? 'Local chart'
      : source === 'host'
        ? 'Household work'
        : source === 'market'
          ? 'Market'
          : s.botica
            ? ''
            : 'Other business'
  const offer = deal(s, p, w, status.enabled)
  const openingText = `<div class="openingText">${eyebrow(a.line ? a.place : 'At the counter')}<p>${lead}</p>
 <small>${opening || a.line ? 'Wanted by day ' + p.deadline + ' · ' + titleOf(p.need) + ' &nbsp; / &nbsp; ' : ''}Knows ${p.links.map((k) => actors[k].name).join(' and ')}</small></div>`
  const talk =
    mode !== 'talk'
      ? ''
      : `<div class="talkGrid"><div class="conversation">
 ${last?.reply ? `<div class="lastWord"><details><summary>Your words</summary><i>${esc(last.player)}</i></details><blockquote>“${esc(last.reply)}”</blockquote></div>` : openingText}
 </div><div class="pen">
 ${offer || (item ? op('inspect', pieceCut(item) + '<span>' + label(item) + ' · ' + state(item) + '</span>' + arrow, 'relic') : '')}
 ${compose()}</div></div>`
  const stock =
    mode !== 'stock'
      ? ''
      : `<div class="supplyGrid"><div><h3>Goods</h3>${shelves(s, a, p, w, blade)}</div>
 <div>${offer || (horizon[a.port] ?? horizon[3]) + eyebrow('Wanted by day ' + p.deadline) + '<h3>' + titleOf(p.need) + '</h3><p>Ask for different terms or pledge delivery in conversation.</p>' + op('talk', 'Make an offer ' + arrow, 'main')}</div></div>`
  const body =
    mode === 'talk'
      ? talk
      : mode === 'inspect'
        ? specimen(item, a, blade, cases, scene)
        : mode === 'stock'
          ? stock
          : `<div class="contactBook"><div>${horizon[a.port] ?? horizon[3]}<h3>House book</h3>${op('journal', 'All households ' + arrow)}</div><div>${record()}</div></div>`
  return `<section class="panel counter stage" role="dialog" aria-label="Private trade with ${esc(a.name)}" data-leaf="${mode}" aria-busy="${busy}">
 <header class="stageHead">${op('leave', cut('back') + ' Leave')}${eyebrow(ports[s.port].name + ' · ' + a.place + ' · Day ' + w.day)}${cash(s.coins)}${nightKey()}
 <button title="Settings" aria-label="Settings" data-p="settings">${sign('settings')}</button></header>
 <div class="speaker">${eyebrow(a.craft)}<h2>${a.name}</h2></div>
 <div class="scroll" tabindex="0">${body}</div>
 <div class="counterNotice" role="status">${esc(message)}</div>
 <nav class="tabs" aria-label="Actions">${tabList.map(([key, label], i) => `<button data-p="${key}" aria-pressed="${key === mode}" aria-keyshortcuts="${i + 1}"><kbd>${i + 1}</kbd> ${label}</button>`).join('')}
 ${other ? op('normal', other + arrow, 'otherWork') : ''}${mode !== 'book' ? op('journal', cut('book') + ' House book', 'houseLink') : ''}</nav></section>`
}
