import { furnishings } from './seaChest.js'
import { extent, shapes } from './rigid.js'
import { bearing, clamp, dist } from './world.js'
import { filling } from './specials.js'

// Use the opponent's apparent height, not a fixed screen partition. The neutral
// band and the outside of the capture area both give an ordinary assisted hit.
export function readAim(x, y, top, base, prior) {
  const size = Math.max(54, base.y - top.y)
  const height = (base.y - y) / size
  const center = base.x + (top.x - base.x) * clamp(height, 0, 1)
  const side = (x - center) / size
  if (Math.abs(side) > 1.36 || height < -0.55 || height > 1.7) return null
  const zone =
    height > (prior?.zone === 'high' ? 0.65 : 0.71)
      ? 'high'
      : height < (prior?.zone === 'low' ? 0.39 : 0.33)
        ? 'low'
        : 'mid'
  const dir = Math.abs(side) > (prior?.dir ? 0.085 : 0.13) ? Math.sign(side) : 0
  return { zone, dir }
}
export function flick(aim, dx, dy, ms, size) {
  if (ms > 170 || ms < 0 || Math.hypot(dx, dy) < clamp(size * 0.29, 34, 86)) return aim
  const zone = Math.abs(dy) > Math.abs(dx) * 0.85 ? (dy < 0 ? 'high' : 'low') : (aim?.zone ?? 'mid')
  return { zone, dir: Math.abs(dx) > Math.abs(dy) * 0.65 ? Math.sign(dx) : aim?.dir || 0 }
}
function pickCargo(g, view, x, y) {
  const s = g.s,
    st = g.local
  if (s.holding || st?.room || st?.held || g.motion || g.jumpCount || s.port < 0) return
  if (s.wild) {
    for (const b of furnishings(s.wild).cases) {
      if (dist(s, b) > 2.1 || ((b.id === 'stash' || b.id === 'strongbox') && !s.wild.stash)) continue
      const q = view.project(b.x, b.y + 0.4 * b.size, b.z)
      const radius = Math.abs(q.y - view.project(b.x, b.y + 1.1 * b.size, b.z).y)
      if (q.visible && Math.hypot(x - q.x, y - q.y) < Math.max(15, radius))
        return { zone: 'low', dir: 0, yaw: bearing(s, b), prop: true }
    }
    return
  }
  let best,
    score = 1
  const cargo = ((s.country ? s.waters?.inland : s.waters?.loose) ?? [])
    .filter((o) => !o.gone && !o.held && !o.stem && !shapes[o.kind].litter)
    .map((o) => ({ body: { position: o }, h: extent(o).h }))
  for (const o of [...(st?.port === s.port ? st.objects : []), ...cargo]) {
    const p = o.body.position
    if (o.broken || dist(s, p) > 2.07 || Math.abs(p.y - s.y) > 1.95) continue
    const q = view.project(p.x, p.y, p.z)
    if (!q.visible) continue
    const radius = Math.max(15, Math.abs(q.y - view.project(p.x, p.y + o.h, p.z).y) * 1.44)
    const d = Math.hypot(x - q.x, y - q.y) / radius
    if (d < score) {
      score = d
      const h = p.y - s.y
      const dir = Math.abs(x - q.x) > radius * 0.25 ? Math.sign(x - q.x) : 0
      best = { zone: h < 0.56 ? 'low' : h > 1.22 ? 'high' : 'mid', dir, yaw: bearing(s, p), prop: true }
    }
  }
  return best
}

export function mouseAim(canvas, view, config, enabled) {
  let press,
    guard = false,
    preview,
    owner,
    focus,
    seen = 0,
    lastWheel = -Infinity,
    x = 0,
    y = 0
  const reticle = document.createElement('div')
  reticle.id = 'swingAim'
  reticle.hidden = true
  reticle.innerHTML =
    '<svg viewBox="0 0 48 48"><circle class="charge" cx="24" cy="24" r="20" pathLength="100"/><path d="M6 19Q8 9 19 6 M29 6Q39 8 42 19 M42 29Q40 39 29 42 M19 42Q9 40 6 29"/><path class="stroke" d="M12 27Q22 16 36 24l-5 -5 M36 24l-6 3"/><circle cx="24" cy="24" r="1.6"/></svg><span></span>'
  document.body.appendChild(reticle)
  const label = reticle.querySelector('span')
  const guide = document.createElement('i')
  guide.setAttribute('aria-hidden', 'true')
  reticle.appendChild(guide)
  // A short rolling window lets a quick release gesture finish a long charge.
  function gesture(e) {
    const path = press.path
    while (path.length && e.timeStamp - path[0].t > 170) path.shift()
    const first = path[0]
    path.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
    if (!first) return preview
    return flick(preview, e.clientX - first.x, e.clientY - first.y, e.timeStamp - first.t, press.size)
  }
  const active = (g) => enabled() && g.fight && !g.fight.finished && !g.fight.between && !g.fight.result
  const hybrid = (g) => active(g) && g.fight.lock && config.mouseAim === 'Hybrid'
  function hide() {
    reticle.hidden = true
    canvas.classList.remove('aiming')
  }
  function cancel() {
    if (owner) {
      owner.previewAim = null
      owner.windup = null
    }
    owner = focus = preview = press = null
    guard = false
    seen = 0
    hide()
  }
  function sync(g) {
    if (owner !== g || focus !== g.fight?.target) {
      const keepGuard = owner === g && guard
      cancel()
      owner = g
      focus = g.fight?.target
      guard = keepGuard
    }
  }
  function sample(g, e) {
    sync(g)
    x = e.clientX
    y = e.clientY
    if (!hybrid(g) || !focus) return null
    const top = view.project(focus.x, focus.y + (focus.type === 1 ? 2.1 : 1.91), focus.z)
    const base = view.project(focus.x, focus.y, focus.z)
    seen = performance.now()
    preview = readAim(x, y, top, base, preview)
    if (press) press.size = Math.max(54, base.y - top.y)
    return preview
  }
  function down(g, e) {
    if (!enabled() || e.pointerType !== 'mouse') return false
    sync(g)
    const c = g.fight
    if (!c) {
      if (e.button === 0 && config.mouseAim === 'Hybrid' && g.s.port >= 0 && !g.s.room) {
        const aim = pickCargo(g, view, e.clientX, e.clientY)
        if (aim) press = { x: e.clientX, y: e.clientY, prop: aim }
      }
      return false
    }
    if (!active(g)) return true
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    if (e.button === 1) {
      cancel()
      g.press('q')
      return true
    }
    if (e.button === 2) {
      press = null
      g.windup = null
      guard = true
      g.press('r')
      return true
    }
    if (e.button !== 0 || guard) return true
    press = { x: e.clientX, y: e.clientY, size: 140, free: !c.lock, path: [] }
    const same = Math.hypot(x - e.clientX, y - e.clientY) < 3
    const idle = same && seen && performance.now() - seen > 1100
    const prior = preview
    press.aim = sample(g, e)
    if (idle) press.aim = preview = null
    else if (same && prior) press.aim = preview = prior
    gesture(e)
    g.pressStrike(press.aim)
    return c.lock
  }
  function move(g, e) {
    if (e.pointerType !== 'mouse' || !enabled()) return
    sync(g)
    // Browsers deliver button chords as pointermove, with no second pointerdown.
    if (active(g) && e.buttons & 2 && !guard) {
      guard = true
      press = null
      g.windup = null
      g.press('r')
    } else if (guard && !(e.buttons & 2)) guard = false
    if (guard) return
    if (press && (press.prop || press.free)) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
        if (press.free) g.windup = null
        press = null
      }
      return
    }
    if (!hybrid(g)) return
    sample(g, e)
    if (press && g.windup) {
      press.aim = gesture(e)
      g.windup.aim = press.aim
    }
  }
  function up(g, e) {
    if (e.pointerType !== 'mouse') return
    if (e.button === 2) {
      guard = false
      return
    }
    if (e.button !== 0 || !press) return
    const start = press
    press = null
    if (!enabled() || owner !== g) {
      g.windup = null
      return
    }
    if (start.prop) {
      if (!g.fight && Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 6) g.press('f', start.prop)
      return
    }
    if (!active(g) || focus !== g.fight.target) {
      g.windup = null
      return
    }
    const aim = hybrid(g) ? start.aim : null
    g.letStrike(aim ? { zone: aim.zone ?? 'mid', dir: aim.dir ?? 0 } : null)
  }
  function draw(g) {
    if (owner !== g || focus !== g.fight?.target) {
      sync(g)
      return
    }
    if (!g.fight || !enabled()) {
      if (!reticle.hidden) hide()
      return
    }
    const held = !!(press && g.windup)
    if (!hybrid(g) || (!held && performance.now() - seen > 1100) || !seen || guard) {
      g.previewAim = null
      preview = null
      hide()
      return
    }
    const aim = held ? press.aim : preview
    g.previewAim = aim
    if (!aim && !held) {
      hide()
      return
    }
    const power = held ? filling(g)[0] : 0
    const dir = aim?.dir || 0,
      zone = aim?.zone || 'mid'
    const name = zone === 'high' ? 'High' : zone === 'low' ? 'Low' : dir ? 'Sweep' : 'Auto'
    label.hidden = power > 0.3
    const text = name
    const center = view.project(focus.x, focus.y + 1, focus.z)
    // Keep the mouse where the hand expects it. A second pair of ticks follows the selected band.
    const pin = view.project(
      focus.x,
      focus.y + (focus.type === 1 ? 1.1 : 1) * (zone === 'high' ? 1.55 : zone === 'low' ? 0.42 : 1.02),
      focus.z,
    )
    const foot = view.project(focus.x, focus.y, focus.z)
    const width = clamp(Math.abs(foot.y - center.y) * 0.96, 38, 112)
    guide.hidden = !pin.visible || !aim || Math.hypot(x - pin.x, y - pin.y) < width * 0.39
    if (!guide.hidden) {
      guide.style.transform = 'translate3d(' + (pin.x - x - width / 2) + 'px,' + (pin.y - y - 4) + 'px,0)'
      guide.style.width = width + 'px'
    }
    reticle.classList.toggle('left', x > innerWidth - 125 || (x > 125 && x < center.x))
    if (label.textContent !== text) label.textContent = text
    reticle.hidden = false
    canvas.classList.add('aiming')
    reticle.dataset.zone = zone
    reticle.classList.toggle('full', power === 1)
    reticle.style.setProperty('--fill', 100 * power)
    reticle.style.setProperty('--side', dir < 0 ? -1 : 1)
    reticle.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
  }
  function wheel(g, e) {
    if (!active(g) || !e.deltaY) return false
    e.preventDefault()
    if (e.timeStamp - lastWheel > 180) {
      cancel()
      g.press('e')
    }
    lastWheel = e.timeStamp
    return true
  }
  function leave() {
    if (press || guard) return
    if (owner) owner.previewAim = null
    preview = null
    seen = 0
    hide()
  }
  return {
    cancel,
    leave,
    move,
    down,
    up,
    draw,
    wheel,
    get guarding() {
      return guard
    },
    get holding() {
      return !!press
    },
  }
}
