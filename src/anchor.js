// Anchoring away from a port's own landing, and going ashore in the ship's boat.
// Nobody watches an open shore, so a cargo can be landed there without the
// customs seeing it. Nobody shelters it either. With the wind blowing on to the
// shore the anchor may drag and put her aground. Thomas Bowrey ran into the
// Ennore River to be safe from the monsoon. On 4 October 1687 a storm drove the
// same ship ashore at Fort St George and broke her up (Countries round the Bay of
// Bengal, introduction). Landing goods by boat to escape the customs is unchecked.
import { blow } from './aground.js'
import { landed as finishPassage, dutiable, offshore, reefs, outposts } from './trade.js'
import { allPorts, regionOf } from './coasts.js'
import { advanceStores } from './commerce.js'
import { beachAt, moored, transfer, waterline } from './smallboats.js'
import { berth, hullOf } from './hulls.js'
import { crewSteer, reachPort } from './passage.js'
import { landUnseen, attempted } from './customs.js'
import { callWatch } from './watch.js'
import { officerOf } from './cast.js'
import { wetBale } from './landfall.js'
import { portPlan } from './portPlan.js'
import { weather } from './squalls.js'
import { bearing, clamp, dist, walkable, wrap } from './world.js'

const { sin, cos, max, min, hypot, round, exp, PI } = Math
const onRock = (i, x, z) => reefs[i].some((q) => hypot(x - q.x, z - q.z) < q.r + 1.2)

// Where the ship lies while the player is out of her, and which way she points.
export function lying(s, i = regionOf(s)) {
  const m = s.moor
  if (m) return { x: m.x, z: m.z, yaw: m.yaw }
  const { dock, sign } = allPorts[i]
  return { x: dock.x + berth(s, i), z: i < 3 ? dock.z : i === 8 ? -36 : -27.2, yaw: sign < 0 ? PI : 0 }
}
// How near a point is to her side. Inside 1 it is within the hull.
export function besideShip(s, i, x, z, room = 0) {
  const q = lying(s, i),
    side = (x - q.x) * cos(q.yaw) - (z - q.z) * sin(q.yaw),
    fore = (x - q.x) * sin(q.yaw) + (z - q.z) * cos(q.yaw),
    h = hullOf(s)
  return hypot(side / (h.beam + room), fore / (h.length * 0.45 + room))
}

// ── Letting go the anchor ──
let last = null
// A beach the boat can reach from here, or nothing. She lies near enough to row
// in, and far enough out to swing without touching.
const NEAR = 12,
  FAR = 27
export function anchorage(s) {
  if (s.port >= 0 || s.skiff || s.wild || s.life?.wreck) return null
  const i = regionOf(s),
    t = s.ship.trade,
    a = t.approach
  if (t.crossing || t.surf || (a?.cut != null && !a.past)) return null
  const deep = -waterline(i, s.x, s.z)
  if (deep > FAR || deep < NEAR || onRock(i, s.x, s.z) || offshore(s)) return null
  const x = round(s.x),
    z = round(s.z)
  if (last?.i === i && last.x === x && last.z === z) return last.found
  const boats = moored(s, i),
    // A straight row in that passes clear of the boats lying off the beach.
    clear = (q) =>
      boats.every((b) => {
        const u = clamp(((b.x - x) * (q.x - x) + (b.z - z) * (q.z - z)) / dist(q, { x, z }) ** 2, 0, 1)
        return hypot(x + u * (q.x - x) - b.x, z + u * (q.z - z) - b.z) > 2.6
      })
  let found = null
  // Room to swing.
  if (boats.some((b) => dist(s, b) < 7.5)) return null
  for (let r = NEAR; r < FAR + 12 && !found; r += 1.3)
    for (let j = 0; j < 24; j++) {
      const q = (j * PI) / 12,
        beach = beachAt(i, x + r * sin(q), z - r * cos(q))
      const near = max(0, r - 5.7)
      if (!beach || waterline(i, x + near * sin(q), z - near * cos(q)) > -1.4 || !clear(beach)) continue
      found = beach
      break
    }
  last = { i, x, z, found }
  return found
}
export function anchorAction(g) {
  const s = g.s
  if (crewSteer(g) || !anchorage(s)) return null
  const q = outposts[regionOf(s)].find((q) => dist(s, q) < 87)
  return [q ? 'Anchor off ' + q.name : 'Anchor here', 'anchor']
}
// The wind at a place, and how far she could drag before it put her aground.
export function exposure(s, i, x, z) {
  const { force, angle } = weather({ ...s, x, z })
  let lee = 0
  while (lee < 80 && !aground(i, x + lee * sin(angle), z - lee * cos(angle))) lee += 1.5
  return { force, angle, lee: lee < 80 ? lee : Infinity }
}
const aground = (i, x, z) => waterline(i, x, z) > -5 || onRock(i, x, z)
// The least wind that starts an anchor. An ordinary breeze is 1.
const STARTS = 1.3
export const holding = ({ force, lee }) => (lee === Infinity ? 'safe' : force > STARTS ? 'poor' : 'open')

// The ship's boat goes over the side nearest the beach. With `cargo` the hands
// bring the goods in after the player lands.
export function dropAnchor(g, cargo = false) {
  const s = g.s,
    i = regionOf(s),
    beach = anchorage(s)
  if (!beach) return false
  const m = (s.moor = { port: i, x: s.x, z: s.z, yaw: PI - s.heading, strain: 0 }),
    heading = bearing(s, beach),
    start = overside(s, i, heading)
  s.skiff = {
    ...shipsBoat(s, i),
    ...start,
    beach,
    home: beach,
    cargo,
  }
  Object.assign(s, { x: s.skiff.x, z: s.skiff.z, y: 0, heading, yaw: heading })
  transfer(g)
  const { force, lee } = exposure(s, i, m.x, m.z)
  g.notice(
    'At anchor · ' +
      {
        safe: 'the land shelters her',
        open: 'an open shore, watch the wind',
        poor: 'it blows hard on to this shore, be quick',
      }[holding({ force, lee })],
  )
  return true
}
// Clear water beside her, on the beach side if there is room.
function overside(s, i, heading) {
  const q = lying(s, i)
  for (let n = 0; n < 24; n++) {
    const a = heading + ((n % 2 ? -1 : 1) * Math.ceil(n / 2) * PI) / 12
    for (let r = 1; r < 9; r += 0.4) {
      const x = q.x + r * sin(a),
        z = q.z - r * cos(a)
      if (besideShip(s, i, x, z, 1) < 1) continue
      if (waterline(i, x, z) < -1.6 && !onRock(i, x, z)) return { x, z }
      break
    }
  }
  return { x: q.x, z: q.z }
}
function shipsBoat(s, i) {
  const type = hullOf(s).beam > 2.3 ? 'yawl' : 'canoe',
    hull = type === 'yawl' ? 40 : 34
  return {
    id: i + '-own',
    own: true,
    taken: true,
    port: i,
    type,
    flag: 0,
    arm: 'hook',
    skill: 'oarsmen',
    hull: s.moor.hull ?? hull,
    maxHull: hull,
    watch: null,
    remaining: 0,
    last: -3,
    streak: 0,
    brake: 0,
    elapsed: 0,
  }
}
// Back in the boat from the beach where she was left.
export function rowOut(g) {
  const s = g.s,
    b = s.moor.boat
  s.skiff = { ...shipsBoat(s, b.port), beach: b.beach, home: s.moor }
  Object.assign(s, {
    x: b.x,
    z: b.z,
    y: 0,
    port: -1,
    foreignSea: b.port >= 3 ? b.port : null,
    heading: b.heading,
    yaw: b.heading,
  })
  transfer(g)
}
export function climbAboard(g) {
  const s = g.s,
    m = s.moor,
    heading = wrap(PI - m.yaw)
  if (m.landed) {
    if (s.port >= 0) g.settleStreet?.()
    advanceStores(s)
    s.ship.from = m.port
    if (s.life.wreck) s.goal = s.life.wreck.goal
    s.life.wreck = null
    if (s.course || s.goal === 'returnPier') s.goal = s.course ? 'outward' : 'market'
  }
  Object.assign(s, {
    x: m.x,
    z: m.z,
    y: 0,
    port: -1,
    foreignSea: m.port >= 3 ? m.port : null,
    heading,
    yaw: heading,
    skiff: null,
    moor: null,
  })
  transfer(g)
  g.notice('Back aboard · anchor aweigh')
}
// The first time ashore on this call is the end of a passage, as it is at the town.
export function setFoot(g, i) {
  const s = g.s
  if (s.moor.landed) return
  s.moor.landed = true
  if (!s.visited.includes(i)) s.visited.push(i)
  g.emit('travel', allPorts[i].name)
  reachPort(g, i)
  if (s.ship.trade.approach) finishPassage(g)
}
// The boat is run up on a beach. The cargo follows if the hands were told to bring it.
export function boatAshore(g, beach, yaw) {
  const s = g.s,
    b = s.skiff,
    m = s.moor,
    i = b.port
  m.boat = {
    id: b.id,
    own: true,
    taken: true,
    port: i,
    type: b.type,
    x: s.x,
    z: s.z,
    beach,
    heading: yaw + PI,
  }
  m.beach = beach
  m.hull = b.hull
  m.linked = linked(i, beach)
  Object.assign(s, { ...beach, port: i, foreignSea: null, heading: yaw, yaw, skiff: null })
  transfer(g)
  setFoot(g, i)
  if (!b.cargo) return
  const fine = landUnseen(s, dutiable(s), beach)
  if (fine === 0) g.notice('The cargo is ashore, and nobody saw it · no duty on this call')
  else if (fine)
    callWatch(g, s, {
      fee: fine,
      loss: 1,
      seize: true,
      notice: officerOf(i).name + '’s men saw the boat · lose the watch or be fined ' + fine + ' silver',
    })
  g.emit('save')
}
export const cargoToLand = (s) => {
  const i = regionOf(s)
  if (!officerOf(i)?.duty || attempted(s, i) || !(dutiable(s, i) > 0)) return false
  // Goods put ashore on an island are no nearer the market.
  return linked(i, anchorage(s))
}
// Whether there is a way on foot from a beach to the town. The search tries the
// steps that lead towards the town first.
let walk = null
export function linked(i, from) {
  if (walk?.i === i && walk.from.x === from.x && walk.from.z === from.z) return walk.found
  const p = allPorts[i],
    to = i < 3 ? p.market : { x: 0, z: 9 },
    step = 2.5,
    free = i < 3 ? (x, z) => walkable(i, x, z, Infinity) : (x, z) => portPlan(i).free(x, z),
    away = (a, b) => hypot(from.x + a * step - to.x, from.z + b * step - to.z),
    seen = new Set([0]),
    near = [[0, 0]],
    far = []
  let found = false
  while (!found && (near.length || far.length)) {
    const [a, b] = near.pop() ?? far.pop(),
      d = away(a, b)
    if (d < 5) found = true
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // prettier-ignore
      const key = (a + u) * 4096 + b + v
      if (seen.has(key)) continue
      seen.add(key)
      if (free(from.x + (a + u) * step, from.z + (b + v) * step))
        (away(a + u, b + v) < d ? near : far).push([a + u, b + v])
    }
  }
  walk = { i, from: { x: from.x, z: from.z }, found }
  return found
}
// A save from before the ship kept a boat has her lying off a beach without one.
export function adoptBoat(s) {
  const { x, z, beach } = s.moor,
    i = s.port,
    a = bearing(beach, s.moor)
  let r = 1.5
  while (r < 9 && waterline(i, beach.x + r * sin(a), beach.z - r * cos(a)) > -1.4) r += 0.3
  s.moor = { port: i, x, z, beach, yaw: PI * 0.42, strain: 0, landed: true, linked: true }
  const { id, type } = shipsBoat(s, i)
  s.moor.boat = { id, own: true, taken: true, port: i, type, x: beach.x + r * sin(a), z: beach.z - r * cos(a), beach, heading: a } // prettier-ignore
}

// ── Lying at anchor ──
export const inDanger = (s) => !!(s.moor?.dragging || s.moor?.aground)
// At the town's landing the crew can be sent for, unless she is in trouble.
export function sendForShip(g) {
  const s = g.s
  if (inDanger(s) && exposure(s, s.port, s.moor.x, s.moor.z).force > 1.2)
    return g.notice('Nobody can bring her round in this wind · row out to her from the beach')
  s.moor = null
  s.ship.day += 0.08
  g.notice('The crew brought her round to the landing · two hours')
  g.emit('save')
}
// A ship at anchor rides head to wind. If it blows on to the shore hard enough
// the anchor comes home, slowly at first. Once aground she pounds. She is never
// lost while the player is away from her, but she may be left with little hull.
export function anchorTick(g, dt) {
  const s = g.s,
    m = s.moor,
    i = m?.port
  if (!m || (s.port !== i && s.skiff?.port !== i)) return
  if (!g.air || g.air.of !== m || s.time - g.air.at > 0.5 || s.time < g.air.at)
    g.air = { ...exposure(s, i, m.x, m.z), of: m, at: s.time }
  const { force, angle, lee } = g.air,
    blows = lee < Infinity && force > STARTS
  if (!m.aground) m.yaw += wrap(-angle - m.yaw) * (1 - exp(-dt * 0.3))
  m.strain = clamp(m.strain + dt * (blows ? min(0.06, (force - STARTS) * 0.09) : -0.06), 0, 1)
  const tell = (text) => {
    m.told = s.time
    g.notice(text)
    g.emit('ordnance', {
      arm: 'swivel',
      distance: min(12, dist(s, m) * 0.12),
      pan: sin(bearing(s, m) - s.yaw) * 0.7,
    })
  }
  if (!m.strain) m.warned = false
  if (blows && m.strain > 0.4 && !m.warned && !m.dragging) {
    m.warned = true
    g.notice('The wind is getting up · your ship is straining at her anchor')
  }
  if (!m.dragging && m.strain >= 1) {
    m.dragging = true
    tell('A gun from your ship · she is dragging her anchor, get back to her')
  } else if (m.dragging && (force < 1.2 || lee === Infinity)) {
    m.dragging = m.aground = false
    m.strain = 0.3
    g.notice(
      m.bilged
        ? 'The wind has dropped · your ship is afloat, and leaking'
        : 'The wind has dropped · the anchor holds',
    )
  }
  if (!m.dragging) return
  if (aground(i, m.x, m.z)) {
    m.aground = true
    m.pound = (m.pound ?? 0) - dt
    if (m.pound > 0) return
    m.pound = 6
    const kind = onRock(i, m.x, m.z) ? 'rock' : 'sand',
      hurt = blow(s, kind, 4 + 4.5 * force, false),
      left = max(6, s.ship.hull - hurt)
    if (left < s.ship.hull) {
      s.ship.hull = left
      const d = dist(s, m)
      if (d < 90)
        g.emit('aground', { kind, force: 0.7 / (1 + d * 0.06), pan: sin(bearing(s, m) - s.yaw) * 0.6 })
      g.notice(
        'Your ship is pounding on the ' + (kind === 'rock' ? 'rocks' : 'sand') + ' · hull ' + Math.ceil(left),
      )
    }
    if (left <= 6 && !m.bilged) {
      m.bilged = true
      g.notice('Your ship is hard aground and leaking' + (wetBale(s) ? ' · a bale is wet' : '') + ' · hull 6')
      g.emit('save')
    }
    return
  }
  const pace = (0.3 + 0.55 * max(0, force - 1.2)) * dt
  m.x += pace * sin(angle)
  m.z -= pace * cos(angle)
  if (s.time - m.told > 14 && s.time > m.told)
    tell('Your ship is still dragging · ' + round(lee) + ' paces from the ground')
}
