import * as T from 'three'
import { group, surface, box, oval, cyl, path, bake, garment } from './mesh.js'
import { bands, draped, shadeFolds, shell, swathe } from './cloth.js'
import { reach } from './gesture.js'
const { sin, cos, PI } = Math
const metal = surface('brass', '#edbd69'),
  leather = '#663425'

// The outer edge of a wrapped cloth doubles back over the knee. The two
// layers share a fold line so the lining stays inside as the character moves.
function wrap(g, fabric, { edge, dye, dark }, cut, h, phase) {
  const robe = cut === 'robe' || cut === 'cassock',
    open = cut === 'coat',
    lap = ['drape', 'wrap', 'cross', 'pilot'].includes(cut),
    narrow = cut === 'wrap' || cut === 'pilot'
  const width = robe ? 0.33 : narrow ? 0.244 : open ? 0.254 : 0.283,
    depth = robe ? 0.247 : narrow ? 0.191 : open ? 0.176 : 0.223
  const t = (y) => Math.min(1, Math.max(0, -y / h))
  const cutLine = (a, y) => {
    const v = t(y)
    const gathers = sin(7 * a + phase + v) + 0.64 * sin(11 * a - phase - v * 1.1)
    return (v * 0.055 + 0.014) * gathers + 0.026 * v * cos(4 * a + phase)
  }
  const fall = (a, y) =>
    t(y) * (0.009 * cos(7 * a + phase) + 0.014 * sin(a + phase) + (narrow ? 0.023 * sin(a) : 0))
  const shape = { n: 48, fold: cutLine, fall, power: 0.96 }
  const cloth = [
    [-h, width, depth, dark],
    [-h + 0.012, width, depth, edge],
    [-h + 0.02, width, depth, dye],
    [-h + 0.055, width, depth, edge],
    [-h + 0.061, width, depth, fabric],
    [-0.56 * h, (width + 0.212) / 2, (depth + 0.165) / 2],
    [-0.119, 0.221, 0.167],
    [-0.046, 0.208, 0.146],
    [0.025, 0.155, 0.091],
  ]
  if (cut === 'cassock') cloth.splice(1, 3)
  bands(g, cloth, shape)
  if (!lap) return
  const panel = cloth.map(([y, x, z, color]) => [y, x + 0.018, z + 0.02, color])
  const left = cut === 'drape' ? -0.32 : -0.59
  const right = cut === 'cross' ? 1.58 : 0.67
  const over = {
    from: left,
    to: right,
    n: 20,
    fold: (a, y) => cutLine(a, y) + 0.032 * cos(17 * a + t(y) + phase),
    fall: (a, y) => fall(a, y) + t(y) * (0.027 * a + 0.019 * sin(2 * a - 1)),
  }
  bands(g, panel, over)
  for (const [shift, thread] of [
    [0, dark],
    [0.04, edge],
    [0.08, dye],
  ]) {
    shell(
      g,
      thread,
      panel.map(([y, x, z]) => [y, x + 0.003, z + 0.003]),
      {
        ...over,
        from: left + shift,
        to: left + shift + 0.04,
        n: 2,
        ends: '',
      },
    )
  }
}

// Kit's short coat parts over the breeches. Dewi's tucked cloth and Inês's
// longer overskirt ride over the leading knee, then settle behind a turn.
export function travellingCloth(rig, id) {
  const pilot = id === 1,
    sailor = id === 0
  const long = sailor ? 0.199 : pilot ? 0.325 : 0.478
  const panel = draped(
    rig,
    (g) => {
      if (pilot) {
        wrap(
          g,
          surface('ikat', '#d18457', 1.8, 2),
          {
            dark: '#492336',
            edge: '#ffc264',
            dye: '#a22928',
          },
          'pilot',
          long,
          1.8,
        )
        return
      }
      const w = sailor ? 0.242 : 0.288,
        z = sailor ? 0.192 : 0.215,
        edge = sailor ? '#ca9764' : '#f3bd76',
        band = sailor ? '#17304d' : '#ae2958'
      const t = (y) => Math.max(0, -y / long)
      const rows = [
        [-long, w, z, edge],
        [-long + 0.007, w, z, band],
        [-long + 0.033, w, z, edge],
        [-long + 0.04, w, z, garment('canvas', rig.coat, 2, 2)],
        [-long * 0.54, (w + 0.214) / 2, (z + 0.172) / 2],
        [-0.072, 0.221, 0.171],
        [-0.031, 0.199, 0.147],
        [0.03, 0.165, 0.119],
      ]
      // A curved cutaway and the same braid down either opening.
      const angle = sailor ? 0.43 : 0.27
      const fold = (a, y) => {
        const v = t(y)
        // Draw the cloth in under the hand carrying the pestle.
        const tuck = sailor ? 0 : 0.19 * Math.max(0, sin(a)) ** 4 * sin(PI * v)
        return (0.014 + v * 0.061) * (sin(9 * a + y * 2) + 0.55 * sin(6 * a + 0.7)) - tuck
      }
      const fall = (a, y) => t(y) * (0.052 * cos(a) + 0.012 * sin(7 * a + 1.7))
      bands(g, rows, { n: 48, from: angle, to: 2 * PI - angle, fold, fall })
      for (const s of [-1, 1]) {
        const line = rows.map(([y, x, z]) => [y, x + 0.004, z + 0.004])
        shell(g, edge, line, { n: 2, from: angle * s - 0.024, to: angle * s + 0.024, fold, fall, ends: '' })
      }
    },
    { long, open: pilot ? 0 : 0.74 },
  )
  rig.outer.push(panel)
}

// Two poses carry the hem over the knees. All bindings and pleats share
// the same weights, including the loose panel of a wrapped garment.
function hem(rig, p) {
  const g = group(rig.hips)
  const { cut, hem: h, dye, pattern, pale } = p
  const flat = ['cassock', 'robe', 'cross', 'coat'].includes(cut)
  const fabric = flat
    ? garment('canvas', p.shirt, 2, 2)
    : surface(pattern, pattern === 'madder' || pattern === 'ajrak' ? pale : dye, 1.62, 1.75)
  wrap(g, fabric, p, cut, h, (p.seed % 37) * 0.17)
  bake(g)
  shadeFolds(g)
  for (const o of g.children) {
    const a = o.geometry.attributes.position
    o.geometry.morphAttributes.position = [-1, 1].map((s) => {
      const pose = a.clone()
      for (let k = 0; k < a.count; k++) {
        const y = Math.max(0, -a.getY(k)),
          x = a.getX(k),
          z = a.getZ(k)
        const t = y / h
        const lift = Math.max(0, 1 - Math.abs(x - 0.115 * s) * 4.5)
        pose.setXYZ(
          k,
          x * (1 + 0.065 * t),
          -y + 0.031 * lift * t + 0.025 * t * t + Math.max(0, a.getY(k)),
          z + t * (0.132 * Math.tanh(s * x * 10) + 0.094 * Math.tanh(z * 17) + 0.037) + 0.058 * t * lift,
        )
      }
      return pose
    })
    o.updateMorphTargets()
  }
  rig.hem = g
}
export function localDress(rig, p, sculpt) {
  const { head, spine } = rig
  const { cut, band, pale, edge, dark, dye, work, pattern, hair } = p
  const hat = group(head),
    sash = group(spine),
    load = group(spine)
  hem(rig, p)
  if (p.head === 'cap' || p.head === 'brim') {
    const broad = p.head === 'brim'
    const col = broad ? dark : band
    const crown = group(hat, 0, 0, -0.023)
    bands(
      crown,
      [
        [0.086, 0.175, 0.19, dark],
        [0.097, 0.199, 0.216, col],
        [0.118, 0.198, 0.214, edge],
        [0.126, 0.198, 0.213, col],
        [0.142, 0.198, 0.212, edge],
        [0.147, 0.195, 0.21, col],
        [0.209, 0.183, 0.196],
        [0.241, 0.165, 0.181],
        [0.257, 0.114, 0.113],
        [0.27, 0, 0],
      ],
      {
        n: 28,
        fold: (a, y) => Math.max(0, y - 0.14) * 0.7 * cos(7 * a),
        fall: (a, y) => (y - 0.08) * 0.12 * sin(2 * a),
      },
    )
    if (broad) {
      shell(
        crown,
        col,
        [
          [0.086, 0.176, 0.19],
          [0.077, 0.307, 0.322],
          [0.095, 0.311, 0.326],
          [0.101, 0.186, 0.2],
        ],
        {
          n: 32,
          ends: '',
          fall: (a) => 0.011 * sin(3 * a) + 0.02 * cos(a),
        },
      )
      hat.rotation.z = 0.12
    }
  } else if (p.head === 'veil') {
    const linen = garment('canvas', band, 2, 2)
    oval(hat, linen, 0, 0.157, -0.058, 0.206, 0.151, 0.211)
    const back = group(hat, 0, 0, -0.052)
    const fall = (a, y) => 0.018 * cos(3 * a) * Math.max(0, -y * 4)
    const fold = (a, y) => (0.017 + 0.24 * Math.max(0, -y)) * sin(8 * a + y * 5)
    bands(
      back,
      [
        [-0.313, 0.247, 0.231, dark],
        [-0.304, 0.247, 0.231, edge],
        [-0.295, 0.247, 0.231, linen],
        [-0.16, 0.213, 0.216],
        [0.028, 0.205, 0.213],
        [0.126, 0.21, 0.22],
        [0.22, 0.174, 0.177],
        [0.269, 0.09, 0.093],
      ],
      { n: 34, from: 1.13, to: 2 * PI - 1.13, fold, fall },
    )
    // Bias binding follows both sides of the face and the arch above it.
    swathe(
      hat,
      linen,
      [
        [-0.211, -0.266, 0.021, 0.024, 0.021, 0.051],
        [-0.194, -0.152, 0.052, 0.019, 0, 0.049],
        [-0.179, 0.017, 0.108, 0.036, 0, 0.063],
        [-0.14, 0.161, 0.127, 0.028, -0.044, 0.053],
        [0, 0.219, 0.126, 0, -0.054, 0.069],
        [0.14, 0.161, 0.127, -0.028, -0.044, 0.053],
        [0.179, 0.017, 0.108, -0.036, 0, 0.063],
        [0.194, -0.152, 0.052, -0.019, 0, 0.049],
        [0.211, -0.266, 0.021, -0.024, 0.021, 0.051],
      ],
      { steps: 28, across: 8, deep: 0.009, pleats: 2, border: edge },
    )
  } else if (p.head === 'knot') {
    const cap = group(hat, 0, 0, -0.014)
    bands(
      cap,
      [
        [0.079, 0.166, 0.19, band],
        [0.089, 0.194, 0.209, edge],
        [0.097, 0.195, 0.21, band],
        [0.113, 0.198, 0.216],
        [0.122, 0.193, 0.212],
        [0.143, 0.197, 0.216],
        [0.152, 0.19, 0.21],
        [0.181, 0.19, 0.211],
        [0.181, 0.153, 0.162],
      ],
      {
        n: 28,
        fall: (a, y) => (0.14 - y) * 0.39 * sin(a) - 0.013 * cos(2 * a),
      },
    )
    for (let j = 0; j < 2; j++) {
      oval(hat, band, 0.164, 0.117 + j * 0.04, -0.1, 0.061, 0.052, 0.071)
      path(
        hat,
        j ? band : dye,
        [
          [0.175, 0.146, -0.096],
          [0.174, 0.027, -0.127],
          [0.165, -0.133, -0.16 + 0.06 * j],
        ],
        0.028,
      )
    }
  } else if (p.id !== 3 && p.head === 'hair' && p.haircut === 'plait') {
    for (let j = 0; j < 8; j++)
      oval(
        hat,
        j === 6 ? edge : hair,
        0.019 * sin(3 * j),
        0.035 - 0.043 * j,
        -0.184,
        0.056 - 0.003 * j,
        0.056,
        0.044,
      )
  }
  bake(hat)
  const clothDye = ['ajrak', 'madder'].includes(pattern) ? pale : dye
  if (cut === 'drape' || cut === 'cross') {
    // A single uninterrupted length, tucked at the waist. Tension narrows
    // the crossing at the back and fans it out over the front shoulder.
    const w = cut === 'drape' ? 0.112 : 0.083
    swathe(
      sash,
      surface(pattern, clothDye, 2.15, 2.15),
      [
        [0.114, 0.031, -0.107, 0.042, 0.017, 0.036],
        [0.085, 0.087, -0.143, 0.065, 0.039, 0.023],
        [0.001, 0.176, -0.16, 0.081, 0.04, 0],
        [-0.093, 0.316, -0.154, 0.083, 0.032, -0.019],
        [-0.152, 0.413, -0.104, 0.083, 0.022, -0.01],
        [-0.157, 0.467, 0, 0.078, 0.021, 0],
        [-0.143, 0.426, 0.116, 0.086, 0.022, 0.022],
        [-0.084, 0.298, 0.169, w, 0.055, 0.036],
        [0.027, 0.184, 0.158, w, 0.063, -0.004],
        [0.119, 0.097, 0.131, 0.059, 0.028, -0.047],
        [0.135, 0.052, 0.073, 0.033, 0.012, -0.028],
      ],
      { steps: 26, across: 14, pleats: 3, deep: 0.01, belly: 0.015, border: edge },
    )
  }
  if (['robe', 'cross', 'cassock'].includes(cut)) {
    for (const { lower } of rig.arms) {
      const sleeve = group(lower)
      sculpt(
        sleeve,
        garment('canvas', p.shirt, 2, 3, 'xy'),
        [
          [-0.206, 0.081, 0.084],
          [-0.181, 0.076, 0.084],
          [-0.08, 0.083, 0.079],
          [0.033, 0.089, 0.088],
        ],
        14,
        0.9,
        0.038,
      )
      cyl(sleeve, dark, 0, -0.186, 0, 0.091, 0.091, 0.032)
      cyl(sleeve, edge, 0, -0.183, 0, 0.092, 0.093, 0.012)
      bake(sleeve)
    }
  }
  if (p.id === 5 || work === 'pearls') {
    for (let j = 0; j < 17; j++) {
      const a = (j - 8) * 0.159
      oval(
        sash,
        j === 8 ? metal : j % 3 ? pale : edge,
        0.134 * sin(a),
        0.317 - 0.081 * cos(a),
        (cut === 'drape' || cut === 'cross' ? 0.086 : 0.063) + 0.122 * cos(a),
        j === 8 ? 0.023 : 0.011,
      )
    }
  }
  if (work === 'vials' || work === 'papers') {
    for (let j = -1; j <= 1; j++) {
      const x = 0.172 + 0.028 * j,
        y = 0.006 + 0.046 * j
      const tube = group(sash, x, y, 0.102)
      tube.rotation.z = -0.75
      if (work === 'vials') {
        cyl(tube, j === 0 ? '#3e735f' : '#8b4127', 0, 0.02, 0, 0.028, 0.024, 0.092)
        cyl(tube, metal, 0, 0.077, 0, 0.013, 0.017, 0.026)
      } else {
        cyl(tube, pale, 0, 0.01, 0, 0.028, 0.028, 0.21)
        cyl(tube, leather, 0, 0, 0, 0.03, 0.03, 0.045)
      }
    }
  }
  bake(sash)
  if (work === 'basket') {
    rig.basket = load
    const basket = group(load, 0, 0.034, 0.389)
    cyl(basket, surface('cane', '#eec285', 1.2, 0.33), 0, 0.083, 0, 0.256, 0.173, 0.188, 16)
    for (const j of [0, 1, 2])
      cyl(basket, j === 1 ? dark : edge, 0, 0.157 + j * 0.014, 0, 0.262, 0.259, 0.014, 16)
    for (let j = 0; j < 16; j++) {
      const r = 0.197 * Math.sqrt(j / 16)
      oval(
        basket,
        [dye, '#8eaa4c', '#c97024', '#efae47'][j % 4],
        r * cos(j * 2.4),
        0.247 - 0.28 * r,
        r * sin(j * 2.4),
        0.06,
        0.049,
        0.057,
        true,
      )
    }
  } else if (work === 'bolt' || work === 'bale') {
    const packed = work === 'bale',
      z = packed ? -0.332 : 0.358
    for (let j = 0; j < (packed ? 3 : 2); j++)
      box(
        load,
        garment(j === 1 ? pattern : 'canvas', j === 1 ? clothDye : j ? dye : pale),
        0,
        0.1 + j * 0.156,
        z,
        0.514,
        0.152,
        0.301,
      )
    for (const s of [-1, 1]) {
      box(load, leather, s * 0.156, packed ? 0.257 : 0.179, z, 0.029, packed ? 0.476 : 0.319, 0.306)
      if (packed)
        path(
          load,
          leather,
          [
            [s * 0.15, 0, -0.29],
            [s * 0.17, 0.46, -0.092],
            [s * 0.167, 0.392, 0.12],
            [s * 0.17, 0.086, 0.112],
            [s * 0.147, 0.017, -0.295],
          ],
          0.021,
        )
    }
  }
  bake(load)
  const braced = work === 'basket' || work === 'bolt'
  const left = new T.Vector3(),
    right = new T.Vector3()
  rig.settle = (motion) => {
    const step = rig.legs[0].thigh.rotation.x - rig.legs[1].thigh.rotation.x
    for (const o of rig.hem.children) {
      o.morphTargetInfluences[0] = Math.min(1, Math.max(0, -step * 1.39))
      o.morphTargetInfluences[1] = Math.min(1, Math.max(0, step * 1.39))
    }
    // A spill replaces the skinned basket with physical pieces. Let the
    // arms swing freely between pickups until the normal basket is back.
    const dropped = rig.basket && motion?.spill
    if (rig.basket) load.scale.setScalar(dropped ? 0.0001 : 1)
    if (braced && !dropped) {
      rig.spine.rotation.y *= 0.55
      for (const arm of rig.arms)
        reach(
          arm,
          (arm.s === 1 ? right : left).set(arm.s * (work === 'basket' ? 0.223 : 0.268), 0.095, 0.398),
          1,
        )
    }
    if (work === 'bale') rig.spine.rotation.x += 0.117
  }
}
