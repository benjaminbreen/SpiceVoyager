import { breeze } from './ground.js'
import { margins } from './strandPlants.js'
import * as T from 'three'
import { building, precincts, cloisters, lots } from './velha.js'
import { height, ports } from './coasts.js'
import { rng } from './world.js'
import { vegetation } from './field.js'
import { handheld } from './mesh.js'
import { receiveSun } from './goaLight.js'
const { sin, cos, PI, sqrt, floor } = Math
const TAU = 2 * PI

// Draw one branch cluster. Paint the lower branches first, with a second,
// brighter set of leaves along the sunward edge of each spray.
function brush(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  draw(canvas.getContext('2d'), rng(724))
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function broad(c, R) {
  const groups = Array.from({ length: 56 }, (_, j) => {
    const a = j * 2.3999,
      t = sqrt(j / 56)
    return { x: 192 + 138 * t * cos(a), y: 192 + 128 * t * sin(a), r: 28 + R() * 25, l: 1 - t * 0.35 }
  }).sort((a, b) => b.y - a.y)
  for (const p of groups) {
    c.fillStyle = '#1a412c'
    c.beginPath()
    c.arc(p.x, p.y, p.r * 0.75, 0, TAU)
    c.fill()
    for (let k = 0; k < 245; k++) {
      const a = R() * TAU,
        t = sqrt(R()),
        x = p.x + cos(a) * t * p.r,
        y = p.y + sin(a) * t * p.r
      const light = Math.max(0.08, p.l * (1.2 - y / 340) + 0.35 * R() - 0.34 * t * sin(a) - 0.15 * cos(a) * t)
      c.fillStyle =
        'rgb(' +
        floor(9 + 105 * light * light) +
        ',' +
        floor(46 + 106 * light) +
        ',' +
        floor(36 + 22 * light) +
        ')'
      c.beginPath()
      c.ellipse(x, y, 2 + R() * 6, 1.3 + R() * 2.6, a + R() * 0.86, 0, TAU)
      c.fill()
    }
  }
}
function feather(c, R) {
  for (let j = 0; j < 58; j++) {
    const p = j / 58,
      x = 6 + 364 * p
    for (const side of [-1, 1]) {
      const len = (0.69 + R() * 0.31) * 176 * sin(PI * p) ** 0.64
      const dx = Math.min(len * (0.17 + 0.48 * p) + R() * 10, 381 - x)
      const k = side * len
      const ink = c.createLinearGradient(x, 192, x + dx, 192 + k)
      ink.addColorStop(0, side === 1 ? '#306537' : '#356c36')
      ink.addColorStop(0.57, R() < 0.38 ? '#538b39' : '#79a43b')
      ink.addColorStop(1, R() < 0.21 ? '#d5b045' : '#a6c74a')
      c.fillStyle = ink
      c.beginPath()
      c.moveTo(x, 192)
      c.quadraticCurveTo(x + dx * 0.25, 192 + k * 0.78, x + dx, 192 + k)
      c.quadraticCurveTo(x + dx * 0.29 + 6, 192 + k * 0.71, x + 6, 192)
      c.fill()
    }
  }
  c.fillStyle = '#b2ae4a'
  c.fillRect(0, 190, 381, 4)
}

// The pleated palmyra fan has a bare petiole and an entire centre.
function pleats(c, R) {
  c.fillStyle = '#858c37'
  c.fillRect(0, 187, 160, 10)
  for (let i = -14; i < 15; i++) {
    const a = i * 0.088
    const r = (0.87 + 0.13 * R()) * Math.min(183 / Math.max(0.1, Math.abs(sin(a))), 212)
    for (const side of [-1, 1]) {
      c.fillStyle = side > 0 ? (i % 3 ? '#589040' : '#77943b') : i % 4 ? '#275539' : '#38693c'
      c.beginPath()
      c.moveTo(126, 192)
      c.lineTo(126 + r * cos(a), 192 + r * sin(a))
      c.lineTo(126 + 0.66 * r * cos(a + side * 0.052), 192 + 0.66 * r * sin(a + side * 0.052))
      c.fill()
    }
  }
}
function palmShape(fan, distant = false) {
  const pos = [],
    uv = [],
    col = [],
    idx = []
  const count = distant ? 4 : handheld ? 7 : fan ? 15 : 14
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      l = fan ? 2.04 : 3.01 + 0.52 * sin(i * 1.68),
      s = sin(a),
      c = cos(a)
    const fall = (i + 0.35) / count
    const steps = distant ? 1 : handheld ? 2 : fan ? 3 : 5
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        base = pos.length / 3
      const rise = fan
        ? t * (2.4 - 3 * fall) - 0.37 * t * t
        : t * (4.13 - 1.85 * fall) - t * t * (2.45 + 2.39 * fall)
      for (const k of [-1, 1]) {
        const w = k * (fan ? 1.13 : 0.68)
        const twist = w * (0.28 * cos(3.65 * i) + 0.23 * t * sin(i))
        pos.push(c * t * l - s * w, rise + twist, s * t * l + c * w)
        uv.push(t, k === 1 ? 1 : 0)
        const f = (0.55 + 0.73 * t) * (1.36 - 0.72 * fall)
        col.push(f * (0.93 + 0.36 * fall), f, f * (1.19 - 0.22 * fall))
      }
      if (j) idx.push(base - 2, base - 1, base, base, base - 1, base + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Separate crowns give the canopy depth from overhead and through the streets.
// Keep the same centres and sizes for the static sunlight pass.
export function trees(root, list, palm, i, district = false) {
  if (!list.length) return
  const dry = i === 2,
    fan = palm && list[0].type === 'palmyra'
  const n = palm ? 1 : dry ? (handheld ? 5 : 9) : handheld ? 3 : 5
  const mat = new T.MeshLambertMaterial({
    map: brush(fan ? pleats : palm ? feather : broad),
    vertexColors: palm,
    side: T.DoubleSide,
    alphaTest: palm ? 0.31 : 0.41,
  })
  mat.customProgramCacheKey = () => 'orchard' + i + palm + fan
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <defaultnormal_vertex>',
      `
    #include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
    `,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
    #include <normal_fragment_begin>
    normal*=faceDirection;
    `,
    )
    if (palm) {
      s.uniforms.windClock = breeze
      s.vertexShader =
        'uniform float windClock;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vec2 base=instanceMatrix[3].xz;
        float feel=windClock*1.9+dot(base,vec2(.43,.55));
        float sway=sin(feel)+.48*sin(feel*2.51+position.x+position.z);
        transformed.y+=uv.x*uv.x*(.147*sway+.036*sin(feel*4.+position.z));
        transformed.x+=.102*sin(feel)*uv.x;
      `,
        )
    }
    if (!district) receiveSun(s, 1.85)
  }
  const leaf = palm ? palmShape(fan) : new T.PlaneGeometry(1, 1)
  const farLeaf = palm && handheld && !district ? palmShape(fan, true) : null
  const trunk = new T.CylinderGeometry(
    palm ? 0.13 : dry ? 0.058 : 0.17,
    palm ? 0.218 : dry ? 0.224 : 0.34,
    1,
    handheld ? 3 : 4,
    1,
    true,
  )
  const bark = new T.MeshLambertMaterial({ color: 0x805239 })
  const cells = new Map()
  for (const item of list) {
    const key = floor(item.u / 158) * 32 + floor(item.v / 158)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(item)
  }
  for (const items of cells.values()) {
    const crowns = new T.InstancedMesh(leaf, mat, n * items.length)
    const stems = new T.InstancedMesh(trunk, bark, items.length)
    const R = rng(315),
      o = new T.Object3D()
    items.forEach((p, j) => {
      const s = p.scale
      const h = palm ? (p.type === 'coconut' ? 6.38 : 7.12) : dry ? 2.71 : 5.02
      const lean = palm && p.type === 'coconut' ? 1.03 : 0.13
      const x = p.x + lean * s * cos(p.rot),
        z = p.z - lean * s * sin(p.rot)
      o.position.set((p.x + x) / 2, p.y + (h / 2 - 0.38) * s, (p.z + z) / 2)
      o.rotation.set(0, p.rot, -Math.atan2(lean, h), 'YXZ')
      o.scale.set(s, (h + 0.86) * s, s)
      o.updateMatrix()
      stems.setMatrixAt(j, o.matrix)
      const tint = new T.Color().setRGB(0.58 + R() * 0.82, 0.67 + R() * 0.43, 0.69 + R() * 0.76)
      if (dry) tint.setRGB(1.14 + R() * 0.44, 0.69 + R() * 0.23, 0.72 + R() * 0.42)
      for (let k = 0; k < n; k++) {
        const index = j * n + k
        if (palm) {
          o.position.set(x, p.y + h * s, z)
          o.rotation.set(0.12, p.rot, 0.11, 'YXZ')
          o.scale.setScalar(s)
        } else if (dry) {
          const a = p.rot + 2.4 * k
          const r = (k % 3 ? 1.51 : 0.55) * s
          o.position.set(
            x + r * cos(a),
            p.y + (h + (k % 3 ? 0.16 : 1.07) + 0.26 * sin(k)) * s,
            z - r * sin(a),
          )
          o.rotation.set(-0.32 - 0.75 * R(), a, 0.22 * sin(a), 'YXZ')
          o.scale.set((2.88 + R() * 0.79) * s, 1.91 * s, 1)
        } else {
          const a = p.rot + (k * TAU) / (n - 1),
            r = k === 0 ? 0 : 1.49 * s
          o.position.set(x + r * sin(a), p.y + (k === 0 ? 6.08 : h + 0.63 * R()) * s, z + r * cos(a))
          o.rotation.set(k === 0 ? -1.43 : -0.45, a, 0.22 * R(), 'YXZ')
          const size = handheld ? 6.99 : 5.87
          o.scale.set(size * s, (k === 0 ? size : 4.92) * s, 1)
        }
        o.updateMatrix()
        crowns.setMatrixAt(index, o.matrix)
        crowns.setColorAt(index, tint)
      }
    })
    if (district) {
      stems.castShadow = crowns.castShadow = true
    }
    if (farLeaf) {
      crowns.computeBoundingSphere()
      crowns.userData.canopy = { leaf, farLeaf }
    }
    root.add(stems, crowns)
  }
}
export function groves(i) {
  const root = new T.Group()
  const plants = vegetation(i)
  trees(
    root,
    plants.filter((p) => p.type === 'mango' || p.type === 'kandi' || p.type === 'babul'),
    false,
    i,
  )
  for (const type of ['coconut', 'palmyra'])
    trees(
      root,
      plants.filter((p) => p.type === type),
      true,
      i,
    )
  if (i === 1) gardens(root)
  if (!handheld || i !== 1) root.add(margins(i))
  return root
}

// Hedges, flowering shrubs and the little garden plots within the cloisters.
// Use the footprint query for every shrub along the lanes.
function gardens(root) {
  const R = rng(16793),
    plants = []
  function bed(x, z, size, court = false) {
    if (!court && (building(x, z, size * 0.22) || Math.abs(x) < 5.67 || Math.hypot(x, z) < 20)) return
    const y = height(1, -x, z)
    if (y < 0.79) return
    plants.push({ x: x + ports[1].x, y, z: z + ports[1].z, s: size })
  }
  for (const p of lots) {
    if (handheld && (Math.abs(p.x) > 149 || p.z < -179)) continue
    for (const side of [-1, 1]) {
      if (R() < 0.38) continue
      const u = side * (p.w / 2 + 0.59)
      const start = R() * p.d - p.d / 2
      for (let j = 0; j < (handheld ? 2 : 4); j++) {
        const v = start - 0.79 * j
        if (v < -p.d / 2 - 0.71) break
        bed(p.x + p.c * u + p.s * v, p.z - p.s * u + p.c * v, 0.91 + R() * 0.94)
      }
    }
  }
  for (const p of precincts) {
    for (const side of [-1, 1]) {
      const x = side * (p.w / 2 + 1.63)
      for (let z = 1 - p.d / 2; z < p.d / 2; z += 1.31) {
        if (R() < 0.12) continue
        bed(p.x + p.c * x + p.s * z, p.z - p.s * x + p.c * z, 1.45 + 0.87 * R())
      }
    }
  }
  for (const p of cloisters)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (let j = 0; j < (handheld ? 5 : 10); j++)
          bed(
            p.x + a * (1 + R() * (p.w / 2 - 8.1)),
            p.z + b * (1 + R() * (p.d / 2 - 8.1)),
            1.6 + R() * 3,
            true,
          )
  const flowers = brush((c, r) => {
    broad(c, r)
    for (let k = 0; k < 52; k++) {
      const x = (r() - 0.5) * 248,
        y = (r() - 0.5) * 216
      if (x * x + y * y > 15500) continue
      for (let j = 0; j < 6; j++) {
        c.fillStyle = ['#b63c26', '#ed5427', '#ef852f', '#fbb442'][j % 4]
        c.beginPath()
        c.ellipse(192 + x + r() * 19, 159 + y + r() * 19, 7, 4.7, r() * PI, 0, TAU)
        c.fill()
      }
    }
  })
  const mat = new T.MeshLambertMaterial({ map: flowers, alphaTest: 0.44, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => receiveSun(s, 1.34)
  const n = handheld ? 2 : 3
  const beds = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, plants.length * n)
  const o = new T.Object3D()
  for (const [j, p] of plants.entries()) {
    const hue = R()
    const color = new T.Color().setRGB(hue < 0.27 ? 1.15 : 0.37, 0.82 + R() * 0.62, 0.66)
    const a = TAU * R()
    for (let k = 0; k < n; k++) {
      o.position.set(p.x, p.y + p.s * (k === 2 ? 0.52 : 0.278), p.z)
      o.rotation.set(k === 2 ? -1.46 : -0.47, a + 1.57 * k, 0.17, 'YXZ')
      o.scale.set(p.s * 1.41, p.s * (k === 2 ? 1.13 : 0.975), 1)
      o.updateMatrix()
      beds.setMatrixAt(j * n + k, o.matrix)
      beds.setColorAt(j * n + k, color)
    }
  }
  root.add(beds)
}
