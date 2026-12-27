import { climbTime, earn, leapReach, once } from './skills.js'
import { bankObstacle, relief } from './habitat.js'
import { districtRoofs, nearRoofs, roofY } from './roofline.js'
import { portPlan } from './portPlan.js'
import { ports, homes, dist, bearing, clamp, walkable, floor } from './world.js'
import { stoneAt } from './field.js'
import { solidsAt, GIRTH } from './solids.js'
import { skidTop } from './skids.js'
const { sin, cos, abs, hypot, max, min, PI } = Math
const layouts = []
const mix = (a, b, f) => a + (b - a) * f
const ease = (f) => f * f * (3 - 2 * f)
export function roofs(i) {
  if (i < 0 || i >= 3) return []
  return (layouts[i] ??= homes[i].flatMap(([x, z, w, d, a], id) => {
    if (i === 1 && id === 1) return [] // The twin towers occupy this roof.
    const p = ports[i],
      c = cos(a),
      s = sin(a),
      pad = i === 2 ? 0.17 : 0.57
    return [{ id, x: x + p.x, z: z + p.z, w: w / 2 + pad, d: d / 2 + pad, c, s, i }]
  }))
}
export function local(r, x, z) {
  const dx = x - r.x,
    dz = z - r.z
  return [dx * r.c - dz * r.s, dx * r.s + dz * r.c]
}
export function tile(r, u, v) {
  const y =
    r.eave != null
      ? roofY(r, u, v)
      : r.i === 2
        ? 5.04 + (abs(u) > r.w - 0.44 ? 0.57 : 0)
        : [5.16, 6.59][r.i] + 1.46 * (1 - abs(v) / r.d)
  return { x: r.x + u * r.c + v * r.s, z: r.z - u * r.s + v * r.c, y }
}
function nearby(i, x, z, country) {
  if (i !== 1 && i < 3) return roofs(i)
  const more = nearRoofs(i, x, z, country)
  return i === 1 && dist({ x, z }, ports[1]) < 31 ? [...roofs(i), ...more] : more
}
export function surfaceAt(i, x, z, country = false) {
  let top
  for (const r of nearby(i, x, z, country)) {
    if (abs(r.x - x) > r.w + r.d || abs(r.z - z) > r.w + r.d) continue
    const [u, v] = local(r, x, z)
    if (abs(u) <= r.w && abs(v) <= r.d) {
      const p = tile(r, u, v)
      if (!top || p.y > top.y) top = { ...p, r }
    }
  }
  return top
}
export function underfoot(s) {
  if (s.port < 0 || s.room) return
  const hit = surfaceAt(s.port, s.x, s.z, s.country)
  if (hit && Math.abs(hit.y - s.y) < 0.26) return hit
}
export function rockTop(b, x, z) {
  return b.y + b.w * (0.62 * Math.sqrt(max(0.02, 1 - ((b.x - x) ** 2 + (b.z - z) ** 2) / b.w ** 2)) - 0.18)
}
export function ground(s, x = s.x, z = s.z) {
  const y = floor(s.port, x, z)
  if (s.y > 3.05) {
    const r = surfaceAt(s.port, x, z, s.country)
    if (r && s.y >= r.y - 0.68) return r.y
  }
  // Whatever is drawn there and firm enough to stand on. Paving laid on the ground is not a step.
  let firm = solidsAt(s)?.top(x, z, s.y) ?? -Infinity
  if (firm < y + 0.06) firm = -Infinity
  if (s.port >= 0 && !s.country && !s.room && !s.wild) firm = max(firm, skidTop(s.port, x, z))
  if (s.port >= 3) {
    if (s.country) return max(firm, y + relief(portPlan(s.port, true), x, z))
    return max(firm, portPlan(s.port).strand(x, z) ?? y)
  }
  const b = stoneAt(s.port, x, z, 0)
  return max(firm, b ? max(y, rockTop(b, x, z)) : y)
}
// The hillside itself. A slope steeper than a body can lean into is a wall.
function steep(s, x, z) {
  const dx = x - s.x,
    dz = z - s.z,
    l = hypot(dx, dz)
  if (l < 1e-6) return false
  const y = floor(s.port, x + (dx / l) * 0.3, z + (dz / l) * 0.3)
  return y > s.y + 0.72 && y > floor(s.port, x, z) + 0.34
}
// Move a walker who has just stepped from (x0, z0) clear of rocks and walls.
// Returns the face that was met, so that the stride can follow along it.
export function clearOf(s, x0, z0) {
  const solids = solidsAt(s)
  if (!solids || underfoot(s)) return null
  // The shelving sand under the water is no rock to be rescued from.
  if (s.port >= 3 && !s.country) {
    const plan = portPlan(s.port)
    if (plan.distance(s.x, s.z) < 1.1 && !plan.free(s.x, s.z)) return null
  }
  // Caught inside a rock, by an old save or by scenery that came late: go to
  // the nearest clear ground.
  const caught = solids.touch(x0, s.y, z0)
  if (caught && caught.deep > GIRTH + 0.1)
    for (let r = 0.4; r < 9; r += 0.4)
      for (let k = 0; k < 16; k++) {
        const a = (k * PI) / 8,
          x = x0 + cos(a) * r,
          z = z0 + sin(a) * r,
          y = ground({ ...s, y: s.y + 0.8 }, x, z)
        if (abs(y - s.y) > 1.4 || solids.touch(x, y, z) || solids.under(x, y, z)) continue
        if (!canStep({ ...s, x: x0, z: z0, y: max(y, s.y) }, x, z)) continue
        Object.assign(s, { x, z, y })
        return null
      }
  const got = solids.slide(x0, z0, s.x, s.z, s.y)
  if (!got.hit) return null
  const from = { ...s, x: x0, z: z0 }
  if (canStep(from, got.x, got.z)) {
    s.x = got.x
    s.z = got.z
  } else {
    s.x = x0
    s.z = z0
  }
  return got.hit
}
// A house stands on a little more ground than its roof covers. Someone coming off the
// roof is above that strip, not walled out of it.
function pastEaves(s, x, z) {
  if (s.y <= 3.05) return false
  for (const r of nearby(s.port, x, z, s.country)) {
    const [u, v] = local(r, x, z)
    if (abs(u) > r.w + 1.2 || abs(v) > r.d + 1.2) continue
    const e = tile(r, clamp(u, -r.w, r.w), clamp(v, -r.d, r.d))
    if (s.y < e.y - 0.68) continue
    const dx = x - e.x,
      dz = z - e.z,
      l = hypot(dx, dz) || 1
    if (s.port < 3) {
      if ([0.25, 0.55].some((d) => walkable(s.port, x + (dx / l) * d, z + (dz / l) * d, s.y))) return true
      continue
    }
    const plan = portPlan(s.port, s.country)
    if ([0.35, 0.75, 1.15].some((d) => plan.free(x + (dx / l) * d, z + (dz / l) * d))) return true
  }
  return false
}
export function canStep(s, x, z) {
  if (s.port >= 0 && bankObstacle(s.port, s.country, x, z, s)) return false
  if (s.port >= 0 && !s.country && !s.room && !s.wild && skidTop(s.port, x, z) > s.y + 0.42) return false
  const r = s.y > 3.05 && surfaceAt(s.port, x, z, s.country)
  if (r && s.y >= r.y - 0.68) return true
  if (s.port >= 3) return portPlan(s.port, s.country).free(x, z, true) || (!r && pastEaves(s, x, z))
  if ((!walkable(s.port, x, z, s.y) && !(!r && pastEaves(s, x, z))) || steep(s, x, z)) return false
  const b = stoneAt(s.port, x, z)
  return !b || s.y > b.y + 0.37 * b.w - 0.17
}
export function lip(r, side, along) {
  const horizontal = abs(side) === 1,
    limit = (horizontal ? r.d : r.w) - 0.45
  along = clamp(along, -limit, limit)
  const u = horizontal ? r.w * Math.sign(side) : along,
    v = horizontal ? along : r.d * Math.sign(side)
  const edge = tile(r, u, v)
  const nx = (horizontal ? r.c : r.s) * Math.sign(side),
    nz = (horizontal ? -r.s : r.c) * Math.sign(side)
  const top = tile(
    r,
    u - (horizontal ? Math.sign(side) * 0.92 : 0),
    v - (horizontal ? 0 : Math.sign(side) * 0.92),
  )
  return { r, side, along, edge, top, nx, nz, yaw: Math.atan2(-nx, nz) }
}
export function approach(s, air = false) {
  if (s.room || s.port < 0 || underfoot(s)) return
  let best
  for (const r of nearby(s.port, s.x, s.z, s.country)) {
    const [u, v] = local(r, s.x, s.z)
    const dx = abs(u) - r.w,
      dz = abs(v) - r.d
    if (max(dx, dz) > 1.69 || max(dx, dz) < -0.58) continue
    const l = dx > dz ? lip(r, Math.sign(u), v) : lip(r, Math.sign(v) * 2, u)
    const d = dist(s, l.edge),
      view = cos((air ? s.heading : s.yaw) - l.yaw),
      gap = l.edge.y - s.y
    if (
      air
        ? view < 0.56 || d > 0.83 || gap < 0.08 || gap > 2.04
        : view < 0.19 || d > 1.79 || gap < 1.22 || gap > 12.2
    )
      continue
    if (!best || d < best.d) best = { ...l, d }
  }
  return best
}
function jumpArc(s, next) {
  let arc = 1.49 + 0.055 * next.d
  // Clear the ridge of the departure roof and any projecting cornice.
  for (let j = 1; j < 12; j++) {
    const f = j / 12,
      x = mix(s.x, next.goal.x, f),
      z = mix(s.z, next.goal.z, f)
    const hit = surfaceAt(s.port, x, z, s.country)
    if (hit) arc = max(arc, (hit.y + 0.08 - mix(s.y, next.goal.y, f)) / (4 * f * (1 - f)))
    else if (
      s.port >= 3 &&
      portPlan(s.port, s.country).features.some(
        (q) => abs(q.x - x) < q.w / 2 + 0.3 && abs(q.z - z) < q.d / 2 + 0.3,
      )
    )
      return Infinity
    if (arc > 3.55) return Infinity
  }
  return arc
}
export function link(s, auto = false, fast = false) {
  const under = underfoot(s)
  if (!under) return
  let best
  for (const r of nearby(s.port, s.x, s.z, s.country)) {
    if (r === under.r) continue
    const [u, v] = local(r, s.x, s.z)
    if (abs(u) > r.w + 12 || abs(v) > r.d + 12) continue
    const goal = tile(r, clamp(u, 0.86 - r.w, r.w - 0.86), clamp(v, 0.86 - r.d, r.d - 0.86))
    const d = dist(goal, s),
      aim = bearing(s, goal),
      facing = cos(aim - s.yaw)
    const range = (s.kit?.feet === 'runner' ? 8.7 : 7.1) + leapReach(s) + (fast ? 3.15 : 0)
    if (d > range || (!auto && facing < 0.71) || goal.y - s.y > (fast ? 3.85 : 2.35) || s.y - goal.y > 10)
      continue
    const score =
      d + (s.roofs?.includes(s.port + '-' + r.id) ? (auto ? 5 : 1) : 0) + (auto ? 0 : 7 * (1 - facing))
    if (best && best.score <= score) continue
    const arc = jumpArc(s, { goal, d })
    if (Number.isFinite(arc)) best = { d, goal, r, aim, score, arc }
  }
  return best
}
function finish(g, r) {
  g.motion = null
  g.jumpCount = g.vertical = g.speed = 0
  g.landing = 0.76
  g.emit('land')
  if (r) visitRoof(g, r)
}
export function visitRoof(g, r) {
  const s = g.s
  s.roofs ??= []
  const tag = s.port + '-' + r.id
  if (!s.roofs.includes(tag)) {
    s.roofs.push(tag)
    earn(s, 6, 'New roof')
    if (s.roofs.length === 2) g.notice('Runner’s shoes are in your outfit now · press G to wear them')
  }
  g.emit('save')
}
function begin(g, action) {
  const s = g.s
  g.motion = { ...action, time: 0, start: { x: s.x, z: s.z, y: s.y } }
  g.roll = g.swing = g.speed = g.vertical = g.jumpCount = g.hit = 0
  g.emit('whoosh')
}
export function startMove(g) {
  const s = g.s
  if (s.port < 0 || s.room || g.street?.held || g.jumpCount) return false
  const fast = g.sprint > 0.42 || g.dash > 0 || g.speed > 7.4 || g.roofAim > s.time
  const next = link(s, false, fast)
  if (next) {
    g.roofAim = 0
    begin(g, { kind: 'leap', ...next, fast })
    s.heading = next.aim
    return true
  }
  const wall = approach(s)
  if (wall) {
    begin(g, { kind: 'climb', ...wall, fast })
    s.heading = wall.yaw
    return true
  }
  const vault = vaultAt(s)
  if (!vault) return false
  begin(g, vault)
  s.heading = s.yaw
  return true
}
export function vaultAt(s) {
  if (s.port < 0 || s.port >= 3) return
  const dx = sin(s.yaw),
    dz = -cos(s.yaw)
  const rock = stoneAt(s.port, s.x + dx * 0.88, s.z + dz * 0.88, 0.48)
  if (!rock || s.y > rock.y + rock.w * 0.35) return false
  const length = dist(s, rock) + rock.w + 0.69
  const goal = { x: s.x + length * dx, z: s.z + length * dz }
  goal.y = floor(s.port, goal.x, goal.z)
  if (!canStep({ ...s, y: goal.y }, goal.x, goal.z) || abs(goal.y - s.y) > 1.4) return false
  const along = (rock.x - s.x) * dx + (rock.z - s.z) * dz
  if (along < 0.5 || abs((rock.x - s.x) * dz - (rock.z - s.z) * dx) > rock.w * 0.78) return false
  const grip = { x: s.x + along * dx + dz * 0.25, z: s.z + along * dz - dx * 0.25 }
  grip.y = rockTop(rock, grip.x, grip.z)
  return { kind: 'vault', goal, d: length, rock, grip, contact: along / length }
}
export function controlMove(g, k) {
  const m = g.motion
  if (m.kind === 'leap' || m.kind === 'vault') {
    if (k === 'shift' && m.f > 0.5) g.rollBuffer = 0.32
    return
  }
  if (m.kind === 'hang' && k === ' ' && (m.back || cos(g.s.yaw - m.yaw) < -0.2)) {
    g.motion = null
    g.jumpCount = 1
    g.vertical = 8.4
    g.kickoff = 0.38
    g.s.heading = m.back ? m.yaw + PI : g.s.yaw
    g.launchYaw = g.s.heading
    g.emit('jump')
    return
  }
  if (k === 'shift' && m.kind !== 'pull') {
    g.motion = null
    g.jumpCount = 1
    g.vertical = 0
    g.cool = 0.32
    g.releaseWall = 0.51
    g.emit('whoosh')
  } else if (k === ' ' && (m.turn || m.kind === 'climb')) {
    m.pull = true
  } else if (k === ' ' && m.kind === 'hang') {
    m.kind = 'pull'
    m.time = 0
  }
}
export function catchLedge(g) {
  if (g.releaseWall > 0 || g.kickoff || g.swimming || g.local?.held) return false
  const wall = approach(g.s, true)
  if (!wall) return false
  begin(g, { kind: 'climb', catching: true, ...wall })
  g.s.heading = wall.yaw
  return true
}
function hang(g, m, input, dt) {
  m.back = input.z < -0.43
  const side = m.side === 1 || m.side === -2 ? -1 : 1
  const walk = side * input.x * dt * (input.sprint ? 5.4 : 3.54)
  if (!m.turn && walk) {
    const limit = (abs(m.side) === 1 ? m.r.d : m.r.w) - 0.45
    const along = m.along + walk
    if (abs(along) > limit) {
      const to = lip(m.r, Math.sign(along) * (abs(m.side) === 1 ? 2 : 1), Math.sign(m.side) * 99)
      const x = to.edge.x + to.nx * 0.32,
        z = to.edge.z + to.nz * 0.32
      const beside = surfaceAt(g.s.port, x, z, g.s.country)
      if (!beside || beside.y < to.edge.y - 1.5) {
        m.turn = { to, from: lip(m.r, m.side, m.along), progress: 0 }
      }
    } else {
      const to = lip(m.r, m.side, along)
      const beside = surfaceAt(g.s.port, to.edge.x + to.nx * 0.32, to.edge.z + to.nz * 0.32, g.s.country)
      if (!beside || beside.y < to.edge.y - 1.5) Object.assign(m, to)
    }
  }
  if (m.turn) {
    const { from, to } = m.turn
    const f = ease(min(1, (m.turn.progress += dt / 0.226)))
    const yaw = from.yaw + Math.atan2(sin(to.yaw - from.yaw), cos(to.yaw - from.yaw)) * f
    const ox = to.nx * 0.45,
      oz = to.nz * 0.45
    m.edge = {
      x: mix(from.edge.x, to.edge.x, f) + sin(f * PI) * (ox + from.nx * 0.45) * 0.52,
      z: mix(from.edge.z, to.edge.z, f) + sin(f * PI) * (oz + from.nz * 0.45) * 0.52,
      y: mix(from.edge.y, to.edge.y, f),
    }
    g.s.yaw += yaw - m.yaw
    m.yaw = g.s.heading = yaw
    m.nx = -sin(yaw)
    m.nz = cos(yaw)
    if (f === 1) {
      Object.assign(m, to)
      m.turn = null
    }
  }
  g.s.x = m.edge.x + m.nx * 0.32
  g.s.z = m.edge.z + m.nz * 0.32
  g.s.y = m.edge.y - 1.76
  m.slide = input.x
  m.travel = (m.travel || 0) + walk * side
  if (!m.turn && ((input.z > 0.27 && m.time > 0.085) || m.pull)) {
    m.kind = 'pull'
    m.time = 0
  }
}
export function advance(g, dt, input) {
  const s = g.s,
    m = g.motion
  m.time += dt
  if (m.kind === 'leap' || m.kind === 'vault') {
    const leap = m.kind === 'leap'
    const t = (m.f = clamp(
      m.time /
        (leap ? (m.fast ? 0.245 + m.d * 0.047 : (m.bonus ? 0.32 : 0.385) + m.d * 0.053) : 0.44 + m.d * 0.051),
      0,
      1,
    ))
    s.x = mix(m.start.x, m.goal.x, t)
    s.z = mix(m.start.z, m.goal.z, t)
    let arc = m.arc ?? 1.59
    if (!leap) {
      // Set the hip height relative to the handhold, even on sloping ground.
      const c = m.contact
      arc = (m.grip.y + 0.17 - mix(m.start.y, m.goal.y, c)) / max(0.45, 4 * c * (1 - c))
    }
    s.y = mix(m.start.y, m.goal.y, t) + 4 * t * (1 - t) * max(0.44, arc)
    if (t === 1) {
      if (leap) {
        g.roofChain = (g.chainUntil > s.time ? g.roofChain : 0) + 1
        g.chainUntil = s.time + 4.6
        g.dash = 0.55 + min(0.75, g.roofChain * 0.15)
        if (g.roofChain >= 2) g.emit('crest', min(8, g.roofChain))
        if (g.roofChain === 3 && once(s, 'roof-stash-' + s.port, 10, 'Rooftop courier')) {
          s.coins += 14
          g.emit('silver')
          g.notice('Roof run ×3 · tucked pouch found · +14 silver')
        } else if (g.roofChain > 1) {
          g.notice('Roof run ×' + g.roofChain + ' · quick stride')
        }
      }
      finish(g, m.r)
      if (g.rollBuffer > 0 && g.cool <= 0) g.landRoll()
      else if (input.z > 0.4) {
        // Keep the stride when the stick is held through the landing.
        g.speed = (m.fast ? 10.8 : 6.4) * input.z
        g.vx = sin(s.heading) * g.speed
        g.vz = -cos(s.heading) * g.speed
      }
    }
    return
  }
  let { edge, nx, nz, top } = m
  const grip = edge.y - 1.76
  if (m.kind === 'climb') {
    const t = (m.f = min(
      1,
      m.time /
        (m.catching
          ? 0.128
          : (0.49 + 0.099 * max(0, grip - m.start.y)) *
            (m.fast ? 0.78 : 1) *
            climbTime(s) *
            (s.kit?.coat === 'wrap' ? 0.76 : 1)),
    ))
    const weight = ease(min(1, t * 3.2))
    // Step against the wall first, then clear the projecting eaves.
    const overhang = m.catching ? 0.08 : (m.r.pad ?? (m.r.i === 2 ? 0.17 : 0.57))
    const gap = 0.32 - (overhang - 0.08) * (1 - ease(clamp((t - 0.49) / 0.38, 0, 1)))
    s.x = mix(m.start.x, edge.x + nx * gap, weight)
    s.z = mix(m.start.z, edge.z + nz * gap, weight)
    s.y = mix(m.start.y, grip, t + 0.031 * sin(t * PI * 6)) + 0.095 * sin(t * PI)
    if (t >= 1) {
      m.kind = 'hang'
      m.time = 0
      g.emit('thud', 1)
    }
  } else if (m.kind === 'hang') {
    hang(g, m, input, dt)
  } else {
    const t = (m.f = min(1, m.time / (m.fast ? 0.326 : 0.48)))
    const weight = ease(clamp((t - 0.27) / 0.73, 0, 1))
    s.x = mix(edge.x + nx * 0.32, top.x, weight)
    s.z = mix(edge.z + nz * 0.32, top.z, weight)
    s.y = mix(grip, top.y, ease(min(1, t * 1.28))) + 0.14 * sin(t * PI)
    if (t >= 1) {
      finish(g, m.r)
      if (m.fast && input.z > 0.25) g.dash = 0.53
    }
  }
}

export function roofStart(i, skip = 0) {
  const seen = new Set()
  let first
  const buildings = [...roofs(i), ...districtRoofs(i).all].sort(
    (a, b) => dist(a, ports[i]?.dock ?? { x: 0, z: 0 }) - dist(b, ports[i]?.dock ?? { x: 0, z: 0 }),
  )
  // Awnings and steps fill the street front, so the ladder goes up another wall if it can.
  const front = (r, side) => i >= 3 && side === 2 * r.side
  for (const [along, street] of [0, 2, -2, 0, 2, -2].map((v, n) => [v, n > 2]))
    for (const r of buildings)
      for (const side of [2, -2, 1, -1]) {
        if (front(r, side) !== street && i >= 3) continue
        const wall = lip(r, side, along)
        const x = wall.edge.x + wall.nx * 1.23,
          z = wall.edge.z + wall.nz * 1.23
        const s = { port: i, x, z, y: floor(i, x, z), yaw: wall.yaw, heading: wall.yaw }
        if (
          canStep(s, x, z) &&
          canStep(s, x + wall.nx * 4, z + wall.nz * 4) &&
          approach(s)?.r === r &&
          link({ ...s, ...wall.top }, true, true)
        ) {
          if (seen.has(r)) continue
          seen.add(r)
          first ??= s
          if (!skip--) return s
        }
      }
  return first
}
