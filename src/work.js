import { portPlan } from './portPlan.js'
import { wrap, doors, ports, walkable } from './world.js'
import { brace } from './contact.js'
import { indoors, freeSpace, resident, address } from './households.js'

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
export function roomAction(s) {
  const kind = indoors(s.room)
  if (kind === 'host') return ['Talk to ' + resident(s)[1], kind]
  if (kind === 'shelf') return ['Examine ' + resident(s)[3].toLowerCase(), kind]
  if (kind === 'exit') return ['Return to the street', kind]
  return null
}
export function indoorPress(g, key) {
  const s = g.s
  if (key === 'r') return leave(g)
  if (key !== 'e') return
  switch (indoors(s.room)) {
    case 'exit':
      return leave(g)
    case 'host':
      g.emit('host')
      return
    case 'shelf': {
      const key = address(s.port, s.room.id)
      if (!s.notes.includes(key)) {
        s.notes.push(key)
        g.emit('chime')
        g.emit('save')
      }
      g.emit('folio')
      return
    }
    default:
      g.notice('Walk up to ' + resident(s)[1] + ' or to ' + resident(s)[3].toLowerCase())
  }
}
export function stepInside(g, dt, { x, z }) {
  const r = g.s.room,
    m = Math.hypot(x, z),
    a = Math.atan2(x, z) + r.yaw
  g.speed = Math.min(1, m) * 4.1
  if (!g.speed) return
  r.heading += wrap(a - r.heading) * (1 - Math.exp(-dt * 17))
  const ox = r.x,
    oz = r.z
  const nx = r.x + Math.sin(a) * g.speed * dt,
    nz = r.z - Math.cos(a) * g.speed * dt
  if (freeSpace(nx, r.z, r.side)) r.x = nx
  if (freeSpace(r.x, nz, r.side)) r.z = nz
  const gap = Math.hypot(r.x - nx, r.z - nz)
  if (gap > 0.0001) {
    const dx = (r.x - nx) / gap,
      dz = (r.z - nz) / gap
    const wall = Math.abs(nx) > 4.45 || nz < -3.12 || nz > 3.72
    brace(
      g,
      { x: r.x - 0.31 * dx, y: wall ? 1.16 : 0.86, z: r.z - 0.31 * dz },
      dx,
      dz,
      gap / dt,
      wall ? 'stone' : 'wood',
    )
  }
  g.speed = Math.hypot(r.x - ox, r.z - oz) / Math.max(dt, 0.0001)
  g.feet += g.speed * dt
  if (g.feet > 1.65) {
    g.feet = 0
    g.emit('step')
  }
}
