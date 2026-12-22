// How a port carries itself around you. The name you have earned sets how people
// greet you, who calls you over, and what they trust you with.
import { allPorts as ports, landHeight } from './coasts.js'
import { portPlan } from './portPlan.js'
import { postAt } from './habitat.js'
import { doors, walkable, dist, priest, tracks } from './world.js'
import { goodsForSale } from './trade.js'
import { priceAt } from './commerce.js'
import { entries, localKeys } from './gazetteer.js'
import { neighbour } from './neighbours.js'
import { passerby, appearance } from './appearance.js'
import { actors } from './factors.js'
import { stations } from './quay.js'
import { sightsIn } from './leads.js'
import { visit, regard, vouch, rankIn } from './goodname.js'
import { capacity } from './passage.js'
const { hypot, sin, cos, PI, floor, max, min, round, atan2 } = Math

const outdoors = (s) =>
  s.openVoyage && s.port >= 0 && !s.country && !s.room && !s.below && !s.trial && !s.skiff
const wrap = (a) => atan2(sin(a), cos(a))

// Greetings. Strangers look, acquaintances nod, friends wave. People you have
// wronged fold their arms and turn away until you make it good.
const styles = [['shun'], ['glance'], ['nod', 'glance'], ['wave', 'glance'], ['salaam', 'wave', 'glance']]
const reach = [7, 5, 6, 8.5, 10]
export function manner(g, id, x, z, yaw) {
  const s = g.s
  if (!outdoors(s)) return null
  const d = hypot(s.x - x, s.z - z)
  const party = g.party
  if (party && s.time < party.until && s.time > party.at + d * 0.06 && d < 17) return [{ name: 'cheer' }]
  if (d > 17) return null
  const r = visit(s)
  const rank = r.written ? max(3, rankIn(s, s.port)) : rankIn(s, s.port)
  const look = { name: 'glance', yaw: wrap(atan2(s.x - x, s.z - z) - yaw) }
  const met = ((g.met ??= new Map()), g.met.get(id)) ?? {}
  if (d > reach[rank]) {
    if (d > reach[rank] + 3) g.met.delete(id)
    return null
  }
  if (rank === 0) return [{ name: 'shun', yaw: look.yaw }]
  if (met.rank !== rank || met.port !== r.key) {
    met.rank = rank
    met.port = r.key
    met.at = s.time
  }
  g.met.set(id, met)
  const age = s.time - met.at,
    list = styles[rank]
  // One greeting each, then they go back to their work.
  const step = floor(age / 1.7)
  const now = list[min(step, list.length - 1)]
  return now === 'glance' ? (d < 5.5 ? [look] : null) : [{ name: now }, look]
}

// A clear spot near the market where a friend can stand and call.
const spots = new Map()
function openGround(i, x, z) {
  const p = ports[i]
  const free =
    i < 3
      ? (u, v) => walkable(i, u, v, 1.24) && landHeight(i, u, v) > 0.9 && dist({ x: u, z: v }, p) < p.r - 6
      : (u, v) => portPlan(i).free(u, v) && !postAt(i, false, u, v) && portPlan(i).distance(u, v) > 2
  for (const [a, b] of [
    [0, 0],
    [1.1, 0],
    [-1.1, 0],
    [0, 1.1],
    [0, -1.1],
  ])
    if (!free(x + a, z + b)) return false
  return true
}
export function callSpot(s) {
  const i = s.port,
    key = [i, s.ship.trade.legs, s.seed].join('.')
  if (spots.has(key)) return spots.get(key)
  const keep = [stations(s).clerk, stations(s).boat, stations(s).climb]
  const market = i < 3 ? ports[i].market : portPlan(i).stops[0]
  if (i < 3)
    keep.push(
      market,
      ports[i].tower,
      ports[i].dock,
      ...doors[i],
      ...(i === 1 ? [priest] : i === 2 ? tracks : []),
    )
  else keep.push(...portPlan(i).stops, ...portPlan(i).places)
  // In front of the stall, where you come out with your hands free. Try the
  // open side first and work round.
  const spin = (s.seed + i * 5 + s.ship.trade.legs * 3) % 5,
    front = i < 3 ? 0 : PI
  let spot = null
  for (const r of [9, 11.5, 14, 17, 21]) {
    for (let j = 0; j < 24 && !spot; j++) {
      const k = j < 5 ? (j + spin) % 5 : j,
        a = front + (((k + 1) >> 1) * (k % 2 ? 1 : -1) * PI) / 12,
        x = market.x + r * sin(a),
        z = market.z + r * cos(a)
      if (keep.some((q) => dist(q, { x, z }) < (q === market ? 6.4 : 5)) || !openGround(i, x, z)) continue
      spot = { x, z, y: i < 3 ? landHeight(i, x, z) : 1.36 }
    }
    if (spot) break
  }
  if (spots.size > 40) spots.clear()
  spots.set(key, spot)
  return spot
}

// Names in use along these coasts, so a passer-by has one when they call.
const names = [
  'Selvi Kannan Meena Murugan',
  'Ines Babu Lakshmi Domingos',
  'Zainab Juma Sakina Hamid',
  'Fatima Ali Zuhura Omar',
  'Mwana Said Halima Bakari',
  'Amat Yahya Khadija Salim',
  'Sheikha Nasser Maryam Khalfan',
  'Rahima Yusuf Ganga Jethi',
  'Valli Raman Kamala Mari',
  'Nyak Teuku Safiah Hasan',
  'Siti Awang Mei Ahmad',
  'Nyai Karta Dewi Lim',
].map((n) => n.split(' '))
// Whoever greets you by hand has put the basket down.
const bare = (look) => (['basket', 'bolt', 'bale'].includes(look.work) ? { ...look, work: 'none' } : look)
export function taker(p) {
  const i = p.port
  if (p.id != null) return bare(appearance(i < 3 ? actors[i + '-' + p.id] : neighbour(i, p.id)))
  const woman = names[i].indexOf(p.name) % 2 === 0
  for (let slot = 60; slot < 74; slot++) {
    const look = passerby(i, slot)
    if ((look.id === 5) === woman) return bare(look)
  }
}
let known
export function friend(s) {
  const key = [s.port, s.seed, s.ship.trade.legs].join('.')
  if (known?.key === key) return known
  const slot = (s.seed + s.ship.trade.legs * 5 + s.port) % 4
  const look = passerby(s.port, 40 + slot, false, s.seed)
  // Each port lists women's and men's names by turns.
  const woman = look.id === 5
  return (known = { key, look: bare(look), name: names[s.port][(slot & 2) + (woman ? 0 : 1)] })
}

// What the price is worth elsewhere, worked out from the same books the buyers use.
export function word(s) {
  let best
  for (const k of localKeys(s.port)) {
    const [item, cost] = goodsForSale[k]
    for (const p of entries) {
      if (p.id === s.port) continue
      const price = priceAt(s, k, p.id, cost)
      const gain = (price - cost) / Math.sqrt(cost)
      if (!best || gain > best.gain) best = { key: k, to: p.id, item, cost, price, gain }
    }
  }
  return best
}
export function hear(s, who) {
  const w = word(s)
  regard(s).tip = { key: w.key, to: w.to, who }
  return `${w.item} costs ${w.cost} here and fetches ${w.price} in ${entries[w.to].name}. ${who ? 'Say ' + who + ' sent you.' : ''}`.trim()
}

export function parcelOf(s) {
  const p = s.parcel
  return p && s.openVoyage && s.port === p.port && visit(s)?.key === p.key ? p : null
}
function addresses(s) {
  const i = s.port
  // The first three ports keep their houses close round the square. Somebody
  // waits by a landmark instead.
  if (i < 3) {
    const by = friend(s).name,
      waiting = names[i].filter((n) => n !== by)
    return [
      ...doors[i].map((q) => ({ x: q.x, z: q.z, id: q.id, name: q.name, shop: q.title })),
      ...sightsIn(i).map((q, n) => ({ x: q.point.x, z: q.point.z, name: waiting[n % 3], shop: q.name })),
    ]
  }
  const plan = portPlan(i)
  return plan.places
    .filter((q) => q.kind === 'house')
    .map((q) => ({ x: q.x, z: q.z, id: q.id, name: neighbour(i, q.id).name, shop: q.label }))
}
const low = (s) => s.ship.water < capacity(s.ship) * 0.6 || s.ship.food < 60
// One favour in a call, and a gift for the road once the letter is sealed.
export function caller(s) {
  if (!outdoors(s) || s.alarm || parcelOf(s)) return null
  const r = visit(s)
  const kind = r.written
    ? r.gift
      ? null
      : 'gift'
    : r.called || rankIn(s, s.port) < 2
      ? null
      : low(s)
        ? 'stores'
        : r.seals.some((q) => q.kind === 'errand') ||
            s.errand ||
            (s.seed + s.port + s.ship.trade.legs) % 3 === 2
          ? 'word'
          : 'carry'
  const spot = kind && callSpot(s)
  if (!spot) return null
  const { look, name } = friend(s)
  return { ...spot, kind, look, name, spot }
}
export function callAction(s) {
  if (!outdoors(s)) return
  // On the street, not on a roof above it.
  if (s.y - (s.port < 3 ? landHeight(s.port, s.x, s.z) : 1.36) > 1.7) return
  const q = caller(s)
  if (q && dist(s, q) < 2.5) return [q.name + ' is calling you', 'caller']
  const p = parcelOf(s)
  if (p && dist(s, p) < 2.4) return ['Hand the bundle to ' + p.name, 'parcel']
}
export function answerCall(g) {
  const s = g.s,
    q = caller(s),
    r = visit(s)
  if (!q) return false
  const say = (text) => g.emit('call', { who: q.name, text })
  g.emote('salaam', 1.1)
  if (s.goal === 'caller') s.goal = 'auto'
  if (q.kind === 'gift' || q.kind === 'stores') {
    if (q.kind === 'gift') r.gift = true
    else r.called = true
    s.ship.water = min(capacity(s.ship), s.ship.water + 30)
    s.ship.food = min(100, s.ship.food + 25)
    g.emit('chime')
    say(
      q.kind === 'gift'
        ? 'You have a letter from us now. Take water and rice for the road.'
        : 'You helped us, and your jars are low. Take water and rice.',
    )
  } else if (q.kind === 'word') {
    r.called = true
    g.emit('paper')
    say(hear(s, q.name))
  } else {
    // Far enough for a run. A small port sends you to its farthest door.
    const list = addresses(s)
      .map((a) => ({ ...a, d: dist(a, q) }))
      .filter((a) => a.d < 130)
      .sort((a, b) => a.d - b.d)
    const far = list.filter((a) => a.d > 18).slice(0, 5)
    const to = far.length ? far[(s.seed + s.ship.trade.legs) % far.length] : list.at(-1)
    r.called = true
    s.parcel = {
      port: s.port,
      key: r.key,
      from: q.name,
      id: to.id,
      name: to.name,
      shop: to.shop,
      x: to.x,
      z: to.z,
      pay: 8 + round(to.d / 8),
      // A brisk walk by the lanes. The roofs or a run beat it.
      par: round(9 + (to.d * 1.45) / 6.3),
      start: s.time,
      sound: 3,
      hurt: 0,
    }
    s.goal = 'parcel'
    g.emit('catch')
    say('Take this to ' + to.name + ' before it is missed. Mind how you land with it.')
  }
  g.emit('save')
  return true
}
export const parcelTime = (s, p = parcelOf(s)) => p && Math.ceil(p.start + p.par - s.time)
export function parcelPay(s, p = parcelOf(s)) {
  const tip = p.sound === 3 && parcelTime(s, p) >= 0 ? 6 : 0
  return { pay: max(3, p.pay - 3 * (3 - p.sound)) + tip, tip }
}
export function handOver(g) {
  const s = g.s,
    p = parcelOf(s)
  if (!p) return false
  const { pay, tip } = parcelPay(s, p)
  s.coins += pay
  s.earned += pay
  s.parcel = null
  if (s.goal === 'parcel') s.goal = 'auto'
  // The receiver stands at the door for a moment after you go.
  g.received = { ...p, until: s.time + 6 }
  g.emit('silver')
  g.notice(
    (tip ? 'Quick and sound' : p.sound === 3 ? 'Sound' : p.sound ? 'A little knocked' : 'Badly knocked') +
      ' · ' +
      pay +
      ' silver',
  )
  vouch(s, 'errand', p.name)
  g.emote('salaam', 1.1)
  g.emit('save')
  return true
}
// Heavy landings, rolls and blows cost the bundle. Running does not.
export function parcelTick(g) {
  const s = g.s
  if (s.parcel && !parcelOf(s)) {
    // Leaving port sends it back. A walk upcountry or indoors keeps it.
    if (s.port !== s.parcel.port || visit(s)?.key !== s.parcel.key) {
      s.parcel = null
      if (s.goal === 'parcel') s.goal = 'auto'
    }
    return
  }
  const p = s.parcel
  if (!p) return
  const bad = g.landing >= 0.95 || g.roll > 0 || g.hit > 0.8 || g.swimming
  if (bad && !g.knocked && p.sound && s.time > p.hurt) {
    p.sound--
    p.hurt = s.time + 0.9
    g.emit('thud', 2)
    g.notice(p.sound ? 'The bundle took a knock · −3 silver' : 'The bundle is split · it still has a taker')
  }
  g.knocked = bad
}

// Sit down for a while and the port goes on around you.
export function restTick(g, dt, input) {
  const s = g.s,
    l = s.life
  const can =
    s.port >= 0 &&
    !s.room &&
    !s.below &&
    !s.trial &&
    !s.skiff &&
    !s.holding &&
    !s.alarm &&
    !g.street?.held &&
    !g.swimming &&
    !g.wading &&
    !g.jumpCount &&
    !g.motion &&
    !g.reel &&
    !g.kites &&
    !g.fight &&
    !g.roll &&
    !parcelOf(s)
  if (!can || hypot(input.x || 0, input.z || 0) > 0.12 || input.slow || g.swing > 0) {
    g.idle = 0
    if (g.sitting) g.sitting = null
    return
  }
  g.idle = (g.idle || 0) + dt
  if (!g.sitting && g.idle > 10) sit(g)
  if (!g.sitting) return
  g.sitting.t += dt
  if (l && l.health < 100 && g.sitting.t > 1) l.health = min(100, l.health + 7 * dt)
  const r = outdoors(s) && visit(s)
  if (r && !r.heard && g.sitting.t > 4.5 && rankIn(s, s.port) > 0) {
    r.heard = true
    g.emit('call', { who: 'Overheard', text: hear(s) })
    g.emit('save')
  }
}
export function sit(g) {
  g.sitting = { t: 0 }
  g.speed = g.vx = g.vz = 0
}

// Your own answer to what just happened.
export function moodTick(g) {
  const s = g.s,
    r = s.regard
  if (g.emotion && s.time > g.emotion.until) g.emotion = null
  // A resumed voyage starts from what has already happened.
  g.beat ??= r?.beat ?? 0
  if (!r || s.port < 0) return
  if (g.beat === r.beat) return
  g.beat = r.beat
  const n = r.news
  if (n?.sealed) {
    g.emote('cheer', 2.8)
    g.party = { at: s.time, until: s.time + 3.6, x: s.x, y: s.y, z: s.z }
  } else if (n?.lost) g.emote('slump', 1.5)
  else if (n && !n.landed) g.emote('salaam', 1.1)
}
