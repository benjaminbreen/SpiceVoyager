import * as T from 'three'
import { group, box, rod, cyl, lathe, bake, oval, surface, handheld } from './mesh.js'
import { reach } from './gesture.js'
import { cargoBench } from './benchCargo.js'
import { clothBench } from './benchCloth.js'

const { sin, cos, PI } = Math
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const wood = '#713926',
  gold = '#e4ae56',
  dark = '#342327',
  ivory = '#ffedca',
  brass = '#c47734'
const sides = handheld ? 10 : 18
const at = (g, x, y, z) => new T.Vector3(x, y, z).applyQuaternion(g.quaternion).add(g.position).toArray()

// Local +Z is the direction the worker faces. The counter is 86 cm above the boards.
function counter(g, c) {
  const timber = surface('teak', '#af6b40', 1.7, 1)
  for (const x of [-0.82, 0.82])
    for (const z of [0.32, 0.884]) {
      box(g, timber, x, 0.4, z, 0.084, 0.808, 0.084)
      box(g, gold, x, 0.678, z, 0.092, 0.023, 0.092)
    }
  for (const z of [0.32, 0.884]) box(g, wood, 0, 0.726, z, 1.79, 0.12, 0.061)
  box(g, timber, 0, 0.811, 0.595, 1.86, 0.081, 0.72)
  box(g, gold, 0, 0.808, 0.959, 1.85, 0.012, 0.013)
  // A runner falls over the outer lip, leaving the two ends bare for tools.
  box(g, surface('canvas', c.dye, 2, 2, 'xz'), 0, 0.854, 0.594, 1.01, 0.012, 0.718)
  box(g, surface('canvas', c.dye, 2, 2), 0, 0.615, 0.969, 1.012, 0.49, 0.016)
  for (const h of [0.412, 0.45]) box(g, c.trim, 0, h, 0.98, 1.01, 0.018, 0.013)
  for (const side of [-1, 1]) {
    box(g, c.trim, 0.47 * side, 0.61, 0.98, 0.016, 0.48, 0.01)
    box(g, c.trim, 0.47 * side, 0.861, 0.601, 0.016, 0.004, 0.706)
  }
  if (!handheld)
    for (let n = -11; n <= 11; n++)
      rod(
        g,
        ivory,
        [n * 0.042, 0.378, 0.973],
        [n * 0.042 + 0.006 * sin(n), 0.31 + 0.008 * sin(n * 4), 0.975],
        0.005,
        0.007,
        4,
      )
}

function dish(g, x, y, z, r, h, color = brass) {
  lathe(
    g,
    color,
    x,
    y,
    z,
    [
      [0, 0],
      [r * 0.64, 0],
      [r * 0.93, h * 0.54],
      [r, h],
      [r * 0.91, h],
      [r * 0.84, h * 0.62],
      [r * 0.58, h * 0.23],
      [0, h * 0.23],
    ],
    sides,
  )
  cyl(g, gold, x, y + h * 0.84, z, r * 0.999, r * 0.956, 0.014, sides)
  cyl(g, dark, x, y + h * 0.913, z, r * 0.925, r * 0.926, 0.006, sides)
}

// Shake sorted seed pearls down into the receiving pan.
function pearls(g, m) {
  // Spare grading plates hang by their rims, with different sized holes.
  for (const d of [-1, 1]) {
    const plate = group(g, d * 0.83, d === 1 ? 1.51 : 1.73, -0.68)
    plate.rotation.x = PI / 2
    rod(plate, wood, [0, 0, -0.199], [0, 0, -0.42], 0.012)
    cyl(plate, gold, 0, 0, 0, 0.21, 0.21, 0.035, sides)
    cyl(plate, brass, 0, 0.019, 0, 0.189, 0.19, 0.006, sides)
    for (let j = 0; j < 19; j++) {
      const r = 0.034 * Math.sqrt(j)
      cyl(plate, dark, r * sin(j * 2.4), 0.023, r * cos(j * 2.4), d === 1 ? 0.019 : 0.012, 0.01, 0.004, 5)
    }
  }
  dish(g, 0, 0.86, 0.463, 0.268, 0.097)
  for (let j = 0; j < 24; j++) {
    const r = 0.028 * Math.sqrt(j)
    oval(g, ivory, r * cos(j * 2.4), 0.962, 0.463 + r * sin(j * 2.4), 0.01, 0.01, 0.01, true)
  }
  for (const d of [-1, 1]) {
    dish(g, d * 0.651, 0.853, 0.553, 0.159, 0.083, d === 1 ? '#92422c' : '#3a6b69')
    for (let k = 0; k < 10; k++) {
      const r = 0.034 * Math.sqrt(k)
      const size = d < 0 ? 0.012 : 0.016
      oval(
        g,
        k % 3 ? ivory : '#e0c2a2',
        d * 0.651 + r * cos(2.4 * k),
        0.933 + size,
        0.553 + r * sin(2.4 * k),
        size,
        size,
        size,
      )
    }
  }
  const bowl = group(m),
    heap = group(m),
    falling = group(m)
  // Keep the mesh open so the holes are visible through the brass.
  lathe(
    bowl,
    brass,
    0,
    0,
    0,
    [
      [0.211, 0],
      [0.245, 0.11],
      [0.232, 0.115],
      [0.198, 0.013],
      [0.211, 0],
    ],
    sides,
  )
  for (const h of [0.013, 0.102])
    lathe(
      bowl,
      gold,
      0,
      h,
      0,
      [
        [0.218 + h * 0.29, 0],
        [0.22 + h * 0.29, 0.011],
      ],
      sides,
    )
  for (let n = -6; n <= 6; n++) {
    const z = n * 0.031,
      a = Math.sqrt(0.21 ** 2 - z * z)
    box(bowl, wood, 0, 0.012, z, a * 2, 0.008, 0.011)
    box(bowl, wood, z, 0.013, 0, 0.011, 0.008, a * 2)
  }
  for (let j = 0; j < (handheld ? 13 : 24); j++) {
    const r = 0.031 * Math.sqrt(j)
    const size = 0.011 + 0.005 * sin(j) ** 2
    oval(
      heap,
      j % 4 ? ivory : '#ffd6a2',
      r * cos(j * 2.4),
      0.017 + size,
      r * sin(j * 2.4),
      size,
      size,
      size,
      true,
    )
  }
  for (let j = -1; j <= 1; j++)
    oval(falling, ivory, j * 0.056, 0.01 * cos(j), j * 0.042, 0.012, 0.012, 0.012, true)
  return (t) => {
    const v = t * 1.7,
      shake = sin(v * 5) * (0.38 + 0.62 * (1 + sin(v)) * 0.5)
    bowl.position.set(0.058 * shake, 1.105 + 0.046 * cos(v * 2), 0.43 + 0.033 * sin(v * 3))
    bowl.rotation.set(0.084 * sin(v * 2), 0, -0.098 * shake)
    heap.quaternion.copy(bowl.quaternion)
    heap.position.copy(bowl.position)
    heap.position.x -= 0.036 * sin(v * 5 - 0.56)
    falling.position.set(0.029 * shake, bowl.position.y - (bowl.position.y - 0.94) * ((t * 4) % 1) ** 2, 0.43)
    return {
      left: at(bowl, -0.24, 0.062, 0),
      right: at(bowl, 0.24, 0.062, 0),
      lean: 0.24 + 0.042 * sin(v * 2),
      turn: 0.09 * shake,
    }
  }
}

function mortar(g, m) {
  const metal = '#bf8041'
  // Stoppered vessels on two short shelves fixed to the masonry.
  for (const d of [-1, 1]) {
    const y = d === 1 ? 1.32 : 1.58
    box(g, wood, d * 0.83, y, -0.36, 0.71, 0.046, 0.3)
    for (let j = -1; j <= 1; j++) {
      const x = d * 0.83 + j * 0.218,
        z = -0.34
      const jar = group(g, x, y + 0.021, z)
      jar.scale.y = 1 + 0.19 * sin(j * 4 + d)
      lathe(
        jar,
        j ? ivory : '#336a64',
        0,
        0,
        0,
        [
          [0.08, 0],
          [0.092, 0.04],
          [0.091, 0.191],
          [0.069, 0.24],
          [0.075, 0.273],
          [0, 0.273],
        ],
        sides,
      )
      cyl(jar, j ? '#31597a' : gold, 0, 0.151, 0, 0.096, 0.096, 0.023, sides)
      cyl(jar, wood, 0, 0.283, 0, 0.058, 0.054, 0.037, sides)
    }
  }
  lathe(
    g,
    metal,
    0,
    0.86,
    0.431,
    [
      [0, 0],
      [0.152, 0],
      [0.15, 0.035],
      [0.108, 0.054],
      [0.153, 0.172],
      [0.179, 0.215],
      [0.179, 0.24],
      [0.144, 0.24],
      [0.09, 0.071],
      [0, 0.055],
    ],
    sides,
  )
  for (const [r, y] of [
    [0.151, 0.03],
    [0.147, 0.156],
    [0.181, 0.22],
  ])
    cyl(g, gold, 0, 0.86 + y, 0.431, r, r, 0.019, sides)
  cyl(g, dark, 0, 1.093, 0.431, 0.148, 0.148, 0.009, sides)
  cyl(g, '#bf8c57', 0, 1.099, 0.431, 0.118, 0.118, 0.004, sides)
  for (const d of [-1, 1]) {
    const x = d * 0.594
    lathe(
      g,
      d > 0 ? '#28655a' : ivory,
      x,
      0.851,
      0.656,
      [
        [0, 0],
        [0.103, 0],
        [0.124, 0.059],
        [0.117, 0.241],
        [0.082, 0.274],
        [0.082, 0.309],
        [0, 0.309],
      ],
      sides,
    )
    cyl(g, wood, x, 1.18, 0.656, 0.096, 0.094, 0.051, sides)
    for (const h of [0.956, 1.019]) cyl(g, d < 0 ? '#234573' : gold, x, h, 0.656, 0.125, 0.125, 0.022, sides)
    oval(g, brass, x, 1.209, 0.656, 0.032, 0.03, 0.032, true)
  }
  dish(g, -0.42, 0.862, 0.409, 0.145, 0.042)
  for (let j = 0; j < 4; j++) {
    const x = -0.42 + 0.072 * sin((j * PI) / 2),
      z = 0.409 + 0.072 * cos((j * PI) / 2)
    oval(g, '#cea381', x, 0.953, z, 0.049, 0.049, 0.049)
    cyl(g, ivory, x, 0.953, z, 0.05, 0.05, 0.01, 9)
  }
  const tool = group(m)
  lathe(
    tool,
    '#734034',
    0,
    0,
    0,
    [
      [0, 0],
      [0.057, 0.02],
      [0.07, 0.09],
      [0.032, 0.19],
      [0.028, 0.356],
      [0.044, 0.399],
      [0.041, 0.435],
      [0, 0.448],
    ],
    sides,
  )
  for (const h of [0.15, 0.395]) cyl(tool, gold, 0, h, 0, 0.045, 0.046, 0.017, sides)
  return (t) => {
    const v = t * 4.9,
      stroke = (1 - cos(v)) * 0.5,
      pound = smooth(-0.15, 0.66, sin(t * 1.39))
    tool.position.set(
      0.051 * sin(v) * (1 - pound),
      0.988 + 0.03 * sin(v) ** 2 + 0.158 * stroke * pound,
      0.43 + 0.049 * cos(v) * (1 - pound),
    )
    tool.rotation.set(0.14 * cos(v) * (1 - pound) - 0.1, 0, -0.27 - 0.21 * sin(v) * (1 - pound))
    return {
      left: [-0.159, 1.099, 0.409],
      right: at(tool, 0, 0.303, 0),
      lean: 0.29 - 0.125 * pound * stroke,
      turn: 0.114 * sin(v) * (0.5 - 0.4 * pound),
    }
  }
}

// As the tray catches the beans its leading edge dips under their weight.
function coffee(g, m) {
  // Ventilated reed shutters admit light behind the sacks.
  for (const d of [-1, 1]) {
    for (const edge of [0.57, 1.19]) box(g, wood, d * edge, 1.48, -0.7, 0.043, 1.57, 0.054)
    for (let n = 0; n < 14; n++)
      box(
        g,
        n % 2 ? '#b87836' : '#c88b48',
        d * 0.88,
        0.861 + n * 0.097,
        -0.691,
        0.59,
        0.089,
        0.05,
      ).rotation.x = 0.41
    for (const x of [0.66, 1.1]) box(g, ivory, x * d, 1.49, -0.638, 0.013, 1.36, 0.018)
  }
  const tray = group(m),
    beans = group(m),
    chaff = group(m)
  dish(tray, 0, 0, 0, 0.287, 0.071, '#a25831')
  cyl(tray, '#d2a264', 0, 0.066, 0, 0.266, 0.262, 0.012, sides)
  for (let k = 0; k < 20; k++) {
    const a = (k * PI) / 10
    box(tray, ivory, 0.283 * sin(a), 0.063, 0.283 * cos(a), 0.024, 0.028, 0.018, a)
  }
  const seeds = []
  let end = 0,
    rest
  for (let j = 0; j < (handheld ? 35 : 68); j++) {
    const a = 2.4 * j,
      r = 0.232 * Math.sqrt(j / (handheld ? 35 : 68))
    const x = r * cos(a),
      z = r * sin(a)
    const seed = oval(
      beans,
      ['#beb973', '#8b974e', '#a0a356', '#e2c279'][j % 4],
      x,
      0.087 + 0.017 * sin(j) ** 2,
      z,
      0.018,
      0.012,
      0.026,
      true,
    )
    seed.rotation.y = a
    const seam = !handheld && box(beans, '#65512e', x, 0.099 + 0.017 * sin(j) ** 2, z, 0.004, 0.004, 0.032, a)
    const start = end
    end += seed.geometry.attributes.position.count + (seam ? seam.geometry.attributes.position.count : 0)
    seeds.push({
      start,
      end,
      x,
      z,
      delay: 0.224 + 0.034 * sin(a),
      height: 0.091 + 0.216 * sin(j * 3.82) ** 2,
    })
  }
  for (let j = 0; j < 9; j++)
    oval(
      chaff,
      '#ce843f',
      0.205 * sin(j * 3.82),
      0.054 * cos(j * 4.2),
      0.115 * cos(j),
      0.027,
      0.007,
      0.016,
      true,
    ).rotation.z = j
  // Two sacks with different grades, mouths folded back.
  for (const d of [-1, 1]) {
    const x = 0.68 * d
    lathe(
      g,
      d === 1 ? '#ce9e65' : '#e0c995',
      x,
      0.852,
      0.593,
      [
        [0, 0],
        [0.127, 0],
        [0.171, 0.114],
        [0.163, 0.223],
        [0.142, 0.265],
        [0.164, 0.283],
        [0.16, 0.31],
        [0.132, 0.3],
        [0.129, 0.278],
      ],
      sides,
    )
    cyl(g, '#888045', x, 1.137, 0.593, 0.14, 0.144, 0.016, sides)
    cyl(g, '#7b3427', x, 1.02, 0.593, 0.172, 0.173, 0.024, sides)
    for (let j = 0; j < 12; j++)
      oval(
        g,
        j % 2 ? '#a5a558' : '#cab378',
        x + 0.099 * sin(j * 5),
        1.147,
        0.593 + 0.096 * cos(j * 2),
        0.024,
        0.018,
        0.03,
        true,
      )
  }
  return (t) => {
    const u = (t % 1.56) / 1.56,
      v = u * 2 * PI
    const lift = smooth(0, 0.275, u) - smooth(0.28, 0.59, u),
      flight = T.MathUtils.clamp((u - 0.223) / 0.358, 0, 1)
    tray.position.set(0.04 * sin(v), 0.99 + 0.143 * lift, 0.465 - 0.084 * lift + 0.04 * sin(v))
    tray.rotation.set(0.155 * cos(v) - 0.061, 0, 0.067 * sin(2 * v))
    beans.quaternion.copy(tray.quaternion)
    beans.position.copy(tray.position)
    // Each bean keeps its seam during flight. The baked trayful still draws in one pass.
    const pos = beans.children[0].geometry.attributes.position
    rest ??= pos.array.slice()
    for (const { start, end, x, z, height, delay } of seeds) {
      const p = T.MathUtils.clamp((u - delay) / (0.216 + 0.53 * height), 0, 1)
      const arc = 4 * p * (1 - p)
      for (let k = start; k < end; k++) {
        pos.setXYZ(
          k,
          rest[k * 3] + x * 0.24 * arc,
          rest[k * 3 + 1] + height * arc,
          rest[k * 3 + 2] + (0.06 + z * 0.18) * arc,
        )
      }
    }
    pos.needsUpdate = true
    chaff.visible = flight > 0 && flight < 1
    chaff.position.copy(beans.position)
    chaff.position.y += 0.12 + 1.39 * flight * (1 - flight)
    chaff.position.x += 0.25 * flight
    chaff.scale.setScalar(1 - smooth(0.6, 1, flight))
    return {
      left: at(tray, -0.288, 0.062, 0),
      right: at(tray, 0.288, 0.062, 0),
      lean: 0.34 - 0.23 * lift,
      turn: 0.087 * sin(v),
    }
  }
}

function tin(g, m) {
  const beam = group(m),
    scales = [group(m), group(m)],
    bar = group(m)
  const casting = (a, x, y, z) => {
    box(a, '#899fa7', x, y + 0.03, z, 0.167, 0.061, 0.116)
    box(a, '#c6d1cd', x, y + 0.063, z, 0.146, 0.014, 0.096)
    box(a, '#485462', x, y + 0.071, z, 0.035, 0.004, 0.026, 0.76)
  }
  for (let j = 0; j < 6; j++) casting(g, 0.624, 0.855 + 0.072 * (j >> 1), 0.54 + (j % 2) * 0.152)
  // The larger commercial weights stay on the rack.
  box(g, wood, -0.83, 1.27, -0.612, 0.722, 0.056, 0.33)
  for (let j = 0; j < 4; j++) {
    const x = -1.086 + 0.175 * j,
      h = 0.234 - 0.038 * j
    cyl(g, '#58555a', x, 1.298 + h / 2, -0.607, 0.042, 0.086, h, 8)
    cyl(g, brass, x, 1.3 + h, -0.607, 0.054, 0.055, 0.034, 8)
  }
  box(beam, gold, 0, 0, 0, 0.662, 0.026, 0.026)
  box(beam, brass, 0, 0.04, 0, 0.027, 0.108, 0.029)
  for (let n = -8; n <= 8; n++) box(beam, wood, 0.034 * n, 0.003, 0.014, 0.005, n % 4 ? 0.012 : 0.023, 0.004)
  for (const j of [0, 1]) {
    const pan = scales[j]
    for (let n = 0; n < 3; n++) {
      const a = (2 * PI * n) / 3
      rod(pan, dark, [0, 0, 0], [0.132 * cos(a), -0.287, 0.132 * sin(a)], 0.005, 0.005, 4)
    }
    cyl(pan, brass, 0, -0.3, 0, 0.144, 0.103, 0.036, sides)
    cyl(pan, gold, 0, -0.281, 0, 0.143, 0.141, 0.008, sides)
  }
  for (let j = -1; j <= 1; j++) cyl(scales[0], brass, 0.068 * j, -0.23, 0, 0.027, 0.033, 0.094, 6)
  casting(bar, 0, 0, 0)
  // An open account laid flat with a pen across the fold.
  for (const j of [0, 1]) box(g, ivory, -0.617, 0.868 + j * 0.012, 0.63, 0.33, 0.014, 0.434, 0.12 * j)
  for (let j = -3; j <= 3; j++)
    box(g, wood, -0.618, 0.889, 0.648 + j * 0.036, 0.229 - 0.012 * j, 0.003, 0.005, 0.12)
  rod(g, wood, [-0.81, 0.902, 0.661], [-0.674, 0.902, 0.408], 0.01, 0.006)
  return (t) => {
    const u = (t / 6.7) % 1
    const weighing = smooth(0.295, 0.335, u) - smooth(0.71, 0.747, u)
    const wobble = (v) => (v > 0 ? 0.157 * sin(v * 59) * Math.exp(-v * 12) : 0)
    const angle = 0.21 * (1 - weighing) + wobble(u - 0.322) - wobble(u - 0.73)
    beam.position.set(-0.152, 1.292 + 0.04 * weighing, 0.413)
    beam.rotation.z = angle
    for (const j of [0, 1]) {
      const pan = scales[j]
      pan.position.fromArray(at(beam, j ? 0.302 : -0.302, 0, 0))
      pan.rotation.z = 0.037 * sin(t * 6 + j)
    }
    const lift = smooth(0.05, 0.325, u) - smooth(0.725, 0.97, u)
    const centre = new T.Vector3(...at(scales[1], 0, -0.276, 0))
    bar.position.set(0.356, 0.864, 0.308).lerp(centre, lift)
    bar.position.y += 0.3 * sin(PI * lift)
    bar.rotation.z = scales[1].rotation.z * lift
    const release = smooth(0.33, 0.45, u) - smooth(0.626, 0.718, u)
    return {
      left: at(beam, 0, 0.08, 0),
      right: [
        bar.position.x + 0.062 + 0.114 * release,
        bar.position.y + 0.069 + 0.061 * release,
        bar.position.z - 0.036 - 0.052 * release,
      ],
      lean: 0.357 - 0.232 * lift,
      turn: 0.116 - 0.14 * weighing,
      release,
    }
  }
}

// Dried mace is fragile. A small packing box lined with cloth takes one
// layer at a time. The lid turns on its own rear edge.
function mace(g, m) {
  const lid = group(m),
    load = group(m)
  // Spare shipping boxes, with a diagonal brace and rope binding.
  for (let j = 0; j < 3; j++) {
    const x = j === 1 ? 0.745 : -0.826,
      y = 1.16 + (j === 2 ? 0.382 : 0)
    box(g, '#9e562b', x, y, -0.525, 0.672, 0.37, 0.4)
    for (const h of [-0.146, 0.146]) box(g, wood, x, y + h, -0.317, 0.683, 0.064, 0.034)
    for (const s of [-1, 1]) box(g, '#d6994e', x + 0.231 * s, y, -0.314, 0.052, 0.378, 0.032)
    box(g, wood, x, y, -0.32, 0.457, 0.05, 0.035).rotation.z = 0.476
  }
  const blade = (a, x, y, z, k) => {
    const r = group(a, x, y, z)
    r.rotation.y = k * 0.66
    for (let j = -1; j <= 1; j++) {
      const col = ['#e68733', '#cc5320', '#edac45'][k % 3]
      rod(r, col, [0, 0, -0.055], [j * 0.024, 0.012, 0], 0.008, 0.009, 4)
      rod(r, col, [j * 0.024, 0.012, 0], [j * 0.012, 0.005, 0.061], 0.009, 0.005, 4)
    }
  }
  for (const side of [-1, 1]) {
    box(g, wood, -0.146 + side * 0.195, 0.944, 0.485, 0.023, 0.164, 0.383)
    box(g, '#a46230', -0.146, 0.944, 0.485 + side * 0.186, 0.41, 0.164, 0.023)
    box(g, gold, -0.146 + 0.139 * side, 0.944, 0.681, 0.031, 0.165, 0.012)
  }
  box(g, ivory, -0.146, 0.994, 0.485, 0.37, 0.015, 0.35)
  for (let k = 0; k < 10; k++)
    blade(g, -0.273 + (k % 4) * 0.084, 1.005 + 0.008 * sin(k), 0.395 + 0.091 * Math.floor(k / 4), k)
  box(lid, '#95522c', 0, 0, 0.196, 0.418, 0.03, 0.409)
  for (const side of [-1, 1]) box(lid, gold, side * 0.139, 0.002, 0.196, 0.032, 0.04, 0.413)
  box(lid, brass, 0, 0.002, 0.381, 0.082, 0.052, 0.038)
  dish(g, 0.329, 0.86, 0.456, 0.214, 0.083, '#b88050')
  for (let k = 0; k < 12; k++)
    blade(g, 0.33 + 0.134 * cos(k * 2.4), 0.938 + ((0.009 * k) % 0.021), 0.463 + 0.094 * sin(k * 2.4), k)
  for (let k = -1; k <= 1; k++) blade(load, 0.02 * k, 0, 0, k + 1)
  for (let j = 0; j < 3; j++) {
    cyl(g, '#9b5a31', -0.656, 0.954 + 0.18 * j, 0.612, 0.164, 0.159, 0.184, sides)
    for (const h of [0.882, 1.017]) cyl(g, dark, -0.656, h + 0.18 * j, 0.612, 0.169, 0.168, 0.019, sides)
  }
  return (t) => {
    const u = (t % 6.8) / 6.8
    const open = smooth(0.024, 0.183, u) - smooth(0.61, 0.854, u)
    lid.position.set(-0.146, 1.045, 0.294)
    lid.rotation.x = -1.06 * open
    const pack = smooth(0.218, 0.54, u)
    const back = smooth(0.56, 0.834, u)
    load.position.set(
      0.288 - 0.415 * pack,
      0.959 + 0.052 * pack + 0.285 * sin(pack * PI),
      0.441 + 0.054 * pack,
    )
    load.visible = u < 0.729
    return {
      left: at(lid, -0.069, 0.029, 0.353),
      right: [
        load.position.x + 0.415 * back,
        load.position.y + 0.049 + 0.15 * sin(PI * back) - 0.052 * back,
        load.position.z - 0.054 * back,
      ],
      lean: 0.385 - 0.11 * open + 0.067 * pack,
      turn: 0.13 - 0.35 * (pack - back),
      release: smooth(0.49, 0.55, u) - smooth(0.73, 0.88, u),
    }
  }
}

// A soft contact shadow under the goods and both moving hands. Draw all the
// spots together, including in Light mode where the sun casts no shadows.
const shade = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
})
function counterShadows(m, i) {
  const points = [],
    colors = [],
    index = []
  const n = 16
  const spot = (x, z, w, d = w, y = 0.863) => {
    const base = points.length / 3
    for (let k = 0; k <= 2 * n; k++) {
      const a = (k * 2 * PI) / n,
        r = k === 0 ? 0 : k <= n ? 0.53 : 1
      points.push(x + r * w * cos(a), y, z + r * d * sin(a))
      colors.push(0.029, 0.009, 0.016, k === 0 ? 0.76 : k <= n ? 0.39 : 0)
      if (k > 0 && k <= n) {
        const p = base + k,
          q = base + 1 + (k % n)
        index.push(base, p, q, p, p + n, q, q, p + n, q + n)
      }
    }
    return base
  }
  const center = [0.29, 0.225, 0.28, 0, 0.252, 0.31, 0.27, 0, 0, 0.272, 0, 0.282][i]
  if (center) spot(i === 2 ? -0.045 : i === 11 ? -0.146 : 0, 0.49, center, 0.249)
  for (const s of [-1, 1]) {
    if (i === 8 && s === 1) {
      for (let k = 0; k < 3; k++) spot(0.53 + 0.109 * k, 0.407 + 0.19 * k, 0.144)
    } else if (i === 9) spot(0.502 * s, 0.492, 0.224)
    else if (i === 11 && s === 1) spot(0.329, 0.456, 0.238, 0.201)
    else spot(0.647 * s, 0.612, 0.272, 0.297)
  }
  const hands = [spot(0, 0, 1), spot(0, 0, 1)]
  const geo = new T.BufferGeometry()
  const xyz = new T.Float32BufferAttribute(points, 3),
    rgba = new T.Float32BufferAttribute(colors, 4)
  geo.setAttribute('position', xyz)
  geo.setAttribute('color', rgba)
  geo.setIndex(index)
  const mesh = new T.Mesh(geo, shade)
  mesh.frustumCulled = false
  m.add(mesh)
  return ({ left, right }) => {
    for (const [j, start] of hands.entries()) {
      const [x, y, z] = j === 0 ? left : right
      const dist = Math.max(0, y - 0.86)
      const r = 0.109 + 0.28 * dist,
        alpha = 0.76 / (1 + 5 * dist)
      for (let k = start; k <= start + 2 * n; k++) {
        const u = T.MathUtils.clamp(x + r * points[k * 3], -0.92, 0.92)
        const v = T.MathUtils.clamp(z + r * points[k * 3 + 2], 0.24, 0.946)
        xyz.setXYZ(k, u, i === 8 ? 0.886 : i === 7 ? 0.882 : 0.864, v)
        rgba.setW(k, colors[k * 4 + 3] * alpha)
      }
    }
    xyz.needsUpdate = rgba.needsUpdate = true
  }
}

// Resolve the wrist from the palm's grip after the worker leans in.
function workPose(rig, frame, pose, time, i, watchAge) {
  const { left, right, lean, turn } = pose
  rig.spine.rotation.x += lean
  rig.spine.rotation.y += turn
  rig.spine.rotation.z -= turn * 0.32
  const height = (left[1] + right[1]) / 2
  const phase = watchAge % 8
  const look = smooth(0.07, 0.48, phase) - smooth(1.23, 1.78, phase)
  const aim = T.MathUtils.clamp(0.43 - (height - 1) * 0.72, 0.14, 0.43)
  const side = [1, 10, 11].includes(i) ? -0.34 : 0.22
  rig.head.rotation.x += aim * (1 - look) - lean - 0.03 * look
  rig.head.rotation.y =
    (0.32 * (left[0] + right[0]) + 0.05 * sin(time * 1.8)) * (1 - look) + look * (side - turn)
  for (const eye of rig.pupils) {
    eye.position.y = -0.002 * (1 - look)
    eye.position.x = 0.003 * side * look + 0.003 * (left[0] + right[0]) * (1 - look)
  }
  const q = new T.Quaternion(),
    target = new T.Vector3(),
    grip = new T.Vector3()
  for (const arm of rig.arms) {
    const s = arm.s,
      point = s < 0 ? left : right
    const flat = i === 6 || (i === 8 && s < 0)
    const test = i === 4 && s > 0
    const release = s > 0 ? (pose.release ?? 0) : 0
    const grasp = flat || test ? 0.09 : i === 8 ? 0.94 : 0.74
    arm.pose(flat ? 0.66 : 0.76 * release, grasp * (1 - release), test ? 0.82 : 0, 0)
    const angle = T.MathUtils.clamp((point[1] - 1) * 1.58 + 0.84, 0.69, 1.62)
    q.setFromEuler(new T.Euler(-angle, -s * 0.28, 0, 'YXZ'))
    grip.set(-s * 0.024, -0.078, 0.012).applyQuaternion(q)
    target.fromArray(point).sub(grip)
    reach(arm, rig.spine.worldToLocal(frame.localToWorld(target)), 1)
    const parent = arm.lower.getWorldQuaternion(new T.Quaternion())
    arm.hand.quaternion.copy(parent.invert()).multiply(frame.quaternion).multiply(q)
  }
}

export function workbench(fixed, yard, c, x, y, z) {
  const stand = group(fixed, x, y, z),
    moving = group(yard, x, y, z)
  for (const a of [stand, moving]) {
    a.userData.street = true
    a.rotation.y = PI / 2
  }
  counter(stand, c)
  const i = c.id
  let update
  if ([3, 7, 8].includes(i)) update = clothBench(i, stand, moving)
  else if ([2, 4, 6, 9].includes(i)) update = cargoBench(i, stand, moving)
  else {
    update = { 0: pearls, 1: mortar, 5: coffee, 10: tin, 11: mace }[i](stand, moving)
    for (const a of moving.children) bake(a)
  }
  const shadow = counterShadows(moving, i)
  return {
    moving,
    pose(r, t, watchAge) {
      const pose = update(t)
      shadow(pose)
      workPose(r, moving, pose, t, i, watchAge)
    },
  }
}
