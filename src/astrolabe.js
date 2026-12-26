// Astrolabe: horological brass & enamel instruments, editorial folio typography,
// reactive 7-mood 3D portrait medallion, curved vitals arcs, and circular sea dials.
import { toolLine, toolOf } from './tools.js'
import { people, bearing, wrap, clamp } from './world.js'
import { allPorts as ports } from './coasts.js'
import { dayOf } from './factors.js'
import { face, moodFace } from './portraits.js'
import { nightKey } from './parts.js'
import { cut } from './prints.js'
import { heap, heaped } from './silver.js'
import { occupied } from './hold.js'
import { capacity, swell, trims } from './passage.js'
import { reading } from './squalls.js'
import { vitality } from './survival.js'
import { surfaceAt } from './parkour.js'
import { caveRooms, caveLinks, wildSpots } from './caverns.js'
import { regionOf } from './coasts.js'
import { entries } from './gazetteer.js'
import { chartScale, updateLocalMap } from './chart.js'
import { landCard } from './helm.js'
import { abilities } from './character.js'

const { sin, cos, PI } = Math

export const astrolabeActive = () => document.body.dataset.hud === 'astrolabe'

export function dressAstrolabe(cfg) {
  if (cfg.layout === 'astrolabe') document.body.dataset.hud = 'astrolabe'
}

const iconSvg = {
  map: '<path d="M3 6.2 8.5 4l7 2.4L21 4.2v13.6L15.5 20l-7-2.4L3 19.8Z"/><path d="M8.5 4v13.6M15.5 6.4V20"/>',
  cargo:
    '<rect x="3.5" y="7" width="17" height="12.5" rx="1.6"/><path d="M3.5 11.5h17M9 7V5.2a3 3 0 0 1 6 0V7M10.5 11.5v2.4h3v-2.4"/>',
  crew: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3.8v4.5M12 15.7v4.5M3.8 12h4.5M15.7 12h4.5M6.2 6.2l3.1 3.1M14.7 14.7l3.1 3.1M17.8 6.2l-3.1 3.1M9.3 14.7l-3.1 3.1"/>',
  settings:
    '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15.5" cy="12" r="2" fill="currentColor"/><circle cx="10.5" cy="17" r="2" fill="currentColor"/>',
  pause: '<path d="M9 5.5v13M15 5.5v13"/>',
  water: '<path d="M12 4.5C9 9 6.5 11.8 6.5 14.6a5.5 5.5 0 0 0 11 0C17.5 11.8 15 9 12 4.5Z"/>',
  food: '<path d="M12 4.5v15M12 9c-2.6-1-4.5-2.6-4.5-4.5 2.5.4 4.1 1.8 4.5 4.5Zm0 4.5c2.6-1 4.5-2.6 4.5-4.5-2.5.4-4.1 1.8-4.5 4.5Zm0 0c-2.6-1-4.5-2.6-4.5-4.5"/>',
  hull: '<path d="M4.5 13.5 7 18h10l2.5-4.5H4.5ZM12 5v8.5M12 5.5l5.5 6.5H12"/>',
}

const medallion = (action, tip, svgKey, keyHint = '') =>
  `<button type="button" class="asMed" data-a="${action}" aria-label="${tip}" title="${tip}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconSvg[svgKey]}</svg>${keyHint ? `<span class="asKeyTag" aria-hidden="true">${keyHint}</span>` : ''}<i class="asPip" hidden></i></button>`

const crestMark =
  '<svg class="asCrestSvg" viewBox="0 0 160 36" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><line x1="6" y1="18" x2="58" y2="18" stroke-opacity=".55"/><line x1="102" y1="18" x2="154" y2="18" stroke-opacity=".55"/><circle cx="80" cy="18" r="13"/><circle cx="80" cy="18" r="9" stroke-dasharray="1.5 2.5" stroke-opacity=".65"/><circle cx="80" cy="18" r="3"/><path d="M80 2v32M64 18h32M71 9l18 18M89 9 71 27" stroke-opacity=".75"/><path d="M58 18l4-3 4 3-4 3Z M102 18l-4-3-4 3 4 3Z" fill="currentColor" stroke="none"/></svg>'

// Engraved tick marks for circular horological gauges
function tickRing(cx, cy, rIn, rOut, count, majorEvery = 9) {
  let out = ''
  for (let i = 0; i < count; i++) {
    const a = (i / count) * PI * 2 - PI / 2
    const maj = i % majorEvery === 0
    const r0 = maj ? rIn - 1.6 : rIn
    out += `<line x1="${(cx + cos(a) * r0).toFixed(1)}" y1="${(cy + sin(a) * r0).toFixed(1)}" x2="${(cx + cos(a) * rOut).toFixed(1)}" y2="${(cy + sin(a) * rOut).toFixed(1)}" class="${maj ? 'maj' : 'min'}"/>`
  }
  return out
}

const PORTRAIT_ARC = (145 / 360) * 2 * PI * 48.5 // 122.74
const SEA_ARC = (250 / 360) * 2 * PI * 25 // 109.08

function portraitBezelSvg() {
  const ticks = tickRing(60, 60, 54.6, 57.5, 36, 9)
  return `<svg class="asBezelSvg" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="57.5" class="bzOuter"/>
    <circle cx="60" cy="60" r="53.6" class="bzHair"/>
    <g class="bzTicks">${ticks}</g>
    <circle cx="60" cy="60" r="48.5" class="bzTrack" transform="rotate(112 60 60)" stroke-dasharray="${PORTRAIT_ARC.toFixed(1)} 320"/>
    <circle cx="60" cy="60" r="48.5" class="bzVital" transform="rotate(112 60 60)" stroke-dasharray="${PORTRAIT_ARC.toFixed(1)} 320"/>
    <g transform="translate(120 0) scale(-1 1)">
      <circle cx="60" cy="60" r="48.5" class="bzTrack" transform="rotate(112 60 60)" stroke-dasharray="${PORTRAIT_ARC.toFixed(1)} 320"/>
      <circle cx="60" cy="60" r="48.5" class="bzPoise" transform="rotate(112 60 60)" stroke-dasharray="${PORTRAIT_ARC.toFixed(1)} 320"/>
    </g>
    <circle cx="60" cy="60" r="42.2" class="bzInner"/>
    <polygon points="60,2.5 63.2,6.5 60,10.5 56.8,6.5" class="bzJewel"/>
    <polygon points="60,109.5 62.5,113 60,116.5 57.5,113" class="bzFoot"/>
  </svg>`
}

function seaDial(key, label) {
  const ticks = tickRing(34, 34, 30, 32.2, 12, 3)
  return `<div class="asDial" data-k="${key}">
    <div class="asDialFace">
      <svg viewBox="0 0 68 68" aria-hidden="true">
        <circle cx="34" cy="34" r="32.2" class="dOuter"/>
        <circle cx="34" cy="34" r="29.4" class="dHair"/>
        <g class="dTicks">${ticks}</g>
        <circle cx="34" cy="34" r="25" class="dTrack" transform="rotate(145 34 34)" stroke-dasharray="${SEA_ARC.toFixed(1)} 200"/>
        <circle cx="34" cy="34" r="25" class="dArc" transform="rotate(145 34 34)" stroke-dasharray="${SEA_ARC.toFixed(1)} 200"/>
        <g transform="translate(22 18) scale(1)" class="dIcon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${iconSvg[key]}</g>
      </svg>
      <b class="dVal">100</b>
      <em class="dDelta" hidden></em>
    </div>
    <span class="dLbl">${label}</span>
  </div>`
}

function windCrestSvg() {
  let arcTicks = ''
  for (let i = 0; i <= 10; i++) {
    const a = PI + (i / 10) * PI // 180deg -> 360deg (top semicircle)
    const cx = 104,
      cy = 50,
      r0 = i % 5 === 0 ? 31 : 33,
      r1 = 36
    arcTicks += `<line x1="${(cx + cos(a) * r0).toFixed(1)}" y1="${(cy + sin(a) * r0).toFixed(1)}" x2="${(cx + cos(a) * r1).toFixed(1)}" y2="${(cy + sin(a) * r1).toFixed(1)}" class="${i >= 8 ? 'hotTick' : ''}"/>`
  }
  return `<svg class="asWindSvg" viewBox="0 0 152 64" aria-hidden="true">
    <g class="wRose" transform="translate(30 32)">
      <circle r="24" class="dOuter"/>
      <circle r="20.5" class="dHair"/>
      <line x1="0" y1="-24" x2="0" y2="-20" class="maj"/>
      <line x1="24" y1="0" x2="20" y2="0" class="maj"/>
      <line x1="0" y1="24" x2="0" y2="20" class="maj"/>
      <line x1="-24" y1="0" x2="-20" y2="0" class="maj"/>
      <path d="M0 -9 L4.5 6 L0 3.5 L-4.5 6 Z" class="wHull"/>
      <g class="wNeedle"><line x1="0" y1="15" x2="0" y2="-16"/><polygon points="0,-19 3.6,-11 -3.6,-11"/></g>
    </g>
    <g class="cArc">
      <path d="M68 50 A36 36 0 0 1 140 50" class="cTrack"/>
      <path d="M131.6 26.8 A36 36 0 0 1 140 50" class="cZone"/>
      <g class="cTicks">${arcTicks}</g>
      <g class="cNeedle" transform="translate(104 50) rotate(-90)">
        <line x1="0" y1="2" x2="0" y2="-33"/>
        <circle r="3.4"/>
      </g>
    </g>
  </svg>`
}

export function astrolabeTitle(id, save, btn) {
  const h = people[id]
  const cast = people
    .map(
      (p, i) =>
        `<button type="button" class="asHeroBtn" data-a="hero-${i}" aria-pressed="${i === id}" aria-label="Play as ${p.name}" title="${p.name}">${face({ hero: i })}</button>`,
    )
    .join('')
  const go = (action, label, main) =>
    `<button type="button" data-a="${action}" class="${main ? 'main' : ''}">${label}${main ? cut('right') : ''}</button>`
  return `<div class="asTitle">
  <nav class="asTopNav">${nightKey() + btn('help', 'Controls') + btn('settings', 'Settings')}</nav>
  <header class="asHeroHead">${crestMark}<h1>Monsoon</h1><p class="asSub">An Early Modern Voyage of Spices, Drugs &amp; Sea-Craft</p></header>
  <section class="asDock">
    <div class="asCast" role="group" aria-label="Choose your traveler">${cast}</div>
    <div class="asBio">
      <div class="asEyebrow">${h.role} · <em>${h.origin}</em></div>
      <h2>${h.name}</h2>
      <p>${h.story}</p>
      <div class="asPerk"><i>◆</i><span>${h.perk}</span></div>
    </div>
    <div class="asKit">${toolLine(id)}${abilities(id)}</div>
    <nav class="asActions" aria-label="Voyages">${
      save
        ? go('continue', 'Continue', true) +
          go('atlas', 'New voyage') +
          `<small>${people[save.id].name} · ${save.wild?.name ?? ports[save.port]?.name ?? 'At sea'}</small>`
        : go('atlas', 'Set sail', true)
    }</nav>
  </section>
</div>`
}

// ── The plate and the star web ──
// Circles are projected from the south pole onto the equator, as on a brass
// astrolabe. The tropic of Capricorn is the edge and Cancer the inner ring, and
// the lines of equal height are cut for the latitude of the port you are in.
const rad = (d) => (d * PI) / 180
const TILT = rad(23.5)
const out = (dec) => Math.tan((PI / 2 - dec) / 2) / Math.tan((PI / 2 + TILT) / 2)
// Bright stars by right ascension and declination, to about a degree, for the 1670s.
const stars = [
  [27, 22],
  [64, 16],
  [73, 46],
  [75, -8],
  [85, 7],
  [98, -16],
  [111, 6],
  [138, -7],
  [148, 13],
  [197, -9],
  [210, 21],
  [277, 38],
  [294, 8],
  [308, 44],
  [342, 13],
].map(([ra, dec]) => [rad(ra), out(rad(dec))])
const spot = (ra, r) => [sin(ra) * r, -cos(ra) * r]

// Centre and radius of each line of equal height, for a plate of radius 1.
export function heights(lat) {
  const eq = out(0),
    p = rad(Math.max(4, Math.abs(lat)))
  return [0, 15, 30, 45, 60, 75].map((h) => {
    const k = sin(p) + sin(rad(h))
    return [(-eq * cos(p)) / k, (eq * cos(rad(h))) / k]
  })
}
const sunRing = (() => {
  const inner = out(TILT)
  return { r: (1 + inner) / 2, off: (1 - inner) / 2 }
})()

const latitude = (s) => entries[regionOf(s)]?.lat ?? 12

// The round compass. With the local map on, the harbour is drawn in the enamel.
let sheet, plate, plateKey
let ring = { at: null, v: 0, t: 0 }
function swing(yaw) {
  const now = performance.now(),
    dt = Math.min(0.05, (now - ring.t) / 1000)
  ring.t = now
  if (ring.at === null || calm.matches || Math.abs(wrap(yaw - ring.at)) > 1.6) {
    ring.at = yaw
    ring.v = 0
  }
  // A card on a pin: it follows, passes the mark a little, and settles.
  ring.v += (wrap(yaw - ring.at) * 190 - ring.v * 17) * dt
  ring.at += ring.v * dt
  return ring.at
}
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false }
const enamel = {
  dark: {
    face: ['#1b3b4b', '#0e222d', '#081720'],
    ring: '#0b1b24',
    brass: '#d9b56c',
    hi: '#f3dfae',
    ink: '#e9d5a4',
  },
  light: {
    face: ['#fbf4e3', '#efe3c8', '#dccba6'],
    ring: '#f7efdc',
    brass: '#8a6627',
    hi: '#5b4014',
    ink: '#4a3613',
  },
}
const alpha = (hex, a) =>
  hex +
  Math.round(a * 255)
    .toString(16)
    .padStart(2, '0')

function engrave(R, lat, tone) {
  const key = lat + tone
  if (key === plateKey) return plate
  plateKey = key
  plate ??= Object.assign(document.createElement('canvas'), { width: 300, height: 300 })
  const c = plate.getContext('2d'),
    ink = enamel[tone].brass
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, 300, 300)
  c.translate(150, 150)
  c.beginPath()
  c.arc(0, 0, R, 0, PI * 2)
  c.clip()
  c.lineWidth = 1.2
  c.strokeStyle = alpha(ink, 0.34)
  for (const [y, r] of [...heights(lat), [0, out(0)], [0, out(TILT)]]) {
    c.beginPath()
    c.arc(0, y * R, r * R, 0, PI * 2)
    c.stroke()
  }
  c.strokeStyle = alpha(ink, 0.62)
  c.lineWidth = 1.8
  c.beginPath()
  c.arc(0, sunRing.off * R, sunRing.r * R, 0, PI * 2)
  c.stroke()
  c.fillStyle = enamel[tone].hi
  for (const [ra, r] of stars) {
    const [x, y] = spot(PI - ra, r * R)
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        d = i % 2 ? 1.5 : 5
      c.lineTo(x + sin(a) * d, y - cos(a) * d)
    }
    c.fill()
  }
  return plate
}

// Redraws only when something on the face has moved, and never on two frames running.
let shown = { key: '', at: 0, rest: false, map: false }
function still(canvas, s, goal, turn) {
  const now = performance.now(),
    wild = s.wild && wildSpots(s.wild).length + s.wild.mode,
    key = [
      canvas.width,
      document.body.dataset.tone,
      wild,
      goal?.x,
      goal?.z,
      ...[turn, s.yaw, s.heading ?? 0].map((n) => n.toFixed(2)),
      ...[s.x, s.z].map((n) => n.toFixed(1)),
    ].join()
  const rest = shown.rest
  shown.rest = false
  if (rest || (key === shown.key && !shown.map && now - shown.at < 500)) return true
  shown = { key, at: now, rest: true, map: false }
}

export function drawAstrolabeCompass(canvas, s, goal, localMap = false) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    mid = w / 2,
    R = w * 0.462,
    inner = R - 23,
    tone = document.body.dataset.tone === 'light' ? 'light' : 'dark',
    tint = enamel[tone],
    turn = swing(s.yaw + (!s.wild && regionOf(s) === 1 ? PI : 0))
  if (localMap && !s.wild) {
    sheet ??= Object.assign(document.createElement('canvas'), { width: 300, height: 300 })
    if (updateLocalMap(sheet, s, goal, true)) shown.map = true
  }
  if (still(canvas, s, goal, turn)) return
  const disc = (r) => {
    c.beginPath()
    c.arc(0, 0, r, 0, PI * 2)
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, w)
  c.translate(mid, mid)

  const face = c.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.05, 0, 0, R)
  tint.face.forEach((color, i) => face.addColorStop(i / 2, color))
  c.save()
  disc(inner)
  c.fillStyle = face
  c.fill()
  c.clip()
  let scale = 2.3
  if (s.wild) wildChart(c, s)
  else if (localMap) {
    scale = chartScale(s)
    c.drawImage(sheet, -w / 2, -w / 2, w, w)
  } else {
    c.save()
    c.rotate(-turn)
    c.drawImage(engrave(inner, latitude(s), tone), -w / 2, -w / 2, w, w)
    c.restore()
  }
  if (goal && !s.wild) {
    const a = wrap(bearing(s, goal) - s.yaw),
      far = Math.hypot(goal.x - s.x, goal.z - s.z) * scale,
      d = Math.min(inner - 15, far)
    if (far > 14) {
      const [x, y] = spot(a, d)
      c.beginPath()
      c.moveTo(...spot(a, 18))
      c.lineTo(x, y)
      c.strokeStyle = 'rgba(255, 240, 205, 0.55)'
      c.lineWidth = 1.6
      c.setLineDash([3, 5])
      c.stroke()
      c.setLineDash([])
      c.save()
      c.translate(x, y)
      c.rotate(PI / 4)
      c.fillStyle = '#d8553f'
      c.strokeStyle = '#fff3d6'
      c.lineWidth = 2.4
      c.fillRect(-7, -7, 14, 14)
      c.strokeRect(-7, -7, 14, 14)
      c.restore()
    }
  }
  const gloss = c.createLinearGradient(-R, -R, R * 0.3, R * 0.3)
  gloss.addColorStop(0, 'rgba(255, 246, 224, 0.2)')
  gloss.addColorStop(0.5, 'rgba(255, 246, 224, 0)')
  c.fillStyle = gloss
  c.fillRect(-R, -R, 2 * R, 2 * R)
  c.restore()

  // The degree ring turns with the needle.
  disc((R + inner) / 2)
  c.strokeStyle = tint.ring
  c.lineWidth = R - inner
  c.stroke()
  for (const [r, width] of [
    [R, 3.4],
    [inner, 1.8],
  ]) {
    disc(r)
    c.strokeStyle = tint.brass
    c.lineWidth = width
    c.stroke()
  }
  for (let i = 0; i < 72; i++) {
    if (i % 18 < 2 || i % 18 > 16) continue
    const a = (i * PI) / 36 - turn,
      len = i % 9 === 0 ? 11 : i % 3 === 0 ? 7 : 4
    c.beginPath()
    c.moveTo(...spot(a, R - 3))
    c.lineTo(...spot(a, R - 3 - len))
    c.strokeStyle = i % 9 === 0 ? tint.hi : alpha(tint.brass, 0.75)
    c.lineWidth = i % 9 === 0 ? 2.2 : 1.3
    c.stroke()
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  ;['N', 'E', 'S', 'W'].forEach((letter, i) => {
    const [x, y] = spot((i * PI) / 2 - turn, (R + inner) / 2)
    c.fillStyle = i ? tint.ink : '#ee6a52'
    c.font = (i ? '600 17px' : '700 20px') + ' News, Georgia, serif'
    c.fillText(letter, x, y + 1)
  })

  // The sighting rule points the way the traveler faces.
  c.rotate(s.wild ? 0 : wrap((s.heading ?? s.yaw) - s.yaw))
  c.beginPath()
  c.moveTo(0, -17)
  c.lineTo(10, 11)
  c.lineTo(0, 6)
  c.lineTo(-10, 11)
  c.closePath()
  c.fillStyle = '#f6e3b3'
  c.strokeStyle = '#0c1c25'
  c.lineWidth = 2.6
  c.stroke()
  c.fill()
  c.setTransform(1, 0, 0, 1, 0, 0)
}

function wildChart(c, s) {
  const cave = s.wild.mode === 'cave',
    scale = cave ? 3.2 : 4.2,
    at = (p) => [(p.x - s.x) * scale, (p.z - s.z) * scale]
  c.save()
  c.rotate(-s.yaw)
  if (cave) {
    c.strokeStyle = 'rgba(92, 189, 176, 0.5)'
    c.lineWidth = 10
    c.lineCap = 'round'
    for (const [a, b] of caveLinks) {
      c.beginPath()
      c.moveTo(...at(caveRooms[a]))
      c.lineTo(...at(caveRooms[b]))
      c.stroke()
    }
    for (const r of caveRooms) {
      const vault = r.id === 'vault'
      c.beginPath()
      c.arc(...at(r), r.r * scale * 0.85, 0, PI * 2)
      c.fillStyle = vault ? 'rgba(92, 189, 176, 0.4)' : 'rgba(42, 98, 114, 0.6)'
      c.fill()
      c.strokeStyle = vault ? '#7ce2d4' : 'rgba(214, 178, 104, 0.7)'
      c.lineWidth = 1.8
      c.stroke()
    }
  } else {
    c.beginPath()
    c.arc(...at({ x: 0, z: 0 }), 23.5 * scale, 0, PI * 2)
    c.fillStyle = '#c9b27a'
    c.fill()
    c.strokeStyle = '#f3dfae'
    c.lineWidth = 2
    c.stroke()
  }
  for (const p of wildSpots(s.wild)) {
    c.beginPath()
    c.arc(...at(p), p.kind === 'vault' ? 7 : 5, 0, PI * 2)
    c.fillStyle = p.kind === 'vault' ? '#ffe3a0' : p.kind === 'descend' ? '#4fb8ab' : '#e2b85e'
    c.fill()
    c.strokeStyle = '#0c1c25'
    c.lineWidth = 1.6
    c.stroke()
  }
  c.restore()
}

const moodCaptions = {
  calm: 'Steady',
  happy: 'Pleased',
  grimace: 'Strained',
  fierce: 'Resolute',
  sneak: 'Unseen',
  awe: 'Wonder-struck',
}

export function mountAstrolabe(hud) {
  const root = document.createElement('div')
  root.className = 'asHud'
  root.innerHTML = `
    <div class="asDialHead">
      <button type="button" class="asPortraitWrap" data-a="kit" data-mood="calm" aria-label="Your skills and clothes" title="Your skills and clothes (G)">
        <div class="asPortraitWell"></div>
        ${portraitBezelSvg()}
      </button>
      <div class="asLedger">
        <div class="asTitleRow">
          <span class="asWhere"></span>
          <span class="asSubMeta"></span>
          <span class="asPurse">${heap(0)}<b>0</b><em class="asCoinDelta" hidden></em></span>
        </div>
        <button type="button" class="asObj" data-a="map"><i>◆</i><span class="asObjText"></span></button>
        <div class="asSeals" hidden></div>
      </div>
    </div>
    <nav class="asOrbit" aria-label="Voyage actions">
      ${medallion('map', 'Chart & map (M)', 'map', 'M')}
      ${medallion('bag', 'Cargo & specimens (B)', 'cargo', 'B')}
      ${medallion('co:offers', 'Captains & crew (N)', 'crew', 'N')}
      ${medallion('settings', 'Settings', 'settings')}
      ${medallion('menu', 'Menu (Esc)', 'pause')}
    </nav>
    <div class="asCartouche" role="status" aria-live="polite" hidden><i aria-hidden="true">◆</i><span></span><i aria-hidden="true">◆</i></div>
    <button type="button" class="asPrompt" data-a="act" hidden><kbd>E</kbd><span></span></button>
    <div class="asSeaDeck" hidden>
      <div class="asDials">
        ${seaDial('water', 'Water')}
        ${seaDial('food', 'Food')}
        ${seaDial('hull', 'Hull')}
      </div>
      <div class="asWindBlock">
        ${windCrestSvg()}
        <div class="asWindFoot">
          <div class="asWindRead"><b class="asKnots">0 kn</b><span class="asAir">Fair</span></div>
          <button type="button" class="asTrim" data-a="trim">Full</button>
          <span class="asCrestLbl">Crest</span>
        </div>
      </div>
    </div>
    <div class="asKeys"></div>`
  hud.appendChild(root)

  const portraitBtn = root.querySelector('.asPortraitWrap')
  const portraitWell = root.querySelector('.asPortraitWell')
  const vitalArc = root.querySelector('.bzVital')
  const poiseArc = root.querySelector('.bzPoise')
  const whereEl = root.querySelector('.asWhere')
  const subMetaEl = root.querySelector('.asSubMeta')
  const purseVal = root.querySelector('.asPurse b')
  const coinDeltaEl = root.querySelector('.asCoinDelta')
  const objBtn = root.querySelector('.asObj')
  const objEl = root.querySelector('.asObjText')
  const sealsEl = root.querySelector('.asSeals')
  const cartouche = root.querySelector('.asCartouche')
  const cartText = cartouche.querySelector('span')
  const promptBtn = root.querySelector('.asPrompt')
  const promptText = promptBtn.querySelector('span')
  const seaDeck = root.querySelector('.asSeaDeck')
  const trimBtn = root.querySelector('.asTrim')
  const windNeedle = root.querySelector('.wNeedle')
  const crestNeedle = root.querySelector('.cNeedle')
  const crestLbl = root.querySelector('.asCrestLbl')
  const knotsEl = root.querySelector('.asKnots')
  const airEl = root.querySelector('.asAir')
  const keysEl = root.querySelector('.asKeys')
  const mapBtn = root.querySelector('.asOrbit [data-a="map"]'),
    strip = hud.querySelector('.bearingRail')
  const bagPip = root.querySelector('[data-a="bag"] .asPip')

  const dials = Object.fromEntries(
    ['water', 'food', 'hull'].map((k) => {
      const el = root.querySelector(`.asDial[data-k="${k}"]`)
      return [
        k,
        {
          el,
          arc: el.querySelector('.dArc'),
          val: el.querySelector('.dVal'),
          delta: el.querySelector('.dDelta'),
          prev: null,
          timer: 0,
        },
      ]
    }),
  )

  let toastTimer = 0
  let coinTimer = 0
  let lastKeys = ''
  let lastSeals = ''
  let portraitKey = ''
  let prevCoins = null
  let shownCoins = null
  let prevHp = null
  let prevFightHp = null
  let prevChain = 0
  let prevWildKey = ''
  let happyUntil = 0
  let grimaceUntil = 0
  let aweUntil = 0

  function flashDelta(el, diff, onTimer) {
    el.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff)
    el.className = el.classList[0] + (diff > 0 ? ' up' : ' down')
    el.hidden = false
    el.classList.remove('pop')
    void el.offsetWidth
    el.classList.add('pop')
    return onTimer(() => {
      el.hidden = true
    })
  }

  function notice(text) {
    if (!astrolabeActive()) return false
    clearTimeout(toastTimer)
    cartText.textContent = text
    cartouche.hidden = false
    cartouche.classList.remove('in')
    void cartouche.offsetWidth
    cartouche.classList.add('in')
    toastTimer = setTimeout(() => {
      cartouche.classList.remove('in')
      cartouche.hidden = true
    }, 3600)
    return true
  }

  function frame(game, pose, desc) {
    const on = astrolabeActive()
    root.hidden = !on
    if (!on) return

    const s = game.s,
      h = s.ship,
      life = vitality(s),
      fight = game.fight,
      sea = s.port < 0 && !s.wild && !s.skiff && !fight,
      now = performance.now()

    root.classList.toggle('inFight', !!fight)

    // Keep circular 3D portrait synced with active hero & equipped wardrobe
    const wantPortrait = [s.id, ...Object.values(s.kit ?? {})].join('|')
    if (wantPortrait !== portraitKey) {
      portraitKey = wantPortrait
      portraitWell.innerHTML = moodFace(s.id, s.kit)
    }

    // Track live reactive events for facial expressions & coin/store deltas
    if (prevCoins != null && s.coins !== prevCoins) {
      const diff = s.coins - prevCoins
      clearTimeout(coinTimer)
      coinTimer = flashDelta(coinDeltaEl, diff, (fn) => setTimeout(fn, 1800))
      if (diff >= 12) happyUntil = now + 3400
    }
    prevCoins = s.coins

    if (prevHp != null && life.health < prevHp) grimaceUntil = now + 2600
    prevHp = life.health
    if (fight) {
      if (prevFightHp != null && fight.hp < prevFightHp) grimaceUntil = now + 1800
      prevFightHp = fight.hp
    } else {
      prevFightHp = null
    }
    if (game.hit > 0.25) grimaceUntil = Math.max(grimaceUntil, now + 1500)
    if (!fight && life.health >= 99 && !game.hit && !s.alarm) grimaceUntil = 0

    if ((h.chain || 0) > prevChain) happyUntil = Math.max(happyUntil, now + 2600)
    prevChain = h.chain || 0

    const wildKey = s.wild ? s.wild.mode + ':' + s.wild.key + ':' + !!s.wild.vaultOpen : ''
    if (wildKey && wildKey !== prevWildKey) {
      if (s.wild.vaultOpen) happyUntil = Math.max(happyUntil, now + 4000)
      else aweUntil = Math.max(aweUntil, now + 4200)
    }
    prevWildKey = wildKey

    // Detect rooftop perch, sneaking, weather, specimens
    const roofHit = !sea && !s.wild && !s.room && s.port >= 0 ? surfaceAt(s.port, s.x, s.z, s.country) : null
    const onRoof = !!roofHit && s.y >= roofHit.y - 0.35
    const air = sea ? reading(s) : null
    const roughSea = sea && ['squall', 'front', 'gale'].includes(air.state)
    const lowStore = sea && (h.water < 25 || h.food < 25 || h.hull < 25)
    const strained =
      now < grimaceUntil ||
      life.health < 45 ||
      life.breath < 38 ||
      (fight && (fight.hp <= 2 || fight.guardLock)) ||
      lowStore

    let mood = 'calm'
    if (strained) mood = 'grimace'
    else if (now < happyUntil) mood = 'happy'
    else if (fight || s.alarm || roughSea) mood = 'fierce'
    else if (game.creep || onRoof) mood = 'sneak'
    else if (now < aweUntil || s.wild?.mode === 'cave') mood = 'awe'

    if (portraitBtn.dataset.mood !== mood) {
      portraitBtn.dataset.mood = mood
      if (mood === 'grimace') {
        portraitBtn.classList.remove('asRecoil')
        void portraitBtn.offsetWidth
        portraitBtn.classList.add('asRecoil')
      }
      const heroName = people[s.id]?.name ?? 'Traveler'
      portraitBtn.title = heroName + ' · ' + moodCaptions[mood]
    }
    portraitBtn.dataset.a = fight ? 'bag' : 'kit'

    // Curved concentric enamel arcs around portrait bezel
    const vitalFrac = fight ? clamp(fight.hp / fight.full, 0, 1) : clamp(life.health / 100, 0, 1)
    const poiseFrac = fight
      ? clamp(fight.meter ?? 1, 0, 1)
      : game.swimming
        ? clamp(life.breath / 100, 0, 1)
        : clamp(1 - (game.cool || 0) / 0.72, 0, 1)
    vitalArc.style.strokeDasharray = `${(PORTRAIT_ARC * vitalFrac).toFixed(1)} 320`
    vitalArc.classList.toggle('crit', vitalFrac < 0.36)
    poiseArc.style.strokeDasharray = `${(PORTRAIT_ARC * poiseFrac).toFixed(1)} 320`
    poiseArc.classList.toggle('warn', !!(fight?.guardLock || (game.swimming && life.breath < 32)))

    // Editorial nameplate, purse & clickable objective
    let where,
      subMeta,
      goalLabel,
      mapAction = 'map'
    if (fight) {
      where = fight.title || 'Skirmish'
      subMeta = fight.sub || 'Health ' + fight.hp + ' of ' + fight.full
      goalLabel = fight.stake ? 'Defend ' + fight.stake.names : 'Stand your ground'
    } else if (s.wild) {
      const w = s.wild
      if (w.mode === 'cave') {
        where = w.name
        subMeta = w.vaultOpen ? 'Vault opened' : w.caveFought ? 'Path clear' : 'Star Chamber'
        goalLabel = w.vaultOpen
          ? 'Surface · return with your haul'
          : w.caveFought
            ? 'Open the Star Chamber vault'
            : 'Explore · The Star Chamber'
      } else {
        where = w.name
        subMeta = w.sub.split('·')[0].trim()
        goalLabel = w.vaultOpen ? 'Board your ship to return' : 'Descend · ' + w.caveName
      }
    } else if (sea) {
      where = 'At Sea'
      subMeta = 'Day ' + dayOf(s)
      goalLabel = desc || 'Open sea · chart your course'
      mapAction = 'passages'
    } else if (s.skiff) {
      where = 'Skiff · ' + (ports[regionOf(s)]?.name ?? 'At Sea')
      subMeta = 'Day ' + dayOf(s)
      goalLabel = desc || 'Row to shore or return to your ship'
      mapAction = 'map'
    } else if (game.swimming) {
      where = ports[s.port]?.name ?? ports[regionOf(s)]?.name ?? 'At Sea'
      subMeta = 'Swimming'
      goalLabel = desc || 'Swim for shore'
      mapAction = 'map'
    } else {
      where = ports[s.port]?.name ?? ports[regionOf(s)]?.name ?? 'Port'
      subMeta = 'Day ' + dayOf(s)
      goalLabel = desc || 'Explore the harbour'
      mapAction = 'map'
    }
    if (whereEl.textContent !== where) whereEl.textContent = where
    if (subMetaEl.textContent !== subMeta) subMetaEl.textContent = subMeta
    // The purse counts to its new total.
    if (shownCoins === null || calm.matches) shownCoins = s.coins
    else if (shownCoins !== s.coins) {
      const step = (s.coins - shownCoins) * 0.16
      shownCoins = Math.abs(s.coins - shownCoins) < 0.6 ? s.coins : shownCoins + step
    }
    const purse = String(Math.round(shownCoins))
    if (purseVal.textContent !== purse) {
      if (heaped(purse) !== heaped(purseVal.textContent))
        purseVal.previousElementSibling.outerHTML = heap(Number(purse))
      purseVal.textContent = purse
    }
    if (objEl.textContent !== goalLabel) objEl.textContent = goalLabel
    // Out of doors the bearing strip names the place and how far it is.
    objBtn.hidden = !fight && !s.wild && !s.room
    objBtn.dataset.a = fight ? 'menu' : mapAction
    mapBtn.dataset.a = strip.dataset.a = mapAction

    // Dynamic status seals (only rendered when meaningful!)
    const specimenCount = Object.values(s.bourse?.stones ?? {}).filter((p) => p?.owner === 'you').length
    const cargoCount = occupied(s)
    bagPip.hidden = !(specimenCount || cargoCount)

    const seals = []
    if (fight) {
      seals.push(['vital', 'Health ' + fight.hp + ' of ' + fight.full])
      if (fight.guardLock) seals.push(['warn', 'Guard broken'])
      else if (fight.combo >= 2) seals.push(['gold', 'Chain ×' + fight.combo])
    } else {
      if (s.alarm) seals.push(['warn', 'Watch alert'])
      if (game.chainUntil > s.time && game.roofChain >= 2) seals.push(['gold', 'Roof run ×' + game.roofChain])
      else if (onRoof) seals.push(['teal', 'Rooftops'])
      else if (game.creep) seals.push(['teal', 'Unseen'])
      if (life.health < 85) seals.push(['warn', 'Vitality ' + Math.round(life.health) + '%'])
      if (game.swimming && life.breath < 98) seals.push(['teal', 'Breath ' + Math.round(life.breath) + '%'])
      if (roughSea) seals.push(['warn', air.title])
      if (sea && h.chain >= 1) seals.push(['gold', 'Crest ×' + h.chain])
      if (sea && h.water < 28) seals.push(['warn', 'Low water'])
      if (sea && h.food < 28) seals.push(['warn', 'Low food'])
      if (sea && h.hull < 30) seals.push(['warn', 'Hull'])
      if (specimenCount)
        seals.push(['gold', specimenCount + (specimenCount === 1 ? ' specimen' : ' specimens')])
      else if (cargoCount) seals.push(['muted', cargoCount + ' cargo'])
    }
    const sealHtml = seals.map(([tone, txt]) => `<span class="asSeal ${tone}">${txt}</span>`).join('')
    if (sealHtml !== lastSeals) {
      lastSeals = sealHtml
      sealsEl.innerHTML = sealHtml
      sealsEl.hidden = !seals.length
    }

    // Grounded bottom-center [E] interaction prompt (hidden during fight)
    const a = !fight && game.action
    promptBtn.hidden = !a
    if (a && promptText.textContent !== a[0]) promptText.textContent = a[0]

    // Circular Brass & Enamel Sea Dials + Wind Rose & Swell Alidade
    seaDeck.hidden = !sea
    if (sea) {
      for (const k of ['water', 'food', 'hull']) {
        const d = dials[k]
        const maxV = k === 'water' ? capacity(h) : 100
        const cur = Math.ceil(h[k])
        const frac = clamp(h[k] / maxV, 0, 1)
        d.arc.style.strokeDasharray = `${(SEA_ARC * frac).toFixed(1)} 200`
        d.val.textContent = String(cur)
        d.el.classList.toggle('crit', frac < 0.25)
        if (d.prev != null && cur !== d.prev) {
          const diff = cur - d.prev
          clearTimeout(d.timer)
          d.timer = flashDelta(d.delta, diff, (fn) => setTimeout(fn, 1500))
        }
        d.prev = cur
      }
      const trimWord = trims[h.mode] ?? 'Full'
      if (trimBtn.textContent !== trimWord) trimBtn.textContent = trimWord
      knotsEl.textContent = Math.round(Math.abs(game.speed)) + ' kn'
      airEl.textContent = air.title
      windNeedle.setAttribute('transform', `rotate(${((air.off * 180) / PI).toFixed(1)})`)

      const crestVal = swell(pose)
      const deg = -90 + crestVal * 180
      crestNeedle.setAttribute('transform', `translate(104 50) rotate(${deg.toFixed(1)})`)
      const hot = game.cool <= 0 && h.mode !== 1 && game.speed > 4 && crestVal > 0.78
      seaDeck.classList.toggle('crestHot', hot)
      crestLbl.textContent =
        game.cool > 0 ? 'Gust ' + game.cool.toFixed(1) + 's' : hot ? 'Gust · Space' : 'Swell'
    }

    // Bottom-right engraved keycap bar (including crisp combat bindings during fights)
    const keyHtml = fight
      ? '<kbd>F</kbd><span>Strike</span><kbd>Space</kbd><span>Dodge</span><kbd>R</kbd><span>Guard</span><kbd>Q</kbd><span>' +
        (fight.lock ? 'Free' : 'Lock') +
        '</span><kbd>E</kbd><span>Switch</span>'
      : s.room
        ? '<kbd>E</kbd><span>Speak</span><kbd>R</kbd><span>Leave</span><kbd>M</kbd><span>Map</span>'
        : s.wild
          ? s.wild.mode === 'cave'
            ? `<kbd>Space</kbd><span>Jump</span><kbd>Shift</kbd><span>Roll</span><kbd>F</kbd><span>${toolOf(s).does}</span><kbd>R</kbd><span>Surface</span>`
            : `<kbd>Space</kbd><span>Jump</span><kbd>F</kbd><span>${toolOf(s).does}</span><kbd>B</kbd><span>Hold</span><kbd>M</kbd><span>Chart</span>`
          : s.skiff
            ? '<kbd>W A D</kbd><span>Row</span><kbd>E</kbd><span>Land</span><kbd>M</kbd><span>Map</span>'
            : game.swimming
              ? '<kbd>W A S D</kbd><span>Swim</span><kbd>Space</kbd><span>Kick</span><kbd>Q</kbd><span>Shore</span>'
              : sea
                ? '<kbd>W A D</kbd><span>Sail</span><kbd>Space</kbd><span>Gust</span><kbd>F</kbd><span>Trim</span><kbd>Z</kbd><span>Glass</span><kbd>M</kbd><span>Chart</span>'
                : `<kbd>Space</kbd><span>Jump</span><kbd>F</kbd><span>${toolOf(s).does}</span><kbd>C</kbd><span>Sneak</span><kbd>M</kbd><span>Map</span>`
    if (keyHtml !== lastKeys) {
      lastKeys = keyHtml
      keysEl.innerHTML = keyHtml
    }
  }

  // The same card Helm uses, in this interface's colours.
  function arrive(area, s, indoors) {
    if (!astrolabeActive() || indoors || hud.hidden) return
    const el = landCard(area, s, root)
    if (el) setTimeout(() => el.remove(), 3200)
  }

  return { frame, notice, arrive }
}
