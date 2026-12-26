import { postAt, surfaceHeight } from './habitat.js'
import { dist, walkable, bearing, inline } from './world.js'
import { quayObstacle } from './quay.js'
import { portPlan } from './portPlan.js'
import { walkPosition } from './country.js'
import { credit, standing } from './shipping.js'
import { harm } from './survival.js'
import { cutting, intersects, burst } from './action.js'
import { goodsForSale } from './trade.js'

const { sin, cos, max, min, abs, PI } = Math
function pass(s, x, z) {
  if (postAt(s.port, s.country, x, z) || quayObstacle(s, x, z)) return false
  return s.port >= 3 ? portPlan(s.port, s.country).free(x, z) : walkable(s.port, x, z, 2.4)
}
function move(s, q, yaw, step) {
  for (const off of [0, 0.54, -0.54, 1.21, -1.21, 1.62, -1.62]) {
    const a = yaw + off,
      x = q.x + step * sin(a),
      z = q.z - step * cos(a)
    if (pass(s, x, z)) {
      q.x = x
      q.z = z
      q.y = surfaceHeight(s.port, x, z, s.country)
      q.heading = a
      return true
    }
  }
  return false
}
// The renderers register the final positions after avoidance. Hit detection
// uses a copy so the interpolated pose never writes to the save.
export function crowdPose(g, id, actor) {
  const s = g.s
  if (s.port < 0 || s.room) return
  const table = (g.civilians ??= new Map())
  const n = g.fleeing?.[id]
  const p = actor.position
  if (n && n.port === s.port && n.country === !!s.country) {
    const blend = min(1, n.left / 1.35)
    p.x += (n.x - p.x) * blend
    p.z += (n.z - p.z) * blend
    p.y += (n.y - p.y) * blend
    actor.rotation.y = PI - n.heading
    actor.rotation.z = n.shock * 0.23
    actor.rotation.x = n.shock * -0.43
  } else actor.rotation.x = actor.rotation.z = 0
  table.set(id, { x: p.x, y: p.y, z: p.z, port: s.port, country: !!s.country, time: s.time })
  return n
}
// The watch comes for the player. `where` is the place the report came from.
// `fee` is what the guard takes to stand down, and `loss` what the report costs
// the player's standing in the port. With `seize` the guard is after a fine,
// not a fight: a merchant who is caught pays it, or loses a lot of cargo.
export function callWatch(g, where, { fee, notice, loss = 2, seize = false } = {}) {
  const s = g.s
  if (s.port < 0 || s.room || s.life.over) return false
  if (s.alarm && s.alarm.until > s.time) {
    s.alarm.until = s.time + 28
    return true
  }
  credit(s, s.port, -loss)
  const heading = bearing(where, s)
  let spot
  for (const radius of [8, 5, 3]) {
    for (let j = 0; j < 16; j++) {
      const a = heading + PI / 2 + j * 2.4,
        x = s.x + radius * sin(a),
        z = s.z - radius * cos(a)
      if (pass(s, x, z)) {
        spot = { x, z, y: surfaceHeight(s.port, x, z, s.country) }
        break
      }
    }
    if (spot) break
  }
  if (!spot) spot = { x: where.x, z: where.z, y: s.y }
  s.alarm = {
    ...spot,
    port: s.port,
    country: !!s.country,
    heading: 0,
    hp: 4,
    until: s.time + 28,
    called: s.time + 1.65,
    clock: 0,
    step: 0,
    mode: 'called',
    timer: 0,
    fee: fee ?? 12 + 3 * max(0, -standing(s, s.port)),
    seize,
  }
  g.notice(notice ?? 'A witness calls for the watch · flee or face the guard')
  g.emit('save')
  return true
}
export const reportAssault = (g, where) => callWatch(g, where)
function caught(g) {
  const s = g.s,
    w = s.alarm,
    t = s.ship.trade
  s.alarm = null
  if (s.coins >= w.fee) {
    s.coins -= w.fee
    g.emit('silver')
    g.notice('Caught · fine of ' + w.fee + ' silver paid')
  } else {
    const lot = t.lots.filter((l) => !l.hire).sort((a, b) => b.cost - a.cost)[0]
    if (lot) {
      if (lot.reserved?.funded && s.bourse?.people?.[lot.reserved.funded])
        s.bourse.people[lot.reserved.funded].cash += lot.reserved.amount
      t.lots.splice(t.lots.indexOf(lot), 1)
    }
    g.notice(
      lot
        ? 'Caught · the ' + inline(goodsForSale[lot.key][0]) + ' is seized'
        : 'Caught · they find nothing to take',
    )
  }
  g.emit('save')
}
export function payWatch(g) {
  const s = g.s,
    w = s.alarm
  if (!w || s.coins < w.fee || dist(w, s) > 3.8) return
  s.coins -= w.fee
  credit(s, w.port, 1)
  s.alarm = null
  g.emit('silver')
  g.notice('Fine paid · the watch stands down')
  g.emit('save')
}
export function guardPrompt(s) {
  const w = s.alarm
  if (
    w &&
    s.port === w.port &&
    w.mode !== 'called' &&
    dist(s, w) < 3.8 &&
    s.coins >= w.fee &&
    !s.room &&
    abs(w.y - s.y) < 1.7
  )
    return ['Pay the watch · ' + w.fee + ' silver', 'fine']
}
function strike(g, id, p) {
  const a = g.attack
  if (!cutting(a) || a.hit.has(id)) return false
  const chest = { x: p.x, y: p.y + 0.89, z: p.z }
  if (!intersects(g.s, a, chest, 0.36, 0.74)) return false
  a.hit.add(id)
  burst(g, chest, 'spark')
  g.recoil = 0.12
  g.emit('thud', 3)
  return true
}
function scareAt(g, id, p) {
  if (!strike(g, id, p)) return
  flee(g, id, p)
}
function flee(g, id, p) {
  const s = g.s
  ;(g.fleeing ??= {})[id] = {
    ...p,
    left: 5.2,
    port: s.port,
    country: !!s.country,
    heading: bearing(s, p),
    shock: 1,
  }
  reportAssault(g, p)
}
export function watchTick(g, dt) {
  const s = g.s
  if (s.alarm && (s.port !== s.alarm.port || !!s.country !== s.alarm.country || s.time > s.alarm.until)) {
    s.alarm = null
    if (!s.life.wreck) g.notice('You lost the watch · the port remembers')
  }
  if (s.port < 0 || s.room || s.wild || g.fight || s.life.wreck || s.life.over) return
  if (g.attack) {
    if (s.port >= 3) {
      const plan = portPlan(s.port, s.country)
      for (const q of plan.places) {
        if (q.kind !== 'walker') continue
        const id = 'neighbour-' + q.id
        const p = walkPosition(q, s.time)
        if (!g.civilians?.has(id)) scareAt(g, id, { ...p, y: 1.36 })
      }
    }
    for (const [id, p] of g.civilians ?? []) {
      if (p.port === s.port && p.country === !!s.country && s.time >= p.time && s.time - p.time < 0.32)
        scareAt(g, id, p)
    }
  }
  for (const [id, n] of Object.entries(g.fleeing ?? {})) {
    n.left -= dt
    n.shock = max(0, n.shock - dt * 3.5)
    if (n.left < 0 || n.port !== s.port || n.country !== !!s.country) {
      delete g.fleeing[id]
      continue
    }
    if (n.left > 1.4) {
      // A porter starting inside the stall must first find the aisle.
      if (!move(s, n, n.heading, dt * (n.shock > 0.5 ? 2 : 4.1)) && !pass(s, n.x, n.z)) {
        for (const a of [n.heading, 0, PI, PI / 2, -PI / 2]) {
          if (move(s, n, a, 1.55)) break
        }
      }
    }
  }
  const w = s.alarm
  if (!w || s.time < w.called) return
  const d = dist(w, s)
  // Organic stealth: climbing onto rooftops or creeping out of sight shakes off the watch much faster.
  const onRoof = s.y > w.y + 2.2
  const hidden = onRoof || (g.creep && d > 8.5)
  if (hidden) w.until -= dt * 2.4
  w.clock += dt
  w.timer = max(0, w.timer - dt)
  w.speed = 0
  if (onRoof) {
    w.mode = 'search'
    return
  }
  if (strike(g, w, w)) {
    w.hp -= g.attack.strong ? 2 : 1
    if (w.hp <= 0) {
      s.alarm = null
      credit(s, w.port, -2)
      g.notice('Guard driven off · standing −2')
      g.emit('save')
      return
    }
    w.mode = 'stagger'
    w.timer = g.attack.strong ? 0.92 : 0.47
    move(s, w, bearing(s, w), 0.6)
    return
  }
  if (w.mode === 'wind') {
    if (w.timer > 0) return
    const front = cos(w.heading - bearing(w, s)) > 0.46
    if (front && d < 2.28 && abs(s.y - w.y) < 1.16 && !g.roll && !g.swimming) {
      if (g.parry > s.time) {
        w.mode = 'stagger'
        w.timer = 1.28
        g.emit('parry')
        burst(g, s, 'deflect')
        g.notice('Parried · strike now')
        return
      }
      harm(g, 26, 'Killed by the harbour watch')
      g.vx += sin(w.heading) * 6
      g.vz -= cos(w.heading) * 6
    }
    w.mode = 'swing'
    w.timer = 0.81
    return
  }
  if (w.timer > 0) return
  const a = bearing(w, s)
  w.heading = a
  if (d < 1.81 && abs(w.y - s.y) < 1.3 && !g.swimming) {
    if (w.seize) return caught(g)
    w.mode = 'wind'
    w.timer = 0.61
    g.emit('swing')
  } else {
    w.mode = 'pursue'
    if (d > 1.1 && move(s, w, a, 4.65 * dt)) {
      w.speed = 0.8
      w.step += dt * 14
    }
  }
}

export function rollingImpact(g, o) {
  const s = g.s
  const speed = Math.hypot(o.vx, o.vz, o.vy)
  if (speed < 3.2 || s.port < 0) return
  const near = (p) => Math.abs(o.y - p.y - 0.82) < 1 && dist(o, p) < 0.87
  const w = s.alarm
  if (w && s.time > w.called && near(w) && w.mode !== 'stagger') {
    w.mode = 'stagger'
    w.timer = 1.7
    move(s, w, Math.atan2(o.vx, -o.vz), 0.83)
    o.vx *= -0.3
    o.vz *= -0.3
    g.emit('thud', 4)
    return speed
  }
  for (const [id, p] of g.civilians ?? []) {
    if (
      p.port === s.port &&
      p.country === !!s.country &&
      s.time - p.time < 0.3 &&
      !g.fleeing?.[id] &&
      near(p)
    ) {
      flee(g, id, p)
      o.vx *= 0.49
      o.vz *= 0.49
      g.emit('thud', 3)
      return speed
    }
  }
  if (s.port >= 3)
    for (const q of portPlan(s.port, s.country).places) {
      if (q.kind !== 'walker') continue
      const id = 'neighbour-' + q.id,
        seen = g.civilians?.get(id)
      if (
        g.fleeing?.[id] ||
        (seen?.port === s.port && seen.country === !!s.country && s.time - seen.time < 0.3)
      )
        continue
      const p = walkPosition(q, s.time)
      if (!near({ ...p, y: 1.36 })) continue
      flee(g, id, { ...p, y: 1.36 })
      o.vx *= 0.49
      o.vz *= 0.49
      g.emit('thud', 3)
      return speed
    }
}
