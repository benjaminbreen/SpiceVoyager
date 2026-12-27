import { lots } from './velha.js'
import { ports, height } from './coasts.js'
import { portPlan } from './portPlan.js'

const { min, max, abs } = Math
// Roof planes share their eave height, hip cuts and ridge with the drawn roof.
export function goanRoof(p) {
  const variant = Math.floor(p.detail * 107)
  const rise = 1.15 + min(p.w, p.d) * 0.091 + (variant % 5) * 0.17
  const hip = [0.83, 0.43, 1, 0.65, 0.93][variant % 5]
  return { rise, hip }
}
export function portRoof(i, b, country) {
  const { x, type, floors } = b
  if (b.croft) {
    const timber = i >= 9,
      flat = i === 5 || i === 6
    const base = 1.36 + (timber ? 1.4 : 0) + 2.68 + b.shade * 0.59
    return {
      timber,
      base,
      flat,
      eave: base,
      pad: flat ? 0.18 : 0.66,
      rise: flat ? 0 : (i === 9 || i === 3 ? 2.17 : 1.44) + b.shade * 0.65,
      hip: Math.min(b.w * 0.31, i === 9 || i === 7 ? 0.34 : 2.03),
      side: b.side,
      parapet: flat,
    }
  }
  const timber = i === 9 || (i === 10 && x > 10 && type === 3)
  const base = 1.36 + (timber ? 1.42 : 0) + floors * 3.49
  const flat = i <= 6
  const pavilion = !country && i === 4 && type % 3 === 2
  const pitched = (country && (i === 3 || i === 4)) || pavilion
  const cloth = timber || (i === 8 && type === 4) || (country && type === 1 && i < 10)
  const rise = pitched ? (pavilion ? 2.56 : 3.16) : flat ? 0 : cloth ? 3.76 : 2.2
  const pad = pitched ? (country ? 0.63 : 0.17) : flat ? 0.13 : 0.5
  const hip = pitched ? (country ? min(3, b.w * 0.29) : 2.84) : cloth || i === 7 ? 1.7 : 0.15
  return {
    timber,
    base,
    flat,
    cloth,
    rise,
    pad,
    hip,
    eave: base + (pitched ? (pavilion ? 0.75 : 0.63) : flat ? 0.18 : 0),
    parapet: flat && !pitched,
    hut: flat && !pitched && (i === 5 || type % 3 === 2),
    side: b.side,
    gable: i >= 10 && !timber && type % 3 && floors > 1,
  }
}
export function roofY(r, u, v) {
  const x = r.w - abs(u),
    z = r.d - abs(v)
  let h = r.eave + r.rise * max(0, min(1, x / r.hipX, z / r.hipZ))
  if (r.parapet && z < 0.52) h += 0.54
  if (r.hut && abs(u - r.w * 0.34) < r.w * 0.46 && abs(v) < r.d * 0.55) h += 1.27
  if (r.gable && v * r.side > r.d - 0.78) h = max(h, r.eave + 0.66 * (4 - Math.floor((abs(u) * 4) / r.w)))
  return h
}
const districts = new Map()
function build(i, country) {
  const cells = new Map(),
    all = []
  function add(r) {
    all.push(r)
    const ex = abs(r.c) * r.w + abs(r.s) * r.d,
      ez = abs(r.s) * r.w + abs(r.c) * r.d
    for (let a = Math.floor((r.x - ex - 13) / 24); a <= Math.floor((r.x + ex + 13) / 24); a++)
      for (let b = Math.floor((r.z - ez - 13) / 24); b <= Math.floor((r.z + ez + 13) / 24); b++) {
        const key = 1024 * a + b
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(r)
      }
  }
  if (i === 1) {
    lots.forEach((p, j) => {
      const { rise, hip } = goanRoof(p),
        w = p.w / 2 + 0.455,
        d = p.d / 2 + 0.48,
        cut = hip * min(w, d)
      add({
        id: 'g' + j,
        i,
        x: ports[1].x + p.x,
        z: ports[1].z + p.z,
        w,
        d,
        c: p.c,
        s: p.s,
        pad: 0.46,
        rise,
        eave: height(1, -p.x, p.z) + p.h + 0.21,
        hipX: w > d ? cut : w,
        hipZ: w > d ? d : cut,
      })
    })
  } else if (i >= 3) {
    portPlan(i, country).blocks.forEach((b, j) => {
      const shape = portRoof(i, b, country),
        w = b.w / 2 + shape.pad,
        d = b.d / 2 + shape.pad
      add({
        id: (country ? 'r' : 'u') + j,
        i,
        x: b.x,
        z: b.z,
        w,
        d,
        c: 1,
        s: 0,
        ...shape,
        hipX: shape.hip,
        hipZ: d,
      })
    })
  }
  return { cells, all }
}
export function districtRoofs(i, country = false) {
  const key = country ? -i : i
  if (!districts.has(key)) districts.set(key, build(i, country))
  return districts.get(key)
}
export function nearRoofs(i, x, z, country) {
  return districtRoofs(i, country).cells.get(Math.floor(x / 24) * 1024 + Math.floor(z / 24)) ?? []
}
