import { extent, shapes } from './rigid.js'
import { casePoint, checkCases } from './seaChest.js'
import { strikeScenery } from './edges.js'
import { puff } from './contact.js'
import { brushStrike } from './plantContact.js'
import { playerCause } from './causes.js'
import { clamp } from './world.js'
import { Vec3 } from 'cannon-es'
import { nearby } from './wildlife.js'
import { inHand, toolOf, tools } from './tools.js'
import { weaponAt } from './specialPose.js'
import { holdStep, specialStep, thrownStep } from './specials.js'
const { sin, cos, hypot } = Math
export const duration = 0.41
// How long the nth strike in a row takes with what is in the hand.
export const strikeTime = (tool, n, base = duration) => base * tool.time * (tool.follow ?? 1) ** (n - 1)
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}

// Actor space, +Z forward. The wrist solve, contact sweep and ribbon share this curve.
export function sweep(n, f, aim, tool = tools.boathook) {
  if (aim?.rebound && f > aim.rebound) {
    const at = aim.rebound
    const retreat = smooth((f - at - 0.048) / 0.27)
    const q = sweep(n, at - Math.min(0.116, at - 0.2) * retreat, { ...aim, rebound: 0 }, tool)
    q.weight *= smooth((1 - f) / 0.235)
    return q
  }
  if (aim?.target) {
    const p = aim.target,
      side = aim.dir || (n === 2 ? -1 : 1)
    // Cock the wrist, drive down, stay on the wood for two frames and recoil.
    const drive = smooth((f - 0.22) / 0.29),
      spring = smooth((f - 0.59) / 0.24)
    const wind = 1 - drive
    const yaw = Math.atan2(p.dx, p.dz) + side * (0.56 * wind - 0.18 * spring)
    const angle = Math.asin(p.dy) * drive + 1.05 * wind + 0.68 * spring
    const dx = sin(yaw) * cos(angle),
      dy = sin(angle),
      dz = cos(yaw) * cos(angle)
    const x = p.x + side * 0.13 * wind,
      y = p.y + (1.67 - p.y) * wind + 0.15 * spring,
      z = p.z + (0.16 - p.z) * wind - 0.08 * spring
    return {
      x,
      y,
      z,
      dx,
      dy,
      dz,
      tx: x + dx * tool.reach,
      ty: y + dy * tool.reach,
      tz: z + dz * tool.reach,
      side,
      weight: smooth(f / 0.21) * smooth((1 - f) / 0.28),
    }
  }
  if (tool.thrust) return thrust(n, f, aim, tool)
  const turn = smooth((f - 0.18) / 0.54)
  const high = aim?.zone === 'high',
    low = aim?.zone === 'low'
  const reverse = aim?.dir || (n === 2 ? -1 : 1)
  const travel = 1 - 2 * turn
  const angle = (high ? 0.81 : low ? 1.48 : 1.29) * travel * reverse
  const grip = 0.28 + 0.19 * sin(Math.PI * turn)
  const dip =
    aim?.level != null
      ? Math.asin(clamp((0.9 - aim.level) / tool.reach, 0.16, 0.83))
      : high
        ? -1.29 + 1.49 * turn
        : low
          ? 0.48 + 0.16 * sin(Math.PI * turn)
          : aim?.zone === 'mid' && aim.dir
            ? 0.09 + 0.12 * turn
            : n === 3
              ? 0.74 * turn
              : 0.26 + 0.19 * turn
  const dx = sin(angle) * cos(dip),
    dy = -sin(dip),
    dz = cos(angle) * cos(dip)
  const x = 0.09 + grip * sin(angle) + (high ? 0.21 * travel * reverse : 0),
    y =
      aim?.level != null
        ? 0.9
        : high
          ? 1.65 - 0.65 * turn
          : low
            ? 0.78 - 0.11 * sin(turn * Math.PI)
            : 1.09 - 0.14 * turn + (n === 3 ? 0.23 - 0.3 * turn : 0),
    z = grip * cos(angle)
  const length = tool.reach
  return {
    x,
    y,
    z,
    dx,
    dy,
    dz,
    tx: x + dx * length,
    ty: y + dy * length,
    tz: z + dz * length,
    side: reverse,
    weight: smooth(f / 0.23) * smooth((1 - f) / 0.29),
  }
}
// A point goes out and comes back.
function thrust(n, f, aim, tool) {
  const out = sin(Math.PI * smooth((f - 0.14) / 0.66))
  const side = aim?.dir || (n === 2 ? -1 : 1)
  const angle = 0.3 * (1 - out) * side
  const dip = aim?.zone === 'high' ? -0.13 : aim?.zone === 'low' ? 0.42 : 0.1
  const dx = sin(angle) * cos(dip),
    dy = -sin(dip),
    dz = cos(angle) * cos(dip)
  const x = 0.16 - 0.07 * out,
    y = (aim?.zone === 'high' ? 1.36 : aim?.zone === 'low' ? 1.02 : 1.14) + (n === 3 ? 0.05 : 0),
    z = 0.12 + (n === 3 ? 0.5 : 0.44) * out
  return {
    x,
    y,
    z,
    dx,
    dy,
    dz,
    tx: x + dx * tool.reach,
    ty: y + dy * tool.reach,
    tz: z + dz * tool.reach,
    side: 0,
    weight: smooth(f / 0.23) * smooth((1 - f) / 0.29),
  }
}
// Where the weapon is, in any blow. And whether it would hurt what it touches.
export const pathOf = (a, f, tool) =>
  a.special ? weaponAt(a.special, f, tool.reach) : sweep(a.n, f, a.aim, tool)
export const cutting = (a) =>
  !!a &&
  !a.aim?.rebound &&
  (a.live ? a.live.some(([p, q]) => a.phase >= p && a.phase <= q) : a.phase >= 0.21 && a.phase <= 0.74)
// Choose a reachable upper surface for small pots, kegs and fruit. Only
// inspect already simulated objects and only once, when starting a swing.
function lowCargo(g, tool) {
  const s = g.s,
    c = cos(s.heading),
    d = sin(s.heading)
  let score = Infinity,
    point
  function consider(p, r, h) {
    const z = (p.x - s.x) * d - (p.z - s.z) * c,
      x = -(p.x - s.x) * c - (p.z - s.z) * d,
      y = p.y + h - s.y
    if (z < 0.31 || z > tool.reach + 0.49 + r || Math.abs(x) > 0.26 + r * 0.84 || y < 0.09 || y > 0.83) return
    const dist = z - r + Math.abs(x) * 0.65
    if (dist >= score) return
    score = dist
    point = { x, y, z }
  }
  const st = g.local
  if (!s.country && st?.port === s.port && !st.room)
    for (const o of st.objects) if (!o.broken && o !== st.carried) consider(o.body.position, o.r, o.h)
  const items = s.country ? s.waters?.inland : s.waters?.loose
  if (items && s.waters.i === s.port)
    for (const o of items) {
      if (
        o.gone ||
        o.held ||
        o.stem ||
        Math.abs(o.x - s.x) > 2.7 ||
        Math.abs(o.z - s.z) > 2.7 ||
        shapes[o.kind].still
      )
        continue
      const { r, h } = extent(o)
      consider(o, r, h)
    }
  return point
}

function aimDown(g, tool, aim) {
  if (
    g.jumpCount ||
    g.fight ||
    g.s.room ||
    aim?.zone === 'high' ||
    (aim?.dir && !aim.prop && aim.zone !== 'low')
  )
    return aim
  const p = g.s.wild ? casePoint(g, tool) : lowCargo(g, tool)
  if (!p) return aim
  if (!g.s.wild && !tool.thrust) return { ...aim, level: Math.max(0.09, p.y - 0.105) }
  const { x, y, z } = p,
    wx = 0.16,
    wz = clamp(z - 0.78 * tool.reach, 0.23, 0.54)
  const r = tool.reach - 0.022
  const wy = clamp(y + Math.sqrt(Math.max(0, r * r - (x - wx) ** 2 - (z - wz) ** 2)), 0.78, 1.24)
  const length = hypot(x - wx, z - wz, y - wy)
  if (length > tool.reach + 0.035 || length < 0.05) return aim
  const target = { x: wx, y: wy, z: wz, dx: (x - wx) / length, dy: (y - wy) / length, dz: (z - wz) / length }
  return { ...aim, target }
}

export function beginSwing(g, aim) {
  const s = g.s,
    tool = inHand(g)
  const n = s.time < (g.nextChain || 0) ? (g.chain % 3) + 1 : 1
  const length = strikeTime(tool, n)
  g.swing = length
  g.chain = n
  g.nextChain = s.time + 0.79
  g.attack = {
    n,
    hit: new Set(),
    aim: aimDown(g, tool, aim),
    tool,
    length,
    phase: 0,
    rush: g.sprint > 0.62 && g.speed > 6,
    strong: n === 3 || (g.sprint > 0.62 && g.speed > 6),
  }
  g.emit('swing')
}
export function burst(g, p, kind, dx = 0, dz = 0) {
  const { x, y, z } = p
  g.impacts.push({ t: g.s.time, x, y, z, kind, dx, dz, port: g.s.port, c: p.c })
  if (g.impacts.length > 20) g.impacts.shift()
}
export function scare(w, p) {
  const x = w.body.position.x - p.x,
    z = w.body.position.z - p.z
  const d = Math.max(0.01, hypot(x, z))
  w.shock = 1
  w.flee = 2.2
  w.away = { x: x / d, z: z / d }
}
export function breakCargo(g, street, o, dx, dz, damage) {
  if (o.broken || street.carried === o) return
  if (!['jar', 'crate', 'cask'].includes(o.kind)) return
  o.durability = (o.durability ?? { jar: 1, crate: 2, cask: 3 }[o.kind]) - damage
  if (o.durability > 0) return
  o.broken = 10
  for (const w of street.walkers) {
    const p = w.body.position
    if (hypot(p.x - o.body.position.x, p.z - o.body.position.z) < 2.7) scare(w, o.body.position)
  }
  street.world.removeBody(o.body)
  const s = g.s
  burst(g, o.body.position, o.kind, dx, dz)
  g.emit(o.kind === 'jar' ? 'clatter' : 'thud', { kind: o.kind, force: 9, distance: 2, pan: 0 })
}
export function intersects(s, a, p, r, h) {
  if (a.aim?.rebound) return false
  const x = p.x - s.x,
    z = p.z - s.z
  const u = -x * cos(s.heading) - z * sin(s.heading),
    v = x * sin(s.heading) - z * cos(s.heading)
  const tool = a.tool ?? toolOf(s)
  if ((v < -0.08 && !a.special) || hypot(u, v) > 1.02 + tool.reach) return
  // Subdivide fast sweeps so small pots cannot slip between ticks.
  let hit = false
  for (let j = 0; j < 3; j++) {
    const q = pathOf(a, a.before + ((a.phase - a.before) * (j + 1)) / 3, tool)
    const y = p.y - s.y
    // Project in three dimensions for a downward blow. Looking only at
    // the ground plane shortens a nearly vertical shaft to almost nothing.
    if (a.aim?.target || a.aim?.level != null) {
      const length = clamp((u - q.x) * q.dx + (v - q.z) * q.dz + (y - q.y) * q.dy, 0, tool.reach)
      if (
        hypot(q.x + length * q.dx - u, q.z + length * q.dz - v) < r + 0.06 &&
        Math.abs(y - q.y - length * q.dy) < h + 0.06
      )
        return true
      continue
    }
    const length = clamp((u - q.x) * q.dx + (v - q.z) * q.dz, 0, tool.reach)
    if (
      hypot(q.x + length * q.dx - u, q.z + length * q.dz - v) < r + 0.155 &&
      Math.abs(p.y - s.y - q.y - length * q.dy) < h + 0.19
    ) {
      hit = true
      break
    }
  }
  return hit
}
function contact(g, street, p, id, r, h, kind) {
  const { s, attack: a } = g
  if (a.hit.has(id) || !intersects(s, a, p, r, h)) return
  const x = p.x - s.x,
    z = p.z - s.z
  a.hit.add(id)
  const d = Math.max(0.001, hypot(x, z)),
    dx = x / d,
    dz = z / d
  const power = a.strong ? 2 : 1
  g.recoil = 0.14
  const material =
    kind !== 'cargo' ? 'cloth' : id.kind === 'tin' ? 'metal' : id.kind === 'jar' ? 'jar' : 'wood'
  puff(g, { x: p.x - dx * r, y: p.y, z: p.z - dz * r }, material, -dx, -dz, a.strong ? 1 : 0.7)
  if (kind === 'animal') {
    const health = Math.max(0, p.health - power)
    g.herd[id] = { health, when: s.time, dx, dz }
    g.lastBeast = { id, until: s.time + 2.5 }
    if (!p.pig) g.emit('goat')
    g.emit('thud', 3)
    if (!health) {
      burst(g, p, 'dust')
      if (s.ship.food < 100) {
        s.ship.food = Math.min(100, s.ship.food + 5)
        g.notice('Provisions +5')
      }
    }
  } else if (kind === 'person') {
    scare(id, s)
    g.reportAssault?.(p, playerCause(g))
    g.emit('thud', 3)
  } else {
    const b = id.body
    if (id === street.carried) return
    b.wakeUp()
    const force = (a.strong ? 11 : 6.6) * Math.min(1.7, b.mass)
    const lift = a.aim?.zone === 'low' ? 0.72 : a.aim?.zone === 'high' ? 0.1 : 0.46
    const turn = (a.aim?.dir || 0) * 0.38
    b.applyImpulse(
      new Vec3((dx - dz * turn) * force, force * lift, (dz + dx * turn) * force),
      new Vec3(0.14, 0.16, -0.12),
    )
    id.cause = playerCause(g)
    id.launched = 0.82
    breakCargo(g, street, id, dx, dz, power)
    if (!id.broken) g.emit(id.kind === 'tin' ? 'clatter' : 'thud', 4)
  }
}
// Ashore or in a cave, with a hand free and both feet on the ground.
export const mayStrike = (g) => {
  const s = g.s
  return !(
    s.port < 0 ||
    s.room ||
    s.skiff ||
    s.holding ||
    s.life.over ||
    s.life.wreck ||
    g.motion ||
    g.swimming ||
    g.jumpCount ||
    g.roll ||
    g.fallen ||
    g.local?.held
  )
}
export function actionStep(g, dt) {
  const s = g.s,
    a = g.attack
  g.recoil = Math.max(0, (g.recoil || 0) - dt)
  g.lunge = 0
  if (g.windup && !mayStrike(g)) g.windup = null
  holdStep(g, dt)
  thrownStep(g, dt)
  while (g.impacts.length && s.time - g.impacts[0].t > 1.25) g.impacts.shift()
  if (!a) return
  if (s.port < 0 || s.room || g.motion || g.roll) {
    g.swing = 0
    g.attack = null
    return
  }
  if (!g.swing) {
    g.attack = null
    if (a.queued) g.press('f', a.queuedAim)
    return
  }
  a.before = a.phase
  a.phase = 1 - g.swing / a.length
  if (a.special) specialStep(g, dt)
  if (g.attack !== a) return
  if (!a.special && a.before < 0.74 && a.phase >= 0.21 && !a.aim?.rebound) {
    if (s.wild) checkCases(g, a, pathOf)
    strikeScenery(g, a, pathOf)
  }
  if (!cutting(a)) return
  if (s.wild?.mode !== 'cave') brushStrike(g, pathOf(a, a.phase, a.tool))
  if (s.wild) return
  const st = g.local
  if (st && st.port === s.port && !st.room) {
    for (const o of st.objects)
      if (!o.broken && o !== st.carried) contact(g, st, o.body.position, o, o.r, o.h, 'cargo')
    for (const w of st.walkers) {
      if (w.hired) continue
      const p = w.body.position
      contact(g, st, { x: p.x, y: st.y + 0.93, z: p.z }, w, 0.31, 0.78, 'person')
    }
  }
  if (s.port >= 3) return
  nearby(g, (p) => {
    if (p.health && p.age > 0.24)
      contact(g, null, { ...p, y: p.y + p.jump + 0.61 }, p.key, 0.42, 0.54, 'animal')
  })
}
