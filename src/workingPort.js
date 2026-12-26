import * as T from 'three'
import { crowdPose } from './watch.js'
import { allPorts as ports, regionOf } from './coasts.js'
import { tile, roofs } from './parkour.js'
import { districtRoofs } from './roofline.js'
import { stations, watchSeed, workBoat } from './quay.js'
import { consignments, carried } from './consignments.js'
import { handheld, group, box, rod, cyl, bake, cloth, surface } from './mesh.js'
import { parcel, table, washLines, fittings } from './portGoods.js'
import { reach } from './gesture.js'
import { passer, passing } from './citizen.js'
import { appearance } from './appearance.js'
import { floatHull } from './vessels.js'
import { launch } from './boatArt.js'

const { sin, cos, PI, hypot, min, max, abs } = Math
const V = T.Vector3,
  up = new V(0, 1, 0)
const dark = '#583226',
  rope = '#e2b473',
  pale = '#ffefc8',
  iron = '#3d3434'
const timber = surface('teak', '#d59062', 0.68, 1, 'xz')
const mix = (a, b, t) => a + (b - a) * t
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
function tie(line, a, b) {
  line.position.lerpVectors(a, b, 0.5)
  line.scale.y = a.distanceTo(b)
  line.quaternion.setFromUnitVectors(up, b.sub(a).normalize())
}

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
  for (const v of [-1.32, 1.32]) {
    for (const u of [-0.76, 0.77]) rod(tent, dark, [u, -0.28, v], [u, 2.55 - u * 0.29, v], 0.052, 0.039)
    rod(tent, rope, [-0.96, 2.74, v], [0.99, 2.21, v], 0.046)
    rod(tent, dark, [-0.77, 1.95, v], [-0.14, 2.52, v], 0.036)
  }
  const arch = [1, 3, 4, 5, 6, 11].includes(c.id)
  const woven = [0, 6, 9, 10].includes(c.id)
  if (arch) {
    const plaster = [1, 3, 11].includes(c.id) ? '#f4d8a2' : '#e2bd96'
    for (const v of [-1.28, 1.28]) {
      box(tent, plaster, 0.8, 1.04, v, 0.17, 2.11, 0.185)
      for (const h of [0.21, 1.83]) box(tent, c.dye, 0.8, h, v, 0.25, 0.15, 0.257)
      // Short brackets, carved deeper near the head of the post.
      for (let k = 0; k < 3; k++)
        box(tent, plaster, 0.79, 1.83 + k * 0.116, v * (0.97 - 0.033 * k), 0.19, 0.111, 0.199 + 0.13 * k)
    }
    box(tent, c.dye, 0.79, 2.11, 0, 0.25, 0.138, 2.85)
    for (let j = -6; j <= 6; j++)
      box(tent, c.trim, 0.921, 2.112, j * 0.193, 0.018, 0.072, 0.074).rotation.x = 0.78
  }
  for (let j = 0; j < 11; j++) {
    const a = -1.43 + j * 0.26,
      b = a + 0.258,
      k = woven
        ? surface('cane', j % 2 ? '#d89147' : '#f4cc85', 1, 0.76, 'xz')
        : arch
          ? j % 2
            ? '#9b4831'
            : '#b55c37'
          : j % 2
            ? c.dye
            : pale
    if (woven)
      for (let n = 0; n < 3; n++)
        rod(
          tent,
          n % 2 ? rope : '#ac6f31',
          [0.98, 2.14, a + n * 0.082],
          [1.03, 1.91 - 0.14 * sin(n * j), a + n * 0.082],
          0.032,
          0.012,
          4,
        )
    cloth(
      tent,
      k,
      [
        [-0.98, 2.78, a],
        [-0.98, 2.78, b],
        [0.13, 2.31, a],
        [0.13, 2.31, b],
        [0.98, 2.21, a],
        [0.98, 2.21, b],
        [0.98, 2.04, a],
        [0.98, 2.04, b],
        [1, 1.94, (a + b) / 2],
      ],
      [
        [0, 1, 2],
        [1, 3, 2],
        [2, 3, 4],
        [3, 5, 4],
        [4, 5, 6],
        [5, 7, 6],
        [6, 7, 8],
      ],
    )
  }
  // Deep fabric at the back catches light under the awning.
  for (let j = -2; j <= 2; j++) box(tent, j % 2 ? c.trim : c.dye, -0.763, 1.6, j * 0.48, 0.041, 1.95, 0.47)
  for (const h of [0.79, 2.37]) box(tent, pale, -0.739, h, 0, 0.021, 0.043, 2.39)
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
  // The ledger desk faces the central lane, set back from the boarding stop.
  const rear = p.x - (i < 3 ? 2.26 : 1.97)
  shade(fixed, c, rear, loc.clerk.z, y)
  table(fixed, c, rear + 0.52, y, loc.clerk.z)
  box(fixed, timber, rear, y - 0.158, loc.clerk.z, 2.16, 0.358, 3.25)
  for (const v of [-1.38, 1.38])
    for (const u of [-0.86, 0.86])
      cyl(fixed, dark, rear + u, y - 1.22, loc.clerk.z + v, 0.104, 0.109, 2.26, 6)
  const rackZ = p.z + dir * 14.76
  const tools = group(fixed, p.x + 1.114, y, rackZ - dir * 0.67)
  // Keep the spinner, jar rack and drying boards clear of the boardwalk.
  tools.scale.setScalar(0.88)
  fittings(tools, c)
  const hull = launch(yard, i === 8 ? 'surf' : [0, 2, 6, 9].includes(i) ? 'yawl' : 'lighter')
  const { frame } = hull
  hull.blade.visible = hull.post.visible = hull.lineMesh.visible = false
  const { x: bx, z: bz } = workBoat(i)
  frame.position.set(bx, 0, bz)
  const stow = group(frame)
  for (let j = 0; j < 2; j++) parcel(stow, c, 0, 0.25, -1.9 + j * 0.69, 1.04)
  bake(stow)
  const postX = p.x - (i < 3 ? 1.65 : 2.09),
    postZ = p.z + dir * 20.91
  const endX = p.x - 1.02,
    endZ = p.z + dir * 19.28
  const ht = y + 3.62
  const hub = new V(postX, ht, postZ)
  const far = new V(bx, ht, bz),
    near = new V(endX, ht, endZ)
  // A stayed cargo yard and sheave above the lighter.
  rod(fixed, timber, [postX, -0.74, postZ], [postX, ht + 1.74, postZ], 0.166, 0.094, 9)
  for (const h of [y + 0.5, ht - 0.12, ht + 0.09, ht + 1.48])
    for (let j = 0; j < 3; j++) cyl(fixed, rope, postX, h + 0.054 * j, postZ, 0.165, 0.165, 0.043)
  for (const point of [near, far]) {
    const extend = point.clone().lerp(hub, -0.085)
    rod(fixed, dark, hub.toArray(), extend.toArray(), 0.131, 0.095)
    rod(fixed, rope, [postX, ht + 1.52, postZ], point.toArray(), 0.026)
    rod(fixed, dark, [postX, ht - 1.52, postZ], point.clone().lerp(hub, 0.57).toArray(), 0.074, 0.052)
  }
  rod(fixed, rope, [postX, ht + 1.58, postZ], [p.x - 1.51, y + 0.36, p.z + dir * 15.58], 0.024)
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
  const load = group(yard)
  parcel(load, c, 0, 0, 0, 0.96)
  bake(load)
  passing.add(load)
  const sling = group(yard)
  for (const side of [-1, 1]) rod(sling, rope, [0, 0, side * 0.27], [0, 0.38, 0], 0.018)
  cyl(sling, iron, 0, 0.35, 0, 0.065, 0.065, 0.14, 8)
  bake(sling)
  const fall = cyl(yard, rope, 0, 0, 0, 0.018, 0.018, 1, 5),
    hawser = cyl(yard, rope, 0, 0, 0, 0.024, 0.024, 1, 5)
  const pulley = group(yard)
  for (const u of [-1, 1]) rod(pulley, iron, [u * 0.06, 0, 0], [u * 0.1, 0, 0], 0.126, 0.126)
  cyl(pulley, rope, 0, 0, 0, 0.079, 0.079, 0.12)
  bake(pulley)
  const hands = []
  function person(parent, part, model) {
    const key = i + '-watch-' + part + '-' + s.seed
    const npc = passer(parent, appearance({ key, port: i, model, load: 'none' }))
    hands.push(npc)
    return npc
  }
  const clerk = person(yard, 'ledger', i % 3 ? 5 : 3)
  clerk.root.position.set(rear - 0.305, y, loc.clerk.z)
  clerk.root.rotation.y = PI / 2
  const docker = person(yard, 'sling', 4),
    sailor = person(frame, 'deck', 6)
  sailor.root.position.set(0, 0.15, 0.77)
  sailor.root.rotation.y = PI
  const crew = [sorter, ...balconies].map((pt, j) => {
    const npc = person(town, 'roof' + j, j % 2 ? 4 : 5)
    npc.root.position.set(pt.x, pt.y, pt.z)
    npc.root.rotation.y = pt.yaw
    return npc
  })
  function pose(rig, bend, work, hands) {
    const { spine, head, hips, arms } = rig
    spine.rotation.x += bend
    hips.position.y -= bend * 0.17
    head.rotation.x += bend * 0.41 + 0.09 * sin(work)
    for (const a of arms) reach(a, new V(a.s * 0.241, 0.115 + 0.065 * sin(work + a.s), 0.393), hands)
  }
  function tick(s, t, storm, wide, light, game) {
    cloths.time.value = t
    const d = hypot(s.x - p.x, s.z - postZ)
    yard.visible = d < (light ? 26 : 94) || wide > 0.21
    crew.forEach((npc, j) => {
      const dist = npc.root.position.distanceTo(new V(s.x, s.y, s.z))
      const near = wide < 0.33 && dist < (light ? 4.9 : 15)
      npc.root.visible = wide < 0.56 && dist < (light ? 21 : 54) && (!light || j === 0 || dist < 14)
      if (!npc.root.visible) return
      const turn = t * 1.6 + j * 2.88,
        bend = 0.17 + 0.41 * ease(sin(turn), -0.63, 0.94)
      npc.move(t, j, 0, near, 0.15 * cos(turn), (r) => pose(r, bend, turn * 2, 0.93))
    })
    if (!yard.visible) return
    floatHull(frame, t, dir === 1 ? 0 : PI, 0, storm, coast)
    frame.position.y += 0.055
    frame.updateMatrix()
    const full = wide < 0.29 && d < (light ? 6.35 : 22)
    clerk.root.position.set(rear - 0.305, y, loc.clerk.z)
    clerk.root.rotation.y = PI / 2
    if (game && crowdPose(game, 'quay-clerk', clerk.root)) clerk.move(t, t * 14, 0.88, true)
    else
      clerk.move(
        t,
        3,
        0,
        wide < 0.26 && hypot(s.x - rear, s.z - loc.clerk.z) < (light ? 5 : 17),
        0.34 * sin(t),
        (r) => pose(r, 0.21 + 0.14 * sin(t), t * 4, 0.76),
      )
    // One parcel makes the whole journey. The return half reverses the handoff.
    const beat = (t + (roll & 256 ? 0 : 11)) % 22
    const a = 11 - abs(11 - beat)
    const lift = ease(a, 0.32, 2.3),
      slide = ease(a, 2.19, 4.28),
      lower = ease(a, 4.21, 5.73)
    const walk = ease(a, 6, 10.35),
      bend = ease(a, 10, 10.94)
    const handover = ease(a, 5.14, 6.04) * (1 - bend)
    const deck = new V(0, 0.32, 0).applyMatrix4(frame.matrix)
    const hook =
      slide < 0.69 ? far.clone().lerp(hub, slide / 0.69) : hub.clone().lerp(near, (slide - 0.69) / 0.31)
    const top = hook.clone()
    top.y -= 0.13
    pulley.position.copy(top)
    const carryY = y + 1.0
    const rise = mix(mix(deck.y, ht - 1.48, lift), carryY, lower)
    load.position.set(mix(deck.x, hook.x, lift), rise, mix(deck.z, hook.z, lift))
    load.position.y -= 0.88 * bend
    load.position.z -= dir * walk * 4.74
    load.rotation.y = 0.085 * sin(t * 2.9) * lift * (1 - lower)
    const loose = ease(a, 5.68, 6.91)
    sling.position.set(hook.x, rise + 0.474 + loose * 0.96, hook.z)
    tie(fall, top, sling.position.clone().addScaledVector(up, 0.38))
    tie(hawser, new V(postX, y + 0.33, postZ), new V(0.53, 0.47, -1.21).applyMatrix4(frame.matrix))
    sailor.move(t, 1, 0, full && (!light || hypot(s.x - bx, s.z - bz) < 5.1), 0.16 * sin(t * 1.4), (r) =>
      pose(r, 0.06 + 0.67 * (1 - lift), t * 3, 0.4 + 0.6 * (1 - lift)),
    )
    const stride = 4.74 * walk
    docker.root.position.set(endX, y, endZ - dir * (stride - 0.035) + dir * 0.433)
    docker.root.rotation.y = dir > 0 ? PI : 0
    if (game && crowdPose(game, 'quay-hand', docker.root)) {
      load.position.y -= handover * 0.92
      docker.move(t, t * 14, 0.88, true)
      return
    }
    docker.move(t, 4.24 * stride, Math.sin(PI * walk) * 0.59, full, 0.34 * (1 - handover) * sin(t), (r) => {
      pose(r, 0.065 + 0.82 * bend, t * 0.98, 0.39 + 0.61 * handover)
      r.hips.position.y -= 0.25 * bend
      for (const l of r.legs) {
        l.thigh.rotation.x -= 0.79 * bend
        l.shin.rotation.x += 1.14 * bend
      }
    })
  }
  return {
    root,
    hands,
    roll,
    tick,
    load,
    frame,
    dispose() {
      hands.forEach((w) => w.dispose())
      passing.delete(load)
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
  work.tick(s, t, storm, wide, light, game)
  for (let j = 0; j < 3; j++) work.hands[j].root.visible = true
  for (const p of s.company?.crew ?? []) {
    const hand = work.hands.find((n) => n.look.key === p.key)
    if (hand) hand.root.visible = false
  }
}
