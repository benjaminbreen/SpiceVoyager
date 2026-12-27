import { recordAt } from './affiliations.js'
import { toolOf } from './tools.js'
import {
  survivor,
  bindMaster,
  bindTarget,
  captainsAt,
  recordHit,
  takeNotice,
  hands,
  remember,
} from './company.js'
import { fullHold } from './hold.js'
import { goodInfo } from './goods.js'
import { moored } from './smallboats.js'
import { channel, reefs } from './trade.js'
import { allPorts as ports, regionOf, bank } from './coasts.js'
import { consignments } from './consignments.js'
import { actors } from './factors.js'
import { portPlan } from './portPlan.js'
import { rng, bearing, dist, clamp, wrap, fleetBerths } from './world.js'
import { hullGap, hullOf, nearestOn, shape } from './hulls.js'
import { vitality, wreck } from './survival.js'
import { orderOn } from './orders.js'

// An owner's pennant indicates a home roadstead. Political ties belong to people.
export const houses = [
  ['Mannar fishery', '#93452a', '#fff2ce'],
  ['Goa factors', '#872a26', '#fceccc'],
  ['Lahari brokers', '#22295a', '#efb970'],
  ['Mozambique merchants', '#a44c28', '#fff1cb'],
  ['Mombasa pilots', '#155253', '#ffe0ab'],
  ['Mocha shippers', '#7b303a', '#fff3cd'],
  ['Muscat captains', '#92262c', '#e4934c'],
  ['Surat brokers', '#e1a343', '#611831'],
  ['Madras roadstead', '#faf0d5', '#b83c34'],
  ['Aceh river fleet', '#a52b24', '#f9d396'],
  ['Melaka pilots', '#164941', '#f4b982'],
  ['Batavia merchants', '#1e4150', '#f2d8a2'],
]
export const arms = {
  swivel: { name: 'Swivel gun', range: 41, cool: 3.3, damage: 37, speed: 24 },
  chase: { name: 'Bow chaser', range: 55, cool: 5.2, damage: 54, speed: 28 },
  darts: { name: 'Archers', range: 25, cool: 2.1, damage: 17, speed: 18 },
  chain: { name: 'Rigging shot', range: 36, cool: 3.7, damage: 25, speed: 22 },
  hook: { name: 'Grapnel', range: 16, cool: 3, damage: 20, speed: 16 },
}
const classes = [
  ['Coastal junk', 'junk', 108, 'chain', 'carpenter'],
  ['Dispatch galley', 'galley', 76, 'chase', 'oarsmen'],
  ['Trading dhow', 'dhow', 88, 'swivel', 'pilot'],
  ['Patrol pinnace', 'pinnace', 66, 'chase', 'escort'],
  ['River transport', 'barge', 121, 'darts', 'carpenter'],
]
const { hypot, sin, cos, min, max, abs, PI } = Math
export function standing(s, i) {
  return recordAt(s, i)
}
export function credit(s, i, amount) {
  const l = vitality(s)
  l.records[i] = clamp((l.records[i] ?? 0) + amount, -9, 6)
}
export function homeFlag(id) {
  return houses[id][0]
}
export function register(s, i = regionOf(s)) {
  const key = ['fleet2', s.seed, i, s.ship.trade.legs].join('.')
  if (s.waters?.key !== key) {
    s.waters = { key, i, ships: [], notes: {}, shot: [], splash: [], salvage: [], cool: 0, snared: 0 }
  }
  if (s.waters.ships.at(-1)?.id === 'ballast') {
    s.waters.ships.pop()
    delete s.waters.loose
  }
  return s.waters
}
function papers(s, i, slot, home, arm, skill, hp) {
  const rand = rng(
    (s.seed ^ Math.imul(78191, i + 1) ^ Math.imul(9241, slot + 1) ^ Math.imul(91778, s.ship.trade.legs)) >>>
      0,
  )
  const to = (home + 1 + Math.floor(rand() * 11)) % 12
  const cargo = rand() < 0.78 ? home : (home + 1 + Math.floor(rand() * 11)) % 12
  const name =
    actors[home + '-m'].name +
    ' · ' +
    ['Petrel', 'Civet', 'Cormorant', 'Egret', 'Nautilus', 'Dove', 'Kite', 'Plover'][
      (slot + Math.floor(rand() * 8)) % 8
    ]
  const value = Math.round(consignments[cargo].cost * (0.22 + 0.18 * rand()))
  // Some owners fit a lighter weapon or hire a second pilot on a long run.
  if (slot >= 10 && slot !== 18) {
    const fit = rng((s.seed + i * 617 + slot * 3719 + s.ship.trade.legs * 7867) >>> 0)
    if (fit() < 0.32) arm = { chase: 'swivel', chain: 'chase', darts: 'swivel', swivel: 'chain' }[arm]
    if (fit() < 0.24) skill = skill === 'pilot' ? 'carpenter' : 'pilot'
  }
  return {
    home,
    to,
    cargo,
    name,
    arm,
    skill,
    value,
    max: hp,
    hp,
    crew: 2 + Math.floor(rand() * (hp > 60 ? 12 : 4)),
    cloth: Math.floor(rand() * 3),
    hold: 2 + Math.floor(rand() * 4),
    mood: rand() < 0.22 ? -1 : 0,
  }
}
export function tenderPapers(s, b) {
  const w = register(s, b.port)
  if (b.own)
    return (w.notes[b.id] ??= papers(s, b.port, 9, s.moor?.port ?? b.port, b.arm ?? 'hook', 'oarsmen', 40))
  if (!w.notes[b.id]) {
    const j = Number(b.id.split('-')[1])
    const home = j % 2 === 0 ? b.port : ((s.seed >>> 0) + j * 13 + 5 + b.port) % 12
    const [arm, skill, hp] = {
      canoe: ['hook', 'pilot', 28],
      outrigger: ['darts', 'oarsmen', 32],
      lighter: ['hook', 'carpenter', 55],
      cutter: ['swivel', 'pilot', 42],
      surf: ['darts', 'oarsmen', 38],
      yawl: ['hook', 'pilot', 34],
      prahu: ['chain', 'oarsmen', 39],
      pinnace: ['chase', 'escort', 58],
      galley: ['swivel', 'oarsmen', 48],
      barge: ['darts', 'carpenter', 64],
    }[b.type]
    w.notes[b.id] = papers(s, b.port, j, home, arm, skill, hp)
  }
  return w.notes[b.id]
}
export function depth(i, x, z) {
  return i < 3 ? bank(i, x, z) : portPlan(i).distance(x, z)
}
// Survey both sides of a turning lane. Estuaries can narrow again farther
// out, so try *nearer* reaches and shorter runs as well as deeper water.
function lane(i, p, k, near, far) {
  const origin = i === 0 ? [97, 112, 154][k] : 57 + 42 * k
  for (const extent of [1, 0.72, 0.49, 0.28]) {
    for (let n = 0; n < 31; n++) {
      const offset = Math.ceil(n / 2) * (n % 2 ? 6 : -6)
      const z = p.z + (origin + offset) * p.sign
      if (origin + offset < 44) continue
      const from = { x: p.x + near, z },
        end = { x: p.x + near + (far - near) * extent, z }
      let clear = true
      for (let j = 0; clear && j <= 18; j++) {
        // A long ship turns beyond each end.
        const x =
          from.x + ((end.x - from.x) * j) / 18 + (j % 18 ? 0 : (j ? 8 : -8) * Math.sign(end.x - from.x))
        for (const dz of [-4, 0, 4]) {
          if (depth(i, x, z + dz) > -6 || reefs[i].some((q) => hypot(q.x - x, q.z - z - dz) < q.r + 6.2)) {
            clear = false
            break
          }
        }
      }
      if (clear) return { from, end }
    }
  }
  // A future port with no channel wide enough still gets a roadstead.
  const at = { x: p.x + near, z: p.z + p.sign * 57 }
  return { from: at, end: at }
}
function advanceLane(b, dt, slow) {
  const speed = b.skill === 'oarsmen' ? 0.207 : b.skill === 'pilot' ? 0.173 : 0.144
  b.phase += dt * speed * (slow ? 0.34 : 1)
  const half = (b.end.x - b.from.x) * 0.5
  b.x = b.from.x + half * (1 + sin(b.phase))
  b.z = b.from.z + 4 * cos(b.phase)
  b.heading = Math.atan2(half * cos(b.phase), 4 * sin(b.phase))
}
// Follow the same pilot channel as the player. Mombasa's west bank cuts
// across the outer approach, while Aceh needs a turn at the sounding.
function runIn(i, b, a) {
  const f = a.rival.sold ? 1 : min(1, a.elapsed / max(0.01, a.rival.eta))
  if (a.cut != null) {
    b.z = -186 + f * 148
    b.x = a.cut + Math.sign(a.cut) * (6 + max(0, -111 - b.z) * 0.12)
    b.heading = PI
  } else {
    Object.assign(b, channel(i, i === 4 ? 17 : -17, 186 - 141 * f))
    b.heading = i === 1 ? -PI / 3 : ports[i].sign === 1 ? 0 : PI
  }
  b.anchored = f === 1
  if (a.rival.sold) b.hold = 0
}
export function seaTraffic(s) {
  const i = regionOf(s),
    p = ports[i],
    w = register(s, i)
  if (w.ships.length) return w.ships
  const rand = rng((s.seed >>> 0) + s.ship.trade.legs * 1349 + i * 7131)
  const initial = Math.floor(rand() * 5)
  const a = s.ship.trade.approach
  const r = a?.to === i ? a.rival : null
  const incoming = r && !r.sold ? s.company?.captains[r.master] : null
  const masters = captainsAt(s, i).filter((c) => c !== incoming)
  // Keep a free trader close to the quay. A master already loaded for
  // market takes the outward lane even when the harbour is crowded.
  const working = masters.findIndex((c) => c.loaded)
  if (working >= 0) masters.splice(1, 0, ...masters.splice(working, 1))
  for (let k = 0; k < 3; k++) {
    const home = k === 0 ? i : (i + 1 + Math.floor(rand() * 11)) % 12
    const [kind, shape, hp, arm, skill] = classes[(initial + k * 2) % 5]
    const side = k === 1 ? -1 : 1
    // Keep the cross traffic clear of the ship running in.
    const outward = incoming && (i === 1 || i === 9 || (i === 4 ? side > 0 : side < 0))
    const near = side * ((outward ? 33 : 10) + rand() * 6),
      far = side * (44 + rand() * 18)
    const { from, end: to } = lane(i, p, k, near, far)
    const phase = rand() * Math.PI * 2
    w.ships.push({
      ...papers(s, i, 10 + k, home, arm, skill, hp),
      id: 'lane-' + k,
      kind,
      shape,
      from,
      end: to,
      phase,
      reload: 3 + rand() * 3,
      alert: 0,
      clock: 0,
    })
    const ship = w.ships.at(-1)
    const racing = k === 2 && incoming && !incoming.wreck && !incoming.retired
    if (k !== 1) bindMaster(s, ship, racing ? incoming : masters.shift())
    if (racing) {
      ship.racing = true
      runIn(i, ship, a)
    } else advanceLane(ship, 0, false)
  }
  // Reuse the old visual anchorages as live encounters. Avoid tenders, the
  // landing lanes and patches too shallow for the new hulls.
  const anchors =
    i < 3
      ? fleetBerths.filter(([x, z]) => regionOf({ port: -1, x, z }) === i)
      : [
          [-84, -77],
          [87, -66],
          [i === 4 ? -129 : -115, i === 4 ? -32 : -123],
        ]
  const launches = moored(s, i)
  for (const [j, [x, z]] of anchors.entries()) {
    // Leave a clear run from each beach before the first turn.
    if (
      launches.some((q) => {
        const ux = sin(q.heading),
          uz = -cos(q.heading)
        const v = clamp((x - q.x) * ux + (z - q.z) * uz, 0, 20)
        return hypot(x - q.x - ux * v, z - q.z - uz * v) < 11
      })
    )
      continue
    if (depth(i, x, z) > -4.5) continue
    if (reefs[i].some((q) => dist(q, { x, z }) < q.r + 9)) continue
    if (
      w.ships.some(
        (b) =>
          b.from &&
          Math.abs(b.from.z - z) < 13 &&
          Math.abs(x - (b.from.x + b.end.x) * 0.5) < Math.abs(b.end.x - b.from.x) * 0.5 + 10,
      )
    )
      continue
    const [kind, shape, hp, arm, skill] = classes[(initial + 1 + j) % 5]
    const home = (i + 1 + Math.floor(11 * rand())) % 12
    w.ships.push({
      ...papers(s, i, 23 + j, home, arm, skill, hp),
      id: 'riding-' + j,
      kind,
      shape,
      x,
      z,
      heading: PI * (0.44 + 0.12 * rand()),
      clock: 0,
      reload: 4,
      alert: 0,
      anchored: true,
    })
  }
  bindTarget(s, w.ships)
  return w.ships
}
export function attitude(s, b) {
  if (b.withdrawn) return 'Withdrawing'
  const bond = s.company?.captains[b.master]?.relation ?? 0
  if (bond <= -3 || b.angry || b.defend > s.time) return 'Hostile'
  const trust = standing(s, b.home) + b.mood + bond
  return trust <= -3 ? 'Hostile' : trust < 0 ? 'Wary' : trust > 0 ? 'Friendly' : 'Neutral'
}
// Survivors, or a ship that means you harm, close ahead of the bow.
export function ahead(s) {
  const w = s.waters
  if (s.port >= 0 || !w) return
  const near = (b, far) => dist(b, s) < far && cos(bearing(s, b) - s.yaw) > 0.62
  return (
    w.salvage.find((b) => near(b, 45)) ??
    w.ships.find((b) => near(b, 62) && (b.hp ? attitude(s, b) === 'Hostile' : s.time - b.lost < 9))
  )
}
export function nearestShip(s, limit = 45) {
  let best
  for (const b of seaTraffic(s)) {
    const d = dist(b, s)
    if (b.hp > 0 && d < limit) {
      best = b
      limit = d
    }
  }
  return best
}
export function seaPrice(s, b) {
  return Math.max(
    3,
    b.value + 3 - 2 * standing(s, b.home) - b.mood - (s.company?.captains[b.master]?.relation ?? 0),
  )
}
export function shipBid(s, b) {
  const lot = s.quay?.lot
  if (!lot || lot.to != null || s.skiff || b.received || b.cargo === lot.id) return
  const good = consignments[lot.id]
  return max(
    1,
    good.cost + Math.round(good.cost * (good.buyers.includes(b.to) ? 0.39 : -0.11)) + standing(s, b.home),
  )
}
export function dealAtSea(g, op) {
  const b = nearestShip(g.s, 16)
  if (b?.withdrawn) return false
  const result = exchangeAtSea(g, op)
  if (result && b) takeNotice(g.s, b, op)
  return result
}
function exchangeAtSea(g, op) {
  const s = g.s,
    l = vitality(s),
    b = nearestShip(s, 16)
  if (!b || s.port >= 0) return false
  const cost = seaPrice(s, b)
  if (op === 'peace') {
    if (s.coins < 22 || attitude(s, b) !== 'Hostile') return false
    s.coins -= 22
    const water = register(s),
      pacified = new Set()
    for (const q of water.ships) {
      if (q.home !== b.home) continue
      q.angry = false
      delete q.defend
      q.reload = 8
      q.alert = 0
      pacified.add(q.id)
    }
    credit(s, b.home, Math.max(0, -standing(s, b.home)))
    water.shot = water.shot.filter((o) => !pacified.has(o.owner))
    return 'Safe conduct under this pennant'
  }
  if (attitude(s, b) === 'Hostile') return false
  if (
    b.manifest != null &&
    b.to === 9 &&
    op === 'share' &&
    !b.helped &&
    s.ship.water >= 24 &&
    !s.ship.trade.favour
  ) {
    s.ship.water -= 12
    b.helped = true
    s.ship.trade.favour = true
    credit(s, b.home, 1)
    return 'One boat promised · a free transfer at Aceh'
  }
  if (b.manifest != null && ['stores', 'freight'].includes(op)) return false
  if (op === 'stores' && b.hold > 0 && s.coins >= cost) {
    s.coins -= cost
    b.hold--
    const h = s.ship
    h.food = min(100, h.food + 22)
    h.water = min(h.gear.tank ? 150 : 100, h.water + 26)
    const boat = s.skiff ?? h
    boat.hull = min(boat.maxHull ?? 100, boat.hull + (b.skill === 'carpenter' ? 22 : 8))
    l.ammo = min(12, l.ammo + 3)
    if (!b.dealt) {
      credit(s, b.home, 1)
      b.dealt = true
    }
    return 'Stores topped up · shot +3'
  }
  if (op === 'sell' && s.quay?.lot && !s.skiff) {
    const offer = shipBid(s, b)
    if (!offer) return false
    s.coins += offer
    s.ship.trade.profit += offer - s.quay.lot.paid
    b.received = { ...s.quay.lot }
    delete s.quay.lot
    credit(s, b.home, 1)
    return 'Sold at sea · +' + offer + ' silver'
  }
  if (op === 'aid' && !b.helped && s.ship.water >= 26) {
    b.helped = true
    s.ship.water -= 12
    credit(s, b.home, 2)
    return 'Water shared · standing +2'
  }
  if (op === 'freight' && !fullHold(s) && b.hold > 0 && !s.quay?.lot && !s.skiff) {
    const price = consignments[b.cargo].cost + Math.ceil(cost * 0.47)
    if (s.coins < price) return false
    s.coins -= price
    b.hold--
    ;(s.quay ??= {}).lot = { id: b.cargo, paid: price }
    return 'On deck · ' + consignments[b.cargo].name
  }
  return false
}
export function spray(s, x, z, heavy = false) {
  const w = register(s)
  w.splash.push({ x, z, heavy, at: s.time })
  if (w.splash.length > 9) w.splash.shift()
}
export function damageShip(g, b, n, blame = true) {
  const s = g.s,
    w = register(s)
  if (!b.hp) return
  if (blame) b.attacked = true
  if (blame && !b.angry) {
    credit(s, b.home, -3)
    b.angry = true
    // Escorts flying the same colours respond even when the player's
    // personal standing with their employer is still favourable.
    for (const q of w.ships)
      if (q !== b && q.hp && q.home === b.home && q.skill === 'escort' && dist(q, b) < 70)
        q.defend = s.time + 32
    g.notice(homeFlag(b.home) + ' · hostile')
  }
  b.hp = max(0, b.hp - n)
  recordHit(g, b, blame)
  b.flash = 0.3
  if (!b.hp) {
    b.alert = 0
    b.lost = s.time
    w.salvage.push({
      blame: b.attacked,
      master: b.master,
      x: b.x,
      z: b.z,
      cargo: b.cargo,
      manifest: b.manifest,
      value: b.hold ? b.value : 0,
      home: b.home,
      crew: b.crew,
      at: s.time,
    })
    spray(s, b.x, b.z, true)
    g.emit('splash', { kind: 'plunge', side: 0, power: 2.1 })
    g.notice(b.name + ' is going down · survivors in the water')
  } else g.emit('thud', 4)
}
export function weapon(s) {
  const b = s.skiff
  return b ? (b.arm ?? 'hook') : s.ship.gear.ribs ? 'chase' : 'swivel'
}
function shoot(g, from, to, key, owner) {
  const s = g.s
  // Lead a moving target by its estimated time of flight. Guns still
  // miss if the helmsman turns or speeds up after the shot.
  const speed = arms[key].speed
  const lead = owner === 'you' ? dist(from, to) / speed : 0
  const point = lead ? { x: to.x + lead * (to.dx ?? 0), z: to.z + lead * (to.dz ?? 0) } : to
  const t = dist(from, point) / speed
  const aim = bearing(from, point)
  const dx = sin(aim),
    dz = -cos(aim)
  g.emit('ordnance', {
    arm: key,
    distance: dist(s, from),
    pan: owner === 'you' ? 0 : sin(bearing(s, from) - s.yaw),
  })
  if (key !== 'darts' && key !== 'hook') {
    const smoke = (register(s).smoke ??= [])
    const off = 0.8 + (from === s ? (s.skiff ? 1.2 : hullOf(s).beam) : shape(from.shape).beam)
    smoke.push({ x: from.x + off * dx, z: from.z + off * dz, at: s.time })
  }
  register(s).shot.push({
    x: from.x,
    z: from.z,
    y: 1.44,
    dx,
    dz,
    key,
    owner,
    age: 0,
    flight: Math.max(0.22, t),
  })
}
export function aimShip(s) {
  const reach = arms[weapon(s)].range
  let best,
    score = Infinity
  for (const b of seaTraffic(s)) {
    if (!b.hp) continue
    const d = dist(s, b),
      off = abs(wrap(bearing(s, b) - s.yaw))
    if (d <= reach && off < 1.06 && d + off * 16 < score) {
      best = b
      score = d + off * 16
    }
  }
  return best
}
export function fireGun(g) {
  const s = g.s,
    w = register(s),
    l = vitality(s),
    arm = weapon(s)
  if (w.cool > 0 || s.port >= 0) return
  if (!l.ammo) return g.notice('Out of shot · buy stores alongside')
  const b = aimShip(s)
  if (!b) return g.notice('Face a ship within ' + arms[arm].range + ' paces')
  l.ammo--
  w.cool =
    arms[arm].cool *
    (s.skiff?.skill === 'escort'
      ? 0.75
      : s.skiff
        ? 1
        : (s.ship.trade.furniture === 'gun' ? 0.78 : 1) *
          0.75 ** hands(s, 'gunner') *
          0.88 ** hands(s, 'parrot')) *
    (orderOn(g, 'gunner') ? 0.6 : 1)
  shoot(g, s, b, arm, 'you')
  g.heel += 0.115 * sin(bearing(s, b) - s.heading)
}
export function damagePlayer(g, amount, cause, quiet = false) {
  const s = g.s,
    h = s.skiff ?? s.ship
  h.hull = max(0, h.hull - amount)
  g.hit = 1
  if (!quiet) g.emit('thud', 4)
  if (h.hull <= 0) wreck(g, cause)
}
export function shoreRescue(s) {
  if (s.port < 0 || s.country || s.room || s.life.wreck || s.life.over) return
  const prizes = s.waters?.salvage
  if (!prizes?.length || prizes.some((b) => b.line != null)) return
  return prizes.find(
    (b) =>
      s.time - b.at >= 1.2 &&
      s.time - b.at < 95 &&
      hypot(b.x - s.x, b.z - s.z, s.y) < 10 &&
      cos(bearing(s, b) - s.yaw) > 0.55,
  )
}
export function castRescueLine(g) {
  const s = g.s,
    b = shoreRescue(s)
  if (!b) return
  s.heading = bearing(s, b)
  g.castAt = b.line = s.time
  g.emit('throw')
}
// How near the ship has to come to people and goods in the water.
export const hookReach = (s) => 5.6 * (toolOf(s).hook ?? 1)
export function recoverCrew(g, choice, landed) {
  const s = g.s,
    w = register(s)
  const k = landed ? w.salvage.indexOf(landed) : w.salvage.findIndex((o) => dist(o, s) < hookReach(s))
  if (
    k < 0 ||
    (s.port >= 0 &&
      !(
        landed &&
        choice === 'aid' &&
        landed.line != null &&
        s.time - landed.line >= 1.75 &&
        dist(s, landed) < 11.5
      ))
  )
    return false
  const b = w.salvage[k]
  if (choice === 'take' && !b.value) return false
  const c = s.company?.captains[b.master]
  if (c && ['aid', 'take'].includes(choice))
    remember(s, c, choice === 'aid' ? 3 : -2, choice === 'aid' ? 'You saved my crew' : 'You took the cargo')
  if (choice === 'aid') {
    credit(s, b.home, 2)
    s.coins += 4
    survivor(s, b)
    g.notice(
      s.company?.rescued
        ? 'Crew rescued · Meet ' + s.company.rescued.name + ' in port'
        : 'Crew rescued · +2 standing · 4 silver',
    )
  } else {
    if (!choice || choice !== 'take') return false
    s.coins += b.value
    credit(s, b.home, -1)
    g.notice(
      (b.manifest != null ? goodInfo(b.manifest).name : consignments[b.cargo].name) +
        ' salvaged · +' +
        b.value +
        ' silver',
    )
  }
  w.salvage.splice(k, 1)
  return true
}
// Approximate the waterline with a capsule shared by shot, collisions and falling loads.
export function hullContact(b, o, r) {
  const q = nearestOn(b.shape, b, o)
  return dist(o, q) < q.width + r
}
export function trafficTick(g, dt) {
  const s = g.s,
    w = register(s),
    sea = s.port < 0
  const ships = seaTraffic(s)
  w.cool = max(0, w.cool - dt)
  w.snared = max(0, w.snared - dt)
  if (w.smoke?.length) w.smoke = w.smoke.filter((o) => s.time - o.at < 0.93)
  if (w.splash.length) w.splash = w.splash.filter((p) => s.time - p.at < 1.4)
  if (w.salvage.length) {
    w.salvage = w.salvage.filter((o) => s.time - o.at < 95)
    for (const q of [...w.salvage]) {
      if (q.line != null) {
        if (sea || s.life.wreck || dist(q, s) > 11.5) {
          delete q.line
          g.notice('The line fell slack')
        } else {
          if (s.time - q.line >= 1.75) recoverCrew(g, 'aid', q)
          continue
        }
      }
      const angle = s.wind + 0.37 * sin(s.time * 0.31)
      const x = q.x + dt * 0.19 * sin(angle),
        z = q.z - dt * 0.19 * cos(angle)
      if (depth(w.i, x, z) < -2) Object.assign(q, { x, z })
    }
  }
  for (const b of ships) {
    if (!b.hp) continue
    if (b.skill === 'carpenter' && b.hp < b.max && !b.angry) b.hp = min(b.max, b.hp + 0.52 * dt)
    b.flash = max(0, (b.flash || 0) - dt)
    b.clock += dt
    const d = dist(b, s),
      weapon = arms[b.arm]
    const hostile = sea && attitude(s, b) === 'Hostile'
    if (hostile && d < 80 && !b.warned && hands(s, 'parrot')) {
      b.warned = true
      g.notice(s.company.crew.find((p) => p.role === 'parrot').name + ' cries out · ' + b.name + ' closing')
    }
    const close = hostile && d < weapon.range * 0.98
    if (b.racing) {
      const a = s.ship.trade.approach ?? s.ship.trade.arrival
      if (a?.rival && a.rival.master === b.master) {
        runIn(w.i, b, a)
        if (b.snared > s.time && !a.rival.sold) a.rival.eta += dt * 0.7
      }
    } else if (!b.anchored) {
      const beforeX = b.x,
        beforeZ = b.z
      advanceLane(b, dt, close || b.snared > s.time)
      // A friendly helmsman yields to passing traffic. Commit to one side
      // until clear so the helm cannot oscillate when the player crosses.
      if (sea && abs(g.speed) > 2 && !hostile && !g.boost && d < 22) b.avoid ??= b.z < s.z ? -1 : 1
      else if (!sea || d > 25 || hostile || g.boost) delete b.avoid
      const target = b.avoid ? b.avoid * 7 : 0
      const shift = (b.offset ?? 0) + clamp(target - (b.offset ?? 0), -dt * 6, dt * 6)
      if (
        shift &&
        depth(w.i, b.x, b.z + shift) < -4 &&
        !reefs[w.i].some((q) => hypot(q.x - b.x, q.z - b.z - shift) < q.r + 4)
      ) {
        b.offset = shift
        b.z += shift
      } else b.offset = 0
      if (dt > 0) {
        b.dx = (b.x - beforeX) / dt
        b.dz = (b.z - beforeZ) / dt
      }
    }
    if (sea && d < 24) {
      const { p, q } = s.skiff
        ? { p: nearestOn(b.shape, b, s), q: { x: s.x, z: s.z, width: 1.03 } }
        : hullGap(b.shape, b, hullOf(s).type, s)
      const gap = hypot(q.x - p.x, q.z - p.z)
      // Hulls that already cross are parted along the line between their middles.
      const from = gap > 0.05 ? p : b,
        to = gap > 0.05 ? q : s,
        apart = dist(from, to)
      const limit = q.width + p.width
      if (gap < limit) {
        const nx = apart > 1e-4 ? (to.x - from.x) / apart : cos(b.heading),
          nz = apart > 1e-4 ? (to.z - from.z) / apart : sin(b.heading)
        const impact = -g.speed * (sin(s.heading) * nx - cos(s.heading) * nz)
        s.x += nx * (limit - gap)
        s.z += nz * (limit - gap)
        if (impact > 6.5 && (g.boost > 0 || hostile || b.anchored) && !w.impact) {
          w.impact = 2
          const ram = impact * (g.boost > 0 ? 2.2 : 1.4)
          // One collision is an accident. The second is an attack.
          const pardon = !hostile && !b.knocked && b.hp > ram
          b.knocked = true
          damageShip(g, b, Math.ceil(ram), !pardon)
          damagePlayer(g, Math.ceil(ram * 0.62), 'Rammed another ship')
          if (s.life.wreck) return
          if (pardon) {
            credit(s, b.home, -1)
            g.notice(homeFlag(b.home) + ' shout across · keep clear, or they will fight')
          }
        }
        if (impact > 0) g.speed *= impact > 6.5 && (hostile || g.boost || b.anchored) ? -0.24 : 0.83
      }
    }
    if (!b.hp) continue
    b.reload = max(0, b.reload - dt)
    b.alert = close ? max(0, 1.3 - b.reload) : 0
    if (close && !b.reload) {
      shoot(g, b, s, b.arm, b.id)
      b.reload = weapon.cool + (b.skill === 'escort' ? 1.15 : 2.3) + max(0, 7 - b.crew) * 0.21
      b.alert = 0
    }
  }
  w.impact = max(0, (w.impact || 0) - dt)
  for (const o of w.shot) {
    const arm = arms[o.key]
    o.age += dt
    o.x += o.dx * arm.speed * dt
    o.z += o.dz * arm.speed * dt
    const f = o.age / o.flight
    o.y = 1.44 + f * (1 - f) * 4.2 - f * 0.88
    const hit = ships.find(
      (b) => b.hp && b.id !== o.owner && dist(o, b) < 13 && o.y < 2.52 && hullContact(b, o, 0.27),
    )
    if (hit) {
      damageShip(g, hit, arm.damage, o.owner === 'you')
      if (o.key === 'chain' || o.key === 'hook') {
        hit.reload += 3
        hit.snared = s.time + 3
      }
    } else if (
      o.owner !== 'you' &&
      s.port < 0 &&
      dist(o, s) < (s.skiff ? 1.85 : hullOf(s).beam + 0.3) &&
      o.y < 2.52
    ) {
      if (o.key === 'chain' || o.key === 'hook') w.snared = 3
      damagePlayer(g, Math.round(arm.damage * 0.55), 'Lost the ship under fire')
    } else if (o.y > 0) continue
    spray(s, o.x, o.z)
    o.done = true
  }
  if (w.shot.length) w.shot = w.shot.filter((o) => !o.done)
}
