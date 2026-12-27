import { group, rod, oval, cyl, lathe, bake } from './mesh.js'
import { bindWorker } from './workerSkin.js'
import { appearance } from './appearance.js'

const { PI, sin, cos } = Math

// A boat hand rinses a pail over the side, draws it up and tips it.
// All the moving parts share one skin, including the pail and its handle.
export function tenderHand(frame, i, B, L, height, side) {
  const actor = group(frame, side * (B - 0.244), height + 0.066, -0.21 * L)
  actor.rotation.y = (side * PI) / 2
  actor.userData.street = true
  const seat = group(actor),
    back = group(actor),
    pail = group(actor)
  const { skin, coat, sash, band, dark } = appearance({
    key: i + '-tender-shore',
    port: i,
    model: 4,
    load: 'none',
  })
  const ivory = '#f6dab3'
  for (const s of [-1, 1]) {
    rod(seat, dark, [s * 0.108, -0.047, -0.092], [s * 0.151, -0.104, -0.356], 0.115, 0.09, 6)
    rod(seat, skin, [s * 0.149, -0.115, -0.339], [s * 0.153, -0.311, -0.241], 0.072, 0.048, 5)
  }
  bake(seat)
  cyl(back, coat, 0, 0.19, 0, 0.226, 0.145, 0.444, 8).scale.z = 0.7
  cyl(back, sash, 0, 0.015, 0, 0.157, 0.17, 0.075, 8).scale.z = 0.78
  cyl(back, skin, 0, 0.436, 0, 0.075, 0.088, 0.13, 6)
  const hand = [0.012, 0.28, 0.521]
  for (const s of [-1, 1]) {
    const elbow = [s * 0.262, 0.216, 0.21]
    rod(back, coat, [s * 0.164, 0.372, 0], elbow, 0.108, 0.084, 7)
    rod(back, skin, elbow, [s * 0.054, hand[1], hand[2]], 0.072, 0.038, 6)
    oval(back, skin, s * 0.058, hand[1], hand[2], 0.05, 0.045, 0.062, true)
  }
  bake(back)
  const head = group(back, 0, 0.608, 0.045)
  oval(head, skin, 0, 0, 0, 0.145, 0.182, 0.15)
  oval(head, skin, 0, -0.029, 0.143, 0.03, 0.045, 0.037, true)
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.142, 0, 0, 0.024, 0.037, 0.023, true)
    oval(head, '#331e16', s * 0.058, 0.003, 0.138, 0.024, 0.013, 0.01, true)
  }
  oval(head, '#36221c', 0, -0.084, 0.036, 0.146, 0.118, 0.119, true)
  if (i >= 9) {
    cyl(head, '#d39137', 0, 0.199, 0, 0.028, 0.314, 0.157, 12)
    cyl(head, sash, 0, 0.111, 0, 0.314, 0.314, 0.018, 12)
  } else {
    oval(head, band, 0, 0.134, -0.024, 0.183, 0.126, 0.193)
    cyl(head, ivory, 0, 0.097, 0, 0.195, 0.178, 0.087, 10).rotation.z = 0.18
  }
  bake(head)
  const rope = '#c59755'
  for (const s of [-1, 1]) rod(pail, rope, [0, 0, 0], [s * 0.143, -0.231, 0], 0.012, 0.012, 4)
  lathe(
    pail,
    '#a6602d',
    0,
    0,
    0,
    [
      [0, -0.482],
      [0.113, -0.482],
      [0.154, -0.214],
      [0.13, -0.214],
      [0.102, -0.44],
      [0, -0.44],
    ],
    9,
  )
  for (const [h, r] of [
    [-0.425, 0.126],
    [-0.25, 0.154],
  ])
    lathe(
      pail,
      dark,
      0,
      h,
      0,
      [
        [r, -0.015],
        [r + 0.005, 0.015],
      ],
      9,
    )
  bake(pail)
  const dispose = bindWorker({ actor, rig: { body: actor } }, [seat, back, head, pail])
  return {
    actor,
    dispose,
    update(t) {
      const a = 1.53 * t + i * 1.733
      const dip = (1 - cos(a)) * 0.5
      back.rotation.set(0.023 + 0.976 * dip, 0.14 * sin(a), 0.034 * cos(2 * a), 'YXZ')
      head.rotation.set(0.623 - 0.53 * dip, -0.174 * sin(a + 0.5), 0)
      pail.position.fromArray(hand).applyQuaternion(back.quaternion)
      pail.rotation.set(0.11 * sin(a) - 1.86 * (1 - dip) ** 5, 0, 0.074 * sin(a + 0.65))
    },
  }
}
