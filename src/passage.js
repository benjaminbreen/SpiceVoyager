import { hullWear } from './skills.js'
import { recovered, rocked } from './aground.js'
import { occupied } from './hold.js'
import { wreck, die } from './survival.js'
import { hands } from './company.js'
import { takeStores, quayDay, suppliedFee } from './daily.js'
import { navigation, station } from './trade.js'
import { bearing, squall, windAngle, windForce, gustFront, surfing, clamp, wrap } from './world.js'
import { weather } from './squalls.js'
import { orderOn, orders, say } from './orders.js'
import { crestOf } from './tide.js'

export const dyes = [
  ['Madder', '#a22b21', '#ffe4bc', '#206053'],
  ['Areca', '#174545', '#ebad6b', '#a4381e'],
  ['Lac', '#ffb394', '#8c2840', '#f3b968'],
  ['Charcoal', '#e2dabe', '#363134', '#c15331'],
]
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
// A yard fills the jars and the food chest and mends the hull for one price.
export const YARD_FEE = 12
export const shortStores = (s) => s.ship.food < 100 || s.ship.water < capacity(s.ship)
export const yardFee = (s) => (shortStores(s) && quayDay(s)?.provisions ? suppliedFee : YARD_FEE)
export const basketFee = 2
export function buyBasket(s) {
  if (!station(s) || !shortStores(s) || s.coins < basketFee || !takeStores(s)) return false
  s.coins -= basketFee
  s.ship.food = Math.min(100, s.ship.food + 28)
  s.ship.water = Math.min(capacity(s.ship), s.ship.water + 18)
  return true
}
export function victual(s) {
  const fee = yardFee(s)
  if (s.port < 0 || s.coins < fee) return false
  if (fee < YARD_FEE) takeStores(s)
  s.coins -= fee
  stock(s.ship)
  return true
}
// What the ship herself is good for, before wind, trim and orders. The ship
// page shows these same figures.
export function handling(s, load = occupied(s)) {
  const { trade: t = {}, gear } = s.ship,
    wide = t.rig === 'spread',
    handy = t.rig === 'handy'
  return {
    speed:
      ((11.8 + s.upgrade * 1.6) *
        (1 + 0.09 * hands(s, 'topman')) *
        (handy ? 0.92 : 1) *
        (t.deck === 'tow' ? 0.93 : 1) *
        (t.furniture === 'gun' ? 0.95 : 1)) /
      (1 + 0.038 * load),
    turn:
      (((wide ? 0.85 : 1) * (handy ? 1.08 : 1) * (t.hullType === 'trader' ? 0.84 : 1)) / (1 + 0.036 * load)) *
      (gear.helm ? 2.62 : 2.22) *
      (1 + 0.18 * hands(s, 'pilot')),
    // How fast heavy weather wears the hull.
    strain: (t.hullType === 'coaster' ? 1.45 : 1) * (gear.ribs ? 0.5 : 1) * hullWear(s),
  }
}
export function log(h, msg) {
  h.log.unshift(msg)
  h.log.length = Math.min(h.log.length, 5)
}
export function reachPort(g, i) {
  g.s.ship.mode = 0
}
// The moving mark follows the dominant swell used by the water shader.
export function swell(s) {
  return (1 + Math.sin(crestOf(3, s.x, s.z, s.time))) * 0.5
}
export function changeTrim(g, to = (g.s.ship.mode + 1) % 3) {
  const h = g.s.ship
  h.mode = to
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
    (t?.rig === 'spread' ? 1.12 : t?.rig === 'handy' ? 0.9 : 1) *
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
  g.lean = clamp((g.lean || 0) + dt * (load > STIFF ? (load - STIFF) * 0.5 : g.eased ? -1.75 : -0.68), 0, 1)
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
  const gale = weather(s).gale > 0.5
  wreck(g, 'Capsized in the ' + (gale ? 'gale' : 'squall'), undefined, { capsized: o.side, gale })
}
// What the squall does to the ship as it arrives and while it lasts.
function squallWatch(g, dt, a, rain, front, reef, press) {
  const s = g.s,
    h = s.ship,
    air = weather(s),
    // A gale lays her over too, with no cloud to blame.
    id = air.cell?.id ?? (air.gale > 0.3 ? 'gale' : null)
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
    if (whole >= 2 && whole > w.mark && whole % 2 === 0) {
      w.mark = whole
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
// With a course set the crew take the ship out of the harbour. A hand on the
// helm takes her back. g.helm: 0 on boarding, then 'crew' or 'player'.
export const crewSteer = (g) =>
  !!g.s.course &&
  g.s.goal === 'outward' &&
  g.helm !== 'player' &&
  !g.s.ship.trade.surf &&
  !g.s.ship.trade.approach
// What the keys do in open sailing, for the line at the foot of the screen.
export const helmHint = (g, touch) =>
  '<span>' +
  (crewSteer(g)
    ? touch
      ? 'Stick · take the helm'
      : '<kbd>W</kbd> Take the helm'
    : touch
      ? 'Stick up · Look to line up · Gust for speed'
      : '<kbd>W</kbd> Sail · <kbd>Q</kbd> Align · <kbd>Space</kbd> Gust') +
  '</span>'
function steerCourse(g, x, z) {
  if (!crewSteer(g)) return [x, z]
  // A key still held from the walk aboard is not a hand on the helm.
  if (!x && !z) g.helm = 'crew'
  else if (g.helm) {
    g.helm = 'player'
    return [x, z]
  }
  // They reef for a squall or a gale, and shake the reef out when it has passed.
  const s = g.s,
    { gale } = weather(s),
    blow = Math.max(squall(s), gustFront(s), gale)
  if (blow > 0.15 && s.ship.mode !== 1) {
    s.ship.mode = 1
    g.reefed = true
    g.notice((gale > 0.15 ? 'Gale' : 'Squall') + ' · the crew reef the sail')
  } else if (g.reefed && blow < 0.03) {
    s.ship.mode = 0
    g.reefed = false
  }
  const a = wrap(bearing(s, navigation(s)) - s.heading)
  return [clamp(a * 4.1, -1, 1), Math.abs(a) < 0.58 ? 1 : 0]
}
export function sailing(g, dt, x, z, ease = false) {
  if (g.over) {
    goingOver(g, dt)
    return false
  }
  ;[x, z] = steerCourse(g, x, z)
  z *= recovered(g)
  const s = g.s,
    h = s.ship,
    air = weather(s),
    rain = squall(s),
    front = gustFront(s),
    force = windForce(s)
  const reef = h.mode === 1,
    press = h.mode === 2
  const usage = 0.105
  orders(g, dt)
  h.day += dt / 165
  if (h.chain && s.time - h.lastRide > 8.5) h.chain = 0
  const t = h.trade
  const load = occupied(s) - (t.approach?.off?.length || 0),
    wide = t.rig === 'spread',
    handy = t.rig === 'handy'
  const ship = handling(s, load)
  const turn = ship.turn * (orderOn(g, 'pilot') ? 1.25 : 1) * (reef ? 1.22 : press ? 0.85 : 1)
  g.rudder = ((g.rudder || 0) - x * turn) * Math.exp(-dt * (h.gear.helm ? 22 : 16)) + x * turn
  s.heading += g.rudder * dt
  const a = wrap(windAngle(s) - s.heading)
  // With the prevailing breeze alone the force is 1 and this is the old rule.
  // A gust front adds drive with the wind abaft the beam and takes it away
  // from a ship heading into it. The lee of a squall has little to give.
  const wind =
    0.8 +
    0.22 * Math.min(force, 1) +
    Math.cos(a) * (0.24 * force ** 0.8 + 0.18 * rain) +
    0.14 * Math.sin(a) ** 2 * Math.min(force, 1.5)
  const shortHanded =
    h.trade?.approach?.racing && h.trade.approach.risk === 1 && h.trade.approach.elapsed < 22
  const pace =
    ship.speed *
    (shortHanded ? 0.84 : 1) *
    (orderOn(g, 'topman') ? 1.1 : 1) *
    (orderOn(g, 'gunner') ? 0.94 : 1) *
    wind *
    (reef ? 0.65 : press ? 1.32 : 1) *
    // A ship laid over loses way, and so does one with her sheet flying.
    (1 - 0.35 * (g.lean || 0)) *
    (g.eased ? 0.55 : 1) *
    (h.hull < 30 ? 0.75 : 1)
  const chainBoost = h.chain >= 2 ? 1 + 0.045 * Math.min(8, h.chain) : 1
  const v =
    (z < 0 ? z * 4.5 : z * pace * (s.waters?.snared > 0 ? 0.46 : 1)) +
    (g.boost && !g.eased ? (reef ? 5 : 11) * chainBoost : 0)
  g.speed += (v - g.speed) * (1 - Math.exp((-dt * (z > 0 ? 3.6 : handy ? 7.8 : 4.8)) / (1 + 0.12 * load)))
  const drift =
    (wide ? 1.9 : 1) *
    clamp(g.speed / 10, 0, 1) *
    Math.sin(a) *
    (0.26 * Math.min(force, 1.6) + rain * 0.72 + front * 0.35) *
    (reef ? 0.3 : g.eased ? 0.45 : 1) *
    (orderOn(g, 'pilot') ? 0.5 : 1)
  // A gale leans on her steadily, with less weight than the front of a squall.
  heeling(g, dt, a, rain, Math.max(front, 0.54 * air.gale), reef, press, ease)
  if (g.over) return false
  squallWatch(g, dt, a, rain, front, reef, press)
  s.x += (Math.sin(s.heading) * g.speed + Math.cos(s.heading) * drift) * dt
  s.z += (-Math.cos(s.heading) * g.speed + Math.sin(s.heading) * drift) * dt
  g.heel = clamp(drift * 0.13 - g.rudder * 0.048, -0.24, 0.24) + (g.leanSide || 0) * g.lean * 0.62 + rocked(g)
  h.food = clamp(
    h.food + dt * (reef && h.gear.net && g.speed > 2 ? 2.7 : -1.14 * usage * (orderOn(g, 'cook') ? 0.5 : 1)),
    0,
    100,
  )
  // A reefed sail makes a catchment. Drizzle fills the jars slowly.
  const fall = rain > 0.24 ? rain : 0.3 * air.drizzle
  h.water = clamp(
    h.water +
      dt *
        (reef && fall > 0.05
          ? 6.6 * fall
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
        ship.strain *
        0.19 *
        // Rain squalls and gales strain any ship carrying sail. A pressed ship
        // is also strained by the dry front ahead of the rain.
        (reef
          ? 0
          : press
            ? 6.2 * Math.max(rain, 0.4 * front, 0.4 * air.gale)
            : 1.2 * Math.max(rain, 0.5 * air.gale)) *
        (g.eased ? 0.35 : 1),
  )
  for (const key of ['water', 'food', 'hull']) {
    if (h[key] <= 0) {
      const cause = {
        food: 'The last rice ran out.',
        water: 'The drinking jars ran dry.',
        hull: 'The hull broke apart.',
      }[key]
      if (key === 'hull') wreck(g, 'Hull breached')
      else die(g, cause)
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
