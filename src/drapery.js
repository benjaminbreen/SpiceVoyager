import * as T from 'three'
import { group, surface, box, ring, oval, cyl, path, cloth, bake, handheld, garment } from './mesh.js'
import { reach } from './gesture.js'
const { sin, cos, PI } = Math
const metal = surface('brass', '#edbd69'),
  leather = '#663425'

// One continuous strip of cloth from the waist to a folded selvedge.
// A pair of morph targets moves the hem with the knees and opens the
// crease between them. The ankle stops short of the cloth on recovery.
function hem(rig, p) {
  const g = group(rig.hips)
  const { cut, hem: h, edge, dark, dye, pattern, pale } = p
  const flat = cut === 'cassock' || cut === 'robe' || cut === 'cross' || cut === 'coat'
  const fabric = flat
    ? garment('canvas', p.shirt, 2, 2)
    : surface(pattern, pattern === 'madder' || pattern === 'ajrak' ? pale : dye)
  const rows = [
    [-0.047, 0.196, dark],
    [0.01, 0.211, fabric],
    [0.155, 0.242, fabric],
    [h - 0.065, 0.263, dark],
    [h - 0.051, 0.266, edge],
    [h - 0.039, 0.266, dye],
    [h - 0.017, 0.268, edge],
    [h - 0.01, 0.269, dark],
    [h, 0.269],
  ]
  const n = handheld ? 20 : 32
  for (let j = 0; j < rows.length - 1; j++) {
    const pts = [],
      tri = [],
      uv = []
    for (let k = 0; k <= n; k++) {
      const a = (k * 2 * PI) / n
      for (let l = 0; l < 2; l++) {
        const [v, r] = rows[j + l]
        const w = r * (1.055 + 0.038 * sin(a * 9 + v * 3) + 0.019 * sin(5 * a + v))
        pts.push([w * sin(a), -v + 0.005 * sin(3 * a), (0.865 + 0.055 * cos(a)) * w * cos(a)])
        uv.push((k * 2.2) / n, -v * 1.5)
      }
      const t = k * 2
      if (k) tri.push([t - 2, t - 1, t, t - 1, t + 1, t])
    }
    const o = cloth(g, rows[j][2], pts, tri)
    o.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  }
  bake(g)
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
    const r = p.head === 'brim' ? 0.31 : 0.195
    const col = p.head === 'brim' ? dark : band
    cyl(hat, col, 0, 0.161, -0.021, 0.165, 0.196, 0.155, 20).scale.z = 1.08
    oval(hat, col, 0, 0.227, -0.021, 0.167, 0.046, 0.179)
    cyl(hat, col, 0, 0.107, -0.021, r, r, 0.019, 22).scale.z = 1.09
    for (let i = 0; i < 3; i++)
      cyl(hat, i === 1 ? dark : edge, 0, 0.129 + 0.012 * i, -0.021, 0.192, 0.193, 0.012, 20).scale.z = 1.085
    if (p.head === 'brim') hat.rotation.z = 0.135
  } else if (p.head === 'veil') {
    const linen = garment('canvas', band, 2, 2, 'xy')
    oval(hat, linen, 0, 0.121, -0.046, 0.205, 0.178, 0.22)
    sculpt(
      hat,
      linen,
      [
        [-0.296, 0.246, 0.097, -0.154],
        [-0.104, 0.188, 0.118, -0.143],
        [0.073, 0.202, 0.153, -0.098],
        [0.16, 0.187, 0.171, -0.061],
      ],
      20,
      1,
      0.028,
    )
    path(
      hat,
      edge,
      [
        [-0.2, -0.267, -0.006],
        [-0.17, -0.053, 0.13],
        [-0.117, 0.1, 0.183],
        [0, 0.147, 0.193],
        [0.117, 0.1, 0.183],
        [0.17, -0.053, 0.13],
        [0.2, -0.267, -0.006],
      ],
      0.008,
    )
    for (const s of [-1, 1]) {
      path(
        hat,
        band,
        [
          [0, 0.159, 0.148],
          [s * 0.123, 0.104, 0.14],
          [s * 0.163, -0.055, 0.08],
          [s * 0.184, -0.218, -0.025],
          [s * 0.208, -0.293, -0.075],
        ],
        0.046,
      )
    }
  } else if (p.head === 'knot') {
    for (let j = 0; j < 5; j++) {
      const b = ring(hat, j === 2 ? edge : band, 0, 0.106 + j * 0.018, -0.003, 0.17, 0.018)
      b.rotation.set(1.45, 0.14 - 0.045 * j, 0)
      b.scale.y = 1.12
    }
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
  } else if (p.head === 'hair' && p.haircut === 'plait') {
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
    const fabric = surface(pattern, clothDye, 2.6, 2, 'xy')
    for (const back of [1, -1]) {
      const pts = [],
        tri = []
      for (let j = 0; j <= 10; j++) {
        const t = j / 10,
          x = 0.139 - 0.3 * t,
          y = 0.008 + t * 0.43
        for (const s of [-1, 0, 1])
          pts.push([
            x + s * 0.088,
            y + s * 0.034,
            back * (0.162 + 0.04 * sin(PI * t) - 0.043 * t ** 4 - 0.025 * s * s),
          ])
        if (j)
          for (let k = 0; k < 2; k++) {
            const a = j * 3 + k
            tri.push([a - 3, a - 2, a, a, a - 2, a + 1])
          }
      }
      cloth(sash, fabric, pts, tri)
      for (const e of [0, 2])
        path(
          sash,
          edge,
          pts.filter((_, k) => k % 3 === e),
          0.007,
        )
    }
    // One piece over the shoulder, with the pattern carried on from the front.
    const over = [],
      uv = [],
      tri = []
    for (let k = 0; k <= 8; k++)
      for (const s of [-1, 0, 1]) {
        over.push([
          -0.161 + s * 0.088,
          0.438 + s * 0.034 + 0.033 * sin((k * PI) / 8),
          (0.119 - 0.025 * s * s) * (1 - k / 4),
        ])
        uv.push(-0.161 + s * 0.088, 0.438 + s * 0.034 + 0.032 * k)
        const n = over.length - 1
        if (k && s < 1) tri.push([n - 3, n - 2, n, n, n - 2, n + 1])
      }
    cloth(sash, surface(pattern, clothDye, 2.6, 2), over, tri).geometry.setAttribute(
      'uv',
      new T.Float32BufferAttribute(uv, 2),
    )
    for (const e of [0, 2])
      path(
        sash,
        edge,
        over.filter((_, k) => k % 3 === e),
        0.007,
      )
  }
  if (cut === 'robe' || cut === 'cross') {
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
  rig.settle = () => {
    const step = rig.legs[0].thigh.rotation.x - rig.legs[1].thigh.rotation.x
    for (const o of rig.hem.children) {
      o.morphTargetInfluences[0] = Math.min(1, Math.max(0, -step * 1.39))
      o.morphTargetInfluences[1] = Math.min(1, Math.max(0, step * 1.39))
    }
    if (braced) {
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
