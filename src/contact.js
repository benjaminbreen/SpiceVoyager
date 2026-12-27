// Short-lived contacts belong to the current scene, never to a voyage save.
// Limit both the distance and number of bursts in a busy square.
const { min, max, hypot } = Math
export const contactStage = (s) => ({
  port: s.port,
  country: !!s.country,
  room: s.room?.id ?? -1,
  wild: s.wild?.key,
  mode: s.wild?.mode,
  t: s.time,
})
export function onStage(s, e) {
  return (
    e.port === s.port &&
    e.country === !!s.country &&
    e.room === (s.room?.id ?? -1) &&
    e.wild === s.wild?.key &&
    e.mode === s.wild?.mode &&
    e.t <= s.time
  )
}

// Remember sustained pressure. Holding a direction against a wall or resting
// on a desk should produce just one knock until the walker steps away.
export function brace(g, point, nx, nz, speed, material) {
  const s = g.s,
    old = g.brace
  if (old && onStage(s, old) && s.time - old.last < 0.16 && nx * old.nx + nz * old.nz > 0.4) {
    old.last = s.time
    return 0
  }
  if (!Number.isFinite(speed) || speed < 1.35 || g.jumpCount || g.swimming || g.wading) return 0
  const p = s.room ?? s,
    y = s.room ? 0 : s.y
  const force = min(1, (speed - 0.7) / 7)
  g.brace = { ...contactStage(s), last: s.time, nx, nz, force }
  if (point) puff(g, point, material, nx, nz, 0.21 + force * 0.53)
  if (force > 0.52) puff(g, { x: p.x, y: y + 0.03, z: p.z }, 'dust', nx, nz, force * 0.68)
  if (force > 0.25)
    g.emit('thud', {
      kind: material,
      force: force * 2.3,
      pan: -(nx * Math.cos(p.yaw) + nz * Math.sin(p.yaw)) * 0.48,
    })
  return force
}

export function bracePose(g) {
  const b = g.brace,
    s = g.s
  if (!b || !onStage(s, b)) return
  const age = s.time - b.t
  if (age > 0.39) return
  const h = (s.room ?? s).heading,
    c = Math.cos(h),
    d = Math.sin(h)
  const kick = b.force * Math.sin(14 * age + 0.26) * Math.exp(-5 * age) * (1 - (age / 0.39) ** 3)
  return { x: kick * (-c * b.nx - d * b.nz), z: kick * (d * b.nx - c * b.nz) }
}

export function puff(g, p, material, nx = 0, nz = 0, strength = 1) {
  const s = g.s,
    eye = s.room ?? s
  if (
    !p ||
    strength < 0.05 ||
    !Number.isFinite(p.x + p.y + p.z + nx + nz + strength) ||
    (eye.x - p.x) ** 2 + (eye.z - p.z) ** 2 > 20 ** 2
  )
    return
  const list = (g.contacts ??= [])
  const last = list.at(-1)
  if (
    last &&
    onStage(s, last) &&
    s.time - last.t < 0.07 &&
    last.material === material &&
    (p.x - last.x) ** 2 + (p.z - last.z) ** 2 + (p.y - last.y) ** 2 < 0.09
  )
    return
  if (list.length === 16) list.shift()
  const k = 1 / max(0.001, hypot(nx, nz))
  list.push({
    ...contactStage(s),
    x: p.x,
    y: p.y,
    z: p.z,
    floor: Math.min(p.y, s.room ? 0 : (s.y ?? p.y)),
    nx: nx * k,
    nz: nx || nz ? nz * k : 1,
    material,
    strength: min(1, strength),
  })
}
