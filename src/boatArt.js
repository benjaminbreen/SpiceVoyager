import * as T from 'three'
import { group, box, rod, cloth, surface, bake, oval, cyl, handheld } from './mesh.js'
import { tenderRig, localGear } from './harborRig.js'
import { tenderHand } from './tenderHand.js'
import { floatHull } from './vessels.js'
import { reach } from './gesture.js'
import { passer } from './citizen.js'
import { passerby, unladen } from './appearance.js'
import { regionOf } from './coasts.js'
import { tenderPapers, houses } from './shipping.js'
import { hulls, moored, moorings } from './smallboats.js'

const { PI, sin, cos, abs, hypot } = Math
const bone = '#ffe3b7',
  rope = '#c79a61',
  tar = '#422523',
  V = T.Vector3
const up = new V(0, 1, 0)
function line(mesh, from, to) {
  mesh.position.copy(from).lerp(to, 0.5)
  mesh.scale.y = from.distanceTo(to)
  mesh.quaternion.setFromUnitVectors(up, to.sub(from).normalize())
}
export function launch(scene, type, guard = false, working = false) {
  const shape = hulls[type],
    root = group(scene),
    frame = group(root),
    body = group(frame)
  const { length, beam, float, cargo, sewn, sail } = shape,
    L = length * 0.5,
    B = beam * 0.5,
    trim = guard ? '#942221' : shape.trim
  const low = B < 0.55,
    height = low ? 0.405 : 0.535,
    segments = handheld ? 5 : 7
  const timber = surface('teak', '#ebb485', 0.38, 0.96, 'zy')
  const plank = surface('teak', '#ac7956', 0.54, 0.9, 'zy')
  frame.userData.gust = { value: 0 }
  frame.userData.sail = sail
  frame.userData.beam = beam
  frame.userData.length = length
  // Each run of planking is cut on the same sections, including the inner rails.
  function section(f, side, h, offset = 0) {
    const flare = 0.66 + 0.34 * h
    const width = B * (1 - (cargo ? 0.75 : 0.98) * abs(f) ** (cargo ? 3.8 : 2.43))
    return [
      side * (width * flare + offset),
      -0.27 + (0.27 + height) * h + f ** 4 * (f > 0 ? 0.43 : 0.235),
      L * f * (0.93 + 0.07 * h),
    ]
  }
  const strakes = [
    [-0.01, 0.44, plank],
    [0.44, 0.78, timber],
    [0.78, 0.85, bone],
    [0.85, 1, trim],
  ]
  for (const side of [-1, 1]) {
    for (const [base, top, col] of strakes) {
      const pts = [],
        faces = []
      for (let k = 0; k <= segments * 2; k++) {
        const f = k / segments - 1,
          j = 2 * k
        pts.push(section(f, side, base), section(f, side, top))
        if (k) faces.push([j - 2, j - 1, j], [j, j - 1, j + 1])
      }
      cloth(body, col, pts, faces)
    }
    for (let j = -segments; j < segments; j++) {
      const f = j / segments
      if (handheld) {
        const b = f + 1 / segments
        cloth(
          body,
          bone,
          [
            section(f, side, 1, 0.019),
            section(b, side, 1, 0.019),
            section(f, side, 1, -0.043),
            section(b, side, 1, -0.043),
          ],
          [
            [0, 1, 2],
            [1, 3, 2],
          ],
        )
      } else rod(body, bone, section(f, side, 1), section(f + 1 / segments, side, 1), 0.029, 0.029, 5)
      if (!sewn && j % 2 === 0)
        rod(
          body,
          tar,
          section(f, side, 0.24, -0.05),
          section(f, side, 1, -0.04),
          0.038,
          0.038,
          handheld ? 4 : 7,
        )
      if (sewn) {
        // Coir crosses the caulked seam instead of timber ribs inside the hull.
        const next = f + 1 / segments
        rod(body, tar, section(f, side, 0.627, 0.012), section(next, side, 0.627, 0.012), 0.031, 0.031, 4)
        for (const k of [0, 0.5]) {
          const at = f + k / segments
          rod(
            body,
            rope,
            section(at, side, 0.51, 0.036),
            section(at + 0.19 / segments, side, 0.76, 0.038),
            0.016,
            0.016,
            3,
          )
        }
      }
    }
  }
  for (let k = -8; k <= 8; k++) {
    const f = k / 10
    box(
      body,
      k % 2 ? surface('teak', '#cfac84', 0.8, 0.55, 'xz') : surface('teak', '#bd986f', 0.8, 0.55, 'xz'),
      0,
      0.135 + 0.23 * f ** 4,
      L * f,
      section(f, 1, 0.51)[0] * 1.88,
      0.065,
      L * 0.096,
    )
  }
  for (const f of working ? [-0.65, 0.61] : [-0.65, -0.21, 0.47])
    box(body, timber, 0, height - 0.054, L * f, 1.96 * section(f, 1, 0.94)[0], 0.073, 0.24)
  for (const side of [-1, 1]) {
    const p = section(side, 0, 1)
    rod(body, trim, section(side, 0, 0.03), [0, p[1] + 0.14, p[2]], cargo ? 0.22 : 0.067, 0.052)
    rod(body, rope, p, [0, p[1] + 0.086, p[2]], 0.083)
  }
  if (float) {
    const x = -(B + 1.12)
    for (const z of [-L * 0.4, L * 0.34]) {
      rod(body, '#d5ac6a', [x, 0.24, z], [B, 0.48, z], 0.062)
      rod(body, tar, [x, 0.27, z], [x, 0.04, z], 0.06)
      for (let j = 0; j < 3; j++)
        rod(
          body,
          rope,
          [x - 0.04, 0.22, z - 0.057 + j * 0.061],
          [x + 0.09, 0.28, z - 0.057 + j * 0.061],
          0.023,
        )
    }
    rod(body, timber, [x, 0.04, -L * 0.74], [x, 0.04, L * 0.74], 0.112, 0.142)
    for (const end of [-1, 1])
      rod(body, trim, [x, 0.04, end * L * 0.74], [x, 0.25, end * L * 0.93], 0.14, 0.025)
  }
  if (cargo && !working)
    for (const x of [-0.313, 0.313])
      for (const z of [1.19, 1.86]) {
        box(body, '#cc975f', x, 0.51, z, 0.59, 0.81, 0.61)
        for (const u of [-0.23, 0.23]) box(body, tar, x + u, 0.52, z, 0.044, 0.834, 0.622)
      }
  if (guard) {
    rod(body, tar, [0, 0.1, -1.64], [0, 2.65, -1.64], 0.031)
    cloth(
      body,
      '#e53620',
      [
        [0, 2.64, -1.64],
        [0, 2.18, -1.64],
        [0.19, 2.36, -2.72],
      ],
      [[0, 1, 2]],
    )
  }
  bake(body)
  const blade = group(frame)
  rod(blade, rope, [0, 0.13, 0], [0, -1.75, 0], 0.024)
  oval(blade, trim, 0, -1.57, 0, 0.112, 0.33, 0.045)
  oval(blade, bone, 0, -1.32, 0, 0.063, 0.05, 0.046)
  bake(blade)
  const post = group(root)
  cyl(post, tar, 0, 0.34, 0, 0.082, 0.115, 0.82, 7)
  cyl(post, rope, 0, 0.56, 0, 0.098, 0.098, 0.131, 7)
  bake(post)
  const lineMesh = cyl(root, rope, 0, 0, 0, 0.015, 0.015, 1, 5)
  return { root, frame, post, lineMesh, blade, B, L, height }
}
function row(hero, v, phase) {
  const { hips, spine, head, arms, legs, pole } = hero.rig
  const wave = sin(phase),
    pull = cos(phase)
  const { frame, blade, L, B, height } = v
  const seat = -L * 0.21
  hero.actor.position
    .set(0, height - 0.017, seat)
    .applyQuaternion(frame.quaternion)
    .add(frame.position)
  hero.actor.quaternion.copy(frame.quaternion)
  pole.visible = false
  hips.position.set(0, 0.093, 0)
  hips.rotation.set(0, 0, 0)
  spine.rotation.set(0.18 + 0.19 * wave, 0.22 * pull, -0.13)
  head.rotation.set(-0.1 - 0.16 * wave, -0.17 * pull, 0)
  for (const { thigh, shin, foot } of legs) {
    thigh.rotation.set(-1.65, 0, 0)
    shin.rotation.set(1.46, 0, 0)
    foot.rotation.x = 0.2
  }
  const grip = new V(-0.072, 0.68 + 0.07 * pull, 0.35 + 0.15 * wave)
  const axis = new V(0.39 + 0.22 * B, -0.83 + 0.1 * pull, 0.36 * wave).normalize()
  blade.position.copy(grip).add(hips.position)
  blade.position.y += height - 0.017
  blade.position.z += seat
  blade.quaternion.setFromUnitVectors(up, axis.clone().negate())
  for (const arm of arms) {
    const wrist = grip.clone().addScaledVector(axis, arm.s > 0 ? 0.49 : 0.01)
    reach(arm, wrist.applyQuaternion(spine.quaternion.clone().invert()), 1)
    arm.pose(0, 1, 0, 1 / 60)
  }
}
// The ship's own boat has a model of her own, beside any of her kind on the beach.
export const modelKey = (b) => (b.guard ? 'watch' : b.own ? 'own-' + b.type : b.type)
export function shoreBoats(view, scene, hero, s, t, storm, light, coast, hidden = false) {
  const cache = (view.tenderModels ??= new Map())
  for (const v of cache.values()) v.root.visible = false
  const i = regionOf(s),
    active = s.skiff
  const contacts = view.sky.tenders
  for (const p of contacts) p.set(0, 0, 0, 0)
  if (hidden || s.country) return
  let result,
    n = 0
  const idle = moored(s, i)
  // The ship's own boat is on the water before she has ever lain on a beach.
  if (active?.own && !idle.some((b) => b.id === active.id)) idle.push(active)
  for (const b of moorings(i)) {
    const lost = s.waters?.notes[b.id]?.lost
    if (lost != null && s.sunk?.[b.id] && s.time - lost < 3) idle.push(s.tenders?.[b.id] ?? b)
  }
  const list = active?.watch ? [{ ...active.watch, type: 'yawl', guard: true }, ...idle] : idle
  for (const b of list) {
    const aboard = b.id === active?.id && !!active && !b.guard
    const { x, z, heading } = aboard ? s : b
    if (!aboard && hypot(x - s.x, z - s.z) > (light ? 46 : 113)) continue
    const key = modelKey(b)
    if (!cache.has(key)) cache.set(key, launch(scene, b.type, b.guard))
    const v = cache.get(key)
    const { root, frame, post, lineMesh, blade, B, L, height } = v
    if (root.parent !== scene) scene.add(root)
    root.visible = true
    frame.position.set(x, 0, z)
    const yaw = PI - heading + (aboard || b.guard ? 0 : 0.067 * sin(t * 1.03 + z))
    floatHull(frame, t, yaw, aboard ? s.renderHeel || 0 : 0, storm, coast)
    frame.position.y += 0.055
    const close = !light || (view.overview < 0.3 && hypot(x - s.x, z - s.z) < 26)
    post.visible = lineMesh.visible = !aboard && !b.guard && close
    blade.visible = (!light && close) || aboard || b.guard
    if (!b.guard) {
      const data = tenderPapers(s, b)
      if (data.lost != null) {
        const age = s.time - data.lost
        frame.rotation.z += age * 0.67
        frame.position.y -= age * age * 0.67
        lineMesh.visible = false
      }
      const key = i + '-' + data.home + '-' + data.cloth + '-' + data.arm
      if (v.outfit?.name !== key) {
        v.hand?.dispose()
        v.hand = null
        if (v.outfit) {
          v.outfit.traverse((o) => o.geometry?.dispose())
          v.outfit.removeFromParent()
        }
        const outfit = (v.outfit = group(frame))
        outfit.name = key
        const [, band, mark] = houses[data.home]
        if (hulls[b.type].sail) tenderRig(outfit, b.type, i, L, B, band)
        localGear(outfit, b.type, i, L, B, houses[i][1])
        const z = -L * 0.78
        rod(outfit, tar, [0, 0.18, z], [0, 2.12, z], 0.033, 0.025, 4)
        for (let j = 0; j < 3; j++) {
          const u = 2.1 - j * 0.141
          cloth(
            outfit,
            j === 1 ? mark : band,
            [
              [0, u, z],
              [0.87, u - 0.04, z + 0.17],
              [0.87, u - 0.18, z + 0.17],
              [0, u - 0.14, z],
            ],
            [
              [0, 1, 2],
              [0, 2, 3],
            ],
          )
        }
        if (['swivel', 'chase', 'chain'].includes(data.arm)) {
          cyl(outfit, tar, 0, 0.61, L * 0.64, 0.082, 0.09, 0.64, 6)
          rod(outfit, '#353132', [0, 0.87, L * 0.55], [0, 1, L * 0.94], 0.119, 0.071, 7)
        }
        if (b.type === 'galley')
          for (let n = 0; n < 4; n++)
            for (const side of [-1, 1])
              rod(outfit, rope, [side * 0.39, 0.51, n - 1.18], [side * 1.67, 0.1, n - 1.65], 0.034, 0.065, 4)
        if (B > 0.67) {
          box(outfit, band, 0, 0.36, -L * 0.46, 0.61, 0.45, 0.57)
          for (const k of [-1, 1]) box(outfit, mark, k * 0.16, 0.36, -L * 0.46, 0.036, 0.48, 0.59)
        }
        bake(outfit)
      }
      v.outfit.visible = close || aboard || !!hulls[b.type].sail
      const tending = !aboard && b.id === i + '-0' && !s.tenders?.[b.id] && data.lost == null && close
      if (tending) {
        v.hand ??= tenderHand(frame, i, B, L, height, hulls[b.type].sail ? -1 : 1)
        v.hand.update(t)
      }
      if (v.hand) v.hand.actor.visible = tending
    }
    if (aboard) {
      row(hero, v, active.phase || 0)
      result = frame
      continue
    }
    if (n < contacts.length) {
      const scale = b.guard && active.elapsed > 2.25 ? 2 : hulls[b.type].beam * 0.5
      contacts[n++].set(x, z, sin(yaw) * scale, cos(yaw) * scale)
    }
    blade.position.set(-B * 0.81, height + 0.04, -0.86)
    blade.rotation.set(-PI / 2, 0, 0.11)
    if (b.guard) {
      if (!v.crew || v.port !== i) {
        v.crew?.dispose()
        v.crew = passer(frame, unladen(passerby(i, 3)))
        v.port = i
      }
      v.crew.move(t, t * 3, 0, true, 0)
      v.crew.root.position.set(0, 0.17, -0.04)
      v.crew.root.rotation.x = 0.13 + 0.067 * sin(t * 6)
    } else {
      post.position.set(b.beach.x + 0.51, b.beach.y, b.beach.z)
      line(
        lineMesh,
        new V(0, height + 0.255, -L).applyQuaternion(frame.quaternion).add(frame.position),
        post.position.clone().add(new V(0, 0.57, 0)),
      )
    }
  }
  return result
}
