import * as T from 'three'
import { bake, box, cyl, finish, group, handheld, lathe, mesh, oval, rod, surface } from './mesh.js'
const { sin, cos, PI } = Math
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const pale = '#fff3ce',
  wood = '#73351e',
  brass = '#d89535',
  ink = '#2b1820'
const cotton = surface('canvas', pale, 2, 1)
function bolts(g, i) {
  for (const side of [-1, 1]) {
    if (i === 8 && side === 1) continue
    const x = side * 0.667
    for (let j = 0; j < 4; j++) {
      const swatch = i === 8 ? 'chintz' : i === 7 ? 'canvas' : 'check'
      box(
        g,
        surface(swatch, i === 8 ? pale : [pale, '#ba4939', '#2c426f', pale][j], 1, 1),
        x,
        0.884 + 0.062 * j,
        0.615,
        0.345,
        0.059,
        0.459,
        0.07 * sin(j * 3.9),
      )
    }
    box(g, brass, x, 1.106, 0.615, 0.029, 0.01, 0.5)
    for (const k of [-1, 1]) box(g, brass, x, 0.979, 0.615 + 0.248 * k, 0.029, 0.265, 0.011)
  }
}

// The selvedges stay pinched between the fingers as the middle sags. The
// loose end starts to gather on the counter before the hands come down.
function cottonSample(g, m) {
  const cols = handheld ? 14 : 28,
    rows = handheld ? 9 : 17
  const geo = new T.PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = geo.attributes
  const rgb = []
  for (let n = 0; n < uv.count; n++) {
    const u = uv.getX(n),
      v = uv.getY(n)
    const edge = Math.min(u, 1 - u, v)
    const color = new T.Color(
      edge < 0.014 ? '#eac48e' : edge < 0.069 ? '#ac5037' : edge < 0.086 ? pale : '#234673',
    )
    rgb.push(color.r, color.g, color.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const cloth = mesh(m, geo, finish('canvas'))
  cloth.frustumCulled = false
  return (t) => {
    const a = (t % 6.4) / 6.4
    const up = smooth(0.03, 0.326, a) - smooth(0.72, 0.97, a)
    const taut = smooth(0.218, 0.444, a) - smooth(0.586, 0.78, a)
    const r = 0.23 + 0.126 * taut,
      y = 0.972 + 0.466 * up,
      skew = 0.089 * sin(a * 4 * PI) * up
    const z = 0.484 - 0.129 * up
    for (let n = 0; n < uv.count; n++) {
      const u = uv.getX(n),
        v = 1 - uv.getY(n),
        x = u * 2 - 1
      const slack = 1 - x * x
      const h = y + skew * x - (0.116 - 0.096 * taut) * slack - v * 0.483
      const wave = sin(u * 24 + v * 2.4 + t * 2.5) * (0.021 - 0.012 * taut)
      position.setXYZ(
        n,
        x * (r + 0.033 * v) + 0.025 * v * sin(t * 4 + u),
        Math.max(0.878 + 0.006 * sin(v * 29), h),
        z + 0.051 * v + 0.084 * slack + wave * (v + slack) + Math.max(0, 0.885 - h),
      )
    }
    position.needsUpdate = true
    geo.computeVertexNormals()
    return {
      left: [-r, y - skew, z],
      right: [r, y + skew, z],
      lean: 0.38 - 0.3 * up,
      turn: -0.15 * sin(a * 4 * PI),
    }
  }
}

function measure(g, m) {
  const roll = group(m),
    bolt = group(m),
    rule = group(m)
  rod(roll, wood, [0, 0, -0.257], [0, 0, 0.257], 0.037)
  rod(roll, pale, [0, 0, -0.195], [0, 0, 0.195], 0.093, 0.093, 14)
  for (const s of [-1, 1]) rod(roll, brass, [0, 0, 0.2 * s], [0, 0, 0.215 * s], 0.069, 0.069)
  box(roll, wood, 0, 0.093, 0, 0.004, 0.003, 0.37)
  box(bolt, cotton, -0.5, 0, 0, 1, 0.014, 0.389)
  for (const z of [-0.173, 0.173]) box(bolt, '#364d61', -0.5, 0.01, z, 1, 0.003, 0.006)
  box(rule, wood, 0, 0, 0, 0.812, 0.029, 0.045)
  for (let j = -8; j <= 8; j++) {
    box(
      rule,
      pale,
      j * 0.046,
      0.016,
      0,
      j % 4 ? 0.006 : 0.012,
      0.004,
      j % 4 ? 0.024 : 0.045,
      j % 4 ? 0.065 : 0,
    )
  }
  for (const s of [-1, 1]) box(rule, brass, s * 0.397, 0, 0, 0.023, 0.036, 0.052)
  for (const obj of [roll, bolt, rule]) bake(obj)
  return (t) => {
    const u = (t % 6) / 6
    const spread = smooth(0, 0.29, u) - smooth(0.742, 1, u)
    const check = smooth(0.325, 0.47, u) - smooth(0.57, 0.692, u)
    const end = 0.164 + 0.218 * spread
    roll.position.set(end, 0.971, 0.47)
    roll.rotation.z = (-0.218 * spread) / 0.093
    bolt.position.set(end, 0.871, 0.47)
    bolt.scale.x = end + 0.427
    rule.position.set(-0.079, 1.147 + 0.068 * sin(PI * spread) - 0.231 * check, 0.525 - 0.147 * check)
    rule.rotation.z = 0.155 * (1 - check)
    return {
      left: [rule.position.x - 0.202, rule.position.y - 0.018, rule.position.z],
      right: [end, 1.063, 0.449],
      lean: 0.279 + 0.122 * check,
      turn: 0.134 * (spread - check),
    }
  }
}

// Ink is drawn progressively with a cotton-reservoir pen. The red flowers
// on the stack are finished pieces, already through the dye bath.
function painting(g, m) {
  box(g, cotton, 0, 0.87, 0.595, 0.85, 0.016, 0.682)
  for (const z of [0.26, 0.92]) {
    rod(g, wood, [-0.473, 0.911, z], [0.473, 0.911, z], 0.027)
    rod(g, pale, [-0.424, 0.911, z], [0.424, 0.911, z], 0.052, 0.052, 14)
  }
  for (let j = 0; j < 3; j++) {
    const x = 0.53 + 0.109 * j,
      z = 0.407 + 0.19 * j
    lathe(
      g,
      ['#275e5b', '#905637', '#293450'][j],
      x,
      0.856,
      z,
      [
        [0, 0],
        [0.072, 0],
        [0.087, 0.043],
        [0.069, 0.124],
        [0.075, 0.134],
        [0.056, 0.134],
        [0.053, 0.101],
      ],
      12,
    )
    cyl(g, ink, x, 0.978, z, 0.059, 0.059, 0.007)
  }
  const pen = group(m)
  rod(pen, wood, [0, 0, 0], [0.075, 0.313, -0.095], 0.007, 0.014)
  rod(pen, ink, [0, 0, 0], [0.009, 0.036, -0.011], 0.003, 0.008)
  oval(pen, '#dbc8ac', 0.016, 0.072, -0.022, 0.026, 0.046, 0.026).rotation.z = -0.24
  for (const y of [0.063, 0.084]) cyl(pen, wood, y * 0.24, y, -0.3 * y, 0.028, 0.028, 0.009)
  bake(pen)
  // The pen adds the last petal outline to a row of unfinished flowers.
  const n = handheld ? 88 : 168
  const repeat = group(m)
  function point(a, x, z) {
    const r = 0.099 + 0.035 * cos(8 * a)
    return [x + r * cos(a), 0.882, z + r * sin(a)]
  }
  const trace = (x, z, active) => {
    const path = [],
      indices = []
    for (let j = 0; j <= n; j++) {
      const a = (2 * PI * j) / n,
        p = point(a, x, z)
      for (const s of [-1, 1]) path.push(p[0] + s * 0.005 * cos(a), p[1], p[2] + s * 0.005 * sin(a))
      if (j) indices.push(2 * j - 2, 2 * j, 2 * j + 1, 2 * j - 2, 2 * j + 1, 2 * j - 1)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(path, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    if (active !== null) mesh(active ? m : repeat, geo, ink)
    for (const r of [0.041, 0.031, 0.018])
      cyl(repeat, r === 0.031 ? pale : ink, x, 0.883 - 0.047 * r, z, r, r, 0.002, 14)
    return geo
  }
  for (const x of [-0.18, 0.158]) trace(x, 0.735, false)
  trace(-0.18, 0.444, false)
  const line = trace(0.158, 0.444, true)
  trace(-0.18, 0.153, false)
  trace(0.158, 0.153, null)
  bake(repeat)
  // Pull the next row out from under the roller while the pen is being dipped.
  const rows = [repeat.children[0].geometry, line].map((geo) => {
    const pos = geo.attributes.position
    return { pos, rest: pos.array.slice() }
  })
  let previous = -1
  return (t) => {
    const u = (t % 7.7) / 7.7
    const draw = smooth(0.05, 0.755, u)
    const dip = smooth(0.755, 0.848, u) - smooth(0.903, 1, u)
    const tip = point(draw * PI * 2, 0.158, 0.444)
    const shift = 0.291 * smooth(0.79, 0.94, u)
    if (shift !== previous) {
      for (const { pos, rest } of rows) {
        for (let j = 0; j < pos.count; j++)
          pos.setZ(j, T.MathUtils.clamp(rest[3 * j + 2] + shift, 0.26, 0.92))
        pos.needsUpdate = true
      }
      previous = shift
    }
    line.setDrawRange(0, Math.round(n * draw) * 6)
    pen.position.set(
      tip[0] + (0.529 - tip[0]) * dip,
      tip[1] + 0.093 * dip + 0.134 * sin(PI * dip),
      tip[2] - 0.037 * dip,
    )
    pen.rotation.z = -0.17 + 0.265 * sin(PI * 2 * draw)
    return {
      left: [-0.238, 0.928, 0.437 + 0.13 * sin((PI * shift) / 0.291)],
      right: new T.Vector3(0.029, 0.136, -0.042).applyQuaternion(pen.quaternion).add(pen.position).toArray(),
      lean: 0.373 + 0.12 * sin(PI * 2 * draw),
      turn: 0.18 * dip + 0.1 * cos(2 * PI * draw),
    }
  }
}
// Samples double over a peg rail. The loose end widens and the bottom
// binding takes the same ripples as the body of the cloth.
function samples(g, i) {
  const blue = '#283862',
    red = '#a63925',
    flax = '#efd29a'
  function rail(x, y, w) {
    for (const s of [-1, 1]) {
      const a = x + s * (w / 2 - 0.027)
      box(g, wood, a, y - 0.012, -0.718, 0.036, 0.056, 0.154)
      box(g, brass, a, y, -0.638, 0.038, 0.043, 0.012)
    }
    rod(g, wood, [x - w / 2, y, -0.68], [x + w / 2, y, -0.68], 0.017, 0.017, 6)
  }
  function hang(x, y, w, h, fabric, edge, lean = 0, weighted = false) {
    const n = handheld ? 7 : 12
    function strip(color, top, bottom, rows) {
      const geo = new T.PlaneGeometry(1, 1, n, rows)
      const { position, uv } = geo.attributes
      for (let k = 0; k < uv.count; k++) {
        const u = uv.getX(k),
          v = top + (bottom - top) * (1 - uv.getY(k))
        const fold = sin((w < 0.24 ? 3 : 5) * PI * u + x * 4 + v * 1.13)
        const loose = (weighted ? sin(PI * v) : v) * Math.min(1, w * 3.2)
        const z = v < 0 ? -0.7 : -0.649 + loose * (0.018 + 0.023 * fold)
        const drop = v < 0 ? 0.005 : -h * v + 0.013
        position.setXYZ(
          k,
          x + w * (u - 0.5) * (1 + 0.055 * v) + lean * v,
          y + drop + loose * (0.017 * fold + 0.037 * (u - 0.5)),
          z,
        )
        uv.setXY(k, u, 1 - v)
      }
      geo.computeVertexNormals()
      mesh(g, geo, color)
    }
    strip(fabric, -0.015, 0, 1)
    strip(fabric, 0, 0.905, handheld ? 3 : 6)
    strip(edge, 0.905, 0.959, 1)
    strip(flax, 0.959, 0.977, 1)
    strip(edge, 0.977, 1, 1)
    if (weighted) {
      const end = y - h + 0.013,
        r = w / 2 + 0.036
      rod(g, wood, [x - r, end, -0.649], [x + r, end, -0.649], 0.014, 0.014, 6)
      for (const s of [-1, 1]) box(g, brass, x + s * r, end, -0.649, 0.016, 0.031, 0.031)
    }
  }
  if (i === 3) {
    // Checked lengths and the same deep blue being shown at the counter.
    rail(-0.758, 1.943, 0.768)
    hang(-0.914, 1.943, 0.303, 0.737, surface('check', pale, 0.73, 1.6), red, 0.021)
    hang(-0.568, 1.943, 0.275, 0.524, surface('canvas', '#375785'), flax, -0.006)
    rail(0.773, 1.854, 0.686)
    hang(0.773, 1.854, 0.524, 0.614, surface('check', '#ffe0b7', 0.84, 1), blue, 0.035)
  } else if (i === 7) {
    // Compare plain dyed ends side by side with the uncut cotton.
    rail(-0.804, 1.809, 0.664)
    hang(-0.802, 1.809, 0.495, 0.647, cotton, blue, -0.013)
    rail(0.756, 1.975, 0.776)
    for (let k = 0; k < 3; k++)
      hang(
        0.537 + 0.219 * k,
        1.975,
        0.179,
        0.766 - k * 0.112,
        surface('canvas', [blue, red, flax][k]),
        k === 2 ? red : flax,
        0.02 * sin(k + 1),
      )
  } else {
    // A full repeat beside a shorter piece in a different colourway.
    rail(0.784, 1.882, 0.744)
    hang(0.784, 1.882, 0.592, 0.741, surface('chintz', pale, 1, 1), red, 0, true)
    rail(-0.828, 1.862, 0.626)
    hang(-0.829, 1.862, 0.475, 0.488, surface('chintz', '#e7af6e', 1, 0.57), blue, -0.028)
  }
}
export function clothBench(i, g, m) {
  samples(g, i)
  bolts(g, i)
  return { 3: cottonSample, 7: measure, 8: painting }[i](g, m)
}
