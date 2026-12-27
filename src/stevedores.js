import * as T from 'three'
import { group, cyl, box, ring, rod, lathe, cloth, bake, handheld, material } from './mesh.js'
import { parcel } from './portGoods.js'
import { quayDay } from './daily.js'
import { floatHull } from './vessels.js'
import { reach } from './gesture.js'
import { crowdPose } from './watch.js'
import { dockDrop, slingCycle } from './dockIncident.js'
import { waveHeight } from './tide.js'

const { PI, sin, cos, atan2, hypot, sqrt, min, max } = Math
const V = T.Vector3,
  up = new V(0, 1, 0)
const wood = '#994d25',
  dark = '#542c20',
  straw = '#ecc77c',
  line = '#e4af62',
  tar = '#3e2a26',
  bone = '#ffebc6'
const mix = (a, b, k) => a + (b - a) * k
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const at = (x, y, z) => new V(x, y, z)

// Small slatted cradles can be lifted without the bindings cutting the goods.
// Each cradle carries a trade lot. The poles are shortened to clear the next load.
function freight(g, c, key) {
  g.userData.street = true
  const { dye, trim } = c
  const pole = key === 11 || key === 24
  let marked = false
  const ties = pole ? 0.29 : 0.22
  const h = pole ? 0.54 : 0.53
  for (const d of [-1, 1]) {
    box(g, wood, d * 0.145, 0.035, 0, 0.272, 0.064, 0.643)
    box(g, dark, 0, 0.073, d * ties, 0.59, 0.044, 0.064)
  }
  const goods = group(g, 0, 0.092, 0)
  if (key === 1 || key === 10) {
    const r = key === 10 ? 0.064 : 0.048
    const turns = key === 10 ? 3 : 4
    for (let j = 0; j < turns; j++)
      ring(goods, j % 2 ? line : '#cc8433', 0, r * (1 + 1.92 * j), 0, 0.22, r).rotation.x = PI / 2
    for (const d of [-1, 1]) box(goods, dye, d * 0.215, 0.192, 0, 0.136, 0.396, 0.083)
  } else if (pole) {
    const cane = key === 24
    const n = cane ? 5 : 3
    const r = 0.267 / n
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n - j; k++) {
        const x = (2 * k + j + 1 - n) * r,
          y = r * (1 + 1.74 * j),
          length = 0.726 - 0.033 * sin(3 * j + 2 * k)
        rod(
          goods,
          cane ? (j % 2 ? line : '#d59943') : j % 2 ? dark : '#8b4c2f',
          [x, y, -length],
          [x, y, length],
          r * 0.98,
          r * 0.89,
          6,
        )
        if (!handheld)
          for (const d of [-1, 1])
            rod(goods, straw, [x, y, length * d], [x, y, d * (length + 0.006)], r * 0.79, r * 0.79, 6)
      }
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        rod(goods, dye, [s * 0.269, 0, d * 0.46], [0, 0.464, d * 0.46], 0.027, 0.027, 5)
    goods.scale.z = 0.5
  } else if (key === 5) {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.173
      for (const d of [-1, 1]) {
        const coil = ring(goods, d === 1 ? bone : '#edcc9d', x, 0.133, 0.053 * d, 0.133, 0.064)
        coil.rotation.y = PI / 2
        coil.scale.x = 1.4
      }
      box(goods, dye, x, 0.146, 0, 0.143, 0.303, 0.089)
    }
  } else if (key === 16 || key === 26) {
    lathe(
      goods,
      '#c08744',
      0,
      0,
      0,
      [
        [0.208, 0],
        [0.28, 0.17],
        [0.264, 0.394],
        [0.213, 0.411],
        [0, 0.419],
      ],
      10,
    )
    for (let j = 1; j < 6; j++) {
      const r = 0.28 - (0.04 * Math.abs(j - 3)) / 3
      cyl(goods, j === 4 ? dye : straw, 0, j * 0.069, 0, r + 0.009, r + 0.014, 0.032, 10)
    }
    box(goods, trim, 0, 0.415, 0, 0.106, 0.027, 0.47)
  } else if (handheld && [2, 17, 19].includes(key)) {
    // The windlass sling already has lashings, so use the roll ends and
    // spindles to distinguish stacked cloth without a second set of ropes.
    for (let j = 0; j < 3; j++) {
      const x = j === 2 ? 0 : j ? 0.118 : -0.118,
        y = j === 2 ? 0.313 : 0.114
      rod(goods, [dye, bone, trim][j], [x, y, -0.33], [x, y, 0.33], 0.114, 0.114, 7)
      for (const d of [-1, 1])
        rod(goods, j === 1 ? dye : bone, [x, y, d * 0.254], [x, y, d * 0.288], 0.118, 0.118, 7)
      box(goods, wood, x, y, 0, 0.061, 0.061, 0.692)
    }
  } else {
    marked = true
    const form =
      key === 2 || key === 19 ? 'print' : key === 17 ? 'bolt' : key === 13 || key === 21 ? 'sack' : 'case'
    const pkg = parcel(goods, { form, dye: key === -1 ? '#487277' : dye, trim }, 0, 0, 0, 0.86)
    pkg.rotation.y = PI / 2
    if (form === 'sack') pkg.scale.y = 0.68
    if (key === -1) pkg.scale.y = 0.76
  }
  for (const d of [-1, 1]) {
    rod(g, straw, [d * 0.294, 0.038, -ties], [d * 0.294, h, -ties], 0.017, 0.017, 4)
    rod(g, straw, [d * 0.294, 0.038, ties], [d * 0.294, h, ties], 0.017, 0.017, 4)
    rod(g, straw, [-0.294, h, d * ties], [0.294, h, d * ties], 0.021, 0.021, 4)
    if (d > 0 && marked) continue
    box(g, bone, d * 0.298, 0.25, ties, 0.018, 0.148, 0.152).rotation.x = 0.15
    box(g, key === -1 ? '#487277' : dye, d * 0.31, 0.25, ties, 0.017, 0.081, 0.081).rotation.x = PI / 4
  }
  // The stationary parcels travel together in one batch per material.
  if (handheld)
    g.traverse((m) => {
      if (m.isMesh && m.material.userData.cut) m.material = material(m.material.color)
    })
  bake(g)
  return { ties, h }
}

function lots(yard, c, key) {
  const moving = group(yard),
    { ties, h } = freight(moving, c, key)
  const rest = moving.children.map((m) => {
    const o = new T.InstancedMesh(m.geometry, m.material, 6)
    o.count = 0
    o.frustumCulled = false
    o.castShadow = o.receiveShadow = true
    yard.add(o)
    return o
  })
  let count = 0
  return {
    moving,
    h,
    ties,
    put(matrix) {
      for (const mesh of rest) mesh.setMatrixAt(count, matrix)
      count++
    },
    finish() {
      for (const mesh of rest) {
        mesh.visible = !!count
        mesh.count = count
        mesh.instanceMatrix.needsUpdate = true
      }
      count = 0
    },
    dispose() {
      for (const mesh of rest) mesh.dispose()
    },
  }
}

// Three outbound lifts correspond to the three debits in the merchant's book.
// Morning boats instead bring six small cases ashore in two tiers.
export function stevedores(yard, fixed, hull, c, p, y, postX, postZ, key) {
  const { frame, L, B } = hull,
    i = c.id,
    dir = p.sign
  const cargo = lots(yard, c, key),
    imports = lots(yard, c, -1)
  const load = group(yard)
  load.add(cargo.moving, imports.moving)
  // Use the same geometry if a case is still afloat when the next lift starts.
  const adrift = group(yard)
  adrift.add(cargo.moving.clone(), imports.moving.clone())
  adrift.visible = false
  const rackX = p.x - 1.052
  const shelf = (j) => at(rackX, y + 0.635, p.z + dir * (15.96 + j * 0.756))
  const slot = (j) => at(-0.156 * dir, 0.535, (1 - j) * 0.756)
  const rack = group(fixed, rackX, y, shelf(2.5).z)
  for (const side of [-1, 1]) {
    box(rack, dark, side * 0.236, 0.511, 0, 0.102, 0.176, 4.61)
    for (const z of [-2.1, 0, 2.1]) box(rack, wood, side * 0.236, 0.261, z, 0.127, 0.551, 0.129)
  }
  for (let j = -7; j <= 7; j++) box(rack, j % 2 ? wood : '#b96932', 0, 0.581, j * 0.302, 0.702, 0.104, 0.291)
  for (let j = 0; j < 6; j++) box(rack, c.dye, 0.355, 0.587, (j - 2.5) * 0.756, 0.024, 0.103, 0.21)
  // Raised boards, a furled sail along the rail and a pennant at the bow.
  const boards = group(frame)
  const bow = L * 0.686
  for (let j = -5; j <= 5; j++)
    box(boards, j % 2 ? '#ce8b48' : '#b9703b', 0, 0.486, j * 0.219, 1.45, 0.098, 0.21)
  for (const d of [-1, 1]) box(boards, dark, d * 0.503, 0.319, 0, 0.125, 0.271, 2.37)
  rod(boards, wood, [0, 0.11, bow], [0, 2.12, bow], 0.055, 0.038)
  for (const d of [-1, 1])
    rod(boards, line, [0, 1.83, bow], [d * B * 0.91, 0.517, bow * 0.48], 0.014, 0.014, 4)
  for (let j = 0; j < 3; j++) {
    const point = (u, v) => [
      u * 0.28,
      2.09 - v * (0.38 - 0.11 * u) - 0.064 * sin(1.5 * u),
      bow + sin(u) * 0.16,
    ]
    cloth(
      boards,
      j === 1 ? c.trim : c.dye,
      [point(j, 0), point(j, 1), point(j + 1, 1), point(j + 1, 0)],
      [
        [0, 1, 2],
        [0, 2, 3],
      ],
    )
  }
  const rail = -dir * B * 0.88
  rod(boards, bone, [rail, 0.614, -1.42], [rail, 0.613, 1.39], 0.092, 0.081, 7)
  for (const z of [-1.2, -0.5, 0.5, 1.2])
    rod(boards, c.dye, [rail, 0.614, z - 0.026], [rail, 0.614, z + 0.026], 0.099, 0.099, 7)
  bake(boards)
  const pivot = at(postX, y + 0.87, postZ)
  const length = i === 9 ? 7.54 : 5.81
  const top = y + length + 1.4
  rod(fixed, dark, [postX, -0.74, postZ], [postX, top, postZ], 0.17, 0.096, 9)
  for (const h of [y + 0.69, y + 1.09, top - 0.36, top - 0.23])
    cyl(fixed, line, postX, h, postZ, 0.176, 0.176, 0.081, 8)
  const boom = group(yard)
  cyl(boom, '#ae6733', 0, length * 0.5, 0, 0.081, 0.136, length + 0.24, 9)
  rod(boom, line, [0.14, 0.12, 0], [0.14, length, 0], 0.021, 0.021, 5)
  for (const h of [0.18, 0.28, length - 0.16, length - 0.07]) {
    const r = h > 1 ? 0.106 : 0.149
    cyl(boom, h === 0.18 ? tar : straw, 0, h, 0, r, r, 0.073, 8)
  }
  for (const d of [-1, 1]) rod(boom, dark, [0, length, d * 0.048], [0, length, d * 0.102], 0.146, 0.146, 8)
  bake(boom)
  boom.position.copy(pivot)
  rod(fixed, line, [postX + 0.289, y + 1.14, postZ], [postX + 0.118, y + 0.88, postZ], 0.033, 0.033, 6)
  const ropes = group(yard)
  const lines = [line, line, line, straw].map((color, j) =>
    cyl(ropes, color, 0, 0, 0, j ? 0.023 : 0.028, j ? 0.023 : 0.028, 1, 5),
  )
  const sling = group(yard)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) rod(sling, straw, [x * 0.294, 0, z * 0.22], [0, 0.412, 0], 0.02, 0.018, 5)
  for (const d of [-1, 1]) box(sling, dark, d * 0.04, 0.456, 0, 0.051, 0.174, 0.143)
  cyl(sling, tar, 0, 0.421, 0, 0.074, 0.074, 0.124, 7)
  bake(sling)
  const crank = group(yard, postX + 0.289, y + 1.14, postZ)
  rod(crank, line, [0, 0, -0.23], [0, 0, 0.23], 0.106, 0.106, 9)
  for (const d of [-1, 1]) {
    const z = d * 0.214
    rod(crank, wood, [0, 0, z], [0, 0, z + d * 0.036], 0.184, 0.184, 10)
    rod(crank, dark, [0, 0, z], [d * 0.167, 0, z], 0.037, 0.037, 6)
    rod(crank, straw, [d * 0.167, 0, z], [d * 0.167, 0, z + d * 0.121], 0.024, 0.024, 6)
    box(fixed, dark, postX + 0.285, y + 0.568, postZ + d * 0.171, 0.079, 1.14, 0.076)
  }
  bake(crank)
  const mast = at(postX, top - 0.23, postZ)
  function tie(index, a, b) {
    const m = lines[index]
    m.position.lerpVectors(a, b, 0.5)
    m.scale.y = a.distanceTo(b)
    m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
  }
  function update(s, t, storm, coast, game, full, docker, sailor, winch, grip) {
    const day = quayDay(s, i)
    const { incoming, lifting, pulse: j, u, slot: place, landed, lost } = slingCycle(s, i, day)
    const outgoing = !incoming && lifting
    const busy = lifting || lost
    const fall = s.dockFall
    const drop = fall?.port === i && s.ship.day - fall.at < 0.008 ? dockDrop(s, fall) : null
    const accident = drop && fall.incoming === incoming && fall.pulse === j
    const age = accident ? drop.elapsed : 0
    const urgency = accident ? 1 - ease(age - (fall.caught ?? 3.64), 0, 0.83) : 0
    const lurch = urgency * ease(age, 0, 0.17)
    const shock = lurch * (1 - ease(age, 0.18, 1.18))
    const over = urgency * ease(age, 0, 2.2)
    adrift.visible = !!(drop && fall.result === 'lost' && drop.free >= 0 && drop.afloat < 2.45)
    if (adrift.visible) {
      const { loadX: x, loadY, loadZ: z, afloat, free } = drop
      adrift.children[0].visible = !fall.incoming
      adrift.children[1].visible = fall.incoming
      // Roll over once in the fall. The tray buries its leading edge,
      // bobs back against the surface and drifts under the wash.
      const water = waveHeight(x, z, t, storm, coast)
      const bob = sin(9.1 * afloat) * Math.exp(-1.83 * afloat)
      const sink = ease(afloat, 1.09, 2.42)
      adrift.position.set(x, loadY + water * ease(free, 0.45, 0.78) - 0.347 * bob - 0.78 * sink, z)
      adrift.rotation.set(0.49 * free * dir, 0.92 * free, -1.81 * min(1, free) - 0.32 * bob)
    }
    const active = incoming ? imports : cargo
    const loaded = day.stage === 'loading' ? day.loaded : 0
    // Empty return, pick up, lift, swing seaward, lower, cast off.
    const back = ease(u, 0.006, 0.226),
      lift = ease(u, 0.31, 0.464),
      swing = ease(u, 0.446, 0.7)
    const lower = ease(u, 0.689, 0.917),
      free = ease(u, 0.925, 1)
    const ashore = shelf(place)
    const onBoard = slot(incoming ? j % 3 : loaded)
    if (incoming) {
      if (j < 3) onBoard.y += 0.54
      if (landed >= 3) ashore.y += 0.54
    }
    const discharge = (k) => shelf(3 + (k % 3)).addScaledVector(up, k >= 3 ? 0.54 : 0)
    const stowed = (k) => slot(k % 3).addScaledVector(up, k < 3 ? 0.54 : 0)
    const weight = incoming ? 6 - j - mix(lift, 1, over) : loaded + (outgoing ? lower * (1 - over) : 0)
    const bounce = (a) => (a < 0 ? 0 : 0.026 * sin(37 * a) * Math.exp(-22 * a))
    const sink = busy ? (incoming ? bounce(u - 0.36) : -bounce(u - 0.903)) : 0
    floatHull(frame, t, dir === 1 ? 0 : PI, dir * (weight * 0.004 + sink), storm, coast)
    frame.position.y += 0.061 - weight * 0.027 + sink
    frame.updateMatrix()
    const deck = (v) => v.applyMatrix4(frame.matrix)
    const shipMatrix = (v) => new T.Matrix4().copy(frame.matrix).multiply(new T.Matrix4().makeTranslation(v))
    const ground = (v) => new T.Matrix4().makeTranslation(v)
    for (let k = 0; k < day.stock - (outgoing ? 1 : 0); k++) cargo.put(ground(shelf(k)))
    for (let k = 0; k < loaded; k++) cargo.put(shipMatrix(slot(k)))
    if (incoming)
      for (let k = 0; k < 6; k++) {
        if (k < landed) imports.put(ground(discharge(k)))
        if (k > j) imports.put(shipMatrix(stowed(k)))
      }
    cargo.finish()
    imports.finish()
    tie(0, at(postX, y + 0.348, postZ), deck(at(B * dir * 0.83, 0.558, -1.174)))
    load.visible = lifting
    // A hand guiding the sling and the parcel it grips stay visible together
    // when either one crosses the camera's line of sight.
    load.userData.handsFull = false
    cargo.moving.visible = outgoing
    imports.moving.visible = incoming
    const from = incoming ? deck(onBoard.clone()) : ashore
    const to = incoming ? ashore : deck(onBoard.clone())
    const previous = incoming ? discharge(max(0, landed - 1)) : deck(slot((loaded + 2) % 3))
    // Swing through the water side of the post, varying the angle of
    // the timber yard to keep its sheave directly above each sling.
    const angle = (v) => atan2(v.x - postX, (v.z - postZ) * dir) + (v.x < postX ? 2 * PI : 0)
    const radius = (v) => hypot(v.x - postX, v.z - postZ)
    const sweep = (fn) => mix(mix(fn(previous), fn(from), back), fn(to), swing)
    // A released windlass lets the loaded yard slew round over the water.
    // On recovery, ease back into the still-running lift before it ends.
    const aim = (fn) => (over ? mix(sweep(fn), fn(drop), over) : sweep(fn))
    const yaw = busy ? aim(angle) : -1.55
    const r = busy ? aim(radius) : 3.15
    const tip = at(r * sin(yaw), sqrt(max(0.01, length ** 2 - r ** 2)), r * cos(yaw) * dir)
    boom.quaternion.setFromUnitVectors(up, tip.clone().normalize())
    tip.add(pivot)
    tie(1, mast, tip)
    const raised = y + 2.24
    const bottom = mix(mix(from.y, raised, lift), to.y, lower)
    const sway = sin(PI * swing) * (1 - over)
    const snag = lost ? 1 - ease(drop?.free ?? 1, 0, 0.39) : lifting ? ease(u, 0.221, 0.292) * (1 - free) : 0
    const middle = tip.clone()
    middle.y = over ? mix(bottom, y + 1.79 + 0.073 * drop.swing ** 2, over) : bottom
    middle.x += 0.165 * sway * cos(2 * PI * swing)
    middle.z += 0.14 * dir * sin(2 * PI * swing)
    if (lurch) {
      middle.x += lurch * drop.vx * drop.swing * 0.382
      middle.z += lurch * drop.vz * drop.swing * 0.382
    }
    load.position.copy(u < 0.31 ? from : middle)
    const touch = incoming ? 1 - lift : lower
    load.rotation.set(
      frame.rotation.x * dir * touch,
      sway * 0.167 * sin(PI * swing * 2),
      frame.rotation.z * dir * touch + 0.044 * sway + (lurch ? 0.246 * drop.swing * lurch : 0),
      'YXZ',
    )
    // Released sling legs hang together. Spread them only as hands
    // slip their ends over the two pairs of bindings.
    const spread = 0.21 + 0.79 * snag
    sling.position.copy(middle)
    sling.position.y = mix(raised, middle.y, snag)
    sling.quaternion.copy(load.quaternion)
    sling.position.addScaledVector(up.clone().applyQuaternion(sling.quaternion), active.h)
    sling.scale.set(spread, 1, (spread * active.ties) / 0.22)
    tie(2, tip, sling.position.clone().addScaledVector(up, 0.486))
    // The guide rope swings free until a hand takes the strain.
    const hauling = fall?.caught != null ? age - fall.caught : -1
    lines[3].visible = !!(accident && !lost && urgency > 0 && (hauling < 0 || hauling < 0.79))
    if (lines[3].visible) {
      const end = at(fall.x + 0.24 * cos(age * 6), y + 1.07 + 0.23 * sin(age * 5), fall.z + dir * 0.39)
      if (hauling >= 0 && grip) end.lerp(grip.getWorldPosition(new V()), ease(hauling, 0, 0.16))
      tie(3, sling.position, end)
    }
    const ropeOut = tip.y - sling.position.y
    crank.rotation.z = ropeOut / 0.137
    const work = busy && !game?.atBench
    winch.root.visible = !!work
    sailor.root.visible = docker.root.visible = work
    if (!work) return
    docker.look.craft = day.merchant + ' · ' + day.name
    winch.root.position.set(crank.position.x + 0.417, y, postZ)
    winch.root.rotation.y = -PI / 2
    const reel = shock * (fall?.id === 'quay-winch' ? 1 : 0.27)
    winch.root.position.x += 0.38 * reel
    winch.root.rotation.y += dir * 0.63 * lurch
    if (game && crowdPose(game, 'quay-winch', winch.root)) winch.move(t, t * 14, 0.88, true)
    else
      winch.move(t, 0, 0, full, 0, (r) => {
        r.spine.rotation.x += 0.145 + 0.04 * cos(crank.rotation.z * 2) - reel * 0.58
        r.head.rotation.x += 0.25 - 0.5 * sway - 0.6 * lurch
        for (const arm of r.arms) {
          const grip = at(arm.s * 0.167, 0, arm.s * 0.273)
          reach(arm, r.spine.worldToLocal(crank.localToWorld(grip)), 1 - reel)
          arm.upper.rotation.z += arm.s * reel * 1.09
          arm.upper.rotation.x -= reel * 1.18
        }
      })
    function guide(npc, point, turn, ground, deck, step, stride) {
      const press = deck
        ? incoming
          ? 1 - ease(lift, 0.05, 0.31)
          : ease(lower, 0.69, 0.99)
        : incoming
          ? ease(lower, 0.69, 0.99)
          : 1 - ease(lift, 0.05, 0.31)
      const hand =
        lifting && !lost ? press * ease(u, 0.17, 0.245) * (1 - ease(u, 0.926, 0.986)) * (1 - lurch) : 0
      const pace = sin(PI * step) * min(1, Math.abs(stride) * 1.32)
      npc.root.position.copy(point)
      npc.root.position.y = ground
      // Face the next pallet for the crossing, then turn back to the load.
      npc.root.rotation.y = turn + Math.sign(stride) * pace * -turn
      const stagger = shock * (deck ? 0.24 : fall?.id === 'quay-hand' ? 1 : 0.36)
      npc.root.position.x += deck ? -0.19 * stagger * dir : 0.33 * stagger
      npc.root.rotation.y += lurch * dir * (deck ? 0.48 : 1.07)
      npc.root.userData.handsFull = false
      if (!deck && game && crowdPose(game, 'quay-hand', npc.root)) {
        npc.move(t, t * 14, 0.88, true)
        return
      }
      npc.move(t, step * PI * 4, pace * 0.46, full, 0, (r) => {
        if (hand > 0) load.userData.handsFull = npc.root.userData.handsFull = true
        const stacked = incoming && (deck ? j < 3 : landed >= 3)
        const lean = hand * ((deck ? 0.61 : 0.34) - (stacked ? 0.28 : 0))
        r.spine.rotation.x += lean - 0.55 * stagger + (deck ? 0.3 : 0) * lurch
        r.head.rotation.x += 0.28 * hand - 0.45 * sway + (lost ? 0.28 : -0.51) * lurch
        r.head.rotation.y += sway * dir * (deck ? 0.54 : -0.45)
        r.hips.position.y -= lean * 0.21
        r.hips.position.z -= lean * 0.097
        for (const arm of r.arms) {
          arm.upper.rotation.x -=
            lurch * (deck ? (arm.s === dir ? 1.28 : 1.72) : arm.s === dir ? 1.88 : 0.38) + stagger * 0.43
          arm.upper.rotation.z += arm.s * (stagger + 0.35 * lurch)
          arm.lower.rotation.x -= lurch * (deck ? 0.42 : 0.27)
          if (!hand) continue
          const wrist = at(0.246, active.h - 0.105, arm.s * 0.234)
          reach(arm, r.spine.worldToLocal(load.localToWorld(wrist)), hand)
        }
      })
    }
    const landStep = incoming ? back : ease(u, 0.015, 0.2)
    const previousSlot = incoming ? (max(0, landed - 1) % 3) + 3 : min(5, day.stock)
    const quay = ashore.clone()
    const stride = ashore.z - shelf(previousSlot).z
    quay.z = ashore.z - (1 - landStep) * stride
    quay.x += 0.548
    guide(docker, quay, -PI / 2, y + 0.021, false, landStep, stride)
    const deckStep = ease(u, 0.011, 0.186)
    const side = slot(incoming ? (j + 2) % 3 : (loaded + 2) % 3)
    const walk = onBoard.z - side.z
    side.z = mix(side.z, onBoard.z, deckStep)
    side.x = 0.411 * dir
    guide(sailor, side, (-dir * PI) / 2, 0.535, true, deckStep, walk)
  }
  return {
    load,
    top,
    update,
    dispose() {
      cargo.dispose()
      imports.dispose()
    },
  }
}
