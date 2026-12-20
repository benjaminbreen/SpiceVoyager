import * as T from 'three'
import { box, oval, rod, cloth, cyl, group, bake, surface, handheld } from './mesh.js'
import { TAU, rng } from './world.js'
import { clearance } from './caves.js'

const { cos, sin, PI, min, hypot } = Math
const ink = '#35201e',
  beam = '#704025',
  rope = '#c89957',
  chalk = '#ffedc8',
  tar = '#392829'
const teak = surface('teak', '#ffd9a7', 0.95, 0.52)
const cane = surface('cane', '#ffe2aa', 1.5, 1)
const ash = surface('plaster', '#ffefd6', 2.8, 1.8)
const stone = surface('masonry', '#c3704b', 2.4, 1)
const tile = surface('tile', '#ed9e81', 2.4, 1.55)
const straw = surface('thatch', '#f1c37f', 1.82, 3)
const canvas = surface('linen', '#fce7c1', 1.4, 1.32)
const sides = [-1, 1]
const quad = (g, c, ...points) => cloth(g, c, points, [[0, 1, 2, 0, 2, 3]])

// The stock models have independent geometry but share the game's cached
// textures and materials. Only their transforms are repeated around the site.
function stock(root) {
  const instances = []
  function pattern(draw, range = 59, afloat = false) {
    const model = new T.Group()
    draw(model)
    bake(model)
    const matrices = []
    instances.push({ model, matrices, range, afloat, parts: [] })
    return (x, y, z, turn = 0, w = 1, h = w, d = w) => {
      const pose = new T.Object3D()
      pose.position.set(x, y, z)
      pose.rotation.y = turn
      pose.scale.set(w, h, d)
      pose.updateMatrix()
      matrices.push(pose.matrix)
    }
  }
  function finish() {
    for (const { model, matrices, parts } of instances) {
      for (const part of model.children) {
        if (!matrices.length) {
          part.geometry.dispose()
          continue
        }
        const batch = new T.InstancedMesh(part.geometry, part.material, matrices.length)
        matrices.forEach((m, i) => batch.setMatrixAt(i, m))
        batch.castShadow = batch.receiveShadow = true
        batch.computeBoundingSphere()
        parts.push(batch)
        root.add(batch)
      }
    }
  }
  let oldX, oldZ
  const roll = new T.Matrix4(),
    pose = new T.Matrix4()
  function update(t, { x, z }) {
    const moved = oldX == null || (x - oldX) ** 2 + (z - oldZ) ** 2 >= 9
    if (moved) {
      oldX = x
      oldZ = z
    }
    for (const { matrices, parts, range, afloat } of instances) {
      if (!moved && !afloat) continue
      let count = 0
      for (const m of matrices) {
        const dx = m.elements[12] - x,
          dz = m.elements[14] - z
        if (dx * dx + dz * dz > range * range) continue
        // Small boats roll around their own keels. Their working decks,
        // cargo, rigging and sails all share the same motion.
        if (afloat) {
          const phase = m.elements[12] * 1.28 + m.elements[14] * 1.6 + t * 1.76
          pose.multiplyMatrices(m, roll.makeRotationZ(0.023 * sin(phase * 0.79)))
          pose.elements[13] += 0.04 * sin(phase)
        }
        for (const part of parts) part.setMatrixAt(count, afloat ? pose : m)
        count++
      }
      for (const part of parts) {
        part.count = count
        part.visible = count > 0
        part.instanceMatrix.needsUpdate = true
      }
    }
  }
  return { pattern, finish, update }
}

// A leaning trunk, palm nuts and fronds split along the midrib.
function palm(g, R) {
  let last = [0, -0.72, 0]
  for (let j = 0; j < 15; j++) {
    const v = (j + 1) / 15
    const p = [0.88 * sin(v * 1.97), -0.72 + 7.87 * v, 0.35 * v * v]
    rod(g, j % 3 ? '#775135' : '#855c42', last, p, 0.237 - 0.1 * v, 0.18 - 0.089 * v, 7)
    last = p
  }
  const top = group(g, ...last)
  for (let j = 0; j < 9; j++)
    oval(
      top,
      j % 2 ? '#a87c37' : '#76782b',
      0.25 * cos(j * 2.4),
      -0.28 * R(),
      0.22 * sin(j * 2.4),
      0.16,
      0.22,
      0.15,
      true,
    )
  const fronds = handheld ? 10 : 14
  for (let j = 0; j < fronds; j++) {
    const angle = 2.4 * j
    const leaf = group(top)
    leaf.rotation.y = angle
    leaf.rotation.x = R() * 0.33
    const span = 2.52 + R() * 1.18
    const rise = 4.8 + R() * 1.3 - (j * 2.5) / fronds
    const color = ['#327342', '#538639', '#587834', '#869a38', '#2c6640'][j % 5]
    const blade = (u, k) => [
      span * u,
      rise * u - 4.62 * u * u - 0.38 * Math.abs(k),
      k * 0.58 * sin(PI * u) ** 0.59,
    ]
    const points = [],
      faces = []
    const n = handheld ? 7 : 12
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n
      if (i % 3 === 0) rod(leaf, '#7f8d3b', blade(a, 0), blade(min(1, a + 3 / n), 0), 0.032, 0.02, 4)
      for (const k of sides) {
        const m = points.length
        points.push(
          blade(a, 0),
          blade(b, 0),
          blade(min(b + 0.13, 1), k),
          blade(min(a + 0.136 + R() * 0.032, 1), k),
        )
        faces.push([m, m + 1, m + 2, m, m + 2, m + 3])
      }
    }
    cloth(leaf, color, points, faces)
  }
}
function reeds(g, R) {
  for (let j = 0; j < 26; j++) {
    const x = R() - 0.5,
      z = R() - 0.5,
      l = 0.44 + R() * 1.34,
      h = 0.12 + R() * 0.31
    const tint = ['#9a8531', '#878538', '#586f38', '#a99a4a'][j % 4]
    const u = x + h * sin(j),
      v = z + h * cos(j)
    cloth(
      g,
      tint,
      [
        [x, 0, z],
        [x + 0.081, 0, z - 0.016],
        [u + 0.04, 0.66 * l, v],
        [u + h * 0.7, l, v + 0.14],
        [u - 0.031, 0.67 * l, v],
      ],
      [[0, 1, 2, 0, 2, 4, 4, 2, 3]],
    )
    if (j % 7 === 0) rod(g, '#82502f', [u, l - 0.14, v], [u + 0.13, l + 0.07, v + 0.09], 0.034, 0.01, 5)
  }
}
function parcel(g, x, y, z, seed) {
  const sack = group(g, x, y, z)
  sack.rotation.y = 0.13 * sin(seed * 2.4)
  const dye = ['#af4731', '#276461', '#c89550', '#37364d'][seed % 4]
  box(sack, seed % 3 ? canvas : cane, 0, 0.23, 0, 0.96, 0.46, 0.62)
  for (const side of sides) {
    box(sack, dye, side * 0.301, 0.235, 0, 0.055, 0.481, 0.638)
    box(sack, rope, side * 0.226, 0.235, 0, 0.017, 0.482, 0.637)
  }
  box(sack, beam, 0, 0.29, 0, 0.97, 0.018, 0.633)
}
function stack(g) {
  for (let j = 0; j < 3; j++) parcel(g, (j - 1) * 0.72, 0, 0, j)
  for (let j = 0; j < 2; j++) parcel(g, (j - 0.5) * 0.79, 0.465, 0, j + 2)
  parcel(g, 0.05, 0.93, 0, 0)
}
function basket(g, x, y, z, r) {
  cyl(g, cane, x, y + 0.31, z, r, r * 0.74, 0.62, 10)
  cyl(g, ink, x, y + 0.609, z, r * 0.91, r * 0.9, 0.042, 10)
  for (const h of [0.13, 0.52, 0.612])
    cyl(g, h === 0.52 ? beam : rope, x, y + h, z, r * (0.83 + h * 0.35), r * (0.83 + h * 0.35), 0.035, 10)
}
function oysterPile(g, R) {
  basket(g, 0.42, 0.035, -0.32, 0.43)
  basket(g, -0.56, 0.04, -0.44, 0.38)
  for (let i = 0; i < 58; i++) {
    const p = R() ** 0.54,
      a = TAU * R()
    const dark = i % 4 === 0
    const shell = oval(
      g,
      dark ? '#a8816a' : i % 3 ? '#ebe0bb' : '#e6b690',
      p * cos(a),
      0.082 + 0.33 * (1 - p),
      0.47 + p * 0.6 * sin(a),
      0.135,
      0.059,
      0.104,
      true,
    )
    shell.rotation.set(0.52 * R(), a, R() * 1.55)
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.38,
        p = min(i * 0.023, 0.31)
      oval(
        g,
        i % 4 ? '#ffe8bb' : '#947667',
        j - 0.56 + p * cos(a),
        0.81 - 0.27 * p,
        j * 0.12 - 0.44 + p * sin(a),
        0.127,
        0.08,
        0.085,
        true,
      )
    }
}

// Raised platforms project out from the banks. The front edge faces +z.
function deck(g, w, d) {
  for (let j = 0; j < 9; j++) box(g, teak, 0, 0.01, ((j - 4) * d) / 9, w, 0.143, d / 9 - 0.017)
  for (const k of sides) {
    for (const l of [-1, 0, 1]) cyl(g, beam, k * (w * 0.47), -0.56, l * d * 0.42, 0.114, 0.128, 1.48, 7)
    box(g, beam, 0, -0.125, k * d * 0.417, w + 0.11, 0.16, 0.19)
  }
}
function canopy(g, port, R) {
  const dye = port === 2 ? '#99402b' : '#a34529'
  deck(g, 5.58, 3.72)
  for (const k of sides) {
    for (const l of sides) {
      const x = k * 2.43,
        z = l * 1.52
      cyl(g, beam, x, 1.35, z, 0.067, 0.089, 3.09, 7)
      for (let h = 0; h < 3; h++) cyl(g, rope, x, 2.54 + h * 0.06, z, 0.086, 0.089, 0.044, 7)
      rod(g, rope, [x, 2.66, z], [x * 1.28, 0.18, z * 1.07], 0.022, 0.021, 5)
    }
    rod(g, beam, [0, 0, k * 1.73], [0, 3.54, k * 1.73], 0.085, 0.072, 8)
    rod(g, rope, [-2.51, 2.69, k * 1.56], [2.51, 2.69, k * 1.56], 0.039, 0.032, 6)
  }
  rod(g, beam, [0, 3.49, 1.91], [0, 3.49, -1.91], 0.061, 0.055)
  for (const k of sides) {
    for (let j = 0; j < 10; j++) {
      const t = j / 10,
        n = (j + 1) / 10
      const height = (u) => 3.47 - 0.85 * u - 0.265 * sin(u * PI)
      const mat = j === 2 || j === 8 ? dye : canvas
      const wing = box(g, mat, k * 2.67 * (t + 0.05), 0.5 * (height(t) + height(n)), 0, 0.277, 0.042, 3.69)
      wing.rotation.z = k * Math.atan2(height(n) - height(t), 0.267)
      for (const s of sides)
        box(
          g,
          j === 8 ? chalk : dye,
          k * 2.67 * (t + 0.05),
          height(t + 0.05) - 0.073,
          s * 1.84,
          0.274,
          0.166,
          0.021,
        ).rotation.z = wing.rotation.z
    }
    for (let j = 0; j < 8; j++)
      box(g, j % 4 === 1 ? dye : chalk, k * 2.67, 2.498, -1.59 + j * 0.458, 0.045, 0.25 + R() * 0.076, 0.457)
  }
  box(g, cane, 0, 1.17, -1.69, 4.74, 2.3, 0.052)
  box(g, teak, 0.73, 0.884, 0.38, 2.64, 0.14, 1.06)
  for (const k of sides)
    for (const l of sides) box(g, beam, 0.73 + k * 1.18, 0.426, 0.38 + l * 0.42, 0.084, 0.87, 0.085)
  for (let i = 0; i < 3; i++) basket(g, 0.13 + i * 0.578, 0.952, 0.36, 0.267)
  if (!port) oysterPile(group(g, -1.55, 0.057, 0.48), R)
  else stack(group(g, -1.3, 0.078, 0.54))
}
function hut(g) {
  deck(g, 5.24, 4.55)
  const post = '#6f4932'
  for (const side of sides) {
    box(g, cane, side * 2.36, 1.23, -0.17, 0.14, 2.48, 3.53)
    box(g, cane, side * 1.52, 1.17, 1.35, 1.69, 2.36, 0.13)
    for (let j = -2; j <= 2; j++) {
      cyl(g, post, side * 2.4, 1.18, -0.18 + j * 0.84, 0.078, 0.077, 2.68, 6)
      cyl(g, post, side * (1.51 + j * 0.424), 1.17, 1.448, 0.045, 0.063, 2.43, 6)
    }
    for (const h of [0.36, 1.69, 2.29]) box(g, post, side * 1.52, h, 1.49, 1.79, 0.057, 0.08)
    const roof = box(g, straw, 0, 2.91, side * 1.31, 5.74, 0.22, 2.99)
    roof.rotation.x = side * 0.53
    for (let j = -13; j <= 13; j++) {
      const x = j * 0.217
      rod(
        g,
        j % 3 ? '#a47a40' : '#e0b466',
        [x, 3.75, 0],
        [x, 2.04 + sin(j) * 0.076, side * 2.73],
        0.032,
        0.084,
        5,
      )
    }
    cloth(
      g,
      cane,
      [
        [side * 2.36, 2.31, -2.27],
        [side * 2.36, 2.31, 2.3],
        [side * 2.36, 3.51, 0],
      ],
      [[0, 1, 2]],
    )
  }
  box(g, cane, 0, 1.13, -1.91, 4.78, 2.31, 0.11)
  box(g, ink, 0, 1.14, 1.29, 1.47, 2.27, 0.08)
  rod(g, beam, [-3, 3.74, 0], [3, 3.74, 0], 0.126, 0.125)
  box(g, surface('ajrak', '#fff3da'), 0.34, 1.29, 1.54, 0.87, 2.09, 0.039)
  parcel(g, -1.42, 0.086, 1.9, 1)
  basket(g, 1.33, 0.086, 1.97, 0.36)
}
function lantern(g, x, y, z) {
  const amber = new T.Color('#ffb53a').multiplyScalar(4)
  box(g, amber, x, y, z, 0.255, 0.384, 0.245)
  for (const k of sides) {
    for (const s of sides) box(g, ink, x + k * 0.126, y, z + s * 0.124, 0.036, 0.46, 0.035)
    box(g, ink, x, y + k * 0.23, z, 0.334, 0.061, 0.34)
  }
  cyl(g, beam, x, y + 0.334, z, 0.06, 0.249, 0.154, 4)
}
function godown(g, level) {
  const color = level ? '#224950' : '#3c5f4c'
  const eave = level ? 6.38 : 4.25
  box(g, stone, 0, 1.71, -0.51, 7.34, 3.59, 4.81)
  box(g, ash, 0, (eave + 0.58) * 0.5, -0.51, 7.37, eave - 0.58, 4.85)
  box(g, stone, 0, 0.63, -0.51, 7.49, 0.13, 4.95)
  box(g, teak, 0, 1.41, 1.96, 2.47, 2.85, 0.17)
  for (let j = -5; j <= 5; j++) box(g, ink, j * 0.215, 1.38, 2.052, j === 0 ? 0.055 : 0.013, 2.72, 0.037)
  box(g, stone, 0, 2.96, 2.02, 2.94, 0.28, 0.33)
  for (const x of [-3.48, -1.63, 1.63, 3.48]) {
    box(g, beam, x, 1.69, 2.98, 0.18, 3.38, 0.194)
    box(g, stone, x, 0.29, 2.98, 0.34, 0.6, 0.35)
  }
  for (const k of sides) {
    box(g, stone, 1.31 * k, 1.46, 2.04, 0.205, 2.94, 0.28)
    box(g, ink, k * 0.14, 1.172, 2.13, 0.087, 0.243, 0.076)
    for (const h of [0.31, 1.99]) box(g, tar, k * 0.82, h, 2.068, 0.722, 0.08, 0.079)
    for (const y of level ? [1.88, 4.66] : [1.88]) {
      box(g, ink, 2.46 * k, y, 1.994, 1.39, 1.57, 0.157)
      box(g, chalk, 2.46 * k, y - 0.831, 2.059, 1.62, 0.109, 0.326)
      for (let j = 0; j < 9; j++) {
        box(g, color, 2.46 * k, y - 0.645 + j * 0.16, 2.106, 1.24, 0.142, 0.116).rotation.x = -0.41
      }
      box(g, ink, 2.46 * k, y, 2.162, 0.084, 1.53, 0.08)
      for (const l of sides) {
        box(g, beam, k * 3.72, y, l * 0.9 - 0.52, 0.12, 1.45, 1.23)
        for (let j = -2; j <= 2; j++) box(g, color, k * 3.79, y + j * 0.247, l * 0.9 - 0.52, 0.08, 0.18, 1.17)
      }
    }
    for (const x of [-3.48, -1.63, 1.63, 3.48]) {
      rod(g, beam, [x, 2.59, 2.98], [x + 0.65 * k, 3.31, 2.98], 0.065, 0.067, 5)
    }
    lantern(g, k * 1.628, 2.44, 3.27)
    const roof = box(g, tile, 0, eave + 0.477, k * 1.54 - 0.5, 8.39, 0.198, 3.42)
    roof.rotation.x = k * 0.4
    for (let j = -12; j <= 12; j++) {
      const x = j * 0.338
      rod(
        g,
        j % 3 ? '#b05234' : '#92381f',
        [x, eave + 1.245, -0.5],
        [x, eave - 0.11, k * 3.07 - 0.5],
        0.052,
        0.063,
        6,
      )
    }
    cloth(
      g,
      ash,
      [
        [k * 3.65, eave - 0.08, -3.22],
        [k * 3.65, eave - 0.08, 2.22],
        [k * 3.65, eave + 1.055, -0.5],
      ],
      [[0, 1, 2]],
    )
  }
  box(g, beam, 0, 3.29, 2.98, 7.67, 0.23, 0.25)
  box(g, tile, 0, 3.56, 2.73, 7.92, 0.17, 1.86).rotation.x = 0.25
  box(g, beam, 0, eave - 0.14, -0.49, 7.75, 0.151, 5.57)
  rod(g, '#b45331', [-4.25, eave + 1.26, -0.5], [4.25, eave + 1.26, -0.5], 0.113, 0.11)
  if (level) {
    box(g, teak, 0, 3.98, 2.06, 7.43, 0.12, 1.41)
    for (let i = -14; i <= 14; i++) box(g, color, i * 0.25, 4.52, 2.697, 0.067, 0.93, 0.065)
    box(g, beam, 0, 4.97, 2.698, 7.46, 0.124, 0.134)
    box(g, ink, 0, 4.91, 1.96, 1.46, 1.87, 0.087)
  }
  stack(group(g, 2.51, 0, 2.51))
  basket(g, -2.14, 0.01, 2.41, 0.37)
  basket(g, -2.93, 0.01, 2.5, 0.35)
}

function lighter(g, port) {
  const stripe = port === 2 ? '#ab4625' : '#126457'
  for (const k of sides) {
    function line(t, h) {
      const edge = Math.abs(t) ** 3
      return [k * (0.76 - 0.64 * edge) * (0.54 + h * 0.46), -0.28 + edge * 0.51 + h * 0.98, 3.92 * t]
    }
    for (let i = 0; i < 14; i++) {
      const a = i / 7 - 1,
        b = (i + 1) / 7 - 1
      for (let j = 0; j < 4; j++) {
        const h = j / 4,
          l = (j + 1) / 4
        quad(g, j === 3 ? stripe : j === 2 ? '#b87b45' : tar, line(a, h), line(a, l), line(b, l), line(b, h))
      }
      rod(g, rope, line(a, 1), line(b, 1), 0.038, 0.038, 5)
    }
    box(g, teak, 0, 0.486, k * 1.68, 1.34, 0.091, 0.42)
    rod(g, beam, [0, 0.16, k * 3.81], [0, 1.45, k * 4.08], 0.11, 0.062)
  }
  box(g, ink, 0, 0.19, 0, 0.92, 0.11, 6.5)
  box(g, teak, 0, 0.49, 0, 1.29, 0.082, 2.11)
  for (const k of sides) parcel(g, 0, 0.56, k * 0.42, port === 2 ? 1 : 2)
  rod(g, beam, [0.2, 0.49, 1.22], [0.163, 6.27, 1.22], 0.089, 0.041)
  const p = [0.3, 6.68, -2.22],
    q = [0.39, 1.41, 3.36]
  rod(g, beam, p, q, 0.057, 0.045)
  for (const s of sides) rod(g, beam, [0, 6.16, 1.22], [s * 0.7, 0.73, 0.18], 0.014, 0.014, 4)
  const point = (u, v) => [
    0.37 + 0.73 * sin(PI * u) * sin(PI * v),
    6.65 * (1 - u) + 1.44 * u - v * (1 - u) * 4.8,
    -2.2 + 5.51 * u - 0.82 * v * (1 - u),
  ]
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 7; k++) {
      const a = j / 8,
        b = (j + 1) / 8,
        c = k / 7,
        d = (k + 1) / 7
      quad(g, j === 1 ? stripe : canvas, point(a, c), point(b, c), point(b, d), point(a, d))
    }
  cloth(g, stripe, [p, [0.48, 6.74, -3.68], [0.41, 6.43, -2.25]], [[0, 1, 2]])
}

function warehouseTower(g) {
  box(g, ash, 0, 3.8, 0, 10.1, 7.6, 5.1)
  box(g, stone, 0, 0.42, 0.04, 10.21, 0.86, 5.16)
  for (const x of [-2.52, 0, 2.52]) {
    box(g, stone, x, 1.71, 2.64, 2.18, 3.42, 0.24)
    oval(g, stone, x, 3.28, 2.64, 1.09, 1.15, 0.13)
    box(g, ink, x, 1.57, 2.78, 1.7, 3.14, 0.14)
    oval(g, ink, x, 3.12, 2.78, 0.85, 0.86, 0.08)
    for (const k of sides) box(g, chalk, x + k * 1.09, 2.3, 2.8, 0.24, 4.6, 0.28)
    box(g, ink, x, 5.87, 2.63, 0.79, 1.49, 0.24)
    oval(g, ink, x, 6.54, 2.63, 0.39, 0.39, 0.13)
  }
  for (const y of [4.53, 4.87, 7.51]) box(g, chalk, 0, y, 2.69, 9.68, 0.22, 0.73)
  for (let i = 0; i < 5; i++) box(g, ash, 0, 7.62 + i * 0.75, 0, 8.54 - i * 1.54, 0.78, 4)
  for (const k of sides) {
    const x = k * 5
    box(g, ash, x, 5.78, 0, 2.74, 11.59, 3.75)
    for (const h of [6.71, 8.17, 11.43]) box(g, chalk, x, h, 0, 3.07, 0.23, 4)
    box(g, ink, x, 9.78, 1.95, 1.14, 1.84, 0.14)
    oval(g, ink, x, 10.62, 1.96, 0.57, 0.56, 0.08)
    cyl(g, '#93472e', x, 12.32, 0, 0.22, 2.21, 1.76, 4).rotation.y = PI / 4
  }
  box(g, tar, 0, 11.65, 0, 0.17, 2.41, 0.21)
  box(g, tar, 0, 12.13, 0, 1.4, 0.17, 0.21)
}

export function workYards(scene, layout, loops, R) {
  const { port, rooms } = layout
  const root = group(scene)
  const { pattern, finish, update } = stock(root)
  const tree = pattern((g) => palm(g, rng(544)), 95)
  const weeds = pattern((g) => reeds(g, rng(882)), 41)
  const dune = pattern((g) => oval(g, port === 2 ? '#946038' : '#dfa967', 0, -0.21, 0, 1, 0.346, 1, true), 93)
  const coral = pattern((g) => oval(g, port === 2 ? '#77482e' : '#dcab74', 0, 0, 0, 1, 0.5, 1, true), 31)
  const homes =
    port === 1
      ? [pattern((g) => godown(g, false)), pattern((g) => godown(g, true))]
      : [pattern((g) => canopy(g, port, R)), pattern(hut)]
  const vessel = port === 1 ? null : pattern((g) => lighter(g, port), 104, true)
  const shells = port === 0 ? pattern((g) => oysterPile(g, R), 31) : null
  const crates = pattern((g) => {
    deck(g, 2.81, 1.34)
    stack(group(g, 0, 0.094, 0))
  }, 43)
  const post = pattern((g) => {
    if (port === 1) {
      box(g, stone, 0, 0.456, 0, 0.5, 0.92, 0.5)
      box(g, chalk, 0, 0.913, 0, 0.63, 0.154, 0.63)
    } else {
      cyl(g, beam, 0, 0.145, 0, 0.076, 0.104, 1.49, 7)
      for (const y of [0.615, 0.677, 0.743]) cyl(g, rope, 0, y, 0, 0.099, 0.102, 0.054, 7)
      cyl(g, '#d5a269', 0, 0.896, 0, 0.076, 0.077, 0.027, 7)
    }
  })
  const span = pattern((g) => {
    if (port === 1) {
      box(g, stone, 0, 0.312, 0, 1.033, 0.644, 0.331)
      box(g, ash, 0, 0.676, 0, 1.036, 0.151, 0.385)
    } else
      for (let j = 0; j < 4; j++) {
        const k = j / 4,
          l = (j + 1) / 4
        rod(
          g,
          '#c69251',
          [k - 0.5, 0.692 - 0.143 * sin(k * PI), 0],
          [l - 0.5, 0.692 - 0.143 * sin(l * PI), 0],
          0.019,
          0.019,
          4,
        )
      }
  })
  const beacon =
    port === 1
      ? pattern((g) => {
          cyl(g, ink, 0, 1.279, 0, 0.057, 0.08, 1.24, 6)
          lantern(g, 0, 2.092, 0)
        })
      : null
  for (const line of loops) {
    const list = []
    for (const p of line) {
      const a = list.at(-1)
      if (!a || hypot(a.x - p.x, a.z - p.z) > (port === 1 ? 1.63 : 2.51)) list.push(p)
    }
    if (list.length < 3) continue
    if (hypot(list[0].x - list.at(-1).x, list[0].z - list.at(-1).z) < 0.92) list.pop()
    list.forEach((p, i) => {
      const q = list[(i + 1) % list.length],
        dx = q.x - p.x,
        dz = q.z - p.z
      post(p.x, 0, p.z)
      span((p.x + q.x) / 2, 0, (p.z + q.z) / 2, Math.atan2(-dz, dx), hypot(dx, dz), 1, 1)
      if (beacon && i % 5 === 0) beacon(p.x, 0, p.z)
      if (!beacon) {
        const dx = clearance(layout, p.x - 0.24, p.z) - clearance(layout, p.x + 0.24, p.z)
        const dz = clearance(layout, p.x, p.z - 0.24) - clearance(layout, p.x, p.z + 0.24)
        const x = p.x + dx * 1.52,
          z = p.z + dz * 1.52
        if (R() < 0.63) coral(x, -0.099, z, R() * PI, 0.34 + 0.51 * R(), 0.24 + 0.3 * R(), 0.71)
        if (port === 2 || R() < 0.084) weeds(x, -0.16, z, R() * TAU, 0.51 + R() * 0.53)
        if (port === 2 && R() < 0.51) weeds(x + dx, -0.19, z + dz, R() * TAU, 1.4)
      }
    })
  }
  const used = []
  function claim(x, z, r) {
    if (used.some((p) => hypot(x - p.x, z - p.z) < r + p.r)) return false
    used.push({ x, z, r })
    return true
  }
  function lot(room, a, type, scale = 1) {
    const c = cos(a),
      s = sin(a)
    const home = type === 0 || type === 1
    const radius = home ? (port === 1 ? 4.26 : 3.32) : type === 2 ? 3.83 : 1.58
    const dist = room.r + (home ? (port === 1 ? 3.73 : 2.52) : type === 2 ? 2.39 : 1.24) * scale
    const x = room.x + dist * c,
      z = room.z + dist * s
    const turn = Math.atan2(-c, -s)
    if (clearance(layout, x, z) > -0.65) return false
    for (const k of [-1, 0, 1])
      for (const l of [-1, 0, 1]) {
        const u = radius * k * scale,
          v = (type === 2 ? 1 : radius * 0.75) * l * scale
        if (clearance(layout, x + s * u + c * v, z - c * u + s * v) > 0.02) return false
      }
    if (!claim(x, z, radius * scale)) return false
    if (home) {
      if (port !== 1) dune(x, -0.067, z, turn, 3.57 * scale, 1, 2.79 * scale)
      homes[type](x, 0, z, turn, scale)
    } else if (type === 2) vessel(x, 0, z, turn + PI / 2, scale)
    else if (shells) {
      dune(x, -0.047, z, turn, 1.69, 1, 1.39)
      shells(x, 0.035, z, turn, 0.93)
    } else crates(x, 0, z, turn, scale)
    return true
  }
  const start = rooms[0]
  if (port === 1) {
    lot(start, -2.356, 1)
    lot(start, -0.785, 0)
    lot(start, 0.094, 1)
    lot(start, 3.11, 0)
  } else if (port === 0) {
    lot(start, -2.39, 0)
    lot(start, -0.67, 2, 0.97)
    lot(start, 0.09, 3)
  } else {
    lot(start, -0.78, 1)
    lot(start, -2.48, 2, 0.93)
    lot(start, 0.04, 0)
  }
  if (port === 1) {
    const tower = pattern(warehouseTower, 125)
    findSite: for (const z of [-42, -57, -63, -18, 1])
      for (const x of [-12, 12, -18, 18, -27, 27]) {
        if (clearance(layout, x, z) < -7.21 && claim(x, z, 7.25)) {
          tower(x, 0, z, -Math.sign(x) * 0.14)
          break findSite
        }
      }
  }
  for (const room of rooms) {
    for (let j = 0; j < (port === 1 ? 14 : 8); j++) {
      const angle = j * 2.4 + R() * 0.29 + room.id * 0.217
      const kind = port === 1 ? (R() < 0.23 ? 1 : 0) : j < 2 ? (port === 2 ? 1 : 0) : j === 2 ? 2 : 3
      lot(room, angle, kind, 0.79 + 0.16 * R())
    }
  }
  function plant(x, z, h) {
    if (clearance(layout, x, z) > -0.41 || !claim(x, z, 0.62)) return
    if (port !== 1) dune(x, -0.077, z, R() * PI, 1.98, 1, 1.63)
    tree(x, 0, z, R() * TAU, h)
    for (let k = 0; k < 3; k++) weeds(x + R() - 0.5, 0, z + R() - 0.5, R() * TAU, 0.6 + R() * 0.3)
  }
  for (const room of rooms) {
    for (let j = 0; j < (port === 2 ? 4 : 7); j++) {
      const a = TAU * R(),
        span = room.r + 1.13 + R() * 1.45
      plant(room.x + span * cos(a), room.z + span * sin(a), 0.71 + R() * 0.59)
    }
  }
  if (port === 1) {
    const plank = pattern((g) => {
      box(g, surface('teak', '#e7e6d8', 0.98, 0.28), 0, -0.051, 0, 3.4, 0.12, 0.32)
      for (const k of sides) cyl(g, tar, k * 1.53, 0.011, 0, 0.024, 0.024, 0.01, 5)
    })
    for (const edge of layout.edges) {
      const a = rooms[edge.a],
        b = rooms[edge.b]
      const dx = b.x - a.x,
        dz = b.z - a.z,
        l = hypot(dx, dz),
        angle = Math.atan2(dx, dz)
      for (let j = a.r - 2; j < l - b.r + 2; j += 0.335)
        plank(a.x + (j * dx) / l, 0.009, a.z + (j * dz) / l, angle, 1, 0.96, 1)
    }
  } else {
    for (const [x, z, h] of [
      [18, -10, 1.26],
      [-25, -11, 0.97],
      [33, 13, 1.84],
      [-39, 19, 1.6],
      [9, 34, 0.87],
    ]) {
      if (clearance(layout, x, z) < -6.5 && claim(x, z, 5.1 * h)) vessel(x, 0, z, 1.06 + R() * 0.93, h)
    }
    if (port === 2)
      for (const k of sides) {
        for (let j = 0; j < 18; j++) {
          const x = k * (76 + R() * 6),
            z = 22 - j * 11
          dune(x, -0.03, z, 0, 9, 4.8, 14)
          for (let n = 0; n < 3; n++) tree(x + R() * 7 - 3, 0, z + R() * 8 - 4, R() * TAU, 0.6 + R() * 0.62)
          if (j % 2 === 0) homes[1](x, 0, z, -k * 1.57)
        }
      }
  }
  finish()
  return {
    update,
    dispose() {
      root.traverse((o) => {
        if (o.isInstancedMesh) {
          o.dispose()
          o.geometry.dispose()
        }
      })
      root.removeFromParent()
    },
  }
}
