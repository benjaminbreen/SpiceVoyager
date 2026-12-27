import { group, oval, rod, cyl, box, bake, cloth, V } from './mesh.js'
import { homes, ports } from './world.js'
// Beyond the piers each town is one mesh. Preserve street widths and roof profiles.
export function skyline(scene, i) {
  const g = group(scene, ports[i].x, 0, ports[i].z)
  const rise = [3.74, 5.3, 3.74][i]
  for (const [x, z, w, d, turn] of homes[i]) {
    const q = group(g, x, 1.12, z)
    q.rotation.y = turn
    box(q, ['#ecc5a0', '#ffdcc0', '#da9861'][i], 0, rise * 0.5, 0, w, rise, d)
    box(q, '#6c392c', 0, 1.12, d / 2, 1.23, 2.24, 0.16)
    for (let a of [-1, 1]) {
      for (let b of [-1, 1]) box(q, '#355056', w * 0.333 * a, 1.55, d * 0.504 * b, 1, 1.31, 0.09)
      if (i !== 2) {
        const e = d / 2 + 0.56,
          h = rise + 0.31
        box(
          q,
          i ? '#a74930' : '#a26330',
          0,
          h + 0.675,
          e * 0.5 * a,
          w + 1.14,
          0.24,
          Math.hypot(e, 1.46),
        ).rotation.x = a * Math.atan2(1.46, e)
        cloth(
          q,
          '#dea477',
          [
            [w * 0.5 * a, h, -e],
            [w * 0.5 * a, h, e],
            [w * 0.5 * a, h + 1.46, 0],
          ],
          [[0, 1, 2]],
        )
      } else box(q, '#a86747', w * 0.5 * a, rise, 0, 0.39, 0.87, d)
    }
  }
  box(g, '#71442f', 0, 1, 18 * ports[i].sign, 2.94, 0.28, 10)
  bake(g)
  return g
}
// Street-scale silhouettes keep the same hat, load, wrap length and colours
// as the articulated model. Hands and tapered shoes stay legible at a distance.
export function distantWalker(actor, skin, coat, hair, trim, p) {
  const root = group(actor),
    torso = group(root)
  const lining = p?.dark ?? '#3b2426',
    light = p?.pale ?? '#fff1c3',
    hat = p?.band ?? hair
  const work = p?.work,
    carried = work === 'bolt' || work === 'basket'
  cyl(torso, coat, 0, 1.15, 0, 0.239, 0.173, 0.397, 9).scale.z = 0.71
  cyl(torso, trim, 0, 0.959, 0, 0.187, 0.214, 0.105, 9).scale.z = 0.82
  const h = p?.hem ?? 0.123
  const fabric = p?.cut === 'wrap' || p?.cut === 'drape' ? p.dye : coat
  cyl(torso, fabric, 0, 0.91 - h / 2, 0, 0.208, 0.262, h + 0.022, 9).scale.z = 0.76
  cyl(torso, trim, 0, 0.944 - h, 0, 0.264, 0.26, 0.039, 9).scale.z = 0.77
  cyl(torso, skin, 0, 1.383, 0, 0.074, 0.089, 0.131, 7)
  oval(torso, skin, 0, 1.542, 0.018, 0.149, 0.185, 0.149)
  oval(torso, hair, 0, 1.617, -0.041, 0.167, 0.163, 0.159)
  if (p?.head === 'hair' || !p) {
    if (p?.id === 5) oval(torso, hair, 0, 1.69, -0.137, 0.109, 0.116, 0.113, true)
  } else if (p.head === 'straw') cyl(torso, '#ebbb76', 0, 1.81, 0, 0.035, 0.351, 0.21, 10)
  else {
    const r = p.head === 'brim' ? 0.32 : 0.205
    cyl(torso, hat, 0, 1.734, -0.02, 0.162, 0.21, 0.174, 10)
    cyl(torso, p.head === 'brim' ? hat : trim, 0, 1.681, -0.016, r, r, 0.026, 10)
    if (p.head === 'veil') cyl(torso, hat, 0, 1.512, -0.115, 0.19, 0.214, 0.462, 9).scale.z = 0.68
  }
  if (p?.id === 6) oval(torso, hair, 0, 1.424, 0.085, 0.114, 0.094, 0.08, true)
  for (const a of [-1, 1]) {
    oval(torso, '#392326', a * 0.059, 1.551, 0.152, 0.026, 0.012, 0.008, true)
    oval(torso, skin, a * 0.145, 1.537, 0.003, 0.023, 0.042, 0.03, true)
    if (carried) rod(torso, skin, [a * 0.24, 1.01, 0.075], [a * 0.217, 1.031, 0.361], 0.058, 0.039, 6)
  }
  if (work === 'basket') {
    cyl(torso, '#ca8b48', 0, 1.023, 0.386, 0.255, 0.176, 0.17, 8)
    oval(torso, '#ae5f23', 0, 1.109, 0.382, 0.212, 0.089, 0.213, true)
  } else if (work === 'bale' || work === 'bolt') {
    const z = carried ? 0.364 : -0.332
    box(torso, light, 0, 1.126, z, 0.521, carried ? 0.3 : 0.47, 0.299)
    for (const s of [-1, 1]) box(torso, lining, s * 0.151, 1.126, z, 0.034, carried ? 0.31 : 0.482, 0.308)
  } else if (work === 'gourd' || work === 'coil')
    oval(torso, '#ae723a', 0, 1.09, -0.208, 0.118, 0.164, 0.066, true)
  bake(torso)
  const limbs = []
  for (const a of [-1, 1]) {
    const arm = group(root, a * 0.203, 1.267, 0),
      leg = group(root, a * 0.096, 0.868, 0)
    cyl(arm, coat, 0, -0.085, 0, 0.094, 0.081, 0.286, 7)
    cyl(arm, trim, 0, -0.212, 0, 0.089, 0.088, 0.03, 7)
    if (!carried) {
      rod(arm, skin, [0, -0.218, 0], [0, -0.534, 0.062], 0.064, 0.033, 6)
      oval(arm, skin, 0, -0.578, 0.076, 0.037, 0.074, 0.048, true)
    }
    cyl(leg, lining, 0, -0.356, 0, 0.099, 0.051, 0.729, 7)
    oval(leg, '#482720', 0, -0.785, 0.046, 0.078, 0.073, 0.141, true)
    bake(arm)
    bake(leg)
    limbs.push({ a, arm, leg })
  }
  return {
    root,
    step(t, f, speed, wrist) {
      torso.position.y = 0.022 * speed * Math.cos(f * 2) + 0.008 * Math.sin(t * 3)
      for (const { a, arm, leg } of limbs) {
        leg.rotation.x = a * speed * (h > 0.4 ? 0.31 : 0.56) * Math.sin(f)
        if (wrist) {
          // The simple arm is one piece with its palm slightly forward.
          const aim = new V(a * wrist.x, wrist.y, wrist.z).sub(arm.position)
          const length = Math.sqrt(Math.max(0, aim.lengthSq() - 0.076 ** 2))
          arm.scale.y = length / 0.578
          arm.quaternion.setFromUnitVectors(new V(0, -length, 0.076).normalize(), aim.normalize())
        } else {
          arm.rotation.set(carried ? -0.23 : -leg.rotation.x - 0.12, 0, a * 0.118)
          arm.scale.y = 1
        }
      }
    },
  }
}
