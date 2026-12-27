import { group, rod, oval } from './mesh.js'
import { bindWorker } from './workerSkin.js'
import { surfaceHeight } from './habitat.js'
import { contact } from './cargo.js'
import { flockPosition, flockSize } from './herding.js'

const { sin, cos, abs, min, max, atan2, hypot } = Math
const black = '#281e1b',
  cream = '#ffeccc'
function animal(scene, q, n) {
  const lamb = n === 2,
    sheep = q.kind === 'sheep'
  const coat = sheep
    ? [cream, '#ead6ad', '#fff7df', '#af7340', '#f4dab5'][n]
    : [cream, '#663622', '#cc8f54', '#3d3030', '#c17636'][n]
  const face = sheep && !lamb ? '#553228' : n % 2 ? cream : '#753820'
  const root = group(scene)
  root.userData.street = true
  root.userData.flock = q.name
  const back = group(root, 0, 0.55, 0),
    neck = group(back, 0, 0.01, 0.31)
  const head = group(neck, 0, 0.24, 0.218),
    tail = group(back, 0, 0.07, -0.41)
  const joints = [root, back, neck, head, tail]
  oval(back, coat, 0, 0, 0, sheep ? 0.238 : 0.189, sheep ? 0.259 : 0.201, 0.475)
  oval(back, coat, 0, 0.021, -0.255, 0.186, 0.214, 0.241)
  if (sheep) {
    for (let j = 0; j < 11; j++) {
      const a = 2.4 * j
      oval(
        back,
        j % 2 ? coat : '#f4dbb3',
        0.117 * sin(a),
        0.036 + 0.104 * cos(a),
        0.324 - 0.068 * j,
        0.143,
        0.161,
        0.164,
        true,
      )
    }
  }
  rod(neck, coat, [0, 0, 0], [0, 0.246, 0.216], 0.163, 0.084, 8)
  oval(head, face, 0, 0, 0.026, 0.119, 0.133, 0.146)
  oval(head, face, 0, -0.057, 0.119, 0.085, 0.086, 0.123)
  oval(head, black, 0, -0.063, 0.225, 0.061, 0.037, 0.029)
  if (!sheep && !lamb) rod(head, face, [0, -0.104, 0.128], [0, -0.237, 0.135], 0.054, 0.011, 6)
  rod(tail, coat, [0, 0, 0], [0, sheep ? -0.151 : 0.132, -0.095], 0.057, 0.024)
  const legs = [],
    ears = []
  for (const side of [-1, 1]) {
    const ear = group(head, side * 0.091, 0.054, -0.033)
    ears.push(ear)
    joints.push(ear)
    oval(ear, face, 0.07 * side, -0.014, 0, 0.106, 0.034, 0.057)
    oval(ear, '#c07f61', 0.084 * side, -0.011, 0.026, 0.071, 0.02, 0.036)
    oval(head, black, 0.093 * side, 0.024, 0.098, 0.025, 0.022, 0.022)
    oval(head, '#fff9d9', 0.105 * side, 0.03, 0.111, 0.008)
    if (!sheep && !lamb) {
      rod(head, '#a48158', [side * 0.052, 0.08, 0], [0.101 * side, 0.222, -0.083], 0.046, 0.03)
      rod(head, '#dbbb87', [side * 0.101, 0.222, -0.083], [0.139 * side, 0.26, -0.203], 0.032, 0.005)
    }
    for (const end of [-1, 1]) {
      const leg = group(back, side * 0.117, -0.04, end * 0.284)
      const knee = group(leg, 0, -0.238, -0.039 * end)
      rod(leg, coat, [0, 0, 0], [0, -0.25, -0.039 * end], 0.075, 0.041)
      rod(knee, face, [0, 0, 0], [0, -0.225, 0.039 * end], 0.04, 0.028)
      oval(knee, black, 0, -0.241, 0.039 * end + 0.02, 0.042, 0.042, 0.062, true)
      joints.push(leg, knee)
      legs.push({ leg, knee, end, side })
    }
  }
  // A single brass bell on the lead animal swings under the chin.
  const bell = n === 0 && group(neck, 0, 0.024, 0.191)
  if (bell) {
    joints.push(bell)
    rod(neck, '#602c19', [-0.129, 0.106, 0.071], [0, 0.023, 0.203], 0.029, 0.023)
    rod(neck, '#602c19', [0.129, 0.106, 0.071], [0, 0.023, 0.203], 0.029, 0.023)
    rod(bell, '#ce8830', [0, 0, 0], [0, -0.093, 0], 0.026, 0.06, 8)
    oval(bell, '#f5ce6a', 0, -0.089, 0, 0.064, 0.014, 0.064)
    oval(bell, '#6b4122', 0, -0.108, 0, 0.017, 0.022, 0.017)
  }
  const release = bindWorker({ actor: root, rig: { body: root } }, joints)
  const blob = contact(root, 0.69)
  blob.scale.x = 0.71
  blob.position.y = 0.023
  const size = lamb ? 0.64 : 0.95 + 0.11 * cos(7 * n + q.i)
  root.scale.setScalar(size)
  return {
    root,
    step(t, s, light, p) {
      const clock = t * (0.57 + 0.041 * n) + 3.014 * n + q.i
      const a = p.animals?.[n] ?? flockPosition(q, p, n, s)
      const { x, z, yaw, alert, pace, fear = 0, bump = 0 } = a
      const r = hypot(x - s.x, z - s.z)
      const y = a.y ?? surfaceHeight(q.i, x, z, p.country) + 0.012
      root.position.set(x, y, z)
      root.rotation.y = yaw
      // Pitch the body along the slope between the front and rear hooves.
      let slope = 0
      if (q.i === 2 || (p.country && abs(x) > 65)) {
        const dx = 0.28 * size * sin(yaw),
          dz = 0.28 * size * cos(yaw)
        const rise =
          surfaceHeight(q.i, x + dx, z + dz, p.country) - surfaceHeight(q.i, x - dx, z - dz, p.country)
        slope = max(-0.3, min(0.3, atan2(rise, 0.56 * size)))
      }
      const step = a.phase / size
      const listen = a.listen ?? 0
      const swivel = listen * min(1, max(-1, a.look ?? 0))
      if (bell) bell.rotation.x = 0.32 * abs(pace) * sin(step * 2) + 0.56 * listen * sin(11 * t)
      const graze = (1 - listen) * (1 - alert) * (1 - abs(pace)) * (0.52 + 0.46 * sin(clock * 1.73))
      const bound = fear * max(0, cos(step))
      back.position.y = 0.55 + 0.028 * abs(pace * sin(2 * step)) + 0.116 * bound
      back.rotation.x = -slope + 0.116 * fear * sin(step) - 0.18 * bump
      back.rotation.z = 0.21 * (a.shy ?? 0) * bump
      neck.rotation.x = 0.16 + 1.87 * graze + 0.073 * sin(5 * clock) - 0.38 * fear + 0.47 * bump
      neck.rotation.y = 0.39 * swivel
      neck.rotation.x -= 0.24 * listen
      head.rotation.x = 0.12 - 0.32 * (a.answer ?? 0) - 0.76 * graze + 0.068 * cos(7 * t) + 0.19 * fear
      head.rotation.y =
        0.86 * swivel +
        (1 - listen) * 0.335 * sin(2 * clock) +
        alert * (1 - fear) * sin(atan2(s.x - x, s.z - z) - yaw)
      tail.rotation.y = 0.55 * sin(9 * clock)
      tail.rotation.x = -0.56 * fear
      for (const [j, e] of ears.entries())
        e.rotation.z =
          (j ? 1 : -1) *
          (0.12 +
            0.23 * sin(11 * clock) +
            listen * (0.34 + 0.21 * sin(24 * t + j)) -
            0.67 * graze -
            0.51 * fear)
      for (const { leg, knee, side, end } of legs) {
        // Diagonal pairs at a trot give way to paired fore and hind legs
        // during flight. Flex the knees on the return stroke.
        const stroke = step + 0.34 * side * fear
        const trot = side * end * (1 - fear)
        leg.rotation.x = (0.38 * trot * sin(step) + 0.68 * fear * end * cos(stroke)) * min(1, 4 * abs(pace))
        knee.rotation.x =
          (0.54 * max(0, -trot * cos(step) * pace) + 0.73 * fear * max(0, end * sin(stroke))) * end +
          (end > 0 ? 0.47 * bump : 0)
      }
      blob.visible = !light && r < 27
    },
    dispose() {
      release()
      blob.geometry.dispose()
      blob.material.dispose()
    },
  }
}
export function flock(scene, q) {
  const count = flockSize(q)
  return Array.from({ length: count }, (_, n) => animal(scene, q, n))
}
