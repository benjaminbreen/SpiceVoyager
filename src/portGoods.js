import * as T from 'three'
import { clothBatch } from './harbourCloth.js'
import { handheld, box, cyl, group, lathe, oval, rod, surface, swatch, cloth } from './mesh.js'

const twine = '#e9c798',
  mango = '#79432d',
  paper = '#ffedc6',
  ink = '#3a292a',
  sides = handheld ? 9 : 16
// Filled sacks bulge above the foot. A closed one is gathered and tied at the neck.
const sacks = {
  tied: [
    [0, 0],
    [0.2, 0],
    [0.262, 0.045],
    [0.3, 0.18],
    [0.31, 0.34],
    [0.283, 0.46],
    [0.18, 0.535],
    [0.082, 0.575],
    [0.076, 0.6],
    [0.13, 0.655],
    [0.1, 0.665],
    [0, 0.61],
  ],
  open: [
    [0, 0],
    [0.2, 0],
    [0.262, 0.045],
    [0.3, 0.18],
    [0.308, 0.38],
    [0.288, 0.52],
    [0.3, 0.56],
    [0.316, 0.6],
    [0.296, 0.625],
    [0.262, 0.59],
  ],
}
const amphora = [
  [0, 0],
  [0.15, 0],
  [0.178, 0.03],
  [0.23, 0.18],
  [0.272, 0.36],
  [0.274, 0.45],
  [0.235, 0.54],
  [0.16, 0.595],
  [0.13, 0.625],
  [0.134, 0.65],
  [0.162, 0.672],
  [0.156, 0.69],
  [0.118, 0.684],
]
const roll = (g, c, x, y, z, r, h) => rod(g, c, [x - h / 2, y, z], [x + h / 2, y, z], r, r, 9)

// Cargo displayed at the clerk's scale, on the sorting boards and in the moving sling.
// All parts bake into a small number of meshes per display.
export function parcel(root, c, x, y, z, size = 1, open = false) {
  const g = group(root, x, y, z)
  g.userData.street = true
  g.scale.setScalar(size)
  const { dye, trim, form } = c
  if (form === 'jar') {
    const glaze = surface('glaze', '#734934')
    lathe(g, glaze, 0, 0, 0, amphora, handheld ? 10 : 18)
    for (const b of [-1, 1]) {
      rod(g, trim, [b * 0.18, 0.58, 0], [b * 0.32, 0.56, 0], 0.032)
      rod(g, trim, [b * 0.32, 0.56, 0], [b * 0.25, 0.42, 0], 0.033)
    }
    cyl(g, open ? ink : twine, 0, 0.68, 0, 0.118, 0.118, 0.015)
    for (const [h, r] of [
      [0.24, 0.246],
      [0.28, 0.257],
      [0.46, 0.274],
    ])
      cyl(g, twine, 0, h, 0, r, r, 0.016, sides)
  } else if (form === 'bolt' || form === 'print') {
    for (let j = 0; j < 3; j++) {
      const idx = j === 2 ? 0 : j ? 0.137 : -0.137,
        h = j === 2 ? 0.364 : 0.132
      const material = surface(form === 'print' ? 'chintz' : 'pinstripe', [dye, paper, trim][j], 1, 2)
      roll(g, material, 0, h, idx, 0.132, 0.765)
      for (const d of [-1, 1]) {
        roll(g, j === 1 ? dye : paper, d * 0.317, h, idx, 0.136, 0.04)
        roll(g, mango, d * 0.393, h, idx, 0.052, 0.028)
      }
    }
  } else if (form === 'sack' || form === 'dates') {
    const burlap =
      form === 'dates' ? surface('cane', '#e2bd84', 3, 1.2) : surface('canvas', '#c9a470', 3, 1.4)
    lathe(g, burlap, 0, 0, 0, sacks[open ? 'open' : 'tied'], sides)
    if (!open) cyl(g, twine, 0, 0.588, 0, 0.087, 0.087, 0.03, 8)
    for (const [h, r] of [
      [0.157, 0.297],
      [0.216, 0.306],
    ])
      cyl(g, h < 0.2 ? dye : trim, 0, h, 0, r, r, 0.03, sides)
    if (open) {
      cyl(g, ink, 0, 0.59, 0, 0.26, 0.26, 0.01)
      for (let k = 0; k < 19; k++)
        oval(
          g,
          form === 'dates' ? '#783520' : '#a69751',
          0.044 * Math.sqrt(k) * Math.sin(k * 2.4),
          0.66 - k * 0.003,
          0.044 * Math.sqrt(k) * Math.cos(k * 2.4),
          0.042,
          0.036,
          0.068,
          true,
        )
    }
  } else if (form === 'tin' || form === 'cake') {
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3 - j; k++) {
        const h = 0.075 + 0.149 * j,
          v = (k - (2 - j) / 2) * 0.184
        box(
          g,
          form === 'tin' ? (k ? '#788588' : '#98a2a1') : k ? dye : '#222a56',
          0,
          h,
          v,
          0.694,
          0.138,
          0.165,
        )
        box(g, form === 'tin' ? '#525158' : trim, 0, h + 0.069, v, 0.12, 0.008, 0.07)
      }
  } else if (open) {
    cyl(g, mango, 0, 0.131, 0, 0.36, 0.27, 0.214, sides)
    cyl(g, trim, 0, 0.235, 0, 0.377, 0.377, 0.05, sides)
    cyl(g, ink, 0, 0.26, 0, 0.34, 0.34, 0.01)
    for (let j = 0; j < (form === 'case' ? 1 : 23); j++) {
      const x = 0.06 * Math.sqrt(j) * Math.sin(j * 2.4),
        z = 0.06 * Math.sqrt(j) * Math.cos(j * 2.4),
        y = 0.37 - j * 0.004
      if (form === 'mace') box(g, j % 3 ? trim : '#ed6329', x, y, z, 0.054, 0.036, 0.163, j * 1.7)
      else if (form === 'case') {
        oval(g, '#cea376', x, y, z, 0.188, 0.188, 0.188)
        cyl(g, '#dad0b8', x, y, z, 0.198, 0.192, 0.05)
      } else if (form === 'shell') oval(g, j % 4 ? paper : '#cec3aa', x, y, z, 0.055, 0.05, 0.053)
      else oval(g, j % 3 ? '#c47829' : paper, x, y, z, 0.068, 0.055, 0.067, true)
    }
  } else {
    box(g, surface('teak', '#c78752'), 0, 0.236, 0, 0.708, 0.466, 0.524)
    box(g, dye, 0, 0.445, 0, 0.717, 0.075, 0.535)
    for (const b of [-1, 1]) box(g, mango, 0, 0.137, b * 0.266, 0.683, 0.04, 0.02)
  }
  if (!open && form !== 'jar') {
    const h = form === 'sack' || form === 'dates' ? 0.463 : 0.5
    for (const u of [-0.205, 0.205]) {
      if (form === 'print' || form === 'bolt') {
        // Follow the tangent from each lower bolt to the single top one.
        for (const d of [-1, 1]) {
          const a = [u, 0.203, d * 0.251],
            b = [u, 0.435, d * 0.117]
          rod(g, twine, [u, 0.018, d * 0.228], a, 0.016)
          rod(g, twine, a, b, 0.016)
          rod(g, twine, b, [u, 0.5, 0], 0.016)
        }
      } else {
        for (const d of [-1, 1]) rod(g, twine, [u, 0, d * 0.259], [u, h, d * 0.274], 0.022)
        rod(g, twine, [u, h, -0.274], [u, h, 0.274], 0.023)
      }
    }
    box(g, paper, 0, 0.174, 0.271, 0.16, 0.162, 0.021).rotation.z = 0.24
    box(g, dye, 0, 0.174, 0.29, 0.074, 0.074, 0.02).rotation.z = 0.79
  }
  return g
}

// One dynamic cloth mesh per neighbourhood. The top row is pinned to the
// catenary and the free hem follows the breeze, even on the light setting.
export function washLines(parent, c) {
  const pos = [],
    color = [],
    uv = [],
    faces = []
  const pale = ['#fff1c9', '#e3b487', '#fff5d8', '#eecb92']
  const shade = new T.Color()
  function hang(g, a, b, seed, panels = 4) {
    const q = new T.Vector3(),
      prev = new T.Vector3()
    g.updateWorldMatrix(true, false)
    const xf = parent.matrixWorld.clone().invert().multiply(g.matrixWorld)
    const rope = (f) =>
      q
        .fromArray(a)
        .lerp(prev.fromArray(b), f)
        .addScaledVector(T.Object3D.DEFAULT_UP, -0.26 * Math.sin(f * Math.PI))
    for (let k = 0; k < 9; k++)
      rod(g, '#593525', rope(k / 9).toArray(), rope((k + 1) / 9).toArray(), 0.015, 0.015, 4)
    for (let n = 0; n < panels; n++) {
      const j = seed + n
      const h = 0.69 + ((j * 7) % 9) * 0.075
      const shirt = j % 4 === 0
      const tint = [c.dye, pale[j % 4], c.trim, '#fff5da', pale[(j + 1) % 4]][j % 5]
      const start = pos.length / 3
      const cuts = handheld ? [0, 0.23, 0.31, 0.74, 0.84, 1] : [0, 0.22, 0.32, 0.74, 0.84, 0.899, 0.935, 1]
      for (const [v, t] of cuts.entries())
        for (let u = 0; u <= 6; u++) {
          const w = shirt && v > 1 ? 0.61 : 0.89
          const f = (n + 0.5 + w * (u / 6 - 0.5)) / panels
          rope(f)
          q.y -= h * t
          q.z += 0.052 * Math.sin(0.8 + j + u * 1.99) + 0.17 * t * t
          q.applyMatrix4(xf)
          pos.push(...q.toArray())
          uv.push(u / 6, t)
          shade.set(
            v === (handheld ? 4 : 5) || (!shirt && v === 3 && j % 3 === 0)
              ? n % 2
                ? c.dye
                : '#fff1ce'
              : tint,
          )
          shade.multiplyScalar(0.89 + 0.12 * Math.cos(u * 2 + j))
          color.push(shade.r, shade.g, shade.b)
          if (v && u) {
            const k = start + v * 7 + u
            faces.push(k - 8, k - 7, k, k - 8, k, k - 1)
          }
        }
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [key, a, d] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['color', color, 3],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(a, d))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const time = { value: 0 }
    const mat = new T.MeshStandardMaterial({
      map: swatch('linen'),
      roughness: 0.97,
      vertexColors: true,
      side: T.DoubleSide,
    })
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.laundryTime = time
      sh.vertexShader =
        'uniform float laundryTime;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float gust=sin(laundryTime*2.1+position.x*.82+position.z*.7-uv.y*3.);
        transformed.xz+=vec2(.25,.115)*uv.y*(.53+.47*gust);
        transformed.y+=uv.y*uv.y*(.05+.048*gust);`,
        )
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.receiveShadow = true
    parent.add(mesh)
    return { time, dispose: () => mat.dispose() }
  }
  return { hang, finish }
}

// The handler's tools at the top of the pier. Each station also has its
// own roof profile. The forward face of the shaded table is local +X.
export function fittings(g, c, yard) {
  const { id, dye, trim } = c
  const cane = surface('cane', '#f4ca93', 1.1, 1.15)
  const print = surface(id === 2 ? 'ajrak' : id === 8 ? 'chintz' : 'pinstripe', paper, 1, 1)
  if (id === 0) {
    for (let j = 0; j < 3; j++) {
      cyl(g, cane, 0, 0.19 + j * 0.27, -0.6, 0.39, 0.28, 0.28, 10)
      cyl(g, mango, 0, 0.326 + j * 0.27, -0.6, 0.4, 0.4, 0.036, 10)
    }
    // Oyster heap and a suspended perforated sieve.
    for (let j = 0; j < 35; j++)
      oval(
        g,
        j % 3 ? '#aba091' : paper,
        0.32 * Math.sin(78 * j),
        0.13 + 0.12 * Math.sin(j) ** 2,
        0.53 + 0.38 * Math.cos(44 * j),
        0.128,
        0.061,
        0.092,
        true,
      )
    for (let j = -4; j <= 4; j++)
      for (const a of [-1, 1])
        rod(g, twine, [j * 0.065, 0.87, 0.24], [a * 0.28, 0.87, 0.54 + j * 0.061], 0.009, 0.009, 4)
    rod(g, mango, [0, 0, 1], [0, 1.55, 1], 0.047)
    rod(g, mango, [0, 1.5, 1], [0, 1.5, 0.46], 0.041)
    for (const a of [-1, 1]) rod(g, ink, [0, 1.5, 0.46], [a * 0.28, 0.87, 0.27], 0.012)
  } else if (id === 1) {
    for (let k = 0; k < 2; k++) {
      box(g, mango, 0, 0.32 + k * 0.55, 0, 0.69, 0.063, 1.69)
      for (let j = 0; j < 4; j++) {
        const v = j * 0.384 - 0.59,
          h = 0.35 + k * 0.55
        cyl(g, j % 2 ? dye : '#396769', 0, h + 0.153, v, 0.12, 0.135, 0.33, 8)
        for (const n of [0.08, 0.26]) cyl(g, paper, 0, h + n, v, 0.14, 0.14, 0.032, 8)
        cyl(g, twine, 0, h + 0.35, v, 0.08, 0.118, 0.08, 8)
      }
    }
    for (const v of [-0.79, 0.79]) box(g, mango, 0, 0.42, v, 0.61, 0.88, 0.07)
  } else if ([2, 3, 7, 8].includes(id)) {
    for (const v of [-0.87, 0.87]) {
      rod(g, mango, [0, 0, v], [0, 2.44, v], 0.049)
      box(g, mango, 0, 0.049, v, 0.78, 0.093, 0.117)
      for (const s of [-1, 1]) {
        rod(g, mango, [s * 0.35, 0.09, v], [0, 0.46, v], 0.027)
        cyl(g, twine, 0, 2.29 + 0.076 * s, v, 0.068, 0.068, 0.041, 7)
      }
    }
    rod(g, twine, [0, 2.29, -1], [0, 2.29, 1], 0.054)
    if (id !== 2) {
      // The end piece faces an arriving boat. Keep its free edge out of the static batch.
      rod(g, mango, [-0.54, 2.29, -0.977], [0.54, 2.29, -0.977], 0.047)
      for (const u of [-0.39, 0.39]) box(g, twine, u, 2.26, -0.985, 0.041, 0.164, 0.132)
      const stand = group(yard)
      stand.position.copy(g.position)
      stand.scale.copy(g.scale)
      const cloth = clothBatch(stand)
      cloth.panel(
        id === 8 ? 'chintz' : 'canvas',
        id === 3 ? dye : paper,
        0,
        2.313,
        -1.03,
        0.933,
        1.24,
        id,
        -1,
      )
      cloth.finish()
    }
    for (let k = 0; k < 3; k++) {
      const sample = k === 1 ? print : k === 2 ? dye : trim
      const x = k * 0.51 - 0.51,
        h = 0.89 + k * 0.093
      box(g, sample, 0, 2.28 - h * 0.5, x, 0.031, h, 0.49)
      for (const u of [0.09, 0.15]) box(g, paper, 0, 2.28 - h + u, x, 0.047, 0.023, 0.49)
    }
    if (id === 2) {
      for (const v of [-0.42, 0.42]) {
        cyl(g, mango, 0, 0.346, v, 0.38, 0.31, 0.692, 10)
        cyl(g, dye, 0, 0.692, v, 0.364, 0.364, 0.022, 10)
        for (const h of [0.14, 0.55]) cyl(g, ink, 0, h, v, 0.335 + h * 0.102, 0.335 + h * 0.102, 0.042, 10)
        rod(g, twine, [0, 0.6, v], [0.21, 1.18, v + 0.14], 0.018)
      }
    } else {
      for (const v of [-0.43, 0.43]) parcel(g, c, 0, 0, v, 1.1)
      if (id === 7) rod(g, twine, [0.21, 0.56, -0.8], [0.14, 0.56, 0.8], 0.036)
      if (id === 8)
        for (let j = 0; j < 5; j++)
          box(g, j % 2 ? ink : mango, 0, 0.602 + j * 0.068, 0.41, 0.32, 0.067, 0.34, 0.36 * j)
      if (id === 3) parcel(g, c, 0, 0.56, 0, 0.91)
    }
  } else if (id === 4) {
    for (let j = 0; j < 3; j++) parcel(g, c, 0, 0, (j - 1) * 0.67, [0.89, 1.38, 1][j], j === 2)
  } else if (id === 6) {
    for (const v of [-0.9, 0.9]) rod(g, mango, [0, 0, v], [0, 1.9, v], 0.05)
    rod(g, mango, [0, 1.82, -0.99], [0, 1.82, 0.99], 0.047)
    for (let j = 0; j < 4; j++) {
      const v = j * 0.45 - 0.655
      rod(g, twine, [0, 1.82, v], [0, 1.2, v], 0.019)
      for (let b = 0; b < 9; b++)
        oval(
          g,
          b % 2 ? '#a7511b' : '#ca7028',
          0.126 * Math.cos(b * 2.4),
          1.52 - 0.043 * b,
          v + 0.12 * Math.sin(b * 2.4),
          0.082,
          0.115,
          0.076,
          true,
        )
    }
    for (let j = 0; j < 3; j++) box(g, cane, 0, 0.114 + 0.239 * j, 0.13 * j, 0.592, 0.214, 1.15)
  } else if (id === 10) {
    parcel(g, c, 0, 0, -0.45)
    parcel(g, c, 0, 0, 0.45)
    parcel(g, c, 0, 0.45, 0)
    box(g, ink, 0, 0.2, 0.94, 0.65, 0.4, 0.083)
    for (let n = 0; n < 4; n++) box(g, paper, -0.33, 0.099 + n * 0.057, 0.94, 0.022, 0.025, 0.056)
  } else {
    // Raised reed trays, with clearance between tiers to let air circulate.
    const tiers = id === 9 ? 2 : 3
    for (const x of [-0.34, 0.34])
      for (const v of [-0.82, 0.82]) box(g, mango, x, 0.645, v, 0.063, 1.29, 0.066)
    for (let k = 0; k < tiers; k++) {
      const y = 0.37 + k * 0.435
      box(g, cane, 0, y, 0, 0.79, 0.056, 1.75)
      for (const x of [-0.36, 0.36]) box(g, mango, x, y + 0.032, 0, 0.051, 0.108, 1.78)
      for (const z of [-0.845, 0.845]) box(g, mango, 0, y + 0.043, z, 0.763, 0.086, 0.036)
      for (let j = 0; j < 26; j++) {
        const tint = (
          id === 5 ? ['#98965b', '#b7b579'] : id === 9 ? ['#bf814c', '#fae2a0'] : ['#d94220', '#ec921c']
        )[j % 2]
        const angle = 2.4 * j + k * 4.1,
          r = Math.sqrt(j / 26),
          x = 0.26 * r * Math.sin(angle),
          z = 0.74 * r * Math.cos(angle)
        if (id === 11) {
          const blade = cloth(
            g,
            tint,
            [
              [-0.035, 0, 0],
              [0, 0.044, -0.106],
              [0.012, 0.031, 0],
              [0, 0.016, 0.115],
              [0.036, 0, 0],
            ],
            [
              [0, 1, 2],
              [2, 1, 4],
              [0, 2, 3],
              [2, 4, 3],
            ],
          )
          blade.position.set(x, y + 0.028, z)
          blade.rotation.y = j
        } else {
          // Low green beans on the reed tray, taller broken pieces of resin.
          const bean = id === 5
          const bit = lathe(
            g,
            tint,
            x,
            y + 0.028,
            z,
            [
              [0.046, 0],
              [0.066, 0.022],
              [0.043, bean ? 0.047 : 0.091],
              [0, bean ? 0.05 : 0.106],
            ],
            bean ? 6 : 4,
          )
          bit.scale.x = bean ? 0.63 : 0.88
          bit.rotation.y = angle * 3
        }
      }
    }
    if (id === 9) parcel(g, c, 0, 0.887, 0, 1.16, true)
  }
}
