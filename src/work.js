import { portPlan } from './portPlan.js'
import { vouch } from './goodname.js'
import { dist, rng, clamp, wrap, doors, ports, walkable } from './world.js'
import { indoors, freeSpace, resident, address, households } from './households.js'

export function welcome(g, id) {
  const s = g.s
  s.room = { id, x: 0, z: 1.85, yaw: 0, heading: 0, side: (id + s.port) % 2 ? -1 : 1 }
  g.vx = g.vz = g.jumpCount = g.speed = g.swing = g.roll = g.vertical = 0
  const a = address(s.port, id)
  if (!s.visits.includes(a)) s.visits.push(a)
  if (s.goal === 'door-' + a) s.goal = 'auto'
  g.emit('travel', resident(s)[0])
  g.emit('save')
}
export function leave(g) {
  if (g.s.port >= 3) {
    const s = g.s
    const house = !s.country && portPlan(s.port).places.find((q) => q.id === s.room.id)?.house
    s.room = null
    // Out of the door and facing the street.
    s.yaw = s.heading = house ? (house.side > 0 ? Math.PI : 0) : (s.yaw + Math.PI) % (2 * Math.PI)
    g.speed = g.vx = g.vz = 0
    g.emit('travel')
    g.emit('save')
    return
  }
  const s = g.s,
    door = doors[s.port][s.room.id]
  s.room = null
  s.x = door.x
  s.z = door.z
  s.y = 1.22
  s.yaw = s.heading = Math.PI - door.a
  for (let k = 0; k < 9; k++) {
    const x = s.x + Math.sin(door.a) * 0.2,
      z = s.z + Math.cos(door.a) * 0.2
    if (!walkable(s.port, x, z, s.y)) break
    s.x = x
    s.z = z
  }
  g.speed = 0
  g.emit('travel', ports[s.port].name)
  g.emit('save')
}
export function isRecipient(s) {
  return s.room && s.order && s.order.to[0] === s.port && s.order.to[1] === s.room.id
}
export function roomAction(s) {
  const kind = indoors(s.room)
  if (kind === 'host' && s.errand?.to === address(s.port, s.room.id))
    return ['Show ' + s.errand.receiver + ' the receipt · ' + s.errand.pay + ' silver', kind]
  if (kind === 'host') return [isRecipient(s) ? 'Hand over the parcel' : 'Talk to ' + resident(s)[1], kind]
  if (kind === 'shelf') return ['Examine ' + resident(s)[3].toLowerCase(), kind]
  if (kind === 'exit') return ['Return to the street', kind]
  return null
}
export function indoorPress(g, key) {
  const s = g.s
  if (g.dive) {
    const d = g.dive
    if (key === 'r' || (key === 'e' && d.count > 0)) finishDive(g, true)
    else if ((key === ' ' || key === 'shift') && d.cool <= 0) {
      d.cool = 1.3
      d.dash = 0.28
      g.emit('dash')
    }
    return
  }
  if (key === 'r') return leave(g)
  if (key !== 'e') return
  switch (indoors(s.room)) {
    case 'exit':
      return leave(g)
    case 'host':
      if (isRecipient(s)) {
        const o = s.order
        g.receipt = { ...o, fast: s.time <= o.due }
        const tip = o.pay + (g.receipt.fast ? 40 : 0)
        s.coins += tip
        s.earned += tip
        s.deliveries++
        s.order = null
        if (s.goal === 'dispatch') s.goal = 'auto'
        g.emit('save')
        g.emit('chime')
        g.emit('delivered')
        return
      }
      g.emit('host')
      return
    case 'shelf': {
      const key = address(s.port, s.room.id)
      g.noteBonus = 0
      if (!s.notes.includes(key)) {
        s.notes.push(key)
        g.emit('chime')
        if (s.port < 3 && [3, 7, 14].includes(s.notes.filter((k) => Number(k.split('-')[0]) < 3).length)) {
          s.coins += 50
          g.noteBonus = 50
        }
        g.emit('save')
      }
      g.emit('folio')
      return
    }
    default:
      g.notice('Walk to your host or the open book')
  }
}
export function stepInside(g, dt, { x, z }) {
  if (g.dive) return stepDive(g, dt, x, z)
  const r = g.s.room,
    m = Math.hypot(x, z),
    a = Math.atan2(x, z) + r.yaw
  g.speed = Math.min(1, m) * 4.1
  if (!g.speed) return
  r.heading += wrap(a - r.heading) * (1 - Math.exp(-dt * 17))
  const nx = r.x + Math.sin(a) * g.speed * dt,
    nz = r.z - Math.cos(a) * g.speed * dt
  if (freeSpace(nx, r.z, r.side)) r.x = nx
  if (freeSpace(r.x, nz, r.side)) r.z = nz
  g.feet += g.speed * dt
  if (g.feet > 1.65) {
    g.feet = 0
    g.emit('step')
  }
}
export function taskSeed(s) {
  return s.seed * 31337 + (s.port + 1) * 191 + s.room.id * 991 + s.work[s.port] * 349
}
export function startDive(g, camp = false) {
  const rand = rng(camp ? 1717 * g.s.seed + g.s.ship.trade.legs * 73 : taskSeed(g.s)),
    beds = [{ x: 0, z: 3, pearl: true }]
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 5; i++)
      beds.push({ x: (i - 2) * 4 + rand() * 2 - 1, z: 1 - j * 4 - rand() * 2, pearl: rand() < 0.39 })
  }
  g.dive = {
    camp,
    combo: 0,
    chain: 0,
    bonus: 0,
    x: 0,
    z: 6,
    yaw: 0,
    heading: 0,
    air: g.s.kit?.item === 'gourd' ? 34 : 24,
    beds,
    count: 0,
    pearls: 0,
    dash: 0,
    cool: 0,
    elapsed: 0,
  }
  g.speed = 0
  g.emit('travel', 'The oyster bank')
}
export function stepDive(g, dt, x, z) {
  const d = g.dive
  d.elapsed += dt
  d.air -= dt
  d.cool -= dt
  d.dash -= dt
  const m = Math.min(1, Math.hypot(x, z)),
    a = Math.atan2(x, z) + d.yaw
  if (m) d.heading += wrap(a - d.heading) * (1 - Math.exp(-dt * 10))
  g.speed = d.dash > 0 ? 10 : m * 4.55
  const h = d.dash > 0 ? d.heading : a
  d.x = clamp(d.x + Math.sin(h) * g.speed * dt, -10.6, 10.6)
  d.z = clamp(d.z - Math.cos(h) * g.speed * dt, -14, 7.7)
  for (const bed of d.beds)
    if (!bed.taken && dist(d, bed) < 1.27) {
      bed.taken = true
      d.count++
      d.chain = d.combo > d.elapsed ? d.chain + 1 : 1
      d.combo = d.elapsed + 2.2
      if (d.chain % 4 === 0) {
        d.bonus++
        d.cool = 0
        g.notice(d.camp ? 'Four in a row · fresh dash' : 'Four in a row · bonus pearl and fresh dash')
      }
      if (bed.pearl) d.pearls++
      g.emit('pluck', bed.pearl ? 4 : 1)
    }
  if (d.count === d.beds.length) finishDive(g, true)
  else if (d.air <= 0) finishDive(g, false)
}
function finishDive(g, banked) {
  const d = g.dive,
    s = g.s
  g.dive = null
  g.speed = 0
  if (d.camp) {
    g.emit('travel', 'Diving camp')
    if (!banked || d.count < 5)
      return g.notice(banked ? 'Five oysters needed · try another dive' : 'Out of air · basket lost')
    const t = s.ship.trade
    s.bestDive = Math.max(s.bestDive, d.count)
    t.work = { key: '0-0', mask: 7, bonus: d.count >= 12 ? 2 : 1 }
    t.stop = 1
    s.goal = 'anchorage'
    g.notice('Take your catch to Mari · ' + t.work.bonus + ' bonus pearl' + (t.work.bonus > 1 ? 's' : ''))
    g.emit('save')
    return
  }
  if (!banked || !d.count) {
    g.emit('travel', resident(s)[0])
    g.notice(banked ? 'Back on shore · empty basket' : 'Crew hauled you up · basket lost')
    return
  }
  s.bestDive = Math.max(s.bestDive, d.count)
  s.bag.pearl = (s.bag.pearl || 0) + Math.ceil(d.pearls / 3) + d.bonus
  complete(g, d.count >= 12, d)
}
// An octagonal case has three pierced bands. Turning an inner band also turns the next.
export function puzzle(s) {
  const random = rng(taskSeed(s))
  if (s.port === 1) {
    const rings = [1, 2, 3].map(() => 1 + Math.floor(random() * 7))
    return { rings, selected: 0, moves: 0 }
  }
  const cells = Array(16).fill(false),
    pattern = Array(16).fill(false)
  const taps = new Set()
  while (taps.size < 4 + Math.min(3, s.work[2])) taps.add(Math.floor(random() * 16))
  for (const i of taps) stamp(pattern, i)
  if (!pattern.some(Boolean)) stamp(pattern, 5)
  return { cells, pattern, selected: 5, moves: 0 }
}
function stamp(cells, i) {
  for (const j of [i - 4, i - 1, i, i + 1, i + 4]) {
    if (j >= 0 && j < 16 && Math.abs((j % 4) - (i % 4)) < 2) cells[j] = !cells[j]
  }
}
export function playMove(p, i, dir = 1) {
  p.moves++
  if (p.rings) {
    for (let j = i; j <= Math.min(2, i + 1); j++) p.rings[j] = (p.rings[j] + 8 + dir) % 8
    return p.rings.every((v) => v === 0)
  }
  stamp(p.cells, i)
  return p.cells.every((v, j) => v === p.pattern[j])
}
export function hint(p) {
  if (p.rings) {
    const i = p.rings.findIndex(Boolean)
    return [i, p.rings[i] > 4 ? 1 : -1]
  }
  // Solve the binary stamp equations. Zero is a valid choice for each free column.
  let a = p.cells.map((v, i) => [...Array(16).fill(0), +(v !== p.pattern[i])])
  for (let i = 0; i < 16; i++) {
    const col = Array(16).fill(false)
    stamp(col, i)
    col.forEach((b, j) => (a[j][i] = +b))
  }
  let r = 0
  for (let j = 0; j < 16; j++) {
    const k = a.findIndex((row, i) => i >= r && row[j])
    if (k < 0) continue
    ;[a[r], a[k]] = [a[k], a[r]]
    for (let n = 0; n < 16; n++) if (n !== r && a[n][j]) for (let m = j; m <= 16; m++) a[n][m] ^= a[r][m]
    r++
  }
  return [a.find((row) => row[16])?.indexOf(1), 1]
}
export function complete(g, perfect, report) {
  const s = g.s,
    rand = rng(taskSeed(s) + 73)
  const pay = perfect ? 32 : 16
  s.coins += pay
  s.work[s.port]++
  vouch(s, 'craft', resident(s)?.[1])
  const dest = (s.port + 1 + Math.floor(rand() * 2)) % 3
  const options = households[dest].map((_, i) => i).filter((i) => !s.visits.includes(address(dest, i)))
  const id = options.length
    ? options[Math.floor(rand() * options.length)]
    : Math.floor(rand() * households[dest].length)
  const first = !s.order
  if (first) {
    s.order = {
      to: [dest, id],
      from: s.port,
      pay: 50 + Math.floor(rand() * 26) + (perfect ? 20 : 0),
      due: s.time + 120,
    }
    s.goal = 'dispatch'
  }
  g.result = { perfect, pay, first, report }
  g.emit('chime')
  g.emit('save')
  g.emit('wages')
}
export function closestShell(d) {
  return d.beds.filter((b) => !b.taken).sort((a, b) => dist(a, d) - dist(b, d))[0]
}
