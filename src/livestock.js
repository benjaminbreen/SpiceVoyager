import { fieldJobs } from './countryWork.js'
import { fieldPosition } from './farmRoutes.js'
import { flockPosition, flockSize, noteFlock, clearHoof, scatter } from './herding.js'
import { nearby } from './wildlife.js'
import { surfaceHeight } from './habitat.js'
import { dist, wrap } from './world.js'
import { flinch, pedestrians } from './crossings.js'
import { streetSound, footfalls, fieldStroke } from './streetSound.js'
import { createCause } from './causes.js'
import { puff } from './contact.js'

const { abs, min, max, hypot, sin, cos, atan2, floor, PI } = Math
const clamp = (x) => max(0, min(1, x))

function track(g, id, a, kind, stray = false) {
  const s = g.s,
    last = (g.hooves ??= new Map())
  const b = last.get(id)
  const delta = b && b.port === s.port && b.country === !!s.country ? s.time - b.at : 0
  const m = delta > 0 && delta < 0.2 && dist(b, a) < 0.65 ? 1 / delta : 0
  const vx = m ? (a.x - b.x) * m : 0,
    vz = m ? (a.z - b.z) * m : 0
  if (m && !stray && dist(s, a) < 7 && s.time >= (g.nextHoof ?? 0)) {
    const land = b.jump > 0.02 && !a.jump
    if (
      land ||
      (vx * vx + vz * vz > 0.32 && floor(a.phase / PI) !== floor(b.phase / PI) && Number.isFinite(a.phase))
    ) {
      streetSound(g, 'tread', a, { hoof: true, grass: !!s.country, force: land ? 1.4 : 0.71 })
      g.nextHoof = s.time + 0.21
      if (land) puff(g, a, 'dust', -vx, -vz, 0.43)
    }
  }
  const v = { ...a, id, kind, stray, port: s.port, country: !!s.country, at: s.time, vx, vz }
  g.livestock.push(v)
  last.set(id, v)
}

// A whistle is aimed at the animal lagging furthest behind. Those near
// the shepherd look up first. A second call waits for a change of pace.
function tend(g, q, p, animals) {
  const s = g.s
  if (dist(p, s) > 11) return
  let far = 0,
    target = 0
  for (let n = 0; n < animals.length; n++) {
    const d = dist(p, animals[n])
    if (d > far) {
      far = d
      target = n
    }
  }
  if (far < 1.65) return
  const calls = (g.herdCalls ??= new Map())
  let c = calls.get(q)
  if (!c || s.time - c.seen > 0.34 || s.time < c.seen) {
    c = { next: s.time + 0.64, pace: p.pace }
    calls.set(q, c)
  }
  c.seen = s.time
  if (
    s.time >= (g.whistleAfter ?? 0) &&
    s.time >= c.next &&
    (c.at == null || abs(c.pace - p.pace) > 0.45 || s.time - c.at > 25)
  ) {
    g.whistleAfter = s.time + 9
    c.at = s.time
    c.next = s.time + 13
    c.pace = p.pace
    c.n = target
    c.called = c.answered = false
    c.side = wrap(atan2(animals[target].x - p.x, animals[target].z - p.z) - p.yaw) < 0 ? -1 : 1
  }
  const age = s.time - c.at
  if (!(age < 2.6)) return
  if (age > 0.36 && !c.called) {
    streetSound(g, 'flock-call', p)
    c.called = true
  }
  if (age > 1.04 && !c.answered && animals[c.n]) {
    streetSound(g, 'animal-reply', animals[c.n], { lamb: c.n === 2 })
    c.answered = true
  }
  for (const [n, a] of animals.entries()) {
    const t = age - 0.36 - 0.07 * dist(a, p) - n * 0.042
    if (t < 0 || t > 1.67 || a.alert > 0.28) continue
    a.listen = sin((PI * t) / 1.67) ** 0.65
    a.look = wrap(atan2(p.x - a.x, p.z - a.z) - a.yaw)
    a.answer = n === c.n ? max(0, sin(PI * min(1, (age - 1.04) / 0.56))) : 0
  }
}

// A sheep gives someone in its path a little room. Retain the sidestep
// between frames and let it fall back into line after the person passes.
function yieldToWalker(g, q, a, n, people, dt) {
  const s = g.s,
    id = 'flock-' + q.worker + '-' + n
  const prev = g.hooves?.get(id)
  const continuous =
    prev &&
    prev.port === s.port &&
    prev.country === !!s.country &&
    s.time >= prev.at &&
    s.time - prev.at < 0.2 &&
    dist(prev, a) < 1.25
  const sx = continuous ? prev.sx || 0 : 0,
    sz = continuous ? prev.sz || 0 : 0
  let who,
    range = 1.86,
    dx,
    dz
  for (const b of people) {
    if (b.worker === q.worker || b.busy || abs(b.y - a.y) > 0.67) continue
    const x = a.x + sx - b.x,
      z = a.z + sz - b.z
    if (abs(x) > range || abs(z) > range) continue
    const r = hypot(x, z)
    if (r >= range) continue
    who = b
    range = r
    dx = x / (r || 1)
    dz = z / (r || 1)
  }
  if (!who && !sx && !sz) return
  const d = clamp((1.31 - range) * 1.25)
  const k = min(1, dt * (d ? 6.2 : 2.8))
  a.sx = sx + ((dx || 0) * d * 0.71 - sx) * k
  a.sz = sz + ((dz || 0) * d * 0.71 - sz) * k
  if (hypot(a.sx, a.sz) < 0.002) a.sx = a.sz = 0
  if ((a.sx || a.sz) && clearHoof(s, a, a.x + a.sx, a.z + a.sz)) {
    a.x += a.sx
    a.z += a.sz
    a.y = surfaceHeight(s.port, a.x, a.z, !!s.country) + 0.012
  } else a.sx = a.sz = 0
  if (!who) return
  const vx = who.walkX ?? who.vx,
    vz = who.walkZ ?? who.vz
  const closing = vx * dx + vz * dz
  a.listen = clamp((1.86 - range) * 1.16)
  a.look = wrap(atan2(-dx, -dz) - a.yaw)
  if (range < 1.44 && !(s.time - who.reply?.at < 2.5))
    who.reply = { at: s.time, x: a.x, z: a.z, animal: true }
  if (range > 0.78 || closing < 0.52 || s.time - who.animalAt < 1.5) return
  who.animalAt = s.time
  flinch(g, who, dx, dz, min(0.77, 0.24 + closing * 0.24))
  puff(g, a, 'dust', dx, dz, 0.43)
  if (s.time >= (g.nextBleat ?? 0)) {
    streetSound(g, 'animal-reply', a, { lamb: n === 2 })
    g.nextBleat = s.time + 4
  }
  if (closing > 1.36 && hypot(vx, vz) < 5 && range < 0.73) return who
}

function flock(g, q, p, people, dt) {
  const { s } = g
  const count = p.animals?.length ?? (p.run ? 3 - Number(p.mode === 'return') : flockSize(q))
  const animals = p.animals ?? []
  let threat
  for (let n = 0; n < count; n++) {
    const a = p.animals?.[n] ?? flockPosition(q, p, n, s, true)
    if (!p.animals) {
      a.y = surfaceHeight(s.port, a.x, a.z, !!s.country) + 0.012
      const b = yieldToWalker(g, q, a, n, people, dt)
      threat ??= b
      animals.push(a)
    }
    track(g, 'flock-' + q.worker + '-' + n, a, q.kind, !!p.animals)
  }
  if (p.animals) return
  tend(g, q, p, animals)
  noteFlock(s, q, animals)
  const leader = animals[0]
  if (
    dist(leader, s) < 8 &&
    (abs(leader.pace) > 0.45 || leader.listen > 0.5) &&
    s.time >= (g.nextBell ?? 0)
  ) {
    streetSound(g, 'bell', leader)
    g.nextBell = s.time + 1.61 + 0.62 * sin(s.time)
  }
  if (
    threat &&
    !s.strays &&
    !s.alarm &&
    !s.spill &&
    !s.topple &&
    !s.ship.trade.crossing &&
    !(s.herdDay?.day === floor(s.ship.day) && s.herdDay.seen[q.i * 4 + q.worker])
  ) {
    scatter(g, q, p, animals, { x: threat.x, z: threat.z, cause: createCause(s, false, 'passer') })
  }
}

export function livestockTick(g, dt) {
  const { s } = g
  if (g.livestock) g.livestock.length = 0
  if (s.port < 0 || s.wild || s.room || s.skiff || g.dialog || g.atBench || g.fight || g.yard || dt <= 0)
    return
  g.livestock ??= []
  const people = pedestrians(g)
  footfalls(g, people)
  if (s.port >= 2)
    for (const q of fieldJobs(s.port)) {
      if (!q.herd && (!s.country || dist(q, s) > 10)) continue
      const p = fieldPosition(q, s)
      if (!p || p.country !== !!s.country || dist(p, s) > 21) continue
      if (q.herd) flock(g, q, p, people, dt)
      else if (p.mode === 'work') fieldStroke(g, q, p, dt)
    }
  if (!s.country)
    nearby(g, (a) => {
      if (a.health > 0) track(g, a.key, { ...a, yaw: a.dir, pace: a.speed }, a.pig ? 'pig' : 'goat')
    })
}
