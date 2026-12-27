import * as T from 'three'
import { crowdPose } from './watch.js'
import { allPorts as ports, regionOf } from './coasts.js'
import { tile, roofs } from './parkour.js'
import { districtRoofs } from './roofline.js'
import { stations, watchSeed, workBoat } from './quay.js'
import { stevedores } from './stevedores.js'
import { consignments, carried } from './consignments.js'
import { handheld, group, box, rod, cyl, lathe, bake, cloth, surface } from './mesh.js'
import { benches, benchKey } from './bench.js'
import { workbench } from './benchArt.js'
import { parcel, washLines, fittings } from './portGoods.js'
import { passer, passing } from './citizen.js'
import { appearance } from './appearance.js'
import { dayPlan, localHour } from './daily.js'
import { launch } from './boatArt.js'

const { sin, cos, PI, hypot, min, max, abs } = Math
const V = T.Vector3
const dark = '#583226',
  rope = '#e2b473',
  pale = '#ffefc8',
  iron = '#3d3434'
const timber = surface('teak', '#d59062', 0.68, 1, 'xz')
const mix = (a, b, t) => a + (b - a) * t
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
function clothes(g, lines, r, j) {
  const w = min(3.65, r.w - 0.31),
    side = j % 2 ? 1 : -1
  // Span brackets over the street. Leave the ridge free for jumping.
  const anchor = tile(r, 0, r.d * side)
  const mount = group(g, anchor.x, anchor.y - 0.17, anchor.z)
  mount.rotation.y = Math.atan2(r.s, r.c) + (side < 0 ? PI : 0)
  const h = r.parapet ? 1.15 : 0.18
  for (const u of [-w, w]) {
    rod(mount, dark, [u, -0.68, -0.19], [u, h + 0.07, 1.1], 0.055, 0.03)
    rod(mount, rope, [u, -1.5, -0.42], [u, h, 0.94], 0.034)
  }
  lines.hang(mount, [-w, h, 0.99], [w, h, 1.02], j, Math.round(w * 1.6))
}

function sortingBoard(g, c, lip, lines) {
  const { top, nx, nz, r, side } = lip
  // Place a small scaffold beside the climb, on the downhill side of a pitched roof.
  const step = Math.sign(side) * (lip.along > 0 ? -1 : 1) * (abs(side) === 1 ? -1 : 1)
  const dx = nz * step,
    dz = -nx * step
  const places = [1.32, 2.13].map((k) => {
    const x = top.x + dx * k,
      z = top.z + dz * k
    return tile(r, (x - r.x) * r.c - (z - r.z) * r.s, (x - r.x) * r.s + (z - r.z) * r.c)
  })
  const y = max(...places.map((p) => p.y), top.y) + 0.08
  const rack = group(g, top.x + dx * 1.78, y, top.z + dz * 1.78)
  rack.rotation.y = Math.atan2(nx, nz)
  for (let j = 0; j < 5; j++) box(rack, timber, 0, -0.066, (j - 2) * 0.25, 2.32, 0.13, 0.239)
  for (const d of [-1, 1]) {
    for (const v of [-0.45, 0.45]) box(rack, dark, d * 1, -0.46, v, 0.081, 0.92, 0.081)
    rod(rack, dark, [d * 1, -0.14, -0.53], [d * 1, 2.39, -0.53], 0.052)
  }
  lines.hang(rack, [-1, 2.31, -0.5], [1, 2.31, -0.51], c.id, 2)
  const place = places[0]
  const stand = group(g, place.x, y, place.z)
  stand.rotation.y = rack.rotation.y
  cyl(stand, dark, 0, 0.269, 0.27, 0.28, 0.21, 0.54, 9)
  parcel(stand, c, 0, 0.54, 0.27, 0.87, true)
  return { x: places[1].x, y, z: places[1].z, yaw: Math.atan2(nx - 0.65 * dx, nz - 0.65 * dz) }
}

// A bamboo ladder with a strip of the house cloth marks the way up.
function wayUp(g, c, lip, ground) {
  const { edge, nx, nz, r } = lip
  const pad = r.pad ?? (r.i === 2 ? 0.17 : 0.57)
  const at = (u, out, y) => [edge.x + nx * out + nz * u, y, edge.z + nz * out - nx * u]
  const foot = 0.3 - pad,
    head = 0.1,
    top = edge.y + 0.74,
    rise = top - ground
  for (const u of [-0.29, 0.29])
    rod(g, '#d9ac5f', at(u, foot, ground - 0.08), at(u * 0.86, head, top), 0.05, 0.037)
  const steps = Math.round(rise / 0.37)
  for (let j = 1; j < steps; j++) {
    const f = j / steps,
      w = 0.38 - 0.05 * f
    rod(
      g,
      '#b47f3c',
      at(-w, mix(foot, head, f) + 0.035, ground + f * rise),
      at(w, mix(foot, head, f) + 0.035, ground + f * rise),
      0.027,
    )
    if (j % 2)
      for (const u of [-1, 1])
        box(g, rope, ...at(u * 0.28, mix(foot, head, f) + 0.03, ground + f * rise), 0.1, 0.075, 0.1)
  }
  cloth(
    g,
    c.dye,
    [
      at(0.3, head + 0.05, top - 0.06),
      at(0.62, head + 0.09, top - 0.1),
      at(0.33, head + 0.05, top - 0.86),
      at(0.56, head + 0.16, top - 0.98),
    ],
    [
      [0, 1, 2],
      [1, 3, 2],
      [0, 2, 1],
      [1, 2, 3],
    ],
  )
}

function shade(g, c, x, z, y) {
  const tent = group(g, x, y, z)
  const { id, dye, trim } = c
  const woven = [0, 6, 9, 10].includes(id)
  const painted = [1, 3, 4, 5, 6, 11].includes(id)
  const wood = surface('teak', '#d3a373', 0.7, 1)
  // The desk is level with the pier. Its outer edge rests on piles.
  for (const u of [-0.84, 0.84]) {
    box(tent, dark, u, -0.124, 0, 0.17, 0.24, 3.15)
    for (const v of [-1.32, 1.32]) {
      cyl(tent, wood, u, -1.22, v, 0.117, 0.13, 2.28, 8)
      rod(tent, dark, [u, -0.8, v], [u, -0.14, v * 0.53], 0.077)
    }
  }
  for (let j = -5; j <= 5; j++) box(tent, j % 2 ? timber : wood, 0, 0.012, j * 0.294, 2.16, 0.094, 0.284)
  for (const v of [-1.32, 1.32]) {
    box(tent, wood, -0.38, 0.885, v, 0.96, 0.144, 0.14)
    box(tent, dark, 0.06, 0.46, v, 0.105, 0.89, 0.109)
  }
  box(tent, wood, -0.84, 0.89, 0, 0.157, 0.16, 2.81)

  // A steep ridge carries the matting. Cloth can hang in a single slope
  // from a higher rear pole, with a stripe along its two free sides.
  const peak = [9, 10].includes(id) ? 0.96 : woven ? 0.58 : id === 5 ? 0.12 : 0.36
  const roof = (u) => 2.34 + (woven ? 0 : (1 - u) * 0.29) + peak * (1 - abs(u))
  const end = (u, v) => [u, roof(u), v]
  for (const v of [-1.32, 1.32]) {
    for (const side of [-1, 1]) {
      const u = side * 0.84,
        h = roof(u)
      if (painted) {
        box(tent, '#e3be8c', u, h / 2, v, 0.165, h, 0.165)
        for (const t of [0.19, h - 0.38]) {
          box(tent, dye, u, t, v, 0.222, 0.162, 0.222)
          box(tent, trim, u, t + 0.07, v, 0.228, 0.028, 0.228)
        }
      } else rod(tent, wood, [u, 0, v], [u, h + 0.026, v], 0.084, 0.063)
      rod(tent, dark, [u, h - 0.51, v], end(side * 0.41, v), 0.047, 0.042)
      rod(tent, wood, end(side * 1.12, v), end(0, v), 0.063, 0.057)
      // Crossed ties enclose the pole and rafter.
      for (const k of [-1, 1]) {
        const r = painted ? 0.124 : 0.083
        cyl(tent, k === 1 ? rope : pale, u, h - 0.145 + k * 0.023, v, r, r, 0.036, 8)
        const w = v + Math.sign(v) * (painted ? 0.086 : 0.069)
        rod(tent, rope, [u - k * 0.08, h - 0.19, w], [u + k * 0.09, h + 0.063, w], 0.015, 0.015, 4)
      }
    }
    if (woven) rod(tent, wood, [-0.84, 2.34, v], [0.84, 2.34, v], 0.046)
  }
  for (const u of [-1, 0, 1]) rod(tent, dark, end(u, -1.63), end(u, 1.63), 0.049)
  const cover = (u, v) => {
    const sag = 1 - (v / 1.32) ** 2
    const fold = (woven ? 0.012 : 0.024) * cos(v * 21 + u) - (woven ? 0.026 : 0.085) * sag
    return [u, roof(u) + 0.075 + fold * sin(PI * abs(u)), v]
  }
  const panels = woven ? 12 : 9
  for (let j = 0; j < panels; j++) {
    const a = (j / panels - 0.5) * 3.1,
      b = ((j + 1) / panels - 0.5) * 3.1,
      color = woven ? (j % 2 ? '#fad694' : '#edba73') : j % 2 ? pale : dye,
      mat = surface(woven ? 'cane' : 'canvas', color, 1.6, 1.2, 'xz')
    const points = [],
      faces = []
    for (let i = -4; i <= 4; i++) {
      const n = points.length
      points.push(cover(i / 4, a), cover(i / 4, b))
      if (i > -4) faces.push([n - 2, n - 1, n], [n - 1, n + 1, n])
    }
    cloth(tent, mat, points, faces)
    const lip = (v, d) => [1.025 + 0.08 * d, roof(1) + 0.075 - d, v]
    const drop = woven ? 0.14 : 0.218
    cloth(
      tent,
      color,
      [cover(1, a), cover(1, b), lip(a, drop), lip(b, drop), lip((a + b) / 2, drop + 0.076)],
      [
        [0, 1, 2],
        [1, 3, 2],
        [2, 3, 4],
      ],
    )
    for (let n = 0; n < (woven ? 4 : 1); n++) {
      const v = mix(a, b, (n + 0.5) / (woven ? 4 : 1))
      rod(
        tent,
        woven ? rope : trim,
        lip(v, drop),
        lip(v, drop + 0.169 + 0.056 * cos(j + n * 4)),
        0.018,
        0.009,
        4,
      )
    }
  }
  // Bound hems follow the roof's profile, visible from the head of the pier.
  for (const v of [-1.55, 1.55]) {
    for (const side of [-1, 1]) {
      const a = cover(side, v),
        b = cover(0, v)
      const down = ([x, h, z], drop) => [x, h - drop, z]
      cloth(
        tent,
        woven ? '#ad6a32' : dye,
        [a, b, down(a, 0.14), down(b, 0.14)],
        [
          [0, 1, 2],
          [1, 3, 2],
        ],
      )
      rod(tent, trim, down(a, 0.128), down(b, 0.128), 0.023)
    }
  }
  rod(tent, dark, [-0.84, roof(-1) - 0.05, -1.32], [-0.84, roof(-1) - 0.05, 1.32], 0.052)
  const back = roof(-1) - 0.56
  for (let j = -2; j <= 2; j++)
    box(tent, j % 2 ? trim : dye, -0.84, 0.51 + back / 2, j * 0.49, 0.041, back, 0.492)
  for (const h of [0.62, roof(-1) - 0.19]) box(tent, pale, -0.815, h, 0, 0.021, 0.043, 2.45)
}

// The stay runs to a bollard beside the landing, clear of the porter's load.
function stay(g, i, y, mast) {
  const p = ports[i],
    home = i < 3,
    stone = [3, 4, 7].includes(i)
  const x = p.x - (home ? 1.57 : stone ? 2.44 : 1.94),
    z = p.z + p.sign * (home ? 15.6 : stone ? 17.22 : 15.58)
  // The home piers and stone stairs already have posts (land.js and portArt.js).
  if (!home && !stone) {
    lathe(
      g,
      surface('teak', '#cf9765', 1.5, 1),
      x,
      y,
      z,
      [
        [0.172, -0.45],
        [0.172, 0.15],
        [0.132, 0.19],
        [0.125, 0.57],
        [0.167, 0.6],
        [0.169, 0.68],
        [0.137, 0.711],
        [0, 0.711],
      ],
      10,
    )
    for (const h of [0.14, 0.586]) cyl(g, iron, x, y + h, z, 0.171, 0.17, 0.05, 10)
  }
  const r = stone ? 0.23 : 0.147
  if (!home) {
    const turns = []
    for (let j = 0; j < 4; j++) {
      const h = 0.296 + 0.044 * j
      turns.push([r - 0.015, h - 0.024], [r + 0.017, h], [r + 0.012, h + 0.014])
    }
    lathe(g, rope, x, y, z, turns, 12)
  }
  rod(g, rope, mast, [x + r, y + (home ? 0.55 : 0.42), z], 0.024)
}

function make(scene, s, i, coast) {
  const p = ports[i],
    dir = p.sign,
    c = consignments[i],
    roll = watchSeed(s, i)
  const loc = stations(s, i),
    y = loc.boat.y
  const root = group(scene),
    town = group(root),
    yard = group(root)
  const fixed = group(yard),
    lines = washLines(town, c)
  const houses = [...roofs(i), ...districtRoofs(i).all].sort(
    (a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z),
  )
  let k = 0
  const balconies = []
  for (const [j, r] of houses.entries()) {
    if (r === loc.lip.r || (j + i) % 3 === 1) continue
    if (k >= (handheld ? 8 : 22) || hypot(r.x - p.x, r.z - p.z) > 97) break
    clothes(town, lines, r, i + j)
    if (k % 4 === 0) {
      const a = tile(r, -r.w * 0.41, 0),
        spot = group(town, a.x, a.y, a.z)
      spot.rotation.y = Math.atan2(r.s, r.c)
      box(spot, rope, 0, 0.055, 0, 2.98, 0.102, 1.05)
      for (let n = 0; n < 2; n++) parcel(spot, c, -1 + n * 0.64, 0.11, 0, 0.72, n === 0)
      balconies.push({
        x: a.x + 0.64 * r.c,
        y: a.y + 0.11,
        z: a.z - 0.64 * r.s,
        yaw: spot.rotation.y - PI / 2,
      })
    }
    k++
  }
  // Neighbouring households can share a washing line. Only span narrow
  // lanes with facing walls. Keep a cart's height clear below the clothes.
  if (i >= 3) {
    const occupied = new Set()
    for (const a of houses) {
      if (occupied.has(a) || a === loc.lip.r || hypot(a.x, a.z) > 74) continue
      let other,
        span = 12
      for (const b of houses) {
        const gap = b.x - b.w - (a.x + a.w)
        if (gap < 3 || gap > span || abs(a.z - b.z) > min(a.d, b.d) * 0.54) continue
        span = gap
        other = b
      }
      if (!other || occupied.has(other) || other === loc.lip.r) continue
      const b = other,
        h = min(5.16, a.eave - 0.15, b.eave - 0.15)
      const v = (a.z + b.z) * 0.5
      const start = [a.x + a.w - (a.pad ?? 0), h, v],
        end = [b.x - b.w + (b.pad ?? 0), h + 0.05, v + 0.2]
      lines.hang(town, start, end, occupied.size + i, min(7, Math.ceil(span * 0.75)))
      for (const pt of [start, end]) cyl(town, dark, ...pt, 0.065, 0.065, 0.26, 5)
      occupied.add(a)
      occupied.add(b)
      if (occupied.size >= (handheld ? 4 : 14)) break
    }
  }
  const sorter = sortingBoard(town, c, loc.lip, lines)
  wayUp(town, c, loc.lip, loc.climb.y)
  bake(town)
  const cloths = lines.finish()
  // Leave room behind the apothecary for Goa's stone wall.
  const rear = p.x - (i === 0 || i === 2 ? 2.26 : 1.97)
  shade(fixed, c, rear, loc.clerk.z, y)
  const artisan = benches[i]
  const bench = workbench(fixed, yard, c, rear - 0.038, y + 0.059, loc.clerk.z)
  const rackZ = p.z + dir * 14.76
  const tools = group(fixed, p.x + 1.114, y, rackZ - dir * 0.67)
  // Keep the spinner, jar rack and drying boards clear of the boardwalk.
  tools.scale.setScalar(0.88)
  fittings(tools, c, yard)
  const hull = launch(yard, i === 8 ? 'surf' : [0, 2, 6, 9].includes(i) ? 'yawl' : 'lighter', false, true)
  const { frame } = hull
  hull.blade.visible = hull.post.visible = hull.lineMesh.visible = false
  const { x: bx, z: bz } = workBoat(i)
  frame.position.set(bx, 0, bz)
  const postX = p.x - (i < 3 ? 1.65 : 2.09),
    postZ = p.z + dir * 20.91
  const rig = stevedores(yard, fixed, hull, c, p, y, postX, postZ, dayPlan(i).key)
  const { load } = rig
  passing.add(load)
  const ht = rig.top - 1.74
  stay(fixed, i, y, [postX, ht + 1.58, postZ])
  for (let j = 0; j < 4; j++)
    cloth(
      fixed,
      j % 2 ? c.trim : c.dye,
      [
        [postX, ht + 1.72 - j * 0.24, postZ],
        [postX, ht + 1.48 - j * 0.24, postZ],
        [postX - 0.8 + j * 0.16, ht + 1.47 - j * 0.19, postZ + 0.22],
      ],
      [[0, 1, 2]],
    )
  bake(fixed)
  const hands = []
  function person(parent, part, model, load = 'none') {
    const key = i + '-watch-' + part + '-' + s.seed
    const npc = passer(parent, appearance({ key, port: i, model, load }))
    hands.push(npc)
    return npc
  }
  const clerk = person(yard, 'ledger', artisan.model)
  clerk.look.craft = artisan.craft
  clerk.look.benchName = artisan.name
  clerk.root.position.copy(bench.moving.position)
  clerk.root.rotation.y = PI / 2
  const docker = person(yard, 'sling', 4),
    sailor = person(frame, 'deck', 6),
    winch = person(yard, 'windlass', 4)
  // They stand side-on along the narrow pier. Keep the centre open
  // and let a hard hit reach the slipping-line test at 44 cm.
  docker.root.userData.contactRadius = winch.root.userData.contactRadius = 0.43
  const crew = [sorter, ...balconies].map((pt, j) => {
    // The load and grip belong to the walker so they also survive the
    // change to the small rooftop silhouette. Inspect goods by the line.
    const cloth = j ? (i + j) % 2 : c.form === 'bolt' || c.form === 'print'
    const npc = person(town, 'roof' + j, j % 2 ? 4 : 5, cloth ? 'bolt' : 'basket')
    npc.root.position.set(pt.x, pt.y, pt.z)
    npc.root.rotation.y = pt.yaw
    return npc
  })
  function tick(s, t, storm, wide, light, game, grip) {
    cloths.time.value = t
    const d = hypot(s.x - p.x, s.z - postZ)
    yard.visible = d < (light ? 26 : 94) || wide > 0.21
    const hour = localHour(s)
    crew.forEach((npc, j) => {
      const dist = npc.root.position.distanceTo(new V(s.x, s.y, s.z))
      const near = wide < 0.33 && dist < (light ? 4.9 : 15)
      npc.root.visible =
        hour >= 5.6 + j * 0.39 &&
        hour < 19 - j * 0.32 &&
        wide < 0.56 &&
        dist < (light ? 21 : 54) &&
        (!light || j === 0 || dist < 14)
      if (!npc.root.visible) return
      const turn = t * 1.26 + j * 2.88
      npc.move(t, j, 0, near, 0.22 * cos(turn), (r) => {
        const inspect = ease(sin(turn), -0.63, 0.94)
        r.spine.rotation.y += 0.24 * cos(turn)
        r.spine.rotation.x += 0.18 * inspect - 0.035
        r.head.rotation.x += 0.15 + 0.41 * inspect
      })
    })
    if (!yard.visible) return
    const full = wide < 0.29 && d < (light ? 6.35 : 22)
    clerk.root.position.copy(bench.moving.position)
    clerk.root.rotation.y = PI / 2
    const busy = !s.company?.crew.some((q) => q.key === benchKey(s, i))
    const fleeing = busy && game && crowdPose(game, 'quay-clerk', clerk.root)
    const close = !!game?.atBench || (wide < 0.26 && hypot(s.x - rear, s.z - loc.clerk.z) < (light ? 5 : 17))
    bench.moving.visible = busy && !fleeing && !game?.fight && close
    if (fleeing || game?.fight) clerk.move(t, t * 14, 0.88, true)
    else if (busy)
      clerk.move(t, 3, 0, close, 0, (r) => bench.pose(r, t, game?.atBench ? s.time - game.benchSince : -10))
    rig.update(s, t, storm, coast, game, full, docker, sailor, winch, grip)
  }
  return {
    root,
    bench,
    hands,
    roll,
    tick,
    load,
    frame,
    dispose() {
      hands.forEach((w) => w.dispose())
      passing.delete(load)
      rig.dispose()
      root.traverse((m) => m.geometry?.dispose())
      cloths.dispose()
      root.removeFromParent()
    },
  }
}

export function workingPort(view, scene, s, t, storm, wide, light, hidden = false, coast, game) {
  let work = view.working
  const i = regionOf(s),
    p = ports[i]
  const good = carried(s)
  if (view.deckParcel?.id !== good?.id) {
    const old = view.deckParcel?.root
    old?.traverse((m) => m.geometry?.dispose())
    old?.removeFromParent()
    view.deckParcel = null
    if (good) {
      const bag = group(view.ship)
      parcel(bag, good, 0, 0, 0, 1.13)
      bake(bag)
      view.deckParcel = { root: bag, id: good.id }
    }
  }
  if (view.deckParcel) {
    // Beside the hatch, on whichever hull she has now.
    const { hull } = view.ship.userData
    view.deckParcel.root.position.set(...hull.on(-hull.hatch[2] - 0.45, hull.hatch[0] + 0.3))
  }
  if (hidden || s.country || !p || s.room || (hypot(s.x - p.x, s.z - p.z) > 188 && wide < 0.15)) {
    if (work) work.root.visible = false
    return
  }
  if (!work || work.roll !== watchSeed(s, i) || work.root.parent !== scene) {
    work?.dispose()
    view.working = work = make(scene, s, i, coast)
  }
  work.root.visible = true
  work.tick(s, t, storm, wide, light, game, view.people?.[s.id]?.grip)
  work.hands[0].root.visible = true
  for (const p of s.company?.crew ?? []) {
    const hand = work.hands.find((n) => n.look.key === p.key)
    if (hand) hand.root.visible = false
  }
}
