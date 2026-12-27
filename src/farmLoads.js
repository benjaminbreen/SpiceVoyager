import { group, oval, box, rod, lathe, cyl, bake } from './mesh.js'
import { smooth } from './coasts.js'

const { sin, cos } = Math
const straw = '#eab75c',
  russet = '#9d4a29',
  blue = '#234874',
  ivory = '#fff1cf'

function fill(g, cargo, partial) {
  if (cargo === 'water') {
    lathe(g, '#a54925', 0, 0, 0, [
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
    ])
    for (const y of [0.176, 0.203, 0.231]) cyl(g, y === 0.203 ? ivory : straw, 0, y, 0, 0.196, 0.196, 0.018)
    return
  }
  if (cargo === 'cloth') {
    for (let n = 0; n < (partial ? 2 : 5); n++) {
      const bundle = group(g, 0, 0.034 + n * 0.067, 0)
      bundle.rotation.y = 0.065 * sin(n * 13)
      box(bundle, n % 2 ? ivory : '#f6d9ae', 0, 0, 0, 0.485, 0.067, 0.336)
      for (const s of [-1, 1]) {
        box(bundle, n % 2 ? blue : russet, 0.185 * s, 0, 0, 0.025, 0.068, 0.341)
        box(bundle, straw, 0.114 * s, 0, 0, 0.018, 0.068, 0.343)
      }
    }
    return
  }
  if (cargo === 'cane') {
    for (let n = 0; n < (partial ? 4 : 9); n++) {
      const y = 0.113 + 0.067 * sin(2.4 * n),
        z = 0.069 * cos(2.4 * n)
      rod(
        g,
        ['#bad564', '#8a9939', '#d7b450'][n % 3],
        [-0.57 - 0.047 * sin(n), y, z],
        [0.579 + 0.053 * cos(n), y, z],
        0.036,
        0.035,
        6,
      )
    }
    for (const x of [-0.354, 0.354])
      rod(g, russet, [x - 0.031, 0.116, 0], [x + 0.031, 0.116, 0], 0.114, 0.114, 12)
    return
  }
  lathe(g, '#b97a38', 0, 0, 0, [
    [0, 0],
    [0.178, 0.013],
    [0.263, 0.25],
    [0.252, 0.264],
    [0.222, 0.256],
    [0.165, 0.084],
  ])
  for (let j = 0; j < 5; j++) {
    const r = 0.19 + 0.02 * j
    cyl(g, j === 2 ? russet : straw, 0, 0.031 + 0.054 * j, 0, r, r - 0.006, j === 2 ? 0.029 : 0.018)
  }
  if (cargo === 'orange' || cargo === 'cotton' || cargo === 'dates') {
    const date = cargo === 'dates'
    for (let j = 0; j < (partial ? 6 : 13); j++) {
      const x = (j < 8 ? 0.181 : 0.084) * sin(j * 2.4),
        z = (j < 8 ? 0.181 : 0.084) * cos(j * 2.4)
      const colour = date
        ? j % 2
          ? '#772315'
          : russet
        : cargo === 'orange'
          ? j % 3
            ? '#ff9619'
            : '#ee5b12'
          : ivory
      oval(g, colour, x, 0.265 + (j < 8 ? 0 : 0.066), z, 0.077, 0.078, 0.077, true)
    }
    if (cargo !== 'cotton' && !partial)
      for (let j = 0; j < 4; j++)
        oval(
          g,
          '#5c982b',
          0.146 * sin(j * 2.4),
          0.353 + 0.017 * cos(j),
          0.144 * cos(j * 2.4),
          0.092,
          0.024,
          0.052,
          true,
        ).rotation.y = j
  } else if (cargo === 'banana') {
    for (let j = 0; j < (partial ? 5 : 10); j++) {
      const bunch = group(g, 0, 0.234 + 0.009 * j, 0)
      bunch.rotation.y = j * 2.4
      rod(bunch, '#ecb52d', [0, 0, 0], [0.185, 0.022, 0], 0.04, 0.047, 6)
      rod(bunch, '#ffda45', [0.185, 0.022, 0], [0.246, 0.139, 0], 0.047, 0.023, 6)
    }
  } else {
    const c = { salt: '#fffbf5', rice: '#fff1bc', millet: '#d69639', grain: '#edbc67' }[cargo]
    oval(g, c, 0, partial ? 0.18 : 0.251, 0, 0.246, 0.125, 0.246)
    for (let j = 0; j < (partial ? 6 : 13); j++)
      oval(
        g,
        c,
        0.146 * sin(j * 2.4),
        partial ? 0.269 : 0.346,
        0.146 * cos(j * 2.4),
        0.043,
        0.031,
        0.038,
        true,
      )
  }
}

// The parcel has its own pivot. Once put down at the market it stays there
// even as the empty-handed grower turns and walks back through the gate.
export function load(scene, cargo, partial = false) {
  const g = group(scene)
  g.userData.street = true
  g.name = cargo
  g.userData.partial = partial
  fill(g, cargo, partial)
  bake(g)
  return g
}

export function carry(g, p, stall, t) {
  const { mode, phase, progress, lift } = p
  const placed = mode === 'return' || (mode === 'market' && progress >= 0.087)
  const high = mode === 'outbound' ? lift : mode === 'market' ? 1 - smooth(0, 0.087, progress) : 0
  const lean = 1 - high
  const y = high * (0.807 + 0.016 * p.pace * cos(2 * phase))
  const z = 0.42 + 0.17 * lean
  const pos = placed ? stall : p
  g.position.set(pos.x + sin(pos.yaw) * z, pos.y + y, pos.z + cos(pos.yaw) * z)
  g.rotation.y = pos.yaw
  g.rotation.z = high * 0.028 * p.pace * sin(phase)
  if (mode === 'return') return {}
  const reach = mode === 'outbound' ? 1 : 1 - smooth(0.088, 0.145, progress)
  const show = sin(t * 2.81)
  // After setting the parcel down, look up to greet the buyer with both
  // arms relaxed. Let the normal walk take over for the trip home.
  if (!reach) return { nod: 0.104 * show, turn: 0.38 * sin(1.21 * t) }
  const grip =
    g.name === 'cane' || (g.name === 'cloth' && g.userData.partial)
      ? 0.096
      : g.name === 'water'
        ? 0.172
        : 0.22
  const width = g.name === 'water' ? 0.189 : 0.246
  return {
    hands: [-1, 1].map((s) => [
      s * (width + 0.049 * (1 - reach)),
      (y + grip + s * width * sin(g.rotation.z)) * reach + 0.757 * (1 - reach),
      z * reach + 0.122 * (1 - reach),
    ]),
    drop: (grip < 0.12 ? 0.455 : 0.387) * lean * reach,
    bend: (0.116 + 0.954 * lean) * reach,
    nod: 0.135 * lean - 0.074 * high + 0.081 * show,
    turn: 0.16 * sin(1.21 * t),
  }
}
