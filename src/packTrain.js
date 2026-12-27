import { box, rod, cyl, ring, oval, path } from './mesh.js'
import { worker } from './streetHands.js'
const { sin, cos, PI } = Math
const timber = '#824628',
  dark = '#392020',
  brass = '#f8bd55',
  indigo = '#204176',
  rope = '#d29c52'
function bale(g, x, y, z, dye) {
  box(g, dye, x, y, z, 0.384, 0.463, 0.83)
  for (let j = -2; j <= 2; j++) box(g, '#f4ddb2', x, y + j * 0.077, z, 0.393, 0.016, 0.832)
  for (const s of [-1, 1]) box(g, timber, x, y, z + s * 0.27, 0.407, 0.488, 0.04)
}
// A carter in Surat, a cotton caravan at Lahari Bandar, coffee sacks in Mocha.
export function train(stage, i, name) {
  const { joint, root } = stage,
    camel = i === 5,
    cart = i === 7
  const walk = worker(stage, i, name, 6, 0.808, 1.1)
  const coat = camel ? '#c78c52' : cart ? '#a86747' : '#ead4af'
  const back = joint(root),
    head = joint(back, 0, camel ? 2.35 : 1.34, camel ? 1.12 : 0.86)
  const h = camel ? 1.51 : 1.07
  oval(back, coat, 0, h, 0, 0.396, 0.467, 0.91)
  oval(back, coat, 0, h + 0.32, camel ? -0.14 : 0.39, 0.307, camel ? 0.52 : 0.311, 0.459)
  if (camel) {
    rod(back, coat, [0, 1.34, 0.5], [0, 1.63, 1], 0.318, 0.188, 10)
    rod(back, coat, [0, 1.57, 1], [0, 2.37, 1.12], 0.201, 0.128, 10)
    oval(back, coat, 0, 1.61, 0.994, 0.183, 0.191, 0.186)
  } else rod(back, coat, [0, 1.09, 0.44], [0, 1.376, 0.88], 0.366, 0.197, 10)
  oval(head, coat, 0, 0, 0.089, 0.18, 0.208, 0.294)
  oval(head, coat, 0, -0.082, 0.285, 0.137, 0.15, 0.187)
  oval(head, camel ? '#8b543a' : dark, 0, -0.119, 0.405, 0.121, 0.09, 0.072)
  const feet = [],
    wheels = []
  const tail = joint(back, 0, h + 0.121, -0.818)
  rod(tail, coat, [0, 0, 0], [0, -0.747, -0.132], 0.033, 0.021)
  oval(tail, dark, 0, -0.765, -0.139, 0.054, 0.133, 0.055)
  const saddle = joint(back, 0, h, 0)
  for (const s of [-1, 1]) {
    oval(head, dark, s * 0.163, 0.041, 0.186, 0.028, 0.035, 0.034)
    oval(head, coat, s * 0.175, 0.148, -0.026, 0.052, 0.122, 0.077).rotation.z = -s * (camel ? 0.26 : 0.97)
    if (!camel) {
      rod(head, '#f0d6a2', [s * 0.109, 0.133, 0], [s * 0.233, 0.289, 0], 0.058, 0.037)
      rod(head, dark, [s * 0.233, 0.289, 0], [s * 0.234, 0.421, -0.05], 0.037, 0.002)
    }
    rod(head, '#b53626', [s * 0.166, 0.078, -0.061], [s * 0.136, -0.136, 0.337], 0.023)
    for (const b of [-1, 1]) {
      const upper = joint(root, s * 0.212, h - 0.084, b * 0.533)
      const n = (h - 0.174) / 2
      const lower = joint(upper, 0, -n, 0)
      rod(upper, coat, [0, 0.126, 0], [0, -n, 0], 0.161, 0.068)
      rod(lower, coat, [0, 0.059, 0], [0, -n, 0], 0.086, 0.044)
      oval(lower, dark, 0, -n, 0.03, 0.078, 0.082, 0.122)
      feet.push({ s, b, upper, lower })
    }
    if (cart) {
      const x = s * 0.58
      rod(root, timber, [x, 0.68, -2.52], [s * 0.47, 1.456, 0.58], 0.058)
      const wheel = joint(root, x, 0.597, -1.746)
      ring(wheel, timber, 0, 0, 0, 0.551, 0.053).rotation.y = PI / 2
      for (let j = 0; j < 6; j++) box(wheel, rope, 0, 0, 0, 0.047, 0.041, 1.1).rotation.x = (j * PI) / 6
      cyl(wheel, dark, 0, 0, 0, 0.104, 0.104, 0.256, 9).rotation.z = PI / 2
      wheels.push(wheel)
      bale(root, s * 0.22, 1.148, -1.796, s < 0 ? indigo : '#982d25')
    } else {
      box(saddle, '#9e2a26', s * 0.328, 0.234, 0, 0.184, 0.707, 1.011)
      if (camel) {
        oval(saddle, '#cf9e66', s * 0.487, 0.163, -0.059, 0.231, 0.417, 0.369)
        cyl(saddle, '#e2bb85', s * 0.487, 0.573, -0.059, 0.109, 0.056, 0.16, 8)
        for (const a of [-1, 1])
          rod(saddle, rope, [s * 0.681, -0.021, a * 0.115], [s * 0.643, 0.453, a * 0.222], 0.026)
      } else bale(saddle, s * 0.47, 0.291, 0, indigo)
    }
  }
  if (cart) {
    rod(root, timber, [-0.58, 1.46, 0.574], [0.58, 1.46, 0.574], 0.062)
    box(root, timber, 0, 0.845, -1.791, 1.062, 0.121, 1.56)
    bale(root, 0, 1.613, -1.789, '#dfaf69')
  }
  const lead = joint(root)
  const high = camel ? 2.29 : 1.23
  path(
    lead,
    brass,
    [
      [0.14, high, 1.352],
      [0.32, 1.084, 1.46],
      [0.603, 1.167, 1.429],
    ],
    0.016,
  )
  return (t, phase, pace, distance) => {
    walk(t, phase, pace, { hands: [[-0.209, 1.186, 0.301]], turn: -0.194 })
    back.position.y = 0.021 * sin(phase * 2)
    saddle.rotation.z = 0.059 * sin(phase)
    tail.rotation.z = 0.244 * sin(t * 2.6)
    head.rotation.x = 0.132 + 0.076 * sin(phase)
    for (const { upper, lower, s, b } of feet) {
      const a = phase + (s * PI) / 2 + (b < 0 ? PI * 0.72 : 0)
      upper.rotation.x = (camel ? 0.187 : 0.29) * sin(a)
      lower.rotation.x = 0.346 * Math.max(0, cos(a))
    }
    for (const wheel of wheels) wheel.rotation.x = distance / 0.595
  }
}
