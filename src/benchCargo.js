import { DodecahedronGeometry } from 'three'
import { bake, box, cyl, group, handheld, lathe, mesh, oval, rod, surface } from './mesh.js'

const { PI, sin, cos, sqrt, exp, min, max } = Math
const top = 0.86,
  sides = handheld ? 12 : 22,
  twine = '#dfb373',
  wood = '#804528',
  husk = surface('cane', '#e6ae64', 4, 1.3),
  gloss = (c) => surface('glaze', c)
const mix = (a, b, v) => a + (b - a) * v
const ease = (t, a, b) => {
  const u = min(1, max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Open vessels. A wide rim catches the light, even when seen edge on.
function dish(g, material, x, z, r, h) {
  const cup = group(g, x, top, z)
  lathe(
    cup,
    material,
    0,
    0,
    0,
    [
      [0.65 * r, 0],
      [0.78 * r, 0.08 * h],
      [0.97 * r, 0.8 * h],
      [r, 0.94 * h],
      [0.96 * r, h],
      [0.9 * r, 0.96 * h],
      [0.7 * r, 0.15 * h],
      [0, 0.15 * h],
    ],
    sides,
  )
  return cup
}

// The buyer drops a chip into water and waits to see whether it floats.
function indigo(fixed, moving) {
  // Cotton samples show the different depths of blue.
  const rail = group(fixed, 0.774, 1.79, -0.685)
  rod(rail, wood, [-0.394, 0, 0], [0.394, 0, 0], 0.023, 0.023, 7)
  for (const s of [-1, 1]) rod(rail, twine, [s * 0.344, 0, -0.122], [s * 0.344, 0, 0.027], 0.028, 0.024, 6)
  for (let j = 0; j < 3; j++) {
    const cloth = group(rail, 0.206 * (j - 1), 0, 0.026)
    cloth.rotation.z = 0.035 * (1 - j)
    const h = [0.397, 0.512, 0.448][j],
      color = ['#3264af', '#579cc1', '#9bcde1'][j]
    box(cloth, color, 0, -h / 2, 0, 0.18, h, 0.014)
    box(cloth, color, 0, 0.018, -0.024, 0.18, 0.032, 0.063)
    for (const y of [0.033, 0.063]) box(cloth, '#ffe5bc', 0, y - h, 0.008, 0.181, 0.012, 0.004)
    for (let k = -3; k <= 3; k++)
      rod(
        cloth,
        '#e9c597',
        [0.024 * k, -h, 0],
        [0.024 * k + 0.004, -h - 0.036 - 0.005 * sin(k), 0],
        0.004,
        0.003,
        3,
      )
  }
  const water = top + 0.135
  dish(fixed, gloss('#bb633e'), -0.045, 0.49, 0.25, 0.16)
  cyl(fixed, gloss('#a4d7cf'), -0.045, water - 0.01, 0.49, 0.216, 0.21, 0.02, sides)
  const dyes = ['#243061', '#253f86', '#182453']
  for (const [x, z, count] of [
    [-0.63, 0.62, 4],
    [0.66, 0.64, 3],
    [0.329, 0.42, 1],
  ]) {
    for (let k = 0; k < count; k++) {
      const r = count === 1 ? 0.116 : 0.177 - 0.003 * k
      lathe(
        fixed,
        dyes[k % 3],
        x,
        top + 0.077 * k,
        z,
        [
          [r * 0.86, 0],
          [r, 0.014],
          [r, 0.056],
          [r * 0.88, 0.075],
          [0, 0.078],
        ],
        9,
      ).rotation.y = k * 0.83
    }
    if (count > 1) {
      const h = top + count * 0.077 + 0.006
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const rim = [x + dx * 0.171, h, z + dz * 0.171]
        rod(fixed, twine, [x + dx * 0.177, top, z + dz * 0.177], rim, 0.007, 0.007, 5)
        rod(fixed, twine, rim, [x, h, z], 0.007, 0.007, 5)
      }
      oval(fixed, '#c59860', x, h + 0.004, z, 0.022, 0.015, 0.018, true)
      rod(fixed, twine, [x, h, z], [x + 0.052, h + 0.001, z + 0.054], 0.008, 0.004, 5)
    }
  }
  for (let k = 1; k <= 6; k++) {
    const a = 0.54 * k
    oval(
      fixed,
      dyes[k % 3],
      0.31 + 0.117 * cos(a),
      top + 0.009,
      0.468 + 0.154 * sin(a),
      0.017 + 0.006 * cos(k),
      0.009,
      0.015,
      true,
    )
  }
  const chip = group(moving)
  oval(chip, '#273987', 0, 0, 0, 0.06, 0.024, 0.041, true)
  bake(chip)
  const ripple = group(moving, -0.018, water + 0.002, 0.49)
  lathe(
    ripple,
    '#e0faf2',
    0,
    0,
    0,
    [
      [0.92, 0],
      [1, 0],
    ],
    sides,
  )
  bake(ripple)
  return (t) => {
    const a = t % 5.8,
      over = ease(a, 0.82, 1.81) - ease(a, 3.77, 4.95),
      lift = ease(a, 0.22, 1.08) - ease(a, 1.17, 1.87),
      inspect = ease(a, 3.24, 3.96) - ease(a, 4.32, 5.11),
      drop = max(0, a - 1.88),
      fall = min(1, (drop / 0.14) ** 2),
      afloat = ease(a, 1.88, 2.02) - ease(a, 3.24, 3.49),
      away = ease(a, 1.92, 2.43) - ease(a, 2.73, 3.24),
      rest = ease(a, 5.12, 5.42) - ease(a, 5.58, 5.8)
    const x = mix(0.329, -0.018, over) + 0.016 * sin(drop * 4) * afloat,
      y =
        mix(0.96, water + 0.005, over) +
        lift * 0.334 +
        inspect * 0.412 +
        (1 - fall) * 0.096 * over -
        0.019 * sin(max(0, drop - 0.14) * 19) * exp(-4 * drop) * afloat,
      z = mix(0.42, 0.49, over) - 0.119 * (lift + inspect)
    chip.position.set(x, y, z)
    chip.rotation.set(lift - inspect, over * 0.57, 0.27 * sin(8 * a) * (lift + inspect))
    const wave = (drop - 0.14) / 0.69
    ripple.visible = wave > 0 && wave < 1
    ripple.scale.setScalar(0.055 + 0.119 * wave)
    return {
      left: [-0.299, 1.02 + 0.009 * sin((2 * PI * a) / 5.8), 0.444],
      right: [
        x + 0.019 + away * 0.237,
        y + 0.045 + 0.096 * fall * (1 - ease(a, 2.02, 2.4)) + away * 0.154 + rest * 0.099,
        z - 0.039 - away * 0.132,
      ],
      lean: 0.45 - 0.31 * (lift + inspect) - 0.08 * away,
      turn: 0.158 * (1 - over) - 0.058,
    }
  }
}

// Rotate a section of the jar under the fingertips. The supporting hand
// releases and reaches back around the belly before the next turn.
function jars(fixed, moving) {
  // Smaller pouring vessels sit above the large storage jars.
  const shelf = group(fixed, 0.77, 1.29, -0.609)
  box(shelf, wood, 0, -0.025, 0, 0.738, 0.05, 0.355)
  for (const s of [-1, 1]) {
    rod(shelf, wood, [s * 0.262, -0.235, -0.176], [s * 0.262, -0.045, 0.11], 0.024, 0.024, 5)
    const jug = group(shelf, s * 0.16, 0, 0)
    jug.scale.setScalar(s > 0 ? 1 : 0.76)
    const clay = gloss(s > 0 ? '#b7653d' : '#ddb470')
    lathe(
      jug,
      clay,
      0,
      0,
      0,
      [
        [0.081, 0],
        [0.135, 0.112],
        [0.129, 0.174],
        [0.059, 0.25],
        [0.05, 0.338],
        [0.066, 0.363],
        [0.044, 0.363],
        [0.041, 0.299],
        [0, 0.279],
      ],
      handheld ? 10 : 16,
    )
    lathe(
      jug,
      gloss('#65362e'),
      0,
      0,
      0,
      [
        [0.136, 0.121],
        [0.134, 0.141],
      ],
      handheld ? 10 : 16,
    )
    const ear = [
      [0.052, 0.302, 0],
      [0.145, 0.302, 0],
      [0.178, 0.253, 0],
      [0.115, 0.17, 0],
    ]
    for (let j = 1; j < ear.length; j++) rod(jug, clay, ear[j - 1], ear[j], 0.016, 0.016, 6)
  }
  function vessel(parent, x, z, size, hue, sealed) {
    const g = group(parent, x, top, z)
    g.scale.setScalar(size)
    const clay = gloss(hue),
      lip = gloss('#a5653d')
    lathe(
      g,
      clay,
      0,
      0,
      0,
      [
        [0.124, 0],
        [0.13, 0.025],
        [0.172, 0.115],
        [0.208, 0.259],
        [0.205, 0.322],
        [0.183, 0.376],
        [0.117, 0.417],
        [0.103, 0.445],
        [0.103, 0.473],
        [0.086, 0.471],
        [0.1, 0.406],
        [0, 0.373],
      ],
      sides,
    )
    lathe(
      g,
      lip,
      0,
      0,
      0,
      [
        [0.103, 0.441],
        [0.114, 0.46],
        [0.113, 0.474],
        [0.086, 0.479],
      ],
      sides,
    )
    for (const h of [0.295, 0.316])
      lathe(
        g,
        lip,
        0,
        h,
        0,
        [
          [0.209, -0.005],
          [0.21, 0.004],
        ],
        sides,
      )
    for (let j = 0; j < 4; j++) {
      const angle = (j * PI) / 2
      const at = (r, h) => [sin(angle) * r, h, cos(angle) * r]
      rod(g, clay, at(0.148, 0.39), at(0.206, 0.412), 0.019, 0.014, 6)
      rod(g, clay, at(0.199, 0.412), at(0.228, 0.384), 0.016, 0.014, 6)
      rod(g, clay, at(0.226, 0.395), at(0.19, 0.337), 0.014, 0.017, 6)
    }
    if (sealed) {
      cyl(g, husk, 0, 0.479, 0, 0.119, 0.136, 0.052, sides)
      cyl(g, twine, 0, 0.452, 0, 0.142, 0.138, 0.019, sides)
    }
    return g
  }
  vessel(fixed, -0.621, 0.653, 1.13, '#6d422d', true)
  vessel(fixed, 0.633, 0.658, 0.79, '#3b7468', true)
  const jar = vessel(moving, 0, 0.459, 1, '#78432c', false)
  bake(jar)
  return (t) => {
    const turns = t / 3.26,
      n = Math.floor(turns),
      a = (turns - n) * 3.26,
      spin = ease(a, 0.4, 1.64),
      release = ease(a, 1.68, 2.12) - ease(a, 2.62, 3.1),
      pull = spin - ease(a, 2.03, 2.78),
      grip = -0.787 + (pull * PI) / 3,
      touch = sin((2 * PI * a) / 3.26),
      check = ease(a, 1.31, 1.92) - ease(a, 2.72, 3.25)
    jar.rotation.y = ((n + spin) * PI) / 3
    return {
      left: [-0.241 * cos(grip) - 0.076 * release, 1.09 + 0.032 * pull, 0.459 + 0.241 * sin(grip)],
      right: [0.105 * cos(touch), 1.366 + 0.021 * (1 - check), 0.438 - 0.089 * touch],
      lean: 0.194 + 0.153 * check,
      turn: -0.178 * (1 - pull) + 0.065,
    }
  }
}

function dates(fixed, moving) {
  // Empty palm trays on pegs, tilted slightly away from the wall.
  for (const [x, y, r] of [
    [0.615, 1.526, 0.243],
    [0.984, 1.272, 0.164],
  ]) {
    const tray = group(fixed, x, y, -0.704)
    rod(tray, wood, [0, r + 0.114, -0.101], [0, r + 0.114, 0.07], 0.017, 0.022, 6)
    for (const s of [-1, 1])
      rod(tray, twine, [s * r * 0.43, r * 0.86, 0.054], [0, r + 0.118, 0.047], 0.008, 0.008, 4)
    const mat = group(tray)
    mat.rotation.x = PI / 2 + 0.11
    lathe(
      mat,
      husk,
      0,
      0,
      0,
      [
        [0, 0],
        [r * 0.75, 0],
        [r, 0.054],
        [r * 0.965, 0.064],
        [r * 0.73, 0.012],
        [0, 0.012],
      ],
      sides,
    )
    for (const f of [0.34, 0.68])
      lathe(
        mat,
        '#8e4226',
        0,
        0,
        0,
        [
          [r * f, 0.015],
          [r * (f - 0.094), 0.015],
        ],
        sides,
      )
    lathe(
      mat,
      twine,
      0,
      0,
      0,
      [
        [r, 0.056],
        [r * 0.96, 0.067],
        [r * 0.9, 0.057],
      ],
      sides,
    )
  }
  const fruit = ['#661d12', '#9d3915', '#b4521e', '#68241e']
  const basket = dish(fixed, husk, 0, 0.474, 0.236, 0.197)
  lathe(
    basket,
    '#541d11',
    0,
    0,
    0,
    [
      [0.211, 0.159],
      [0.214, 0.192],
      [0.15, 0.21],
      [0.07, 0.223],
      [0, 0.228],
    ],
    sides,
  )
  for (const [y, r] of [
    [0.157, 0.23],
    [0.181, 0.237],
  ])
    lathe(
      basket,
      twine,
      0,
      y,
      0,
      [
        [r, -0.005],
        [r + 0.003, 0.005],
      ],
      sides,
    )
  for (const s of [-1, 1]) {
    for (let j = 0; j < (s < 0 ? 2 : 1); j++) {
      const pack = group(fixed, 0.633 * s, top, 0.603)
      pack.rotation.y = s * 0.17 + j * 0.22
      const y = 0.103 + j * 0.211
      box(pack, husk, 0, y, 0, 0.404, 0.206, 0.492)
      for (const x of [-0.116, 0.116]) box(pack, twine, x, y, 0, 0.024, 0.21, 0.501)
      box(pack, '#945c2f', 0, y, 0, 0.41, 0.212, 0.027)
    }
  }
  // Each hand bears on one half. The loose dates settle into the packed layer.
  const layers = [-1, 1].map((s) => {
    const g = group(moving, 0, 1.047, 0.474)
    for (let j = 0; j < 17; j++) {
      const r = 0.043 * sqrt(j),
        a = (j * 1.2 + s * 0.25 + PI) % PI
      const date = group(g, s * (0.022 + r * sin(a)), 0.08 - 0.34 * r, r * cos(a))
      date.rotation.set(-0.28 + 0.42 * sin(3 * j + s), j * 1.8 + s, 0, 'YXZ')
      oval(date, fruit[j % 4], 0, 0, 0, 0.023, 0.025, 0.045, true)
      if (j % 2) cyl(date, '#e1913e', 0, 0, 0.04, 0.008, 0.011, 0.008, 5).rotation.x = PI / 2
    }
    bake(g)
    return g
  })
  return (t) => {
    const cycle = 2.42
    let lean = 0.228,
      turn = 0
    function press(k) {
      const a = (t + (k * cycle) / 2) % cycle,
        s = k ? 1 : -1,
        push = ease(a, 0.14, 0.59) - ease(a, 0.71, 1.28),
        crush = ease(a, 0.43, 0.63) - ease(a, 0.85, 1.73),
        ride = (2 * PI * a) / cycle
      layers[k].scale.y = 1 - 0.45 * crush
      lean += push * 0.197
      turn += s * push * 0.113
      return [
        s * (0.17 - 0.093 * push),
        1.243 - push * 0.074 - 0.037 * crush,
        0.439 + 0.023 * sin(ride) - 0.012 * cos(ride),
      ]
    }
    const left = press(0),
      right = press(1)
    return { left, right, lean, turn }
  }
}

// Lighter tears are picked out of the mixed tray. Each sample comes
// to rest among pieces of its own colour before the hand comes back.
function resin(fixed, moving) {
  // A small balance hangs clear of the sorting trays.
  const scale = group(fixed, -0.834, 1.655, -0.618)
  const brass = '#e6ab5e'
  rod(scale, wood, [0, 0.194, -0.192], [0, 0.194, 0.04], 0.024, 0.023, 6)
  rod(scale, brass, [0, 0.2, 0], [0, -0.083, 0], 0.011, 0.021, 6)
  rod(scale, wood, [-0.256, 0, 0], [0.256, 0, 0], 0.016, 0.016, 6)
  for (const s of [-1, 1]) {
    const pan = group(scale, s * 0.233, 0, 0)
    lathe(
      pan,
      brass,
      0,
      -0.346,
      0,
      [
        [0, 0],
        [0.061, 0],
        [0.124, 0.046],
        [0.119, 0.056],
        [0.067, 0.017],
        [0, 0.017],
      ],
      handheld ? 10 : 16,
    )
    for (let j = 0; j < 3; j++) {
      const a = (j * PI * 2) / 3
      rod(pan, twine, [0, 0, 0], [0.118 * sin(a), -0.298, 0.118 * cos(a)], 0.005, 0.005, 4)
    }
  }
  const colors = [
    ['#f4d89a', '#e3b875', '#eed7a8'],
    ['#932e13', '#8a381c', '#ad4a16'],
  ]
  const resinChip = new DodecahedronGeometry()
  function tear(g, shades, x, y, z, j) {
    const lump = mesh(g, resinChip, shades[Math.floor(j / 2) % 3], x, y, z)
    lump.scale.set(0.037 + 0.009 * sin(j), 0.029 + 0.004 * cos(2 * j), 0.053 + 0.011 * cos(j))
    lump.rotation.set(0.39 * cos(j), j * 0.97, sin(j))
  }
  for (const s of [-1, 0, 1]) {
    const tray = dish(fixed, s ? gloss('#267268') : husk, s * 0.502, 0.492, s ? 0.183 : 0.246, 0.084)
    if (s)
      lathe(
        tray,
        twine,
        0,
        0,
        0,
        [
          [0.179, 0.067],
          [0.184, 0.076],
        ],
        sides,
      )
    for (let j = 0; j < (s ? 12 : 20); j++) {
      const a = j * 2.4,
        r = (s ? 0.034 : 0.039) * sqrt(j)
      const c = colors[s ? (s + 1) / 2 : j % 2]
      tear(tray, c, r * sin(a), 0.094 - r * 0.19, r * cos(a), j)
    }
  }
  const pieces = colors.map((color) => {
    const piece = group(moving)
    tear(piece, color, 0, 0, 0, 1)
    bake(piece)
    return piece
  })
  return (t) => {
    const step = 3.54
    let turn = 0,
      lean = 0.386
    function sort(k) {
      const s = k ? 1 : -1,
        a = (t + k * step) % (step * 2),
        lift = ease(a, 0.34, 1.17) - ease(a, 1.83, 2.51),
        pick = ease(a, 0, 0.33) - ease(a, 2.55, 3.36),
        over = a < step ? ease(a, 1.67, 2.56) : 0,
        toss = a < step ? min(1, max(0, (a - 2.48) / 0.16)) : 0,
        look = ease(a, 0.93, 1.49) - ease(a, 1.68, 2.1)
      const x = s * (0.082 + 0.124 * lift + 0.29 * over),
        y = 0.991 + 0.426 * lift + 0.115 * over,
        z = 0.475 - 0.123 * lift
      const bit = pieces[k]
      bit.visible = a < 3.1 || a > 2 * step - 0.4
      const hide = ease(a, 2.77, 3.1) - ease(a, 2 * step - 0.4, 2 * step)
      bit.position.set(x + s * toss * 0.108, y - 0.117 * toss * toss - hide * 0.059, z)
      bit.rotation.set(look + 2.91 * toss, 3 * look, s * lift)
      turn += s * (0.161 * lift + 0.204 * over * pick)
      lean -= 0.28 * lift
      return [mix(s * 0.28, x, pick), mix(1.024, y + 0.044, pick), mix(0.294, z - 0.043, pick)]
    }
    const left = sort(0),
      right = sort(1)
    return { left, right, lean, turn }
  }
}

export function cargoBench(i, fixed, moving) {
  return { 2: indigo, 4: jars, 6: dates, 9: resin }[i](fixed, moving)
}
