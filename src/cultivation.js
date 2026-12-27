import { treeShader, plantShader } from './plantMotion.js'
import { rustlingGrass } from './plantContact.js'
import * as T from 'three'
import { rng } from './chance.js'
import { handheld } from './mesh.js'
import { breeze, bluster, downwind } from './ground.js'
import { orchard, cropHeight, rowEnd } from './farmPlan.js'
import { kit } from './landmarkArt.js'
const { sin, cos, PI, abs, min, max } = Math
const wood = '#69462b',
  straw = '#d5a051'
const kinds = ['grain', 'rice', 'cotton', 'millet', 'cane', 'pasture', 'orange', 'dry']
let leaves
// Paint the leaves in layers from shadow to sun. The seed panicles hang
// from the tips of the stems. The same atlas covers every field in a district.
function atlas() {
  if (leaves) return leaves
  const size = handheld ? 192 : 384
  const sheet = document.createElement('canvas')
  sheet.width = size * 4
  sheet.height = size * 2
  const g = sheet.getContext('2d'),
    R = rng(8922)
  for (const [n, crop] of kinds.entries()) {
    g.setTransform(size / 256, 0, 0, size / 256, (n % 4) * size, Math.floor(n / 4) * size)
    const cotton = crop === 'cotton',
      cane = crop === 'cane',
      orange = crop === 'orange'
    const dry = crop === 'dry',
      mature = crop === 'grain' || dry
    const color = mature
      ? ['#64471a', '#ad7926', '#d59836', '#ffd26c']
      : orange
        ? ['#082e16', '#174324', '#376a26', '#8ba731']
        : ['#193f19', '#42661c', '#769027', '#b8bd40']
    function oval(x, y, w, d, angle, c) {
      g.fillStyle = c
      g.beginPath()
      g.ellipse(x, y, w, d, angle, 0, PI * 2)
      g.fill()
    }
    for (let j = 0; j < (orange ? 280 : cotton ? 19 : cane ? 9 : 36); j++) {
      const r = R() * 2 - 1
      const x = 128 + 66 * r,
        y = 42 + R() * 73 + 26 * r * r
      const foot = 128 + r * (cotton ? 18 : cane ? 62 : 38),
        col = color[Math.floor(R() * 4)]
      if (orange) {
        const th = R() * 2 * PI,
          rad = Math.sqrt(R()) * 109
        oval(
          128 + rad * cos(th),
          125 + rad * sin(th),
          12 + R() * 6,
          6 + 4 * R(),
          th + R(),
          color[Math.floor(R() * 3.1)],
        )
        continue
      }
      g.lineWidth = cane ? 7 : cotton ? 3.5 : 1.8
      g.strokeStyle = cotton ? '#816130' : col
      g.beginPath()
      g.moveTo(foot, 254)
      g.quadraticCurveTo(foot, 124, x, y)
      g.stroke()
      if (cane)
        for (let u = 0; u < 5; u++) {
          const step = 0.4 + u * 0.116
          oval(foot + (x - foot) * (1 - step) ** 2, y + (254 - y) * step, 4.2, 1.8, 0, '#ceb46a')
        }
      for (let k = 0; k < (cotton ? 14 : cane ? 7 : 3); k++) {
        const side = k % 2 ? 1 : -1
        const f = R() * (cane ? 0.5 : 0.87)
        const a = foot + (x - foot) * (1 - f) ** 2,
          b = y + f * (254 - y)
        g.fillStyle = color[Math.floor(R() * 4)]
        if (cotton) {
          oval(a + side * R() * 35, b, 13, 8, R() * 3, g.fillStyle)
        } else {
          const reach = side * (16 + R() * (cane ? 41 : 29)),
            h = min(b - 7, 35 + R() * 47)
          const width = cane ? 14 : 5
          g.beginPath()
          g.moveTo(a, b)
          g.quadraticCurveTo(a + reach * 0.45, b - h, a + reach, b - h * 0.56)
          g.quadraticCurveTo(a + reach * 0.45 + side * width, b - h * 0.63, a, b)
          g.fill()
        }
      }
      if (cotton)
        for (let t = 0; t < 4; t++)
          oval(
            x + 6 * cos(t * 1.57),
            y + 5 * sin(t * 1.57) + 12,
            7,
            7,
            0,
            ['#d9c297', '#fff1d0', '#fff5d2', '#fffbe1'][t],
          )
      if (['grain', 'millet', 'rice'].includes(crop)) {
        const many = crop === 'millet' ? 24 : 13
        for (let k = 0; k < many; k++) {
          const h = k / many
          oval(
            x + 18 * r * h * h + sin(k * 2.1) * (many === 24 ? 5 : 3),
            y - 26 * h,
            2.5,
            4.25,
            r * 0.63 + cos(k) * 0.37,
            crop === 'millet'
              ? ['#913e19', '#81371d', '#cd7c2e'][k % 3]
              : crop === 'grain'
                ? ['#e4ac41', '#ffdf79'][k % 2]
                : ['#c2b342', '#efe183'][k % 2],
          )
        }
      }
    }
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  leaves = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.36, vertexColors: true })
  leaves.userData.shared = true
  leaves.customProgramCacheKey = () => 'field-wind'
  leaves.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { breeze, bluster, downwind })
    shader.vertexShader =
      treeShader(shader) +
      plantShader(shader) +
      'uniform float breeze,bluster;uniform vec2 downwind;attribute vec2 stalk;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float wave=sin(dot(position.xz,vec2(.69,.38))-breeze*2.3)+.38*sin(position.z*1.85+breeze*3.4);
    float tip=fract(uv.y*2.);
    transformed.xz+=wave*tip*tip*downwind*min(.124,.041*bluster);
    if(shakeCount>0 && uv.x>.5 && uv.x<.75 && uv.y<.5)
      transformed+=shiver(stalk,position,tip,.9);
    if(tip>.5){
      vec3 shift=partLeaves(vec3(stalk.x,position.y,stalk.y),1.37);
      float height=position.y-1.304;
      transformed+=shift*min(1.52,max(.16,height)*.71);
      // Tall cane bends aside between the camera and the traveller.
      if(uv.y<.5 && uv.x<.25){
        vec2 line=cameraPosition.xz-strideXZ.xy;
        float u=clamp(dot(stalk-strideXZ.xy,line)/max(.01,dot(line,line)),0.,1.);
        float gap=length(stalk-strideXZ.xy-u*line);
        float under=mix(touchY.x+.66,cameraPosition.y,u);
        transformed.y=min(transformed.y,under+height*smoothstep(.84,1.71,gap));
      }
    }
    `,
      )
  }
  return leaves
}
function nursery(root) {
  const chunks = new Map()
  const plant = (kind, x, y, z, w, h, angle, tint) => {
    const n = kinds.indexOf(kind)
    const key = Math.floor(x / 84) + '/' + Math.floor(z / 74)
    if (!chunks.has(key)) chunks.set(key, { points: [], uv: [], colors: [], index: [], stalk: [] })
    const { points, colors, uv, index, stalk } = chunks.get(key)
    const dx = w * 0.5 * cos(angle),
      dz = w * 0.5 * sin(angle),
      j = points.length / 3
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      points.push(x + dx * a, y + h * b, z + dz * a)
      stalk.push(x, z)
      const light = tint * (b ? 1 : 0.42)
      colors.push(light, light, light)
      uv.push(((n % 4) + (a < 0 ? 0.007 : 0.993)) / 4, 1 - (Math.floor(n / 4) + (b ? 0.007 : 0.993)) / 2)
    }
    index.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const finish = () => {
    for (const { points, colors, uv, index, stalk } of chunks.values()) {
      const geo = new T.BufferGeometry()
      for (const [k, a, n] of [
        ['position', points, 3],
        ['stalk', stalk, 2],
        ['color', colors, 3],
        ['uv', uv, 2],
      ])
        geo.setAttribute(k, new T.Float32BufferAttribute(a, n))
      geo.setIndex(index)
      geo.computeVertexNormals()
      const crop = new T.Mesh(geo, atlas())
      crop.userData.soft = true
      crop.receiveShadow = true
      crop.castShadow = !handheld
      root.add(crop)
    }
  }
  return { plant, finish }
}

// A clump of plantains with a separate folded surface for each torn leaf.
function grove(m, q, R, plant) {
  const fruit = q.crop === 'orange'
  for (const { x, z } of orchard(q)) {
    const h = 1.8 + R() * 0.85
    const k = kit(m, x, 1.31, z)
    if (fruit) {
      k.lathe(
        wood,
        0,
        0,
        0,
        [
          [0.158, 0],
          [0.093, 1.37],
          [0.04, h],
        ],
        5,
      )
      for (let n = 0; n < 3; n++) {
        const angle = n * 2.09 + x
        const u = 0.78 * sin(angle),
          v = 0.78 * cos(angle)
        k.rod(wood, [0, 0.94, 0], [u, h, v], 0.076, 0.02)
        for (let j = 0; j < 3; j++)
          plant(
            'orange',
            x + u,
            1.34 + h - 1 + R() * 0.24,
            z + v,
            2.74,
            2.2,
            angle + 1.05 * j,
            0.88 + R() * 0.45,
          )
        for (let j = 0; j < (q.near ? 8 : 2); j++) {
          const theta = angle + (R() - 0.5) * 2
          const px = u + sin(theta) * 1.02,
            pz = v + cos(theta) * 1.02
          k.lathe(
            j % 2 ? '#ff9f12' : '#ed6a0a',
            px,
            h - 0.43 + R() * 0.87,
            pz,
            [
              [0.063, 0],
              [0.11, 0.086],
              [0.081, 0.17],
              [0, 0.203],
            ],
            4,
          )
        }
      }
    } else {
      k.lathe(
        '#78933f',
        0,
        0,
        0,
        [
          [0.18, 0],
          [0.113, h],
        ],
        5,
      )
      for (let j = 0; j < (handheld ? 6 : 10); j++) {
        const angle = j * 2.4 + x,
          c = cos(angle),
          s = sin(angle),
          l = 1.4 + R() * 0.64
        const at = (t, u) => [
          l * t * c - s * u,
          h + sin(2.92 * t) * 0.64 + (0.08 + 0.082 * j) * t - 0.66 * t * t - abs(u) * 0.59,
          l * t * s + c * u,
        ]
        for (const side of [-1, 1])
          for (let f = 0; f < 4; f++) {
            const p = f * 0.25
            k.face(
              side > 0 ? '#619237' : '#437a2f',
              at(p, 0),
              at(p + 0.25, 0),
              at(p + 0.238, side * sin((p + 0.24) * PI) * 0.37),
              at(p, side * sin(p * PI) * 0.37),
              'crop',
            )
          }
      }
      for (let j = 0; j < 4; j++)
        m.drum(j < 2 ? '#a7b834' : '#d8bd3d', x + 0.31, 1.34 + h - 0.74 + j * 0.126, z, 0.191, 0.13, 0.121, 6)
    }
  }
}

function yard(m, q, i, R) {
  const { x, z, w, d, crop, near } = q
  const earth = i === 6 ? '#ba7f4c' : '#99814b'
  if (['rice', 'falaj', 'wash'].includes(crop)) {
    const water = crop === 'rice' ? '#7aafa5' : '#66b5a9'
    const width = crop === 'falaj' ? 1.12 : w - 0.26
    m.box(water, x, 1.335, z, width, 0.045, d - 0.13)
    for (const s of [-1, 1]) {
      m.box(earth, x + s * width * 0.5, 1.29, z, 0.37, 0.28, d + 0.23)
      m.box(earth, x, 1.29, z + s * d * 0.5, width, 0.28, 0.36)
    }
    if (crop === 'falaj') {
      for (const s of [-1, 1]) {
        const u = x + s * w * 0.25
        m.box(water, u, 1.339, z, w * 0.5 - 0.86, 0.037, 0.58)
        for (const v of [-1, 1]) m.box(earth, u, 1.29, z + 0.39 * v, w * 0.5 - 0.86, 0.21, 0.19)
      }
      for (const dx of [-0.61, 0.61]) m.box(wood, x + dx, 1.34, z, 0.142, 1.02, 0.18)
      m.box('#91562b', x, 1.348, z, 1.23, 0.44, 0.12)
      m.box(wood, x, 2.31, z, 1.61, 0.12, 0.23)
    }
    if (near)
      for (let n = 0; n < 55; n++) {
        m.box(
          n % 3 ? '#96c7ad' : '#afdbbd',
          x + R() * (width - 0.6) - (width - 0.6) * 0.5,
          1.381,
          z + (R() - 0.5) * (d - 0.51),
          0.082 + R() * 0.21,
          0.003,
          0.014 + R() * 0.022,
        )
      }
  }
  if (['cloth', 'wash'].includes(crop)) {
    for (const v of crop === 'wash' ? [z + 1.08, z + d * 0.5 + 0.47] : [z - 5, z + 1, z + 7]) {
      for (const s of [-1, 1]) m.box(wood, x + s * (w / 2 - 0.99), 1.33, v, 0.113, 2.3, 0.112)
      m.box(wood, x, 3.58, v, w - 1.83, 0.088, 0.094)
      const length = (w - 2.13) / 6
      for (let j = 0; j < 6; j++) {
        const u = x - (w - 2.13) * 0.5 + length * (j + 0.5)
        const col = i === 8 ? ['#ffe6af', '#983522', '#43598b', '#ffffdc'][j % 4] : '#fff4dc'
        const h = 1.25 + R() * 0.52
        for (let t = -3; t < 3; t++) {
          const px = (s, k) => [u + length * 0.158 * s, 3.6 - k * h, v + 0.063 * sin(s * 1.94 + u) + k * 0.13]
          m.face(col, px(t, 0), px(t + 1, 0), px(t + 1, 1), px(t, 1), 'canvas', 0.11, 0.72)
          if (near)
            m.face(j % 2 ? '#ebac42' : '#993627', px(t, 0.89), px(t + 1, 0.89), px(t + 1, 0.94), px(t, 0.94))
        }
      }
    }
  }
  if (crop === 'well') {
    const k = kit(m, x, 1.32, z)
    k.lathe(
      '#cf9057',
      0,
      0,
      0,
      [
        [1.2, 0],
        [1.2, 0.86],
        [1.31, 0.9],
        [1.31, 1.04],
        [0.96, 1.04],
        [0.96, 0.55],
      ],
      14,
      'masonry',
    )
    m.drum('#19505c', x, 1.88, z, 0.95, 0.02)
    for (const s of [-1, 1]) k.rod(wood, [s * 1.11, 0.81, 0], [s * 1.11, 3.03, 0], 0.105, 0.088)
    k.rod(wood, [-1.4, 2.97, 0], [1.4, 2.97, 0], 0.09)
    k.rod(straw, [0, 0.59, 0], [0, 3.04, 0], 0.025)
  }
  if (near && ['millet', 'grain', 'rice', 'cane', 'pasture'].includes(crop)) {
    const u = x + q.side * (w * 0.5 - 0.7),
      v = z + d * 0.5 - 1.13
    const k = kit(m, u, 1.34, v)
    if (i !== 5 && i !== 6) {
      k.lathe(
        '#b97727',
        0,
        0,
        0,
        [
          [1.04, 0],
          [1.39, 0.46],
          [1.18, 1.81],
          [0.182, 3.05],
        ],
        12,
        'thatch',
      )
      k.lathe(
        '#805225',
        0,
        0,
        0,
        [
          [1.28, 1.53],
          [1.28, 1.62],
        ],
        12,
      )
      k.rod(wood, [0, 2.42, 0], [0, 3.27, 0], 0.077, 0.058)
    }
    for (let j = 0; j < 5; j++)
      m.box(wood, x + ((j - 2) * (w - 0.7)) / 4, 1.32, z + d * 0.5, 0.104, 0.96, 0.109)
    for (const s of [-1, 1]) {
      m.box(straw, x, 1.93 + 0.157 * s, z + d * 0.5, w, 0.083, 0.078)
    }
  }
}
export function cultivate(root, m, plan, R) {
  const { plant, finish } = nursery(root)
  const grass = []
  for (const q of plan.plots) {
    const { x, z, w, d, near, crop, skew } = q
    m.cell(x, z)
    yard(m, q, plan.i, R)
    if (['banana', 'orange'].includes(crop)) {
      m.grove(() => grove(m, q, R, plant))
      continue
    }
    if (crop === 'wash' || crop === 'cloth' || crop === 'well') continue
    const turf = crop === 'pasture' || crop === 'falaj',
      arid = plan.i === 5 || plan.i === 6
    const type = turf ? (arid ? 'dry' : 'pasture') : crop
    const spacing = (near ? 1 : 1.6) * (handheld ? 1.35 : 1) * (turf ? 1.32 : 0.79)
    for (let u = -w / 2 + 0.67; u < w / 2 - 0.5; u += spacing) {
      for (let v = -d / 2 + 0.8; v < d / 2 - 0.4; v += spacing * 0.83) {
        if (turf && ((arid && R() < 0.38) || (abs(u) < 1.08 && crop === 'falaj'))) continue
        const dx = u + (v * skew) / d + 0.12 * R(),
          dz = v + 0.16 * R()
        // Leave room to turn at the row ends. Farther fields use wider
        // sprays, so they need the same clear approach as the first farm.
        if ((near || !turf) && rowEnd(q, dx, v)) continue
        const h = (turf ? 0.39 : cropHeight[type]) * (0.78 + 0.42 * R())
        if (turf) grass.push([x + dx, 1.304, z + dz, h])
        const width = max(h * 0.88, spacing * 1.61)
        const a = R() * PI,
          tint = 0.75 + R() * 0.32
        for (const b of [a, a + PI / 2]) plant(type, x + dx, 1.304, z + dz, width, h, b, tint)
      }
    }
  }
  rustlingGrass(plan, grass)
  finish()
}
