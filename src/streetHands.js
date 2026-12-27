// A street performance is one moving skin. The workers use the same faces,
// arm lengths and reach as the people at the counters, with simpler clothes.
import * as T from 'three'
import { group, oval, box, cyl, rod, ring, handheld, garment, bake } from './mesh.js'
import { hairlines, sculpt } from './anatomy.js'
import { faceOf } from './faces.js'
import { headOf } from './figure.js'
import { appearance } from './appearance.js'
import { reach } from './gesture.js'
import { ankle } from './gait.js'
import { markWorker } from './peoplePoses.js'
const { sin, cos, PI, atan2, hypot, acos, min } = Math
const V = T.Vector3

// One leg bends in the fore-and-aft plane. Extra lift can be given to a kick.
function legAt(l, h, lift, forward, pitch) {
  const down = h - 0.104 - lift
  const bend = acos(min(1, hypot(down, forward) / 0.828))
  l.hip.rotation.x = -atan2(forward, down) - bend
  l.knee.rotation.x = bend * 2
  l.shoe.rotation.x = pitch - l.knee.rotation.x - l.hip.rotation.x
}

export function worker(stage, port, name, id, x = 0, z = 0, yaw = 0) {
  const { joint, root } = stage
  const body = joint(root, x, 0, z)
  body.name = name
  body.rotation.y = yaw
  const look = appearance({
    port,
    key: port + '-hands-' + name,
    model: id,
    load: 'none',
    country: !!stage.country,
  })
  const { skin, hair, edge, dark, dye, shirt, pale, band, head } = look
  const hip = joint(body, 0, 0.91, 0),
    spine = joint(hip)
  const f = faceOf(id, look.seed, look)
  const rig = headOf(spine, look, {
    ...f,
    hair: { edge: hairlines.short, thick: 0.012, wave: 0.46 },
  })
  const face = rig.head
  stage.joints.push(face, ...rig.eyes)
  // These workers never speak. A single lip stroke reads better at phone scale.
  if (handheld) {
    rig.mouth.removeFromParent()
    rig.mouth.geometry.dispose()
    oval(face, '#642222', 0, -0.091, 0.142, 0.041, 0.005, 0.006)
  }
  if (head === 'straw') {
    cyl(face, '#d2a65f', 0, 0.194, 0, 0.04, 0.345, 0.215, 15)
    cyl(face, '#f9d694', 0, 0.084, 0, 0.345, 0.346, 0.018, 15)
  } else if (head === 'hair' && id === 5) {
    oval(face, hair, 0, 0.128, -0.171, 0.108, 0.099, 0.104)
    rod(face, edge, [-0.119, 0.193, -0.168], [0.123, 0.137, -0.166], 0.01)
  } else if (head !== 'hair') {
    const cap = group(face, 0, 0.103, -0.009)
    cap.rotation.z = 0.058
    oval(cap, band, 0, 0.056, 0, 0.199, 0.115, 0.2)
    for (let j = 0; j < 3; j++) {
      const turn = cyl(cap, j === 1 ? edge : band, 0, 0.031 * j, 0, 0.191, 0.198, j === 1 ? 0.018 : 0.052, 14)
      turn.rotation.z = 0.07 * (j - 1)
    }
    if (head === 'knot') {
      oval(cap, band, 0.149, 0.028, -0.123, 0.063)
      box(cap, band, 0.16, -0.126, -0.136, 0.061, 0.294, 0.036)
    }
  }
  cyl(spine, skin, 0, 0.458, 0, 0.073, 0.095, 0.139, 8)
  sculpt(
    spine,
    shirt,
    [
      [-0.086, 0.18, 0.133],
      [0.08, 0.17, 0.124],
      [0.29, 0.211, 0.14, 0.019],
      [0.38, 0.208, 0.108],
      [0.45, 0.09, 0.075],
    ],
    12,
  )
  for (const h of [0.393, 0.423])
    cyl(spine, h < 0.4 ? dye : edge, 0, h, 0, 0.12, 0.154, 0.038, 11).scale.z = 0.8
  const cloth = handheld ? dye : garment(look.pattern, '#fff5db', 1.8, 1.8)
  const bottom = id === 5 ? -0.526 : -0.254
  const lower = joint(hip)
  sculpt(
    lower,
    cloth,
    [
      [bottom, 0.254, 0.214],
      [bottom + 0.089, 0.235, 0.19],
      [0.035, 0.177, 0.126],
    ],
    13,
    0.83,
    0.056,
  )
  for (const [h, r, col, size] of [
    [0.033, 0.19, band, 0.104],
    [0.083, 0.191, edge, 0.018],
    [bottom + 0.014, 0.259, edge, 0.035],
  ])
    cyl(lower, col, 0, h, 0, r, r + 0.012, size, 12).scale.z = 0.83
  if (!handheld) bake(lower)
  box(spine, band, 0.07, 0.227, 0.153, 0.108, 0.488, 0.029).rotation.z = -0.59
  box(spine, edge, 0.029, 0.227, 0.171, 0.012, 0.47, 0.018).rotation.z = -0.59
  const arms = [],
    legs = []
  for (const s of [-1, 1]) {
    const upper = joint(spine, s * 0.2, 0.366, 0)
    const lower = joint(upper, 0, -0.287, 0)
    const hand = joint(lower, 0, -0.246, 0)
    cyl(upper, shirt, 0, -0.119, 0, 0.098, 0.073, 0.297, 9)
    oval(upper, shirt, 0, 0.003, 0, 0.095, 0.08, 0.094)
    cyl(upper, band, 0, -0.237, 0, 0.085, 0.083, 0.08, 9)
    cyl(upper, edge, 0, -0.27, 0, 0.084, 0.085, 0.018, 9)
    cyl(lower, skin, 0, -0.116, 0, 0.064, 0.04, 0.271, 8)
    cyl(lower, edge, 0, -0.212, 0, 0.046, 0.047, 0.031, 8)
    oval(hand, skin, 0, -0.037, 0, 0.052, 0.079, 0.057)
    if (!handheld) oval(hand, skin, -s * 0.036, -0.035, 0.039, 0.024, 0.044, 0.031)
    arms.push({ s, upper, lower, hand })
    const thigh = joint(hip, s * 0.098, 0, 0),
      knee = joint(thigh, 0, -0.414, 0),
      shoe = joint(knee, 0, -0.414, 0)
    cyl(thigh, dark, 0, -0.216, 0, 0.099, 0.076, 0.461, 9)
    cyl(knee, skin, 0, -0.223, 0, 0.072, 0.041, 0.389, 8)
    cyl(knee, pale, 0, -0.08, 0, 0.091, 0.084, 0.2, 9)
    oval(shoe, skin, 0, -0.046, 0.034, 0.065, 0.051, 0.125)
    oval(shoe, dark, 0, -0.083, 0.034, 0.071, 0.026, 0.131)
    legs.push({ hip: thigh, knee, shoe, s })
    if (id === 5) ring(face, edge, s * 0.149, -0.066, 0.026, 0.024, 0.006)
  }
  markWorker(root, body, 0, { hips: hip, spine, head: face, arms, legs, working: true })
  return function move(t, phase, pace, { hands = [], bend = 0, turn = 0, nod = 0, kick = 0, drop = 0 } = {}) {
    const stride = 0.76 * pace
    const h = (hip.position.y = 0.915 + stride * (0.016 * cos(phase * 2) - 0.026) - 0.065 * bend - drop)
    lower.scale.y = min(1, (h - 0.055) / -bottom)
    lower.rotation.y = sin(phase) * 0.11 * stride
    spine.rotation.set(0.04 + bend, -stride * 0.07 * sin(phase), 0.015 * sin(t * 2.7))
    face.rotation.set(0.035 + nod + 0.022 * cos(2.3 * t), turn + 0.085 * sin(t * 1.72), -spine.rotation.z)
    for (const eye of rig.eyes) eye.scale.y = 1.06 - Math.exp(-((((t % 3.5) - 1.6) / 0.054) ** 2))
    for (const l of legs) {
      const step = ankle(phase + (l.s < 0 ? PI : 0), 1, 0)
      const k = l.s === 1 ? kick : 0
      legAt(l, h, step.y * stride + 0.255 * k, step.z * stride + 0.48 * k, step.pitch * stride - 0.31 * k)
    }
    for (const [n, a] of arms.entries()) {
      const hand = hands[n]
      if (hand) reach(a, spine.worldToLocal(body.localToWorld(new V(...hand))), 1)
      else {
        a.upper.rotation.set(-0.11 + a.s * stride * 0.47 * sin(phase), 0, a.s * (0.14 + 0.33 * kick))
        a.lower.rotation.set(-0.28, 0, 0)
        a.hand.rotation.x = 0
      }
    }
  }
}
