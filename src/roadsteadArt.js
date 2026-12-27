import { aimLoad } from './looseCargo.js'
import { detailArt } from './detailArt.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { horizonRig } from './harborRig.js'
import { group, box, cyl, rod, cloth, bake, handheld } from './mesh.js'
import { buildShip } from './shipModel.js'
import { shape } from './hulls.js'
import { floatHull } from './vessels.js'
import { parcel } from './portGoods.js'
import { stow, packing } from './holdArt.js'
import { lookOf } from './crewArt.js'
import { consignments } from './consignments.js'
import { propArt } from './propArt.js'
import { houses, register, seaTraffic } from './shipping.js'
import { patches } from './company.js'
import { dist } from './world.js'
import { passer } from './citizen.js'
import { appearance } from './appearance.js'

const { PI, abs, sin, cos, min, max } = Math
const wood = '#603525',
  trim = '#e0ab64',
  bone = '#fff1d2',
  iron = '#373331'
const faces = [
  [0, 1, 2],
  [0, 2, 3],
]

// On the horizon, one painted hull and one set of sails per ship.
// The coarse model's meshes all use the ship's own coordinates. Its
// sails share a texture, a gust uniform and the same reef setting.
function combineDistant(frame, dress) {
  const planks = [],
    sails = []
  frame.traverse((o) => {
    if (o.isMesh) (o.geometry.attributes.cut ? sails : planks).push(o)
  })
  for (const set of [[dress, ...planks], sails]) {
    if (set.length < 2) continue
    const [first, ...others] = set
    const merged = mergeGeometries(set.map((o) => o.geometry))
    first.geometry.dispose()
    first.geometry = merged
    for (const o of others) {
      o.removeFromParent()
      o.geometry.dispose()
      if (!o.material.userData.shared) o.material.dispose()
    }
  }
}
export function badge(g, home, y, z, size = 1) {
  const [, a, b] = houses[home]
  const f = group(g, 0, y, z)
  f.scale.setScalar(size)
  rod(f, wood, [0, -2, 0], [0, 0.11, 0], 0.042, 0.03, 5)
  for (let j = 0; j < 4; j++) {
    const u = j * 0.43
    const v = (j + 1) * 0.43
    const fn = (x, h) => [x, h - 0.08 * sin(2 * x), 0.26 * sin(3 * x)]
    for (let k = 0; k < 3; k++) {
      const lo = -k * 0.29
      cloth(f, k === 1 ? b : a, [fn(u, lo), fn(v, lo), fn(v, lo - 0.29), fn(u, lo - 0.29)], faces)
    }
  }
  return f
}
// `b.look` is how the master looks, for a ship whose captain you can speak to.
export function makeShip(root, b, master) {
  const parent = group(root),
    hull = shape(b.shape),
    [, color, border] = houses[b.home]
  parent.userData.gust = { value: 0 }
  const patch = patches[b.patch]
  const dressing = {
    paint: color,
    cloth: b.cloth === 2 ? '#e1af73' : '#fce6ba',
    band: patch?.dye ?? (b.cloth === 1 ? color : border),
    patch: !!patch,
  }
  // Each picture of her is made the first time it is wanted.
  const pictures = {}
  function draw(kind) {
    if (pictures[kind]) return pictures[kind]
    const g = (pictures[kind] = group(parent)),
      coarse = kind === 'distant'
    const frame = buildShip(g, b.shape, { ...dressing }, coarse, parent.userData.gust)
    // Her house's flag, on a staff at the stern.
    const z = hull.aft * 0.93,
      top = hull.deckAt(z) + 4.4,
      dress = group(g)
    badge(dress, b.home, top, z, 1.35)
    rod(dress, wood, [0, hull.deckAt(z), z], [0, top - 1.4, z], 0.055, 0.048, 5)
    if (coarse) horizonRig(dress, hull)
    if (!coarse && ['swivel', 'chase', 'chain'].includes(b.arm)) {
      const z = hull.fore * 0.6,
        y = hull.railY(z) + 0.24
      cyl(dress, wood, 0, y - 0.55, z, 0.137, 0.16, 1.1)
      rod(dress, iron, [0, y, z - 0.35], [0, y + 0.21, z + 1.4], 0.17, 0.1, 9)
      rod(dress, trim, [0, y + 0.19, z + 1.2], [0, y + 0.2, z + 1.32], 0.128, 0.13, 9)
    }
    bake(dress)
    const hullAndFlag = dress.children[0]
    const points = hullAndFlag.geometry.attributes.position
    const fly = []
    for (let n = 0; n < points.count; n++) {
      const x = points.getX(n),
        h = points.getY(n),
        at = points.getZ(n)
      if (x > 0.1 && h > top - 1.5 && abs(at - z) < 0.39) fly.push({ n, x, h, at })
    }
    if (coarse) combineDistant(frame, hullAndFlag)
    const clothPoints = hullAndFlag.geometry.attributes.position
    g.userData.flutter = (clock) => {
      for (const { n, x, h, at } of fly) {
        const u = clock * 4.3 - x * 3.1
        clothPoints.setY(n, h + 0.048 * x * sin(u + 0.3 * h))
        clothPoints.setZ(n, at + 0.133 * x * cos(u))
      }
      clothPoints.needsUpdate = true
    }
    return g
  }
  const cargo = group(parent),
    [from, to] = hull.hatch ?? hull.load
  // A named shipment uses the same packing as the corresponding lot in the hold.
  const count = b.manifest == null ? 3 : min(b.hold, 2)
  for (let j = 0; j < count; j++) {
    const kind = consignments[b.cargo],
      x = j === 2 ? 0 : j ? 0.42 : -0.42,
      z = (from + to) / 2,
      y = hull.deckAt(z) + (hull.hatch ? 0.26 : 0.02) + (j === 2 ? 0.52 : 0)
    const shift = count === 1 ? 0 : x
    if (handheld) box(cargo, packing[b.manifest]?.[1] ?? kind.dye, shift, y + 0.24, z, 0.69, 0.45, 0.55)
    else if (b.manifest == null) parcel(cargo, kind, shift, y, z, 0.93)
    else {
      const load = stow(cargo, b.manifest, j + 1)
      load.position.set(shift, y, z)
      load.scale.setScalar(count === 1 ? 0.94 : 0.72)
    }
  }
  bake(cargo)
  const sailors = []
  function show(v, light, t, wide) {
    const far = wide > 0.33 || v > (light ? 36 : 86)
    draw(far ? 'distant' : 'near').userData.flutter(t + parent.position.z * 0.172)
    for (const k in pictures) pictures[k].visible = (k === 'distant') === far
    const count = !far && v < (light ? 22 : 58) ? (light ? 1 : Math.min(hull.crew.length, b.crew)) : 0
    while (sailors.length < count) {
      const j = sailors.length
      const npc = passer(
        parent,
        (j === 0 &&
          (b.look ||
            (master && lookOf({ key: 'master-' + master.id, name: master.name, port: master.home })))) ||
          appearance({ port: b.home, key: 'sea-' + b.id + '-' + j, model: j === 1 ? 5 : 4, load: 'none' }),
      )
      npc.root.position.set(...hull.on(...hull.crew[j], 0.02))
      sailors.push(npc)
    }
    sailors.forEach((npc, j) => {
      npc.root.visible = j < count
      if (!npc.root.visible) return
      const lean = b.alert > 0 ? min(1, b.alert) : b.flash > 0 ? -0.6 : 0
      npc.root.rotation.y = 0.27 * sin(t * 0.72 + j * 3) + j * 1.92
      npc.move(t + j, 0, 0, v < (light ? 7 : 15), 0.31 * sin(t + j), (r) => {
        r.spine.rotation.x += lean * 0.42
        r.arms[j % 2].upper.rotation.x -= 1.45 * lean
      })
    })
    cargo.visible = !far && b.hold > 0 && v < 61
  }
  return {
    parent,
    show,
    // The crew stand at the rail and the master lifts a hand.
    hail(t) {
      sailors.forEach((npc, j) => {
        npc.root.rotation.y = -PI / 2 + 0.2 * (j - 1)
        npc.move(t + j, 0, 0, true, 0.1 * sin(t + j), (r) => {
          if (j) return
          r.arms[1].upper.rotation.x -= 2.3
          r.arms[1].upper.rotation.z += 0.3 * sin(t * 4.2)
        })
      })
    },
    dispose() {
      sailors.forEach((n) => n.dispose())
      parent.traverse((m) => {
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) if (!mat.userData?.shared) mat.dispose()
      })
    },
  }
}

function castaways(root, b) {
  const raft = group(root)
  raft.userData.gust = { value: 0 }
  const spar = group(raft)
  for (const side of [-1, 1]) {
    rod(spar, wood, [-1.47, 0.09, side * 0.16], [1.34, 0.09, side * 0.16], 0.17, 0.13, 8)
    for (const k of [-1, 1])
      rod(spar, trim, [k * 0.98, 0.09, side * 0.16], [k * 1.06, 0.09, side * 0.16], 0.18, 0.18, 8)
  }
  box(spar, consignments[b.cargo].dye, 0.64, 0.31, 0, 0.58, 0.48, 0.62)
  for (const k of [-1, 1]) box(spar, bone, 0.64 + 0.18 * k, 0.31, 0, 0.044, 0.492, 0.63)
  bake(spar)
  const npc = passer(raft, appearance({ port: b.home, key: 'spar-' + b.home, model: 4, load: 'none' }))
  npc.root.position.set(-0.4, -1.03, -0.36)
  return { raft, npc }
}

function make(view, scene, s) {
  const w = register(s),
    root = group(scene)
  const objects = propArt(root),
    details = detailArt(root, w.i)
  const vessels = seaTraffic(s).map((b) => makeShip(root, b, s.company?.captains[b.master]))
  const revision = w.appearance
  const guardGroup = group(root)
  let guard
  const survivors = new Map()
  const rescue = new T.Mesh(
    new T.CylinderGeometry(0.024, 0.024, 1, 5),
    new T.MeshBasicMaterial({ color: 0xeac887 }),
  )
  const up = new T.Vector3(0, 1, 0),
    start = new T.Vector3(),
    line = new T.Vector3()
  root.add(rescue)
  const spear = group(root)
  rod(spear, wood, [0, -0.66, 0], [0, 1.42, 0], 0.032, 0.026)
  rod(spear, '#d2d3c7', [0, 1.38, 0], [0, 1.68, 0], 0.074, 0.001)
  for (const y of [1.26, 1.33]) cyl(spear, '#ba4333', 0, y, 0, 0.047, 0.047, 0.052)
  bake(spear)
  spear.visible = false
  const effects = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), 180)
  effects.frustumCulled = false
  root.add(effects)
  const o = new T.Object3D(),
    tint = new T.Color()
  function update(g, s, t, wide, light, storm, coast) {
    objects.update(g, s, wide, light, t)
    details.update(s, wide, light, t, storm)
    for (const [j, b] of w.ships.entries()) {
      const { parent: h, show } = vessels[j]
      const v = dist(b, s),
        age = b.hp ? 0 : s.time - b.lost
      h.visible = !g.yard && !s.country && age < 9 && (v < (light ? 85 : 184) || wide > 0.36)
      if (!h.visible) continue
      h.position.set(b.x, 0, b.z)
      floatHull(h, t, PI - b.heading, 0, storm, coast)
      // She rolls as the water comes in, then goes down by the stern.
      h.rotation.z += min(1.05, age * age * 0.07) + min(0.11, b.flash ?? 0) * sin(48 * t)
      h.rotation.x -= T.MathUtils.smoothstep(age, 2.2, 7.5) * 0.62
      h.position.y -= max(0, age - 1.1) ** 1.8 * 0.21 * shape(b.shape).size
      show(v, light, t, wide)
    }
    const m = s.alarm
    guardGroup.visible = !!(m && !g.fight && s.port === m.port && s.time >= m.called)
    if (guardGroup.visible) {
      guard ??= passer(
        guardGroup,
        appearance({ port: w.i, key: w.i + '-harbour-watch', model: 6, load: 'none' }),
      )
      guard.root.position.set(m.x, m.y + 0.03, m.z)
      guard.root.rotation.y = PI - m.heading
      guard.move(t, m.step, m.speed, true, 0.09 * sin(m.clock * 4), (rig) => {
        const arm = rig.arms[1]
        if (spear.parent !== arm.hand) arm.hand.add(spear)
        spear.visible = true
        // He levels it at you while he waits for his answer, and draws back at the end.
        const level = m.mode === 'halt' ? min(1, (2.4 - m.timer) * 5) : 0
        const back = level ? max(0, 1 - m.timer / 0.5) : 0
        const flinch = m.mode === 'stagger' ? min(1, m.timer * 3) : 0
        rig.spine.rotation.x += 0.12 * level - 0.36 * flinch
        rig.spine.rotation.y -= 0.35 * level
        arm.upper.rotation.set(-0.63 - 0.42 * level + 0.7 * back, 0.1, 0.18)
        arm.lower.rotation.set(-0.58 - 0.1 * level - 0.5 * back, 0, 0)
        spear.rotation.x = 1.18 + 1.35 * level
      })
    }
    let n = 0
    const bit = (x, y, z, r, c, stretch = 1) => {
      if (n >= 180) return
      o.position.set(x, y, z)
      o.scale.set(r, r * stretch, r)
      o.updateMatrix()
      effects.setMatrixAt(n, o.matrix)
      effects.setColorAt(n++, tint.set(c))
    }
    if (s.holding) aimLoad(g, bit)
    for (const b of w.shot) {
      for (let k = 0; k < 6; k++)
        bit(b.x - b.dx * 0.14 * k, b.y, b.z - b.dz * 0.14 * k, 0.155 - 0.022 * k, k === 0 ? iron : '#efbc78')
    }
    for (const b of w.smoke ?? []) {
      const f = max(0, s.time - b.at)
      for (let j = 0; j < 11; j++) {
        const k = f * (1.7 + abs(sin(j)))
        bit(
          b.x + k * sin(j * 3.2),
          1.46 + k * (0.57 + 0.31 * sin(j)),
          b.z + k * cos(j * 3.2),
          (0.24 + 0.18 * sin(j)) * (1 - f),
          f < 0.07 ? '#ffb044' : j % 3 ? '#ded9cb' : '#978b7e',
        )
      }
    }
    for (const p of w.splash) {
      const f = (s.time - p.at) / 1.4
      for (let j = 0; j < (p.heavy ? 54 : 24); j++) {
        const r = 0.21 + f * (1.81 + 0.83 * sin(j))
        bit(
          p.x + r * sin(j * 4),
          0.17 + f * (1 - f) * (p.heavy ? 10 : 5) * abs(sin(4.53 * j)),
          p.z + r * cos(j * 4),
          0.12 * (1 - f),
          j % 3 ? '#fffaec' : '#78d7dc',
          1.65,
        )
      }
    }
    for (const b of w.ships) {
      const age = b.hp ? 0 : s.time - b.lost
      if (!age || age > 9 || s.country || g.yard || dist(b, s) > (light ? 85 : 184)) continue
      // Air and foam come up where she went, and the lighter cargo stays.
      for (let j = 0; j < 34; j++) {
        const k = (age * (0.7 + 0.3 * abs(sin(j * 7))) + j * 0.37) % 1.3,
          r = (0.6 + 2.6 * abs(sin(j * 2.3))) * min(1, 0.35 + age * 0.12)
        bit(
          b.x + 1.8 * r * sin(j * 2.4),
          0.1 + 0.55 * k * (1.3 - k),
          b.z + 1.8 * r * cos(j * 2.4),
          0.17 * (1 - k * 0.7) * min(1, (9 - age) * 0.7),
          j % 4 ? '#fffaec' : '#9fe0e0',
          0.6,
        )
      }
    }
    for (const b of w.salvage) {
      const age = s.time - b.at
      if (age < 1.6 || s.country || dist(b, s) > (light ? 48 : 90)) continue
      for (let j = 0; j < 7; j++) {
        const r = min(2.4 + (j % 3) * 0.9, 0.5 + age * 0.5),
          a = j * 0.9 + 0.12 * sin(t * 0.3 + j)
        bit(
          b.x + r * sin(a),
          0.1 + 0.09 * sin(t * 1.7 + j * 2),
          b.z + r * cos(a),
          0.17 + 0.05 * (j % 3),
          j % 3 ? '#8a5636' : '#c9a066',
          j % 2 ? 0.55 : 1.15,
        )
      }
    }
    for (const [b, { raft, npc }] of survivors) {
      if (w.salvage.includes(b)) continue
      npc.dispose()
      raft.traverse((m) => m.geometry?.dispose())
      raft.removeFromParent()
      survivors.delete(b)
    }
    rescue.visible = false
    for (const b of w.salvage) {
      if (s.time - b.at < 1.2) continue
      if (!survivors.has(b)) survivors.set(b, castaways(root, b))
      const { raft, npc } = survivors.get(b),
        d = dist(s, b)
      raft.visible = !s.country && d < (light ? 48 : 90)
      if (!raft.visible) continue
      raft.position.set(b.x, 0, b.z)
      floatHull(raft, t, 0.41 * sin(t * 0.23), 0, storm, coast)
      raft.position.y += 0.06 * sin(t * 3)
      if (b.line != null) {
        const span = s.time - b.line
        const cast = min(1, span / 0.36)
        const pull = T.MathUtils.smoothstep(span, 0.42, 1.78) * 0.84
        start.set(s.x + 0.31 * cos(s.heading), s.y + 1.09, s.z + 0.31 * sin(s.heading))
        raft.position.x += (start.x - b.x) * pull
        raft.position.z += (start.z - b.z) * pull
        line.copy(raft.position).sub(start)
        line.y += 0.51 + (1 - cast) * 2.2
        line.multiplyScalar(cast)
        rescue.visible = true
        rescue.position.copy(start).addScaledVector(line, 0.5)
        rescue.scale.y = line.length()
        rescue.quaternion.setFromUnitVectors(up, line.normalize())
      }
      npc.move(t, 0, 0, d < (light ? 8 : 23), 0.22 * sin(t), (rig) => {
        rig.spine.rotation.x += 0.22
        rig.arms[0].upper.rotation.x = -1.4
        rig.arms[1].upper.rotation.x = -2.72 + 0.32 * cos(t * 5)
        rig.arms[1].upper.rotation.z = 0.4 * sin(t * 5)
      })
    }
    for (const b of w.ships)
      if (b.alert > 0) bit(b.x, shape(b.shape).deck + 2.2, b.z, 0.16 + 0.1 * b.alert, '#ff6432', 2.3)
    effects.visible = n > 0
    effects.count = n
    if (n) {
      effects.instanceMatrix.needsUpdate = true
      effects.instanceColor.needsUpdate = true
    }
  }
  return {
    w,
    revision,
    root,
    identify: details.identify,
    update,
    dispose() {
      for (const v of vessels) v.dispose()
      for (const v of survivors.values()) v.npc.dispose()
      if (guard) {
        guard.dispose()
        spear.removeFromParent()
        spear.traverse((m) => m.geometry?.dispose())
      }
      objects.dispose()
      details.dispose()
      root.traverse((m) => {
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) if (!mat.userData?.shared) mat.dispose()
      })
      effects.dispose()
      effects.material.dispose()
      rescue.material.dispose()
      root.removeFromParent()
    },
  }
}
export function lifeArt(view, scene, g, s, t, wide, light, storm, hidden = false, coast) {
  let art = view.dynamics
  if (hidden || s.room || s.life?.over) {
    if (art) art.root.visible = false
    return
  }
  // Use the saved state for ownership and the interpolated pose only for drawing.
  const w = register(g.s)
  if (!art || art.w !== w || art.revision !== w.appearance || art.root.parent !== scene) {
    art?.dispose()
    view.dynamics = art = make(view, scene, g.s)
  }
  art.root.visible = true
  if (art.root.visible) art.update(g, s, t, wide, light, storm, coast)
  const loss = s.life?.wreck
  if (loss && !loss.small && !loss.dive) {
    const age = s.time - loss.at
    view.ship.visible = age < 4
    view.ship.position.set(loss.x, -age * age * 0.62, loss.z)
    view.ship.rotation.set(0.13 * age, PI - loss.heading, 0.39 * age)
  }
}
