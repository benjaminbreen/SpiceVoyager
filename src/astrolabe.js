// Astrolabe: horological brass & enamel instruments, editorial folio typography,
// reactive 7-mood 3D portrait medallion, curved vitals arcs, and circular sea dials.
import { people, bearing, wrap, clamp } from './world.js'
import { allPorts as ports } from './coasts.js'
import { dayOf } from './factors.js'
import { face, moodFace } from './portraits.js'
import { nightKey } from './windrose.js'
import { cut } from './prints.js'
import { occupied } from './hold.js'
import { capacity, swell, trims } from './passage.js'
import { reading } from './squalls.js'
import { vitality } from './survival.js'
import { surfaceAt } from './parkour.js'
import { caveRooms, caveLinks, wildSpots } from './caverns.js'

const { sin, cos, PI } = Math

export const astrolabeActive = () => document.body.dataset.hud === 'astrolabe'

export function dressAstrolabe(cfg) {
  if (cfg.layout === 'astrolabe') document.body.dataset.hud = 'astrolabe'
}

const iconSvg = {
  map: '<path d="M3 6.2 8.5 4l7 2.4L21 4.2v13.6L15.5 20l-7-2.4L3 19.8Z"/><path d="M8.5 4v13.6M15.5 6.4V20"/>',
  cargo: '<rect x="3.5" y="7" width="17" height="12.5" rx="1.6"/><path d="M3.5 11.5h17M9 7V5.2a3 3 0 0 1 6 0V7M10.5 11.5v2.4h3v-2.4"/>',
  crew: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3.8v4.5M12 15.7v4.5M3.8 12h4.5M15.7 12h4.5M6.2 6.2l3.1 3.1M14.7 14.7l3.1 3.1M17.8 6.2l-3.1 3.1M9.3 14.7l-3.1 3.1"/>',
  settings: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15.5" cy="12" r="2" fill="currentColor"/><circle cx="10.5" cy="17" r="2" fill="currentColor"/>',
  pause: '<path d="M9 5.5v13M15 5.5v13"/>',
  coin: '<circle cx="10" cy="10" r="7.4"/><circle cx="10" cy="10" r="4.6" stroke-dasharray="2 2"/><path d="M10 6.8v6.4M7.8 10h4.4"/>',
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
        `<button type="button" class="asHeroBtn" data-a="hero-${i}" aria-pressed="${i === id}" aria-label="Play as ${p.name}">${face({ hero: i })}<span>${p.name.split(' ')[0]}</span></button>`,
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
    <nav class="asActions" aria-label="Voyages">${
      save
        ? go('continue', 'Continue', true) +
          go('atlas', 'New voyage') +
          `<small>${people[save.id].name} · ${ports[save.port]?.name ?? 'At sea'}</small>`
        : go('atlas', 'Set sail', true)
    }</nav>
  </section>
</div>`
}

export function drawAstrolabeCompass(canvas, s, goal) {
  const ctx = canvas.getContext('2d')
  const w = canvas.width,
    h = canvas.height,
    cx = w / 2,
    cy = h / 2,
    R = w * 0.455
  ctx.clearRect(0, 0, w, h)

  // Deep Prussian-indigo enamel face
  const bg = ctx.createRadialGradient(cx - R * 0.18, cy - R * 0.2, R * 0.06, cx, cy, R)
  bg.addColorStop(0, '#132a36')
  bg.addColorStop(0.72, '#0b1922')
  bg.addColorStop(1, '#061017')
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, PI * 2)
  ctx.fillStyle = bg
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, R - 4, 0, PI * 2)
  ctx.clip()

  if (s.wild) {
    const scale = s.wild.mode === 'cave' ? 3.2 : 4.2
    const toX = (x) => cx + (x - s.x) * scale
    const toY = (z) => cy + (z - s.z) * scale
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-s.yaw)
    ctx.translate(-cx, -cy)
    if (s.wild.mode === 'cave') {
      ctx.strokeStyle = 'rgba(92, 189, 176, 0.42)'
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      for (const [ia, ib] of caveLinks) {
        const a = caveRooms[ia],
          b = caveRooms[ib]
        ctx.beginPath()
        ctx.moveTo(toX(a.x), toY(a.z))
        ctx.lineTo(toX(b.x), toY(b.z))
        ctx.stroke()
      }
      for (const r of caveRooms) {
        ctx.beginPath()
        ctx.arc(toX(r.x), toY(r.z), r.r * scale * 0.85, 0, PI * 2)
        ctx.fillStyle = r.id === 'vault' ? 'rgba(92, 189, 176, 0.26)' : 'rgba(42, 88, 102, 0.34)'
        ctx.fill()
        ctx.strokeStyle = r.id === 'vault' ? '#7ce2d4' : 'rgba(214, 178, 104, 0.52)'
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
    } else {
      ctx.beginPath()
      ctx.arc(toX(0), toY(0), 23.5 * scale, 0, PI * 2)
      ctx.fillStyle = 'rgba(214, 178, 104, 0.2)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(214, 178, 104, 0.65)'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    for (const spot of wildSpots(s.wild)) {
      ctx.beginPath()
      ctx.arc(toX(spot.x), toY(spot.z), spot.kind === 'vault' ? 6 : 4.2, 0, PI * 2)
      ctx.fillStyle =
        spot.kind === 'vault' ? '#edd395' : spot.kind === 'descend' ? '#6cd8cc' : '#d6b268'
      ctx.fill()
    }
    ctx.restore()
  } else {
    // Engraved astrolabe altitude arcs & subtle 8-point mariner's star watermark
    ctx.strokeStyle = 'rgba(214, 178, 104, 0.13)'
    ctx.lineWidth = 1.1
    for (const f of [0.34, 0.66]) {
      ctx.beginPath()
      ctx.arc(cx, cy, R * f, 0, PI * 2)
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-s.yaw)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      const len = i % 2 === 0 ? R * 0.58 : R * 0.38
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(sin(a - 0.12) * len * 0.28, -cos(a - 0.12) * len * 0.28)
      ctx.lineTo(sin(a) * len, -cos(a) * len)
      ctx.lineTo(sin(a + 0.12) * len * 0.28, -cos(a + 0.12) * len * 0.28)
      ctx.closePath()
      ctx.fillStyle = i === 0 ? 'rgba(209, 87, 71, 0.26)' : 'rgba(214, 178, 104, 0.08)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(214, 178, 104, 0.16)'
      ctx.stroke()
    }
    ctx.restore()

    if (goal) {
      const off = wrap(bearing(s, goal) - s.yaw)
      const distNorm = Math.min(0.76, Math.hypot(goal.x - s.x, goal.z - s.z) / 55)
      const gx = cx + sin(off) * R * Math.max(0.24, distNorm)
      const gy = cy - cos(off) * R * Math.max(0.24, distNorm)
      // Delicate sighting hairline from center to objective
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(gx, gy)
      ctx.strokeStyle = 'rgba(108, 216, 204, 0.32)'
      ctx.lineWidth = 1.4
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(gx, gy, 6.2, 0, PI * 2)
      ctx.fillStyle = '#63c9bd'
      ctx.fill()
      ctx.strokeStyle = '#efe5cf'
      ctx.lineWidth = 1.8
      ctx.stroke()
    }
  }

  // Subtle curved crystal glass reflection arc at top-left
  const gloss = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.3, cy + R * 0.2)
  gloss.addColorStop(0, 'rgba(245, 236, 214, 0.09)')
  gloss.addColorStop(0.45, 'rgba(245, 236, 214, 0.01)')
  gloss.addColorStop(1, 'rgba(245, 236, 214, 0)')
  ctx.fillStyle = gloss
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  // Outer engraved double brass bezel & degree ticks
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, PI * 2)
  ctx.strokeStyle = '#caa256'
  ctx.lineWidth = 3.2
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, R - 5.5, 0, PI * 2)
  ctx.strokeStyle = 'rgba(214, 178, 104, 0.38)'
  ctx.lineWidth = 1.1
  ctx.stroke()

  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18 - s.yaw
    const major = i % 9 === 0
    const len = major ? 11 : i % 3 === 0 ? 6.5 : 3.5
    ctx.beginPath()
    ctx.moveTo(cx + sin(a) * (R - 2.5), cy - cos(a) * (R - 2.5))
    ctx.lineTo(cx + sin(a) * (R - 2.5 - len), cy - cos(a) * (R - 2.5 - len))
    ctx.strokeStyle = i === 0 ? '#e06452' : major ? '#edd395' : 'rgba(214, 178, 104, 0.45)'
    ctx.lineWidth = major ? 2.2 : 1.1
    ctx.stroke()
  }

  // Engraved cardinal glyphs (N in vermilion-gold, E/S/W muted brass)
  const cardinals = [
    ['N', 0, '#f2d38a'],
    ['E', PI / 2, 'rgba(214, 178, 104, 0.62)'],
    ['S', PI, 'rgba(214, 178, 104, 0.62)'],
    ['W', -PI / 2, 'rgba(214, 178, 104, 0.62)'],
  ]
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [ch, off, col] of cardinals) {
    const a = off - s.yaw
    ctx.fillStyle = col
    ctx.font = ch === 'N' ? '600 15px Georgia, serif' : '500 11px Georgia, serif'
    ctx.fillText(ch, cx + sin(a) * (R - 22), cy - cos(a) * (R - 22))
  }

  // Center gilded alidade chevron pin
  ctx.beginPath()
  ctx.arc(cx, cy, 11.5, 0, PI * 2)
  ctx.fillStyle = '#0e202b'
  ctx.fill()
  ctx.strokeStyle = '#d6b268'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx, cy - 7.5)
  ctx.lineTo(cx + 4.8, cy + 5.2)
  ctx.lineTo(cx, cy + 2.4)
  ctx.lineTo(cx - 4.8, cy + 5.2)
  ctx.closePath()
  ctx.fillStyle = '#edd395'
  ctx.fill()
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
      <button type="button" class="asPortraitWrap" data-a="kit" data-mood="calm" aria-label="Traveler status & wardrobe" title="Traveler status">
        <div class="asPortraitWell"></div>
        ${portraitBezelSvg()}
      </button>
      <div class="asLedger">
        <div class="asTitleRow">
          <span class="asWhere"></span>
          <span class="asSubMeta"></span>
          <span class="asPurse"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">${iconSvg.coin}</svg><b>0</b><em class="asCoinDelta" hidden></em></span>
        </div>
        <div class="asRule" aria-hidden="true"><span></span><i>◇</i><span></span></div>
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
  const mapBtn = root.querySelector('[data-a="map"]')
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
    const roughSea = sea && (air.state === 'squall' || air.state === 'front')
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
    portraitBtn.dataset.a = !fight && !sea && !s.wild && s.port >= 0 ? 'kit' : 'bag'

    // Curved concentric enamel arcs around portrait bezel
    const vitalFrac = fight ? clamp(fight.hp / 8, 0, 1) : clamp(life.health / 100, 0, 1)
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
    let where, subMeta, goalLabel, mapAction = 'map'
    if (fight) {
      where = fight.title || 'Skirmish'
      subMeta = fight.sub || 'HP ' + fight.hp + ' / 8'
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
      mapAction = 'bag'
    } else if (sea) {
      where = 'At Sea'
      subMeta = 'Day ' + dayOf(s)
      goalLabel = desc || 'Open sea · chart your course'
      mapAction = 'passages'
    } else {
      where = ports[s.port]?.name ?? 'Port'
      subMeta = 'Day ' + dayOf(s)
      goalLabel = desc || 'Explore the harbour'
      mapAction = 'map'
    }
    if (whereEl.textContent !== where) whereEl.textContent = where
    if (subMetaEl.textContent !== subMeta) subMetaEl.textContent = subMeta
    if (purseVal.textContent !== String(s.coins)) purseVal.textContent = String(s.coins)
    if (objEl.textContent !== goalLabel) objEl.textContent = goalLabel
    objBtn.dataset.a = fight ? 'menu' : mapAction
    mapBtn.dataset.a = mapAction

    // Dynamic status seals (only rendered when meaningful!)
    const specimenCount = Object.values(s.bourse?.stones ?? {}).filter((p) => p?.owner === 'player').length
    const cargoCount = occupied(s)
    bagPip.hidden = !(specimenCount || cargoCount)

    const seals = []
    if (fight) {
      seals.push(['vital', 'Vitality ' + fight.hp + '/8'])
      if (fight.guardLock) seals.push(['warn', 'Guard broken'])
      else if (fight.combo >= 2) seals.push(['gold', 'Chain ×' + fight.combo])
    } else {
      if (s.alarm) seals.push(['warn', 'Watch alert'])
      if (onRoof) seals.push(['teal', 'Rooftops'])
      else if (game.creep) seals.push(['teal', 'Unseen'])
      if (life.health < 85) seals.push(['warn', 'Vitality ' + Math.round(life.health) + '%'])
      if (game.swimming && life.breath < 98) seals.push(['teal', 'Breath ' + Math.round(life.breath) + '%'])
      if (roughSea) seals.push(['warn', air.title])
      if (sea && h.chain >= 1) seals.push(['gold', 'Crest ×' + h.chain])
      if (sea && h.water < 28) seals.push(['warn', 'Low water'])
      if (sea && h.food < 28) seals.push(['warn', 'Low food'])
      if (sea && h.hull < 30) seals.push(['warn', 'Hull'])
      if (specimenCount) seals.push(['gold', specimenCount + (specimenCount === 1 ? ' specimen' : ' specimens')])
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
      crestLbl.textContent = game.cool > 0 ? 'Gust ' + game.cool.toFixed(1) + 's' : hot ? 'Gust · Space' : 'Swell'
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
            ? '<kbd>Space</kbd><span>Dash</span><kbd>F</kbd><span>Staff</span><kbd>B</kbd><span>Satchel</span><kbd>R</kbd><span>Surface</span>'
            : '<kbd>Space</kbd><span>Jump</span><kbd>F</kbd><span>Staff</span><kbd>B</kbd><span>Hold</span><kbd>M</kbd><span>Chart</span>'
          : sea
            ? '<kbd>W A D</kbd><span>Sail</span><kbd>Space</kbd><span>Gust</span><kbd>F</kbd><span>Trim</span><kbd>M</kbd><span>Chart</span>'
            : '<kbd>Space</kbd><span>Jump</span><kbd>F</kbd><span>Staff</span><kbd>C</kbd><span>Sneak</span><kbd>M</kbd><span>Map</span>'
    if (keyHtml !== lastKeys) {
      lastKeys = keyHtml
      keysEl.innerHTML = keyHtml
    }
  }

  return { frame, notice }
}
