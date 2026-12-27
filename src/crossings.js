// Pedestrians and the rigid bodies in the three home streets use the same
// contact information. The positions are ephemeral and belong to this scene.
import { puff } from './contact.js'
import { openStep } from './peopleContact.js'
import { steerRoots } from './plantContact.js'
const { min, max, hypot, abs, sin, cos } = Math
const empty = []

export function pedestrians(g) {
  const { s, footTraffic: f, local } = g
  if (s.port < 0 || s.room || s.wild || s.skiff || g.dialog || g.fight || g.atBench) return empty
  const nearby = f?.port === s.port && f.country === !!s.country && s.time >= f.at && s.time - f.at <= 0.2
  if (!local?.walkers || local.port !== s.port || local.room || s.country) return nearby ? f.bodies : empty
  const list = (local.people ??= [])
  list.length = 0
  if (nearby) for (const p of f.bodies) list.push(p)
  for (const a of local.walkers) {
    if (a.hired) continue
    const { x, z } = a.body.position
    if (abs(s.x - x) > 12 || abs(s.z - z) > 12) continue
    const p = (a.person ??= {
      id: -1 - a.j,
      key: s.port + '-street-' + a.j,
      radius: 0.615,
      working: a.j >= 3,
    })
    p.x = x
    p.y = local.y
    p.z = z
    p.vx = a.body.velocity.x
    p.vz = a.body.velocity.z
    p.walkX = p.vx
    p.walkZ = p.vz
    p.routeX = x
    p.routeZ = z
    p.busy = a.flee > 0
    p.phase = a.phase
    p.pace = a.speed
    p.yaw = a.yaw
    list.push(p)
  }
  return list
}

export function flinch(g, p, nx, nz, strength) {
  const s = g.s
  const person = p.id < 0 ? g.local?.walkers?.[-p.id - 1] : p
  if (!person || p.busy || s.time - person.jostle?.at < 0.45) return
  person.jostle = {
    id: p.id,
    nx,
    nz,
    force: strength,
    drag: 0,
    at: s.time,
    port: s.port,
    country: !!s.country,
  }
}

// Do not retain scene objects in a contact. A carrier may leave the crowd
// immediately to retrieve a load or the street may change under them.
function snapshot(p) {
  const { id, key, lane, worker, basket, pace, phase, yaw, x, y, z, vx, vz } = p
  return { id, key, lane, worker, basket, pace, phase, yaw, x, y, z, vx, vz }
}

function acknowledge(g, p, other, nx, nz, force) {
  flinch(g, p, nx, nz, force)
  p.reply = { at: g.s.time, id: other.id, x: other.x, z: other.z }
  if (p.id < 0) {
    const a = g.local?.walkers?.[-1 - p.id]
    if (!a) return
    a.shock = max(a.shock, force * 0.62)
    const step = force * (p.working ? 0.36 : 1.53)
    a.body.velocity.x -= nx * step
    a.body.velocity.z -= nz * step
  }
}

function bump(g, a, b, nx, nz, speed) {
  const s = g.s
  if (
    speed < 1.01 ||
    a.busy ||
    b.busy ||
    s.time - a.reply?.at < 3.6 ||
    s.time - b.reply?.at < 3.6 ||
    s.time - a.jostle?.at < 0.79 ||
    s.time - b.jostle?.at < 0.79 ||
    (g.crossing?.port === s.port && s.time >= g.crossing.at && s.time - g.crossing.at < 0.42)
  )
    return
  const force = min(1, 0.18 + speed * 0.22)
  const x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2,
    z = (a.z + b.z) / 2
  g.crossing = {
    at: s.time,
    port: s.port,
    country: !!s.country,
    x,
    y,
    z,
    nx,
    nz,
    speed,
    force,
    a: snapshot(a),
    b: snapshot(b),
  }
  acknowledge(g, a, b, -nx, -nz, force)
  acknowledge(g, b, a, nx, nz, force)
  puff(g, { x, y: y + 1.25, z }, 'cloth', nx, nz, force)
  const distance = hypot(x - s.x, z - s.z)
  const yaw = s.yaw ?? s.heading ?? 0
  const pan = ((x - s.x) * cos(yaw) + (z - s.z) * sin(yaw)) / max(0.01, distance)
  g.emit('jostle', { distance, pan, force })
}

// Estimate where the unimpeded paths will cross. Keep the chosen sides
// until the walkers have passed. This avoids a left-right dance when both
// people give way at once. Workers bound to a tool stay at their posts.
function pass(g, a, b) {
  const x = a.x - b.x,
    z = a.z - b.z
  if (abs(x) > 2.32 || abs(z) > 2.32 || abs(a.y - b.y) > 0.6) return
  const left = !a.working && !a.busy,
    right = !b.working && !b.busy
  if (!left && !right) return
  const vx = a.walkX - b.walkX,
    vz = a.walkZ - b.walkZ,
    speed = hypot(vx, vz)
  const dx = a.routeX - b.routeX,
    dz = a.routeZ - b.routeZ
  const d = hypot(x, z)
  // Closing on a parallel route after yielding is not a fresh impact.
  if (d < 0.652 && d > 0.001 && -(vx * x + vz * z) > 0.74 * d) {
    const closing = ((b.vx - a.vx) * x + (b.vz - a.vz) * z) / d
    bump(g, a, b, x / d, z / d, closing)
  }
  let nx, nz, gap
  if (speed > 0.22) {
    const along = -(dx * vx + dz * vz) / speed
    // A broad load blocks the view. A slow walker can see and yield in
    // time, but at a brisk crossing even a prompt sidestep may be too late.
    const loaded = a.basket || b.basket
    const early = loaded ? max(0.68, speed * 0.3) : max(0.9, speed * 0.83)
    if (along < -0.71 || along > early) return
    const side = (z * vx - x * vz) / speed
    const dir = side < -0.025 ? -1 : 1
    nx = -dir * vz / speed
    nz = dir * vx / speed
    gap = dx * nx + dz * nz
  } else {
    if (dx * dx + dz * dz >= 0.78 ** 2 || d < 0.001) return
    nx = x / d
    nz = z / d
    gap = dx * nx + dz * nz
  }
  if (gap > 0.78) return
  const amount = min(0.8, 0.78 - gap) * (left && right ? 0.5 : 1)
  if (left) {
    a.aimX += nx * amount
    a.aimZ += nz * amount
  }
  if (right) {
    b.aimX -= nx * amount
    b.aimZ -= nz * amount
  }
}

function moveAside(s, p, dt) {
  const len = hypot(p.aimX, p.aimZ)
  p.ready = len ? min(1, (p.ready ?? 0) + dt * 5.5) : 0
  if (!len && !p.sx && !p.sz) return
  const scale = len > 0.81 ? 0.81 / len : 1
  const dx = p.aimX * scale - p.sx,
    dz = p.aimZ * scale - p.sz
  const pace = s.time - p.reply?.at < 0.42 ? 2.34 : len ? 1.26 * p.ready : 0.73
  const take = min(1, (dt * pace) / (hypot(dx, dz) || 1))
  const sx = p.sx + dx * take,
    sz = p.sz + dz * take
  const x = p.routeX + sx,
    z = p.routeZ + sz
  if (len && (hypot(s.x - x, s.z - z) < 0.79 || !openStep(s, x, z))) return
  p.sx = sx
  p.sz = sz
}

export function crossingTick(g, dt) {
  if (dt <= 0) return
  const list = pedestrians(g)
  for (const p of list) {
    p.aimX = p.aimZ = 0
    if (p.id >= 0 && !p.working && !p.busy) steerRoots(g, p)
  }
  for (let j = 0; j < list.length; j++)
    for (let k = j + 1; k < list.length; k++) pass(g, list[j], list[k])
  for (const p of list) if (p.id >= 0 && !p.busy) moveAside(g.s, p, dt)
}
