import { brace as bodyContact, puff } from './contact.js'
import { stands } from './standSites.js'
import { closing, knock } from './impacts.js'
import { createCause, playerCause, causePenalty, aidCredit } from './causes.js'
import { pedestrians, flinch } from './crossings.js'
import { loseStores, spoilLot, quayDay } from './daily.js'
import { incidentCredit } from './mishaps.js'
import { spillLoad, clearSpill } from './looseCargo.js'
import { cutting, intersects, burst } from './action.js'
import { bearing, dist } from './world.js'

const { abs, cos, sin, hypot, floor, min, max } = Math
const here = (s, a) => a.port === s.port && a.country === !!s.country
const active = (g) =>
  g.s.port >= 0 && !g.s.room && !g.s.skiff && !g.s.wild && !g.fight && !g.s.ship.trade.crossing
const site = (a) => stands(a.port, a.country)[a.index]
const near = (s, a) => here(s, a) && dist(s, a.origin) < 13

function collision(g, p, list, dt) {
  const s = g.s
  for (const m of list) {
    if (m.spent || m.y - m.r > p.y + p.height + 0.12 || m.y + m.r < p.y + 0.14) continue
    const v = closing(m, p, dt, 0, p.width / 2, p.depth / 2)
    if (v > 1.65 && m.mass * v * v > 160) return knock(s, m, v)
  }
  if (g.sitting || g.atBench || g.swimming || abs(s.y - p.y) > 0.74 || dist(s, p) > 2.12) return
  if (cutting(g.attack) && intersects(s, g.attack, { ...p, y: p.y + 0.65 }, 0.58, 0.49)) {
    return { by: 'strike', vx: sin(s.heading), vz: -cos(s.heading), speed: 6, cause: playerCause(g) }
  }
  if (!(g.sprint > 0.25 || g.roll > 0)) return
  const { vx, vz } = g
  const v = closing(
    { x: s.x - dt * vx, z: s.z - dt * vz, vx, vz, r: 0.31 },
    p,
    dt,
    0,
    p.width / 2,
    p.depth / 2,
  )
  if (v > 5.65) {
    g.roll = g.dash = 0
    g.vx *= -0.19
    g.vz *= -0.19
    g.stumbleUntil = s.time + 0.34
    g.emote('recoil', 0.55)
    return { by: 'runner', vx, vz, speed: v, cause: playerCause(g) }
  }
}

// A hip catches a projecting corner. Only a hard push across the long
// edge can fold the trestle. Glancing along it rattles the board instead.
function passingContact(g, p, person, animal, canFall) {
  const s = g.s
  if (
    person.busy ||
    person.stray ||
    person.jump > 0.3 ||
    abs(person.y - p.y) > 0.48 ||
    abs(person.x - p.x) > 1.4 ||
    abs(person.z - p.z) > 1.4 ||
    (g.strayLoad && person.id === g.strayLoad.id)
  )
    return
  const vx = person.walkX ?? person.vx,
    vz = person.walkZ ?? person.vz
  if (!(vx * vx + vz * vz > 0.37)) return
  const c = cos(p.yaw),
    d = sin(p.yaw),
    dx = person.x - p.x,
    dz = person.z - p.z,
    x = dx * c - dz * d,
    z = dx * d + dz * c,
    edgeX = min(p.width / 2, max(-p.width / 2, x)),
    edgeZ = min(p.depth / 2, max(-p.depth / 2, z)),
    a = edgeX - x,
    b = edgeZ - z,
    r = hypot(a, b)
  // A carried load projects beyond the hips. A grazing basket can jog
  // the board even though the carrier's full weight misses the frame.
  if (r < 0.001 || r > (person.handsFull ? 0.43 : 0.31)) return
  const nx = (a * c + b * d) / r,
    nz = (b * c - a * d) / r,
    closing = nx * vx + nz * vz
  if (closing < 0.39) return
  const hard =
    canFall &&
    r <= 0.31 &&
    abs(b) > r * 0.6 &&
    closing > (animal ? 1.96 : 2.55) &&
    !s.spill &&
    !g.strayLoad &&
    !s.alarm
  if (!animal) flinch(g, person, nx, nz, hard ? 0.93 : min(0.68, 0.35 * closing))
  if (hard)
    return {
      by: animal ? 'animal' : 'passer',
      vx,
      vz,
      speed: closing,
      cause: createCause(s, false, animal ? 'animal' : 'passer'),
    }
  const force = min(r > 0.31 ? 0.43 : 0.82, 0.15 + closing * 0.28)
  g.trestle = { q: p, at: s.time, x: a / r, z: b / r, force, look: edgeX }
  const point = { x: p.x + edgeX * c + edgeZ * d, y: p.y + p.height, z: p.z + edgeZ * c - edgeX * d }
  puff(g, point, 'wood', -nx, -nz, 0.55 * force)
  g.emit('thud', { kind: 'wood', force: force * 2, distance: dist(s, p), pan: sin(bearing(s, p) - s.yaw) })
}

function passing(g, p, canFall) {
  const s = g.s
  if (dist(s, p) > 9 || s.time - g.trestle?.at < 1.2) return
  for (const person of pedestrians(g)) {
    const result = passingContact(g, p, person, false, canFall)
    if (result || g.trestle?.at === s.time) return result
  }
  if (g.livestock)
    for (const animal of g.livestock) {
      const result = passingContact(g, p, animal, true, canFall)
      if (result || g.trestle?.at === s.time) return result
    }
}

function loss(g, a) {
  const s = g.s
  if (a.settled) return
  a.settled = true
  if (a.helped || s.ship.day - a.started > 0.04) return
  const p = site(a)
  const lot = p.cargo === 'cloth' || (p.cargo === 'dates' && a.port === 6) || p.cargo === 'cane'
  const lost = lot ? spoilLot(s, a.port) : loseStores(s, a.port)
  if (lost && near(s, a))
    g.notice(
      lot
        ? 'One less lot of ' + quayDay(s, a.port).name + ' for sale'
        : 'Spoiled produce · One fewer basket of ship’s stores',
    )
}

export function settleStand(g) {
  const s = g.s,
    a = s.topple
  if (!a) return
  loss(g, a)
  clearSpill(s, a.id)
  delete s.topple
  g.emit('save')
}

// Let a walker slide along the long face. Keep the corner round so a
// diagonal approach doesn't catch a shoulder on an invisible square.
function slide(g, p) {
  const s = g.s
  if (g.motion || g.swimming || abs(s.y - p.y) > 0.7 || abs(p.x - s.x) > 1.35 || abs(p.z - s.z) > 1.35) return
  const c = cos(p.yaw),
    d = sin(p.yaw),
    x = s.x - p.x,
    z = s.z - p.z
  const a = x * c - z * d,
    b = x * d + z * c
  const u = a - min(p.width / 2, max(-p.width / 2, a))
  const v = b - min(p.depth / 2, max(-p.depth / 2, b))
  const l = hypot(u, v)
  if (!l || l >= 0.31) return
  const step = (0.31 - l) / l
  s.x += (u * c + v * d) * step
  s.z += (v * c - u * d) * step
  const nx = (u * c + v * d) / l,
    nz = (v * c - u * d) / l
  const speed = -(nx * g.vx + nz * g.vz)
  if (!(speed > 0)) return
  const point = { x: s.x - nx * 0.31, y: p.y + p.height, z: s.z - nz * 0.31 }
  const force = bodyContact(g, point, nx, nz, speed, 'wood')
  if (force) g.trestle = { q: p, at: s.time, x: -u / l, z: -v / l, force }
  g.vx += nx * (speed + force)
  g.vz += nz * (speed + force)
}
export function standTick(g, dt, list) {
  const s = g.s,
    a = s.topple
  if (a) {
    if (!here(s, a) || !active(g) || s.time >= a.rightAt + 2 || s.ship.day - a.started > 0.04)
      return settleStand(g)
    if (s.time >= a.rightAt) loss(g, a)
    else if (!a.cause.player && !a.alerted && s.time - a.at > 1.15) {
      a.alerted = true
      if (near(s, a)) g.notice('Help ' + site(a).seller + ' lift the stall')
    }
    if (s.time - a.at >= 0.449 && s.time - a.at - dt < 0.449) {
      const p = site(a)
      puff(g, { x: p.x + a.dx * 0.95, y: p.y + 0.03, z: p.z + a.dz * 0.95 }, 'dust', a.dx, a.dz, 0.94)
    }
    if (!a.spilled && s.time - a.at >= 0.17) {
      a.spilled = true
      const p = site(a)
      const v = min(2.8, 0.8 + 0.28 * a.speed)
      const goods = spillLoad(
        g,
        a.id,
        p.cargo,
        { ...p, y: p.y + p.height },
        { x: v * a.dx, z: v * a.dz, y: 0.31 },
      )
      for (const o of goods) o.cause = a.cause
      if (near(s, a)) {
        puff(g, { x: p.x + a.dx * 0.39, y: p.y + p.height, z: p.z + a.dz * 0.39 }, 'wood', a.dx, a.dz, 0.59)
        g.emit('clatter', {
          kind: 'wood',
          force: a.speed,
          pan: sin(bearing(s, p) - s.yaw),
          distance: dist(s, p),
        })
      }
    }
    return
  }
  if (!active(g)) return
  const country = !!s.country,
    day = floor(s.ship.day),
    sites = stands(s.port, country)
  for (let index = 0; index < sites.length; index++) {
    const p = sites[index],
      key = s.port + '.' + Number(country) + '.' + index
    const canFall = s.standDay?.[key] !== day
    const hit = (canFall && collision(g, p, list, dt)) || passing(g, p, canFall)
    if (!hit) {
      slide(g, p)
      continue
    }
    const { cause, vx, vz, speed, by } = hit
    const length = hypot(vx, vz) || 1
    ;(s.standDay ??= {})[key] = day
    const t = (s.topple = {
      port: s.port,
      country,
      index,
      day,
      id: 'stand.' + key + '.' + day,
      at: s.time,
      started: s.ship.day,
      rightAt: s.time + 9,
      origin: { x: p.x, y: p.y, z: p.z },
      dx: vx / length,
      dz: vz / length,
      cause,
      speed,
      by,
    })
    t.credit = -causePenalty(s, cause, s.port, 'Overturned ' + p.seller + '’s stall')
    if (near(s, t)) {
      g.emit('thud', { kind: 'stall', force: 4, pan: sin(bearing(s, p) - s.yaw), distance: dist(s, p) })
      if (cause.player) g.notice(p.seller + '’s stall went over' + (t.credit ? ' · Standing −1' : ''))
    }
    g.emit('save')
    return
  }
}

export function standAction(g) {
  const s = g.s,
    a = s.topple
  if (
    !a ||
    !here(s, a) ||
    !active(g) ||
    g.atBench ||
    g.swimming ||
    s.alarm ||
    s.holding ||
    g.local?.held ||
    g.jumpCount ||
    g.motion
  )
    return
  if (
    s.time < a.at + 0.57 ||
    a.helped ||
    s.time >= a.rightAt ||
    abs(s.y - a.origin.y) > 1.28 ||
    dist(s, a.origin) > 2.25
  )
    return
  return ['Right ' + site(a).seller + '’s stall', 'right-stall']
}
export function rightStand(g) {
  if (!standAction(g)) return
  const s = g.s,
    a = s.topple
  a.helped = true
  a.rightAt = s.time
  s.heading = bearing(s, a.origin)
  g.emote('trestle', 1.88)
  g.emit('lift')
  const why = 'Helped ' + site(a).seller + ' set the stall back up'
  const credit = a.credit ? incidentCredit(s, a.port, a.credit, why) : aidCredit(s, a.cause, a.port, why)
  g.notice('The goods are safe' + (credit ? ' · Standing +1' : ''))
  g.emit('save')
}

export function braceAction(g) {
  const s = g.s
  if (
    !active(g) ||
    g.jumpCount ||
    g.swimming ||
    g.atBench ||
    g.motion ||
    s.holding ||
    g.local?.held ||
    s.waters?.i !== s.port
  )
    return
  const items = s.waters[s.country ? 'inland' : 'loose']
  if (!items) return
  for (const o of items) {
    if (
      o.sleep ||
      o.held ||
      o.gone ||
      o.wet ||
      o.waiting ||
      !(o.kind === 'barrel' || o.kind === 'keg') ||
      abs(s.y + 0.74 - o.y) > 1.05
    )
      continue
    const d = dist(s, o)
    if (d > 2.18 || hypot(o.vx, o.vz) > 5.3 || o.vx * (s.x - o.x) + o.vz * (s.z - o.z) < max(0.5, d * 1.18))
      continue
    return ['Stop the rolling ' + o.kind, 'brace', o]
  }
}
export function brace(g, action) {
  const o = braceAction(g)?.[2]
  if (!o || o !== action[2]) return
  const s = g.s
  s.heading = bearing(s, o)
  o.vx = o.vy = o.vz = 0
  o.w = [0, 0, 0]
  o.sleep = true
  g.emote('stopCask', 0.88)
  g.emit('catch')
  burst(g, o, 'dust')
  g.emit('save')
}
