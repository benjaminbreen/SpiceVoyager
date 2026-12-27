import { performances } from './acting.js'
import { distantWalker } from './distant.js'
import { glove, complexion } from './portrait.js'
import { performer, reach as solveArm } from './gesture.js'
import { ankle, rise, plantOf, walkShare, smooth } from './gait.js'
import { acrobat } from './moves.js'
import { bands, swathe } from './cloth.js'
import { dress } from './costume.js'
import * as T from 'three'
import { sculpt, strand, coil, hairlines } from './anatomy.js'
import { headOf, person } from './figure.js'
import { faceOf } from './faces.js'
import { holding } from './heldArt.js'
import { tools } from './tools.js'
import { group, box, cyl, rod, oval, ring, path, cream, bake, garment } from './mesh.js'
import { rng, TAU, clamp } from './world.js'
const { sin, cos, PI, abs } = Math
const metal = '#c18a46',
  cord = '#b48158',
  sole = '#362320',
  ink = '#26191c'
function faceModel(parent, s, hair, id, R, variant, look) {
  const f = { ...faceOf(id, variant, look) }
  const covered = look && ['veil', 'scarf', 'cap', 'brim', 'knot', 'straw'].includes(look.head)
  const plait = look?.head === 'hair' && look.haircut === 'plait'
  const curls = !covered && id > 3 && look?.haircut === 'curls'
  const tied = id === 1 || (id === 5 && look && !covered && !plait)
  const drawn = tied || plait || id === 2
  f.hair = {
    edge: hairlines[drawn ? 'drawn' : 'short'],
    knot: drawn ? [0, 0.12, -0.2] : [0.04, 0.24, -0.12],
    thick: covered ? 0.009 : tied || plait ? 0.014 : 0.023,
    parted: drawn,
    curls,
    wave: curls ? 1.15 : drawn ? 0.21 : 0.7,
  }
  if (id === 0) {
    f.moles = []
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++)
        f.moles.push([side * (0.047 + R() * 0.058), -0.032 - R() * 0.018, 0.0014 + R() * 0.0011])
  }
  const { head, base, headdress, eyes, brows, pupils, mouth, articulate } = headOf(
    parent,
    { skin: s, hair },
    f,
  )
  const line = new T.Color(hair).multiplyScalar(1.21)
  for (const side of [-1, 1]) {
    if (id !== 3 && (id !== 0 || side < 0) && (!look || id === 5 || variant % 3 === 1)) {
      const ear = group(base, side * 0.147, -0.01, 0.002)
      ring(ear, id === 2 ? '#efd7af' : metal, 0, -0.048, 0.018, 0.019, 0.0038)
      if (id === 2 || (id === 5 && variant % 3 !== 1)) oval(ear, cream, 0, -0.071, 0.017, 0.008, 0.015, 0.008)
    }
    if (!head.userData.street || !covered)
      strand(
        base,
        hair,
        [side * 0.125, 0.059, 0.081],
        [side * 0.149, 0.013, 0.078],
        [side * (0.138 + 0.008 * R()), -0.017 - 0.031 * R(), 0.068],
        covered ? 0.007 : 0.011,
      )
    if (drawn && !curls && (!head.userData.street || id === 2)) {
      const loose = id === 2
      for (let j = 0; j < (loose ? 4 : 2); j++) {
        const d = j * 0.014
        strand(
          base,
          j === 1 ? line : hair,
          [side * (0.012 + d), 0.127 + d * 0.8, 0.138 - d * 0.35],
          [side * (0.09 + d), (loose ? 0.046 : 0.08) + d, 0.18 - d],
          [side * 0.14, 0.026 + d, 0.063 - d],
          loose ? 0.024 : 0.014,
        )
      }
      if (loose)
        strand(
          base,
          hair,
          [side * 0.13, 0.068, 0.068],
          [side * 0.15, 0.017, 0.101],
          [side * 0.135, -0.101, 0.062],
          0.015,
        )
    }
  }
  if (look && id === 5 && [0, 2, 7, 8].includes(look.port) && variant % 2)
    oval(base, metal, -0.0195 * f.nose[0], -0.05 * f.nose[1], 0.154 + 0.016 * f.nose[2], 0.0046)

  if (curls) {
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.044,
        z = 0.151 - x * x * 2.7
      strand(
        base,
        j % 2 ? line : hair,
        [x, 0.124, z - 0.031],
        [x + 0.022, 0.076, z + 0.034],
        [x - 0.025, 0.085 + sin(j * 2.5) * 0.011, z - 0.015],
        0.025,
      )
    }
  } else if (id === 0 || (look && id === 4 && !covered && !plait)) {
    const windswept = id === 0
    for (let j = 0; j < (windswept ? 8 : 4); j++) {
      const x = windswept ? (j - 3.5) * 0.03 : j * 0.025 - 0.025
      const tip = x - 0.038 + 0.019 * sin(2.76 * j)
      strand(
        base,
        j % 4 === 0 ? line : hair,
        [x + 0.014, 0.16 - x * x * 3, 0.091],
        [x - 0.013, 0.078 + R() * 0.056, 0.18 - x * x * 3.3],
        [tip, (windswept ? 0.046 : 0.074) + R() * 0.037, 0.158 - tip * tip * 3.2],
        windswept ? 0.026 : 0.018,
      )
    }
  }
  if (tied) {
    coil(headdress, hair, 0, 0.135, -0.2, 0.082)
    if (id === 1)
      for (let i = 0; i < 4; i++) {
        const b = ring(
          headdress,
          i === 1 ? '#fc9967' : '#aa3427',
          0,
          0.113 + i * 0.017,
          -0.004,
          0.158 - i * 0.004,
          0.0115,
        )
        b.rotation.x = PI / 2 - 0.09
        b.scale.y = 1.04
      }
    else if (variant % 3 === 0) {
      const b = ring(headdress, look.edge, 0, 0.119, -0.004, curls ? 0.18 : 0.161, 0.006)
      b.rotation.x = PI / 2 - 0.16
      b.scale.y = 1.05
    }
    // A string of flowers round the knot, or a pin through it.
    if (look && [0, 1, 8].includes(look.port))
      for (let j = 0; j < 13; j++) {
        const a = (j * TAU) / 13
        oval(headdress, '#fff3dc', 0.088 * cos(a), 0.142 + 0.088 * sin(a), -0.176, 0.0145, 0.0145, 0.012)
      }
    else {
      rod(headdress, metal, [-0.12, 0.165, -0.196], [0.137, 0.226, -0.2], 0.003, 0.006)
      oval(headdress, '#ff9570', 0.137, 0.226, -0.2, 0.0125)
    }
  } else if (id === 2) {
    for (let j = -4; j <= 4; j++)
      oval(headdress, '#ebdfbd', j * 0.032, 0.206 - j * j * 0.0035, 0.116 - j * j * 0.002, 0.0125)
  } else if (id === 0) {
    for (let j = 0; j < 3; j++) {
      let b = ring(headdress, j === 1 ? '#a63725' : '#79301c', 0, 0.14 + j * 0.014, -0.012, 0.169, 0.011)
      b.rotation.x = PI / 2 - 0.07
      b.rotation.y = 0.08
      b.scale.y = 1.14
    }
  } else if (id > 3 && !look) {
    let cap = group(headdress, 0, 0.114, -0.016)
    cap.rotation.z = (R() - 0.5) * 0.46
    for (let j = 0; j < 5; j++)
      oval(cap, j === 1 ? '#914839' : cream, 0, j * 0.026, 0, 0.196 - j * 0.005, 0.052, 0.203 - j * 0.004)
  } else if (id === 3 && look?.key !== '1-1') {
    oval(headdress, ink, 0, 0.197, -0.052, 0.183, 0.093, 0.185)
    cyl(headdress, ink, 0, 0.197, -0.052, 0.181, 0.183, 0.035, 24)
    oval(headdress, ink, 0, 0.291, -0.052, 0.015)
  }
  bake(headdress)
  bake(base)
  complexion(base, s, hair)
  return { head, headdress, eyes, brows, mouth, articulate, pupils }
}
// Everyone else is cut from one pattern, by number.
function mannequin({ actor, hips, spine }, { h, id, seed, rival, R, skin, coat, trim, hair, look }) {
  let { head, headdress, eyes, brows, mouth, articulate, pupils } = faceModel(
    spine,
    skin,
    hair,
    id,
    R,
    id >= 4 ? seed : 0,
    look,
  )
  const shirt = group(spine)
  // A bought jacket replaces these pieces. Keep the neck and the contents
  // of the shoulder bag on the wearer even when the coat changes.
  const changing = look ? look.kit.coat !== 'home' : id !== 3
  const inner = changing ? group(spine) : shirt
  const outer = changing ? [shirt] : []
  const wide = id === 0 ? 1.045 : id === 1 ? 0.875 : id === 2 ? 0.908 : 1
  const clothLight = look?.shirt ?? (id === 2 ? '#f5d9b1' : id === 1 ? '#b63c2b' : '#e7d1aa')
  const leather = '#613125'
  sculpt(
    shirt,
    id === 3
      ? coat
      : garment(
          look || id === 0 || (id >= 4 && seed % 4 === 0)
            ? 'canvas'
            : id === 6
              ? 'ajrak'
              : id === 1 || id === 5
                ? 'madder'
                : 'canvas',
          look || id === 0 || id === 2 || id === 4 || (id >= 4 && seed % 4 === 0) ? coat : '#ffeedb',
          2.1,
          1.88,
          'xy',
        ),
    [
      [-0.042, 0.163, 0.108],
      [0.05, 0.158, 0.117],
      [0.15, 0.155, 0.112],
      [0.195, 0.162, 0.121],
      [0.282, 0.194, 0.142],
      [0.382, 0.221, 0.12],
      [0.432, 0.157, 0.093],
      [0.442, 0.08, 0.067],
    ],
    24,
    0.94,
    0.038,
  )
  sculpt(
    inner,
    skin,
    [
      [0.4, 0.112, 0.082],
      [0.438, 0.083, 0.073, -0.002],
      [0.47, 0.069, 0.067, -0.004],
      [0.51, 0.065, 0.066, -0.004],
      [0.575, 0.068, 0.07, -0.002],
    ],
    22,
  )
  if (!look) {
    swathe(
      shirt,
      id === 3 ? cream : clothLight,
      [
        [0, 0.432, 0.091, 0.092, 0, 0],
        [0, 0.375, 0.132, 0.082, 0, 0],
        [0, 0.312, 0.15, 0.061, 0, 0],
        [0, 0.247, 0.154, 0.022, 0, 0],
      ],
      { steps: 10, across: 8, pleats: 3 },
    )
  }
  if (look && look.kit.coat === 'home') {
    const facing = look.cut === 'cross' ? 0.134 : 0.013
    for (const side of [-1, 1]) {
      path(
        shirt,
        look.band,
        [
          [0.09 * side, 0.441, 0.083],
          [0.069 * side, 0.357, 0.135],
          [facing * 0.79 + 0.012 * side, 0.25, 0.155],
          [facing + 0.01 * side, 0.104, 0.125],
        ],
        0.012,
      )
      path(
        shirt,
        look.edge,
        [
          [0.088 * side, 0.441, 0.096],
          [0.068 * side, 0.357, 0.148],
          [facing * 0.79 + 0.011 * side, 0.25, 0.167],
          [facing + 0.009 * side, 0.104, 0.138],
        ],
        0.004,
      )
    }
    for (let j = 0; j < 3; j++)
      oval(shirt, metal, facing * (1 - 0.05 * j), 0.126 + j * 0.048, 0.145 + 0.009 * j, 0.009)
  }
  if (!look) for (let j = 0; j < 4; j++) oval(shirt, metal, 0.019, 0.13 + j * 0.042, 0.13 + j * 0.006, 0.011)
  // The lower edge tucks under the upper one. A diagonal turn through the
  // front keeps the selvedge visible when the waist bends.
  const stitch = id === 3 ? '#675347' : (look?.band ?? (id === 2 ? '#ffcd79' : cream))
  const tone = id === 3 ? '#392932' : trim
  bands(
    shirt,
    [
      [-0.02, 0.19, 0.148, leather],
      [-0.01, 0.196, 0.153, tone],
      [0.003, 0.2, 0.155, stitch],
      [0.009, 0.197, 0.153, tone],
      [0.028, 0.2, 0.159],
      [0.036, 0.194, 0.15],
      [0.051, 0.195, 0.154],
      [0.069, 0.186, 0.146, stitch],
      [0.075, 0.187, 0.147, tone],
      [0.089, 0.182, 0.141],
      [0.098, 0.151, 0.111],
    ],
    {
      n: 30,
      fold: (a, y) => 0.018 * sin(5 * a + y * 18),
      fall: (a, y) => 0.015 * sin(a + id) + (y - 0.035) * 0.19 * cos(2 * a),
    },
  )
  if (id < 3) {
    const side = id === 1 ? 1 : -1
    const knot = group(shirt, side * 0.113, 0.049, 0.133)
    knot.rotation.y = side * 0.42
    if (id === 0) {
      box(knot, leather, 0, 0, 0, 0.079, 0.067, 0.013)
      box(knot, metal, 0, 0, 0.008, 0.067, 0.048, 0.008)
      box(knot, leather, 0, 0, 0.012, 0.048, 0.033, 0.006)
      rod(knot, metal, [-0.032, 0, 0.02], [0.011, 0, 0.02], 0.004)
    } else {
      oval(knot, tone, 0, 0, 0, 0.047, 0.039, 0.034)
      oval(knot, stitch, 0, 0, 0.032, 0.019, 0.026, 0.007)
      oval(knot, coat, 0, 0, 0.04, 0.011, 0.018, 0.006)
    }
  }
  let bag
  if (!look || ['papers', 'gourd', 'coil', 'vials'].includes(look.work)) {
    const strap = id === 0 ? 0.026 : id === 1 ? 0.021 : 0.017
    swathe(
      shirt,
      leather,
      [
        [0.161, 0.038, -0.081, 0.015, 0.014, 0.009],
        [0.085, 0.135, -0.135, strap, strap, 0.009],
        [-0.008, 0.247, -0.167, strap, strap, 0],
        [-0.086, 0.357, -0.137, strap, 0.014, -0.009],
        [-0.141, 0.431, -0.079, strap, 0.008, -0.006],
        [-0.151, 0.463, 0, strap, 0.005, 0],
        [-0.136, 0.427, 0.106, strap, 0.011, 0.011],
        [-0.057, 0.323, 0.177, strap, strap, 0.004],
        [0.019, 0.239, 0.166, strap, strap, 0],
        [0.092, 0.157, 0.135, strap, 0.013, -0.014],
        [0.168, 0.057, 0.092, 0.013, 0.013, -0.017],
        [0.189, 0.027, 0.013, 0.001, 0.018, -0.01],
        [0.184, 0.021, -0.052, -0.004, 0.017, -0.005],
      ],
      { steps: 26, across: 4, belly: 0.007, border: '#ab7040' },
    )
    if (id < 3) {
      const clasp = group(shirt, -0.042, 0.304, 0.185)
      clasp.rotation.z = 0.727
      box(clasp, metal, 0, 0, 0, strap * 3.6, 0.045, 0.009)
      box(clasp, leather, 0, 0, 0.006, strap * 2.7, 0.029, 0.006)
      rod(clasp, metal, [0, 0.016, 0.01], [0, -0.006, 0.01], 0.004)
    }
    bag = group(inner, 0.164, 0.008, -0.11)
    bag.rotation.y = -0.86
    sculpt(
      bag,
      '#74371f',
      [
        [-0.084, 0.062, 0.031],
        [-0.067, 0.092, 0.047],
        [0.013, 0.097, 0.055],
        [0.079, 0.087, 0.041],
      ],
      12,
      0.57,
    )
    swathe(
      bag,
      '#9b5631',
      [
        [0, 0.059, 0.029, 0.085, 0, 0],
        [0, 0.085, 0, 0.088, 0, 0],
        [0, 0.069, -0.047, 0.091, 0, 0.002],
        [0, 0.036, -0.062, 0.089, 0, 0.001],
        [0, 0.008, -0.063, 0.069, 0, 0.002],
      ],
      { steps: 10, across: 5, belly: -0.005, border: leather },
    )
    box(bag, leather, 0, 0.013, -0.067, 0.036, 0.053, 0.008)
    oval(bag, metal, 0, 0.011, -0.076, 0.013)
  }
  // Cloth falls to a point at the front of the neck. Keep the high side
  // below the jaw, leaving room for talking and looking over a shoulder.
  const collar = group(shirt, 0, 0.449, 0.002)
  const loose = id < 3
  const band = look?.band ?? trim
  bands(
    collar,
    [
      [-0.021, 0.155, 0.15, band],
      [-0.009, 0.158, 0.154, loose ? stitch : (look?.edge ?? cream)],
      [-0.003, 0.151, 0.152, band],
      [0.006, 0.136, 0.139],
      [0.015, 0.131, 0.11],
      [0.023, 0.091, 0.087],
      [0.021, 0.067, 0.061],
    ],
    {
      n: 32,
      fall: (a, y) => (loose ? -0.036 : -0.017) * Math.max(0, cos(a)) ** 4 + 0.01 * sin(2 * a + 23 * y),
    },
  )
  if (id === 0 || id === 2) {
    const lining = id === 0 ? '#19364e' : '#125059'
    for (const s of [-1, 1]) {
      swathe(
        shirt,
        lining,
        [
          [s * 0.134, 0.426, 0.022, 0.046, 0, 0],
          [s * 0.132, 0.402, 0.093, 0.047, -s * 0.018, 0],
          [s * 0.095, 0.326, 0.13, 0.033, -s * 0.018, -s * 0.015],
          [s * 0.055, 0.245, 0.143, 0.024, -s * 0.016, -s * 0.008],
          [s * 0.031, 0.156, 0.117, 0.012, -s * 0.01, -s * 0.003],
        ],
        { across: 5, steps: 10, belly: 0.011 },
      )
      path(
        shirt,
        id === 0 ? cord : stitch,
        [
          [s * 0.178, 0.398, 0.089],
          [s * 0.125, 0.309, 0.122],
          [s * 0.079, 0.229, 0.139],
          [s * 0.043, 0.146, 0.116],
        ],
        0.004,
      )
      path(
        shirt,
        lining,
        [
          [s * 0.178, 0.399, -0.071],
          [s * 0.125, 0.36, -0.108],
          [s * 0.044, 0.331, -0.144],
          [0, 0.317, -0.147],
        ],
        0.009,
      )
    }
  }
  if (id === 2) {
    for (let i = 0; i < 3; i++) {
      let x = (i - 1) * 0.041
      cyl(bag, i === 1 ? '#548c83' : '#703a1e', x, -0.038, -0.062, 0.017, 0.017, 0.067)
      cyl(bag, cream, x, 0.002, -0.062, 0.011, 0.011, 0.021)
    }
  }
  if (id === 0 || id === 1)
    for (let i = 0; i < 3; i++) {
      let b = ring(shirt, cord, -0.1 + i * 0.016, 0.149, -0.144, 0.074, 0.009)
      b.scale.y = 1.32
      b.rotation.y = 0.43
    }
  if (id === 3) {
    rod(shirt, metal, [0, 0.19, 0.154], [0, 0.334, 0.154], 0.01)
    box(shirt, metal, 0, 0.287, 0.153, 0.094, 0.018, 0.021)
  }
  if (changing) {
    bake(inner)
    inner.scale.x = wide
  }
  bake(shirt)
  shirt.scale.x = wide
  let ribbon = group(spine, 0.084, 0.445, -0.142),
    tip = group(ribbon, 0, -0.203, -0.027)
  ribbon.visible = !look
  if (!look) {
    for (const [g, len] of [
      [ribbon, 0.21],
      [tip, 0.153],
    ]) {
      const tail = g === tip
      swathe(
        g,
        trim,
        [
          [0, 0, 0, tail ? 0.042 : 0.029, 0, 0],
          [-0.005, -len * 0.29, tail ? 0 : -0.021, 0.045, 0, 0.004],
          [0.002, -len * 0.64, tail ? 0.003 : -0.032, 0.044, 0, 0.008],
          [0, -len, tail ? 0 : -0.027, 0.042, tail ? 0.024 : 0, 0],
        ],
        { steps: 8, across: 6, pleats: 2, belly: -0.007, border: stitch },
      )
      bake(g)
    }
    // Baking the upper section clears its original children.
    ribbon.add(tip)
  }
  let legs = [],
    arms = []
  for (let s of [-1, 1]) {
    let thigh = group(hips, s * 0.096, 0, 0),
      shin = group(thigh, 0, -0.403, 0),
      foot = group(shin, 0, -0.395, 0)
    const wrapped = look?.hem >= 0.39
    let pants = group(thigh)
    pants.visible = !wrapped
    sculpt(
      pants,
      look?.dark ?? (id === 1 ? '#482b38' : id === 2 ? '#693144' : '#473530'),
      [
        [-0.443, 0.063, 0.069],
        [-0.372, 0.082, 0.097],
        [-0.241, 0.104, 0.102],
        [-0.13, 0.09, 0.099],
        [-0.044, 0.072, 0.082],
        [0.03, 0.065, 0.072],
      ],
      14,
      1,
      0.065,
    )
    bake(pants)
    let boot = group(shin)
    sculpt(
      boot,
      wrapped ? skin : sole,
      [
        [-0.406, 0.055, 0.062],
        [-0.32, 0.054, 0.069],
        [-0.179, 0.069, 0.086],
        [-0.117, 0.083, 0.084],
        [0.015, 0.066, 0.073],
      ],
      14,
    )
    if (wrapped) {
      // Only the length of shin below the woven hem needs to be drawn.
      const shorten = Math.max(0, look.hem - 0.48)
      boot.scale.y = 1 - shorten / 0.406
      boot.position.y = -shorten
      for (let j = 0; j < 2; j++) cyl(boot, j ? leather : cord, 0, -0.346 - j * 0.03, 0, 0.065, 0.063, 0.021)
      for (const j of [-1, 1])
        swathe(
          foot,
          leather,
          [
            [j * 0.072, -0.093, 0.037, 0, 0, 0.016],
            [j * 0.077, -0.034, 0.063, 0, 0, 0.016],
            [j * 0.044, 0.003, 0.088, j * 0.009, 0.002, 0.016],
            [0, -0.006, 0.114, j * 0.009, -0.005, 0.012],
            [-j * 0.05, -0.027, 0.136, 0, -0.004, 0.014],
            [-j * 0.066, -0.09, 0.137, 0, 0, 0.015],
          ],
          { steps: 9, across: 3, belly: 0.002 },
        )
    } else {
      const height = id === 0 ? -0.054 : id === 1 ? -0.153 : -0.094
      bands(
        boot,
        [
          [height - 0.071, 0.081, 0.089, leather],
          [height - 0.06, 0.094, 0.096, cord],
          [height - 0.052, 0.095, 0.096, leather],
          [height, 0.099, 0.098, cord],
          [height + 0.006, 0.099, 0.098, leather],
          [height + 0.014, 0.086, 0.089],
          [height, 0.064, 0.073],
        ],
        { n: 18, fall: (a) => s * 0.012 * sin(a) + 0.009 * cos(a) },
      )
      box(boot, metal, s * 0.061, height - 0.027, 0.078, 0.044, 0.032, 0.009, s * 0.65)
      box(boot, leather, s * 0.065, height - 0.027, 0.082, 0.032, 0.022, 0.009, s * 0.65)
    }
    bake(boot)
    sculpt(
      foot,
      wrapped ? skin : leather,
      [
        [-0.096, 0.071, 0.129, 0.043],
        [-0.047, 0.073, 0.136, 0.045],
        [0.001, 0.063, 0.078, 0.012],
        [0.025, 0.053, 0.058],
      ],
      14,
      0.74,
    )
    sculpt(
      foot,
      sole,
      [
        [-0.112, 0.072, 0.135, 0.045],
        [-0.086, 0.072, 0.135, 0.045],
      ],
      12,
      0.72,
    )
    bake(foot)
    legs.push({ s, thigh, shin, foot })
    let upper = group(spine, s * 0.2 * wide, 0.366, 0),
      lower = group(upper, 0, -0.287, 0),
      hand = group(lower, 0, -0.246, 0)
    let sleeve = group(upper)
    // Full linen above a close cuff, or a higher roll for working with
    // bare forearms. The roll leans towards the elbow on the inside.
    const broad = id === 2 || look?.cut === 'drape' || look?.cut === 'jacket'
    const short = id === 1 || look?.cut === 'wrap'
    const roll = short ? -0.159 : broad ? -0.251 : -0.216
    const sleeveDye = look?.band ?? coat
    const textile = id === 3 ? coat : garment('canvas', clothLight, 2, 2)
    const puff = broad ? 0.111 : short ? 0.089 : 0.1
    bands(
      sleeve,
      [
        [-0.301, 0.054, 0.06, short ? skin : textile],
        [roll - 0.041, 0.062, 0.066, sleeveDye],
        [roll - 0.035, 0.082, 0.084, trim],
        [roll - 0.024, 0.083, 0.084, sleeveDye],
        [roll, 0.083, 0.086, textile],
        [roll + 0.015, puff, puff],
        [roll + 0.04, puff, puff],
        [roll + 0.055, puff - 0.011, puff - 0.009],
        [-0.061, puff - 0.005, puff - 0.001],
        [-0.005, puff - 0.01, puff - 0.011],
        [0.036, 0.062, 0.059],
        [0.052, 0.024, 0.024],
        [0.055, 0, 0],
      ],
      {
        n: 22,
        fold: (a, y) => (y > roll ? 0.078 : 0.022) * sin(6 * a + y * 13) + 0.024 * sin(3 * a - y * 17),
        fall: (a, y) => 0.011 * s * sin(a) * Math.max(0, 1 - 6 * Math.abs(y - roll)),
      },
    )
    bake(sleeve)
    if (changing) outer.push(sleeve)
    let cuff = group(lower)
    sculpt(
      cuff,
      skin,
      [
        [-0.262, 0.036, 0.039],
        [-0.122, 0.048, 0.053],
        [-0.044, 0.057, 0.061],
        [0.026, 0.05, 0.054],
      ],
      12,
    )
    if (!look || !['robe', 'cross', 'cassock'].includes(look.cut))
      for (let i = 0; i < 3; i++)
        cyl(
          cuff,
          i === 2 ? metal : leather,
          0,
          -0.161 - i * 0.024,
          0,
          0.054 - i * 0.003,
          0.051 - i * 0.003,
          0.021,
          12,
        )
    bake(cuff)
    const pose = glove(hand, s, skin, sculpt, actor.userData.street && !look?.benchName)
    arms.push({ s, upper, lower, hand, pose })
  }
  return { outer, coat, head, headdress, eyes, brows, mouth, articulate, pupils, arms, legs, ribbon, tip }
}
export function traveller(root, h, id = 0, seed = 0, rival = false) {
  const R = rng(8899 + id * 7851 + seed * 975)
  let player = !!h.figure || id < 3,
    actor = group(root),
    body = group(actor),
    hips = group(body, 0, 0.911, 0),
    spine = group(hips)
  let skin = h.skin,
    coat = h.coat,
    trim = h.sash,
    hair = h.hair
  const look = h.kit ? h : null
  if (h.street)
    actor.userData.street = body.userData.street = hips.userData.street = spine.userData.street = true
  if (look) {
    actor.scale.fromArray(look.scale)
    actor.userData.resident = look.key
  } else if (!player) {
    skin = id === 3 ? '#bd805c' : ['#b26440', '#8e492d', '#bd774e', '#99522e'][Math.floor(R() * 4)]
    coat =
      id === 3
        ? '#272331'
        : ['#724740', '#7d3028', '#347274', '#677447', '#703a55', '#bc7641'][Math.floor(R() * 6)]
    trim = id === 3 ? '#302624' : [cream, '#bd482a', '#456068'][seed % 3]
    hair =
      id === 3
        ? '#6b6255'
        : ['#706252', '#1d1214', '#281b1d', '#3d2421', '#241714', '#36231a', '#413333'][seed % 7]
    actor.scale.set(0.84 + R() * 0.28, 0.86 + R() * 0.14, 0.92 + R() * 0.14)
  }
  if (h.figure) actor.scale.setScalar(h.figure.height)
  const made = h.figure
    ? person({ actor, body, hips, spine }, h)
    : mannequin({ actor, hips, spine }, { h, id, seed, rival, R, skin, coat, trim, hair, look })
  const { head, eyes, arms, legs, ribbon, tip } = made
  const kind = player || rival ? (h.tool ?? 'boathook') : null,
    held = tools[kind] ?? tools.boathook
  const pole = holding(arms[1].hand, kind)
  const rig = Object.assign(made, { body, look, actor, spine, hips, pole, held })
  const stunt = player ? acrobat(rig) : null
  const perform = performer(rig),
    play = performances(rig),
    wear = dress(rig, h.figure ? 0 : id, seed, sculpt)
  let hold = 0,
    bank = 0,
    lastYaw = 0,
    greeting = 0,
    brake = 0
  let energy = 0,
    air = 0,
    prev = 0,
    impact = 0
  function animate(t, phase = 0, run = 0, jump = false, swing = 0, roll = 0, sea = false, motion = null) {
    const dt = clamp(t - prev, 0, 0.05)
    rig.clock = prev = t
    const damp = (a, b, k) => T.MathUtils.damp(a, b, k, dt)
    // Smooth secondary movement independently of the distance-driven foot cycle.
    const limp =
      player && motion?.game?.s.life?.limp > 0 && !sea ? Math.min(1, motion.game.s.life.limp / 2) : 0
    // A long robe shortens the step.
    const gown = player ? 1 : look?.hem > 0.38 ? 0.62 : 0.8
    const rate =
      Math.atan2(sin(actor.rotation.y - lastYaw), cos(actor.rotation.y - lastYaw)) / Math.max(0.01, dt)
    lastYaw = actor.rotation.y
    bank = damp(bank, clamp(rate, -5, 5) * Math.min(run, 1) * 0.049, 10)
    const shock = motion?.shock || motion?.bump || 0
    const toss = sin(PI * clamp((motion?.launch || 0) / 0.36, 0, 1))
    const lifting = motion?.held ? sin(PI * clamp((motion.clock - motion.lifted) / 0.3, 0, 1)) : 0
    hold = damp(hold, motion?.held ? 1 : 0, 19)
    greeting = damp(greeting, motion?.greet ? 1 : 0, 7)
    brake = damp(brake, clamp(energy - run, 0, 1), 19)
    energy = damp(energy, run, 14)
    if (air > 0.82 && !jump) impact = 1
    air = damp(air, +jump, 18)
    impact = damp(impact, 0, 10)
    const idle = t * (2.21 + id * 0.13) + id,
      step = phase,
      sprint = motion?.game?.sprint ?? (motion?.flee > 0 ? 1 : 0),
      fast = sprint * energy,
      walk = walkShare(energy),
      amp = smooth(0, player ? 0.3 : 0.24, energy),
      plant = plantOf(walk, fast),
      drive = cos(step - PI * plant),
      jog = amp * (1 - walk),
      flight = motion?.game?.bound || 0,
      apex = flight ? clamp((9.28 - motion.game.vertical) / 18.56, 0, 1) : 0,
      split = flight ? air * (1 - clamp((apex - 0.72) / 0.28, 0, 1) * 0.68) : 0,
      breath = sin(idle)
    const cut = swing > 0 && !motion?.game?.attack ? 1 - swing / 0.41 : 0,
      sw = sin(cut * PI),
      slash = sin((cut - 0.38) * PI * 1.48) * sw
    const bob = amp * (1 - air) * rise(step, walk, fast) + 0.006 * breath
    hips.position.set(
      (0.028 + 0.012 * walk - 0.012 * fast) * drive * amp,
      0.901 + bob - impact * 0.115 - 0.204 * lifting - 0.05 * shock - 0.037 * brake,
      0,
    )
    hips.rotation.set(
      0.05 * jog,
      -(0.11 + 0.07 * jog + 0.08 * fast) * drive * amp,
      (0.05 + 0.03 * walk) * drive * amp,
    )
    spine.rotation.set(
      0.046 + 0.02 * amp + 0.11 * jog + 0.17 * fast + split * 0.16 + 0.11 * sw + 0.11 * impact,
      (0.17 + 0.14 * jog + 0.15 * fast) * drive * amp - 1.32 * slash + 0.038 * sin(idle * 0.5),
      -0.055 * drive * amp + (sea ? 0.055 * sin(t * 2.1) : 0),
    )
    head.rotation.set(
      -0.047 -
        0.02 * amp -
        0.12 * jog -
        0.17 * fast +
        0.03 * jog * sin(2 * step) -
        split * 0.16 +
        air * 0.089 +
        0.028 * sin(idle * 0.83),
      0.14 * sin(idle * 0.6) + -(0.06 + 0.05 * jog + 0.07 * fast) * amp * drive + 0.9 * slash,
      0.026 * sin(idle + 0.21),
    )
    spine.rotation.z -= bank + 0.17 * shock
    spine.rotation.x += 0.76 * lifting - 0.31 * shock + 0.27 * toss - 0.16 * brake - 0.11 * hold
    head.rotation.y += bank * 1.5
    head.rotation.z += bank * 0.42 + 0.15 * shock
    head.rotation.x += 0.16 * lifting - 0.31 * shock + 0.07 * greeting * sin(t * 5)
    for (let eye of eyes)
      eye.scale.y = 1.14 - 1.105 * Math.exp(-Math.pow((((t + 0.571 * id) % 3.73) - 1.24) / 0.048, 2))
    if (ribbon) {
      ribbon.rotation.set(
        0.28 + energy * 0.76 + fast * 0.59 + air * 0.46 + 0.15 * sin(t * 4.9),
        0.25 * sin(idle),
        -0.27 - 0.17 * sin(step) * energy,
      )
      tip.rotation.x = 0.35 + 0.29 * sin(t * 5.5 - 0.9)
      tip.rotation.z = 0.24 * cos(t * 5.1) - bank * 1.6
      ribbon.rotation.z -= 0.66 * bank
      ribbon.rotation.x += 0.27 * brake + 0.51 * shock
      tip.rotation.x += 0.18 * energy * sin(step * 2 - 0.34) + 0.3 * bank
    }
    for (let { s, thigh, shin, foot } of legs) {
      const f = step + (s === 1 ? PI : 0)
      // The special moves turn these joints every way. A gait only bends them.
      thigh.rotation.y = shin.rotation.y = shin.rotation.z = foot.rotation.y = foot.rotation.z = 0
      thigh.rotation.x = -0.115 - air * (s > 0 ? 1.04 : 0.04) - impact * 0.39
      thigh.rotation.z = s * (0.081 + 0.076 * air - 0.045 * jog)
      shin.rotation.x = 0.226 + air * (s > 0 ? 0.58 : 1.12) + impact * 0.83
      foot.rotation.x = -thigh.rotation.x - shin.rotation.x + air * 0.36
      // Two-bone leg solve towards the path of the ankle.
      const q = ankle(f, walk, fast)
      // A bad ankle takes short steps and is not lifted.
      const lame = limp && s < 0 ? limp : 0
      const reachZ = amp * gown * q.z * (1 - 0.34 * lame)
      const height = hips.position.y - 0.105 - amp * q.y * (0.5 + 0.5 * gown) * (1 - 0.55 * lame)
      const bend = Math.acos(
        clamp((height ** 2 + reachZ ** 2 - 0.403 ** 2 - 0.395 ** 2) / (2 * 0.403 * 0.395), -0.995, 0.998),
      )
      const hip = -Math.atan2(reachZ, height) - Math.atan2(0.395 * sin(bend), 0.403 + 0.395 * cos(bend))
      const grounded = 1 - air
      const tilt = hips.rotation.x
      thigh.rotation.x += (hip - tilt - thigh.rotation.x) * grounded
      shin.rotation.x += (bend - shin.rotation.x) * grounded
      foot.rotation.x += (-hip - bend + amp * q.pitch - foot.rotation.x) * grounded
      thigh.rotation.z += s * (0.12 * shock + 0.081 * brake)
      if (split) {
        const lead = s === flight
        thigh.rotation.x +=
          ((lead ? -1.43 - 0.31 * sin(PI * apex) : 0.64 - 0.52 * apex) - thigh.rotation.x) * split
        shin.rotation.x +=
          ((lead ? 0.98 - 0.42 * apex : 1.54 + 0.34 * sin(PI * apex)) - shin.rotation.x) * split
        foot.rotation.x += ((lead ? 0.56 : -0.68) - foot.rotation.x) * split
      }
      if (!player && shock) thigh.rotation.x += s * shock * 0.37
    }
    for (let { s, upper, lower, hand } of arms) {
      // The arm goes with the opposite leg: loose in a walk, bent and driving in a run.
      const arm = -s * drive
      const back = Math.max(0, arm)
      upper.rotation.set(
        0.13 -
          0.03 * amp +
          0.12 * jog +
          amp * arm * (0.38 * walk + (1 - walk) * (0.66 + 0.42 * fast)) -
          air * 0.65 -
          (s < 0 ? 0 : sw * 1.51),
        (s > 0 ? -slash * 1.1 : 0) - s * jog * 0.16,
        s * (0.17 + 0.05 * jog + 0.61 * air + 0.2 * sw + 0.024 * breath),
      )
      lower.rotation.y = 0
      lower.rotation.x =
        -0.37 -
        0.013 * breath -
        amp * walk * (0.1 + 0.14 * Math.max(0, -arm)) -
        jog * (1.02 + 0.18 * fast - (0.3 + 0.32 * fast) * back) +
        0.19 * sw
      if (split) {
        const lead = s !== flight
        upper.rotation.x += ((lead ? -1.42 : 1.11) - upper.rotation.x) * split
        upper.rotation.z += s * 0.22 * split
        lower.rotation.x += ((lead ? -1.02 : -0.29) - lower.rotation.x) * split
      }
      const carry = clamp(hold + toss, 0, 1)
      upper.rotation.x += (-0.92 - 0.46 * toss - upper.rotation.x) * carry - 1.15 * shock
      lower.rotation.x += (-1.05 + 0.83 * toss - lower.rotation.x) * carry - 0.47 * shock
      upper.rotation.z += s * (0.54 * shock - 0.19 * carry)
      lower.rotation.z = -s * 0.15 * carry
      hand.rotation.x = 0.08 + 0.11 * energy + 0.46 * carry
      if (s === 1 && greeting) {
        upper.rotation.z += greeting * 1.12
        lower.rotation.z += greeting * (1.11 + 0.35 * sin(t * 8))
      }
    }
    pole.visible = !sea && hold < 0.12 && !toss
    pole.position.set(-0.032, -0.08, 0.029)
    pole.rotation.order = 'YXZ'
    pole.rotation.set(
      held.tilt ? held.tilt - 0.4 * energy + sw : 0.21 + 0.97 * energy + sw * 2.56 + air * 0.66,
      slash * 1.94,
      -0.19,
    )
    if (limp) {
      const down = Math.max(0, cos(step - PI * plant)) * amp * limp
      hips.position.y -= 0.055 * down
      spine.rotation.z += 0.2 * down
      spine.rotation.x += 0.1 * limp * amp
      head.rotation.z -= 0.12 * down
    }
    perform(t, dt, step, motion, run, jump, roll, sea)
    play(motion?.act, t, dt, run)
    if (player && motion?.game) stunt(motion.game, dt, sea)
    rig.settle?.(motion)
  }
  // Blend in joint space so a fast entry or a retreating wave never snaps the arms.
  const joints = [
    hips,
    spine,
    head,
    ...arms.flatMap((a) => [a.upper, a.lower, a.hand]),
    ...legs.flatMap((l) => [l.thigh, l.shin, l.foot]),
  ]
  const dry = joints.map(() => new T.Quaternion())
  let blendWater = 0
  function afloat(game, clock, dt) {
    blendWater = T.MathUtils.damp(blendWater, game.swimming ? 1 : 0, game.swimming ? 13 : 16, dt)
    if (!game.swimming && blendWater < 0.004) {
      if (game.wading && !game.jumpCount)
        for (const { s, thigh, shin } of legs) {
          const lift = game.wading * energy * Math.max(0, s * sin(game.stride))
          thigh.rotation.x -= 0.34 * lift
          shin.rotation.x += 0.48 * lift
        }
      return
    }
    for (let i = 0; i < joints.length; i++) dry[i].copy(joints[i].quaternion)
    const glide = game.glide,
      k = sin((PI * game.kick) / 0.42)
    const cycle = game.stroke + (clock - game.s.time) * (2.9 + 0.99 * Math.min(game.speed, 5))
    const lean = 0.18 + 0.93 * glide + 0.087 * k
    hips.position.set(0, 0.909, 0)
    hips.rotation.set(lean, 0.14 * glide * sin(cycle), 0.046 * cos(cycle))
    spine.rotation.set(-0.075, 0.23 * glide * sin(cycle - 0.23), -0.06 * sin(cycle))
    head.rotation.set(-lean + 0.115, -0.28 * glide * sin(cycle), -0.061 * cos(cycle))
    for (const arm of arms) {
      const s = arm.s,
        a = cycle + (s === 1 ? PI : 0)
      // Recover elbow-first, reach over the surface, then pull back under the water.
      const back = cos(a),
        pull = sin(a)
      const y = 0.43 * back - 0.045,
        z = 0.15 + 0.35 * pull - 0.13 * glide
      const hand = new T.Vector3(
        s * (0.43 + 0.14 * abs(pull) - 0.072 * back),
        0.2 + 0.056 * sin(a * 2) + glide * (y + 0.16),
        0.29 + 0.12 * cos(a * 2) + glide * (z - 0.29),
      )
      solveArm(arm, hand, 1)
      arm.hand.rotation.x = -0.12 - 0.29 * pull
      arm.hand.rotation.z = s * 0.16 * back
    }
    for (const { s, thigh, shin, foot } of legs) {
      const kick = s * sin(2 * cycle)
      thigh.rotation.set(-0.48 + 0.37 * glide + (0.24 + 0.17 * k) * kick, 0, s * (0.19 - 0.12 * glide))
      shin.rotation.set(0.76 - 0.47 * glide + 0.24 * s * cos(2 * cycle), 0, 0)
      foot.rotation.x = 0.43 + 0.43 * glide - 0.17 * kick
    }
    if (ribbon) ribbon.rotation.x = 0.09
    for (let i = 0; i < joints.length; i++) joints[i].quaternion.slerp(dry[i], 1 - blendWater)
    stunt?.(game, dt, false, true)
    if (blendWater > 0.31 || game.swimming) pole.visible = false
  }
  function swim(t, speed) {
    animate(t, 0, 0, false, 0, 0, true)
    let cycle = t * 3.1 + speed * 0.094
    hips.rotation.set(1.38 + 0.086 * sin(cycle), 0.114 * cos(cycle), 0)
    head.rotation.x = -0.92
    for (let { s, upper, lower } of arms) {
      let f = cycle + s * 1.57
      upper.rotation.set(-1.84 + 1.08 * sin(f), 0, s * (0.88 + 0.61 * cos(f)))
      lower.rotation.x = -0.34 - 0.47 * (1 + cos(f))
    }
    for (let { s, thigh, shin, foot } of legs) {
      thigh.rotation.x = -0.17 + s * 0.29 * sin(t * 6.4)
      shin.rotation.x = 0.31 + 0.29 * s * cos(t * 6.4)
      foot.rotation.x = 0.81
    }
    if (ribbon) ribbon.rotation.x = 0.06
  }
  let proxy
  function distant(low, t, f, speed) {
    if (low) proxy ??= distantWalker(actor, skin, coat, hair, trim, look)
    if (proxy) proxy.root.visible = low
    body.visible = !low
    if (low) proxy.step(t, f, speed)
    return low
  }
  return { actor, animate, swim, afloat, wear, rig, distant, grip: arms[0].hand }
}
