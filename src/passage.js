import { occupied } from './hold.js'
import { wreck, die } from './survival.js'
import { at } from './trade.js'
import { allPorts as ports } from './coasts.js'
import { hands } from './company.js'
import { squall, windAngle, windForce, gustFront, surfing, bearing, clamp, dist, wrap } from './world.js'
import { weather } from './squalls.js'
import { orderOn, orders, say } from './orders.js'

// Pilot runs have a departure course and a landfall course. The lighter
// transfers the ship between the two coast charts.
export const cargoes = ['Pearl accounts', 'Bales of printed cloth', 'Indigo cakes']
export const dyes = [
  ['Madder', '#a22b21', '#ffe4bc', '#206053'],
  ['Areca', '#174545', '#ebad6b', '#a4381e'],
  ['Lac', '#ffb394', '#8c2840', '#f3b968'],
  ['Charcoal', '#e2dabe', '#363134', '#c15331'],
]
export const fittings = {
  sail: ['Lateen sail', 55, 'More speed under sail'],
  helm: ['Long tiller', 38, 'Tighter turns and quicker response'],
  tank: ['Water jars', 46, 'Carry 50% more water'],
  net: ['Stern net', 36, 'Bring in fish while reefed'],
  ribs: ['Hull braces', 62, 'Halve storm damage and mount a longer-range bow chaser'],
}
export function manifest(s) {
  s.ship ??= {
    food: 100,
    water: 100,
    hull: 100,
    from: Math.max(0, s.port),
    day: 0,
    mode: 0,
    gear: {},
    dye: 0,
    burgee: 0,
    losses: 0,
    runs: 0,
    best: {},
    courts: [],
    chain: 0,
    log: [],
  }
  return s.ship
}
export const capacity = (h) => (h.gear.tank ? 150 : 100)
export const stock = (h) => {
  h.food = 100
  h.water = capacity(h)
  h.hull = 100
}
export const trims = ['Full', 'Reefed', 'Press']
export function course(i, long) {
  const to = (i + 1) % 3
  const out = long
    ? [
        [9, 42],
        [-10, 71],
        [14, 102],
        [-9, 126],
        [0, 161],
      ]
    : [
        [8, 46],
        [-10, 78],
        [0, 116],
      ]
  const arrival = long
    ? [
        [-11, 111],
        [10, 87],
        [-7, 63],
        [5, 40],
      ]
    : [
        [-8, 75],
        [6, 49],
      ]
  return [...out.map((p) => at(i, ...p)), ...arrival.map((p) => at(to, ...p))]
}
export function order(i, long) {
  const points = course(i, long),
    to = (i + 1) % 3
  let length = 0,
    p = ports[i].dock
  for (const [j, next] of [...points, ports[to].dock].entries()) {
    if (j === Math.ceil(points.length / 2)) p = at(to, 0, long ? 142 : 104)
    length += dist(p, next)
    p = next
  }
  return {
    to,
    points,
    from: i,
    long,
    limit: Math.round(length / 9.2 + 5),
    pay: long ? 114 : 44,
    leg: 0,
    time: 0,
    bonus: 0,
    streak: 0,
    choice: false,
  }
}
export function refit(s, key) {
  const h = manifest(s),
    part = fittings[key]
  if (s.openVoyage && ['sail', 'helm', 'tank'].includes(key)) return false
  if (s.port < 0 || !part || s.coins < part[1] || (key === 'sail' ? s.upgrade >= 2 : h.gear[key]))
    return false
  s.coins -= part[1]
  if (key === 'sail') s.upgrade++
  else h.gear[key] = true
  if (key === 'tank') h.water += 50
  return true
}
export function log(h, msg) {
  h.log.unshift(msg)
  h.log.length = Math.min(h.log.length, 5)
}
export function startCharter(g, long) {
  const s = g.s,
    h = manifest(s)
  if (s.port < 0 || s.room || h.run || s.trial || g.motion || g.reel) return
  h.run = order(s.port, long)
  h.chain = 0
  const p = ports[s.port]
  s.moor = null
  Object.assign(s, { x: p.x, z: p.z + p.sign * (p.r + 1), y: 1.24 })
  g.local = null
  g.act()
  s.yaw = s.heading = bearing(s, h.run.points[0])
  g.emit('save')
}
export function reachPort(g, i) {
  const s = g.s,
    h = s.ship,
    r = h.run
  h.mode = 0
  if (s.goal?.startsWith('job') && s.goal !== 'job' + i) s.goal = 'auto'
  if (!r || i !== r.to || r.leg !== r.points.length) return
  const early = r.time <= r.limit ? 25 : 0
  const pay = r.pay + r.bonus + early
  s.coins += pay
  s.earned += pay
  h.runs++
  const key = r.to + '-' + Number(r.long)
  const record = !h.best[key] || h.best[key] > r.time
  if (record) h.best[key] = r.time
  h.receipt = { pay, early, record, ...r }
  log(h, ports[i].name + ' · ' + r.time.toFixed(1) + ' s · +' + pay + ' silver')
  h.run = null
  s.goal = 'market'
  g.emit('silver')
}
// The moving mark follows the dominant swell used by the water shader.
export function swell(s) {
  return (1 + Math.cos((s.x * 0.8 + s.z * 0.6) * 0.69 - s.time * 1.68 - Math.PI * 0.5)) * 0.5
}
export function changeTrim(g) {
  const h = g.s.ship
  h.mode = (h.mode + 1) % 3
  g.emit('cloth')
  g.notice(
    ['Full sail · cruising', 'Reefed · catch rain in a squall', 'Press on · more speed, more thirst'][h.mode],
  )
}
// The weight of a squall's wind in the sail, as a share of what she can
// stand. A gust on the beam heels a ship. Before the wind or head to it there
// is little to lay her over. A reefed sail is safe, a pressed one is not, and
// a sheet let fly spills the wind. Gusts come in puffs.
export function heelLoad(g, a, rain, front, reef, press) {
  const s = g.s,
    t = s.ship.trade
  if (reef) return 0
  const puff = 0.86 + 0.28 * (0.5 + 0.5 * Math.sin(s.time * 1.9 + 2.2 * Math.sin(s.time * 0.57)))
  const beam = clamp((Math.abs(Math.sin(a)) - 0.42) / 0.48, 0, 1)
  return (
    Math.max(front, 0.5 * rain) *
    puff *
    beam *
    (press ? 1.5 : 1) *
    (g.eased ? 0.15 : 1) *
    (s.openVoyage && t?.rig === 'spread' ? 1.12 : s.openVoyage && t?.rig === 'handy' ? 0.9 : 1) *
    (orderOn(g, 'topman') ? 0.78 : 1)
  )
}
// Past this share of the load she keeps going over.
export const STIFF = 0.42
function heeling(g, dt, a, rain, front, reef, press, ease) {
  // A tap of Space is still the old gust. Held, it lets the sheet fly.
  g.easeHeld = ease ? (g.easeHeld || 0) + dt : 0
  g.eased = g.easeHeld > 0.16
  // A sail with its sheet flying shakes.
  g.luff = ((g.luff || 0) + dt * (g.eased ? 5.5 : 0)) % 1000
  const load = (g.load = heelLoad(g, a, rain, front, reef, press))
  g.lean = clamp((g.lean || 0) + dt * (load > STIFF ? (load - STIFF) * 0.5 : g.eased ? -1.4 : -0.55), 0, 1)
  g.leanSide = g.lean > 0.02 ? Math.sign(Math.sin(a)) || 1 : 0
  if (g.lean >= 1) {
    g.over = { t: 0, side: g.leanSide || 1 }
    g.emit('capsize')
    g.notice('She is going over')
  }
}
// Overset: her keel comes up and the ship is lost. The crew take to the water.
function goingOver(g, dt) {
  const s = g.s,
    o = g.over
  o.t += dt
  g.speed *= Math.exp(-dt * 3.2)
  g.boost = g.rudder = 0
  s.x += Math.sin(s.heading) * g.speed * dt
  s.z -= Math.cos(s.heading) * g.speed * dt
  const f = Math.min(1, o.t / 1.5)
  g.heel = o.side * (0.86 + 0.8 * f * f * (3 - 2 * f))
  if (o.t < 1.5) return
  g.over = null
  g.lean = g.load = 0
  g.eased = false
  wreck(g, 'Capsized in the squall', undefined, { capsized: o.side })
}
// What the squall does to the ship as it arrives and while it lasts.
function squallWatch(g, dt, a, rain, front, reef, press) {
  const s = g.s,
    h = s.ship,
    air = weather(s),
    id = air.cell?.id
  const w = (g.squall ??= { id: null, ride: 0, mark: 0, wet: false, lull: false, full: false })
  if (id !== w.id)
    Object.assign(w, {
      id,
      ride: 0,
      mark: 0,
      wet: false,
      lull: false,
      hit: false,
      down: false,
      cry: false,
      full: false,
    })
  if (!id) return
  // The first puff is a warning. A second or so later the weight of the gust
  // arrives. If it takes a ship on the beam under sail it lays her over, and
  // she goes on over unless the sheet is let fly, the helm put up or sail
  // taken in.
  if (!w.hit && front > 0.3 && rain < 0.5) {
    w.hit = true
    g.emit('frontHit', 0.5)
  }
  if (!w.down && g.lean > 0.42) {
    w.down = true
    g.speed *= press ? 0.7 : 0.82
    g.knock = 1
    g.emit('laidOver', press ? 1 : 0.7)
    say(g, 'pilot', 'Laid over by the gust · ease the sheet or bear away')
  }
  if (!w.cry && g.lean > 0.74) {
    w.cry = true
    g.emit('laidOver', 1)
    say(g, 'topman', 'She is going over · let fly the sheet')
  }
  if (w.cry && g.lean < 0.3) w.cry = false
  g.knock = Math.max(0, (g.knock || 0) - dt * 1.4)
  if (surfing(s) && g.speed > 6) {
    w.ride += dt
    const whole = Math.floor(w.ride)
    if (whole >= 3 && whole > w.mark && whole % 3 === 0) {
      w.mark = whole
      if (h.run && (h.run.front || 0) < 12) {
        h.run.front = (h.run.front || 0) + 3
        h.run.bonus += 3
      }
      g.notice('Running before the squall · ' + whole + ' s')
    }
  }
  if (rain > 0.3 && !w.wet) {
    w.wet = true
    g.emit('rainOn')
    if (!reef)
      say(
        g,
        press ? 'carpenter' : 'purser',
        press ? 'In the rain · she is straining under this sail' : 'In the rain · reef to fill the jars',
      )
  }
  if (reef && rain > 0.24 && !w.full && h.water >= capacity(h) - 0.01) {
    w.full = true
    say(g, 'purser', 'Jars full')
  }
  if (air.lull > 0.5 && !w.lull && rain < 0.1) {
    w.lull = true
    say(g, 'pilot', 'In its lee · light airs until the wind fills in')
  }
}
export function sailing(g, dt, x, z, ease = false) {
  if (g.over) {
    goingOver(g, dt)
    return false
  }
  const s = g.s,
    h = s.ship,
    r = h.run,
    rain = squall(s),
    front = gustFront(s),
    force = windForce(s)
  const reef = h.mode === 1,
    press = h.mode === 2
  const usage = r ? 1 : 0.105
  orders(g, dt)
  h.day += dt / (r ? 60 : 165)
  if (h.chain && s.time - h.lastRide > 7) h.chain = 0
  if (r) r.time += dt
  const t = h.trade
  const load = s.openVoyage && !r ? occupied(s) - (t.approach?.off?.length || 0) : 0,
    wide = s.openVoyage && t.rig === 'spread',
    handy = s.openVoyage && t.rig === 'handy'
  const turn =
    (((wide ? 0.83 : 1) * (handy ? 1.05 : 1) * (t?.hullType === 'trader' ? 0.82 : 1)) / (1 + 0.044 * load)) *
    (h.gear.helm ? 2.39 : 1.96) *
    (1 + 0.18 * hands(s, 'pilot')) *
    (orderOn(g, 'pilot') ? 1.25 : 1) *
    (reef ? 1.22 : press ? 0.81 : 1)
  g.rudder = ((g.rudder || 0) - x * turn) * Math.exp(-dt * (h.gear.helm ? 19 : 12)) + x * turn
  s.heading += g.rudder * dt
  const a = wrap(windAngle(s) - s.heading)
  // With the prevailing breeze alone the force is 1 and this is the old rule.
  // A gust front adds drive with the wind abaft the beam and takes it away
  // from a ship heading into it. The lee of a squall has little to give.
  const wind =
    0.72 +
    0.26 * Math.min(force, 1) +
    Math.cos(a) * (0.265 * force ** 0.8 + 0.18 * rain) +
    0.14 * Math.sin(a) ** 2 * Math.min(force, 1.5)
  const shortHanded =
    h.trade?.approach?.racing && h.trade.approach.risk === 1 && h.trade.approach.elapsed < 22
  const pace =
    (((shortHanded ? 0.84 : 1) *
      (10 + s.upgrade * 1.5) *
      (1 + 0.09 * hands(s, 'topman')) *
      (orderOn(g, 'topman') ? 1.1 : 1) *
      (orderOn(g, 'gunner') ? 0.94 : 1) *
      (handy ? 0.91 : 1) *
      (t?.deck === 'tow' ? 0.92 : 1) *
      (t?.furniture === 'gun' ? 0.94 : 1)) /
      (1 + 0.045 * load)) *
    wind *
    (reef ? 0.62 : press ? 1.31 : 1) *
    // A ship laid over loses way, and so does one with her sheet flying.
    (1 - 0.4 * (g.lean || 0)) *
    (g.eased ? 0.5 : 1) *
    (h.hull < 30 ? 0.72 : 1)
  const v =
    (z < 0 ? z * 4 : z * pace * (s.waters?.snared > 0 ? 0.46 : 1)) +
    (g.boost && !g.eased ? (reef ? 4 : 9) : 0)
  g.speed += (v - g.speed) * (1 - Math.exp((-dt * (z > 0 ? 2.6 : handy ? 7.2 : 4.25)) / (1 + 0.14 * load)))
  const drift =
    (wide ? 2.1 : 1) *
    clamp(g.speed / 10, 0, 1) *
    Math.sin(a) *
    (0.38 * Math.min(force, 1.6) + rain * 0.87 + front * 0.4) *
    (reef ? 0.3 : g.eased ? 0.45 : 1) *
    (orderOn(g, 'pilot') ? 0.5 : 1)
  heeling(g, dt, a, rain, front, reef, press, ease)
  if (g.over) return false
  squallWatch(g, dt, a, rain, front, reef, press)
  s.x += (Math.sin(s.heading) * g.speed + Math.cos(s.heading) * drift) * dt
  s.z += (-Math.cos(s.heading) * g.speed + Math.sin(s.heading) * drift) * dt
  g.heel = clamp(drift * 0.13 - g.rudder * 0.048, -0.24, 0.24) + (g.leanSide || 0) * g.lean * 0.62
  h.food = clamp(
    h.food + dt * (reef && h.gear.net && g.speed > 2 ? 2.7 : -1.14 * usage * (orderOn(g, 'cook') ? 0.5 : 1)),
    0,
    100,
  )
  h.water = clamp(
    h.water +
      dt *
        (reef && rain > 0.24
          ? 6.6 * rain
          : (press ? -3.15 : reef ? -1.14 : -1.68) * usage * (orderOn(g, 'purser') ? 0.5 : 1)),
    0,
    capacity(h),
  )
  // The carpenter's party can stop leaks while the ship is not being driven.
  if (orderOn(g, 'carpenter') && !press && h.hull < 80) h.hull = Math.min(80, h.hull + dt * (reef ? 1.3 : 1))
  h.hull = Math.max(
    0,
    h.hull -
      dt *
        (t?.hullType === 'coaster' ? 1.45 : 1) *
        (r ? 1 : 0.19) *
        // Rain squalls strain any ship carrying sail. A pressed ship is also
        // strained by the dry front ahead of the rain.
        (reef ? 0 : press ? 6.7 * Math.max(rain, 0.4 * front) : 1.7 * rain) *
        (g.eased ? 0.35 : 1) *
        (h.gear.ribs ? 0.5 : 1),
  )
  for (const key of ['water', 'food', 'hull']) {
    if (h[key] <= 0) {
      const cause = {
        food: 'The last rice ran out.',
        water: 'The drinking jars ran dry.',
        hull: 'The hull broke apart.',
      }[key]
      // The timed pilot course keeps its dockside retry for a failed launch.
      if (!r || r.time > 1) {
        if (key === 'hull') wreck(g, 'Hull breached')
        else die(g, cause)
        return false
      }
      const loss = Math.ceil(s.coins * 0.22)
      s.coins -= loss
      h.losses++
      if (h.trade) {
        h.trade.approach = h.trade.crossing = h.trade.lock = h.trade.stop = null
        h.trade.declined = false
      }
      h.loss = { cause, loss }
      log(h, 'Lost at sea · −' + loss + ' silver')
      h.mode = 0
      h.run = null
      h.chain = 0
      stock(h)
      const p = ports[h.from]
      Object.assign(s, {
        port: h.from,
        x: p.x,
        z: p.z + p.sign * (p.r + 1),
        y: 1.24,
        yaw: p.sign > 0 ? 0 : Math.PI,
        goal: 'auto',
        moor: null,
      })
      s.foreignSea = null
      if (s.port >= 3) Object.assign(s, { x: 0, z: -15, y: 1.36, goal: 'market' })
      s.heading = s.yaw
      g.speed = g.boost = g.cool = g.rudder = g.heel = 0
      g.emit('travel', p.name)
      g.emit('save')
      g.emit('loss')
      return false
    }
    if (h[key] < 18 && !h.warning) {
      say(
        g,
        { food: 'cook', water: 'purser', hull: 'carpenter' }[key],
        'Low ' + key + ' · reef sail or find land',
      )
      h.warning = 6
    }
  }
  h.warning = Math.max(0, (h.warning || 0) - dt)
  return true
}
export function checkMark(g) {
  const s = g.s,
    h = s.ship,
    r = h.run
  if (!r || r.leg >= r.points.length) return
  const p = r.points[r.leg],
    d = dist(s, p)
  if (d > 6.2) return
  const clean =
    d < 2.6 ||
    (Math.abs(Math.sin(bearing(s, p) - s.heading)) * d < 2.4 && Math.cos(bearing(s, p) - s.heading) > 0)
  if (d > (clean ? 3.8 : 6.2)) return
  r.leg++
  r.streak = clean ? Math.min(4, r.streak + 1) : 0
  r.bonus += r.streak * 2
  if (clean) {
    g.cool = 0
    g.boost = Math.max(g.boost, 0.65)
  }
  g.emit('pluck', r.leg % 5)
  if (!r.choice && r.leg === Math.ceil(r.points.length / 2)) {
    r.choice = true
    g.emit('rendezvous')
  } else
    g.notice(
      r.leg === r.points.length
        ? 'Last flag · land at ' + ports[r.to].name
        : clean
          ? 'Clean line ×' + r.streak + ' · +' + r.streak * 2 + ' silver'
          : 'Flag passed · streak broken',
    )
  g.emit('save')
}
export function takeTender(s, option) {
  const h = s.ship,
    r = h.run
  if (!r || r.choice !== true) return
  if (option === 'stock') {
    h.food = 100
    h.water = capacity(h)
    r.time += 5
  } else if (option === 'patch') {
    h.hull = 100
    h.water = Math.min(capacity(h), h.water + 25)
  } else if (option === 'chest') {
    r.bonus += 36
    h.food = Math.max(1, h.food - 20)
    h.water = Math.max(1, h.water - 20)
  } else return
  r.choice = option
  Object.assign(s, at(r.to, 0, r.long ? 142 : 104))
  s.yaw = s.heading = bearing(s, r.points[r.leg])
  h.day += 7
}
