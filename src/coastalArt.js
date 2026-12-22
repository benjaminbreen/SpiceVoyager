import { stands } from './solids.js'
import { industry } from './quays.js'
import * as T from 'three'
import { group, box, rod, oval, cloth, bake, cyl, ring, wood, cream, surface } from './mesh.js'
import { boat, floatHull } from './vessels.js'
import { dist, rng } from './world.js'
import { regionOf, landHeight, ports } from './coasts.js'
import { reefs, outposts, traffic, markers, drift, channel } from './trade.js'
import { citizen } from './citizen.js'

const { sin, cos, PI } = Math
function roof(root, y, w, d, goa) {
  const tile = surface(goa ? 'tile' : 'cane', goa ? '#da8865' : '#dfb174', 1.9, 2.5)
  for (const k of [-1, 1]) {
    box(root, tile, 0, y + 0.56, k * d * 0.27, w + 0.68, 0.21, d * 0.65).rotation.x = k * 0.49
    for (let j = -4; j <= 4; j++)
      rod(root, wood, [(j * w) / 8, y + 1.1, 0], [(j * w) / 8, y - 0.13, k * d * 0.57], 0.055)
  }
}
function racks(root, q) {
  const goa = q.i === 1
  const plaster = surface('plaster', '#ffe8bd', 1.6, 1),
    stone = surface('masonry', '#bf7151', 2, 1)
  for (let k = -1; k <= 1; k++) {
    const house = group(root, k * 7, 0, -6),
      w = k ? 4.2 : 5.65
    house.rotation.y = k * (q.j === 1 ? -0.24 : -0.13)
    if (k) house.scale.y = 0.87 + 0.13 * sin(q.j * 3 + k)
    else if (q.j === 0 && goa) house.scale.y = 1.15
    if (goa) {
      box(house, plaster, 0, 1.36, 0, w, 2.9, 4.4)
      box(house, stone, 0, 0.21, 0, w + 0.22, 0.72, 4.56)
      box(house, wood, 0, 1, 2.25, 1.15, 2.1, 0.14)
      for (const sign of [-1, 1]) {
        box(house, '#205e56', sign * 1.54, 1.65, 2.26, 0.78, 1.03, 0.16)
        for (let l = 0; l < 4; l++) box(house, cream, sign * 1.54, 1.34 + l * 0.21, 2.36, 0.79, 0.064, 0.06)
      }
      if (!k && q.j === 0) {
        for (let j = 0; j < 4; j++) box(house, cream, 0, 3.04 + j * 0.53, 2.26, 5 - j * 1.11, 0.62, 0.47)
        for (const a of [-1, 1]) {
          box(house, plaster, 2.35 * a, 2.34, 2, 1.24, 5.23, 1.5)
          for (const h of [3.16, 4.85]) box(house, cream, 2.35 * a, h, 2, 1.46, 0.17, 1.7)
          box(house, '#275846', 2.35 * a, 4.02, 2.79, 0.62, 1.06, 0.1)
          cyl(house, '#ba643f', 2.35 * a, 5.54, 2, 0.1, 1.1, 1.21, 4)
        }
        box(house, wood, 0, 5.58, 2.26, 0.11, 1.33, 0.11)
        box(house, wood, 0, 5.87, 2.26, 0.8, 0.11, 0.11)
      }
    } else {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) cyl(house, wood, a * (w * 0.5 - 0.22), 1.39, b * 1.99, 0.071, 0.116, 2.85, 7)
      box(house, surface('cane', '#dfb089', 2, 2), 0, 1.1, -1.96, w, 2.45, 0.13)
      box(house, '#734733', 0, 0.48, 0, w, 0.92, 4.3)
      for (let j = -2; j <= 2; j++) {
        cyl(house, '#cb9c60', j * 0.72, 1.26, 0.74, 0.31, 0.22, 0.61)
        ring(house, cream, j * 0.72, 1.56, 0.74, 0.3, 0.039).rotation.x = PI / 2
      }
    }
    roof(house, 2.81, w, 4.82, goa)
  }
  // A shaded weighing table and the distinctive square yard at every anchorage.
  for (const a of [-1, 1]) cyl(root, wood, 2.1 * a, 1.32, -1, 0.079, 0.09, 2.78)
  for (let j = 0; j < 14; j++) {
    const x = j * 0.31 - 2.15
    box(
      root,
      j % 2 ? cream : goa ? '#266452' : '#bc4d32',
      x,
      2.67 + 0.048 * cos(j),
      -1,
      0.315,
      0.073,
      2.6,
    ).rotation.x = 0.18
  }
  box(root, wood, 0, 0.64, -1.72, 3.65, 0.16, 0.72)
  for (let j = 0; j < 8; j++) {
    const x = -1.4 + j * 0.4
    cyl(root, j % 3 ? '#ab4834' : '#daa368', x, 0.96, -1.68, 0.132, 0.17, 0.46)
    cyl(root, wood, x, 1.22, -1.68, 0.08, 0.08, 0.08)
  }
  const random = rng(41 + q.j)
  industry(root, q, random)
  for (const side of [-1, 1]) {
    if (goa && q.j === 1) {
      for (let j = 0; j < 3; j++) {
        const x = side * 6
        box(root, '#96643b', x, 0.015, 3.8 + j * 1.73, 5, 0.25, 1.7)
        box(root, '#519487', x, 0.155, 3.8 + j * 1.73, 4.74, 0.065, 1.52)
        for (let l = 0; l < 30; l++)
          oval(
            root,
            '#83a73c',
            x + random() * 4.4 - 2.2,
            0.24,
            3.8 + j * 1.73 + random() * 1.35 - 0.67,
            0.059,
            0.2,
            0.067,
            true,
          )
      }
    } else if (!goa && !(q.j === 0 && side < 0)) {
      for (let j = 0; j < 118; j++) {
        const a = random() * 6.28,
          r = random() ** 0.54 * 2
        oval(
          root,
          q.j === 2 ? '#f9e2c7' : j % 3 ? '#e6b68f' : cream,
          side * 6 + cos(a) * r,
          0.07 + 0.53 * (1 - r * 0.5),
          r * sin(a) + 0.75,
          0.19,
          0.12,
          0.21,
          true,
        )
      }
      for (let j = 0; j < 9; j++) {
        const x = side * 6 + j * 0.39 - 1.6
        rod(root, wood, [x, 0, 6], [x, 1.51, 6], 0.037)
        for (let d = -1; d <= 1; d += 2) rod(root, '#9c6f40', [x, 0.34, 6], [x + 0.5 * d, 1.4, 6], 0.018)
      }
    } else if (goa && q.j === 2 && side < 0) {
      for (let j = 0; j < 9; j++)
        box(root, stone, side * (4.2 + (j % 3) * 0.89), 0.21 + 0.4 * Math.floor(j / 3), 2.2, 0.87, 0.39, 1.5)
    }
  }
  bake(root)
}
function makeStop(scene, q) {
  const y = landHeight(q.i, q.x, q.z)
  const hub = stands(group(scene, q.x, y, q.z))
  racks(hub, q)
  const spots = markers(q).map(({ x, z }, j) => {
    const g = group(scene, x, landHeight(q.i, x, z), z)
    if (q.i === 1 && q.j === 2) {
      for (let n = 0; n < 3; n++)
        box(g, surface('teak', '#d99762'), 0, 0.1 + n * 0.19, 0, 1.46, 0.17, 0.53).rotation.y = 0.27 * n
    } else if (q.i === 1 && q.j === 1) {
      for (const a of [-1, 1]) box(g, wood, a * 0.65, 0.68, 0, 0.18, 1.51, 0.3)
      for (let k = 0; k < 4; k++) box(g, wood, 0, 0.21 + k * 0.28, 0, 1.32, 0.26, 0.2)
      ring(g, '#b37837', 0, 1.32, 0.24, 0.41, 0.062)
    } else if (q.i ? q.j === 0 : q.j === 1) {
      for (let n = 0; n < 5; n++)
        ring(g, q.i ? '#c38c54' : cream, 0, 0.085 + n * 0.074, 0, 0.34 - n * 0.034, 0.082).rotation.x = PI / 2
    } else {
      cyl(g, surface('cane', '#ce9058', 2, 1), 0, 0.39, 0, 0.54, 0.39, 0.78)
      ring(g, wood, 0, 0.79, 0, 0.53, 0.051).rotation.x = PI / 2
      for (let k = 0; k < 6; k++) oval(g, cream, 0.3 * cos(k), 0.82, 0.3 * sin(k), 0.158, 0.09, 0.14, true)
    }
    bake(g)
    return g
  })
  return { hub, spots }
}
export function coastArt(scene) {
  const boats = [boat(scene, 0.66, 1), boat(scene, 0.85, 2)]
  const stones = reefs.map((list, i) =>
    list.map((q, k) => {
      const g = group(scene, q.x, 0, q.z)
      const r = rng(391 + k * 18 + i)
      for (let j = 0; j < 17; j++) {
        const a = j * 2.4 + r() * 0.34
        const f = Math.sqrt(j / 17)
        const radial = q.r * f * (0.71 + 0.14 * r())
        const shape = oval(
          g,
          surface('rock', i ? ['#6a6260', '#816f5d', '#9a8471'][j % 3] : '#938575'),
          radial * cos(a),
          -0.29,
          radial * sin(a),
          (0.18 + 0.18 * r()) * q.r,
          (i ? 2.9 : 1.7) * (0.57 + 0.63 * r()) * (1.13 - 0.91 * f),
          (0.19 + 0.16 * r()) * q.r,
          true,
        )
        shape.rotation.set(0.47 * r(), k * 0.73 + 0.68 * r(), 0.42 * sin(k + j * 3))
      }
      bake(g)
      return g
    }),
  )
  const hosts = [0, 1].map((port) =>
    citizen(scene, { port, key: port + '-dock', model: 4 + port, craft: 'pilot' }),
  )
  const jobs = new Map()
  const pennants = outposts.flat().map((q) => {
    const g = group(scene, q.x, landHeight(q.i, q.x, q.z), q.z)
    cyl(g, wood, 3, 5, 0, 0.065, 0.14, 10.2)
    for (let j = 0; j < 3; j++)
      box(g, j === 1 ? cream : q.i ? '#328977' : '#b33723', 4.05, 9.75 - j * 0.48, 0, 2.13, 0.49, 0.092)
    bake(g)
    return { q, g }
  })
  const stores = [0, 1, 2].map(() => {
    const g = group(scene)
    for (const side of [-1, 1]) {
      cyl(g, '#b06935', side * 0.37, 0.39, 0, 0.45, 0.39, 1.23, 9).rotation.x = PI / 2
      for (const z of [-0.43, 0.43]) ring(g, wood, side * 0.37, 0.39, z, 0.422, 0.055)
    }
    cyl(g, wood, 0, 1.64, 0, 0.055, 0.077, 3.71)
    for (let j = 0; j < 3; j++)
      box(g, j === 1 ? cream : '#eb471a', 0.98, 3.51 - j * 0.38, 0, 2.04, 0.39, 0.07)
    for (const r of [1.27, 1.64]) ring(g, '#cafcee', 0, 0.11, 0, r, 0.057).rotation.x = PI / 2
    bake(g)
    return g
  })
  const rival = boat(scene, 0.83, 0)
  return (s, t, light, storm) => {
    const i = regionOf(s),
      tr = s.ship.trade
    for (const [j, bundle] of stores.entries()) {
      const pt = drift(s, i, j)
      bundle.visible =
        i < 2 &&
        s.port < 0 &&
        s.goal === 'outward' &&
        !s.ship.run &&
        !tr.approach &&
        !tr.crossing &&
        !(tr.salvage & (1 << j)) &&
        dist(s, pt) < 126
      if (bundle.visible) {
        bundle.position.set(pt.x, 0.18 + 0.15 * sin(t * 2 + j), pt.z)
        bundle.rotation.set(0.09 * cos(t + j), 0.25 * sin(t + j), 0.15 * sin(2 * t + j))
      }
    }
    rival.visible = false
    const arrival = tr.approach
    if (!arrival?.merchant && arrival?.racing && arrival.risk === 0 && s.port < 0) {
      const p = ports[i],
        d = 206 + 31 - arrival.elapsed * 9.3
      if (d > 32 && d < 235) {
        rival.visible = true
        const pos = channel(i, 17, d)
        rival.position.set(pos.x, 0, pos.z)
        floatHull(rival, t, i === 1 ? (PI * 4) / 3 : p.sign > 0 ? PI : 0, 0, storm)
      }
    }
    for (let j = 0; j < 2; j++) {
      const b = boats[j],
        q = traffic(j, s.time)
      b.visible = j === i && dist(s, q) < 128
      if (b.visible) {
        b.position.set(q.x, 0, q.z)
        floatHull(b, t, q.angle, 0, storm)
      }
      for (const [k, g] of stones[j].entries()) g.visible = j === i && dist(s, reefs[j][k]) < 274
      hosts[j].actor.visible = false
    }
    for (const { q, g } of pennants) {
      const d = dist(q, s)
      g.visible = q.i === i && d < 147
      const show = g.visible && d < (light ? 41 : 102)
      if (show && !jobs.has(q)) jobs.set(q, makeStop(scene, q))
      const stop = jobs.get(q)
      if (!stop) continue
      stop.hub.visible = show
      stop.spots.forEach((spot, j) => {
        const checked = tr.work?.key === q.key && tr.work.mask & (1 << j)
        spot.visible = show && (q.key === '1-1' || !checked)
        if (q.key === '1-1') spot.scale.y = checked ? 0.33 : 1 + 0.1 * sin(s.time * 2.75 + j * 1.9)
      })
      if (!show || d > 34) continue
      const npc = hosts[i]
      npc.actor.visible = true
      npc.actor.position.copy(stop.hub.position)
      npc.actor.rotation.y = Math.atan2(s.x - q.x, s.z - q.z)
      npc.animate(t, 0, 0, false, 0, 0, false, false, { greet: d < 7 })
    }
  }
}
