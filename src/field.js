import { reserve } from './velha.js'
import { banks } from './banks.js'
import {
  outerNames,
  outerStart,
  outerEnd,
  camp,
  cave,
  height,
  inland,
  site,
  trail,
  paths,
  ports,
  shore,
  falls,
} from './coasts.js'
import { onSight } from './sights.js'
import { clearOfBuildings, rng, dist, bearing } from './world.js'

export const flora = {
  coconut: [
    'Coconut palm',
    'Cocos nucifera',
    'Feathered fronds on a leaning trunk. Coir comes from the husk.',
  ],
  palmyra: [
    'Palmyra palm',
    'Borassus flabellifer',
    'Look for a fan of folded blades and a dark, straight trunk.',
  ],
  mango: ['Mango', 'Mangifera indica', 'Clusters of fruit hang below a broad crown.'],
  pandanus: ['Screw pine', 'Pandanus tectorius', 'Spirals of sword-shaped leaves above prop roots.'],
  kandi: ['Kandi', 'Prosopis cineraria', 'Small leaflets and a sparse crown in dry country.'],
  babul: ['Babul', 'Vachellia nilotica', 'Thorny branches and round yellow flowers near the river.'],
}
export const radius = { coconut: 3.9, palmyra: 2.5, mango: 4.2, pandanus: 1.65, kandi: 2.8, babul: 2.8 }
export const lookout = [
  [155, 10],
  [150, 8],
  [153, 8],
]
export const starts = [
  [36, 3],
  [57, -4],
  [60, 9],
]
// Clear ground next to the wool trail, in each coast's local coordinates.
export const clearings = [
  [60, 17],
  [58, 12],
  [78, 8],
]
export const stages = [
  'Find the shepherd’s fire',
  'Recover the wool bundle',
  'Return to the fire',
  'Search the rock passage',
  'Climb to the lookout',
  'Trail complete',
]
export const location = (i, uv) => {
  const p = site(i, ...uv)
  p.y = height(i, ...uv)
  return p
}
export const thief = (i, t) => {
  const u = 69 + 9 * Math.sin(t * 0.49 + i),
    v = trail(i, u) + 2.4 * Math.cos(t * 0.49 + i)
  return location(i, [u, v])
}
const shellSites = []
export function shells(i) {
  if (shellSites[i]) return shellSites[i]
  const row = []
  for (let u = 24; u < 266; u += 5) {
    for (const dir of [-1, 1]) {
      for (let v = 0; Math.abs(v) < 79; v += dir * 0.45) {
        const h = height(i, u, v)
        if (h > 0.29 && h < 0.59 && shore(i, u, v) > 1.1) {
          row.push(location(i, [u, v]))
          break
        }
      }
    }
  }
  return (shellSites[i] = row)
}
const plots = [],
  planted = []
export function vegetation(i) {
  if (plots[i]) return plots[i]
  const rand = rng(872 + i),
    list = [],
    grid = new Map()
  function plant(u, v, type, scale) {
    if (i === 1 && reserve(-u, v, radius[type] * scale)) return
    if (Math.abs(u - 174) < 18 && Math.abs(v - 5) < 17) return
    if (u > 183 && u < 245 && Math.abs(v - 6) < (i === 2 ? 16 : 20)) return
    if (banks[i].some(([x, z, , , , , name]) => name && Math.hypot(u - x, v - z) < 15)) return
    const p = location(i, [u, v]),
      space = radius[type] * scale
    if (
      !clearOfBuildings(i, p.x, p.z, space) ||
      p.y < 0.63 ||
      (Math.abs(v - trail(i, u)) < 2.2 + space * 0.32 && u > 12)
    )
      return
    if (Math.abs(u) < 23 && Math.abs(v) < 23) {
      if (Math.abs(p.x - ports[i].x) < 3 + space * 0.48 || Math.hypot(u, v) < 11 || Math.abs(u) < 4) return
    }
    if (
      Math.hypot(u - camp[i][0], v - camp[i][1]) < 9 ||
      Math.hypot(u - 31, v + 5) < 7 ||
      Math.hypot(u - 40, v - 13) < 6
    )
      return
    if (i && Math.abs(u - cave[i][0]) < 24 && Math.abs(v - cave[i][1]) < 7) return
    if (i === 1 && u > 45 && u < 74 && Math.abs(v + 5) < 5 + space) return
    if (i === 2 && u > 46 && u < 69 && Math.abs(v - 9) < 5) return
    if (i === 1 && falls.some(([x, z]) => Math.hypot(u - x, v - z) < 11)) return
    if (rings[i].some(([x, z]) => Math.hypot(x - u, z - v) < space + 1.6)) return
    if (Math.hypot(u - lookout[i][0], v - lookout[i][1]) < 6) return
    const slope =
      Math.abs(height(i, u + 0.7, v) - height(i, u - 0.7, v)) +
      Math.abs(height(i, u, v + 0.7) - height(i, u, v - 0.7))
    if (slope > 1.16) return
    const a = Math.floor(u / 6),
      b = Math.floor(v / 6)
    for (let x = a - 1; x <= a + 1; x++)
      for (let z = b - 1; z <= b + 1; z++) {
        if (grid.get(x * 100 + z)?.some((q) => dist(q, p) < 0.68 * (space + q.space))) return
      }
    const q = { ...p, u, v, type, scale, space, rot: rand() * 6.28 }
    list.push(q)
    const k = a * 100 + b
    if (!grid.has(k)) grid.set(k, [])
    grid.get(k).push(q)
  }
  if (i === 0) {
    plant(4.8, -15.2, 'coconut', 0.79)
    plant(-14.1, -8.8, 'palmyra', 0.92)
    plant(-9.8, -12.1, 'coconut', 0.82)
  }
  for (let j = 0; j < 4500; j++) {
    const u = j < 90 ? rand() * 46 - 20 : rand() * 202,
      v = j < 90 ? rand() * 42 - 21 : rand() * 152 - 74
    const near = shore(i, u, v) < 9
    let type
    if (i === 0) type = rand() < (near ? 0.75 : 0.27) ? 'coconut' : 'palmyra'
    if (i === 1) type = near ? (rand() < 0.45 ? 'coconut' : 'pandanus') : rand() < 0.74 ? 'mango' : 'pandanus'
    if (i === 2) type = u < 58 ? 'babul' : 'kandi'
    if (i !== 1 && rand() < (i === 2 ? 0.85 : 0.57)) continue
    plant(u, v, type, 0.68 + 0.58 * rand())
  }
  // Shade trees belong at the folds in the lane, clear of walls and roofing.
  for (const [u, v, scale] of [
    [169, -0.82, 0.92],
    [179.7, 0.42, 0.89],
    [187.6, 3.5, 1.1],
    [158.8, 10.4, 0.91],
    [169, 17.5, 0.81],
    [179.3, 18.3, 0.96],
    [171, 9.47, 0.76],
    [182.4, 9.7, 0.87],
  ]) {
    if (i === 2 && u !== 171 && u !== 179.7 && u !== 158.8) continue
    if (v > 15 && u === 169) continue
    if (i === 0 && u === 171) continue
    const type = i === 2 ? 'kandi' : i === 1 ? 'coconut' : u % 2 ? 'palmyra' : 'coconut'
    const p = location(i, [u, v])
    list.push({ ...p, u, v, type, scale, space: scale * radius[type], rot: u * 1.56 })
  }
  const extra = rng(3182 + i)
  for (let j = 0; j < 550; j++) {
    const u = 187 + extra() * 87,
      v = extra() * 77 - 32
    if (Math.abs(v - 6) < (i === 1 ? 21 : i === 0 ? 16 : 9) || Math.hypot(u - 253, v - 6) < 7) continue
    plant(
      u,
      v,
      i === 0 ? (j % 2 ? 'palmyra' : 'coconut') : i === 1 ? (j % 2 ? 'mango' : 'pandanus') : 'kandi',
      0.66 + 0.56 * extra(),
    )
  }
  // Reserve the central yard, the approaches and each work site before planting.
  for (const [x, z, l, w, a, , name] of banks[i]) {
    for (let n = 0; n < Math.round(l * w * (i ? 0.113 : 0.058)); n++) {
      const r = Math.sqrt(extra()),
        b = extra() * Math.PI * 2
      const u = x + r * (Math.cos(b) * l * Math.cos(a) - Math.sin(b) * w * Math.sin(a))
      const v = z + r * (Math.sin(b) * l * Math.cos(a) + Math.cos(b) * w * Math.sin(a))
      if (u >= -24 && u < 296 && v >= -80 && v <= 88) continue
      if (name && Math.hypot(u - x, v - z) < 16) continue
      if (!name && Math.sin(u * 0.137) + Math.cos(v * 0.16) < -0.7) continue
      const type = i
        ? extra() < 0.58
          ? 'mango'
          : extra() < 0.66
            ? 'coconut'
            : 'pandanus'
        : extra() < 0.54
          ? 'palmyra'
          : 'coconut'
      plant(u, v, type, 0.65 + 0.77 * extra())
    }
  }
  if (i === 1) {
    const roll = rng(19523)
    for (let k = 0; k < 6800; k++) {
      const x = roll() * 928 - 464,
        z = roll() * 351 - 320
      if (x < 0 && z > -80 && x > -300) continue
      const remote = z < -218 || x > 278 || x < -193
      if (remote && Math.sin(x * 0.044) + Math.cos(z * 0.083) < -0.65) continue
      if (!remote && roll() < 0.4) continue
      plant(-x, z, roll() < 0.44 ? 'coconut' : roll() < 0.83 ? 'mango' : 'pandanus', 0.62 + roll() * 0.82)
    }
  }
  if (i === 1) {
    const r = rng(333)
    // Palms in the forecourts and along the old quay.
    for (let j = 0; j < 600; j++) {
      const x = 32 + 210 * r(),
        z = -19 - r() * 184
      if (reserve(x, z, 2) || r() < 0.27) continue
      plant(-x, z, r() < 0.68 ? 'coconut' : 'mango', 0.82 + 0.56 * r())
    }
    for (let j = 0; j < 68; j++) {
      const x = 31 + r() * 105,
        z = 8.6 + 3.6 * r()
      plant(-x, z, 'coconut', 0.94 + 0.36 * r())
    }
  }
  if (i === 1) {
    // Gardens behind the street frontage share clearance and interaction
    // checks with the main woodland. Keep the principal lanes open.
    const garden = rng(6728)
    for (let j = 0; j < 3130; j++) {
      const x = garden() * 492 - 214,
        z = 13 - garden() * 271
      if (Math.abs(x) < 8 || (x < -12 && x > -82 && z > -38) || Math.hypot(x, z) < 22) continue
      if ([-144, -108, -76, -43, 91, 128, 161, 207].some((n) => Math.abs(x - n) < 2.6)) continue
      if ([-15, -49, -82, -116, -148, -187, -221].some((n) => Math.abs(z - n) < 2.38)) continue
      plant(-x, z, garden() > 0.16 ? 'mango' : 'coconut', 0.47 + 0.69 * garden())
    }
    for (let j = 0; j < 340; j++) {
      const x = garden() * 293 - 137
      const z = 13 - garden() * 50
      if (x > -82 && x < 25) continue
      plant(-x, z, 'mango', 0.64 + garden() * 0.68)
    }
  }
  const center = site(i, ...clearings[i])
  // Rocks keep clear of every tree first planted, so they stay put when a landmark takes the ground.
  planted[i] = list.filter(
    (q) =>
      dist(q, center) > 10 &&
      !banks[i].some(([x, z, , , , , name]) => {
        if (!name) return false
        const u = q.u - x,
          v = q.v - z
        return (
          Math.hypot(u, v) < 17 ||
          (Math.hypot(u, v) < 54 &&
            (Math.abs(u) < 2 ||
              Math.abs(v) < 4 ||
              Math.abs(u - v) < 3 ||
              Math.abs(u + v) < 3 ||
              Math.abs(v - u * 0.73) < 3))
        )
      }),
  )
  return (plots[i] = planted[i].filter(
    (q) => !onSight(i, q.x - ports[i].x, q.z - ports[i].z, 1 + q.space * 0.6),
  ))
}
export function stage(s, i = s.port) {
  return s.hikes?.[i] ?? 0
}
export function route(s, i) {
  const k = stage(s, i)
  const [u, v] = camp[i]
  const p =
    k === 1
      ? thief(i, s.time)
      : k === 3
        ? location(i, cave[i])
        : k === 4
          ? location(i, lookout[i])
          : k === 5
            ? ports[i].market
            : location(i, [u, v + 1.8])
  return {
    ...p,
    label:
      k === 5 ? 'Trail complete · back to market' : k === 3 && !i ? 'Find the castaway’s chest' : stages[k],
    hint: 'E',
    goal: 'hike' + i,
  }
}
export function fieldAction(g) {
  const s = g.s,
    i = s.port
  if (i < 0 || s.room || s.trial) return
  if (!s.survey?.includes(i) && dist(s, location(i, outerEnd[i])) < 3.3)
    return ['Open the route chest', 'survey']
  const k = stage(s)
  if (k < 5 && dist(s, route(s, i)) < (k === 1 ? 2.56 : 3.3))
    return [
      [
        'Talk to the shepherd',
        'Challenge the bandits',
        'Give back the wool',
        'Open the cache',
        'Mark the lookout',
      ][k],
      'trek',
    ]
  if (k < 3 && dist(s, location(i, cave[i])) < 2.8) return ['Read the mark on the chest', 'seal']
}
export function progress(g) {
  const s = g.s,
    i = s.port
  s.hikes ??= [0, 0, 0]
  let n = ++s.hikes[i]
  s.goal = 'hike' + i
  if (n === 2) {
    s.coins += 35
    s.earned += 35
  }
  if (n === 3) {
    s.coins += 30
    s.earned += 30
  }
  if (n >= 4) g.reward('pearl')
  g.emit('chime')
  g.notice(
    [
      '',
      '“A bandit took my wool! Catch up and challenge the gang.”',
      'Bundle recovered · 35 silver',
      '“Here’s the key. Follow the track.” · 30 silver',
      'A pearl! Look for the pennant on the ridge.',
      paths[i] + ' · second pearl earned',
    ][n],
  )
  g.emit('save')
}
export function gather(g) {
  const s = g.s,
    i = s.port
  if (i < 0 || s.room || s.trial || s.y > 1.5) return
  const pool = shells(i)
  const radius = s.kit?.head === 'straw' ? 2.12 : 1.06
  const j = pool.findIndex(
    (q, j) => Math.abs(q.x - s.x) < radius && dist(q, s) < radius && !s.shells?.includes(i + '-' + j),
  )
  if (j < 0) return
  const key = i + '-' + j
  s.shells ??= []
  if (s.shells.includes(key)) return
  s.shells.push(key)
  if (s.shells.length % 5 === 0) {
    g.reward('pearl')
    g.notice('Five shells traded for a pearl')
  } else {
    g.emit('pluck', 2)
    g.notice('Beach shells · ' + (s.shells.length % 5) + '/5')
  }
  g.emit('save')
}
export function outpost(i) {
  return { ...location(i, outerEnd[i]), label: outerNames[i], goal: 'outer' + i, hint: 'E' }
}
export function trailhead(g, i, outer = false) {
  const s = g.s
  const p = location(i, outer ? outerStart[i] : starts[i])
  const look = outer
    ? outpost(i)
    : i === 1
      ? site(1, 77, -6)
      : i === 2
        ? site(2, 80, -2)
        : site(i, ...camp[i])
  s.port = i
  Object.assign(s, p, {
    yaw: bearing(p, look),
    heading: bearing(p, look),
    goal: (outer ? 'outer' : 'hike') + i,
  })
  s.room = null
  s.trial = null
  g.local = null
  g.speed = g.jumpCount = g.vertical = g.roll = g.swing = 0
  g.reel = null
}

export const rings = [
  [
    [73, 10],
    [93, 23],
    [124, 14],
    [154, 14],
  ],
  [
    [81, -10],
    [95, 7],
    [143, 22],
    [155, 9],
  ],
  [
    [70, -5],
    [84, -10],
    [96, -6],
    [148, 16],
  ],
]
const thickets = []
export function trunk(i, x, z) {
  if (!thickets[i]) {
    const grid = (thickets[i] = new Map())
    for (const q of vegetation(i)) {
      const r = q.scale * (q.type === 'mango' ? 0.42 : 0.26) + 0.25
      for (let a = Math.floor(q.x - r); a <= q.x + r; a++)
        for (let b = Math.floor(q.z - r); b <= q.z + r; b++) grid.set(a * 1024 + b, { q, r })
    }
  }
  const h = thickets[i].get(Math.floor(x) * 1024 + Math.floor(z))
  return !!h && Math.hypot(h.q.x - x, h.q.z - z) < h.r
}
export function grapple(s) {
  if (s.port < 0 || s.trial || s.room || dist(s, ports[s.port]) < 42) return
  let best,
    d = s.kit?.item === 'coil' ? 24 : 20
  for (const coords of rings[s.port]) {
    const p = location(s.port, coords),
      r = dist(p, s)
    if (r < 3 || r > d || p.y < s.y - 2) continue
    if (Math.cos(bearing(s, p) - s.yaw) < 0.35) continue
    best = p
    d = r
  }
  return best
}
export function landing(s, i) {
  if (dist(s, ports[i]) < 34) return
  // Seek dry sand along the nearest reachable shoreline, including concave bays.
  for (let r = 2; r < 17; r += 0.45)
    for (let j = 0; j < 32; j++) {
      const a = s.heading + (j * Math.PI) / 16,
        x = s.x + r * Math.sin(a),
        z = s.z - r * Math.cos(a)
      const y = height(i, ...inland(i, x, z))
      if (y > 0.33 && y < 1.22 && !trunk(i, x, z)) return { x, y, z, heading: a }
    }
}

const cover = []
export function scatter(i) {
  if (cover[i]) return cover[i]
  vegetation(i)
  const { abs, hypot } = Math,
    rocks = [],
    blades = [],
    R = rng(518 + i)
  let n = 0
  for (let j = 0; j < 8700 && n < 5698; j++) {
    const u = R() * 199 + 16,
      v = R() * 144 - 66,
      y = height(i, u, v)
    if (
      (abs(u - 174) < 16 && abs(v - 5) < 15) ||
      hypot(u - 31, v + 5) < 4.7 ||
      hypot(u - 40, v - 13) < 3.3 ||
      y < 0.83 ||
      abs(v - trail(i, u)) < 2 ||
      (abs(u - 112) < 12 && abs(v - cave[i][1]) < 6) ||
      (abs(u - 48) < 5 && abs(v - 9) < 6)
    )
      continue
    if (
      i === 1 &&
      (falls.some(([x, z]) => hypot(u - x + 6, v - z) < 6.8 || (abs(u - x) < 4.8 && abs(v - z) < 4.2)) ||
        hypot(u - 55, v + 4) < 5.6)
    )
      continue
    const p = site(i, u, v)
    if ((i === 1 && reserve(-u, v, 1.75)) || !clearOfBuildings(i, p.x, p.z, 1.25)) continue
    if (
      abs(height(i, u + 1, v) - height(i, u - 1, v)) + abs(height(i, u, v + 1) - height(i, u, v - 1)) >
      2.23
    )
      continue
    if (j % 9 === 0) {
      let w = 0.2 + R() ** 3 * 1.8
      const turn = R() * 5
      if (
        !(u > 187 && abs(v - 6) < (i === 1 ? 21 : 17)) &&
        !rings[i].some(([x, z]) => hypot(u - x, v - z) < w + 1.1) &&
        abs(v - trail(i, u)) > w + 1.26 &&
        !planted[i].some((q) => dist(q, p) < w + 0.3)
      )
        rocks.push({ ...p, w, y, turn })
    }
    if (i === 2 && R() < 0.8) continue
    const h = (0.23 + R() ** 2 * 0.89) * [0.81, 1.66, 0.49][i]
    for (let a of [-1, 1]) {
      if (!(u > 187 && abs(v - 6) < (i === 1 ? 21 : 17)))
        blades.push({ ...p, y, h, angle: a * 0.8 + R() * 0.48, tilt: 0.27 * R() })
      n++
    }
  }

  const center = site(i, ...clearings[i])
  const built = (q, pad) => onSight(i, q.x - ports[i].x, q.z - ports[i].z, pad)
  for (let j = rocks.length - 1; j >= 0; j--)
    if (dist(rocks[j], center) < 6.5 + rocks[j].w) rocks.splice(j, 1)
  for (let j = blades.length - 1; j >= 0; j--) if (built(blades[j], 0.3)) blades.splice(j, 1)
  for (const b of blades) if (dist(b, center) < 6) b.h *= 0.26
  // Fixed vault stone beside the cart. Its position should survive changes to the scatter seed.
  if (i === 0) {
    const x = 21.39045,
      z = -7.15314
    for (let n = rocks.length - 1; n >= 0; n--)
      if (Math.hypot(rocks[n].x - x, rocks[n].z - z) < 1.9 + rocks[n].w) rocks.splice(n, 1)
    rocks.unshift({ x, z, y: height(i, x, z), w: 1.81549, turn: 1.35 })
  }
  // Loose cargo gathers stones from every outcrop, including those cleared for a landmark.
  const outcrops = [...rocks]
  for (let j = rocks.length - 1; j >= 0; j--) if (built(rocks[j], rocks[j].w)) rocks.splice(j, 1)
  const grid = new Map()
  for (const b of rocks) {
    if (b.w < 0.87) continue
    for (let x = Math.floor(b.x - b.w - 0.35); x <= b.x + b.w + 0.35; x++)
      for (let z = Math.floor(b.z - b.w - 0.35); z <= b.z + b.w + 0.35; z++) {
        const key = x * 1024 + z
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(b)
      }
  }
  return (cover[i] = { rocks, blades, grid, outcrops })
}
export function stoneAt(i, x, z, margin = 0.21) {
  const list = scatter(i).grid.get(Math.floor(x) * 1024 + Math.floor(z))
  return list?.find((b) => Math.hypot(b.x - x, b.z - z) < b.w * 0.82 + margin)
}
