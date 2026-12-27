import { causeOf, claimPenalty, playerCause } from './causes.js'
import { board, bankObstacle, surfaceHeight } from './habitat.js'
import { dist, walkable, bearing, inline } from './world.js'
import { quayObstacle } from './quay.js'
import { portPlan } from './portPlan.js'
import { walkPosition } from './country.js'
import { credit, standing } from './shipping.js'
import { cutting, intersects, burst } from './action.js'
import { cue, startFight } from './combat.js'
import { goodsForSale } from './trade.js'
import { surfaceAt } from './parkour.js'
import { allPorts } from './coasts.js'

const { sin, cos, max, min, abs, PI } = Math
function pass(s, x, z) {
  if (bankObstacle(s.port, s.country, x, z) || quayObstacle(s, x, z)) return false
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
// A pier or a bridge has rails, and is too narrow to fight on.
const boards = (s, x, z) =>
  s.port < 3
    ? abs(x - allPorts[s.port].x) < 1.95 && (z - allPorts[s.port].z) * allPorts[s.port].sign > 13.5
    : board(portPlan(s.port, s.country), x, z)
const open = (s, x, z) =>
  pass(s, x, z) &&
  (s.port < 3 || portPlan(s.port, s.country).open(x, z)) &&
  !boards(s, x, z) &&
  !surfaceAt(s.port, x, z, s.country)
// Level ground to fight on, as near as may be to where they met: its middle, and
// how far it is clear of walls, water, stalls and planking.
export function openGround(s, p) {
  let best = null
  for (const out of [0, 1.4, 2.8, 4.2, 5.6, 7, 9, 11, 14, 17, 20, 23, 26]) {
    // Far enough: nothing further off could be better.
    if (best && best.score > 5.65 - out * 0.2) break
    for (let j = 0; j < (out ? 10 : 1); j++) {
      const a = (j * PI) / 5 + out,
        x = p.x + out * sin(a),
        z = p.z - out * cos(a)
      if (!open(s, x, z)) continue
      const y = surfaceHeight(s.port, x, z, s.country)
      let size = 0
      for (const r of [1.6, 2.6, 3.6, 4.4, 5.2]) {
        let clear = true
        for (let k = 0; k < 14 && clear; k++) {
          const u = x + r * sin((k * PI) / 7),
            v = z - r * cos((k * PI) / 7)
          clear = open(s, u, v) && abs(surfaceHeight(s.port, u, v, s.country) - y) < 0.7
        }
        if (!clear) break
        size = r
      }
      // Room to move comes first, then the shortest way there.
      const score = size - out * 0.2 - (size < 3.6 ? 4 : 0)
      if (!best || score > best.score) best = { x, z, y, size: size + 0.45, score }
    }
  }
  return best && { ...best, size: max(3.9, best.size) }
}
// The renderers register the final positions after avoidance. Hit detection
// uses a copy so the interpolated pose never writes to the save.
export function crowdPose(g, id, actor) {
  const s = g.s
  if (s.port < 0 || s.room) return
  const table = (g.civilians ??= new Map())
  const n = g.fleeing?.[id]
  const p = actor.position
  // People stand back from a fight in the street, and watch it.
  const c = g.fight
  if (c) {
    const d = dist(c.center, p),
      edge = c.size + 0.95
    if (d < edge) {
      const a = bearing(c.center, p),
        k = min(1, c.clock / 0.9)
      p.x += sin(a) * (edge - d) * k
      p.z -= cos(a) * (edge - d) * k
      p.y = surfaceHeight(s.port, p.x, p.z, s.country)
      actor.rotation.y = PI - bearing(p, c.center)
    }
    return
  }
  if (n && n.port === s.port && n.country === !!s.country) {
    const blend = min(1, n.left / 1.35)
    p.x += (n.x - p.x) * blend
    p.z += (n.z - p.z) * blend
    p.y += (n.y - p.y) * blend
    actor.rotation.y = PI - n.heading
    actor.rotation.z = n.shock * 0.23
    actor.rotation.x = n.shock * -0.43
  } else {
    actor.rotation.x = actor.rotation.z = 0
    let a = s.spill
    if (s.topple && (!a || s.topple.at > a.at)) a = s.topple
    const e = s.strays
    if (e && e.age < 2.5 && (!a || s.time - e.age > a.at))
      a = { port: e.i, country: e.country, at: s.time - e.age, origin: e }
    if (a && id !== a.lane && a.port === s.port && a.country === !!s.country && s.time - a.at < 3.45) {
      const d = dist(p, a.origin)
      if (d < 5.9) {
        const t = s.time - a.at - d * 0.072
        const look = max(0, min(1, t * 4, (3.45 - t - d * 0.072) * 1.36))
        const recoil = max(0, min(1, t * 5, (1.8 - t) * 1.45))
        const dir = PI - bearing(p, a.origin)
        const da = dir - actor.rotation.y
        actor.rotation.y += Math.atan2(sin(da), cos(da)) * look
        actor.rotation.x = -0.14 * recoil + 0.082 * look
        const away = recoil * max(0, 0.53 - d * 0.165)
        const x = p.x - away * sin(dir),
          z = p.z - away * cos(dir)
        if (away > 0 && pass(s, x, z)) {
          p.x = x
          p.z = z
          p.y = surfaceHeight(s.port, x, z, s.country)
        }
      }
    }
  }
  actor.userData.crowd = id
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
export const reportAssault = (g, where, cause) =>
  callWatch(g, where, { loss: !cause || claimPenalty(g.s, cause) ? 2 : 0 })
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
    const lot = t.lots.filter((l) => !l.hire && !l.share && !l.reserved).sort((a, b) => b.cost - a.cost)[0]
    if (lot) t.lots.splice(t.lots.indexOf(lot), 1)
    else if (w.seize && s.customs?.port === s.port) s.customs.inspected = true
    g.notice(
      lot
        ? 'Caught · the ' + inline(goodsForSale[lot.key][0]) + ' is seized'
        : w.seize && s.customs?.inspected
          ? 'Caught · the officer lists your cargo for duty'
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
// Swords out. What has already been done to him counts against him here.
export function fightWatch(g) {
  const s = g.s,
    w = s.alarm
  const near = { x: (s.x + w.x) / 2, z: (s.z + w.z) / 2 },
    at = openGround(s, near) ?? { ...near, size: 3.9 },
    far = dist(s, at) > 7
  // One man has seen you. A port that knows you for trouble sends three together.
  const waves = standing(s, s.port) > -4 ? [[0], [1, 0]] : [[0, 1], [2]]
  const fine = 'the fine of ' + w.fee + ' silver',
    able = s.coins >= w.fee
  const begun = startFight(g, {
    at,
    size: at.size,
    facing: bearing(s, dist(s, at) > 2.4 ? at : w),
    waves,
    kind: 'watch',
    stay: true,
    cut: far,
    title: 'The watch',
    sub: allPorts[s.port].name,
    words: {
      wants: 'They want ' + fine + '.',
      yields: able ? 'Pay ' + w.fee + ' silver' : 'Give yourself up',
      won: 'The watch falls back. This town thinks less of you, and your standing falls by 2.',
      lost: able
        ? 'They hold you until you pay ' + fine + '.'
        : 'You cannot pay ' + fine + ', so they take goods from your cargo.',
      clear: 'They fall back',
    },
    onWin() {
      s.alarm = null
      credit(s, s.port, -2)
    },
    onLose: caught,
  })
  if (!begun) return false
  w.until = s.time + 60
  if (far) cue(g.fight, 'He walks you to open ground')
  // In the older ports the people in the street are solid, and stand still meanwhile.
  for (const { body } of g.local?.port === s.port ? g.local.walkers : []) {
    const a = bearing(at, body.position)
    if (dist(at, body.position) >= at.size + 0.9) continue
    body.position.x = at.x + sin(a) * (at.size + 0.9)
    body.position.z = at.z - cos(a) * (at.size + 0.9)
  }
  const first = g.fight.foes[0]
  first.hp = max(1, first.hp - (w.hurt ?? 0))
  return true
}
function scareAt(g, id, p) {
  if (!strike(g, id, p)) return
  flee(g, id, p)
}
function flee(g, id, p, source) {
  const s = g.s
  ;(g.fleeing ??= {})[id] = {
    ...p,
    left: 5.2,
    port: s.port,
    country: !!s.country,
    heading: bearing(source ?? s, p),
    shock: 1,
  }
  const cause = source ? causeOf(s, source) : playerCause(g)
  if (cause?.player) reportAssault(g, p, cause)
}
export function watchTick(g, dt) {
  const s = g.s
  if (g.fight) return
  if (s.alarm && (s.port !== s.alarm.port || !!s.country !== s.alarm.country || s.time > s.alarm.until)) {
    s.alarm = null
    if (!s.life.wreck) g.notice('You lost the watch · the port remembers')
  }
  if (s.port < 0 || s.room || s.wild || s.life.wreck || s.life.over) return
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
    w.hurt = (w.hurt ?? 0) + (g.attack.strong ? 2 : 1)
    fightWatch(g)
    return
  }
  if (w.mode === 'stagger' && w.timer > 0) return
  const a = bearing(w, s)
  w.heading = a
  const level = abs(w.y - s.y) < 1.3 && !g.swimming
  // He stops and says what he wants. Pay it, run, or fight him.
  if (w.mode === 'halt' && d < 3.6 && level) {
    if (!w.timer) fightWatch(g)
    return
  }
  if (d < 1.95 && level) {
    if (w.seize) return caught(g)
    w.mode = 'halt'
    w.timer = 2.4
    g.emit('tell', 0)
    return
  }
  w.mode = 'pursue'
  if (d > 1.1 && move(s, w, a, 4.65 * dt)) {
    w.speed = 0.8
    w.step += dt * 14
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
      // Let the smaller, swept carrier contact decide the spill first.
      !(p.basket && (!s.spill || s.spill.lane === id)) &&
      !(s.dockFall && !s.dockFall.result && s.dockFall.id === id) &&
      near(p)
    ) {
      flee(g, id, p, o)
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
      flee(g, id, { ...p, y: 1.36 }, o)
      o.vx *= 0.49
      o.vz *= 0.49
      g.emit('thud', 3)
      return speed
    }
}
