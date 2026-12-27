import { cropHeight, rowEnd, orchard } from './farmPlan.js'
import { habitat, reedClumps, relief } from './habitat.js'
import { portPlan } from './portPlan.js'
import { isleOf } from './isle.js'
import { scatter, gardenBeds, groveRoots } from './field.js'
import { PlantGrid } from './roots.js'
import { brace, puff } from './contact.js'
import { pedestrians } from './crossings.js'

const { abs, min, max, hypot, sin, cos } = Math
const thickets = new WeakMap()
const motion = new WeakMap()

// Grass coverage differs between graphics levels. Index the taller tufts
// actually drawn for sound and leaf flecks only, never for travel speed.
const groundCover = new Map()
export function rustlingGrass(key, spots, extra = false) {
  const pair = groundCover.get(key) ?? []
  const grid = new PlantGrid()
  for (const [x, y, z, h] of spots) {
    if (key.understory) grid.add(x, z, 0.31 + 0.51 * h, y + h)
    else if (key.country) grid.add(x, z, 0.74, y + h)
    else if (h > 0.44) grid.add(x, z, 0.24 + h * 0.44, y + h)
  }
  pair[Number(extra)] = grid
  groundCover.set(key, pair)
}
function inGrass(env, x, y, z, passive = false) {
  if (passive && groundCover.get(env)?.[0]?.blocks(x, z, { y })) return true
  if (env.country && !passive) return false
  const rows = groundCover.get(env.plants ? env : env.country ? portPlan(env.i, true) : env.i)
  return rows && (rows[0]?.blocks(x, z, { y }) || rows[1]?.blocks(x, z, { y }))
}

function growth(env) {
  if (thickets.has(env)) return thickets.get(env)
  const brush = new PlantGrid()
  thickets.set(env, brush)
  if (env.plants) {
    for (const q of env.plants)
      if (q.kind === 'shrub') brush.add(q.x, q.z, q.scale + 0.24, q.y + 1.36 * q.scale, 0.34)
    return brush
  }
  if (env.i < 3) {
    const { blades } = scatter(env.i)
    // Two crossing planes make one clump.
    for (let j = 0; j < blades.length; j += 2) {
      const { x, z, y, h } = blades[j]
      if (h > 0.5) brush.add(x, z, 0.28 + 0.46 * h, y + h - 0.08, min(0.29, h * 0.18))
    }
    if (env.i === 1)
      for (const q of gardenBeds())
        if (!q.extra) brush.add(q.x, q.z, 0.3 + q.s * 0.42, q.y + q.s * 0.72, 0.33)
  }
  for (const q of [...env.edges, ...env.gardens]) {
    const k = q.scale
    if (q.type === 'reed') reedClumps(q, (x, z, h) => brush.add(x, z, 0.33 + h * 0.57, q.y + h, 0.29))
    else if (q.type === 'nipa' || q.type === 'banana' || q.type === 'mangrove')
      brush.add(q.x, q.z, 0.24 + k * (q.type === 'nipa' ? 1.93 : 1.52), q.y + 2.3 * k, 0.31, q)
  }
  return brush
}

function resistance(env, x, y, z) {
  let weight = 0
  const plants = growth(env).at(x, z)
  if (plants)
    for (const q of plants) {
      if (y > q.top) continue
      const d2 = ((x - q.x) ** 2 + (z - q.z) ** 2) / (q.r * q.r)
      if (d2 < 1) weight = max(weight, min(1, 1.64 * (1 - d2)) * q.drag * min(1, (q.top - y) * 2.5))
    }
  if (env.country && env.i >= 3)
    for (const q of portPlan(env.i, true).plots) {
      const h = cropHeight[q.crop]
      if (!h || y > 1.304 + h || abs(z - q.z) >= q.d / 2 - 0.34) continue
      const u = x - q.x,
        v = z - q.z
      if (abs(u - (q.skew * v) / q.d) >= q.w / 2 - 0.36) continue
      if (rowEnd(q, u, v)) continue
      weight = max(weight, min(0.32, h * 0.17))
    }
  return weight
}

function grounds(s) {
  if (s.room) return
  if (s.wild) return s.wild.mode === 'island' ? isleOf(s.wild) : undefined
  if (s.port >= 0) return habitat(s.port, !!s.country)
}

function trace(s, env, x, z) {
  let m = motion.get(s)
  if (!m || m.env !== env || (x - m.x) ** 2 + (z - m.z) ** 2 > 16) {
    m = { env, x, z, last: -1, swipe: -1, trails: [], shakes: [] }
    motion.set(s, m)
  }
  return m
}
export function brushMotion(s) {
  return motion.get(s)
}

// The main groves have their own walkability tests. Also make their
// trunks accessible to a tool or a rolling cask, without scanning a forest.
const stands = new WeakMap()
function trunks(env) {
  if (stands.has(env)) return stands.get(env)
  const grids = [env.roots]
  if (env.i < 3) grids.push(groveRoots(env.i))
  else if (env.i >= 3) {
    const plan = portPlan(env.i, env.country)
    const grid = new PlantGrid()
    for (const [x, z, k] of plan.trees) {
      if (abs(x) > plan.width || z > plan.depth || (plan.river && x > plan.stream(z))) continue
      const palm = k < (env.i === 5 ? 0.36 : env.i === 6 ? 0.87 : 0.52)
      const type = palm ? 'palm' : 'broad'
      // Only evaluate the hillside height if someone reaches this stem.
      grid.add(x, z, 0.52, Infinity, 0, { x, z, type, plan })
    }
    for (const plot of plan.plots ?? []) {
      if (plot.crop !== 'banana' && plot.crop !== 'orange') continue
      for (const { x, z } of orchard(plot))
        grid.add(x, z, 0.495, 3.67, 0, { x, z, y: 1.31, type: plot.crop })
    }
    grids.push(grid)
  }
  stands.set(env, grids)
  return grids
}
function stemAt(env, x, y, z, margin = 0) {
  for (const grid of trunks(env)) {
    const near = grid.at(x, z)
    if (!near) continue
    for (const p of near) {
      const q = p.plant
      if (y > p.top || (p.x - x) ** 2 + (p.z - z) ** 2 > (p.r + margin) ** 2) continue
      if (q.y == null) q.y = 1.32 + relief(q.plan, q.x, q.z)
      if (y >= q.y - 0.15 && y < q.y + (q.type === 'pandanus' ? 1.6 : 7.5) * (q.scale ?? 1)) return p
    }
  }
}

// Look one stride ahead on the original lane. Move past the trunk on
// the nearer side, leaving low leaves in reach of the shoulder.
export function steerRoots(g, p) {
  const speed = hypot(p.walkX, p.walkZ)
  if (!(speed > 0.025)) return
  const env = grounds(g.s)
  if (!env) return
  const dx = p.walkX / speed,
    dz = p.walkZ / speed
  for (let n = 0; n < 4; n++) {
    const ahead = n === 3 ? -0.39 : n * 0.62
    const trunk = stemAt(env, p.routeX + dx * ahead, p.y + 0.14, p.routeZ + dz * ahead, 0.17)
    if (!trunk) continue
    const cross = (p.routeX - trunk.x) * dz - (p.routeZ - trunk.z) * dx
    const broad = trunk.plant.type === 'banana' || trunk.plant.type === 'nipa'
    const reach = broad ? min(1.19, trunk.r + 0.84 * (trunk.plant.scale ?? 1)) : trunk.r + 0.046
    if (abs(cross) >= reach) continue
    const side = abs(cross) > 0.04 ? cross : p.sx * dz - p.sz * dx
    const want = (side < 0 ? -reach : reach) - cross
    p.aimX += dz * want
    p.aimZ -= dx * want
    return
  }
}

function rustle(g, m, x, z, strength, woody = false, passive = false) {
  const s = g.s
  if (s.time - m.last < (passive ? 0.57 : woody ? 0.16 : 0.36)) return
  m.last = s.time
  const angle = s.yaw ?? s.heading ?? 0
  const pan = (x - s.x) * cos(angle) + (z - s.z) * sin(angle)
  const distance = hypot(x - s.x, z - s.z)
  g.emit('cloth', {
    leaf: true,
    passive,
    pan: max(-0.86, min(0.86, pan * 0.6)),
    woody,
    dry: s.wild ? ['dragon', 'sand'].includes(s.wild.biome) : [2, 5, 6].includes(s.port),
    strength: strength / (1 + max(0, distance - 2) * 0.22),
  })
}

// Bounded, local impulses live alongside the pose, never in a voyage save.
// Keep separate springs for flexible foliage and a strike travelling up wood.
function brush(m, t, x, y, z, dx, dz, strength) {
  const list = m.trails
  const last = list.at(-1)
  if (last && t - last.t < 0.083) return
  if (list.length === 3) list.shift()
  list.push({ x, y, z, dx, dz, t, strength })
}
function shake(g, m, stem, dx, dz, strength, hitY, passive = false) {
  const q = stem.plant,
    t = g.s.time
  const prior = m.shakes.findIndex((e) => e.plant === q)
  if (prior >= 0) {
    const e = m.shakes[prior]
    if (t - e.t < 0.23 && strength <= e.strength) return
    m.shakes.splice(prior, 1)
  }
  if (m.shakes.length === (passive ? 1 : 2)) m.shakes.shift()
  const type = q.type ?? q.kind
  const light = ['banana', 'shrub', 'nipa', 'pandanus'].includes(type)
  const palm = ['fan', 'date', 'coconut', 'palmyra', 'palm', 'areca'].includes(type)
  const spring = light ? 15 : palm ? 8 : 12
  m.shakes.push({ plant: q, dx, dz, strength, t, spring })
  if (passive) return
  rustle(g, m, q.x, q.z, strength, true)
  if (strength > 0.37) {
    const h = light ? 1.4 : palm ? 5.4 : 3.4
    const y = min(q.y + h * (q.scale ?? 1), stem.top + 0.5)
    puff(g, { x: q.x, y: max(hitY, y), z: q.z }, 'leaf', -dx, -dz, strength * 0.9)
  }
}

// Keep three short paths and a single stem response for passers-by.
// Only a genuine brush can displace another wake, never a player impulse.
function passingBrush(g, m, f, p, animal) {
  const s = g.s,
    { x, z, id, vx, vz } = p,
    y = p.y + (p.jump ?? 0)
  const distance = (x - s.x) ** 2 + (z - s.z) ** 2
  if (distance > 144 || !Number.isFinite(x + y + z)) return
  const speed = hypot(vx, vz)
  if (!(speed > 0.12 && speed < 11)) return
  const dx = vx / speed,
    dz = vz / speed
  // The brisket and muzzle enter grass ahead of the hooves.
  const lead = animal ? 0.27 : 0.06
  const u = x + dx * lead,
    v = z + dz * lead
  let stem = stemAt(m.env, u, y + 0.11, v, 0.1)
  const dense = resistance(m.env, u, y, v)
  // The outer leaf can be in reach even when the walker has successfully
  // sidestepped the stalk. Transmit a smaller shake through its petiole.
  if (!stem && dense > 0.06) {
    stem = growth(m.env)
      .at(u, v)
      ?.find((a) => a.plant && a.top >= y && (u - a.x) ** 2 + (v - a.z) ** 2 < a.r ** 2)
  }
  if (!stem && !dense && !inGrass(m.env, u, y, v, true)) return
  const strength = min(0.96, 0.16 + 0.32 * Math.sqrt(speed))
  const score = strength / (1 + 0.027 * distance)
  let w = f.wakes.find((a) => a.id === id && a.animal === animal)
  if (!w) {
    if (f.wakes.length === 3) {
      for (const a of f.wakes) if (!w || a.score < w.score || s.time - a.t > 0.15) w = a
      if (s.time - w.t < 0.15 && score < 1.4 * w.score) return
    } else f.wakes.push((w = {}))
    w.id = id
    w.animal = animal
    w.t = -1
  }
  if (s.time - w.t > 0.17) {
    w.stem = null
    w.entered = s.time
  }
  w.t = s.time
  w.x = u
  w.z = v
  w.y = y
  w.dx = dx
  w.dz = dz
  w.speed = speed
  w.strength = strength
  w.score = score
  if (stem && w.stem !== stem.plant && (stem.x - u) * dx + (stem.z - v) * dz > 0) {
    if (s.time - (f.shakes[0]?.t ?? -1) > 0.33)
      shake(g, f, stem, dx, dz, strength * (stem.drag ? 0.41 : 0.56), y, true)
    w.stem = stem.plant
  } else if (!stem) w.stem = null
  if (distance < 64 && speed > 0.37 && s.time - m.last > 0.24)
    rustle(g, f, u, v, strength * 0.67, !!stem, true)
  if (distance < 81 && speed > (stem && dense ? 1.02 : dense ? 1.7 : 2.5) && s.time - f.shed > 0.77) {
    puff(g, { x: u, y: y + (animal ? 0.29 : stem ? 1.08 : 0.48), z: v }, 'leaf', -dx, -dz, strength * 0.36)
    f.shed = s.time
  }
}

export function foliageTick(g) {
  const s = g.s
  if (s.port < 0 || s.room || s.wild || s.skiff || g.dialog || g.fight) return
  const m = trace(s, grounds(s), s.x, s.z)
  const f = (m.passers ??= { at: -1, last: -1, shed: -1, wakes: [], shakes: [] })
  if (s.time - f.at < 0.05 - 1e-6) return
  f.at = s.time
  for (const p of pedestrians(g)) passingBrush(g, m, f, p, false)
  if (g.livestock) for (const p of g.livestock) passingBrush(g, m, f, p, true)
}

// Incoming velocity gives the push direction. The fragments fly back
// towards the impacting body, as they do when a blade meets the bark.
export function knockPlant(g, x, y, z, vx, vz, strength = 1) {
  const s = g.s
  if ((x - s.x) ** 2 + (z - s.z) ** 2 > 20 ** 2) return
  const env = grounds(s)
  if (!env) return
  const speed = hypot(vx, vz)
  if (speed < 0.03) return
  const stem = stemAt(env, x, y, z)
  if (!stem && !resistance(env, x, y, z)) return
  const m = trace(s, env, s.x, s.z),
    dx = vx / speed,
    dz = vz / speed
  strength = min(1, strength)
  if (stem) shake(g, m, stem, dx, dz, strength, y)
  else rustle(g, m, x, z, strength)
  brush(m, s.time, x, y, z, dx, dz, strength)
  return true
}

// A short trail holds foliage down behind a runner. It catches up when
// they stop, so blades spring back without timers on individual plants.
export function plantContact(g, ox, oz, dt, nx, nz) {
  const s = g.s,
    env = grounds(s)
  if (!env) return
  const m = trace(s, env, ox, oz)
  m.moved = s.time
  const dx = s.x - ox,
    dz = s.z - oz,
    distance = hypot(dx, dz)
  if (distance > 0.0001) {
    // Check between the endpoints too. Shoreline and vault movement can
    // bypass the usual walkability check, especially in a fast roll.
    const steps = Math.ceil(distance / 0.18)
    const from = { x: ox, z: oz, y: s.y }
    for (let j = 1; j <= steps; j++)
      if (env.roots.blocks(ox + (dx * j) / steps, oz + (dz * j) / steps, from)) {
        s.x = ox + (dx * (j - 1)) / steps
        s.z = oz + (dz * (j - 1)) / steps
        break
      }
    const drag = resistance(env, s.x, s.y, s.z)
    if (drag) {
      s.x -= (s.x - ox) * drag
      s.z -= (s.z - oz) * drag
      if (drag > 0.08 && distance > dt * 0.55) {
        const force = min(1, distance / max(0.001, dt * 9))
        rustle(g, m, s.x + dx, s.z + dz, force)
        if (force > 0.7 && drag > 0.14 && s.time - (m.shed ?? -1) > 0.45) {
          puff(g, { x: s.x, y: s.y + 0.53, z: s.z }, 'leaf', -dx, -dz, force * 0.55)
          m.shed = s.time
        }
      }
    }
    // Small grass is visual only. Give even these tufts a wake without
    // generating sound or debris on bare ground.
    if (distance > 0.5 * dt && !g.jumpCount && s.time - (m.step ?? -1) > 0.15) {
      if (!drag && inGrass(env, s.x, s.y, s.z))
        rustle(g, m, s.x + dx, s.z + dz, min(0.64, distance / max(0.001, dt * 11)))
      brush(
        m,
        s.time,
        s.x,
        s.y + 0.72,
        s.z,
        dx / distance,
        dz / distance,
        min(0.67, 0.15 + distance / max(0.01, dt * 16)),
      )
      m.step = s.time
    }
  }
  let plantForce
  nx ??= ox + (g.vx ?? 0) * dt
  nz ??= oz + (g.vz ?? 0) * dt
  // canStep has often shortened the stride before we get here. Measure
  // the original approach so hitting a rigid bole still shakes the crown.
  if (abs(nx - s.x) + abs(nz - s.z) > 0.0005) {
    const stem = stemAt(env, nx, s.y + 0.18, nz)
    if (stem) {
      const vx = nx - ox,
        vz = nz - oz,
        speed = hypot(vx, vz)
      const length = max(0.01, hypot(stem.x - ox, stem.z - oz))
      const ux = (ox - stem.x) / length,
        uz = (oz - stem.z) / length
      const toward = -(ux * vx + uz * vz)
      if (toward > 0) {
        const r = stem.r - 0.25
        const edge = { x: stem.x + ux * r, z: stem.z + uz * r, y: min(stem.top, s.y + 0.77) }
        plantForce = brace(g, edge, ux, uz, toward / max(dt, 0.001), 'leaf')
      }
      if (toward > dt * 0.6 && m.bump !== stem.plant) {
        shake(g, m, stem, vx / speed, vz / speed, min(0.93, 0.14 + toward / max(0.01, dt * 10)), s.y + 0.74)
        m.bump = stem.plant
      }
      m.pressed = s.time
    }
  }
  if (s.time - m.pressed > 0.16) m.bump = null
  const follow = 1 - Math.exp(-6.8 * dt)
  m.x += (s.x - m.x) * follow
  m.z += (s.z - m.z) * follow
  return plantForce
}

// Follow the same wrist and weapon path as a hit on a person or pot.
export function brushStrike(g, pose) {
  const s = g.s,
    a = g.attack,
    env = grounds(s)
  if (!env || !a || !pose || a.aim?.rebound) return
  const m = trace(s, env, s.x, s.z)
  const length = (a.tool?.reach ?? 0.9) * 0.77
  const u = pose.x + pose.dx * length,
    v = pose.z + pose.dz * length
  const x = s.x - u * cos(s.heading) + v * sin(s.heading)
  const z = s.z - u * sin(s.heading) - v * cos(s.heading)
  const y = s.y + pose.y + pose.dy * length
  if (s.time - m.swipe < 0.1) {
    const d = hypot(x - m.u, z - m.v)
    if (d > 0.01) {
      m.dx = (x - m.u) / d
      m.dz = (z - m.v) / d
    }
  } else {
    m.dx = sin(s.heading)
    m.dz = -cos(s.heading)
  }
  m.swipe = s.time
  m.u = x
  m.v = z
  m.height = y
  const reach = a.tool?.reach ?? 0.9
  const dx = -pose.dx * cos(s.heading) + pose.dz * sin(s.heading)
  const dz = -pose.dx * sin(s.heading) - pose.dz * cos(s.heading)
  const fromX = x - length * dx,
    fromZ = z - length * dz
  const strength = a.strong ? 1 : 0.83
  brush(m, s.time, x, y, z, m.dx, m.dz, strength)
  if (a.hit?.has('trunk') && a.leaves) return
  // Sample the shaft as well as the tip, including the last third of
  // long tools. All samples use the height of the actor's wrist solve.
  const n = max(1, Math.ceil(reach / 0.17))
  let foliage
  for (let j = 0; j <= n; j++) {
    const d = (reach * j) / n
    const px = fromX + d * dx,
      pz = fromZ + d * dz,
      py = s.y + pose.y + d * pose.dy
    if (
      !foliage &&
      !a.leaves &&
      (resistance(env, px, py - 0.15, pz) > 0.06 || inGrass(env, px, py - 0.09, pz))
    )
      foliage = { x: px, y: py, z: pz }
    if (!a.hit || a.hit.has('trunk')) continue
    const stem = stemAt(env, px, py, pz, -0.15)
    // A shaft already grazing a neighbour at the top of the backswing
    // must be able to pull away. Rebound only on the approaching face.
    if (!stem || (stem.x - px) * m.dx + (stem.z - pz) * m.dz < -0.03) continue
    a.hit.add('trunk')
    a.trunk = { x: stem.plant.x, z: stem.plant.z }
    if (!a.special && a.phase > 0) a.aim = { ...a.aim, rebound: a.phase }
    g.recoil = 0.12
    const angle = s.yaw ?? s.heading
    const pan = (px - s.x) * cos(angle) + (pz - s.z) * sin(angle)
    const soft = ['banana', 'nipa', 'shrub'].includes(stem.plant.type ?? stem.plant.kind)
    g.emit('thud', {
      kind: soft ? 'stalk' : 'trunk',
      pan: max(-0.8, min(0.8, pan)),
      strike: true,
      force: a.strong ? 3.8 : 2.4,
    })
    shake(g, m, stem, m.dx, m.dz, strength, py)
    const hit = { x: px, y: py, z: pz }
    puff(g, hit, 'wood', -m.dx, -m.dz, strength)
    return hit
  }
  if (foliage) {
    a.leaves = true
    rustle(g, m, foliage.x, foliage.z, strength)
    puff(g, foliage, 'leaf', m.dx, m.dz, strength)
  }
}
