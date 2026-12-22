import { onSight } from './sights.js'
import { habitat, surfaceHeight, postAt } from './habitat.js'
import { districtRoofs } from './roofline.js'
import { tile, surfaceAt, roofs } from './parkour.js'
import { scatter, vegetation, stoneAt } from './field.js'
import { nearby } from './wildlife.js'
import { floor, dist, bearing, walkable, rng } from './world.js'
import { allPorts, regionOf, site, trail } from './coasts.js'
import { portPlan } from './portPlan.js'
import { moored } from './smallboats.js'
import {
  register,
  damageShip,
  hullContact,
  seaTraffic,
  spray,
  tenderPapers,
  damagePlayer,
} from './shipping.js'
import { burst, intersects, breakCargo, countBreak, scare } from './action.js'
import { rollingImpact } from './watch.js'
import { harm } from './survival.js'

const { abs, sin, cos, hypot, max, min } = Math
// Radii in world units, mass in kg. Inertia factors account for the extra
// energy stored in a rolling cylinder versus a rolling solid sphere.
// Only the lightweight shapes are portable. A full cask takes a shove.
export const shapes = {
  barrel: { r: 0.48, mass: 88, inertia: 0.52, bounce: 0.24, float: true },
  rock: { r: 0.55, mass: 106, inertia: 0.4, bounce: 0.17 },
  keg: { r: 0.31, mass: 21, inertia: 0.54, bounce: 0.24, float: true, carry: true },
  stone: { r: 0.229, mass: 9, inertia: 0.4, bounce: 0.26, carry: true },
  jar: { r: 0.29, mass: 11, inertia: 0.55, bounce: 0.08, carry: true, fragile: 4.27 },
  coconut: { r: 0.175, mass: 2.3, inertia: 0.46, bounce: 0.46, float: true, carry: true },
  crate: { r: 0.43, mass: 54, inertia: 0.7, bounce: 0.12, float: true, fragile: 10.2 },
}
const nouns = { stone: 'stone', jar: 'clay jar', keg: 'keg', coconut: 'coconut' }

// Seed cargo at its place of use. The population is saved per district
// and visit. Spots come from the same house, pier and tree plans as the art.
export function loose(s) {
  const i = regionOf(s),
    w = register(s, i),
    country = !!s.country,
    slot = country ? 'inland' : 'loose'
  if (w[slot]) return w[slot]
  const objs = (w[slot] = []),
    env = habitat(i, country),
    p = i >= 3 ? portPlan(i, country) : null
  const R = rng(
    (s.seed ^ Math.imul(i + 1, 41971) ^ Math.imul(s.ship.trade.legs + 1, 10799) ^ (country ? 675 : 0)) >>> 0,
  )
  function add(kind, x, z, source, top) {
    const r = shapes[kind].r,
      roof = top != null
    if (!roof) {
      const free = (x, z) => (p ? p.free(x, z) : walkable(i, x, z, 99) && !stoneAt(i, x, z, 0.12))
      // A landmark takes the place of a stone. Draw for it anyway, so the rest stay put.
      if (i < 3 && onSight(i, x - allPorts[i].x, z - allPorts[i].z, r + 0.4)) {
        R()
        return
      }
      if (
        !free(x, z) ||
        !free(x + r, z) ||
        !free(x - r, z) ||
        !free(x, z + r) ||
        !free(x, z - r) ||
        postAt(i, country, x, z) ||
        surfaceAt(i, x, z, country)
      )
        return
      if (i < 3 && dist({ x, z }, allPorts[i]) < 14) return
    }
    const y = top ?? surfaceHeight(i, x, z, country)
    if (
      y < 0.23 ||
      objs.some((q) => abs(q.y - y - r) < 1.2 && hypot(q.x - x, q.z - z) < shapes[q.kind].r + r + 0.16)
    )
      return
    objs.push({
      kind,
      x,
      z,
      y: y + r,
      source,
      country,
      vx: 0,
      vy: 0,
      vz: 0,
      axis: R() * Math.PI,
      turn: 0,
      sleep: true,
    })
  }
  for (const b of env.sheds) {
    const stocks = ['fish', 'sail', 'saw', 'tin'].includes(b.type)
      ? ['crate', 'barrel', 'keg']
      : ['jar', 'keg', 'crate', 'jar']
    const mix = rng(Math.floor(b.scale * 1e6) ^ s.seed ^ s.ship.trade.legs)
    for (let j = 0; j < 5; j++) {
      const kind = stocks[Math.floor(mix() * stocks.length)]
      const side = mix() < 0.5 ? -1 : 1
      const x = b.x + side * (1.13 + mix() * 0.81),
        z = b.z + (mix() * 2.62 - 0.09) * b.turn
      add(kind, x, z, 'store')
    }
  }
  function gear() {
    for (const b of moored(s, i)) {
      const k = R() < 0.5 ? -1 : 1
      const shore = rng(Math.floor((b.x + 2 * b.z) * 3043) ^ s.seed ^ s.ship.trade.legs)
      const stores = R() < 0.5 ? 'keg' : 'jar'
      const cargo = ['barge', 'lighter', 'prahu', 'galley'].includes(b.type)
      // Keep the foot of the mooring clear. Small fishing craft may leave
      // nothing at all. Lighters leave freight, rocky coasts have ballast.
      if (cargo || shore() > 0.25)
        add(
          stores,
          b.beach.x + k * (1.31 + shore() * 0.73),
          b.beach.z - allPorts[i].sign * (0.59 + shore() * 0.76),
          'landing',
        )
      if (shore() < (cargo ? 0.81 : 0.49)) {
        const ballast = shore() < ([2, 3, 4, 6].includes(i) ? 0.62 : 0.16)
        add(
          ballast ? 'rock' : cargo && shore() < 0.4 ? 'crate' : 'barrel',
          b.beach.x - k * (1.66 + shore() * 1.92),
          b.beach.z - allPorts[i].sign * (0.7 + shore() * 1.74),
          'landing',
        )
      }
    }
  }
  if (p) {
    for (const q of p.stops.slice(0, 3)) {
      const a = R() < 0.5 ? 1 : -1
      const wares =
        env.work === 'dye' || env.work === 'dates'
          ? ['jar', 'jar', 'keg', 'barrel']
          : ['jar', 'crate', 'keg', 'barrel']
      for (const side of [a, -a]) {
        const n = 1 + Math.floor(R() * 4)
        for (let j = 0; j < n; j++) {
          const x = q.x + side * (3.74 + R() * 0.85),
            z = q.z + 1.03 + 1.21 * j + R() * 0.22
          add(wares[Math.floor(R() * wares.length)], x, z, 'market')
        }
      }
    }
    for (const b of p.bridges) {
      const dir = R() < 0.5 ? -1 : 1
      if (b.w > b.d) add(R() < 0.5 ? 'crate' : 'barrel', b.x + dir * (b.w / 2 - 1.23), b.z + 2.14, 'bridge')
      else add('keg', b.x - 2.14, b.z + dir * (b.d / 2 - 1.16), 'bridge')
    }
    for (const q of p.strandGoods ?? [])
      if (!q.rack) {
        add('crate', q.x, q.z, 'warehouse')
        add('barrel', q.x + 1.28, q.z, 'warehouse')
      }
    for (const b of p.blocks
      .filter((_, j) => j % max(1, Math.floor(p.blocks.length / 24)) === 0)
      .slice(0, 26)) {
      const x = b.x + (b.w * 0.5 + 1.02) * (R() < 0.5 ? -1 : 1),
        z = b.z + b.side * (b.d * 0.5 - 1)
      add(R() < 0.42 ? 'keg' : 'jar', x, z, 'house')
    }
  } else {
    // Loose fragments at the foot of actual outcrops, never an imposed line of obstacles.
    const outcrops = scatter(i).outcrops.filter((q) => q.w > 0.76)
    for (let j = 0; j < min(88, outcrops.length); j++) {
      const b = outcrops[Math.floor(((j + R()) * outcrops.length) / min(88, outcrops.length))]
      const a = R() * 6.28,
        r = b.w + 1.14
      add(R() < 0.44 ? 'rock' : 'stone', b.x + r * sin(a), b.z + r * cos(a), 'outcrop')
    }
    for (let u = 37; u < 209; u += 8 + R() * 7) {
      const { x, z } = site(i, u, trail(i, u) + (R() < 0.5 ? -1 : 1) * (2 + R() * 2))
      add(R() < 0.4 ? 'rock' : 'stone', x, z, 'trail')
    }
  }
  if (country)
    for (let j = 0; j < 95; j++) {
      const x = (j % 2 ? -1 : 1) * (54 + R() * 92),
        z = 18 + R() * 190
      if (!p.free(x, z) || p.plots.some((b) => abs(x - b.x) < b.w * 0.5 && abs(z - b.z) < b.d * 0.5)) continue
      add(R() < 0.55 ? 'stone' : 'rock', x, z, 'outcrop')
    }
  const roofsHere =
    i < 3 ? [...roofs(i), ...(i === 1 ? districtRoofs(i).all : [])] : districtRoofs(i, country).all
  for (let j = 0; j < min(24, roofsHere.length); j++) {
    const r = roofsHere[Math.floor(((j + 0.4) * roofsHere.length) / min(24, roofsHere.length))]
    const q = tile(r, (R() - 0.5) * r.w, 0.11)
    add(r.parapet ? 'jar' : 'stone', q.x, q.z, 'roof', q.y)
  }
  const drops = i < 3 ? vegetation(i) : p.trees
  for (let j = 0; j < min(28, drops.length); j++) {
    const q = drops[Math.floor(((j + R()) * drops.length) / min(28, drops.length))]
    const x = q.x ?? q[0],
      z = q.z ?? q[1]
    const kind =
      [2, 5, 6, 7].includes(i) || (q.type ? q.type !== 'coconut' : q[2] > 0.52) ? 'stone' : 'coconut'
    add(kind, x + 1.08 * sin(j), z + 1.08 * cos(j), 'grove')
  }
  if (!country) gear()
  // Ripe nuts are ordinary bodies once detached. Keep their positions
  // with the rest of the cargo so reloading can't replenish a palm.
  const palms = i < 3 ? vegetation(i) : [...env.gardens, ...env.edges]
  let count = 0
  for (const q of palms) {
    if (q.type !== 'coconut' || count >= 26 || q.scale < 0.72 || R() > 0.65) continue
    const h = (i < 3 ? 6.38 : 5.67) * q.scale
    const d = i < 3 ? 1.03 * q.scale : 0.078 * h
    const x = q.x + d * (i < 3 ? cos(q.rot) : sin(q.rot)),
      z = q.z + d * (i < 3 ? -sin(q.rot) : cos(q.rot))
    const y = q.y + h - 0.28
    if (!Number.isFinite(y) || y < 2) continue
    for (const side of [-1, 1]) {
      const id = objs.length
      add('coconut', x + side * 0.225, z, 'palm', y - shapes.coconut.r)
      if (objs.length > id) objs[id].stem = { x: q.x, y: q.y, z: q.z }
    }
    count++
  }
  return objs
}
export function cargoAction(g) {
  const s = g.s
  if (
    s.port < 0 ||
    s.room ||
    s.below ||
    s.trial ||
    g.local?.held ||
    g.dive ||
    g.reel ||
    g.swimming ||
    g.jumpCount
  )
    return
  let d = Infinity,
    found
  for (const o of loose(s)) {
    if (
      o.gone ||
      o.held ||
      o.stem ||
      !shapes[o.kind].carry ||
      abs(o.y - s.y - 0.36) > 0.85 ||
      abs(o.x - s.x) > 2
    )
      continue
    const r = dist(o, s)
    const facing = cos(bearing(s, o) - s.heading),
      score = r + 1.13 * (1 - facing)
    if (r < 1.87 && score < d && (r < 0.84 || facing > -0.12)) {
      found = o
      d = score
    }
  }
  if (found) return ['Lift ' + nouns[found.kind], 'pickLoad', found]
}
export function handleCargo(g, a) {
  if (a[1] === 'castLoad') return dropCargo(g, true)
  const s = g.s,
    o = a[2]
  if (!o || s.holding || o.gone || dist(s, o) > 1.9) return
  o.held = true
  s.holding = o.kind
  o.sleep = true
  o.vx = o.vy = o.vz = 0
  g.liftAt = s.time
  g.emit('lift')
}
export function dropCargo(g, toss = false) {
  const s = g.s,
    o = loose(s).find((q) => q.held)
  delete s.holding
  if (!o) return
  Object.assign(o, release(g, o.kind, toss), { held: false, sleep: false, turn: 0 })
  if (toss) {
    g.castAt = s.time
    g.emit('throw')
  }
}
function release(g, kind, toss) {
  const s = g.s,
    arm = toss ? max(0, cos(s.heading - s.yaw)) : 1
  const yaw = toss ? s.yaw : s.heading
  const speed = toss ? (kind === 'keg' ? 6.9 : kind === 'stone' ? 11 : 8.1) + min(4, g.speed * 0.44) * arm : 0
  const x = s.x + sin(yaw) * 0.7,
    z = s.z - cos(yaw) * 0.7
  const wall = blocked(s.port, !!s.country, x, z, s.y + 1)
  return {
    x: wall ? s.x : x,
    z: wall ? s.z : z,
    y: s.y + (toss ? 1.24 : shapes[kind].r + 0.08),
    vx: speed * sin(yaw),
    vy: toss ? 3.12 + max(0, g.vertical) * 0.34 : 0,
    vz: -speed * cos(yaw),
  }
}
// Short sight along the initial flight. Stop at the first fixed obstacle.
export function aimLoad(g, point) {
  const s = g.s,
    kind = s.holding
  if (!kind || s.port < 0) return
  const a = release(g, kind, true),
    r = shapes[kind].r
  for (let j = 1; j < 17; j++) {
    const t = j * 0.055
    const x = a.x + a.vx * t,
      z = a.z + a.vz * t,
      y = a.y + a.vy * t - 7.5 * t * t
    if (y < 0.13 || blocked(s.port, !!s.country, x, z, y) || y < r + surfaceHeight(s.port, x, z, s.country))
      break
    point(x, y, z, 0.033, '#ffe7bb', 0.92)
  }
}
function blocked(i, c, x, z, y) {
  if (i < 0) return false
  if (postAt(i, c, x, z)) return true
  if (i < 3) {
    const b = stoneAt(i, x, z, 0.01)
    if (b && b.y + b.w * 0.44 > y - 0.22) return true
    return (
      floor(i, x, z) > 0.25 && !walkable(i, x, z, Infinity) && !(y > 3.5 && surfaceAt(i, x, z)?.y < y + 0.35)
    )
  }
  const plan = portPlan(i, c)
  if (plan.distance(x, z) < 1.1) return false
  return !plan.free(x, z) && !(y > 3.5 && (surfaceAt(i, x, z, c)?.y ?? 4.24) < y + 0.35)
}
function surface(i, o, x, z) {
  if (o.y > 3.4) {
    const roof = surfaceAt(i, x, z, o.country)
    if (roof && o.y > roof.y - 0.32) return roof.y
  }
  return surfaceHeight(i, x, z, o.country)
}
function strike(g, o) {
  const s = g.s,
    a = g.attack,
    r = shapes[o.kind].r
  if (!a || a.utility || a.phase < 0.21 || a.phase > 0.74 || a.hit.has(o) || !intersects(s, a, o, r, r))
    return
  a.hit.add(o)
  const yaw = bearing(s, o) + (a.aim?.dir ?? 0) * 0.12
  const speed = min(16, (a.strong || a.aim?.charged ? 760 : 455) / (shapes[o.kind].mass + 3))
  o.vx += sin(yaw) * speed
  o.vz -= cos(yaw) * speed
  o.vy += speed * (a.aim?.zone === 'low' ? 0.23 : 0.066)
  o.sleep = false
  g.recoil = 0.13
  g.emit('thud', 4)
  burst(g, o, 'dust')
}
// A normal impulse transfers momentum to both bodies. Correct overlap in
// inverse proportion to mass, so a light keg cannot shove a boulder sideways.
export function collide(g, a, b) {
  const A = shapes[a.kind],
    B = shapes[b.kind]
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z
  const d = hypot(dx, dy, dz) || 0.0001,
    overlap = A.r + B.r - d
  if (overlap <= 0) return
  const nx = dx / d,
    ny = dy / d,
    nz = dz / d
  const speed = nx * (a.vx - b.vx) + ny * (a.vy - b.vy) + nz * (a.vz - b.vz)
  const inverse = 1 / A.mass + 1 / B.mass
  const j = (max(0, speed) * (1 + min(A.bounce, B.bounce))) / inverse
  for (const [o, k] of [
    [a, -1 / A.mass],
    [b, 1 / B.mass],
  ]) {
    o.sleep = false
    o.x += (nx * k * overlap) / inverse
    o.y += (ny * k * overlap) / inverse
    o.z += (nz * k * overlap) / inverse
    o.vx += nx * k * j
    o.vy += ny * k * j
    o.vz += nz * k * j
  }
  if (speed > 4) {
    shatter(g, a, speed)
    shatter(g, b, speed)
  }
  if (speed > 2.7) {
    g.emit('thud', 4)
    burst(g, b, 'spark')
    if (g.s.waters) g.s.waters.lastImpact = { at: g.s.time, speed }
  }
}
function hullHit(g, i, o) {
  const s = g.s,
    r = shapes[o.kind].r
  if (o.y > r + 1.36 || (o.vy >= -1.6 && hypot(o.vx, o.vz) < 3.9)) return
  const energy = shapes[o.kind].mass * (o.vx ** 2 + o.vz ** 2 + o.vy ** 2) * 0.5
  const damage = Math.ceil(energy / 85)
  const inside = (b, w, l) => {
    const a = b.heading ?? 0,
      x = o.x - b.x,
      z = o.z - b.z
    return abs(cos(a) * x + sin(a) * z) < w + r && abs(sin(a) * x - cos(a) * z) < l + r
  }
  if (s.port < 0 && inside(s, 1.2, s.skiff ? 2.5 : 4)) {
    damagePlayer(g, damage, 'Struck by falling cargo')
  } else {
    const b = seaTraffic(s).find((q) => q.hp && hullContact(q, o, r))
    if (b) damageShip(g, b, damage)
    else {
      const mooring = moored(s, i).find((q) => q.id !== s.skiff?.id && inside(q, 0.85, 2.5))
      if (!mooring) return
      const info = tenderPapers(s, mooring)
      Object.assign(info, { x: mooring.x, z: mooring.z })
      damageShip(g, info, damage)
      if (!info.hp) (s.sunk ??= {})[mooring.id] = true
    }
  }
  burst(g, o, 'cask')
  o.gone = true
}
function shatter(g, o, speed) {
  if (o.gone || !(speed > shapes[o.kind].fragile)) return
  o.gone = true
  countBreak(g)
  g.emit(o.kind === 'jar' ? 'clatter' : 'thud', {
    kind: o.kind,
    force: speed,
    pan: 0,
    distance: dist(g.s, o),
  })
  burst(g, o, o.kind, o.vx / speed, o.vz / speed)
}
function integrate(g, o, i, h) {
  const { r, bounce, inertia } = shapes[o.kind],
    c = o.country
  const old = surface(i, o, o.x, o.z)
  const axis = (k, v, side) => {
    if (abs(o[v]) < 0.001) return
    const du = k === 'x' ? 1 : 0,
      dz = 1 - du
    const u = o[k] + o[v] * h
    const x = du ? u : o.x,
      z = du ? o.z : u
    const edge = Math.sign(o[v]) * r * 0.82
    const y = surface(i, o, x, z)
    if (
      (y - old > 0.59 && o.y < y) ||
      (blocked(i, c, x + du * edge, z + dz * edge, o.y) && !blocked(i, c, o.x, o.z, o.y))
    ) {
      shatter(g, o, abs(o[v]))
      o[v] *= -bounce
      o[side] *= 0.91
    } else o[k] = u
  }
  axis('x', 'vx', 'vz')
  axis('z', 'vz', 'vx')
  if (o.gone) return
  o.vy -= 15 * h
  o.y += o.vy * h
  const y = surface(i, o, o.x, o.z)
  if (o.y - r <= y && y > -0.4) {
    o.y = y + r
    const slope = (a, b) => (abs(a - b) > 0.65 ? 0 : (a - b) / 0.24)
    const ux = slope(surface(i, o, o.x + 0.12, o.z), surface(i, o, o.x - 0.12, o.z))
    const uz = slope(surface(i, o, o.x, o.z + 0.12), surface(i, o, o.x, o.z - 0.12))
    const n = hypot(ux, uz, 1)
    const hit = (o.vx * ux + o.vz * uz - o.vy) / n
    if (hit > 0) {
      const j = (hit * (hit > 2 ? 1 + bounce : 1)) / n
      o.vx -= ux * j
      o.vz -= uz * j
      o.vy += j
      // Only the component along the slope spends work on spin.
      const k = (15 * h * inertia) / (1 + inertia) / (n * n)
      o.vx += ux * k
      o.vz += uz * k
      if (hit > 4) {
        shatter(g, o, hit)
        burst(g, o, 'dust')
        g.emit('thud', 3)
      }
    }
    const drag = max(
      0,
      1 -
        (h * (o.kind === 'crate' ? 3.52 : o.kind === 'jar' ? 2.5 : o.kind === 'rock' ? 0.78 : 0.49)) /
          max(0.01, hypot(o.vx, o.vz)),
    )
    o.vx *= drag
    o.vz *= drag
    if (hypot(o.vx, o.vz, o.vy) < 0.058 && hypot(ux, uz) < 0.08) {
      o.sleep = true
      o.vx = o.vy = o.vz = 0
    }
  }
  const velocity = hypot(o.vx, o.vz)
  if (o.kind === 'crate' || o.kind === 'jar') {
    // A flat base skids and settles. A round body keeps turning.
    const sliding = y > -0.4 && o.y <= y + r + 0.03
    if (sliding) o.turn *= Math.exp(-18 * h)
    else o.turn += h * min(4, velocity * 0.46)
    if (o.sleep) o.turn = 0
  } else if (velocity > 0.06) {
    o.axis = Math.atan2(o.vx, o.vz)
    o.turn += (velocity * h) / r
  }
  if (y < 0.2 && !c && !o.gone) hullHit(g, i, o)
  if (o.y < 0.08 + r * 0.42 && y < 0 && !o.gone) {
    if (!o.wet) {
      if (!c) spray(g.s, o.x, o.z)
      g.emit('splash', { kind: 'plunge', power: min(2, 0.6 + abs(o.vy) * 0.1), side: 0 })
      o.wet = true
    }
    if (!shapes[o.kind].float) {
      o.gone = true
      return
    }
    o.y = r * 0.34 + 0.036 * sin(2.3 * g.s.time + o.z)
    o.vy = 0
    o.vx += (0.22 * sin(g.s.wind) - o.vx) * min(1, h * 2.67)
    o.vz += (-0.22 * cos(g.s.wind) - o.vz) * min(1, h * 2.67)
    o.turn *= 1 - h * 0.61
  } else if (y > 0.1) o.wet = false
}
// The older market squares use Cannon for stacked pots and crates. Transfer
// the normal impulse across the boundary without running the street twice.
function streetImpact(g, o) {
  const st = g.local,
    s = g.s
  if (!st || st.port !== s.port || st.room || s.port < 0 || s.port >= 3 || dist(o, allPorts[s.port]) > 28)
    return
  const shape = shapes[o.kind]
  function impulse(other, r) {
    const b = other.body,
      p = b.position
    const dx = p.x - o.x,
      dz = p.z - o.z,
      d = hypot(dx, dz)
    if (!d || d > shape.r + r || abs(o.y - p.y) > shape.r + r) return 0
    const nx = dx / d,
      nz = dz / d
    const speed = (o.vx - b.velocity.x) * nx + (o.vz - b.velocity.z) * nz
    if (speed <= 0) return 0
    if (o.sleep && speed < 0.62) return 0
    o.sleep = false
    const j = (1.2 * speed) / (1 / shape.mass + 1 / b.mass)
    b.wakeUp()
    b.velocity.x += (nx * j) / b.mass
    b.velocity.z += (nz * j) / b.mass
    o.vx -= (nx * j) / shape.mass
    o.vz -= (nz * j) / shape.mass
    return speed
  }
  for (const obj of st.objects) {
    if (obj.broken || obj === st.carried) continue
    const power = impulse(obj, obj.r)
    if (power > 2.6) {
      breakCargo(g, st, obj, o.vx / power, o.vz / power, Math.ceil(power * 0.72))
      shatter(g, o, power)
      if (o.gone) return
    }
  }
  if (o.sleep) return
  for (const person of st.walkers)
    if (impulse(person, 0.38) > 3.2) {
      scare(person, o)
      g.reportAssault(person.body.position)
    }
}
export function cargoTick(g, dt) {
  const s = g.s,
    i = regionOf(s),
    items = loose(s)
  if (s.holding && (g.swimming || s.life.over)) dropCargo(g)
  const active = []
  // A pot or ball from the original town simulation can wake a load
  // even if the character is nowhere near the collision.
  const street = i < 3 && s.port >= 0 && g.local?.port === i && !g.local.room ? g.local : null
  const moving = street?.objects.filter(
    (o) => !o.broken && o !== street.carried && o.body.velocity.lengthSquared() > 0.38,
  )
  for (const o of items) {
    if (o.gone || o.held) continue
    if (o.stem) {
      if (!g.attack || dist(s, o.stem) > 2.42) continue
      const stem = { ...o.stem, y: o.stem.y + 0.89 }
      if (!intersects(s, g.attack, stem, 0.23, 0.89)) continue
      o.vx = 1.9 * (o.x - stem.x)
      o.vz = 1.4 * (o.z - stem.z)
      o.sleep = false
      delete o.stem
      burst(g, o, 'dust')
      g.emit('thud', 2)
    }
    const asleep = o.sleep
    if (
      asleep &&
      moving?.length &&
      moving.some(({ body }) => abs(body.position.x - o.x) < 1.3 && abs(body.position.z - o.z) < 1.3)
    ) {
      streetImpact(g, o)
      if (o.gone) continue
    }
    if (o.sleep && (s.port < 0 || abs(s.x - o.x) > 2.55 || abs(s.z - o.z) > 2.55)) continue
    if (!o.sleep) {
      shatter(g, o, rollingImpact(g, o))
      if (o.gone) continue
      if (!asleep) streetImpact(g, o)
      if (o.gone) continue
      if (i < 3 && s.port >= 0 && hypot(o.vx, o.vz) > 4.8)
        nearby(g, (b) => {
          if (b.health && b.age > 0.8 && abs(o.y - b.y - 0.5) < 0.96 && dist(b, o) < 0.83) {
            const speed = hypot(o.vx, o.vz)
            g.herd[b.key] = { health: max(0, b.health - 1), when: s.time, dx: o.vx / speed, dz: o.vz / speed }
            o.vx *= -0.3
            o.vz *= -0.3
            g.emit(b.pig ? 'thud' : 'goat', 3)
          }
        })
      if (o.gone) continue
    }
    if (s.port >= 0 && !g.reel && !g.swimming && dist(s, o) < 2.5) {
      strike(g, o)
      const d = dist(s, o),
        r = shapes[o.kind].r
      if (d > 0 && d < r + 0.34 && abs(o.y - s.y - 0.68) < r + 0.39) {
        const x = (o.x - s.x) / d,
          z = (o.z - s.z) / d
        const v = (g.vx - o.vx) * x + (g.vz - o.vz) * z
        if (v > 0) {
          if (v > 6 && hypot(o.vx, o.vz) > 4) harm(g, v * 3, 'Crushed by rolling cargo')
          const impulse = v * (o.kind === 'rock' ? 0.32 : 0.58)
          o.vx += x * impulse
          o.vz += z * impulse
          o.sleep = false
          const bias = g.sprint > 0.45 ? 1 : 0.46
          const n = min(0.09, r + 0.34 - d) * bias,
            tx = s.x - x * n,
            tz = s.z - z * n
          if (!blocked(i, !!s.country, tx, tz, s.y + 0.4) && surfaceHeight(i, tx, tz, s.country) > 0.16) {
            s.x = tx
            s.z = tz
          }
        }
      }
    }
    if (!o.sleep) active.push(o)
  }
  if (!active.length) return
  // Only moving bodies need integration. Wake resting neighbours in the
  // same substep, including the second load in a chain.
  const steps = max(1, Math.ceil(dt * 180))
  for (let sub = 0; sub < steps; sub++) {
    for (const a of active) if (!a.sleep && !a.gone) integrate(g, a, i, dt / steps)
    for (let j = 0; j < active.length; j++) {
      const a = active[j]
      if (a.gone || a.sleep) continue
      for (const b of items) {
        if (
          b === a ||
          b.held ||
          b.stem ||
          b.gone ||
          abs(b.x - a.x) > 1.2 ||
          abs(b.z - a.z) > 1.2 ||
          abs(a.y - b.y) > 1.2
        )
          continue
        if (!b.sleep && active.indexOf(b) < j) continue
        collide(g, a, b)
        if (!b.sleep && !active.includes(b)) active.push(b)
        if (a.gone) break
      }
    }
  }
}
