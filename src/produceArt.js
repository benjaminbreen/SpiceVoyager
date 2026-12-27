// One model per kind, centred on its solid body. Match the rim, jar and
// cloth borders carried by the grower so the load survives the handoff.
import { box, cyl, rod, lathe, oval, cloth, surface, handheld } from './mesh.js'

const { sin, cos } = Math
const straw = '#eab75c',
  russet = '#9d4a29',
  ivory = '#fff1cf',
  white = '#ffffff'

// A folded leaf, midrib raised.
function leaf(g, c, x, y, z, a, length) {
  const point = (u, h, v) => [
    x + length * (sin(a) * u + cos(a) * v),
    y + length * h,
    z + length * (cos(a) * u - sin(a) * v),
  ]
  cloth(
    g,
    c,
    [
      point(0, 0, 0),
      point(0.53, 0.28, -0.28),
      point(0.46, 0.38, 0),
      point(0.55, 0.23, 0.28),
      point(1, 0.08, 0),
    ],
    [
      [0, 1, 2],
      [2, 1, 4],
      [0, 2, 3],
      [2, 4, 3],
    ],
  )
}

// A few larger individual seeds on top of the handful, with smaller ones
// falling away around its edge. Keep the loose grains in the same instance.
function seeds(g) {
  for (let j = 0; j < 28; j++) {
    const a = j * 2.4,
      r = 0.011 + 0.0064 * j,
      y = Math.max(-0.022, 0.027 - 0.39 * r),
      x = sin(a) * r * 1.12,
      z = cos(a) * r * 0.84
    const p = [
      [-0.023, 0, 0],
      [0.023, 0, 0],
      [0, 0, -0.012],
      [0, 0, 0.012],
      [0, 0.019, 0],
    ].map(([u, h, v]) => [x + u, y + h, z + v])
    cloth(g, j % 3 ? white : '#dcc9ab', p, [
      [0, 2, 4],
      [2, 1, 4],
      [1, 3, 4],
      [3, 0, 4],
    ]).rotation.y = sin(j * 3.4)
  }
}

export const produceArt = {
  farmBasket(g) {
    const n = handheld ? 10 : 18,
      reed = (c) => surface('wicker', c, 3, 1)
    lathe(
      g,
      reed('#bd7e3d'),
      0,
      -0.132,
      0,
      [
        [0, 0],
        [0.178, 0.013],
        [0.263, 0.25],
        [0.252, 0.264],
        [0.222, 0.256],
      ],
      n,
    )
    lathe(
      g,
      reed('#97532c'),
      0,
      -0.132,
      0,
      [
        [0.222, 0.256],
        [0.156, 0.046],
        [0, 0.046],
      ],
      n,
    )
    for (let j = 0; j < 5; j++) {
      const r = 0.19 + 0.02 * j,
        h = j === 2 ? 0.015 : 0.009
      lathe(
        g,
        reed(j === 2 ? russet : straw),
        0,
        -0.101 + 0.054 * j,
        0,
        [
          [r - 0.006, -h],
          [r, h],
        ],
        n,
      )
    }
    lathe(
      g,
      reed(straw),
      0,
      -0.132,
      0,
      [
        [0.263, 0.245],
        [0.266, 0.258],
        [0.246, 0.268],
        [0.221, 0.255],
      ],
      n,
    )
  },
  orange(g) {
    oval(g, white, 0, 0, 0, 0.085, 0.081, 0.085)
    rod(g, '#655032', [0, 0.076, 0], [0.008, 0.098, 0], 0.009, 0.006, 5)
    leaf(g, '#51e361', 0.004, 0.091, 0, 0.79, 0.082)
    leaf(g, '#76ef50', 0.004, 0.091, 0, -1.33, 0.043)
  },
  dateBunch(g) {
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2
      oval(
        g,
        ['#721f12', '#983414', '#b94a19', '#852313'][j],
        0.041 * sin(a),
        0.011 * sin(j * 2.3),
        0.041 * cos(a),
        0.041,
        0.071,
        0.037,
        true,
      ).rotation.z = 0.32 * sin(a)
    }
    rod(g, '#a48135', [0, 0.034, 0], [0.022, 0.1, 0], 0.011, 0.007, 5)
    leaf(g, '#658233', 0.014, 0.084, 0, -2, 0.061)
  },
  cottonBoll(g) {
    for (let j = 0; j < 3; j++) {
      const a = j * 2.094
      oval(g, j === 1 ? ivory : '#fff9ee', sin(a) * 0.042, 0.008, cos(a) * 0.042, 0.064, 0.078, 0.069, true)
      leaf(g, '#af6e32', 0, -0.074, 0, a, 0.103)
    }
    rod(g, '#7d4a2f', [0, -0.055, 0], [0.014, -0.099, 0], 0.031, 0.009, 6)
  },
  banana(g) {
    const peel = lathe(
      g,
      '#ffd338',
      0,
      0,
      0,
      [
        [0, -0.125],
        [0.019, -0.12],
        [0.039, -0.074],
        [0.043, 0],
        [0.038, 0.065],
        [0.021, 0.12],
        [0, 0.125],
      ],
      7,
    )
    const p = peel.geometry.attributes.position
    for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) - 3.54 * p.getY(j) ** 2 + 0.024)
    peel.geometry.computeVertexNormals()
    peel.rotation.z = -Math.PI / 2
    rod(g, '#724727', [-0.136, 0.037, 0], [-0.113, 0.021, 0], 0.013, 0.018, 5)
    rod(g, '#799833', [0.113, 0.021, 0], [0.137, 0.051, 0], 0.021, 0.013, 5)
  },
  grain(g) {
    const pile = lathe(
      g,
      '#ebd6b8',
      0,
      0,
      0,
      [
        [0.14, -0.025],
        [0.051, 0.009],
        [0, 0.024],
      ],
      9,
    )
    const p = pile.geometry.attributes.position
    for (let j = 0; j < p.count; j++) {
      const k = 1 + 0.13 * sin(j % 27)
      p.setX(j, p.getX(j) * 1.13 * k)
      p.setZ(j, p.getZ(j) * 0.83 * k)
    }
    pile.geometry.computeVertexNormals()
    seeds(g)
  },
  saltChunk(g) {
    oval(g, '#fff9f0', 0, 0, 0, 0.089, 0.059, 0.078, true)
    box(g, '#e7d2bc', 0.037, 0.017, 0.031, 0.051, 0.055, 0.064, 0.68).rotation.z = 0.21
    box(g, '#fffbf7', -0.028, -0.025, -0.019, 0.062, 0.056, 0.068, -0.52).rotation.x = 0.34
  },
  stalk(g) {
    rod(g, white, [-0.569, 0, 0], [0.569, 0, 0], 0.036, 0.034, 7)
    for (const x of [-0.371, -0.03, 0.29]) {
      rod(g, '#916a48', [x - 0.011, 0, 0], [x, 0, 0], 0.039, 0.039, 7)
      lathe(
        g,
        '#ded070',
        x,
        0,
        0,
        [
          [0.04, 0],
          [0.036, 0.021],
        ],
        7,
      ).rotation.z = -Math.PI / 2
    }
  },
  fold(g) {
    const cotton = (c) => surface('canvas', c, 1.1, 0.78)
    const layer = (c, w, h, d) => box(g, c, 0, 0, 0, w, h, d).scale.set(w, h, d)
    layer(cotton(ivory), 0.485, 0.066, 0.336)
    layer(cotton('#cb946a'), 0.488, 0.012, 0.34)
    for (const s of [-1, 1]) {
      box(g, cotton(straw), 0.114 * s, 0, 0, 0.018, 0.069, 0.343)
      box(g, white, 0.185 * s, 0, 0, 0.025, 0.069, 0.343)
    }
  },
  waterJar(g) {
    const clay = (c) => surface('glaze', c),
      n = handheld ? 12 : 18
    lathe(
      g,
      clay('#a54925'),
      0,
      -0.234,
      0,
      [
        [0, 0],
        [0.089, 0.003],
        [0.194, 0.152],
        [0.19, 0.28],
        [0.085, 0.394],
        [0.086, 0.431],
        [0.108, 0.444],
        [0.108, 0.467],
        [0.068, 0.467],
        [0.068, 0.392],
      ],
      n,
    )
    for (const y of [0.176, 0.203, 0.231])
      lathe(
        g,
        clay(y === 0.203 ? ivory : straw),
        0,
        y - 0.234,
        0,
        [
          [0.196, -0.009],
          [0.196, 0.009],
        ],
        n,
      )
    cyl(g, clay('#42281b'), 0, 0.168, 0, 0.069, 0.069, 0.009, n)
  },
}
