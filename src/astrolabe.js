// Astrolabe: translucent abyssal-slate glass, antique brass hairlines, circular
// brass icon medallions, double-ruled cartouche banners, and ornate radar dial.
import { people, bearing, wrap } from './world.js'
import { allPorts as ports } from './coasts.js'
import { dayOf } from './factors.js'
import { face } from './portraits.js'
import { nightKey } from './windrose.js'
import { cut } from './prints.js'
import { occupied } from './hold.js'
import { capacity, swell, trims } from './passage.js'
import { reading } from './squalls.js'
import { caveRooms, caveLinks, wildSpots } from './caverns.js'

const { sin, cos, PI } = Math

export const astrolabeActive = () => document.body.dataset.hud === 'astrolabe'

export function dressAstrolabe(cfg) {
  if (cfg.layout === 'astrolabe') document.body.dataset.hud = 'astrolabe'
}

const iconSvg = {
  map: '<path d="M3 6.2 8.5 4l7 2.4L21 4.2v13.6L15.5 20l-7-2.4L3 19.8Z"/><path d="M8.5 4v13.6M15.5 6.4V20"/>',
  cargo: '<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M3.5 11.5h17M9 7V5.2a3 3 0 0 1 6 0V7M10.5 11.5v2.4h3v-2.4"/>',
  crew: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3.8v4.5M12 15.7v4.5M3.8 12h4.5M15.7 12h4.5M6.2 6.2l3.1 3.1M14.7 14.7l3.1 3.1M17.8 6.2l-3.1 3.1M9.3 14.7l-3.1 3.1"/>',
  settings: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15.5" cy="12" r="2" fill="currentColor"/><circle cx="10.5" cy="17" r="2" fill="currentColor"/>',
  pause: '<path d="M9 5.5v13M15 5.5v13"/>',
}
const medallion = (action, tip, svgKey, badge = '') =>
  `<button type="button" class="asMed" data-a="${action}" aria-label="${tip}" title="${tip}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconSvg[svgKey]}</svg>${badge ? `<i class="asBadge">${badge}</i>` : ''}</button>`

const crestMark =
  '<svg class="asCrestSvg" viewBox="0 0 80 34" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><circle cx="40" cy="17" r="11"/><circle cx="40" cy="17" r="4.5"/><path d="M40 2v30M10 17h17M53 17h17M32 9l16 16M48 9 32 25"/><circle cx="23" cy="17" r="1.6" fill="currentColor"/><circle cx="57" cy="17" r="1.6" fill="currentColor"/></svg>'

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
  <header class="asHeroHead">${crestMark}<h1>Monsoon</h1><p class="asSub"><span></span>Early Modern Spice &amp; Drug Trade<span></span></p></header>
  <section class="asDock">
    <div class="asCast" role="group" aria-label="Choose your traveler">${cast}</div>
    <div class="asBio">
      <div class="asEyebrow">${h.role} · ${h.origin}</div>
      <h2>${h.name}</h2>
      <p>${h.story}</p>
      <div class="asPerk"><i>◆</i> ${h.perk}</div>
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
    R = w * 0.46
  ctx.clearRect(0, 0, w, h)

  // Deep abyssal disc background
  const bg = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R)
  bg.addColorStop(0, '#102937')
  bg.addColorStop(1, '#07161f')
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, PI * 2)
  ctx.fillStyle = bg
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, R - 3, 0, PI * 2)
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
      // Connected subterranean chambers & glowing corridors
      ctx.strokeStyle = 'rgba(72, 168, 186, 0.45)'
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
        ctx.fillStyle = r.id === 'vault' ? 'rgba(56, 198, 190, 0.28)' : 'rgba(46, 102, 122, 0.34)'
        ctx.fill()
        ctx.strokeStyle = r.id === 'vault' ? '#6ef2e8' : 'rgba(218, 184, 108, 0.55)'
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
    } else {
      // Desert island coastline circle
      ctx.beginPath()
      ctx.arc(toX(0), toY(0), 23.5 * scale, 0, PI * 2)
      ctx.fillStyle = 'rgba(209, 178, 118, 0.22)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(218, 184, 108, 0.65)'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    // Landmark pips (vault, caches, cave mouth, boat)
    for (const spot of wildSpots(s.wild)) {
      ctx.beginPath()
      ctx.arc(toX(spot.x), toY(spot.z), spot.kind === 'vault' ? 6 : 4.2, 0, PI * 2)
      ctx.fillStyle =
        spot.kind === 'vault' ? '#f5d27a' : spot.kind === 'descend' ? '#3ef0e8' : '#d8b366'
      ctx.fill()
    }
    ctx.restore()
  } else {
    // Subtle nautical rhumb lines & concentric rings
    ctx.strokeStyle = 'rgba(130, 196, 206, 0.14)'
    ctx.lineWidth = 1.2
    for (const f of [0.35, 0.68]) {
      ctx.beginPath()
      ctx.arc(cx, cy, R * f, 0, PI * 2)
      ctx.stroke()
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 - s.yaw
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + sin(a) * R, cy - cos(a) * R)
      ctx.stroke()
    }
    // Objective marker on compass rim
    if (goal) {
      const off = wrap(bearing(s, goal) - s.yaw)
      const distNorm = Math.min(0.8, Math.hypot(goal.x - s.x, goal.z - s.z) / 55)
      const gx = cx + sin(off) * R * Math.max(0.22, distNorm)
      const gy = cy - cos(off) * R * Math.max(0.22, distNorm)
      ctx.beginPath()
      ctx.arc(gx, gy, 7, 0, PI * 2)
      ctx.fillStyle = '#38c6be'
      ctx.fill()
      ctx.strokeStyle = '#f5e6c4'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }
  ctx.restore()

  // Outer antique-gold bezel & fine degree ticks
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, PI * 2)
  ctx.strokeStyle = '#d8b468'
  ctx.lineWidth = 3.2
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, R - 5, 0, PI * 2)
  ctx.strokeStyle = 'rgba(216, 180, 104, 0.34)'
  ctx.lineWidth = 1.2
  ctx.stroke()
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18 - s.yaw
    const major = i % 9 === 0
    const len = major ? 12 : i % 3 === 0 ? 7 : 4
    ctx.beginPath()
    ctx.moveTo(cx + sin(a) * (R - 2), cy - cos(a) * (R - 2))
    ctx.lineTo(cx + sin(a) * (R - 2 - len), cy - cos(a) * (R - 2 - len))
    ctx.strokeStyle = major ? '#f3d78f' : 'rgba(216, 180, 104, 0.55)'
    ctx.lineWidth = major ? 2.4 : 1.3
    ctx.stroke()
  }
  // Cardinal N glyph
  const na = -s.yaw
  ctx.fillStyle = '#f5d98e'
  ctx.font = 'bold 16px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('N', cx + sin(na) * (R - 22), cy - cos(na) * (R - 22))

  // Center golden player directional chevron medallion
  ctx.beginPath()
  ctx.arc(cx, cy, 13, 0, PI * 2)
  ctx.fillStyle = '#153442'
  ctx.fill()
  ctx.strokeStyle = '#e5c171'
  ctx.lineWidth = 2.2
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx, cy - 8)
  ctx.lineTo(cx + 5.5, cy + 6)
  ctx.lineTo(cx, cy + 3)
  ctx.lineTo(cx - 5.5, cy + 6)
  ctx.closePath()
  ctx.fillStyle = '#f6dfa0'
  ctx.fill()
}

export function mountAstrolabe(hud) {
  const root = document.createElement('div')
  root.className = 'asHud'
  root.innerHTML = `
    <div class="asTopLeft">
      <div class="asPlate asLoc"><span class="asWhere"></span><span class="asMeta"></span></div>
      <button type="button" class="asPlate asObj" data-a="map"><i>◆</i><span class="asObjText"></span></button>
    </div>
    <nav class="asOrbit" aria-label="Voyage actions">
      ${medallion('map', 'Chart & map (M)', 'map')}
      ${medallion('bag', 'Cargo & specimens (B)', 'cargo')}
      ${medallion('co:offers', 'Captains & crew (N)', 'crew')}
      ${medallion('settings', 'Settings', 'settings')}
      ${medallion('menu', 'Menu (Esc)', 'pause')}
    </nav>
    <div class="asCartouche" role="status" aria-live="polite" hidden><span></span></div>
    <button type="button" class="asPrompt" data-a="act" hidden><kbd>E</kbd><span></span></button>
    <div class="asSea" hidden>
      <div class="asBars">
        <div class="asBar" data-k="water"><small>Water</small><i><b></b></i><span></span></div>
        <div class="asBar" data-k="food"><small>Food</small><i><b></b></i><span></span></div>
        <div class="asBar" data-k="hull"><small>Hull</small><i><b></b></i><span></span></div>
      </div>
      <div class="asSailRow">
        <button type="button" class="asTrim" data-a="trim">Full</button>
        <div class="asCrest"><span>Crest</span><i><b></b></i></div>
      </div>
    </div>
    <div class="asKeys"></div>`
  hud.appendChild(root)

  const whereEl = root.querySelector('.asWhere')
  const metaEl = root.querySelector('.asMeta')
  const objBtn = root.querySelector('.asObj')
  const objEl = root.querySelector('.asObjText')
  const cartouche = root.querySelector('.asCartouche')
  const cartText = cartouche.querySelector('span')
  const promptBtn = root.querySelector('.asPrompt')
  const promptText = promptBtn.querySelector('span')
  const seaBox = root.querySelector('.asSea')
  const trimBtn = root.querySelector('.asTrim')
  const crestBox = root.querySelector('.asCrest')
  const crestPin = crestBox.querySelector('b')
  const crestLabel = crestBox.querySelector('span')
  const keysEl = root.querySelector('.asKeys')
  const mapBtn = root.querySelector('[data-a="map"]')
  const bars = Object.fromEntries(
    ['water', 'food', 'hull'].map((k) => {
      const el = root.querySelector(`.asBar[data-k="${k}"]`)
      return [k, { el, fill: el.querySelector('b'), num: el.querySelector('span') }]
    }),
  )

  let toastTimer = 0
  let lastKeys = ''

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
    root.hidden = !on || !!game.fight
    if (!on || game.fight) return
    const s = game.s,
      h = s.ship,
      sea = s.port < 0 && !s.wild && !s.skiff

    // Top-left place & status
    let where, meta, goalLabel, mapAction = 'map'
    if (s.wild) {
      const w = s.wild
      if (w.mode === 'cave') {
        where = w.name
        meta = (w.caveFought ? 'Guardians cleared' : 'Crystal Hall guarded') + ' · ' + (w.vaultOpen ? 'Vault opened' : 'Vault sealed')
        goalLabel = w.vaultOpen ? 'Surface · return with your haul' : w.caveFought ? 'Open the Star Chamber vault' : 'Explore · The Star Chamber'
      } else {
        where = w.name
        meta = w.sub.split('·')[0].trim() + ' · ' + s.coins + ' silver'
        goalLabel = w.vaultOpen ? 'Board your ship to return' : 'Descend · ' + w.caveName
      }
      mapAction = 'bag'
    } else if (sea) {
      const air = reading(s)
      where = 'At Sea'
      meta =
        'Day ' +
        dayOf(s) +
        ' · ' +
        Math.round(Math.abs(game.speed)) +
        ' kn' +
        (air.state !== 'fair' ? ' · ' + air.title : '')
      goalLabel = desc || 'Open sea · chart your course'
      mapAction = 'passages'
    } else {
      where = ports[s.port]?.name ?? 'Port'
      meta = 'Day ' + dayOf(s) + ' · ' + s.coins + ' silver' + (occupied(s) ? ' · ' + occupied(s) + ' cargo' : '')
      goalLabel = desc || 'Explore the harbour'
      mapAction = 'map'
    }
    if (whereEl.textContent !== where) whereEl.textContent = where
    if (metaEl.textContent !== meta) metaEl.textContent = meta
    if (objEl.textContent !== goalLabel) objEl.textContent = goalLabel
    objBtn.dataset.a = mapAction
    mapBtn.dataset.a = mapAction

    // Grounded bottom-center [E] interaction prompt
    const a = game.action
    promptBtn.hidden = !a
    if (a && promptText.textContent !== a[0]) promptText.textContent = a[0]

    // Sea telemetry strip
    seaBox.hidden = !sea
    if (sea) {
      for (const k of ['water', 'food', 'hull']) {
        const maxV = k === 'water' ? capacity(h) : 100
        const pct = Math.max(0, Math.min(100, Math.round((h[k] / maxV) * 100)))
        bars[k].fill.style.width = pct + '%'
        bars[k].num.textContent = Math.ceil(h[k])
        bars[k].el.classList.toggle('low', pct < 25)
      }
      const trimWord = trims[h.mode] ?? 'Full'
      if (trimBtn.textContent !== trimWord) trimBtn.textContent = trimWord
      const crestVal = swell(pose)
      crestPin.style.left = (crestVal * 100).toFixed(1) + '%'
      const hot = game.cool <= 0 && h.mode !== 1 && game.speed > 4 && crestVal > 0.78
      crestBox.classList.toggle('hot', hot)
      crestLabel.textContent = game.cool > 0 ? 'Gust ' + game.cool.toFixed(1) + 's' : hot ? 'Gust now!' : 'Crest'
    }

    // Bottom-right grounded keycap bar
    const keyHtml = s.wild
      ? s.wild.mode === 'cave'
        ? '<kbd>SPACE</kbd><span>Dash</span><kbd>F</kbd><span>Staff</span><kbd>B</kbd><span>Satchel</span><kbd>R</kbd><span>Surface</span>'
        : '<kbd>SPACE</kbd><span>Jump</span><kbd>F</kbd><span>Staff</span><kbd>B</kbd><span>Hold</span><kbd>M</kbd><span>Chart</span>'
      : sea
        ? '<kbd>W A D</kbd><span>Sail</span><kbd>SPACE</kbd><span>Gust</span><kbd>F</kbd><span>Trim</span><kbd>M</kbd><span>Chart</span>'
        : '<kbd>SPACE</kbd><span>Jump</span><kbd>F</kbd><span>Staff</span><kbd>C</kbd><span>Sneak</span><kbd>M</kbd><span>Map</span>'
    if (keyHtml !== lastKeys) {
      lastKeys = keyHtml
      keysEl.innerHTML = keyHtml
    }
  }

  return { frame, notice }
}
