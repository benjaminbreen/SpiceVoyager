import { fieldJobs } from './countryWork.js'
import { fieldPosition, follower } from './farmRoutes.js'
import { dayPlan, dayPlanFor, amendRun, loseStores } from './daily.js'
import { incidentCredit } from './mishaps.js'
import { playerCause, aidCredit, causeOf, causePenalty, createCause, markCause } from './causes.js'
import { bearing, dist, towards, walkable, wrap } from './world.js'
import { bankObstacle, surfaceHeight } from './habitat.js'
import { stoneAt } from './field.js'
import { portPlan } from './portPlan.js'
import { solidsAt } from './solids.js'
import { gap, massOf, rolls, shapes, shove, stands, unsettle } from './rigid.js'
import { Vec3 } from 'cannon-es'

const { sin, cos, abs, max, min, hypot, atan2, floor, PI } = Math
const allowance = 0.57
const patches = [
  [-1.41, -1.1],
  [0.29, 1.51],
  [-1.38, 0.91],
  [1.37, -0.37],
  [0.39, -1.87],
]
export const flockSize = (q) => (q.i === 2 ? 3 : q.i === 4 ? 5 : 4)
const stock = (q) => (q.kind === 'goat' ? 'goats' : 'sheep')
const turn = (a, b, k) => a + wrap(b - a) * k
const angle = (a, b) => atan2(b.x - a.x, b.z - a.z)
const ground = (s, x, z) => surfaceHeight(s.port, x, z, !!s.country) + 0.012

// Start a flight at exactly the same hoof positions the player saw, including
// the look up and small sidestep when approached at a walk.
// Sidesteps are local to an observed scene. Use the same hoof positions
// for the model, a collision, and the start of any subsequent stampede.
const passingFlocks = new WeakMap()
export function noteFlock(s, q, animals) {
  let frame = passingFlocks.get(s)
  if (!frame) passingFlocks.set(s, (frame = { groups: new Map() }))
  if (frame.time !== s.time) {
    frame.time = s.time
    frame.groups.clear()
  }
  frame.groups.set(q, animals)
}
export function flockPosition(q, p, n, s, raw = false) {
  // A new tick may sample the road before livestockTick. Carry the
  // lateral step across that boundary, never the previous road position.
  const frame = !raw && passingFlocks.get(s)
  const prior = frame && frame.time <= s.time && s.time - frame.time < 0.085 && frame.groups.get(q)?.[n]
  if (prior && frame.time === s.time) return { ...prior }
  const clock = s.time * (0.57 + 0.041 * n) + 3.014 * n + q.i
  const a = (2 * PI * n) / 5 + q.i
  const swing = sin(clock)
  const d = 0.74 * (swing - 0.667 * swing ** 3 + 0.2 * swing ** 5)
  const trail = follower(q, p, n)
  const mix = trail?.blend ?? 0
  const pace = cos(clock) ** 5 * (1 - mix) + mix * p.pace
  const px = (q.herd.x + patches[n][0] + sin(a) * d) * (1 - mix) + (trail?.x ?? 0) * mix
  const pz = (q.herd.z + patches[n][1] + cos(a) * d) * (1 - mix) + (trail?.z ?? 0) * mix
  const alert = max(0, min(1, 2.9 - hypot(px - s.x, pz - s.z)))
  const x = px + alert * (px - s.x) * 0.49 + (prior?.sx || 0),
    z = pz + alert * (pz - s.z) * 0.49 + (prior?.sz || 0)
  const yaw = a + PI * (0.5 - 0.5 * Math.tanh(3 * cos(clock))) + 0.11 * sin(clock * 0.7)
  return {
    x,
    z,
    yaw: trail ? turn(yaw, trail.yaw, mix) : yaw,
    phase: mix ? p.phase * 1.34 + 2.3 * n : d * 12,
    pace,
    alert,
  }
}

function playerReach(g) {
  if (g.atBench || g.sitting || g.swimming || g.s.alarm) return 0
  if (g.swing > 0) return 2.28
  if (g.roll || g.speed > 7 || (g.sprint > 0.5 && g.speed > 2)) return 1.91
  return g.speed > 4.5 ? 0.84 : 0
}

// Read only the district's live simulation. Do not populate a district or
// wake its cargo just to look for something that might frighten a flock.
const loadsHere = (s) => (s.waters?.i === s.port ? s.waters[s.country ? 'inland' : 'loose'] : null)
const streetHere = (g) => (g.local?.objects && g.local.port === g.s.port && !g.local.room ? g.local : null)
function movable(o) {
  const shape = shapes[o.kind]
  return shape && !o.gone && !o.held && !o.wet && !o.stem && !shape.still && !shape.litter
}
function rolling(o) {
  return (
    !o.sleep &&
    o.source !== 'farm' &&
    movable(o) &&
    o.vx ** 2 + o.vz ** 2 + (o.vy ?? 0) ** 2 > (massOf(o) > 18 ? 3.24 : 10)
  )
}
function brokenClay(g) {
  const { s, crash } = g
  if (
    crash?.port === s.port &&
    crash.country === !!s.country &&
    s.time >= crash.at &&
    s.time - crash.at < 0.16
  )
    return crash
}
const inEarshot = (a, p) => hypot(a.x - p.x, a.y + 0.49 - p.y, a.z - p.z) < 3

// Estimate the closest approach over a fraction of a second. An object
// rolling away, passing high overhead or moving along the far lane is safe.
function threatens(animals, o, r, vx, vy, vz) {
  const vv = vx * vx + vy * vy + vz * vz
  for (const a of animals) {
    const x = a.x - o.x,
      y = a.y + 0.49 - o.y,
      z = a.z - o.z
    if (x * x + z * z > (r + 4.8) ** 2 || abs(y) > r + 3.3) continue
    const closing = x * vx + y * vy + z * vz
    if (closing <= 0 && x * x + y * y + z * z > (r + 0.33) ** 2) continue
    const t = min(0.38, max(0, closing / vv))
    if (abs(y - vy * t) > 0.74 + r) continue
    if ((x - vx * t) ** 2 + (z - vz * t) ** 2 < (r + 0.91) ** 2) return true
  }
  return false
}
function hazard(g, animals, reach, loads, street, crash) {
  const s = g.s
  if (reach && animals.some((a) => abs(a.y + 0.55 - s.y) < 1.45 && dist(s, a) < reach)) return s
  if (crash && animals.some((a) => inEarshot(a, crash))) return crash
  if (loads)
    for (const o of loads) {
      if (rolling(o) && threatens(animals, o, shapes[o.kind].r * (o.k ?? 1), o.vx, o.vy ?? 0, o.vz)) return o
    }
  if (street)
    for (const o of street.objects) {
      if (o === street.carried || o.broken) continue
      const { position, velocity: v } = o.body
      if (v.lengthSquared() > 10 && threatens(animals, position, o.r, v.x, v.y, v.z)) return o
    }
}

const feet = [0.33, 0.58]
const offsets = [0, 0.55, -0.55, 1.13, -1.13, 1.63, -1.63]
export function clearHoof(s, a, x, z) {
  const y = ground(s, x, z)
  if (y < 0.27 || abs(y - a.y) > 0.29 || bankObstacle(s.port, !!s.country, x, z)) return false
  if (s.port < 3) {
    if (!walkable(s.port, x, z, a.y) || stoneAt(s.port, x, z, 0.16)) return false
  } else if (!portPlan(s.port, s.country).open(x, z)) return false
  return !solidsAt(s)?.touch(x, y, z, 0.19, feet)
}

// Turn before stepping. At a river or wall try to run along its edge, and
// measure stride by the distance actually covered, including on a detour.
function move(s, a, yaw, speed, dt, person = false) {
  const step = speed * dt
  const heading = turn(a.yaw, yaw, min(1, dt * (person ? 10 : 14)))
  for (const off of offsets) {
    const direction = heading + off
    const dx = sin(direction),
      dz = cos(direction)
    const look = max(step, 0.26)
    if (
      step &&
      (!clearHoof(s, a, a.x + look * dx, a.z + look * dz) ||
        !clearHoof(s, a, a.x + step * dx, a.z + step * dz))
    )
      continue
    a.x += step * dx
    a.z += step * dz
    a.vx = speed * dx
    a.vz = speed * dz
    a.y = ground(s, a.x, a.z)
    a.phase += step * (person ? 5.75 : 8.42)
    a.pace = min(1.16, speed / (person ? 2.65 : 1.5))
    a.yaw = direction
    return
  }
  a.pace = 0
  a.vx = a.vz = 0
  a.yaw = heading
}

function seek(s, a, goal, dt, speed, radius, person = false) {
  const gap = dist(a, goal) - radius
  move(s, a, angle(a, goal), min(speed, max(0, gap * 4.5)), dt, person)
  return gap
}

// A shoulder or foreleg clips a load. Only the closing component of the
// relative velocity transfers momentum, with a lighter animal giving way
// more readily. Use the same off-centre impulse and spin as a player's push.
function knock(g, e, a, n, o, items) {
  const body = o.body
  const p = body?.position ?? o
  if (abs(a.x - p.x) > 1.55 || abs(a.z - p.z) > 1.55 || abs(a.y + 0.38 - p.y) > 1.1) return
  if (!body && (!movable(o) || o.source === 'farm')) return
  const size = n === 2 ? 0.64 : 1
  const x = a.x + 0.26 * size * sin(a.yaw),
    z = a.z + 0.26 * size * cos(a.yaw),
    y = a.y + 0.32 * size
  const dx = p.x - x,
    dz = p.z - z
  const d = hypot(dx, dz)
  if (!d) return
  const r = 0.29 * size
  const touch = body ? null : gap(o, x, y, z)
  if (body ? d > o.r + r || abs(y - p.y) > o.h + r : touch.d > r) return
  const nx = dx / d,
    nz = dz / d
  const drive = a.vx * nx + a.vz * nz
  const closing = drive - (body?.velocity.x ?? o.vx ?? 0) * nx - (body?.velocity.z ?? o.vz ?? 0) * nz
  if (drive < 0.55 || closing < 1.12) return
  const mass = body?.mass ?? massOf(o)
  const weight = n === 2 ? 16 : e.i === 4 ? 44 : 31
  const j = min(mass * 5.2, (1.18 * closing) / (1 / weight + 1 / mass))
  const lift = 0.19 * j
  if (body) {
    body.wakeUp()
    body.applyImpulse(new Vec3(j * nx, lift, j * nz), new Vec3(-nx * o.r, y - p.y, -nz * o.r))
  } else {
    const { form } = shapes[o.kind]
    const round = form === 'ball' || (form === 'drum' && !stands(o))
    o.vx ??= 0
    o.vy ??= 0
    o.vz ??= 0
    shove(o, j * nx, lift, j * nz, touch.x, round ? o.y + rolls(o) : touch.y, touch.z)
    unsettle(items, o)
  }
  markCause(g.s, o, e.cause)
  a.shy = Math.sign(a.vx * nz - a.vz * nx) || (n % 2 ? 1 : -1)
  a.flight = atan2(-nx, -nz) - a.shy * 1.11
  a.bump = 1
  a.startled = e.age + 0.67
  e.kicks = (e.kicks ?? 0) + 1
  g.emit('thud', 2)
  return true
}

function contact(g, e, a, n) {
  // Leave time for a recoil between contacts. Led animals and animals
  // rejoining the route cannot keep driving cargo down the street.
  if (e.age > 4 || a.startled > e.age || e.kicks >= 2 * e.animals.length) return
  const items = loadsHere(g.s)
  if (items) for (const o of items) if (knock(g, e, a, n, o, items)) return
  const street = streetHere(g)
  if (street)
    for (const o of street.objects) if (!o.broken && o !== street.carried && knock(g, e, a, n, o)) return
}

function escapeAngle(e, a, n) {
  let yaw = a.flight + sin(e.age * 3 + n) * 0.18
  // Veer to the open side of a flock mate crossing in front.
  for (const b of e.animals) {
    if (b === a) continue
    const d = dist(a, b)
    if (d >= 0.96) continue
    const da = wrap(angle(a, b) - yaw)
    if (abs(da) < 1.58) yaw -= (Math.sign(da) || 1) * (0.96 - d) * 1.43
  }
  return yaw
}

export function scatter(g, q, p, animals, threat) {
  const s = g.s,
    i = q.i,
    worker = q.worker,
    day = floor(s.ship.day)
  if (s.herdDay?.day !== day) s.herdDay = { day, seen: {} }
  s.herdDay.seen[i * 4 + worker] = true
  const direct = threat === s
  const cause = direct ? playerCause(g) : (causeOf(s, threat) ?? createCause(s, false, 'flock'))
  if (!direct) markCause(s, threat, cause)
  const reason =
    (direct ? 'Scattered ' : threat === g.crash ? 'Breaking pottery scattered ' : 'Loose cargo scattered ') +
    q.name +
    '’s ' +
    stock(q)
  const credit = -causePenalty(s, cause, i, reason)
  const run = dayPlanFor(s).runs[worker]
  const delay = run?.delay ?? 0,
    loss = run?.loss ?? 0
  // Reserve time in the timetable immediately so the market cannot announce
  // the missing flock while the shepherd is still chasing it.
  const pending = !!run && amendRun(s, i, worker, delay + allowance, loss + 1)
  const { x, y, z, yaw, phase } = p
  s.strays = {
    i,
    worker,
    day,
    country: p.country,
    start: s.ship.day,
    x,
    z,
    age: 0,
    leader: { x, y, z, yaw, phase, pace: 0 },
    animals,
    lead: -1,
    cause,
    credit,
    pending,
    delay,
    loss,
    road: p.run ? { run: p.run, d: p.d, lane: { length: p.lane.length } } : null,
  }
  const from = threat.body?.position ?? threat
  for (const [n, a] of animals.entries()) {
    // Hand control to the flight and roundup poses.
    delete a.sx
    delete a.sz
    delete a.listen
    delete a.look
    delete a.answer
    a.flight = angle(dist(from, a) < 0.05 ? p : from, a) + 0.52 * sin(2.4 * n)
    a.vx = a.vz = 0
    a.fear = 1
    a.alert = 1
  }
  g.emit('goat')
  if (cause.player) g.notice(q.name + '’s ' + stock(q) + ' scattered · Get close and lead one back')
}

export function roundup(q, s) {
  const e = s.strays
  if (
    !e ||
    q.i !== e.i ||
    q.worker !== e.worker ||
    s.port !== q.i ||
    !!s.country !== e.country ||
    floor(s.ship.day) !== e.day
  )
    return
  return {
    ...e.road,
    ...e.leader,
    country: e.country,
    animals: e.animals,
    chase: min(1, e.leader.pace),
    mode: 'roundup',
  }
}

function unavailable(g) {
  const s = g.s
  return s.skiff || s.room || s.wild || s.life.over || s.life.wreck || s.ship.trade.crossing || g.fight
}
export function herdAction(g) {
  const s = g.s,
    e = s.strays
  if (
    !e ||
    e.done ||
    e.age < 0.72 ||
    unavailable(g) ||
    g.atBench ||
    g.sitting ||
    g.dialog ||
    g.motion ||
    g.jumpCount ||
    g.swimming ||
    s.alarm ||
    s.holding ||
    g.local?.held
  )
    return
  const q = fieldJobs(e.i)[e.worker]
  if (!roundup(q, s)) return
  if (e.lead >= 0) {
    const to = e.leader
    return [
      'Call the ' +
        q.kind +
        ' · ' +
        q.name +
        ' ' +
        Math.ceil(dist(s, to)) +
        ' paces ' +
        towards(bearing(s, to)),
      'herd',
      e.lead,
    ]
  }
  let best = 2.7,
    index = -1
  for (const [n, a] of e.animals.entries()) {
    const d = dist(s, a)
    if (!a.home && dist(a, e.leader) > 1.85 && abs(a.y - s.y) < 1.15 && d < best) {
      best = d
      index = n
    }
  }
  if (index >= 0) return ['Lead a stray ' + q.kind + ' back to ' + q.name, 'herd', index]
}
export function herdPress(g, action) {
  const next = herdAction(g)
  if (!next || next[2] !== action[2]) return
  const e = g.s.strays
  if (e.lead < 0) e.since = e.age
  e.lead = next[2]
  e.call = 1.65
  g.emote('beckon', 0.86)
  g.emit('goat')
  g.notice('Walk back to ' + fieldJobs(e.i)[e.worker].name + ' · Keep the stray close')
}

function result(g, e, helped, abandoned = false) {
  const s = g.s,
    q = fieldJobs(e.i)[e.worker]
  e.done = true
  e.finish = e.age
  let lost = false
  if (e.day === floor(s.ship.day)) {
    if (e.pending) {
      const delay = e.delay + (abandoned ? allowance : min(allowance, 24 * (s.ship.day - e.start)))
      const updated = amendRun(s, e.i, e.worker, delay, e.loss + (helped ? 0 : 1))
      lost = !helped && updated
    } else if (!helped) lost = loseStores(s, e.i)
  }
  if (helped) {
    const reason = 'Helped ' + q.name + ' gather the ' + stock(q)
    const credit = e.credit ? incidentCredit(s, e.i, e.credit, reason) : aidCredit(s, e.cause, e.i, reason)
    g.notice('You brought a stray back to ' + q.name + (credit ? ' · Standing +' + credit : ''))
  } else g.notice(q.name + ' rounded up the flock' + (lost ? ' · One fewer load of provisions' : ''))
}
export function settleHerd(g) {
  const e = g.s.strays
  if (!e) return
  if (!e.done) result(g, e, false, true)
  delete g.s.strays
}

function gather(g, e, dt) {
  const s = g.s,
    q = fieldJobs(e.i)[e.worker],
    person = e.leader
  const route = fieldPosition(q, s, true)
  if (!route) return settleHerd(g)
  const age = e.age
  for (const a of e.animals) {
    a.vx = a.vz = 0
    a.bump = max(0, (a.bump ?? 0) - 2.9 * dt)
  }
  if (e.done) {
    // On the way home the timetable may have crossed into the next map
    // during the chase. Let the player see the flock reach the pass first.
    const gate = route.country !== e.country && portPlan(e.i, e.country).places.find((p) => p.kind === 'pass')
    const gap = seek(s, person, gate || route, dt, 4.6, 0, true)
    let joined = gap < (gate ? 0.9 : 0.36)
    for (const [n, a] of e.animals.entries()) {
      const place = gate || flockPosition(q, route, n, s)
      a.fear = max(0, a.fear - dt * 2)
      if (seek(s, a, place, dt, 5, 0) > (gate ? 1.65 : 0.4)) joined = false
    }
    if (joined || age - e.finish > 12) delete s.strays
    return
  }
  const lead = e.animals[e.lead]
  // The shepherd works round the other strays first. When the player
  // takes one in hand the shepherd waits, offering a steady destination.
  const chase = e.animals.find((a) => !a.home && a !== lead)
  if (age > 0.38) {
    if (lead) move(s, person, angle(person, s), 0, dt, true)
    else if (chase) seek(s, person, chase, dt, 3.65, 1.28, true)
    else move(s, person, person.yaw, 0, dt, true)
  }
  e.call = max(0, (e.call ?? 0) - dt)
  const crash = !lead && age > 1.7 && age < 6 && brokenClay(g)
  for (const [n, a] of e.animals.entries()) {
    const flight = 1.18 + 0.135 * n
    const toPlayer = dist(a, s)
    if (crash && !a.reacted && inEarshot(a, crash) && causeOf(s, crash)?.id === e.cause?.id) {
      a.reacted = true
      a.flight = angle(crash, a)
      a.startled = age + 0.62
    }
    a.fear = max(0, 1 - age / (flight + 0.75), (a.startled ?? 0) - age)
    if (a === lead) {
      a.fear = 0
      seek(s, a, s, dt, e.call ? 4.75 : 3.4, 0.78)
      if (dist(a, person) < 2.76 && dist(s, person) < 2.38 && age > 1.3 && age - (e.since ?? 0) > 0.45) {
        return result(g, e, true)
      }
    } else if (age < flight || a.startled > age) {
      move(s, a, escapeAngle(e, a, n), (4.47 - 0.22 * n) * (1 - a.bump * 0.67), dt)
      contact(g, e, a, n)
    } else {
      // A last stray breaks away when the crook gets close. Leave the
      // player time to head it off even in a narrow pass.
      const loose = n === e.animals.length - 1 && age < 8 && !lead
      if ((!loose && age > 2.1 && dist(a, person) < 1.82 && a === chase) || age > 10.5 + n * 0.6)
        a.home = true
      if (a.home) seek(s, a, person, dt, 3.25, 1.23 + 0.27 * n)
      else if (loose && dist(a, person) < 3.9 && toPlayer > 2.8 && dist(a, e) < 7)
        move(s, a, angle(person, a) + 0.48 * sin(age * 2.3), 3.41, dt)
      else if (toPlayer < 1.12 && g.speed > 4.5 && age < 6) move(s, a, angle(s, a), 2.7, dt)
      else {
        // At a wall the first arrivals stop short. Let the next one turn
        // out of their way before it looks back towards the shepherd.
        const neighbour = e.animals.find((b) => b !== a && dist(a, b) < 0.79)
        if (neighbour) move(s, a, angle(neighbour, a), 1.08, dt)
        else move(s, a, angle(a, person), 0, dt)
      }
    }
  }
  if (age > (lead ? 19 : 13.5)) result(g, e, false)
}

export function herdTick(g, dt) {
  const s = g.s,
    e = s.strays
  if (e) {
    const q = fieldJobs(e.i)[e.worker]
    if (unavailable(g) || !roundup(q, s) || dist(s, e.leader) > 32 || s.ship.day - e.start > 0.028)
      return settleHerd(g)
    // Let the flight play out before offering help, and leave the
    // prompt to the seller if the animals have overturned a stall.
    if (e.cause?.player === false && !e.alerted && e.age > 1.26) {
      e.alerted = true
      if (!s.topple && !s.spill && !e.done && e.lead < 0 && dist(s, e.leader) < 14)
        g.notice('Lead a stray back to ' + q.name)
    }
    if (e.age < 2.4 && e.age >= (e.hoofAt ?? 0)) {
      const a = e.animals[Math.floor(e.age * 4) % e.animals.length]
      e.hoofAt = e.age + 0.168 + e.age * 0.045
      g.emit('hooves', { pan: sin(bearing(s, a) - s.yaw) * 0.71, distance: dist(s, a) })
    }
    for (let remaining = dt; remaining > 1e-8 && s.strays; remaining -= 0.04) {
      const step = min(remaining, 0.04)
      e.age += step
      gather(g, e, step)
    }
    return
  }
  if (
    !dayPlan(s.port)?.runs.some((r) => r.cargo === 'goat' || r.cargo === 'sheep') ||
    unavailable(g) ||
    g.dialog
  )
    return
  const reach = playerReach(g),
    loads = loadsHere(s),
    street = streetHere(g),
    crash = brokenClay(g)
  if (
    !reach &&
    !crash &&
    !loads?.some(rolling) &&
    !street?.objects.some((a) => !a.broken && a.body.velocity.lengthSquared() > 10)
  )
    return
  for (const q of fieldJobs(s.port)) {
    if (!q.herd || (s.herdDay?.day === floor(s.ship.day) && s.herdDay.seen[q.i * 4 + q.worker])) continue
    const p = fieldPosition(q, s, true)
    if (!p || p.country !== !!s.country || dist(s, p) > 23) continue
    const length = p.run ? 3 - Number(p.mode === 'return') : flockSize(q)
    const animals = Array.from({ length }, (_, n) => {
      const a = flockPosition(q, p, n, s)
      a.y = ground(s, a.x, a.z)
      return a
    })
    const threat = hazard(g, animals, reach, loads, street, crash)
    if (threat) return scatter(g, q, p, animals, threat)
  }
}
