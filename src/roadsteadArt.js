import { aimLoad } from './looseCargo.js'
import { detailArt } from './detailArt.js'
import * as T from 'three'
import { group, box, cyl, rod, cloth, oval, surface, bake, handheld } from './mesh.js'
import { floatHull } from './vessels.js'
import { parcel } from './portGoods.js'
import { consignments } from './consignments.js'
import { propArt } from './propArt.js'
import { houses, register, seaTraffic } from './shipping.js'
import { regionOf } from './coasts.js'
import { dist, floor, rng } from './world.js'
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
const V = T.Vector3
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
function makeShip(root, b) {
  const parent = group(root),
    body = group(parent)
  parent.userData.gust = { value: 0 }
  const [, color, border] = houses[b.home]
  const junk = b.shape === 'junk',
    low = b.shape === 'galley',
    flat = b.shape === 'barge'
  const L = low ? 6.1 : junk ? 5.7 : flat ? 4.38 : 4.94,
    B = low ? 1.05 : flat ? 1.63 : junk ? 1.87 : 1.48
  const rail = low ? 0.85 : flat ? 0.94 : 1.31
  const plank = surface('teak', '#d79a64', 0.4, 0.74, 'zy')
  const segment = (f, k, h) => [
    k * B * (1 - (flat ? 0.32 : 0.95) * Math.pow(abs(f), flat ? 5 : 2.9)) * (0.53 + 0.47 * h),
    -0.44 + (0.44 + rail) * h + f ** 4 * (flat ? 0.17 : 0.79),
    f * L,
  ]
  const bands = [0, 0.32, 0.64, 0.73, 0.91, 1]
  for (let j = 0; j < 14; j++) {
    const f = j / 7 - 1,
      v = f + 1 / 7
    for (const k of [-1, 1])
      for (let m = 0; m < 5; m++) {
        const a = bands[m],
          c = bands[m + 1]
        cloth(
          body,
          [wood, plank, border, color, wood][m],
          [segment(f, k, a), segment(v, k, a), segment(v, k, c), segment(f, k, c)],
          faces,
        )
      }
    cloth(
      body,
      j % 2 ? '#965c36' : '#a36943',
      [segment(f, -1, 0.78), segment(f, 1, 0.78), segment(v, 1, 0.78), segment(v, -1, 0.78)],
      faces,
    )
  }
  for (const k of [-1, 1]) {
    const a = segment(k, 1, 1)
    rod(body, wood, [0, 0, k * L], [0, a[1] + 0.35, k * (L + 0.29)], 0.17, 0.083)
    cloth(body, color, [segment(k, 1, 0), segment(k, 1, 1), segment(k, -1, 1), segment(k, -1, 0)], faces)
  }
  if (!flat) {
    const masts = junk ? [-2.41, 1.4] : [0.52]
    for (const z of masts) {
      const h = low ? 5.3 : junk ? (z < 0 ? 6.62 : 8.3) : 8.41
      rod(body, wood, [0, rail, z], [0, h + 0.49, z], 0.124, 0.062)
      const canvas = surface('linen', b.cloth === 2 ? '#e1af73' : '#fce6ba', 0.39, 0.38, 'zy')
      const sheet = (u, v) => [
        0.14 + 1.53 * u + 0.63 * sin(PI * u) * sin(PI * v),
        rail + 0.44 + v * (h - rail - 0.6) + (junk ? 0.46 * u : 1.26 * u),
        z + (junk ? 1.27 : 3.24) * (1 - 2 * u) * (junk ? 1 - v * 0.16 : 1 - v) - v * 1.61,
      ]
      for (let r = 0; r < 6; r++) {
        const v = r / 6,
          w = (r + 1) / 6
        for (let j = 0; j < 6; j++) {
          const a = j / 6,
            t = (j + 1) / 6
          cloth(
            body,
            b.id === 'kite'
              ? (j === 2 && r === 2) || (j === 3 && r === 3)
                ? '#ffe7ad'
                : '#b32e20'
              : (j === 1 && b.cloth === 1) || r === 0
                ? color
                : canvas,
            [sheet(a, v), sheet(t, v), sheet(t, w), sheet(a, w)],
            faces,
          )
        }
        if (junk) rod(body, wood, sheet(0, v), sheet(1, v), 0.034)
      }
      rod(body, wood, sheet(0, 0), sheet(0, 1), 0.067)
      rod(body, trim, sheet(1, 0), sheet(1, 1), 0.027)
      for (const k of [-1, 1]) rod(body, trim, [0, h + 0.29, z], [B * k, rail, 0], 0.02)
    }
  }
  if (low)
    for (let j = 0; j < 6; j++)
      for (const k of [-1, 1])
        rod(body, wood, [0.3 * k, 0.87, j * 0.89 - 2.5], [k * 2.59, 0.06, j * 0.89 - 3.62], 0.049)
  if (junk || b.shape === 'pinnace') {
    box(body, color, 0, rail + 0.34, -2.91, B * 1.53, 1.22, 1.82)
    box(body, wood, 0, rail + 1.04, -2.91, B * 1.8, 0.18, 2.02)
    for (const k of [-1, 1])
      for (let j = 0; j < 3; j++)
        box(body, border, 0.775 * B * k, rail + 0.5, -3.49 + j * 0.58, 0.046, 0.36, 0.29)
  }
  if (b.arm === 'swivel' || b.arm === 'chase' || b.arm === 'chain') {
    const y = rail + 0.55
    cyl(body, wood, 0, rail, 2.85, 0.137, 0.16, 1.44)
    rod(body, iron, [0, y, 2.63], [0, y + 0.21, 4.36], 0.21, 0.12, 9)
    rod(body, trim, [0, y + 0.19, 4.15], [0, y + 0.19, 4.27], 0.148, 0.15, 9)
  }
  badge(body, b.home, flat ? 3.59 : 5.14, -L * 0.72)
  bake(body)
  // The silhouette has one material and preserves hull, pennant and rig.
  const distant = group(parent)
  for (let n = -3; n < 3; n++) {
    const a = n / 3,
      b = (n + 1) / 3
    for (const side of [-1, 1]) {
      cloth(
        distant,
        wood,
        [segment(a, side, 0), segment(a, side, 0.85), segment(b, side, 0.85), segment(b, side, 0)],
        faces,
      )
      cloth(
        distant,
        color,
        [segment(a, side, 0.85), segment(a, side, 1), segment(b, side, 1), segment(b, side, 0.85)],
        faces,
      )
    }
    cloth(
      distant,
      '#9a613a',
      [segment(a, 1, 0.84), segment(a, -1, 0.84), segment(b, -1, 0.84), segment(b, 1, 0.84)],
      faces,
    )
  }
  if (!flat)
    for (const z of junk ? [-2.41, 1.4] : [0.52]) {
      const h = low ? 5.3 : junk && z < 0 ? 6.62 : 8.4
      rod(distant, wood, [0, rail, z], [0, h + 0.49, z], 0.12, 0.08, 4)
      const d = junk ? 1.27 : 3.24
      cloth(
        distant,
        b.cloth === 2 ? '#e1af73' : '#fce6ba',
        [
          [0.14, rail + 0.44, z + d],
          [1.67, rail + 1.66, z - d],
          [1.67, h + 0.88, z - 1.61 - (junk ? 1.18 : 0)],
          [0.14, h - 0.16, z - 1.61 + (junk ? 1.18 : 0)],
        ],
        faces,
      )
    }
  badge(distant, b.home, flat ? 3.59 : 5.14, -L * 0.72)
  bake(distant)
  const cargo = group(parent)
  for (let j = 0; j < 3; j++) {
    const kind = consignments[b.cargo]
    const z = flat ? 1 + j * 0.74 : -1.44 + j * 0.71
    if (!handheld) parcel(cargo, kind, 0.14, rail - 0.27, z, 0.93)
    else box(cargo, kind.dye, 0.14, rail, z, 0.69, 0.45, 0.55)
  }
  bake(cargo)
  const sailors = []
  function show(v, light, t, wide) {
    const far = wide > 0.33 || v > (light ? 36 : 86)
    body.visible = !far
    distant.visible = far
    const count = !far && v < (light ? 22 : 58) ? (light ? 1 : Math.min(3, b.crew)) : 0
    while (sailors.length < count) {
      const j = sailors.length
      const npc = passer(
        parent,
        appearance({ port: b.home, key: 'sea-' + b.id + '-' + j, model: j === 1 ? 5 : 4, load: 'none' }),
      )
      npc.root.position.set(j % 2 ? 0.72 : -0.67, rail - 0.29, [0.8, -1.4, 1.95][j])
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
    dispose() {
      sailors.forEach((n) => n.dispose())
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
  const vessels = seaTraffic(s).map((b) => makeShip(root, b))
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
      h.position.y -= max(0, age - 1.1) ** 1.8 * 0.21
      show(v, light, t, wide)
    }
    const m = s.alarm
    guardGroup.visible = !!(m && s.port === m.port && s.time >= m.called)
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
        const raised = m.mode === 'wind' ? 1 - m.timer / 0.61 : 0
        const stab = m.mode === 'swing' ? min(1, m.timer * 2) : 0
        const flinch = m.mode === 'stagger' ? min(1, m.timer * 3) : 0
        rig.spine.rotation.x += 0.25 * stab - 0.36 * flinch
        arm.upper.rotation.set(-0.63 - 1.84 * raised - 0.91 * stab, 0.1, 0.18)
        arm.lower.rotation.set(-0.58 - 0.22 * raised + 0.41 * stab, 0, 0)
        spear.rotation.x = 1.18 + raised * 1.7 + 0.4 * stab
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
          b.x + r * sin(j * 2.4),
          0.1 + 0.55 * k * (1.3 - k),
          b.z + r * cos(j * 2.4),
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
    for (const b of w.ships) if (b.alert > 0) bit(b.x, 3, b.z, 0.16 + 0.1 * b.alert, '#ff6432', 2.3)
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
      root.traverse((m) => m.geometry?.dispose())
      effects.dispose()
      effects.material.dispose()
      rescue.material.dispose()
      root.removeFromParent()
    },
  }
}
export function lifeArt(view, scene, g, s, t, wide, light, storm, hidden = false, coast) {
  let art = view.dynamics
  if (hidden || s.room || s.trial || s.below || s.life?.over) {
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
