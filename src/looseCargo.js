import { pedestrians, flinch } from './crossings.js'
import { brace, puff } from './contact.js'
import { knockPlant } from './plantContact.js'
import { skidHeight } from './skids.js'
import { createCause, causeOf, markCause, playerCause } from './causes.js'
import { weather } from './squalls.js'
import { onSight } from './sights.js'
import { habitat, surfaceHeight, postAt, bankObstacle } from './habitat.js'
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
import { burst, cutting, intersects, breakCargo, scare } from './action.js'
import { Heap, extent, gap, massOf, rolls, shapes, shove, stands, unsettle } from './rigid.js'
import { waresOf } from './wares.js'
import { rollingImpact } from './watch.js'
import { harm } from './survival.js'

const { abs, sin, cos, hypot, max, min, PI } = Math
const nouns = { stone: 'stone', jar: 'clay jar', keg: 'keg', coconut: 'coconut' }

// Seed cargo at its place of use. The population is saved per district
// and visit. Spots come from the same house, pier and tree plans as the art.
export function loose(s) {
  const i = regionOf(s),
    w = register(s, i),
    country = !!s.country,
    slot = country ? 'inland' : 'loose'
  // A visit saved before the quays' own goods were loose is stocked afresh.
  if (w[slot] && w.stocked) return w[slot]
  if (!w.stocked) (delete w.loose, delete w.inland)
  w.stocked = 1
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
      sleep: true,
    })
    return objs.at(-1)
  }
  // What the town itself has set out comes first, and keeps its place.
  for (const { y = 0, ...q } of p ? waresOf(p) : []) {
    const o = { ...q, source: 'quay', country, vx: 0, vy: 0, vz: 0, axis: q.axis ?? 0, sleep: true }
    o.y = surfaceHeight(i, o.x, o.z, country) + y + extent(o).h
    objs.push(o)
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
  // One piece of stock left at the quay edge near the main counter.
  // Add it after the seeded layout so it cannot displace the harbour.
  if (p && !country) {
    const kind = ['jar', 'melon', 'basket', 'keg', 'jar', 'basket', 'melon', 'basket', 'jar'][i - 3]
    const x = p.stops[0].x + 1.89 + 0.69 * sin(i * 3.75),
      z = 0.43 + 0.12 * cos(2 * i + 1)
    if (p.open(x, z)) {
      const o = add(kind, x, z, 'quayside')
      if (o?.kind === 'basket') {
        o.c = '#fff'
        o.y += shapes.basket.half[1] - shapes.basket.r
      }
    }
  }
  // Filter after every seeded choice, so one blocked spot cannot move
  // unrelated cargo. Coconuts on the crown sit above the trunk.
  for (let j = objs.length - 1; j >= 0; j--) {
    const q = objs[j]
    if (!q.stem && q.source !== 'roof' && env.roots.blocks(q.x, q.z)) objs.splice(j, 1)
  }
  return objs
}

const produce = {
  orange: 'orange',
  dates: 'dateBunch',
  cotton: 'cottonBoll',
  banana: 'banana',
  salt: 'saltChunk',
  rice: 'grain',
  millet: 'grain',
  grain: 'grain',
}
const colours = {
  rice: ['#fff1bc'],
  millet: ['#d69639'],
  grain: ['#edbc67'],
  orange: ['#ff9619', '#ee6412', '#ffad1d'],
  cane: ['#bad564', '#8a9939', '#d7b450'],
  cloth: ['#9d4a29', '#234874'],
}

// The load pivot is at its base. Keep the grower's item numbers on the bodies,
// so a save made in mid-air or after a partial recovery resumes the same spill.
export function spillLoad(g, incident, cargo, position, velocity = {}) {
  if (incident == null || !(produce[cargo] || ['water', 'cloth', 'cane'].includes(cargo))) return []
  const s = g.s,
    i = regionOf(s),
    country = !!s.country,
    items = loose(s),
    dropped = items.filter((o) => o.source === 'farm' && o.incident === incident)
  if (dropped.length) return dropped
  const { x, z, yaw = 0 } = position,
    y = position.y ?? surfaceHeight(i, x, z, country),
    R = rng((s.seed ^ Math.floor(x * 517 + z * 269 + s.time * 131)) >>> 0),
    vx = velocity.x ?? velocity.vx ?? 0,
    vz = velocity.z ?? velocity.vz ?? 0,
    vy = velocity.y ?? velocity.vy ?? 0,
    v = min(1, 3.6 / (hypot(vx, vz) || 1)),
    dx = sin(yaw),
    dz = cos(yaw)
  function piece(kind, item, up, ox, oz, ax, ay, az, w, axis = yaw, k = 1) {
    const o = {
      kind,
      source: 'farm',
      incident,
      cargo,
      item,
      country,
      x: x + ox,
      z: z + oz,
      y: y + up,
      vx: v * vx + ax,
      vy: vy + ay,
      vz: v * vz + az,
      axis,
      k,
      w,
      sleep: false,
    }
    if (blocked(i, country, o.x, o.z, o.y)) {
      o.x = x
      o.z = z
    }
    o.y = max(o.y, surface(i, o, o.x, o.z) + extent(o).h + 0.008)
    const palette = colours[cargo]
    if (item >= 0 && palette) o.c = palette[item % palette.length]
    dropped.push(o)
  }
  if (cargo === 'water') {
    piece('waterJar', 0, 0.235, 0, 0, 0, 0.1, 0, [dz * 1.4, 0.4, -dx * 1.4])
  } else if (cargo === 'cloth') {
    // The upper folds slide off the stack as the bottom fold stops.
    for (let j = 0; j < 5; j++) {
      const slip = (j % 2 ? 1 : -1) * (0.48 + R() * 0.8)
      piece(
        'fold',
        j,
        0.035 + j * 0.074,
        0,
        0,
        dz * slip + dx * j * 0.25,
        j * 0.12,
        -dx * slip + dz * j * 0.25,
        [R() - 0.5, slip * 2, R() - 0.5],
        yaw + 0.065 * sin(j * 13),
      )
    }
  } else if (cargo === 'cane') {
    for (let j = 0; j < 6; j++) {
      const lane = (j % 3) - 1,
        top = j >= 3 ? 1 : 0,
        out = lane * (0.79 + top * 0.57) + R() * 0.4 - 0.2,
        along = R() * 2 - 1
      piece(
        'stalk',
        j,
        0.04 + top * 0.081,
        dx * lane * 0.081,
        dz * lane * 0.081,
        dx * out + dz * along,
        top * 0.38 + R() * 0.46,
        dz * out - dx * along,
        [dz * out * 4, along, -dx * out * 4],
      )
    }
  } else {
    piece('farmBasket', -1, 0.134, 0, 0, -dx * 0.57, 0.12, -dz * 0.57, [dz * 5.7, 0.41, -dx * 5.7])
    for (let j = 0; j < 6; j++) {
      const a = yaw + ((j + R() * 0.17) * PI) / 3,
        out = 0.93 + R() * 1.08,
        r = 0.174 + R() * 0.032
      piece(
        produce[cargo],
        j,
        0.376 + (j % 2) * 0.089,
        sin(a) * r,
        cos(a) * r,
        sin(a) * out + dx * 0.41,
        0.47 + R() * 1.22,
        cos(a) * out + dz * 0.41,
        [R() * 9 - 4.5, R() * 5 - 2.5, R() * 9 - 4.5],
        a,
        0.9 + R() * 0.17,
      )
    }
  }
  items.push(...dropped)
  return dropped
}

export function clearSpill(s, incident) {
  if (incident == null) return
  for (const items of [s.waters?.loose, s.waters?.inland]) {
    if (!items) continue
    for (let j = items.length - 1; j >= 0; j--) {
      const o = items[j]
      if (o.incident !== incident && o.debrisFrom !== incident) continue
      heaps.get(items)?.drop(o)
      items.splice(j, 1)
    }
  }
}

// A resident may go after something they sent rolling. Keep the actual
// goods in the district throughout. A save made during the lift will find
// the same piece on the ground where it was picked up.
export function cancelStray(g) {
  delete g.strayLoad
}
function present(g, a) {
  const s = g.s
  return (
    a &&
    a.port === s.port &&
    a.country === !!s.country &&
    !s.room &&
    !s.skiff &&
    !s.wild &&
    s.waters?.[s.country ? 'inland' : 'loose']?.includes(a.o) &&
    !a.o.gone &&
    !a.o.held &&
    !a.o.wet &&
    !causeOf(s, a.o)?.player
  )
}
export function acceptStray(g) {
  const a = g.strayLoad
  if (!present(g, a) || a.carried || hypot(a.o.vx, a.o.vy, a.o.vz) > 1.6) return false
  const o = a.o
  o.sleep = true
  o.vx = o.vy = o.vz = 0
  delete o.w
  a.carried = true
  springs.delete(o)
  return true
}
export function replaceStray(g) {
  const a = g.strayLoad
  if (!a?.carried || !present(g, a)) return false
  const { o, from } = a
  Object.assign(o, from)
  if (!from.q) delete o.q
  delete o.cause
  cancelStray(g)
  return true
}

export function cargoAction(g) {
  const s = g.s
  if (s.port < 0 || s.room || g.local?.held || g.swimming || g.jumpCount) return
  let d = Infinity,
    found
  for (const o of loose(s)) {
    if (
      o.gone ||
      o.held ||
      (g.strayLoad?.carried && g.strayLoad.o === o) ||
      o.stem ||
      o.source === 'farm' ||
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
  if (g.strayLoad?.carried && g.strayLoad.o === o) return
  if (!o || s.holding || o.gone || o.source === 'farm' || dist(s, o) > 1.9) return
  if (g.strayLoad?.o === o) cancelStray(g)
  o.held = true
  s.holding = o.kind
  o.sleep = true
  o.vx = o.vy = o.vz = 0
  delete o.q
  delete o.w
  unsettle(loose(s), o)
  g.liftAt = s.time
  g.emit('lift')
}
export function dropCargo(g, toss = false) {
  const s = g.s,
    o = loose(s).find((q) => q.held)
  delete s.holding
  if (!o) return
  Object.assign(o, release(g, o.kind, toss), { held: false, sleep: false })
  o.cause = createCause(s, true, toss ? 'throw' : 'drop')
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
    // It turns over in the air, away from the hand.
    w: toss ? [-5 * cos(yaw), 0, -5 * sin(yaw)] : [0, 0, 0],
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
  if (bankObstacle(i, c, x, z, { y, edge: true })) return true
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
  if (o.ramp) return skidHeight(o.ramp, x, z)
  if (o.y > 3.4) {
    const roof = surfaceAt(i, x, z, o.country)
    if (roof && o.y > roof.y - 0.32) return roof.y
  }
  return surfaceHeight(i, x, z, o.country)
}
const materials = {
  jar: 'jar',
  pot: 'jar',
  waterJar: 'jar',
  sherd: 'jar',
  rock: 'stone',
  stone: 'stone',
  sack: 'cloth',
  bale: 'cloth',
  cloth: 'cloth',
  fold: 'cloth',
  barrel: 'wood',
  keg: 'wood',
  crate: 'wood',
  board: 'wood',
  basket: 'wood',
  farmBasket: 'wood',
}
const materialOf = (o) => materials[o.kind] ?? 'dust'

// A blow lands at the height of the weapon. Low, it takes the feet from under a
// thing; high, it tips it over. Fired clay cracks at the first and breaks at the
// second, or at once under a heavy one.
function strike(g, o) {
  const s = g.s,
    a = g.attack
  if (!cutting(a) || a.hit.has(o) || shapes[o.kind].still) return
  const { r, h } = extent(o),
    { fragile, litter, form } = shapes[o.kind]
  if (!intersects(s, a, o, r, h)) return
  a.hit.add(o)
  o.cause = playerCause(g)
  const { zone, dir = 0 } = a.aim ?? {},
    yaw = bearing(s, o) + dir * 0.12,
    round = form === 'ball' || (form === 'drum' && !stands(o)),
    m = massOf(o),
    speed = min(a.strong ? 11 : 7, (a.strong ? 760 : 455) / (m + 3)) * (fragile < 6 ? 0.62 : 1),
    y = max(o.y - h * 0.8, min(o.y + h * 0.8, s.y + (zone === 'low' ? 0.3 : zone === 'high' ? 1.4 : 0.95)))
  // Struck a little to one side, it also spins.
  const side = round ? 0 : r * 0.3 * (dir || (a.n === 2 ? -1 : 1))
  shove(
    o,
    m * speed * sin(yaw),
    m * speed * (litter ? 0.4 : zone === 'low' ? 0.23 : 0.1),
    -m * speed * cos(yaw),
    o.x + side * cos(yaw),
    o.y + (round ? rolls(o) : (y - o.y) * 0.6),
    o.z + side * sin(yaw),
  )
  unsettle(loose(s), o)
  g.recoil = 0.13
  g.emit('thud', 4)
  const point = gap(o, s.x + side * cos(yaw), y, s.z + side * sin(yaw))
  puff(g, point, materialOf(o), s.x - point.x, s.z - point.z, a.strong ? 1 : 0.78)
  if (fragile < 6 && (a.strong || o.cracked)) return shatter(g, o, 9)
  if (fragile < 6) o.cracked = true
}
// Two things knock together. Sound, grit, and whichever is brittle breaks.
function met(g, a, b, speed, va, vb) {
  // The lighter of the two takes the worse of it.
  const m = massOf(a),
    n = massOf(b)
  if (speed > 1.35 && !shapes[a.kind].still && !shapes[b.kind].still) {
    const [driver, target] = va.lengthSquared() * m > vb.lengthSquared() * n ? [a, b] : [b, a]
    if (massOf(driver) >= 2) markCause(g.s, target, causeOf(g.s, driver))
  }
  shatter(g, a, speed * Math.sqrt((2 * n) / (m + n)))
  shatter(g, b, speed * Math.sqrt((2 * m) / (m + n)))
  if (a.source === 'farm' && b.source === 'farm') return
  if (speed > 2.7) {
    if (!shapes[a.kind].litter && !shapes[b.kind].litter) g.emit('thud', 4)
    const point = gap(b, a.x, a.y, a.z)
    puff(g, point, materialOf(b), a.x - point.x, a.z - point.z, min(1, speed / 8))
    if (g.s.waters) g.s.waters.lastImpact = { at: g.s.time, speed }
  }
}
function hullHit(g, i, o) {
  const s = g.s,
    r = shapes[o.kind].r
  if (o.y > r + 1.36 || (o.vy >= -1.6 && hypot(o.vx, o.vz) < 3.9)) return
  const energy = massOf(o) * (o.vx ** 2 + o.vz ** 2 + o.vy ** 2) * 0.5
  // Something that rolls brings its spin as well as its speed.
  const damage = Math.ceil(energy / 68)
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
    if (b) damageShip(g, b, damage, !!causeOf(s, o)?.player)
    else {
      const mooring = moored(s, i).find((q) => q.id !== s.skiff?.id && inside(q, 0.85, 2.5))
      if (!mooring) return
      const info = tenderPapers(s, mooring)
      Object.assign(info, { x: mooring.x, z: mooring.z })
      damageShip(g, info, damage, !!causeOf(s, o)?.player)
      if (!info.hp) (s.sunk ??= {})[mooring.id] = true
    }
  }
  burst(g, o, 'cask')
  o.gone = true
}
// Most of the pieces that may lie about in one place at a time.
const LITTER = 44
export function shatter(g, o, speed) {
  const shape = shapes[o.kind],
    { fragile } = shape
  if (o.gone || !fragile) return
  // Clay that has cracked needs less to finish it.
  if (!(speed > fragile * (o.cracked ? 0.7 : 1))) {
    if (shape.form === 'pot' && speed > fragile * 0.75) o.cracked = true
    return
  }
  o.gone = true
  if (shape.form === 'pot')
    g.crash = {
      port: g.s.port,
      country: !!g.s.country,
      x: o.x,
      y: o.y,
      z: o.z,
      at: g.s.time,
      cause: causeOf(g.s, o),
    }
  if (o.source === 'farm') o.loss = 'broken'
  g.emit(shape.form === 'pot' ? 'clatter' : 'thud', {
    kind: o.kind,
    force: speed,
    pan: 0,
    distance: dist(g.s, o),
  })
  burst(g, o, shape.form === 'pot' ? 'jar' : o.kind, o.vx / speed, o.vz / speed)
  const items = loose(g.s)
  unsettle(items, o)
  // The pieces fly outward from where it stood and stay where they fall.
  const [kind, n] = shape.breaks,
    k = o.k ?? 1,
    { r, h } = extent(o),
    R = rng(Math.floor(abs(o.x * 731 + o.z * 97 + g.s.time * 61)) >>> 0)
  for (let j = 0; j < n; j++) {
    const a = ((j + R() * 0.8) / n) * 2 * PI,
      out = 0.7 + R() * 1.7,
      up = (j * 0.618) % 1
    items.push({
      kind,
      cause: causeOf(g.s, o),
      debrisFrom: o.incident,
      x: o.x + sin(a) * r * 0.6,
      y: max(o.y - h + 0.08, o.y + h * (up * 1.6 - 0.8)),
      z: o.z + cos(a) * r * 0.6,
      k: kind === 'board' ? k * (0.8 + 0.4 * R()) : (0.85 + 0.75 * R()) * max(0.75, r * 2.3),
      c: o.c,
      country: o.country,
      vx: o.vx * 0.35 + sin(a) * out,
      vy: 0.8 + R() * 2.2,
      vz: o.vz * 0.35 + cos(a) * out,
      axis: a,
      q: [sin(a / 2) * up, cos(a / 2) * up, sin(a) * 0.3, 1].map((v, _, q) => v / hypot(...q)),
      w: [R() * 14 - 7, R() * 10 - 5, R() * 14 - 7],
      sleep: false,
    })
  }
  sweep(items)
}
function sweep(items) {
  const litter = items.filter((q) => shapes[q.kind].litter)
  for (const q of litter.slice(0, max(0, litter.length - LITTER))) items.splice(items.indexOf(q), 1)
}
// A basket of dye or spice that tips over empties itself. The basket goes on alone.
function spill(g, o) {
  const items = loose(g.s),
    { vx, vz } = o
  o.gone = true
  burst(g, o, 'spill', vx * 0.2, vz * 0.2)
  items.push(
    { ...o, kind: 'tray', gone: false },
    { ...o, kind: 'spill', gone: false, q: undefined, w: undefined, vx: vx * 0.3, vy: 0, vz: vz * 0.3 },
  )
  sweep(items)
}
// What the water does with it: a cask floats and drifts, clay and stone go down.
function afloat(g, i, o) {
  const { form, float, litter, r } = shapes[o.kind],
    y = surface(i, o, o.x, o.z)
  if (y < 0.2 && !o.country && !litter && o.source !== 'farm') hullHit(g, i, o)
  if (o.gone) return
  if (o.y >= 0.08 + r * 0.42 || y >= 0) {
    if (y > 0.1) o.wet = false
    return
  }
  if (!o.wet) {
    if (!litter) {
      if (!o.country) spray(g.s, o.x, o.z)
      g.emit('splash', { kind: 'plunge', power: min(2, 0.6 + abs(o.vy) * 0.1), side: 0 })
    }
    o.wet = true
  }
  if (!float) {
    if (o.source === 'farm') o.loss = 'sunk'
    o.gone = true
    return
  }
  const h = g.lastStep ?? 1 / 60,
    ease = min(1, h * 2.67)
  o.y = r * 0.34 + 0.036 * sin(2.3 * g.s.time + o.z)
  o.vy = 0
  o.vx += (0.22 * sin(g.s.wind) - o.vx) * ease
  o.vz += (-0.22 * cos(g.s.wind) - o.vz) * ease
  if (o.w && form !== 'ball') o.w = o.w.map((v) => v * (1 - ease))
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
    const m = massOf(o),
      j = (1.2 * speed) / (1 / m + 1 / b.mass)
    if (speed > 1.35 && other.r) {
      if ((o.vx * nx + o.vz * nz) * m > -(b.velocity.x * nx + b.velocity.z * nz) * b.mass)
        markCause(s, other, causeOf(s, o))
      else markCause(s, o, causeOf(s, other))
    }
    b.wakeUp()
    b.velocity.x += (nx * j) / b.mass
    b.velocity.z += (nz * j) / b.mass
    o.vx -= (nx * j) / m
    o.vz -= (nz * j) / m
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
    if (!person.hired && impulse(person, 0.38) > 3.2) {
      scare(person, o)
      if (causeOf(s, o)?.player) g.reportAssault(person.body.position, o.cause)
    }
}
// A heavy gust can twist one fruit free from the windward side of
// a crown. The same palm and fall are used for a blow to the trunk.
function windfall(g, items) {
  const s = g.s
  if (s.port < 0 || s.time < (s.nextWindfall ?? 0) || s.time < (g.checkPalm ?? 0)) return
  g.checkPalm = s.time + 0.42
  const air = weather(s)
  if (air.force < 1.68 || air.wet < 0.45) return
  const x = sin(air.angle),
    z = -cos(air.angle)
  let fruit,
    score = 23
  for (const o of items) {
    if (!o.stem || o.gone) continue
    const n = dist(s, o) + ((o.x - o.stem.x) * x + (o.z - o.stem.z) * z)
    if (n < score) {
      fruit = o
      score = n
    }
  }
  if (!fruit) return
  s.nextWindfall = s.time + 21
  fruit.cause = createCause(s, false, 'wind')
  fruit.vx = x * air.force * 1.54
  fruit.vz = z * air.force * 1.54
  fruit.sleep = false
  delete fruit.stem
  burst(g, fruit, 'dust', x, z)
  g.emit('cloth')
}
function rattle(g, o) {
  const s = g.s
  if (s.port < 0 || s.time < (g.nextRattle ?? 0) || o.wet || (o.kind !== 'barrel' && o.kind !== 'keg')) return
  const speed = hypot(o.vx, o.vz)
  if (speed < 1.36 || abs(o.vy) > 2.1 || stands(o) || dist(s, o) > 17) return
  g.nextRattle = s.time + min(0.29, 0.52 / speed)
  g.emit('cask-roll', { force: speed, pan: sin(bearing(s, o) - s.yaw), distance: dist(s, o) })
}

export function cargoTick(g, dt) {
  const s = g.s,
    i = regionOf(s),
    items = loose(s)
  const job = g.strayLoad
  if (job && (!present(g, job) || (!job.carried && s.time - job.at > 12))) cancelStray(g)
  const carried = g.strayLoad?.carried ? g.strayLoad.o : null
  windfall(g, items)
  if (s.holding && (g.swimming || s.life.over)) dropCargo(g)
  // A pot or ball from the original town simulation can wake a load
  // even if the character is nowhere near the collision.
  const street = i < 3 && s.port >= 0 && g.local?.port === i && !g.local.room ? g.local : null
  const moving = street?.objects.filter(
    (o) => !o.broken && o !== street.carried && o.body.velocity.lengthSquared() > 0.38,
  )
  const traffic = pedestrians(g)
  const animals = g.livestock
  const current = lastWalk.get(g) !== g.footTraffic?.at
  if (current) lastWalk.set(g, g.footTraffic?.at)
  for (const o of items) {
    // Taking the bottom fold can leave the upper ones unsupported.
    if (o.gone && o.source === 'farm' && !o.released) {
      o.released = true
      unsettle(items, o)
    }
    if (o.gone || o.held || o === carried) continue
    if (o.stem) {
      if (!g.attack || dist(s, o.stem) > 2.42) continue
      const stem = { ...o.stem, y: o.stem.y + 0.89 }
      const struck = g.attack.trunk?.x === stem.x && g.attack.trunk.z === stem.z
      if (!struck && !intersects(s, g.attack, stem, 0.23, 0.89)) continue
      o.cause = playerCause(g)
      o.vx = 1.9 * (o.x - stem.x)
      o.vz = 1.4 * (o.z - stem.z)
      o.sleep = false
      delete o.stem
      burst(g, o, 'dust')
      if (!struck) g.emit('thud', 2)
    }
    const asleep = o.sleep
    if (
      asleep &&
      o.source !== 'farm' &&
      moving?.length &&
      moving.some(({ body }) => abs(body.position.x - o.x) < 1.3 && abs(body.position.z - o.z) < 1.3)
    ) {
      streetImpact(g, o)
      if (o.gone) continue
    }
    if (
      (traffic.length || animals?.length) &&
      o.sleep &&
      !o.waiting &&
      !o.ramp &&
      !o.wet &&
      o.source !== 'farm' &&
      o.source !== 'roof' &&
      o !== job?.o &&
      !shapes[o.kind].litter &&
      !shapes[o.kind].still &&
      abs(s.x - o.x) < 9 &&
      abs(s.z - o.z) < 9
    ) {
      for (const p of traffic) {
        if (!current && !(p.id < 0)) continue
        if (p.busy || (job && job.id === p.id) || abs(p.x - o.x) > 1.55 || abs(p.z - o.z) > 1.55) continue
        if (brushPast(g, o, p, false)) break
      }
      if (animals && o.sleep)
        for (const a of animals) {
          if (a.stray || a.jump > 0.3 || abs(a.x - o.x) > 1.55 || abs(a.z - o.z) > 1.55 || o.y > a.y + 0.8)
            continue
          if (brushPast(g, o, a, true)) break
        }
    }
    if (o.sleep && (s.port < 0 || abs(s.x - o.x) > 3.1 || abs(s.z - o.z) > 3.1)) continue
    if (!o.sleep && o.source !== 'farm') {
      rattle(g, o)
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
    if (s.port >= 0 && !g.swimming && dist(s, o) < 3) {
      strike(g, o)
      if (!o.gone) lean(g, i, o, dt)
    }
  }
  g.lastStep = dt
  const land = {
    carried,
    // The walking map already pads trees, posts and houses for a pedestrian.
    padding: 0.18,
    wall(o, x, y, z, vx, vz, nx, nz) {
      if (s.port < 0 || o.source === 'farm' || shapes[o.kind].litter) return
      const force = min(1, abs(vx * nx + vz * nz) / 7)
      knockPlant(g, x, y, z, vx, vz, force)
      puff(g, { x, y, z }, materialOf(o), nx, nz, force)
    },
    height: (o, x, z) => surface(i, o, x, z),
    blocked: (o, x, z) => blocked(i, o.country, x, z, o.y),
    met: (a, b, speed, va, vb) => met(g, a, b, speed, va, vb),
    hit(o, speed) {
      shatter(g, o, speed)
      if (o.source === 'farm' && o.item >= 0 && o.kind !== 'waterJar') {
        if (
          speed > 1.96 &&
          s.time >= (g.nextBounce ?? 0) &&
          ['orange', 'banana', 'dates'].includes(o.cargo)
        ) {
          g.nextBounce = s.time + 0.036
          g.emit('basket-bounce', {
            kind: 'fruit',
            force: min(4, speed * 0.68),
            distance: dist(s, o),
            pan: sin(bearing(s, o) - s.yaw),
          })
        }
        return
      }
      if (speed < 4 || shapes[o.kind].litter) return
      puff(g, { x: o.x, y: o.y - extent(o).h, z: o.z }, materialOf(o), -o.vx, -o.vz, min(1, speed / 9))
      g.emit('thud', 3)
    },
  }
  if (!heaps.has(items)) heaps.set(items, new Heap())
  for (const o of heaps.get(items).step(items, dt, land)) {
    if (o.kind === 'heap' && !stands(o)) spill(g, o)
    else afloat(g, i, o)
  }
}
// One set of bodies for each list of goods.
const heaps = new WeakMap()
// The hips and shins meet the nearest part of a load. A sleeve or hem can
// graze it a little earlier, without stopping progress along the edge.
function touchAt(o, p, radius) {
  if (abs(o.x - p.x) > 1.55 || abs(o.z - p.z) > 1.55 || o.y - p.y > 2.5 || o.y - p.y < -0.74) return
  const high = o.y - p.y,
    h = max(0.185, min(1.36, high))
  let q = gap(o, p.x, p.y + h, p.z)
  if (high > 0.42 && q.d < radius + 0.56) {
    // A cask on a slope or a fallen pot may present its rim first.
    for (const level of [h - 0.31, h + 0.31]) {
      if (level < 0.18 || level > 1.46) continue
      const other = gap(o, p.x, p.y + level, p.z)
      if (other.d < q.d - 0.003) q = other
    }
  }
  const width = radius - min(0.046, max(0, 0.48 - h) * 0.18)
  if (q.d > width + 0.06) return
  let x = q.x - p.x,
    z = q.z - p.z
  if (hypot(x, z) < 0.025) {
    if (p.y + 0.12 > o.y + extent(o).h) return
    x = o.x - p.x
    z = o.z - p.z
  }
  const d = hypot(x, z)
  if (!d) return
  return { x: x / d, z: z / d, depth: width - q.d, point: q }
}

// Rock a planted foot or compress a cloth bundle without waking every
// object in the stack. These short motions never change a saved load.
const springs = new WeakMap(),
  lastWalk = new WeakMap(),
  leant = new WeakMap()
export function cargoRock(o, t) {
  const r = springs.get(o)
  if (!r) return
  if (t - r.at > 1.17 || o.held || o.gone || !o.sleep) {
    springs.delete(o)
    return
  }
  return r
}
function brush(g, o, touch, vx, vz, walker) {
  const { x, z, point } = touch,
    t = g.s.time,
    inward = vx * x + vz * z,
    across = vz * x - vx * z,
    force = min(1, (max(0, inward) + 0.3 * abs(across)) / 2.65) * (walker ? 0.72 : 1)
  if (force < 0.09 || inward < -0.15 || t - (springs.get(o)?.at ?? -2) < 0.75) return
  const m = massOf(o),
    { form, foot } = shapes[o.kind],
    { h, r } = extent(o),
    clay = form === 'pot',
    cloth = materialOf(o) === 'cloth',
    roll = form === 'ball' || (form === 'drum' && !stands(o))
  // Small round things take a real rolling impulse along the passing foot.
  // Leave ramp loads, rooftop stock and deliveries for deliberate contact.
  if (roll && m < 32 && !o.ramp && o.source !== 'roof') {
    if (touch.depth < -0.015) return
    const drive = m * force * min(1.06, 12 / (m + 6)),
      side = (across / (hypot(vx, vz) || 1)) * 0.45
    shove(o, drive * (x - side * z), drive * 0.19, drive * (z + side * x), o.x, o.y + rolls(o), o.z)
  } else {
    const amplitude = (force * (clay ? 0.215 : cloth ? 0.095 : 0.145)) / (1 + m / 65)
    springs.set(o, {
      at: t,
      x,
      z,
      h,
      base: roll ? 0 : r * (clay ? 0.5 : (foot ?? 1)),
      amplitude,
      rate: clay ? 15 : cloth ? 11 : 18,
      cloth,
    })
  }
  if (force > 0.51) puff(g, point, materialOf(o), -x, -z, 0.4 * force)
}
// A passer can catch a small freestanding load with a shin or a hoof.
// Use the measured closing velocity. Repeated frames of the same touch
// must not keep shoving the same object or turn an errand into a loop.
const brushed = new WeakMap(),
  displaced = new WeakMap()
const single = new Set(['jar', 'basket', 'melon', 'coconut', 'keg'])
function brushPast(g, o, p, animal) {
  const s = g.s,
    vx = p.walkX ?? p.vx,
    vz = p.walkZ ?? p.vz
  if (!(vx * vx + vz * vz > 0.105) || s.time - (brushed.get(o) ?? -4) < 1.6) return false
  const touch = touchAt(o, p, animal ? 0.28 : min(0.32, (p.radius ?? 0.58) * 0.5))
  if (!touch) return false
  const { x, z, depth, point } = touch,
    v = vx * x + vz * z
  if (v < 0.1) return false
  const available =
    !animal &&
    p.id >= 0 &&
    p.lane?.startsWith('lane-') &&
    !g.cleanup &&
    !p.basket &&
    !p.handsFull &&
    !p.working &&
    p.worker == null &&
    !s.spill &&
    !s.topple &&
    !s.dockFall &&
    !s.strays
  const m = massOf(o)
  const hard =
    depth >= -0.015 &&
    v > (available ? 0.82 : animal ? 0.83 : 1.98) &&
    !o.cracked &&
    single.has(o.kind) &&
    m <= 22 &&
    s.time - (displaced.get(o) ?? -100) > 86 &&
    !g.strayLoad &&
    s.time >= (g.nextLoadNudge ?? 0) &&
    !causeOf(s, o)?.player &&
    (o.kind !== 'basket' || !o.k) &&
    s.port >= 0
  if (hard) {
    const { h } = extent(o),
      round = shapes[o.kind].form === 'ball' || (o.kind === 'keg' && !stands(o))
    const speed = min(round ? 1.19 : 2.05, v * (round ? 0.87 : 1.38)),
      drive = m * speed
    if (available) {
      const { id, key, lane } = p
      g.strayLoad = {
        port: s.port,
        country: !!s.country,
        id,
        key,
        lane,
        at: s.time,
        o,
        dx: x,
        dz: z,
        from: { x: o.x, y: o.y, z: o.z, axis: o.axis, q: o.q },
      }
    }
    // Push above the centre to tip a narrow-footed jar. A round thing
    // instead starts rolling without winding up against the ground.
    shove(
      o,
      x * drive,
      drive * (round ? 0.19 : 0.12),
      z * drive,
      round ? o.x : point.x,
      o.y + (round ? rolls(o) : h * 0.87),
      round ? o.z : point.z,
    )
    o.cause = createCause(s, false, animal ? 'animal' : 'passer')
    displaced.set(o, s.time)
    g.nextLoadNudge = s.time + 24
    springs.delete(o)
    puff(g, point, materialOf(o), -x, -z, 0.48)
    g.emit('thud', { kind: materialOf(o), force: 1.7, pan: sin(bearing(s, o) - s.yaw), distance: dist(s, o) })
  } else {
    brush(g, o, touch, vx, vz, true)
  }
  if (depth >= -0.008) {
    brushed.set(o, s.time)
    if (!animal && v > 0.56) flinch(g, p, x, z, hard ? 0.88 : min(0.59, v * 0.36))
  }
  return true
}

// A direct shove moves real mass. Once a foot has clipped an object it
// cannot keep injecting a fresh running impulse on every simulation tick.
function lean(g, i, o, dt) {
  if (shapes[o.kind].still) return
  const s = g.s,
    touch = touchAt(o, s, 0.28)
  if (!touch) return
  const { x, z, depth, point } = touch,
    m = massOf(o),
    farm = o.source === 'farm',
    inward = g.vx * x + g.vz * z,
    v = inward - o.vx * x - o.vz * z,
    first = s.time - (leant.get(o) ?? -9) >= 0.3,
    direct = v >= max(3, 0.52 * abs(g.vz * x - g.vx * z))
  if (o.sleep && first && !farm && !o.waiting && !shapes[o.kind].litter && !direct)
    brush(g, o, touch, g.vx, g.vz, false)
  if (depth < 0) return
  if (v > 0) {
    if (v > 6 && hypot(o.vx, o.vz) > 4 && !farm) harm(g, v * 3, 'Crushed by rolling cargo')
    const charge = direct && (first || o.sleep)
    if ((first || charge) && !farm && m >= 20)
      brace(g, null, -x, -z, min(v, inward) * (m / (m + 16)), materialOf(o))
    let push = 0
    if (farm) {
      if (first) push = m * min(v * 0.48, max(0, 2.65 - o.vx * x - o.vz * z))
    } else if (direct || !o.sleep) {
      // Do not add a second walking impulse to something already rolling.
      const pressure = (g.sprint > 0.45 ? 950 : 560) * dt
      push = min(
        m * (direct ? v : min(v, max(0, 1.25 - o.vx * x - o.vz * z))),
        (charge ? v * min(34, m) : 0) + pressure,
      )
    }
    leant.set(o, s.time)
    if (push) {
      if (charge && push / m > 0.45 && inward > 2 && !farm) o.cause = playerCause(g)
      const at = charge
        ? min(o.y + extent(o).h * 0.95, max(point.y, s.y + 1.15))
        : o.y + (point.y - o.y) * 0.7
      shove(o, push * x, 0, push * z, point.x, at, point.z)
      if (charge && !farm && !shapes[o.kind].litter) puff(g, point, materialOf(o), -x, -z, min(0.84, v / 11))
    }
  }
  const resistance = m / (m + 12),
    n = min(0.2, depth) * resistance,
    tx = s.x - x * n,
    tz = s.z - z * n
  if (!blocked(i, !!s.country, tx, tz, s.y + 0.4) && surfaceHeight(i, tx, tz, s.country) > 0.16) {
    s.x = tx
    s.z = tz
    // Lose only inward speed. A glancing contact still slides along a bale.
    if (inward > 0 && !farm) {
      const loss = inward * resistance * (first ? 0.51 : 0.26)
      g.vx -= loss * x
      g.vz -= loss * z
      g.speed = min(g.speed, hypot(g.vx, g.vz))
    }
  }
}
