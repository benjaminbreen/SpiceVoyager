// A free pair of hands can leave a street route. Only the seller and
// the stock belong in the save. A helper can be interrupted at any time.
import { Quaternion } from 'three'
import { pedestrians } from './crossings.js'
import { openStep } from './peopleContact.js'
import { acceptStray, cancelStray, replaceStray, loose } from './looseCargo.js'
import { turnOf } from './rigid.js'
import { dist, wrap } from './world.js'
import { putBack } from './spills.js'
import { streetSound } from './streetSound.js'

const { min, max, hypot, sin, cos, atan2, abs, PI } = Math
const rot = new Quaternion(),
  upright = new Quaternion()

function begin(g, p, o, job) {
  const { s } = g
  g.cleanup = {
    id: p.id,
    key: p.key,
    lane: p.lane,
    port: s.port,
    country: !!s.country,
    at: s.time,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    phase: p.phase || 0,
    pace: 0,
    route: { x: p.routeX ?? p.x, z: p.routeZ ?? p.z, yaw: p.yaw },
    mode: 'turn',
    since: s.time,
    bend: 0,
    item: o,
    job,
  }
}

function volunteer(g, people, a) {
  const { s } = g
  // Let the pieces land. Prefer the fruit that rolled away from its owner.
  let best = 5.2,
    target,
    helper
  for (const o of loose(s)) {
    if (
      o.incident !== a.id ||
      o.item < 0 ||
      o.gone ||
      o.wet ||
      o.held ||
      o.item === a.target ||
      abs(o.y - a.y) > 0.6 ||
      dist(o, a.origin) > 4.8 ||
      dist(o, a) < 1 ||
      hypot(o.vx, o.vz) > 1.3
    )
      continue
    for (const p of people) {
      if (
        !p.lane?.startsWith('lane-') ||
        p.lane === a.lane ||
        p.busy ||
        p.working ||
        p.handsFull ||
        p.basket ||
        abs(p.y - o.y) > 0.68
      )
        continue
      const d = dist(p, o) - 0.26 * dist(a, o)
      if (d < best) {
        helper = p
        target = o
        best = d
      }
    }
  }
  if (helper) begin(g, helper, target)
}

function turn(a, t, dt) {
  const delta = wrap(t - a.yaw)
  a.yaw += max(-7 * dt, min(7 * dt, delta))
  return abs(delta) < 0.28
}

function go(g, a, dest, stop, dt) {
  const s = g.s,
    d = dist(a, dest)
  const angle = atan2(dest.x - a.x, dest.z - a.z)
  const aligned = d < 0.05 || turn(a, angle, dt)
  const speed = a.job?.carried ? 1.18 : 2.44
  const step = aligned ? min(speed * dt, max(0, d - stop)) : 0
  a.pace += ((step / max(0.0001, dt)) * 0.39 - a.pace) * min(1, 12 * dt)
  if (step < 1e-6) return aligned && d <= stop + 0.015
  for (const side of [0, 0.78, -0.78, 1.46, -1.46]) {
    const x = a.x + step * sin(angle + side),
      z = a.z + step * cos(angle + side)
    if (!a.job && s.spill && hypot(x - s.spill.x, z - s.spill.z) < min(0.69, dist(a, s.spill))) continue
    if (!openStep(s, x, z) || (hypot(s.x - x, s.z - z) < 0.68 && hypot(s.x - x, s.z - z) < dist(a, s)))
      continue
    a.x = x
    a.z = z
    a.phase += step * 5.71
    return false
  }
  a.pace = 0
  return false
}

function grip(a) {
  const job = a.job
  const hand = (job.hand ??= {})
  const target = a.mode === 'lower' ? job.from : job.o
  const lift = 1 - a.bend
  const bob = 0.035 * a.pace * sin(2 * a.phase)
  hand.x = target.x * a.bend + (a.x + 0.435 * sin(a.yaw)) * lift
  hand.z = target.z * a.bend + (a.z + 0.435 * cos(a.yaw)) * lift
  hand.y = target.y * a.bend + (a.y + 0.92 + bob) * lift
  hand.q = rot
    .fromArray(turnOf(target))
    .slerp(upright.fromArray(turnOf(job.from)), lift)
    .toArray(hand.q)
}

function mode(s, a, next) {
  if (next === 'home' || next === 'chase') a.bend = 0
  a.mode = next
  a.since = s.time
  a.pace = 0
}

export function cleanupTick(g, dt) {
  const { s, strayLoad: job } = g
  let a = g.cleanup
  if (!a && !job && !s.spill) return
  const people = pedestrians(g)
  if (
    !people.length ||
    s.country ||
    g.yard ||
    (a &&
      (a.port !== s.port || s.time - a.at > 12 || dist(a, s) > 11.7 || !people.some((p) => p.id === a.id)))
  ) {
    if (job) cancelStray(g)
    delete g.cleanup
    return
  }
  if (!a) {
    if (job) {
      const p = people.find((p) => p.id === job.id && !p.handsFull && !p.busy)
      if (p) begin(g, p, job.o, job)
      else cancelStray(g)
    } else {
      const spill = s.spill,
        age = s.time - spill.at
      if (
        !spill.returning &&
        (spill.assisted ?? 0) < (spill.cause?.player === false ? 2 : 1) &&
        age > 0.82 &&
        age < 7.5 &&
        s.time >= (g.lookForHelp ?? 0)
      ) {
        g.lookForHelp = s.time + 0.27
        volunteer(g, people, spill)
      }
    }
    return
  }
  const delays = (s.streetDelays ??= {})
  delays[a.key] = (delays[a.key] || 0) + dt
  const o = a.item,
    spill = s.spill
  if (
    a.mode !== 'home' &&
    a.mode !== 'rise' &&
    !(a.mode === 'lift' && !a.job) &&
    (a.job ? job !== a.job : spill?.id !== o.incident || o.gone || o.held || o.wet)
  ) {
    mode(s, a, 'home')
  }
  const elapsed = s.time - a.since
  if (a.mode === 'turn') {
    turn(a, atan2(o.x - a.x, o.z - a.z), dt)
    if (elapsed > 0.32) mode(s, a, 'chase')
  } else if (a.mode === 'chase') {
    if (go(g, a, o, 0.44, dt) && hypot(o.vx, o.vz) < 1.3) mode(s, a, 'reach')
    else if (s.time - a.at > 4.2) {
      if (a.job) cancelStray(g)
      mode(s, a, 'home')
    }
  } else if (a.mode === 'reach' || a.mode === 'lower') {
    const down = a.mode === 'reach'
    const f = min(1, elapsed / 0.52)
    a.bend = sin(f * PI * 0.5) ** 2
    if (f === 1) {
      if (!down) {
        if (replaceStray(g)) streetSound(g, 'arrange', o, { kind: o.kind, place: true })
        else cancelStray(g)
        mode(s, a, 'rise')
      } else if (dist(a, o) > 0.68 || (a.job && !acceptStray(g))) {
        mode(s, a, 'chase')
      } else {
        if (!a.job) {
          o.hand = { x: a.x + 0.34 * sin(a.yaw), y: a.y + 0.88, z: a.z + 0.34 * cos(a.yaw) }
          putBack(s, spill, o)
          spill.assisted = (spill.assisted || 0) + 1
          spill.last = s.time
        }
        streetSound(g, 'arrange', o, { kind: o.kind })
        mode(s, a, 'lift')
      }
    }
  } else if (a.mode === 'lift' || a.mode === 'rise') {
    const f = min(1, elapsed / (a.job?.carried ? 0.66 : 0.42))
    a.bend = cos(f * PI * 0.5) ** 2
    if (!a.job && spill) turn(a, atan2(spill.x - a.x, spill.z - a.z), dt)
    if (f === 1) mode(s, a, a.job?.carried && job === a.job ? 'carry' : 'home')
  } else if (a.mode === 'carry') {
    if (go(g, a, job.from, 0.45, dt)) mode(s, a, 'lower')
  } else if (a.mode === 'home') {
    if (go(g, a, a.route, 0.045, dt) && turn(a, a.route.yaw, dt)) delete g.cleanup
  }
  if (job && job === a.job && job.carried) grip(a)
}
