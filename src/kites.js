import { roofs, tile, local } from './parkour.js'
import { dist, bearing, clamp, wrap } from './world.js'
function edge(r, to, inset) {
  const [x, z] = local(r, to.x, to.z)
  const k = Math.max(Math.abs(x) / (r.w - inset), Math.abs(z) / (r.d - inset))
  return tile(r, x / k, z / k)
}
let course
export function skyway() {
  if (course) return course
  const row = [0, 4, 5, 1, 2, 3].map((j) => roofs(0)[j])
  const gates = []
  let from = tile(row[0], 0, 0)
  for (let j = 0; j < 5; j++) {
    const r = row[j],
      next = row[j + 1],
      lip = edge(r, next, 0.19),
      goal = edge(next, r, 1.18)
    const aim = bearing(from, lip)
    gates.push({ from, lip, goal, aim, r, next, span: dist(from, lip) })
    from = goal
  }
  return (course = gates)
}
export function startKites(g) {
  const s = g.s
  if (
    !g.kites &&
    (s.port !== 0 || s.trial || s.room || s.below || g.reel || g.motion || g.jumpCount || g.street?.held)
  )
    return false
  g.motion = null
  const first = skyway()[0]
  const back = g.kites?.back ?? { x: s.x, y: s.y, z: s.z, yaw: s.yaw, heading: s.heading }
  g.kites = {
    back,
    index: 0,
    elapsed: 0,
    trace: [],
    perfect: 0,
    gate: first,
    split: [],
    margin: first.span,
    ready: false,
  }
  Object.assign(s, first.from, { yaw: first.aim, heading: first.aim })
  resetFeet(g)
  return true
}
function resetFeet(g) {
  g.attack = null
  g.nextChain = 0
  g.bound = g.sprint = g.recoil = 0
  g.landing =
    g.hitLock =
    g.speed =
    g.vx =
    g.vz =
    g.hit =
    g.jumpCount =
    g.grace =
    g.roll =
    g.jumpBuffer =
    g.vertical =
    g.swing =
    g.dash =
    g.rollAim =
    g.rollBuffer =
    g.kickoff =
      0
}
export function leaveKites(g) {
  if (!g.kites) return
  Object.assign(g.s, g.kites.back)
  g.kites = g.motion = null
  resetFeet(g)
  g.emit('save')
}
function finish(g, win) {
  const k = g.kites,
    s = g.s,
    previous = s.kiteBest
  k.finished = true
  k.win = win
  k.record = win && (!previous || previous.time > k.elapsed)
  if (k.record) {
    s.kiteBest = { time: k.elapsed, perfect: k.perfect, trace: k.trace, splits: k.split }
    k.pay = previous ? 1 : 3
    s.bag.pearl = (s.bag.pearl || 0) + k.pay
    g.emit('chime')
    g.emit('save')
  } else g.emit(win ? 'land' : 'miss')
  g.emit('kiteResult')
}
export function kitePress(g, key) {
  const k = g.kites
  if (key === 'e') {
    leaveKites(g)
    return
  }
  if (key !== ' ' || k.finished || g.motion) return
  k.buffer = 0.115
}
export function kiteInput(g, dt, input) {
  const k = g.kites,
    s = g.s
  if (k.finished) return
  if (!k.elapsed && input.z < 0.1) return { x: 0, z: 0 }
  k.elapsed += dt
  const { aim, lip, r, goal, next } = k.gate
  const ahead = skyway()[k.index + 1]
  const target = aim + (ahead && g.motion ? wrap(ahead.aim - aim) * clamp((g.motion.f - 0.3) * 1.5, 0, 1) : 0)
  const dyaw = wrap(target - s.yaw)
  s.yaw += clamp(dyaw * (1 - Math.exp(-dt * 10)), -dt * 4.8, dt * 4.8)
  if (k.trace.length < 650 && k.trace.length <= k.elapsed * 12)
    k.trace.push([s.x, s.y, s.z].map((x) => Math.round(x * 100)))
  if (g.motion) return input
  const [u, v] = local(r, s.x, s.z)
  const left = Math.min(r.w - Math.abs(u), r.d - Math.abs(v))
  const d = dist(s, lip)
  k.margin = d
  k.ready = d < 2.52
  if (left < -0.33 || s.y < 4.68 || k.elapsed > 50) {
    finish(g, false)
    return
  }
  if (k.buffer > 0 && k.ready) {
    k.air = true
    k.clean = d < 1.04
    k.buffer = 0
    g.motion = {
      kind: 'leap',
      r: next,
      time: 0,
      start: { x: s.x, z: s.z, y: s.y },
      goal,
      d: dist(s, goal),
      bonus: k.clean,
    }
    s.heading = bearing(s, goal)
    g.vertical = g.speed = g.vx = g.vz = g.jumpCount = 0
    g.emit('whoosh')
    return input
  }
  k.buffer = Math.max(0, (k.buffer || 0) - dt)
  const a = wrap((d > 0.54 ? bearing(s, lip) : aim) - s.yaw)
  // Forward follows the roof ridge. Side input lets the player correct their line.
  const lateral = input.x * 0.57
  return {
    x: Math.sin(a) * input.z + Math.cos(a) * lateral,
    z: Math.cos(a) * input.z - Math.sin(a) * lateral,
  }
}
export function kiteLanded(g) {
  const k = g.kites
  if (!k || k.finished) return
  k.air = false
  const best = g.s.kiteBest?.splits?.[k.index]
  k.delta = best == null ? null : k.elapsed - best
  k.split.push(k.elapsed)
  k.index++
  if (k.clean) {
    k.perfect++
    g.dash = 0.93
  }
  k.flash = 0.56
  g.emit('pluck', k.index)
  if (k.index === 5) {
    finish(g, true)
    return
  }
  k.gate = skyway()[k.index]
  k.margin = k.gate.span
  k.ready = false
}
