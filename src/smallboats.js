import { toolOf } from './tools.js'
import { slowSky } from './squalls.js'
import { credit, tenderPapers } from './shipping.js'
import { strike, rocked } from './aground.js'
import { besideShip, boatAshore, climbAboard, rowOut } from './anchor.js'
import { hitsLighter } from './quay.js'
import { allPorts, bank } from './coasts.js'
import { portPlan } from './portPlan.js'
import { bearing, dist, walkable, floor, clamp, wrap } from './world.js'
import { reefs } from './trade.js'
import { resetWater } from './swimming.js'

const { abs, sin, cos, hypot, PI, max, min } = Math
// Hull dimensions are in scene units. A long waterline trades turning radius for speed.
export const hulls = {
  pinnace: {
    name: 'Armed pinnace',
    length: 6.4,
    beam: 1.88,
    pace: 11.6,
    turn: 1.64,
    pull: 1.56,
    trim: '#932e21',
    sail: true,
  },
  barge: {
    name: 'River barge',
    length: 6.7,
    beam: 2.2,
    pace: 7.3,
    turn: 1.22,
    pull: 1.31,
    trim: '#435434',
    cargo: true,
  },
  galley: {
    name: 'Oared galley',
    length: 7.1,
    beam: 1.53,
    pace: 12.8,
    turn: 2.3,
    pull: 2.9,
    trim: '#25596b',
  },
  canoe: { name: 'Dugout', length: 4.6, beam: 0.88, pace: 8.8, turn: 2.95, pull: 3.2, trim: '#c14930' },
  outrigger: {
    name: 'Outrigger',
    length: 5.7,
    beam: 0.91,
    pace: 11.8,
    turn: 1.91,
    pull: 2.4,
    trim: '#217875',
    float: true,
  },
  cutter: {
    name: 'Fishing lateen',
    length: 5.8,
    beam: 1.68,
    pace: 11.9,
    turn: 1.64,
    pull: 1.8,
    trim: '#9e2c21',
    sail: true,
  },
  lighter: {
    name: 'Cargo lighter',
    length: 6.1,
    beam: 2.1,
    pace: 7.4,
    turn: 1.39,
    pull: 1.5,
    trim: '#356577',
    cargo: true,
  },
  yawl: { name: 'Ship’s yawl', length: 4.85, beam: 1.67, pace: 9.2, turn: 2.33, pull: 2.42, trim: '#284456' },
  surf: {
    name: 'Surf boat',
    length: 5.17,
    beam: 1.75,
    pace: 9.88,
    turn: 2.1,
    pull: 2.68,
    trim: '#aa4a22',
    sewn: true,
  },
  prahu: {
    name: 'Sailing prahu',
    length: 6.43,
    beam: 1.38,
    pace: 13.1,
    turn: 1.78,
    pull: 1.86,
    trim: '#963229',
    sail: true,
    float: true,
  },
}
const rosters = [
  'outrigger canoe cutter yawl',
  'cutter lighter canoe yawl',
  'lighter canoe cutter yawl',
  'canoe cutter yawl lighter',
  'outrigger cutter canoe lighter',
  'cutter yawl lighter canoe',
  'yawl cutter canoe lighter',
  'lighter cutter yawl canoe',
  'surf yawl canoe lighter',
  'prahu canoe outrigger lighter',
  'prahu lighter yawl canoe',
  'yawl prahu lighter canoe',
]
export function waterline(i, x, z) {
  return i < 3 ? bank(i, x, z) : portPlan(i).distance(x, z)
}
const reef = (i, x, z) => reefs[i].some((q) => hypot(x - q.x, z - q.z) < q.r + 0.81)
// A boat may always pull away from the ship's side, even as she swings.
const nearShip = (s, i, x, z, from) => {
  const d = besideShip(s, i, x, z, 0.9)
  return d < 1 && (!from || d < besideShip(s, i, from.x, from.z, 0.9))
}
export function beachAt(i, x, z) {
  if (i >= 3 ? !portPlan(i).free(x, z) : !walkable(i, x, z, Infinity)) return
  const y = floor(i, x, z)
  if (y > 0.17 && y < 2.4) return { x, z, y }
}
const berths = new Map()
export function moorings(i) {
  if (berths.has(i)) return berths.get(i)
  const out = [],
    p = allPorts[i],
    dir = p.sign
  // Sample the actual walkable bank. The line runs from dry ground to the hull.
  for (const [j, type] of (rosters[i] + ' ' + ['galley', 'pinnace', 'barge'][i % 3]).split(' ').entries()) {
    const side = j % 2 ? 1 : -1
    for (let n = 0; n < 75; n++) {
      const x = p.x + side * ((j % 2 ? 15 : 8) + Math.floor(j / 2) * 13 + n * 0.8)
      let z = p.z + dir * 70
      while ((z - p.z) * dir > -15 && waterline(i, x, z) < -0.05) z -= dir * 0.32
      if (waterline(i, x, z) < -0.1) continue
      const beach = beachAt(i, x, z - dir * 1.77)
      if (!beach || !beachAt(i, x, z - dir * 3.5)) continue
      z += dir * (2.39 + hulls[type].length * 0.16)
      if (
        waterline(i, x, z) > -1.58 ||
        waterline(i, x, z + dir * 7) > -0.9 ||
        out.some((b) => dist(b, { x, z }) < 8)
      )
        continue
      let heading
      for (const angle of [0.36, 0, 0.69, -0.21, -0.5, 0.91]) {
        const a = (dir > 0 ? PI : 0) + side * angle
        if (
          waterline(i, x - sin(a) * hulls[type].length * 0.45, z + cos(a) * hulls[type].length * 0.45) <
            -0.22 &&
          [2, 5, 8, 11, 14, 18, 22, 26].every((k) => {
            const xx = x + sin(a) * k,
              zz = z - cos(a) * k
            return (
              waterline(i, xx, zz) < -1.57 &&
              abs(xx - p.x) > 3 &&
              !reef(i, xx, zz) &&
              !hitsLighter(i, xx, zz, x, z)
            )
          })
        ) {
          heading = a
          break
        }
      }
      if (heading === undefined) continue
      out.push({ id: i + '-' + j, port: i, x, z, type, beach, heading })
      break
    }
  }
  berths.set(i, Object.freeze(out))
  return out
}
export function moored(s, i) {
  const boats = moorings(i)
    .map((b) => s.tenders?.[b.id] ?? b)
    .filter((b) => !s.sunk?.[b.id])
  return s.moor?.port === i && s.moor.boat ? [s.moor.boat, ...boats] : boats
}
export function besideBoat(i) {
  const b = moorings(i)[0]
  const yaw = bearing(b.beach, b)
  const x = b.beach.x + 1.87
  const q = beachAt(i, x, b.beach.z)
  return q ? { ...q, yaw: yaw - 0.1, heading: bearing(q, b) } : { ...b.beach, yaw, heading: yaw }
}
function shore(s) {
  const b = s.skiff
  if (dist(s, b.beach) < 5.62) return b.beach
  if (waterline(b.port, s.x, s.z) < -7) return
  for (let r = 2.6; r < 6; r += 0.91)
    for (let j = 0; j < 18; j++) {
      const a = (j * PI) / 9
      const q = beachAt(b.port, s.x + r * sin(a), s.z - r * cos(a))
      if (q) return q
    }
}
export function tenderAction(s) {
  if (s.skiff) {
    const q = shore(s),
      ship = s.moor && besideShip(s, s.skiff.port, s.x, s.z, 1.9) < 1
    // On the way in the beach comes first, and on the way out the ship.
    if (ship && (s.moor.landed || !q)) return ['Climb aboard', 'boardShip']
    return q ? ['Step ashore', 'beachTender', q] : null
  }
  if (s.port < 0 || s.room || s.country || s.y > 2.75) return
  for (const b of moored(s, s.port)) {
    if (dist(s, b.beach) < 2.72 || dist(s, b) < 2.26)
      return [
        b.own ? 'Row out to your ship' : (b.taken ? 'Board ' : 'Steal ') + hulls[b.type].name,
        'takeTender',
        b,
      ]
  }
}
export function transfer(g) {
  g.speed =
    g.vx =
    g.vz =
    g.rudder =
    g.heel =
    g.cool =
    g.boost =
    g.roll =
    g.swing =
    g.dash =
    g.sprint =
    g.vertical =
    g.jumpCount =
      0
  g.attack = null
  resetWater(g)
  g.emit('tender')
  g.emit('save')
}
function patrol(i, b) {
  const dir = allPorts[i].sign
  for (let j = 0; j < 24; j++) {
    const a = (PI * (j + 5)) / 12,
      x = b.x + sin(a) * 16,
      z = b.z + dir * cos(a) * 16
    if (waterline(i, x, z) < -3 && waterline(i, (x + b.x) / 2, (z + b.z) / 2) < -1)
      return { x, z, heading: bearing({ x, z }, b) }
  }
}
export function takeTender(g, b) {
  if (b.own) return rowOut(g)
  const s = g.s,
    i = s.port
  const watch = b.taken ? null : patrol(i, b)
  const papers = tenderPapers(s, b)
  if (!b.taken) credit(s, papers.home, -1)
  s.skiff = {
    ...b,
    home: b.beach,
    flag: papers.home,
    arm: papers.arm,
    skill: papers.skill,
    hull: papers.hp,
    maxHull: papers.max,
    watch,
    remaining: watch ? 18 : 0,
    last: -3,
    streak: 0,
    brake: 0,
    elapsed: 0,
  }
  Object.assign(s, {
    x: b.x,
    z: b.z,
    y: 0,
    port: -1,
    foreignSea: i >= 3 ? i : null,
    heading: b.heading,
    yaw: b.heading,
  })
  transfer(g)
  if (watch)
    g.notice('The guard boat saw you take her · outrow them, or they take her back and fine you 8 silver')
}
function leave(g, q, reason) {
  const s = g.s,
    b = s.skiff
  const yaw = dist(s, q) < 0.1 ? s.heading + PI : bearing(s, q)
  if (b.own) return boatAshore(g, q, yaw)
  let notice
  tenderPapers(s, b).hp = b.hull
  if (reason) {
    const fee = min(8, s.coins)
    s.coins -= fee
    notice = (reason === 'tow' ? 'Towed back' : 'Boat reclaimed') + ' · ' + fee + ' silver paid'
  } else {
    s.tenders ??= {}
    s.tenders[b.id] = {
      id: b.id,
      type: b.type,
      port: b.port,
      x: s.x,
      z: s.z,
      beach: q,
      heading: yaw + PI,
      taken: !b.watch,
    }
    if (b.watch) notice = 'You slipped ashore · the guard boat has her back'
  }
  Object.assign(s, { ...q, port: b.port, foreignSea: null, heading: yaw, yaw, skiff: null })
  transfer(g)
  if (notice) g.notice(notice)
}
export function tenderPress(g, key) {
  const s = g.s,
    b = s.skiff
  if (key === 'e') {
    if (tenderAction(s)?.[1] === 'boardShip') return climbAboard(g)
    const q = shore(s)
    return q ? leave(g, q) : g.notice('Come alongside a beach · Q points back to the landing')
  }
  if (key === 'f') {
    b.brake = 0.53
    return
  }
  if (key === 'r') {
    if (b.own) return
    if (b.watch) return g.notice('Lose the guard boat first')
    if (b.confirm > s.time) return leave(g, b.home, 'tow')
    b.confirm = s.time + 3
    return g.notice('Press R again to be towed back to her mooring · 8 silver')
  }
  if ((key === ' ' || key === 'shift') && g.cool <= 0) {
    const gap = s.time - b.last
    b.streak = gap >= 0.67 && gap < 1.13 ? min(4, b.streak + 1) : 0
    b.last = s.time
    g.cool = 0.48
    g.boost = 0.54
    g.speed = max(0, g.speed) + (b.skill === 'oarsmen' ? 3.45 : 2.8) + 0.78 * b.streak
    g.emit('splash', { kind: 'stroke', side: -1, power: 0.87 + 0.12 * b.streak })
  }
}
export function driveTender(g, dt, input) {
  const s = g.s,
    b = s.skiff,
    i = b.port,
    h = hulls[b.type],
    pivot = b.brake > 0
  s.time += dt
  slowSky(s, dt)
  b.elapsed += dt
  g.boost = max(0, g.boost - dt)
  g.cool = max(0, g.cool - dt)
  b.brake = max(0, b.brake - dt)
  g.rudder +=
    (input.x * h.turn * (pivot ? 1.87 : b.skill === 'pilot' ? 1.14 : 1) - g.rudder) * (1 - Math.exp(-dt * 10))
  s.heading += g.rudder * dt
  g.heel += (clamp(-g.rudder * 0.05, -0.19, 0.19) - g.heel) * (1 - Math.exp(-dt * 7)) + rocked(g) * dt * 9
  const wind = h.sail ? 1 + 0.23 * cos(s.heading - (s.wind ?? 0)) : 1
  const pace =
    h.pace * (toolOf(s).row ?? 1) * wind * (s.waters?.snared > 0 ? 0.45 : 1) * (b.hull < 14 ? 0.74 : 1)
  const target = pivot ? 0 : pace * input.z * (input.z < 0 ? 0.44 : 1)
  g.speed +=
    (target - g.speed) * (1 - Math.exp(-dt * (pivot ? 5.6 : g.boost ? 0.64 : input.z ? h.pull : 0.89)))
  g.speed = clamp(g.speed, -5, pace + 6.3)
  const p = allPorts[i],
    x = s.x + sin(s.heading) * g.speed * dt,
    z = s.z - cos(s.heading) * g.speed * dt
  // A boat keeps within reach of the town, or of the ship she belongs to.
  const from = b.own ? s.moor : p,
    distance = dist(from, { x, z })
  const edge = distance > (b.own ? 120 : 203) && distance >= dist(from, s)
  const pier = abs(x - p.x) < 2.6 && (z - p.z) * p.sign < 24 && (z - p.z) * p.sign > 0
  const jam = moored(s, i).some(
    (q) => q.id !== b.id && dist(q, { x, z }) < 1.96 && dist(q, { x, z }) < dist(q, s),
  )
  if (
    edge ||
    pier ||
    jam ||
    hitsLighter(i, x, z, s.x, s.z) ||
    reef(i, x, z) ||
    nearShip(s, i, x, z, s) ||
    waterline(i, x, z) > -1.35
  ) {
    if (!edge) {
      const [nx, nz] = [-sin(s.heading), cos(s.heading)].map((n) => n * Math.sign(g.speed || 1))
      strike(g, reef(i, x, z) ? 'rock' : 'sand', nx, nz, abs(g.speed))
      if (!s.skiff) return
    }
    if (edge && !(b.warn > s.time)) {
      g.notice('Open sea needs your ship · Q to face home')
      b.warn = s.time + 3
    }
    g.speed = -0.32 * g.speed
  } else {
    s.x = x
    s.z = z
    if (b.skill === 'carpenter' && abs(g.speed) < 1) b.hull = min(b.maxHull, b.hull + dt * 0.92)
  }
  b.speed = g.speed
  const phase = b.phase || 0
  b.phase = phase + dt * (0.45 + min(7.2, abs(g.speed) * 0.73) + g.boost * 3)
  if (abs(g.speed) > 2.5 && phase % (2 * PI) > b.phase % (2 * PI) && g.cool <= 0)
    g.emit('splash', { kind: 'stroke', side: -1, power: 0.28 + 0.018 * abs(g.speed) })
  if (!b.watch) return
  const w = b.watch,
    d = dist(w, s)
  b.remaining = max(0, b.remaining - dt)
  if (b.remaining === 0 || d > 45) {
    b.watch = null
    g.emit('chime')
    g.notice('You lost the guard boat · land on any open shore')
    g.emit('save')
  } else if (b.elapsed > 2.25) {
    // Lead a straight course. A hard pivot can send the watch past the stern.
    const lead = min(0.81, d * 0.054) * g.speed
    const newHeading = bearing(w, { x: s.x + sin(s.heading) * lead, z: s.z - cos(s.heading) * lead })
    w.heading += clamp(wrap(newHeading - w.heading), -dt * 2.26, dt * 2.26)
    const speed = min(12.2, h.pace * 0.96 + 1.24) * dt
    const nx = w.x + speed * sin(w.heading),
      nz = w.z - speed * cos(w.heading)
    if (waterline(i, nx, nz) < -0.95 && !reef(i, nx, nz) && !nearShip(s, i, nx, nz)) {
      w.x = nx
      w.z = nz
    } else w.heading += 4.3 * dt
    if (d < 2.8) return leave(g, b.home, 'caught')
  }
}
