import { bands } from './cloth.js'
import { localDress, travellingCloth } from './drapery.js'
import * as T from 'three'
import { group, surface, box, rod, ring, oval, cyl, path, bake, cream, garment } from './mesh.js'
const { sin, cos, PI } = Math
const bronze = surface('brass', '#e5ac59'),
  leather = '#693828'
function jacket(g, key, wide, sculpt, rig, tint) {
  const silk = key === 'broker',
    coat = key === 'pilot'
  const fabric = garment(
    silk ? 'ajrak' : coat ? 'canvas' : 'madder',
    tint ?? (silk ? '#eeb39a' : coat ? '#385055' : '#ffd5ac'),
    1.35,
    1.42,
    'xy',
  )
  const binding = silk ? '#eabb84' : coat ? '#af7041' : '#62202a'
  const fit = group(g)
  fit.scale.x = wide
  sculpt(
    fit,
    fabric,
    [
      [-0.134, 0.224, 0.165],
      [0.032, 0.192, 0.14],
      [0.16, 0.174, 0.139],
      [0.285, 0.213, 0.17],
      [0.384, 0.24, 0.145],
      [0.426, 0.202, 0.132],
      [0.448, 0.127, 0.117],
    ],
    28,
    0.91,
    0.024,
  )
  const border = group(fit)
  if (coat) {
    sculpt(
      border,
      garment('canvas', '#794430', 1, 2, 'xy'),
      [
        [0.326, 0.277, 0.173],
        [0.397, 0.25, 0.162],
        [0.472, 0.13, 0.14],
      ],
      26,
      0.95,
      0.024,
    )
    sculpt(
      border,
      leather,
      [
        [0.441, 0.141, 0.149],
        [0.488, 0.152, 0.158],
      ],
      22,
    )
  }
  for (let a of [-1, 1]) {
    const u = key === 'wrap' ? 0.154 : 0.018 * a
    path(
      border,
      binding,
      [
        [0.12 * a, 0.427, 0.114],
        [0.022 * a, 0.34, 0.176],
        [u, 0.173, 0.15],
        [u, 0.05, 0.14],
      ],
      0.014,
    )
    if (silk || coat)
      for (let j = 0; j < 5; j++) {
        const z = 0.18 - 0.029 * (j / 4)
        rod(
          border,
          binding,
          [-0.076, 0.311 - j * 0.053, z - 0.009],
          [0.076, 0.311 - j * 0.053, z - 0.009],
          0.007,
        )
        oval(border, bronze, 0.068 * a, 0.311 - j * 0.053, z, 0.013)
      }
    if (!coat)
      for (let j = 0; j < 3; j++)
        path(
          border,
          j === 1 ? cream : binding,
          [
            [0.033 * a, 0.347 + j * 0.013, 0.175],
            [0.11 * a, 0.386 + j * 0.011, 0.144],
            [0.176 * a, 0.42, 0.087],
          ],
          0.005,
        )
  }
  sculpt(
    border,
    coat ? leather : silk ? '#ae5a31' : '#304356',
    [
      [0.008, 0.204, 0.153],
      [0.054, 0.194, 0.151],
      [0.094, 0.182, 0.15],
    ],
    24,
    1,
    0.028,
  )
  bands(
    border,
    [
      [0.003, 0.207, 0.158, binding],
      [0.012, 0.209, 0.159, coat ? leather : silk ? '#ae5a31' : '#304356'],
      [0.042, 0.204, 0.157],
      [0.076, 0.197, 0.155, binding],
      [0.085, 0.196, 0.155],
    ],
    { n: 26, fall: (a) => 0.011 * sin(a) },
  )
  box(border, bronze, 0, 0.048, 0.163, 0.089, 0.062, 0.011)
  box(border, leather, 0, 0.048, 0.17, 0.064, 0.042, 0.009)
  path(
    fit,
    leather,
    [
      [-0.151, 0.426, 0.095],
      [-0.098, 0.38, -0.15],
      [0.022, 0.207, -0.171],
      [0.16, 0.047, -0.116],
    ],
    0.023,
  )
  bake(g)
  // A lined back panel, split below the waist to clear the legs.
  for (let a of [-1, 1]) {
    const len = silk ? 0.24 : coat ? 0.4 : 0.3
    const flap = group(g, 0, 0, -0.14)
    flap.scale.x = wide
    const panel = group(flap, 0, 0, 0.14)
    bands(
      panel,
      [
        [-len, 0.298, 0.246, binding],
        [-len + 0.012, 0.298, 0.246, fabric],
        [-len * 0.65, 0.271, 0.212],
        [-0.118, 0.239, 0.181],
        [0.011, 0.198, 0.151],
      ],
      {
        from: a === 1 ? 1.74 : -3.06,
        to: a === 1 ? 3.06 : -1.74,
        n: 12,
        fold: (t, y) => (-y / len) * 0.084 * sin(9 * t + y),
        fall: (t, y) => (-y / len) * (0.039 * (1 + cos(t)) + 0.013 * sin(5 * t)),
      },
    )
    bake(flap)
    rig.flaps ??= []
    rig.flaps.push({ flap, side: a })
  }
}
function hat(g, key, dye) {
  if (key === 'straw') {
    const cane = surface('cane', '#ffdf9c', 2.8, 1.5, 'xz')
    cyl(g, cane, 0, 0.268, -0.01, 0.063, 0.348, 0.218, 30)
    cyl(g, cane, 0, 0.157, -0.01, 0.35, 0.344, 0.014, 30)
    for (let j = 0; j < 3; j++) {
      const band = ring(
        g,
        j === 1 ? '#ab4524' : '#593822',
        0,
        0.16 + j * 0.018,
        -0.01,
        0.349 - 0.023 * j,
        0.007,
      )
      band.rotation.x = PI / 2
    }
    for (let j = 0; j < 14; j++) {
      const a = (j * PI) / 7
      rod(
        g,
        '#bb8046',
        [0.06 * cos(a), 0.376, 0.06 * sin(a) - 0.01],
        [0.349 * cos(a), 0.164, 0.349 * sin(a) - 0.01],
        0.0026,
      )
    }
    cyl(g, '#753325', 0, 0.381, -0.01, 0.029, 0.063, 0.027)
    for (const s of [-1, 1])
      path(
        g,
        leather,
        [
          [s * 0.176, 0.166, 0.052],
          [s * 0.137, -0.013, 0.098],
          [0, -0.174, 0.102],
        ],
        0.003,
      )
  } else {
    const [base, light, mid, braid] = dye ?? ['#242f44', '#395878', '#50789b', '#f3c895']
    oval(g, base, 0, 0.177, -0.014, 0.203, 0.127, 0.228)
    const wrap = group(g, 0, 0, -0.015)
    // Each turn is narrower towards the crown and pulled to the pin.
    for (let j = 0; j < 3; j++) {
      const y = 0.07 + j * 0.048
      const r = [0.209, 0.228, 0.215][j]
      const c = [base, light, mid][j]
      bands(
        wrap,
        [
          [y, r - 0.027, r - 0.009, c],
          [y + 0.014, r, r + 0.023, j === 1 ? braid : c],
          [y + 0.021, r + 0.002, r + 0.025, c],
          [y + 0.036, r + 0.004, r + 0.027],
          [y + 0.051, r, r + 0.021],
          [y + 0.077, r - 0.008, r + 0.013],
          [y + 0.101, r - 0.045, r - 0.028],
        ],
        {
          n: 32,
          fold: (a) => 0.019 * sin(3 * a + j),
          fall: (a) => (j === 1 ? -0.018 : 0.026) * sin(a + 0.48) - 0.005 * cos(3 * a),
        },
      )
    }
    oval(g, bronze, -0.128, 0.161, 0.195, 0.029, 0.039, 0.02)
  }
  bake(g)
}
function packs(g, key) {
  if (key === 'coil') {
    for (let i = 0; i < 7; i++) {
      const b = ring(
        g,
        i % 2 ? '#ab6743' : '#dbad73',
        -0.024,
        0.201,
        -0.215 - i * 0.011,
        0.117 + 0.009 * cos(i * 3),
        0.009,
      )
      b.scale.y = 1.27
    }
    for (let j = -2; j <= 2; j++)
      rod(g, leather, [-0.03 + j * 0.009, 0.319, -0.281], [-0.03 + j * 0.009, 0.375, -0.218], 0.006)
    path(
      g,
      bronze,
      [
        [-0.133, 0.206, -0.24],
        [-0.164, 0.106, -0.247],
        [-0.119, 0.095, -0.264],
        [-0.119, 0.14, -0.263],
      ],
      0.012,
    )
  } else {
    oval(g, '#ab5a28', -0.087, 0.172, -0.233, 0.111, 0.132, 0.079)
    oval(g, '#cc8941', -0.087, 0.302, -0.233, 0.062, 0.071, 0.05)
    cyl(g, leather, -0.087, 0.375, -0.233, 0.034, 0.041, 0.079)
    for (let j = -3; j <= 3; j++)
      rod(g, '#ebc174', [-0.087 + 0.03 * j, 0.09, -0.289], [-0.087 - 0.03 * j, 0.258, -0.292], 0.005)
    const tube = group(g, 0.042, 0.215, -0.248)
    tube.rotation.z = -0.23
    cyl(tube, '#355c5b', 0, 0, 0, 0.047, 0.047, 0.296)
    for (const y of [-0.141, 0, 0.141]) cyl(tube, bronze, 0, y, 0, 0.05, 0.05, 0.025)
  }
  bake(g)
}
function lantern(arm) {
  const anchor = group(arm, 0, -0.068, 0.023)
  const frame = group(anchor)
  const light = new T.MeshBasicMaterial({ color: '#ffcb78' })
  const handle = ring(frame, bronze, 0, -0.058, 0, 0.084, 0.009)
  cyl(frame, bronze, 0, -0.157, 0, 0.038, 0.116, 0.066, 8)
  cyl(frame, light, 0, -0.285, 0, 0.091, 0.09, 0.194, 8)
  for (const y of [-0.196, -0.378, -0.398]) cyl(frame, bronze, 0, y, 0, 0.112, 0.116, 0.021, 8)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    const x = sin(a) * 0.101,
      z = cos(a) * 0.101
    rod(frame, bronze, [x, -0.196, z], [x, -0.38, z], 0.008)
    for (let k = 0; k < 2; k++) {
      const b = ring(frame, bronze, x, -0.238 - k * 0.089, z, 0.032, 0.004)
      b.rotation.y = a
    }
  }
  return { anchor, frame, light }
}
export function dress(rig, id, seed, sculpt) {
  const { head, spine, legs, arms } = rig
  const layers = new Map()
  function layer(key) {
    const parts = []
    function add(parent) {
      const q = group(parent)
      parts.push(q)
      return q
    }
    if (key === 'wrap' || key === 'pilot' || key === 'broker') {
      const tint = rig.look
        ? key === 'pilot'
          ? rig.look.dye
          : rig.look.pale
        : id < 4
          ? null
          : (key === 'pilot'
              ? ['#603644', '#71421f', '#155656', '#b26947', '#344262', '#516039']
              : ['#efe4c6', '#ce9c7c', '#c1dceb', '#e6e2b1', '#c5adc3', '#dac1ac'])[seed % 6]
      jacket(add(spine), key, id === 1 || id === 2 ? 0.89 : 1, sculpt, rig, tint)
      for (const { upper } of arms) {
        const sleeve = add(upper)
        sculpt(
          sleeve,
          garment(
            key === 'pilot' ? 'canvas' : key === 'wrap' ? 'madder' : 'ajrak',
            tint ?? (key === 'pilot' ? '#385055' : '#ffe3c9'),
            1.55,
            2,
            'xy',
          ),
          [
            [-0.287, 0.069, 0.067],
            [-0.253, 0.1, 0.1],
            [-0.22, 0.108, 0.112],
            [-0.14, 0.108, 0.117],
            [0.015, 0.103, 0.108],
            [0.06, 0.058, 0.07],
          ],
          16,
          0.85,
          0.04,
        )
        cyl(sleeve, key === 'pilot' ? leather : cream, 0, -0.252, 0, 0.108, 0.101, 0.019)
        bake(sleeve)
      }
    } else if (key === 'lamp') {
      rig.lamp = lantern(arms[0].hand)
      parts.push(rig.lamp.anchor)
    } else if (key === 'straw' || key === 'scarf')
      hat(
        add(head),
        key,
        rig.look
          ? [rig.look.band, rig.look.band, rig.look.pale, rig.look.dye]
          : id >= 4
            ? [
                ['#33241e', '#a33e1f', '#762424', '#f1b975'],
                ['#fbefce', '#f5d8a2', '#f8e7ba', '#923d25'],
                ['#123538', '#265650', '#487d67', '#d0984f'],
                ['#212642', '#454467', '#595675', '#d6b267'],
              ][seed % 4]
            : null,
      )
    else if (key === 'gourd' || key === 'coil') packs(add(spine), key)
    else if (key === 'runner' || key === 'soft')
      for (const { foot, shin } of legs) {
        const shoe = add(foot),
          calf = add(shin)
        const color = key === 'runner' ? '#a4452a' : '#355563'
        sculpt(
          calf,
          color,
          [
            [-0.36, 0.067, 0.073],
            [-0.195, 0.08, 0.094],
            [-0.112, 0.095, 0.092],
          ],
          14,
        )
        for (let j = 0; j < 5; j++) {
          const k = ring(
            calf,
            key === 'runner' ? '#f0b663' : '#7f93a1',
            0,
            -0.147 - j * 0.039,
            0,
            0.088 - j * 0.004,
            0.008,
          )
          k.rotation.x = PI / 2
          k.rotation.y = sin(j * PI) * 0.16 + 0.15 * (j % 2 ? -1 : 1)
        }
        oval(shoe, color, 0, -0.036, 0.065, 0.078, 0.058, 0.133)
        oval(shoe, leather, 0, -0.096, 0.05, 0.079, 0.021, 0.145)
        for (let j = 0; j < 3; j++)
          rod(shoe, '#dca96c', [-0.047, 0.007, 0.072 + j * 0.023], [0.047, 0.006, 0.072 + j * 0.023], 0.007)
        bake(shoe)
        bake(calf)
      }
    layers.set(key, parts)
  }
  let signature = ''
  function wear(kit) {
    const keys = Object.values(kit)
    const sig = keys.join('/')
    if (sig === signature) return
    signature = sig
    rig.headdress.visible = !kit.head || kit.head === 'hair'
    rig.carryLamp = kit.item === 'lamp'
    // A traveler dressed from a record takes off the outer layer for a bought one.
    for (const o of rig.outer ?? []) o.visible = !['wrap', 'pilot', 'broker'].includes(kit.coat)
    for (const o of rig.shoes ?? []) o.visible = !['runner', 'soft'].includes(kit.feet)
    for (const key of keys) if (!layers.has(key)) layer(key)
    for (const [key, parts] of layers) for (const part of parts) part.visible = keys.includes(key)
  }
  if (rig.look) {
    wear(rig.look.kit)
    localDress(rig, rig.look, sculpt)
  } else if (id > 3)
    wear({
      coat: ['home', 'wrap', 'pilot', 'broker'][seed % 4],
      head: seed % 5 === 0 ? 'straw' : seed % 3 === 1 ? 'scarf' : 'hair',
    })
  else if (id < 3 && !rig.core) travellingCloth(rig, id)
  return wear
}
