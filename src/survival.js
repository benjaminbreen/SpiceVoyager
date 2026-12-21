import { allPorts, regionOf, bank } from './coasts.js'
import { portPlan } from './portPlan.js'
import { floor, walkable, bearing, dist, clamp, wrap } from './world.js'
import { immersion, resetWater, swimSpeed } from './swimming.js'

export function vitality(s) {
  return (s.life ??= { health: 100, breath: 100, losses: 0, records: {}, ammo: 9 })
}
export function die(g, cause) {
  const s = g.s,
    l = vitality(s)
  if (l.over) return
  l.health = 0
  l.over = { port: regionOf(s), cause, fee: Math.ceil(s.coins * 0.22) }
  l.losses++
  g.attack = g.fight = g.motion = g.reel = g.windup = g.over = null
  g.lean = g.load = 0
  g.speed = g.swing = g.roll = g.vx = g.vz = 0
  g.emit('miss')
  g.emit('save')
  g.emit('overboard')
}
export function harm(g, n, cause) {
  const s = g.s,
    l = vitality(s)
  if (l.over || l.safe > s.time) return
  l.health = Math.max(0, l.health - Math.ceil(n))
  l.safe = s.time + 0.75
  g.hit = 1
  g.emit('thud', 3)
  if (!l.health) die(g, cause)
}
export function fall(g, velocity, roll) {
  const s = g.s
  if (s.trial || g.kites || g.wading > 0.35 || velocity < 15.5) return
  const height = velocity ** 2 / 44
  const loss = (height - 5) * 17 * (roll ? 0.35 : 1)
  if (loss > 0) {
    harm(g, loss, 'Fell from a height of ' + Math.round(height) + ' metres')
    if (!s.life.over)
      g.notice((roll ? 'Rolled on impact' : 'Hard landing') + ' · −' + Math.ceil(loss) + ' health')
  }
}
export function recover(s) {
  const l = s.life,
    o = l.over
  if (!o) return
  const p = allPorts[o.port],
    h = s.ship
  s.coins -= Math.min(o.fee, s.coins)
  const yaw = p.sign > 0 ? 0 : Math.PI
  Object.assign(s, {
    x: p.x,
    z: p.z + p.sign * (o.port < 3 ? 9 : 15),
    y: o.port < 3 ? 1.24 : 1.36,
    port: o.port,
    yaw,
    heading: yaw,
    goal: 'market',
    room: null,
    country: false,
    skiff: null,
    moor: null,
    foreignSea: null,
    arrivalGoal: null,
  })
  Object.assign(h, {
    from: o.port,
    hull: 100,
    water: h.gear.tank ? 150 : 100,
    food: 100,
    run: null,
    mode: 0,
    chain: 0,
    loss: null,
    day: h.day + 1,
  })
  Object.assign(h.trade, { crossing: null, lock: null, approach: null, stop: null })
  Object.assign(l, { over: null, health: 100, breath: 100, wreck: null, safe: s.time + 5 })
  delete s.holding
  for (const group of [s.waters?.loose, s.waters?.inland])
    for (const o of group ?? []) if (o.held) o.held = false
  s.alarm = null
  if (s.quay) s.quay.job = null
}
export function breath(g, dt) {
  const s = g.s,
    l = vitality(s)
  if (!g.swimming) {
    l.breath = Math.min(100, l.breath + dt * 15)
    return
  }
  const prev = l.breath
  l.breath = Math.max(0, l.breath - dt * effort(g))
  if (prev > 28 && l.breath <= 28) g.notice('Exhausted · turn for shore')
  if (l.breath <= 0)
    die(
      g,
      l.wreck?.capsized ? 'Capsized in a squall. Strength gave out before land.' : 'Exhausted in open water',
    )
}
// Strength spent each second in the water. A spar from the wreck takes
// part of a swimmer's weight.
export function effort(g) {
  return (1.45 + g.speed * 0.49 + (g.kick > 0 ? 3 : 0)) * (g.s.life.wreck?.spar ? 0.6 : 1)
}
// What a sailor has left on going into the sea: less when hurt, and less
// when the ship was already short of food or water.
export function swimStrength(s) {
  const l = vitality(s),
    h = s.ship
  const fed = Math.min(h.food, h.water) < 15 ? 0.8 : 1
  return Math.round(clamp(100 * (0.45 + 0.55 * (l.health / 100)) * fed, 20, 100))
}
// Survey once on going overboard. Recovery needs a piece of actual walkable
// shore, including when the closest bank is precipitous or inside a warehouse.
export function dry(i, x, z) {
  if (i >= 3) {
    const plan = portPlan(i)
    return plan.distance(x, z) > 1 && plan.free(x, z)
  }
  return bank(i, x, z) > 1.1 && floor(i, x, z) < 3.8 && walkable(i, x, z, 5)
}
export function shorePoint(i, p) {
  const home = allPorts[i]
  const goal = { x: home.x, z: home.z + home.sign * 8 }
  const angle = bearing(p, goal)
  for (let r = 1; r < Math.min(400, dist(p, goal)); r += r < 50 ? 1 : 3)
    for (let j = 0; j < 48; j++) {
      const a = angle + (Math.PI * 2 * j) / 48
      const x = p.x + Math.sin(a) * r,
        z = p.z - Math.cos(a) * r
      if (!dry(i, x, z)) continue
      return { x, z }
    }
  return goal
}
export function plunge(g) {
  const s = g.s
  s.life.wreck = {
    x: s.x,
    z: s.z,
    at: s.time,
    small: true,
    dive: true,
    shore: shorePoint(s.port, s),
    goal: s.goal,
  }
  s.goal = 'survive'
  resetWater(g)
  immersion(g, 1 / 60, -4)
  g.emit('save')
}
export function wreck(g, cause, port = regionOf(g.s), more) {
  const s = g.s,
    l = vitality(s),
    h = s.ship
  if (l.wreck || l.over) return
  const shore = shorePoint(port, s)
  const skiff = s.skiff
  const strength = swimStrength(s)
  l.wreck = { x: s.x, z: s.z, heading: s.heading, at: s.time, shore, small: !!skiff, cause, ...more }
  if (more?.capsized) {
    l.wreck.spar = true
    l.wreck.far = Math.round(dist(s, shore))
    l.breath = strength
  }
  if (skiff) {
    ;(s.sunk ??= {})[skiff.id] = true
    s.skiff = null
  } else {
    h.hull = 0
    h.losses++
    h.run = null
    if (s.quay) s.quay.lot = null
    if (s.openVoyage) {
      for (const { reserved } of h.trade.lots) {
        const buyer = reserved?.funded && s.bourse?.people[reserved.funded]
        if (buyer) buyer.cash += reserved.amount
      }
      Object.assign(h.trade, { lots: [], passenger: null, letter: null, surf: null })
    }
    Object.assign(h.trade, { approach: null, lock: null, crossing: null, stop: null })
  }
  const free = bearing(s, shore)
  for (const side of [5.35, -5.35, 2.9, -2.9, 0]) {
    const x = s.x + Math.sin(free) * 2.28 + Math.cos(free) * side
    const z = s.z - Math.cos(free) * 2.28 + Math.sin(free) * side
    if (!dry(port, x, z)) {
      s.x = x
      s.z = z
      break
    }
  }
  Object.assign(s, {
    port,
    foreignSea: null,
    moor: null,
    country: false,
    goal: 'survive',
    y: -0.89,
    heading: bearing(s, shore),
    yaw: bearing(s, shore),
  })
  g.speed = g.boost = g.rudder = g.heel = g.cool = g.vx = g.vz = g.vertical = g.jumpCount = 0
  g.lean = g.load = 0
  g.eased = false
  g.over = null
  resetWater(g)
  immersion(g, 1 / 60, -4)
  g.emit('swimMode')
  g.notice(
    more?.capsized
      ? cause + ' · the ship is lost · take a spar and swim for land'
      : cause + ' · swim for land',
  )
  g.emit('save')
}
export function swimWreck(g, dt, input) {
  const s = g.s,
    l = s.life,
    w = l.wreck
  s.time += dt
  const mag = Math.min(1, Math.hypot(input.x, input.z))
  if (mag) s.heading += wrap(s.yaw + Math.atan2(input.x, input.z) - s.heading) * (1 - Math.exp(-dt * 14))
  g.speed = swimSpeed(g, mag, input) * clamp(0.55 + l.breath / 40, 0.55, 1) * (w.spar ? 0.9 : 1)
  g.vx = Math.sin(s.heading) * g.speed
  g.vz = -Math.cos(s.heading) * g.speed
  const x = s.x + dt * g.vx,
    z = s.z + dt * g.vz
  const at = dry(s.port, x, z) ? { x, z } : dist(s, w.shore) < 2 ? w.shore : null
  if (at) {
    Object.assign(s, at, { goal: w.goal ?? 'returnPier', y: floor(s.port, at.x, at.z) })
    if (!w.small) s.ship.hull = w.capsized ? 20 : 36
    if (w.capsized) {
      const h = s.ship
      h.water = Math.min(h.water, 30)
      h.food = Math.min(h.food, 30)
      h.mode = 0
    }
    l.wreck = null
    resetWater(g)
    g.emit('swimMode')
    g.notice(
      w.small
        ? 'Back on shore'
        : w.capsized
          ? 'Ashore · cargo and stores lost · the wreck is towed to the landing · 20 hull'
          : 'Ashore · ship salvaged at the landing · 36 hull',
    )
    g.emit('save')
    return
  }
  s.x = x
  s.z = z
  immersion(g, dt, -4)
  breath(g, dt)
}
