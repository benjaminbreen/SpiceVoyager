import { cutting, intersects } from './action.js'
import { allPorts } from './coasts.js'
import { loseSling, loseStores, quayDay } from './daily.js'
import { shoreDay } from './daylight.js'
import { incidentCredit } from './mishaps.js'
import { playerCause, createCause, aidCredit, causePenalty } from './causes.js'
import { movers, workerImpact } from './impacts.js'
import { weather } from './squalls.js'
import { workBoat } from './quay.js'
import { inline } from './world.js'
import { gifted } from './skills.js'
import { streetSound } from './streetSound.js'
import { toolOf } from './tools.js'

const { floor, min, max, abs, hypot, sqrt, sin, PI } = Math
const taut = 2.4
const age = (s, f) => max(0, (s.ship.day - f.at) * shoreDay)
// The unloading watch crosses the 08:00 change of log date.
const morning = (s) => floor(s.ship.day + 3 / 24 + 1e-8)
const within = (s, pt, reach) => hypot(s.x - pt.x, s.z - pt.z) <= reach
const ashore = (g) =>
  g.s.port >= 0 &&
  !g.s.country &&
  !g.s.room &&
  !g.s.wild &&
  !g.s.skiff &&
  !g.swimming &&
  !g.fight &&
  !g.motion &&
  !g.atBench &&
  !g.s.life.over &&
  !g.s.life.wreck

// Shared by collision and drawing. A lost case leaves no support for the
// next tier, so the remaining cases are piled into the first empty place.
export function slingCycle(s, i, q) {
  const p = allPorts[i],
    f = s.dockFall
  const incoming = q.stage === 'unloading'
  const n = q.progress * (incoming ? 6 : 3)
  const pulse = floor(n + 1e-8),
    u = max(0, n - pulse)
  const mask = incoming ? (f?.port === i && f.morning === morning(s) ? f.missing : 0) : q.lostMask
  const lost = (incoming || q.stage === 'loading') && !!(mask & (1 << pulse))
  const lifting = !lost && (incoming || (q.stage === 'loading' && q.loaded < q.total))
  let landed = 0
  if (incoming) for (let k = 0; k < pulse; k++) if (!(mask & (1 << k))) landed++
  const slot = incoming ? 3 + (landed % 3) : max(0, q.stock - 1 + (lost ? 1 : 0))
  const hand = { x: p.x - 0.504, z: p.z + p.sign * (15.96 + slot * 0.756) }
  const winch = { x: p.x - (i < 3 ? 1.65 : 2.09) + 0.706, z: p.z + p.sign * 20.91 }
  return { pulse, u, incoming, lifting, mask, lost, landed, slot, hand, winch }
}

// Both the airborne crate and the water impact follow the same trajectory.
// The rope pays out beside the outboard rail, carrying the falling tray clear.
export function dockDrop(s, f) {
  const b = workBoat(f.port),
    dir = allPorts[f.port].sign
  const height = (f.port < 3 ? 1.24 : 1.36) + 1.79
  const elapsed = age(s, f),
    free = elapsed - taut
  const flight = sqrt((2 * height) / 9.81)
  const afloat = max(0, free - flight)
  const t = min(flight, max(0, free))
  const swing = sin((min(0, free) * 2 * PI) / taut)
  const drift = t + 0.37 * (1 - Math.exp(-2 * afloat))
  const vx = -0.96,
    vz = dir * 0.45
  const dx = drift + (taut / (2 * PI)) * swing
  const x = b.x - 0.95,
    z = b.z + dir * 0.31
  return {
    elapsed,
    free,
    flight,
    afloat,
    swing,
    x,
    z,
    vx,
    vz,
    loadX: x + vx * dx,
    loadY: height - 4.905 * t * t + 0.073 * swing * swing,
    loadZ: z + vz * dx,
  }
}

export function dockAction(g) {
  const s = g.s,
    f = s.dockFall
  if (!f || f.result || f.port !== s.port || !ashore(g) || g.jumpCount || g.local?.held || s.holding) return
  const left = taut - age(s, f)
  if (left <= 0 || s.y > 2.4) return
  const hook = gifted(s, 'hook') ? toolOf(s).reach : 0
  if (!(within(s, f, 1.95 + hook) || within(s, f.winch, 1.96 + hook))) return
  return [(hook ? 'Hook' : 'Catch') + ' the slipping line · ' + Math.ceil(left) + 's', 'dock-catch']
}

export function dockPress(g, action) {
  if (action?.[1] !== 'dock-catch' || !dockAction(g)) return false
  const f = g.s.dockFall
  f.result = 'caught'
  f.caught = age(g.s, f)
  const boat = workBoat(f.port)
  g.s.heading = Math.atan2(boat.x - g.s.x, g.s.z - boat.z)
  g.emote('haul', 0.98)
  g.emit('catch')
  const credit = aidCredit(g.s, f.cause, f.port, 'Saved a load at the windlass')
  g.notice('You held the line · Cargo saved' + (credit ? ' · Standing +1' : ''))
  g.emit('save')
  return true
}

// Settle before sailing or waiting so skipping the recovery window has the
// same consequences as watching the load fall. The debit is made only once.
export function settleDock(g) {
  const s = g.s,
    f = s.dockFall
  if (!f || f.result) return false
  const i = f.port
  f.result = 'lost'
  let text
  if (f.incoming) {
    f.missing |= 1 << f.pulse
    if (loseStores(s, i)) text = 'Overboard · One basket of ship’s stores lost'
    else {
      const fee = f.cause?.player === false ? 0 : min(2, s.coins)
      s.coins -= fee
      text = 'Case overboard' + (fee ? ' · Paid ' + fee + ' silver for damage' : '')
    }
  } else {
    const changed = loseSling(s, i, f.pulse)
    text = changed
      ? 'Overboard · One lot of ' + inline(quayDay(s, i).name) + ' lost'
      : 'The sling slipped overboard'
  }
  const reason = allPorts[i].name + ' · ' + text
  const change = f.assault
    ? 0
    : f.cause
      ? causePenalty(s, f.cause, i, reason)
      : incidentCredit(s, i, -1, reason)
  g.notice(text + (change ? ' · Standing −1' : ''))
  g.emit('save')
  return true
}

function splash(g, f, drop) {
  const { s } = g
  const q = {
    kind: 'plunge',
    t: s.time,
    port: f.port,
    x: drop.x + drop.vx * drop.flight,
    y: 0.03,
    z: drop.z + drop.vz * drop.flight,
    vx: drop.vx * 0.31,
    vz: drop.vz * 0.41,
    power: 1.76,
    side: 0,
    a: 0,
    wide: 0.9,
  }
  g.splashes.push(q)
  if (g.splashes.length > 8) g.splashes.shift()
  g.emit('splash', q)
}

// Follow the same lift and landing as the visible sling. No sound for a
// skipped watch, an empty hook, or a case already lost over the side.
function listenToSling(g, i, cycle) {
  const { s } = g,
    { pulse, u, lifting, incoming, hand, winch } = cycle
  const old = g.lastSling
  g.lastSling = { i, pulse, u, incoming, time: s.time, lifting }
  if (
    !lifting ||
    !old?.lifting ||
    old.i !== i ||
    old.pulse !== pulse ||
    old.incoming !== incoming ||
    old.u >= u ||
    u - old.u > 0.12 ||
    s.time - old.time > 0.34
  )
    return
  if (old.u < 0.312 && u >= 0.312) streetSound(g, 'windlass', winch)
  if (old.u < 0.904 && u >= 0.904) {
    const pt = incoming ? hand : workBoat(i)
    streetSound(g, 'basket-bounce', pt, { kind: 'crate', force: 2.74 })
  }
}

export function dockTick(g, dt, list = movers(g)) {
  const s = g.s,
    f = s.dockFall
  if (f && !f.result && (f.port !== s.port || age(s, f) >= taut)) settleDock(g)
  if (f?.result === 'lost' && !f.wet) {
    const drop = dockDrop(s, f)
    if (drop.free >= drop.flight) {
      f.wet = true
      if (s.port === f.port && !s.room && !s.country && drop.afloat < 0.35) splash(g, f, drop)
    }
  }
  // Ordinary walks to the ship, including a run straight down the middle
  // of the pier, pass beside both workers.
  const blade = cutting(g.attack)
  const fast = g.speed > 6.95 && (g.sprint > 0.28 || g.roll > 0)
  const i = s.port,
    p = allPorts[i]
  if (!p || s.country || s.skiff || s.room || s.wild || g.fight || s.ship.trade.crossing || (f && !f.result))
    return
  const dx = abs(s.x - p.x),
    dz = abs((s.z - p.z) * p.sign - 18.5)
  const direct = (blade || fast) && ashore(g) && s.y >= 0.82 && s.y <= 2.39 && dx <= 4 && dz <= 5.5
  if (!direct && !list.length && (dx > 14 || dz > 14)) return
  const onPier =
    list.length && list.some((m) => !m.spent && abs(m.x - p.x) < 4 && abs((m.z - p.z) * p.sign - 18.5) < 5.5)
  // A wet line in a crosswind can run out under a suspended load.
  const air = !direct && dx < 14 && dz < 14 && weather(s)
  const crosswind =
    air && air.wet > 0.48 && air.force * abs(sin(air.angle)) > 1.69 && s.lastGust?.[i] !== morning(s)
  const crossing = g.crossing
  const bumped =
    crossing?.at === s.time &&
    crossing.port === i &&
    !crossing.country &&
    crossing.speed > 2.2 &&
    (crossing.a.lane?.startsWith('quay-') ? crossing.a : crossing.b.lane?.startsWith('quay-') && crossing.b)
  const listening = dx < 12 && dz < 12 && !g.dialog && s.time >= (g.nextSlingSound ?? 0)
  if (!direct && !onPier && !crosswind && !bumped && !listening) return
  const cycle = slingCycle(s, i, quayDay(s, i))
  const { hand, winch, incoming, lifting, pulse, u, mask } = cycle
  if (listening) {
    listenToSling(g, i, cycle)
    g.nextSlingSound = s.time + 0.072
  }
  if (!lifting || u < 0.294 || u > (incoming ? 0.873 : 0.786)) return
  if (f?.port === i && f.incoming === incoming && f.pulse === pulse && f.morning === morning(s)) return
  for (const [id, pt] of [
    ['quay-hand', hand],
    ['quay-winch', winch],
  ]) {
    const impact =
      (onPier && workerImpact(g, { ...pt, y: i < 3 ? 1.24 : 1.36 }, dt, list)) ||
      (bumped?.lane === id && within(s, pt, 12) && { cause: createCause(s, false, 'passer') })
    const slip = crosswind && !impact && id === 'quay-winch' && u > 0.47 && u < 0.65
    if (!impact && !slip && !direct) continue
    const hit = direct && blade && g.attack.hit.has(id)
    const assault = hit || (direct && blade && intersects(s, g.attack, { ...pt, y: s.y + 0.88 }, 0.33, 0.72))
    if (!assault && !impact && !slip) {
      if (!fast) continue
      const vx = g.vx,
        vz = g.vz
      const back = min(dt, max(0, ((s.x - pt.x) * vx + (s.z - pt.z) * vz) / (vx * vx + vz * vz || 1)))
      if (hypot(s.x - pt.x - vx * back, s.z - pt.z - vz * back) > 0.44) continue
    }
    if (assault && !hit) {
      g.attack.hit.add(id)
      g.reportAssault({ ...pt, y: s.y }, playerCause(g))
    }
    if (slip) (s.lastGust ??= {})[i] = morning(s)
    s.dockFall = {
      cause: impact?.cause ?? (slip ? createCause(s, false, 'wind') : playerCause(g)),
      port: i,
      at: s.ship.day,
      morning: morning(s),
      pulse,
      incoming,
      missing: incoming ? mask : 0,
      x: pt.x,
      z: pt.z,
      winch,
      id,
      assault: !!assault,
    }
    if (!assault && !impact && !slip) {
      g.hit = 0.52
      g.hitLock = 0.51
      g.stumbleUntil = s.time + 0.41
      g.emote('recoil', 0.6)
      g.dash = g.roll = 0
      g.vx *= -0.18
      g.vz *= -0.18
      g.emit('thud', 2)
    }
    g.emit('rope-slip')
    if (direct || dx + dz < 16)
      g.notice(
        slip ? 'The wind caught the sling · Catch the line!' : 'The dockhand stumbled · Catch the line!',
      )
    g.emit('save')
    return
  }
}
