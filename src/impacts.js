// Only moving loads and frightened animals can pass an impact on to
// a person or a stand. Keep one short list per step, outside the save.
import { shapes, massOf } from './rigid.js'
import { causeOf, createCause } from './causes.js'
const { sin, cos, hypot, abs, min, max } = Math
export function movers(g, list = []) {
  list.length = 0
  const s = g.s
  if (s.port < 0 || s.room || s.skiff || g.fight || s.wild) return list
  const items = s.waters?.i === s.port && s.waters[s.country ? 'inland' : 'loose']
  if (items)
    for (const o of items) {
      if (o.sleep || o.held || o.gone || o.wet || o.stem || o.vx * o.vx + o.vz * o.vz < 3.61) continue
      const q = shapes[o.kind]
      if (!q || q.still || q.litter || q.mass < 2) continue
      list.push({ o, x: o.x, y: o.y, z: o.z, vx: o.vx, vz: o.vz, r: q.r, mass: massOf(o) })
    }
  const street = g.local
  if (street?.port === s.port && !street.room && !s.country)
    for (const o of street.objects) {
      if (o.broken || o === street.carried) continue
      const { position: p, velocity: v, mass } = o.body
      if (v.x * v.x + v.z * v.z < 9) continue
      list.push({ o, x: p.x, y: p.y, z: p.z, vx: v.x, vz: v.z, r: o.r, mass })
    }
  const e = s.strays
  if (e?.i === s.port && e.country === !!s.country)
    for (const a of e.animals) {
      if (a.fear > 0 && !(a.bump > 0.35) && a.vx * a.vx + a.vz * a.vz > 6.25)
        list.push({ o: a, flock: e, x: a.x, y: a.y + 0.41, z: a.z, vx: a.vx, vz: a.vz, r: 0.31, mass: 28 })
    }
  return list
}

// Sweep across a step, in the target's own axes. Only the velocity
// into the near face counts. A fast skim along the edge can miss.
export function closing(m, p, dt, reach, width = 0, depth = 0) {
  const c = width ? cos(p.yaw) : 1,
    d = width ? sin(p.yaw) : 0
  const x = m.x - p.x,
    z = m.z - p.z
  const u = x * c - z * d,
    v = x * d + z * c,
    du = m.vx * c - m.vz * d,
    dv = m.vx * d + m.vz * c
  const r = m.r + reach
  const t = min(dt, 0.068)
  if (abs(u) > width + r + abs(du) * t || abs(v) > depth + r + abs(dv) * t) return 0
  const edge = (x, b) => x - min(b, max(-b, x))
  const a = edge(u, width),
    b = edge(v, depth)
  const near = min(t, max(0, -(du * a + dv * b) / (du * du + dv * dv || 1)))
  if (hypot(edge(u + near * du, width), edge(v + near * dv, depth)) > r) return 0
  const l = hypot(a, b)
  return l > 1e-5 ? -(a * du + b * dv) / l : hypot(du, dv)
}

export function knock(s, m, speed) {
  const { o, flock, vx, vz } = m
  const cause = causeOf(s, flock || o) ?? createCause(s, false, 'loose')
  if (flock) {
    // A shoulder blow interrupts the bound and sends the animal careering sideways.
    o.shy = Math.sign(vx) || 1
    o.bump = 1
    o.flight = Math.atan2(vx, vz) + o.shy * 1.36
    o.startled = flock.age + 0.59
  } else {
    o.cause = cause
    const k = m.mass > 42 ? 0.56 : -0.27
    if (o.body) {
      o.body.velocity.x *= k
      o.body.velocity.z *= k
    } else {
      o.vx *= k
      o.vz *= k
      if (o.w) o.w = o.w.map((v) => v * k)
    }
  }
  m.spent = true
  return { vx, vz, cause, speed, by: flock ? 'flock' : o.kind }
}
export function workerImpact(g, p, dt, list) {
  for (const m of list) {
    if (m.spent || abs(m.y - p.y - 0.84) > 0.79 + m.r) continue
    const speed = closing(m, p, dt, 0.33)
    if (speed < 2 || m.mass * speed * speed < 140) continue
    return knock(g.s, m, speed)
  }
}
