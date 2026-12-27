import { puff } from './contact.js'
import { knockPlant } from './plantContact.js'

const { hypot, cos, sin, PI, floor, min, abs } = Math
export function streetSound(g, event, source, extra) {
  const { s } = g,
    x = source.x - s.x,
    z = source.z - s.z
  const distance = hypot(x, z)
  if (distance > 12) return
  const pan = (x * cos(s.yaw) + z * sin(s.yaw)) / Math.max(0.01, distance)
  g.emit(event, { ...extra, distance, pan })
}

// Take one nearby footfall, never the sum of an entire street. Observe
// the stride, so a pause to turn or talk is silent.
export function footfalls(g, people) {
  const s = g.s
  let near,
    range = 7
  for (const p of people) {
    const stride = floor(p.phase / PI + 0.51)
    const contact = Number.isFinite(stride) && p.foot !== undefined && stride !== p.foot
    p.foot = stride
    if (!contact || s.time < g.nextTread || !(abs(p.pace) > 0.12) || p.walkX ** 2 + p.walkZ ** 2 < 0.16)
      continue
    const d = hypot(p.x - s.x, p.z - s.z)
    if (d >= range) continue
    range = d
    near = p
  }
  if (near) {
    streetSound(g, 'tread', near, { grass: !!s.country, force: 0.5 + min(0.63, abs(near.pace)) })
    g.nextTread = s.time + 0.156
  }
}

// Phase of the tool contacting the soil, a basket or the water in farmLife.
const strokes = {
  salt: [2.37, 0.5],
  rice: [2.97, 1],
  orange: [2.42, 1],
  cotton: [2.42, 1],
  cane: [3.45, 0.39],
  grain: [3.45, 0.39],
  well: [2.12, 1.5],
  wash: [3.738, 1.5],
}
const dig = [2.96, 0.5]
export function fieldStroke(g, q, p, dt) {
  const s = g.s
  const [speed, at] = strokes[q.kind] ?? dig
  const phase = (s.time + q.x * 0.031) * speed - PI * at
  if (floor(phase / (2 * PI)) === floor((phase - dt * speed) / (2 * PI))) return
  const wet = ['well', 'wash', 'rice', 'falaj'].includes(q.kind)
  const cut = ['cane', 'grain', 'orange', 'cotton'].includes(q.kind)
  const iron = !cut && !wet && q.kind !== 'salt'
  const reach = wet ? 0.5 : cut ? 0.47 : 1.18
  const x = p.x + sin(p.yaw) * reach,
    z = p.z + cos(p.yaw) * reach
  const point = { x, y: p.y + (cut ? 0.38 : 0.05), z }
  streetSound(g, 'field-work', point, { cut, wet, iron })
  if (wet) {
    point.y += q.kind === 'wash' ? 0.2 : q.kind === 'well' ? 0.29 : 0
    puff(g, point, 'water', sin(p.yaw), cos(p.yaw), q.kind === 'wash' ? 0.55 : 0.36)
    return
  }
  if (cut) knockPlant(g, x, point.y, z, -cos(p.yaw), sin(p.yaw), 0.28)
  else puff(g, point, 'dust', -sin(p.yaw), -cos(p.yaw), 0.35)
}
