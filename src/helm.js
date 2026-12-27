import { tiesLine } from './affiliations.js'
// Helm, the interface the game opens in. Windrose stays underneath: the body
// keeps data-layout='windrose' and gains data-hud='helm'. This file adds the
// title screen, the sea instruments and the feedback layer.
import { windAngle, wrap } from './world.js'
import { reading } from './squalls.js'
import { swell, capacity } from './passage.js'
import { portScene } from './portScenes.js'
import { heap, purse } from './silver.js'
import { regionOf, allPorts as ports } from './coasts.js'
import { people } from './world.js'
import { toolLine } from './tools.js'
import { face } from './portraits.js'
import { abilities } from './character.js'
import { cut } from './prints.js'
import { button } from './parts.js'
import { nightKey } from './parts.js'

export const helmActive = () => document.body.dataset.hud === 'helm'
const lively = () => document.body.dataset.fx !== 'calm' && !still.matches
const still = matchMedia('(prefers-reduced-motion: reduce)')

const choices = {
  gauge: ['dials', 'bars'],
  face: ['signal', 'rutter', 'almanac'],
  feedback: ['lively', 'calm'],
}
const chosen = (cfg, key) => (choices[key].includes(cfg[key]) ? cfg[key] : choices[key][0])

// Called from apply(). Sets or clears the attributes the stylesheet reads.
export function dressHelm(cfg) {
  const d = document.body.dataset
  if (cfg.layout !== 'helm') {
    for (const key of ['hud', 'gauge', 'face', 'fx']) delete d[key]
    return
  }
  d.hud = 'helm'
  d.gauge = chosen(cfg, 'gauge')
  d.face = chosen(cfg, 'face')
  d.fx = chosen(cfg, 'feedback')
}

// Handles a settings click such as helm-gauge-bars. True when it changed something.
export function helmSet(cfg, action) {
  const [, key, value] = action.split('-')
  if (!choices[key]?.includes(value)) return false
  cfg[key] = value
  dressHelm(cfg)
  for (const b of document.querySelectorAll(`[data-a^="helm-${key}-"]`))
    b.setAttribute('aria-pressed', String(b.dataset.a === action))
  return true
}

// The title: the harbour in daylight, who to play, and one way to begin.
export function helmTitle(id, save, btn) {
  const h = people[id]
  const cast = people
    .map(
      (p, i) =>
        `<button type="button" data-a="hero-${i}" aria-pressed="${i === id}" aria-label="Play as ${p.name}" title="${p.name}">${face({ hero: i })}</button>`,
    )
    .join('')
  const go = (action, label, main) =>
    `<button type="button" data-a="${action}" class="${main ? 'main' : ''}">${label}${main ? cut('right') : ''}</button>`
  return `<div class="hxTitle">
 <nav class="hxTop">${nightKey() + btn('help', 'Controls') + btn('settings', 'Settings')}</nav>
 <header><h1>Monsoon</h1><p>Indian Ocean Trade</p></header>
 <section class="hxPlay"><div class="hxCast" role="group" aria-label="Choose who to play">${cast}</div>
 <div class="hxWho"><h2>${h.name}</h2><small>${h.origin}</small><span class="startTie">${tiesLine({ id })}</span><p>${h.story}</p><p class="hxGift">${cut('light')}${h.perk}</p>${toolLine(id)}${abilities(id)}</div>
 <nav class="hxGo" aria-label="Voyages">${
   save
     ? go('continue', 'Continue', true) +
       go('atlas', 'New voyage') +
       `<small>${people[save.id].name} · ${save.wild?.name ?? ports[save.port]?.name ?? 'at sea'}</small>`
     : go('atlas', 'Set sail', true)
 }</nav></section></div>`
}

// The heading of a page about one person: their face, what you have to spend,
// and the way into conversation.
export const crest = (person, name, line, silver, link) =>
  `<div class="hxCrest">${face(person)}<div><h2>${name}</h2><p>${line.replace(/ · .*/, '<span class="where">$&</span>')}</p></div>${purse(silver)}${link && button('parley', link.includes('Settle') ? 'Settle' : 'Talk')}</div>`

const glyphs = {
  water:
    '<path d="M11 2.5c3.3 4.2 5.4 7.2 5.4 10.1a5.4 5.4 0 0 1-10.8 0c0-2.9 2.1-5.9 5.4-10.1z"/><path d="M8.5 13.4a2.7 2.7 0 0 0 1.9 2.3"/>',
  food: '<path d="M3.5 10.5h15a7.5 7.5 0 0 1-15 0z"/><path d="M8.5 19h5M6.5 10.5c.5-2.6 2.2-4 4.5-4s4 1.4 4.5 4M9.5 3.5v1.2M12.5 3v1.5"/>',
  hull: '<path d="M2.5 12.5h17c-.8 3.5-3.4 5.8-8.5 5.8s-7.7-2.3-8.5-5.8z"/><path d="M11 12.5V3l5 6.5h-5M6 15.3h10"/>',
}
const tips = {
  water: 'Water · reef in rain to refill',
  food: 'Food · restock in port',
  hull: 'Hull · repair in any port',
}
const keys = ['water', 'food', 'hull']
const storesMarkup = (live) =>
  '<div class="hxStores">' +
  keys
    .map(
      (
        k,
      ) => `<button class="hxGauge" type="button" data-k="${k}" data-level="ok" ${live ? `data-a="ship" data-tip="${tips[k]}"` : 'tabindex="-1"'}>
 <svg class="hxRing" viewBox="0 0 48 48" aria-hidden="true"><circle class="hxBack" cx="24" cy="24" r="23"/><circle class="hxTrack" cx="24" cy="24" r="20"/><circle class="hxGhost" cx="24" cy="24" r="20" pathLength="100"/><circle class="hxLevel" cx="24" cy="24" r="20" pathLength="100"/><circle class="hxTicks" cx="24" cy="24" r="20" pathLength="100"/></svg>
 <svg class="hxGlyph" viewBox="0 0 22 22" aria-hidden="true">${glyphs[k]}</svg>
 <span class="hxBar" aria-hidden="true"><i class="hxGhost"></i><i class="hxFill"><i></i></i><i class="hxTicks"></i><i class="hxDelta"></i></span>
 <b><small>Low</small><span>0</span></b></button>`,
    )
    .join('') +
  '</div>'

const replay = (el, cls) => {
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
}
function roll(el, from, to, write = (n) => (el.textContent = n)) {
  const t0 = performance.now(),
    ms = still.matches ? 1 : 620,
    id = (el._roll = (el._roll || 0) + 1)
  const tick = (t) => {
    if (el._roll !== id) return
    const p = Math.min(1, (t - t0) / ms)
    write(Math.round(from + (to - from) * (1 - (1 - p) ** 3)))
    if (p < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

// One store gauge. Drives the ring and the bar from the same numbers, so the
// two styles can be switched while the game runs. Returns the jump it showed.
function gauge(el) {
  const level = el.querySelector('.hxLevel'),
    ghost = el.querySelector('.hxRing .hxGhost'),
    num = el.querySelector('b span'),
    delta = el.querySelector('.hxDelta'),
    name = el.dataset.k
  let shown = null,
    part = null,
    trail,
    tag
  return (value, pct, quiet = false) => {
    const v = Math.max(0, Math.ceil(value)),
      p = Math.round(Math.max(0, Math.min(100, pct)) * 2) / 2
    if (v === shown && p === part) return 0
    const jump = shown == null || quiet ? 0 : v - shown,
      before = part ?? p
    shown = v
    part = p
    el.dataset.level = p < 25 ? 'crit' : p < 50 ? 'low' : 'ok'
    el.setAttribute('aria-label', name + ' ' + v + (p < 25 ? ', low' : ''))
    el.style.setProperty('--v', p)
    level.style.strokeDasharray = p + ' 100'
    if (jump <= -3) {
      // The old level stays behind in red for a moment, then drains.
      el.classList.remove('trail')
      el.style.setProperty('--g', before)
      void el.offsetWidth
      el.classList.add('trail')
      el.style.setProperty('--g', p)
      clearTimeout(trail)
      trail = setTimeout(() => el.classList.remove('trail'), 1100)
      ghost.style.strokeDasharray = before + ' 100'
      ghost.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0 }], { duration: 900 })
      replay(el, 'hit')
    } else if (!el.classList.contains('trail')) el.style.setProperty('--g', p)
    if (jump >= 3) replay(el, 'gain')
    if (Math.abs(jump) >= 3) {
      delta.textContent = (jump > 0 ? '+' : '−') + Math.abs(jump)
      delta.classList.toggle('up', jump > 0)
      replay(el, 'delta')
      clearTimeout(tag)
      tag = setTimeout(() => el.classList.remove('delta'), 1500)
      roll(num, v - jump, v)
    } else {
      num._roll = 0
      num.textContent = v
    }
    return jump
  }
}

// The crest meter's curve, sampled by length so the pin and the green zone agree.
const curve = (() => {
  const segs = [
    [
      [4, 21],
      [52, 21],
      [84, 21],
      [116, 15],
    ],
    [
      [116, 15],
      [148, 9],
      [176, 5],
      [206, 5],
    ],
  ]
  const pts = []
  for (const [a, b, c, d] of segs)
    for (let i = 0; i <= 100; i++) {
      const t = i / 100,
        u = 1 - t
      pts.push(
        [0, 1].map((n) => u * u * u * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * c[n] + t * t * t * d[n]),
      )
    }
  const run = [0]
  for (let i = 1; i < pts.length; i++)
    run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = run.at(-1)
  return (p) => {
    const want = Math.max(0, Math.min(1, p)) * total
    let i = 1
    while (i < run.length - 1 && run[i] < want) i++
    const k = (want - run[i - 1]) / (run[i] - run[i - 1] || 1)
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]
  }
})()
const path = 'M4 21 C 52 21 84 21 116 15 S 176 5 206 5'

const star = (n, inner) =>
  'polygon(' +
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : 50,
      a = (i * Math.PI) / n
    return (50 + r * Math.sin(a)).toFixed(1) + '% ' + (50 - r * Math.cos(a)).toFixed(1) + '%'
  }).join(',') +
  ')'
const tick = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>'

// Short notices that read better as a stamped callout than as a line of text.
// Each returns [word, caption, level] or nothing.
const calls = [
  [/^Caught the crest ×(\d+)/, (m) => ['Crest ×' + m[1], +m[1] > 1 ? 'faster recharge' : 'caught it', +m[1]]],
  [
    /^Running before the squall · (\d+) s/,
    (m) => ['Squall run', m[1] + ' s before the gust', Math.min(5, 1 + Math.floor(m[1] / 3))],
  ],
  [/^Roof run ×(\d+)/, (m) => ['Roof run ×' + m[1], '', Math.min(5, +m[1])]],
  [/^Clean landing\b/, () => ['Clean landing', 'quick stride', 1]],
]
const lowText = {
  water: 'Water is low · reef in rain or make port',
  food: 'Food is low · make port',
  hull: 'Hull is failing · reef in squalls, repair in port',
}
const trimNames = ['Full sail', 'Reefed', 'Pressing']

export function helmOptions(cfg) {
  const seg = (key, list) =>
    `<div class="hxSeg" role="group">${list
      .map(
        ([v, label, note]) =>
          `<button type="button" data-a="helm-${key}-${v}" aria-pressed="${chosen(cfg, key) === v}" title="${note}">${label}</button>`,
      )
      .join('')}</div>`
  return `<div class="hxOptions" role="group" aria-label="Helm instruments">
 <div class="hxRow"><span>Gauges</span>${seg('gauge', [
   ['dials', 'Dials', 'A ring for each store'],
   ['bars', 'Bars', 'Bright moving fills'],
 ])}</div>
 <div class="hxRow"><span>Feedback</span>${seg('feedback', [
   ['lively', 'Lively', 'Callout seals, flying chips and stamped cards'],
   ['calm', 'Calm', 'Notices only'],
 ])}</div>
 <div class="hxRow wide"><span>Typeface</span>${seg('face', [
   ['signal', 'Signal', 'Clear and sturdy'],
   ['rutter', 'Rutter', 'Garamond titles, narrow capitals'],
   ['almanac', 'Almanac', 'Bodoni, as in Windrose'],
 ])}</div>
 <div class="hxDemo" aria-hidden="true"><small>Preview</small><div class="hxShelf">${storesMarkup(false)}<div class="hxRule"></div><div class="hxWay"><div class="hxKnots"><strong>7</strong><small>kn</small></div><span>Full sail</span></div></div></div>
 </div>`
}
// The settings preview runs through a short loop so each state can be seen.
const demoSteps = [
  [86, 64, 78],
  [86, 64, 52],
  [22, 60, 52],
  [22, 60, 52],
  [96, 71, 52],
  [96, 71, 90],
]
const demos = new WeakMap()
function demo() {
  const el = document.querySelector('.hxDemo')
  if (!el || !helmActive()) return
  let d = demos.get(el)
  if (!d) {
    d = { set: [...el.querySelectorAll('.hxGauge')].map(gauge), step: 0 }
    demos.set(el, d)
    d.set.forEach((put, i) => put(demoSteps[0][i], demoSteps[0][i], true))
    return
  }
  d.step = (d.step + 1) % demoSteps.length
  d.set.forEach((put, i) => put(demoSteps[d.step][i], demoSteps[d.step][i]))
}
setInterval(demo, 1500)

// The card that names a place on arrival. Astrolabe uses it too.
export function landCard(area, s, root) {
  const name = area.firstChild?.nodeType === 3 ? area.firstChild.nodeValue.trim() : '',
    sub = area.querySelector('.small')?.textContent.trim() || '',
    day = 'Day ' + (1 + Math.floor(s.ship.day))
  if (!name) return
  for (const old of root.querySelectorAll('.hxLand')) old.remove()
  const el = document.createElement('div'),
    legend = document.createElement('small'),
    title = document.createElement('strong'),
    rules = document.createElement('div')
  el.className = 'hxLand'
  legend.textContent = sub ? sub + ' · ' + day : day
  title.textContent = name
  rules.className = 'rules'
  rules.innerHTML = '<i></i>' + (s.wild ? '' : portScene(s.port < 0 ? -1 : regionOf(s))) + '<i></i>'
  el.append(legend, title, rules)
  root.append(el)
  return el
}

export function mountHelm(hud) {
  const root = document.createElement('div')
  root.className = 'helmHUD'
  root.innerHTML = `<div class="hxHurt"></div>
 <div class="hxSea" hidden>
 <div class="hxShelf">${storesMarkup(true)}<div class="hxRule"></div>
 <div class="hxWay"><div class="hxKnots"><strong>0</strong><small>kn</small><span class="hxLift">gust</span></div>
 <button class="hxTrim" type="button" data-a="hx:trim" aria-label="Change sail trim (F)" title="Change sail trim (F)"><kbd>F</kbd><span>Full sail</span><i class="hxReefs"><i></i><i></i><i></i></i></button>
 </div></div>
<div class="hxWeather"><p class="hxSquall" hidden></p>
 <div class="hxVane"><span class="hxDial"><span><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17V3M5 8l5-5 5 5"/></svg></span></span><i class="hxCloud" hidden></i><div><strong></strong><small></small></div></div>
 
 <button class="hxSwell" type="button" data-a="hx:gust" data-s="wait" aria-label="Gust (Space)">
 <kbd>Space</kbd><svg viewBox="0 0 210 26" aria-hidden="true"><path class="sea" d="${path}"/><path class="zone" pathLength="100" d="${path}"/><path class="wake" d=""/><path class="pin" d="M0 -6 L5 0 L0 6 L-5 0Z"/></svg>
 <strong>Gust</strong><span class="hxChain"></span></button></div>
 </div>
 <div class="hxNotices" role="status" aria-live="polite"></div><div class="hxSplats"></div>`
  hud.append(root)
  const q = (sel) => root.querySelector(sel)
  const sea = q('.hxSea'),
    hurt = q('.hxHurt'),
    splats = q('.hxSplats'),
    notices = q('.hxNotices')
  const stores = Object.fromEntries(
    keys.map((k) => {
      const el = q(`.hxGauge[data-k=${k}]`)
      return [k, { el, put: gauge(el), last: null, rate: 0, flow: '', low: false }]
    }),
  )
  const knots = q('.hxKnots strong'),
    lift = q('.hxLift'),
    trimName = q('.hxTrim span'),
    reefs = [...root.querySelectorAll('.hxReefs i')]
  const meter = q('.hxSwell'),
    pin = q('.hxSwell .pin'),
    wake = q('.hxSwell .wake'),
    word = q('.hxSwell strong'),
    chainMark = q('.hxChain'),
    cap = q('.hxSwell kbd')
  const vane = q('.hxVane'),
    needle = q('.hxDial svg'),
    vaneHead = q('.hxVane strong'),
    vaneNote = q('.hxVane small'),
    vaneCell = q('.hxSquall'),
    cloud = q('.hxCloud')
  const rail = () => hud.querySelector('.windHUD')
  const wallet = () => hud.querySelector('.landName .coinMark')
  const seen = (el) =>
    !!el && (el.checkVisibility?.({ visibilityProperty: true }) ?? el.offsetParent !== null)
  const centre = (el) => {
    const r = el.getBoundingClientRect(),
      o = root.getBoundingClientRect()
    return [r.x + r.width / 2 - o.x, r.y + r.height / 2 - o.y]
  }

  let landing = null,
    called = false,
    clock = 0,
    lastT = 0,
    lastGame = null,
    lastS = null,
    fresh = true
  let mode = -1,
    kn = -1,
    chain = 0,
    cool = 0,
    coolMax = 1,
    state = '',
    label = '',
    head = '',
    note = '',
    cell = '',
    turn = ''
  // silver: the game's count. aloft: silver still flying toward the counter.
  let silver = null,
    aloft = 0,
    rolling = 0,
    day = null

  // ── Feedback ───────────────────────────────────────────────────────────
  function callout(text, caption, { level = 1, quiet = false } = {}) {
    for (const old of splats.querySelectorAll('.hxSplat')) old.remove()
    const el = document.createElement('div'),
      d = quiet ? 104 : 132 + Math.min(level, 5) * 9,
      rays = quiet ? 0 : 6 + level * 2
    el.className = 'hxSplat' + (quiet ? ' quiet' : '')
    const [name, count] = text.split('×')
    el.style.cssText = `--d:${d}px;--life:${quiet ? 0.7 : 1.15}s;--fit:${Math.min(0.2, 1.8 / text.length).toFixed(3)};rotate:${quiet ? 0 : (Math.random() * 8 - 4).toFixed(1)}deg`
    const seal = document.createElement('i')
    seal.className = 'seal'
    seal.style.clipPath = star(quiet ? 12 : 10 + level * 2, quiet ? 45 : 41)
    el.append(seal)
    for (let i = 0; i < rays; i++) {
      const ray = document.createElement('i')
      ray.className = 'ray'
      ray.style.setProperty('--a', (360 / rays) * i + 9 + 'deg')
      el.append(ray)
    }
    const box = document.createElement('div'),
      strong = document.createElement('strong')
    box.className = 'word'
    strong.textContent = name
    if (count) {
      const em = document.createElement('em')
      em.textContent = '×' + count
      strong.append(em)
    }
    box.append(strong)
    if (caption) {
      const small = document.createElement('small')
      small.textContent = caption
      box.append(small)
    }
    el.append(box)
    splats.append(el)
    setTimeout(() => el.remove(), quiet ? 1100 : 1600)
  }
  const queue = []
  function ribbon(text, warn = false, who = '') {
    const whole = who + text
    for (const old of notices.children)
      if (old.textContent === whole && !old.classList.contains('out')) return
    if (notices.children.length >= 2) {
      if (queue.length < 3 && !queue.some((item) => item[0] === text)) queue.push([text, warn, who])
      return
    }
    const el = document.createElement('div'),
      life = Math.min(6, Math.max(2.6, text.length * 0.07))
    el.className = 'hxRibbon' + (warn ? ' warn' : '')
    el.style.setProperty('--life', life + 's')
    if (who) {
      const name = document.createElement('b')
      name.textContent = who
      el.append(name)
    }
    el.append(text)
    notices.append(el)
    setTimeout(() => {
      el.classList.add('out')
      setTimeout(() => {
        el.remove()
        if (queue.length) ribbon(...queue.shift())
      }, 260)
    }, life * 1000)
  }
  // Takes over from the single message box. False hands the text back to it.
  function notice(text) {
    if (!helmActive() || hud.hidden || rail()?.classList.contains('plain')) return false
    text = String(text)
    // The loss of the ship is not left waiting behind older lines.
    if (/^Capsized/.test(text)) {
      for (const old of [...notices.children]) old.remove()
      queue.length = 0
      ribbon(text, true)
      return true
    }
    if (lively())
      for (const [test, make] of calls) {
        const m = text.match(test)
        if (!m) continue
        const [name, caption, level] = make(m)
        callout(name, caption, { level })
        return true
      }
    ribbon(text)
    return true
  }
  // A line from one of the crew, signed with their name.
  function say(who, text) {
    if (!helmActive() || hud.hidden || rail()?.classList.contains('plain')) return false
    if (lively() && text === 'Jars full') callout('Jars full', who, { quiet: true })
    else ribbon(text, /^Laid over|going over|straining|^Low |Nothing held/.test(text), who || '')
    return true
  }
  function chip(text, cls, from, to, ms = 1200) {
    const el = document.createElement('div')
    el.className = 'hxChip ' + cls
    el.textContent = text
    splats.append(el)
    const w = el.offsetWidth / 2,
      h = el.offsetHeight / 2
    const at = (x, y, k = 1) => `translate(${x - w}px,${y - h}px) scale(${k})`
    el.animate(
      [
        { transform: at(from[0], from[1], 0.6), opacity: 0 },
        {
          transform: at((from[0] * 3 + to[0]) / 4, (from[1] * 3 + to[1]) / 4, 1.1),
          opacity: 1,
          offset: 0.2,
        },
        {
          transform: at((from[0] + to[0] * 3) / 4, (from[1] + to[1] * 3) / 4),
          opacity: 1,
          offset: 0.7,
        },
        { transform: at(to[0], to[1]), opacity: 0 },
      ],
      { duration: ms, easing: 'ease-out' },
    ).onfinish = () => el.remove()
  }
  // Dials float the change under the ring. Bars print it inside the bar.
  function storeChip(g, jump) {
    if (document.body.dataset.gauge === 'bars') return
    const r = g.el.getBoundingClientRect(),
      o = root.getBoundingClientRect(),
      from = [r.x + r.width / 2 - o.x, r.bottom - o.y + 12]
    chip((jump > 0 ? '+' : '−') + Math.abs(jump), jump > 0 ? 'up' : 'loss', from, [from[0], from[1] + 26])
  }
  const writeSilver = (n) => {
    const el = wallet()
    if (el?.lastChild?.nodeType === 3) el.lastChild.nodeValue = ' ' + n + ' silver'
  }
  function earn(n) {
    const mark = wallet()
    if (!seen(mark)) return
    if (!lively()) return replay(mark, 'bump')
    aloft += n
    writeSilver(silver - aloft)
    const el = document.createElement('div')
    el.className = 'hxChip' + (n >= 40 ? ' big' : '')
    el.innerHTML = heap(n)
    el.append('+' + n)
    splats.append(el)
    const o = root.getBoundingClientRect(),
      [x1, y1] = centre(mark),
      x0 = o.width / 2,
      y0 = o.height * 0.47,
      w = el.offsetWidth / 2,
      h = el.offsetHeight / 2
    const at = (x, y, k) => `translate(${x - w}px,${y - h}px) scale(${k})`
    el.animate(
      [
        { transform: at(x0, y0 + 16, 0.5), opacity: 0 },
        { transform: at(x0, y0, 1.12), opacity: 1, offset: 0.16 },
        { transform: at(x0, y0 - 6, 1), opacity: 1, offset: 0.42 },
        {
          transform: at((x0 + x1) / 2 - 40, y0 + (y1 - y0) * 0.45 - 60, 0.95),
          opacity: 1,
          offset: 0.72,
        },
        { transform: at(x1, y1, 0.55), opacity: 0.25 },
      ],
      { duration: 950, easing: 'cubic-bezier(.4,0,.5,1)' },
    ).onfinish = () => {
      el.remove()
      aloft = Math.max(0, aloft - n)
      const m = wallet()
      if (!m || silver == null) return
      rolling = performance.now() + 700
      roll(m, silver - aloft - n, silver - aloft, writeSilver)
      replay(m, 'bump')
    }
  }
  function spend(n) {
    const mark = wallet()
    if (!seen(mark) || !lively()) return
    replay(mark, 'dip')
    const [x, y] = centre(mark)
    chip('−' + n, 'loss', [x, y - 26], [x, y - 52], 1000)
  }
  function wound() {
    if (lively())
      hurt.animate([{ opacity: 0 }, { opacity: 0.75, offset: 0.15 }, { opacity: 0 }], { duration: 620 })
  }

  // ── Sea instruments ────────────────────────────────────────────────────
  function instruments(game, pose, dt) {
    const s = game.s,
      h = s.ship
    for (const k of keys) {
      const g = stores[k],
        value = h[k],
        full = k === 'water' ? capacity(h) : 100,
        pct = (value / full) * 100
      const jump = g.put(value, pct, fresh)
      if (g.last == null || fresh) g.rate = 0
      else if (dt > 0)
        g.rate += (Math.abs(jump) >= 3 ? -g.rate : (value - g.last) / dt - g.rate) * (1 - Math.exp(-dt * 3))
      g.last = value
      const flow =
        g.rate > 0.5 ? 'up' : g.rate < -0.9 ? 'down' : g.flow && Math.abs(g.rate) > 0.3 ? g.flow : ''
      if (flow !== g.flow) {
        g.flow = flow
        if (flow) g.el.dataset.flow = flow
        else delete g.el.dataset.flow
      }
      const low = pct < 25
      if (low && !g.low && !fresh) ribbon(lowText[k], true)
      g.low = low
      if (Math.abs(jump) >= 3) {
        if (lively()) storeChip(g, jump)
        if (k === 'hull' && jump < 0) wound()
      }
    }
    const speed = Math.round(Math.abs(game.speed))
    if (speed !== kn) {
      kn = speed
      knots.textContent = speed
    }
    lift.classList.toggle('on', game.boost > 0)
    if (h.mode !== mode) {
      const first = mode < 0
      mode = h.mode
      trimName.textContent = trimNames[mode] ?? ''
      // Sail carried: one bar reefed, two at full sail, three when pressing.
      reefs.forEach((bar, i) => bar.classList.toggle('on', i <= [1, 0, 2][mode]))
      if (!first && !fresh) replay(trimName, 'roll')
    }
    // Crest meter. The game tests swell(s) > 0.78 at speed above 4, not reefed.
    const lead = swell(pose),
      a = curve(lead),
      b = curve(Math.max(0, lead - 0.12))
    pin.setAttribute('transform', `translate(${a[0].toFixed(1)} ${a[1].toFixed(1)})`)
    wake.setAttribute('d', `M${b[0].toFixed(1)} ${b[1].toFixed(1)}L${a[0].toFixed(1)} ${a[1].toFixed(1)}`)
    cool = game.cool
    if (cool > coolMax || cool <= 0) coolMax = Math.max(cool, 0.01)
    const next =
      cool > 0 ? 'cool' : h.mode === 1 ? 'reef' : game.speed <= 4 ? 'slow' : swell(s) > 0.78 ? 'now' : 'wait'
    if (next !== state) meter.dataset.s = state = next
    const share = cool > 0 ? (cool / coolMax).toFixed(2) : '0'
    if (share !== turn) cap.style.setProperty('--cool', (turn = share))
    const text = state === 'cool' ? cool.toFixed(1) + ' s' : state === 'now' ? 'Now' : 'Gust'
    if (text !== label) word.textContent = label = text
    const links = h.chain || 0
    if (links !== chain) {
      if (links > 0) {
        chainMark.textContent = '×' + links
        chainMark.classList.remove('drop')
        chainMark.classList.add('on')
        if (!fresh) replay(chainMark, 'tick')
      } else if (fresh) chainMark.classList.remove('on', 'drop')
      else {
        chainMark.classList.add('drop')
        setTimeout(() => !chain && chainMark.classList.remove('on', 'drop'), 500)
      }
      chain = links
    }
    // Wind and the nearest squall. reading() is shared with the other interfaces.
    const air = reading(s)
    if (air.title !== head) vaneHead.textContent = head = air.title
    if (air.sub !== note) vaneNote.textContent = note = air.sub
    vane.classList.toggle('squall', ['squall', 'front', 'gale'].includes(air.state))
    vane.classList.toggle('ride', air.state === 'ride')
    vane.classList.toggle('lee', air.state === 'lee')
    const near = air.near
    const sight = near
      ? `Squall <span>${near.where}</span> · ${near.crossing ? Math.ceil(near.eta) + ' s' : 'passing'}`
      : ''
    if (sight !== cell) {
      vaneCell.innerHTML = cell = sight
      vaneCell.hidden = cloud.hidden = !sight
      vaneCell.classList.toggle('warn', !!near?.crossing)
    }
    if (near) cloud.style.rotate = wrap(near.bearing - pose.yaw).toFixed(3) + 'rad'
    needle.style.rotate = wrap(windAngle(pose) - pose.yaw).toFixed(3) + 'rad'
  }

  meter.addEventListener('click', () => cool > 0.25 && replay(meter, 'nope'))
  addEventListener('keydown', (e) => {
    if (e.key !== ' ' || e.repeat || sea.hidden || !helmActive() || cool <= 0.25) return
    if (hud.hidden || document.querySelector('#overlay:not([hidden])')) return
    replay(meter, 'nope')
  })

  return {
    notice,
    say,
    // Start of every HUD frame. Hides the sea instruments when sail() was not reached.
    frame(game) {
      const now = performance.now(),
        gap = now - lastT > 900
      lastT = now
      if (!helmActive()) {
        if (!sea.hidden) sea.hidden = true
        called = false
        silver = null
        landing?.leave()
        landing = null
        return
      }
      if (!called && !sea.hidden) sea.hidden = true
      called = false
      if (landing && !--landing.frames) {
        landing.leave()
        landing = null
      }
      const s = game.s
      if (game !== lastGame || s !== lastS) {
        lastGame = game
        lastS = s
        silver = s.coins
        aloft = 0
        day = null
        fresh = true
        for (const k of keys) stores[k].last = null
        return
      }
      if (silver == null) silver = s.coins
      if (s.coins !== silver) {
        const change = s.coins - silver
        silver = s.coins
        if (change > 0) earn(change)
        else if (!gap) spend(-change)
      }
      // Windrose rewrites the counter when the day or port changes. Hold it back
      // until the chip lands.
      if (aloft > 0 && now > rolling) writeSilver(silver - aloft)
      const today = 1 + Math.floor(s.ship.day)
      if (day != null && today !== day && !gap) {
        const mark = hud.querySelector('.landName small')
        if (seen(mark)) replay(mark, 'roll')
      }
      day = today
    },
    // Called where the stock instruments are drawn. on: at sea in the ship.
    sail(game, pose, on) {
      called = true
      if (!helmActive()) return
      // Aboard, the heading strip opens the chart of ports. Ashore it opens the port map.
      hud.querySelector('.bearingRail').dataset.a = on && !game.s.ship.trade.approach ? 'passages' : 'map'
      if (sea.hidden === on) {
        sea.hidden = !on
        if (on) {
          fresh = true
          replay(sea, 'in')
        }
      }
      if (!on) return
      // Rates are measured in game seconds, so a paused or stepped clock reads true.
      const t = game.s.time
      instruments(game, pose, fresh ? 0 : Math.min(0.25, Math.max(0, t - clock)))
      clock = t
      fresh = false
    },
    event(k) {
      if (k !== 'gust' || !helmActive() || sea.hidden) return
      replay(knots, 'kick')
      if (lively()) callout('Gust', '', { quiet: true })
    },
    // locationTitle() has just filled #area. Under Windrose that element is hidden
    // while the rail shows, so Helm announces the place with its own card.
    arrive(area, s, indoors) {
      if (!helmActive() || indoors || hud.hidden) return
      const el = landCard(area, s, root)
      if (!el) return
      const settle = () => {
        const corner = hud.querySelector('.landName strong')
        if (seen(corner)) replay(corner, 'ink')
      }
      // The first picture of a place can be slow to come. Count from the second.
      landing = {
        frames: 2,
        leave: () =>
          setTimeout(() => {
            el.remove()
            settle()
          }, 2700),
      }
    },
  }
}
