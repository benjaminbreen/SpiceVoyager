// A carrier stops on the road while the contents of the load are loose.
// Keep the worker on the same timetable as the stall, even across a save.
import { bearing, dist, walkable, wrap } from './world.js'
import { fieldJobs } from './countryWork.js'
import { fieldPosition } from './farmRoutes.js'
import { amendRun, dayPlanFor, localHour, clockTime, quayDay, loseStores } from './daily.js'
import { cutting, intersects } from './action.js'
import { callWatch } from './watch.js'
import { loose, spillLoad, clearSpill } from './looseCargo.js'
import { movers, workerImpact } from './impacts.js'
import { createCause, playerCause, causePenalty, aidCredit } from './causes.js'
import { portPlan } from './portPlan.js'
import { surfaceHeight, bankObstacle } from './habitat.js'
import { incidentCredit } from './mishaps.js'
import { capacity } from './passage.js'
import { fullHold } from './hold.js'
import { streetSound } from './streetSound.js'
import { stamp } from './commerce.js'

const { sin, cos, atan2, hypot, abs, min, max, floor, PI } = Math
const interrupted = (g) => g.s.room || g.s.wild || g.fight || g.s.skiff || g.s.ship.trade.crossing
const nameOf = (a) => (a.lane ? a.name || 'The fruit seller' : fieldJobs(a.port)[a.worker].name)
const pieces = (s, a) => loose(s).filter((o) => o.incident === a.id && o.item >= 0 && !o.gone)
const nearby = (s, a) =>
  pieces(s, a)
    .filter((o) => dist(s, o) < 1.85 && abs(o.y - s.y) < 1.65 && !o.wet)
    .sort((o, p) => dist(s, o) - dist(s, p))
const units = {
  orange: 'an orange',
  banana: 'a banana',
  dates: 'the dates',
  cotton: 'the cotton',
  cloth: 'a fold',
  water: 'the jar',
  cane: 'a stalk',
}
const cost = (a) => (a.goods ? 8 : 4)

// Measure closing speed along the line of contact. A fast pass brushing
// the rim should feel different from running square into someone's arms.
function contact(g, p, load, dt, list) {
  const s = g.s
  if (cutting(g.attack) && intersects(s, g.attack, { ...p, y: p.y + 0.86 }, 0.34, 0.78))
    return { vx: 6 * sin(s.heading), vz: -6 * cos(s.heading), assault: true }
  const impact = workerImpact(g, p, dt, list)
  if (impact)
    return {
      ...impact,
      assault:
        impact.cause.player && impact.by !== 'flock' && ['throw', 'strike'].includes(impact.cause.kind),
    }
  // The same closing speed and contact normal that bent the two rigs
  // determine which way the load falls. Resolve only on the impact tick.
  const c = g.crossing
  if (c?.at === s.time && c.port === s.port && c.country === !!s.country) {
    const carrier = (b) => (p.laneId ? b.lane === p.laneId : b.worker === p.run.worker)
    const sign = carrier(c.a) ? 1 : carrier(c.b) ? -1 : 0
    if (sign) {
      const nx = c.nx * sign,
        nz = c.nz * sign
      const front = -(nx * sin(p.yaw) + nz * cos(p.yaw))
      if (c.speed >= (front > -0.15 ? 1.55 : 2.35) && s.time >= (g.nextUpset ?? 0)) {
        g.nextUpset = s.time + 55
        return { vx: nx * c.speed, vz: nz * c.speed, by: 'passer', cause: createCause(s, false, 'passer') }
      }
      g.brush = {
        at: s.time,
        side: Math.sign(nx * cos(p.yaw) - nz * sin(p.yaw)) || 1,
        worker: p.run.worker,
        lane: p.laneId,
        port: s.port,
      }
    }
  }
  const { vx, vz } = g
  if (abs(s.y - p.y) > 0.98 || g.atBench || g.sitting || g.swimming || hypot(vx, vz) < 1.2) return
  for (const c of [load, p]) {
    const x = c.x - s.x,
      z = c.z - s.z
    const t = min(dt, max(0, -(vx * x + vz * z) / (vx * vx + vz * vz)))
    if (hypot(x + t * vx, z + t * vz) > (c === p ? 0.59 : 0.53)) continue
    const dx = x + dt * vx,
      dz = z + dt * vz
    const speed = (dx * vx + dz * vz) / (hypot(dx, dz) || 1)
    if (speed > 5.6 && (g.sprint > 0.25 || g.roll > 0)) return { vx, vz }
    if (speed > 1.15 && (!g.brush || s.time - g.brush.at >= 0.8)) {
      g.brush = {
        at: s.time,
        side: Math.sign(dx * cos(p.yaw) - dz * sin(p.yaw)) || 1,
        worker: p.run.worker,
        lane: p.laneId,
        port: s.port,
      }
      g.emit('cloth')
      g.vx *= 0.76
      g.vz *= 0.76
    }
  }
}

function drop(g, p, load, hit) {
  const s = g.s,
    port = s.port,
    worker = p.run.worker,
    day = floor(s.ship.day),
    cargo = p.run.cargo
  const id = day + '.' + port + '.' + (p.laneId ?? worker)
  const { x, y, z, yaw, country, phase } = p
  if (p.laneId) {
    if (s.streetSpills?.day !== day) s.streetSpills = { day, seen: {} }
    s.streetSpills.seen[p.key] = true
  } else if (!amendRun(s, port, worker, 0.8, 2)) return
  const bodies = spillLoad(g, id, cargo, load, {
    x: hit.vx * 0.174 + sin(yaw) * 0.58,
    z: hit.vz * 0.174 + cos(yaw) * 0.58,
  })
  const cause = hit.cause ?? playerCause(g)
  for (const o of bodies) o.cause = cause
  if (p.laneId) for (const o of bodies) if (o.item >= 0) o.c = ['#8eaa4c', '#c97024', '#efae47'][o.item % 3]
  const a = (s.spill = {
    id,
    cause,
    lane: p.laneId,
    key: p.key,
    name: p.name,
    port,
    worker,
    day,
    country,
    x,
    y,
    z,
    yaw,
    phase,
    pace: 0,
    at: s.time,
    started: s.ship.day,
    origin: { x, y, z, yaw },
    cargo,
    produce: p.run.produce,
    goods: p.run.goods,
    count: bodies.filter((o) => o.item >= 0).length,
    recovered: 0,
    helped: 0,
    bend: 0,
    recoil: atan2(hit.vx, hit.vz),
  })
  delete g.brush
  g.emit(hit.by === 'passer' ? 'basket-bounce' : 'thud', {
    force: 4,
    distance: dist(s, p),
    kind: 'basket',
    pan: sin(bearing(s, p) - s.yaw),
  })
  if (hit.assault) {
    g.reportAssault(p, cause)
  } else {
    if (!hit.by) {
      g.hit = 0.54
      g.hitLock = 0.44
      g.stumbleUntil = s.time + 0.41
      g.dash = g.roll = 0
      g.vx *= -0.22
      g.vz *= -0.22
      g.emote('recoil', 0.59)
    }
    a.credit = -causePenalty(s, cause, port, 'Knocked the ' + a.produce + ' from ' + nameOf(a) + '’s hands')
    if (cause.player) g.notice(nameOf(a) + ' dropped the ' + a.produce + (a.credit ? ' · Standing −1' : ''))
  }
  g.emit('save')
}

function safe(s, a, x, z) {
  if (bankObstacle(a.port, a.country, x, z)) return false
  if (a.port >= 3 ? !portPlan(a.port, a.country).free(x, z) : !walkable(a.port, x, z, a.y)) return false
  const y = surfaceHeight(a.port, x, z, a.country)
  if (abs(y - a.y) > 0.27) return false
  a.x = x
  a.z = z
  a.y = y + 0.012
  return true
}
function walk(s, a, to, dt, stop, helper) {
  const dx = to.x - a.x,
    dz = to.z - a.z
  const d = hypot(dx, dz),
    yaw = atan2(dx, dz)
  a.yaw += wrap(yaw - a.yaw) * min(1, dt * 9)
  const step = min(d - stop, dt * 1.54)
  if (step > 0.001 && abs(wrap(yaw - a.yaw)) < 1.37) {
    for (const offset of [0, 0.68, -0.68]) {
      const x = a.x + sin(yaw + offset) * step,
        z = a.z + cos(yaw + offset) * step
      if (helper && hypot(x - helper.x, z - helper.z) < min(0.69, dist(a, helper))) continue
      if (!safe(s, a, x, z)) continue
      a.phase += (step * PI) / 0.469
      a.pace = min(1, a.pace + dt * 7)
      return false
    }
  }
  a.pace = max(0, a.pace - dt * 9)
  return d <= stop + 0.03
}

function retrieve(g, a, dt) {
  const s = g.s,
    age = s.time - a.at
  if (age < 0.86) {
    const d = dt * 1.65 * max(0, 1 - age / 0.48)
    if (d) safe(s, a, a.x + sin(a.recoil) * d, a.z + cos(a.recoil) * d)
    return
  }
  const left = pieces(s, a)
  const basket =
    !a.basket &&
    loose(s).find((o) => o.incident === a.id && o.item === -1 && !o.gone && !o.wet && dist(o, a.origin) < 4)
  if (a.kneel != null) {
    const f = min(1, (s.time - a.kneel) / 1.31)
    a.bend = sin(PI * f) ** 2
    if (f >= 0.5 && !a.picked) {
      const o = a.target === -1 ? basket : left.find((o) => o.item === a.target)
      if (o && dist(a, o) < 0.92 && !o.wet) {
        putBack(s, a, o)
        streetSound(g, 'arrange', o, { kind: o.kind })
      }
      a.picked = true
    }
    if (f === 1) {
      a.kneel = null
      a.target = null
    }
    return
  }
  // A lone grower has to mind the basket. The player can chase the
  // pieces that rolled further, or save time by working alongside.
  const target =
    basket ||
    left
      .filter((o) => o !== g.cleanup?.item && !o.wet && abs(o.y - a.y) < 0.67 && dist(o, a.origin) < 3.15)
      .sort((o, p) => dist(a, o) - dist(a, p))[0]
  if (!a.returning && age < 14 && target && a.recovered - a.helped - (a.assisted || 0) < 4) {
    if (walk(s, a, target, dt, 0.49, g.cleanup)) {
      a.kneel = s.time
      a.target = target.item
      a.picked = false
    }
  } else {
    a.returning = true
    if (a.ready != null || walk(s, a, a.origin, dt, 0.07, g.cleanup)) {
      a.yaw += wrap(a.origin.yaw - a.yaw) * min(1, dt * 6)
      a.ready ??= s.time
      const cleared = !left.length && (a.recovered === a.count || age > 5 || a.paid)
      // Give the last piece time to reach the basket before resuming the walk.
      if (
        s.time - a.ready > 0.62 &&
        s.time - (a.last ?? a.at) > 0.83 &&
        (cleared || a.stolen || age > (a.helping ? 19 : 13))
      )
        settleSpill(g)
    }
  }
}

export function carrierTick(g, dt, list = movers(g)) {
  const s = g.s,
    a = s.spill
  const fallen = s.fallenLoad
  if (
    fallen &&
    (fallen.port !== s.port ||
      fallen.country !== !!s.country ||
      s.time >= fallen.expires ||
      dist(s, fallen) > 23)
  ) {
    clearSpill(s, fallen.id)
    delete s.fallenLoad
  }
  if (a) {
    if (
      a.day !== floor(s.ship.day) ||
      a.port !== s.port ||
      a.country !== !!s.country ||
      interrupted(g) ||
      dist(s, a.origin) > 16 ||
      s.ship.day - a.started > 0.029
    )
      return settleSpill(g)
    if (a.cause?.player === false && !a.alerted && s.time - a.at > 1.3) {
      a.alerted = true
      if (!s.topple && !a.helping && !a.stolen && dist(s, a) < 11)
        g.notice('Help ' + nameOf(a) + ' save the ' + a.produce)
    }
    g.idle = 0
    return retrieve(g, a, dt)
  }
  if (s.port < 0 || interrupted(g) || ((g.atBench || g.motion) && !list.length)) return
  const h = localHour(s)
  for (const run of dayPlanFor(s).runs) {
    if (
      h < run.depart + 0.027 ||
      h >= run.arrive ||
      run.delay ||
      run.cargo === 'sheep' ||
      run.cargo === 'goat'
    )
      continue
    const p = fieldPosition(fieldJobs(s.port)[run.worker], s)
    if (!p || p.country !== !!s.country || dist(s, p) > 17) continue
    const load = { x: p.x + 0.42 * sin(p.yaw), y: p.y + 0.807, z: p.z + 0.42 * cos(p.yaw), yaw: p.yaw }
    const hit = contact(g, p, load, dt, list)
    if (hit) return drop(g, p, load, hit)
  }
  // The shoppers' final poses include avoidance and are supplied by the
  // crowd. Ignore old frames, including poses from a previous district.
  if (!g.civilians || s.port < 3 || g.dialog) return
  const crossing = g.crossing?.at === s.time
  if (
    !crossing &&
    !list.length &&
    (g.swimming || g.sitting || (!cutting(g.attack) && hypot(g.vx, g.vz) < 1.2))
  )
    return
  const seen = s.streetSpills?.day === floor(s.ship.day) ? s.streetSpills.seen : null
  for (const [id, b] of g.civilians) {
    if (
      !b.basket ||
      b.port !== s.port ||
      b.country !== !!s.country ||
      seen?.[b.key] ||
      s.time < b.time ||
      s.time - b.time > 0.16 ||
      dist(s, b) > (list.length ? 22 : crossing ? 12 : 2.45)
    )
      continue
    const p = { ...b, laneId: id, run: { cargo: 'orange', produce: 'fruit', goods: false } }
    const load = { x: b.x + 0.389 * sin(b.yaw), y: b.y + 0.94, z: b.z + 0.389 * cos(b.yaw), yaw: b.yaw }
    const hit = contact(g, p, load, dt, list)
    if (hit) return drop(g, p, load, hit)
  }
}

export function settleSpill(g) {
  const s = g.s,
    a = s.spill
  if (!a) return
  // Resolve nearby pieces off screen when the player chooses to skip ahead.
  if (a.port === s.port && a.country === !!s.country && !a.returning) {
    const reachable = pieces(s, a).filter((o) => !o.wet && dist(o, a.origin) < 3.15).length
    a.recovered += min(reachable, max(0, 4 - a.recovered + a.helped + (a.assisted || 0)))
  }
  if (a.ready != null && a.port === s.port && a.country === !!s.country && pieces(s, a).length) {
    if (s.fallenLoad) clearSpill(s, s.fallenLoad.id)
    s.fallenLoad = { ...a.origin, port: a.port, country: a.country, id: a.id, expires: s.time + 25 }
  } else clearSpill(s, a.id)
  delete s.spill
  if (a.day !== floor(s.ship.day)) return
  const lost = a.count - a.recovered
  if (a.lane) {
    const delays = (s.streetDelays ??= {})
    delays[a.key] = (delays[a.key] || 0) + s.time - a.at
    let result = 'The fruit is back in the basket'
    if (lost) {
      if (loseStores(s, a.port)) result = 'One fewer basket of ship’s stores'
      else {
        const fee = a.paid || a.cause?.player === false ? 0 : min(2, s.coins)
        s.coins -= fee
        result = 'Lost fruit' + (fee ? ' · Paid ' + fee + ' silver for damage' : '')
      }
    }
    g.notice(result)
    g.emit('save')
    return
  }
  const loss = lost === 0 ? 0 : lost > (a.count * 2) / 3 || (a.goods && a.worker === 1) ? 2 : 1
  const delay = max(0.025, (s.ship.day - a.started) * 24)
  if (!amendRun(s, a.port, a.worker, delay, loss)) return
  const run = dayPlanFor(s, a.port).runs[a.worker]
  const result = loss === 2 ? 'lost the load' : loss ? 'saved half the load' : 'saved all the ' + a.produce
  g.notice(nameOf(a) + ' ' + result + ' · Market at ' + clockTime(run.arrive))
  g.emit('save')
}

function canAct(g, a) {
  const s = g.s
  return (
    a &&
    s.port === a.port &&
    !!s.country === a.country &&
    !a.stolen &&
    !interrupted(g) &&
    !s.alarm &&
    !g.atBench &&
    !g.motion &&
    !g.swimming &&
    !s.holding &&
    !g.local?.held &&
    !g.jumpCount &&
    s.time - a.at > 0.39 &&
    abs(s.y - a.y) < 1.6
  )
}
export function spillAction(g) {
  const s = g.s,
    a = s.spill
  if (!canAct(g, a) || a.recovered === a.count) return
  const item = nearby(s, a)[0]
  if (a.helping && item)
    return [
      'Return ' +
        (a.lane ? 'the fruit' : units[a.cargo] || 'the ' + a.cargo) +
        ' · ' +
        a.recovered +
        '/' +
        a.count,
      'gather',
      item.item,
    ]
  if (!item && dist(s, a) > 2.45) return
  if ((!a.helping && !a.paid) || (!item && a.credit))
    return ['Help ' + nameOf(a) + ' · ' + a.recovered + '/' + a.count + ' saved', 'spill']
}
function makeAmends(g, a, reason) {
  const n = a.credit ? incidentCredit(g.s, a.port, a.credit, reason) : aidCredit(g.s, a.cause, a.port, reason)
  a.credit = 0
  return n ? ' · Standing +' + n : ''
}
// End physical contact at pickup. Keep the original piece visible through
// the handoff and in the basket without creating another body.
export function putBack(s, a, o, player = false) {
  o.gone = true
  o.returned = s.time
  if (o.item === -1) a.basket = s.time
  else o.slot = a.recovered++
  if (player) o.hand = { x: s.x + 0.43 * sin(s.heading), z: s.z - 0.43 * cos(s.heading), y: s.y + 0.61 }
}
function gather(g, a, o) {
  const s = g.s
  if (!o || s.time - a.last < 0.32) return
  s.heading = bearing(s, o)
  g.emote('scoop', 0.58)
  g.emit('cloth')
  a.last = s.time
  putBack(s, a, o, true)
  a.helped++
  const credit =
    a.helped >= 2 || a.recovered === a.count
      ? makeAmends(g, a, 'Returned ' + a.produce + ' to ' + nameOf(a))
      : ''
  g.notice(nameOf(a) + ' · ' + a.recovered + ' of ' + a.count + ' saved' + credit)
  g.emit('save')
}
export function spillPress(g, action) {
  const a = g.s.spill
  if (!canAct(g, a)) return
  if (action[1] === 'spill') return g.emit('spill')
  gather(
    g,
    a,
    nearby(g.s, a).find((o) => o.item === action[2]),
  )
}

export function spillChoices(g) {
  const s = g.s,
    a = s.spill,
    h = s.ship
  const reach = nearby(s, a),
    take = a.goods ? Math.ceil(a.count / 2) : 1
  const water = a.cargo === 'water',
    room = water ? capacity(h) - h.water : 100 - h.food
  const gain = a.goods ? 1 : min(water ? 12 : 6, room)
  const prize = a.goods
    ? quayDay(s).name
    : gain > 0
      ? Math.ceil(gain) + (water ? ' water' : ' food')
      : 'stores full'
  return {
    who: nameOf(a),
    fee: cost(a),
    take,
    prize,
    gain,
    reach,
    canSteal: reach.length >= take && gain > 0 && (!a.goods || !fullHold(s)),
    left: pieces(s, a).length,
  }
}
export function resolveSpill(g, choice) {
  const s = g.s,
    a = s.spill
  if (!canAct(g, a) || !spillAction(g)) return
  const { who, fee, reach, take, gain, canSteal, left } = spillChoices(g)
  if (choice === 'pay' && a.cause?.player !== false && !a.paid && s.coins >= fee) {
    s.coins -= fee
    a.paid = true
    a.helping = true
    g.emit('silver')
    g.emote('salaam', 1)
    g.notice('Paid ' + who + ' ' + fee + ' silver' + makeAmends(g, a, 'Paid ' + who + ' for the damage'))
  } else if (choice === 'help' && left) {
    a.helping = true
    if (reach.length) return gather(g, a, reach[0])
    g.notice('Get close to the fallen ' + a.produce + ' to pick it up')
  } else if (choice === 'steal' && canSteal) {
    for (const o of reach.slice(0, take)) o.gone = true
    a.stolen = true
    if (a.goods) {
      const { key, base } = quayDay(s)
      s.ship.trade.lots.push(stamp(s, { from: a.port, key, cost: 0, baseCost: base, owed: 0, stolen: true }))
    } else if (a.cargo === 'water') s.ship.water += gain
    else s.ship.food += gain
    incidentCredit(s, a.port, -2, 'Stole ' + a.produce + ' from ' + who)
    callWatch(g, a, {
      fee: fee * 3,
      loss: 0,
      seize: true,
      notice: who + ' saw the theft · The watch is coming',
    })
  } else return
  g.emit('save')
}
