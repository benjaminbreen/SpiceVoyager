// The old things of relics.js as solid models. The same model lies in the silt
// of the cave and turns on the Examine page. Each is about one unit across.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { relics } from './relics.js'

const { sin, cos, PI, min, max, hypot, floor } = Math
const rand = (n) => () => {
  n = (n + 0x6d2b79f5) | 0
  let t = Math.imul(n ^ (n >>> 15), 1 | n)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Two pictures drawn together: the colour, and the height, where mid grey is
// the flat of the piece, black is cut in and white stands out.
function sheet(w, h, colour, draw) {
  const make = (fill) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.fillStyle = fill
    g.fillRect(0, 0, w, h)
    g.lineCap = g.lineJoin = 'round'
    return g
  }
  const skin = make(colour),
    lie = make('#808080')
  const pair = {
    skin,
    lie,
    w,
    h,
    // A line drawn in both: in for a cut, up for a ridge.
    line(points, width, { up = 0, tone = null, close = false } = {}) {
      for (const [g, style] of [
        [skin, tone],
        [lie, up > 0 ? `rgba(255,255,255,${up})` : up < 0 ? `rgba(0,0,0,${-up})` : null],
      ]) {
        if (!style) continue
        g.strokeStyle = style
        g.lineWidth = width
        g.beginPath()
        points.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)))
        if (close) g.closePath()
        g.stroke()
      }
    },
    fill(points, { up = 0, tone = null } = {}) {
      for (const [g, style] of [
        [skin, tone],
        [lie, up > 0 ? `rgba(255,255,255,${up})` : up < 0 ? `rgba(0,0,0,${-up})` : null],
      ]) {
        if (!style) continue
        g.fillStyle = style
        g.beginPath()
        points.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)))
        g.closePath()
        g.fill()
      }
    },
    // Dirt and wear.
    age(tones, n, big, seed = 5) {
      const r = rand(seed)
      for (let k = 0; k < n; k++) {
        const x = r() * w,
          y = r() * h,
          s = big * (0.2 + r() ** 3)
        skin.globalAlpha = 0.05 + 0.2 * r()
        skin.fillStyle = tones[floor(r() * tones.length)]
        skin.beginPath()
        skin.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, PI * 2)
        skin.fill()
        lie.globalAlpha = 0.1 * r()
        lie.fillStyle = r() < 0.5 ? '#000' : '#fff'
        lie.beginPath()
        lie.arc(x, y, s * 0.5, 0, PI * 2)
        lie.fill()
      }
      skin.globalAlpha = lie.globalAlpha = 1
    },
  }
  draw(pair)
  return pair
}
const texture = (g, colour) => {
  const t = new T.CanvasTexture(g.canvas)
  if (colour) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapS = T.RepeatWrapping
  return t
}
const clad = (pair, more = {}) =>
  new T.MeshPhysicalMaterial({
    map: texture(pair.skin, true),
    bumpMap: texture(pair.lie),
    bumpScale: 6,
    roughness: 0.6,
    ...more,
  })
const arc = (x, y, r, a0 = 0, a1 = PI * 2, n = 30, ry = r) =>
  Array.from({ length: n + 1 }, (_, k) => {
    const a = a0 + ((a1 - a0) * k) / n
    return [x + r * cos(a), y + ry * sin(a)]
  })

// ── Coins ──
// A head in profile, facing right, in a box one unit high.
const profile = [
  [0.3, 0.98],
  [0.33, 0.8],
  [0.22, 0.62],
  [0.2, 0.4],
  [0.27, 0.2],
  [0.42, 0.09],
  [0.58, 0.1],
  [0.68, 0.2],
  [0.7, 0.32],
  [0.69, 0.4],
  [0.79, 0.53],
  [0.72, 0.57],
  [0.73, 0.64],
  [0.7, 0.68],
  [0.71, 0.76],
  [0.63, 0.82],
  [0.54, 0.8],
  [0.53, 0.88],
  [0.6, 0.98],
]
const metals = {
  gold: { colour: '#d8a63a', dark: ['#6d4712', '#8d6420', '#f0cc70'], metalness: 0.85, roughness: 0.34 },
  silver: {
    colour: '#8d8a82',
    dark: ['#26241f', '#3f3b34', '#c9c5b8', '#4f5a4c'],
    metalness: 0.62,
    roughness: 0.5,
  },
  copper: {
    colour: '#7d5a3e',
    dark: ['#2f6b57', '#3f8068', '#3a271a', '#a5764c'],
    metalness: 0.4,
    roughness: 0.66,
  },
}
function coinFace(face, metal, back) {
  const m = metals[metal]
  return sheet(384, 384, m.colour, (p) => {
    const c = 192,
      r = rand(back ? 21 : 12)
    // A ring of dots round the edge.
    for (let k = 0; k < 54; k++) {
      const a = (k / 54) * PI * 2
      p.fill(arc(c + 172 * cos(a), c + 172 * sin(a), 5, 0, PI * 2, 7), { up: 0.75 })
    }
    if (face === 'letters') {
      // Three lines of Arabic writing, as strokes and not as words.
      for (let row = 0; row < 3; row++) {
        const y = 118 + row * 72,
          half = row === 1 ? 128 : 104
        const base = [[c + half, y + 8]]
        for (let x = c + half; x > c - half; x -= 13) base.push([x, y + 8 + 5 * sin(x * 0.09 + row)])
        p.line(base, 11, { up: 0.95, tone: '#0002' })
        for (let x = c + half - 6; x > c - half; x -= 15 + r() * 20) {
          const u = r()
          if (u < 0.4)
            p.line(
              [
                [x, y + 6],
                [x - 2, y - 38],
              ],
              10,
              { up: 0.95 },
            )
          else if (u < 0.65) p.line(arc(x, y - 4, 11, 0, PI * 2, 12), 8, { up: 0.95 })
          else if (u < 0.85) p.line(arc(x, y + 14, 16, 0.2, PI - 0.2, 10), 9, { up: 0.95 })
          else p.fill(arc(x, y - 26, 5, 0, PI * 2, 8), { up: 0.95 })
        }
      }
    } else {
      const marks = back ? 'PONTMAXTRPPP' : face === 'beard' ? 'HADRIANVSAVGVSTVS' : 'TICLAVDCAESARAVGPM'
      for (const g of [p.lie, p.skin]) {
        g.save()
        g.font = '700 34px Georgia, serif'
        g.textAlign = 'center'
        g.fillStyle = g === p.lie ? '#fff' : '#0003'
        for (let k = 0; k < marks.length; k++) {
          g.save()
          g.translate(c, c)
          g.rotate(-2.35 + (k / (marks.length - 1)) * 4.7)
          g.fillText(marks[k], 0, -133)
          g.restore()
        }
        g.restore()
      }
      if (back) {
        // A standing figure with a staff.
        p.fill(
          [
            [c - 24, 268],
            [c - 18, 170],
            [c - 26, 130],
            [c, 116],
            [c + 24, 132],
            [c + 20, 178],
            [c + 30, 268],
          ],
          { up: 0.85 },
        )
        p.fill(arc(c, 100, 16), { up: 0.9 })
        p.line(
          [
            [c + 58, 86],
            [c + 58, 270],
          ],
          7,
          { up: 0.8 },
        )
        p.line(
          [
            [c + 22, 142],
            [c + 58, 156],
          ],
          11,
          { up: 0.8 },
        )
        p.line(
          [
            [c - 22, 142],
            [c - 56, 178],
          ],
          11,
          { up: 0.8 },
        )
        p.line(
          [
            [c - 90, 276],
            [c + 90, 276],
          ],
          6,
          { up: 0.7 },
        )
      } else {
        const at = ([x, y]) => [c - 88 + x * 176, 92 + y * 196]
        p.fill(profile.map(at), { up: 0.62 })
        p.fill(arc(...at([0.42, 0.44]), 46, 0, PI * 2, 24, 60), { up: 0.35 })
        p.fill(arc(...at([0.45, 0.24]), 45, 0, PI * 2, 24, 28), { up: 0.4 })
        for (let k = 0; k < 9; k++)
          p.line(arc(...at([0.44, 0.3]), 22 + k * 7, PI + 0.3, PI * 2 - 0.4, 14, 14 + k * 5), 4, { up: -0.4 })
        p.line([at([0.6, 0.4]), at([0.69, 0.39])], 6, { up: -0.5 })
        p.line([at([0.62, 0.7]), at([0.71, 0.69])], 4, { up: -0.6 })
        if (face === 'beard')
          for (let k = 0; k < 26; k++) {
            const [x, y] = at([0.46 + r() * 0.23, 0.63 + r() * 0.2])
            p.line(arc(x, y, 7, 0, 4, 8), 4, { up: k % 2 ? 0.7 : -0.5 })
          }
        else for (const s of [-1, 1]) p.line([at([0.2, 0.36]), at([0.06, 0.44 + s * 0.06])], 6, { up: 0.6 })
      }
    }
    p.age(m.dark, metal === 'gold' ? 120 : 420, metal === 'gold' ? 16 : 34)
    if (face === 'emperor' && !back) {
      // One blow of a chisel: a groove that tapers at both ends, with the gold pushed up beside it.
      const blow = (wide, off) => {
        const side = (s) =>
          Array.from({ length: 13 }, (_, k) => {
            const f = s > 0 ? k / 12 : 1 - k / 12,
              w = off + s * wide * sin(f * PI) ** 0.6
            return [100 + 158 * f + w * 0.71, 134 + 158 * f - w * 0.71]
          })
        return [...side(1), ...side(-1)]
      }
      p.fill(blow(10, 2), { up: 0.7, tone: '#ffe9a055' })
      p.fill(blow(5.5, 0), { up: -0.9, tone: '#7d5211' })
      p.fill(blow(2, -1.5), { up: -1, tone: '#4d3008' })
    }
  })
}
function coinShape(seed) {
  const r = rand(seed),
    n = 40,
    rim = Array.from({ length: n }, () => 1 + (r() - 0.5) * 0.03)
  const lump = 0.035 * r(),
    turn = r() * 6
  const g = new T.CylinderGeometry(1, 1, 0.15, n, 1)
  const pos = g.attributes.position
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k),
      z = pos.getZ(k),
      d = hypot(x, z)
    if (d < 0.01) continue
    const a = Math.atan2(z, x),
      w = rim[((Math.round((a / PI / 2) * n) % n) + n) % n] * (1 + lump * sin(a * 2 + turn))
    pos.setX(k, x * w)
    pos.setZ(k, z * w)
  }
  g.computeVertexNormals()
  return g
}
function coins(q) {
  const root = new T.Group(),
    m = metals[q.metal],
    look = { metalness: m.metalness, roughness: m.roughness }
  const skins = [
    new T.MeshStandardMaterial({ color: m.colour, ...look }),
    clad(coinFace(q.face, q.metal, false), look),
    clad(coinFace(q.face, q.metal, true), look),
  ]
  const r = rand(q.count * 31),
    s = q.count === 1 ? 1 : q.small ? 0.26 : 0.36
  for (let k = 0; k < q.count; k++) {
    const c = new T.Mesh(coinShape(k + 3), skins)
    c.scale.setScalar(s)
    if (q.count === 1) c.rotation.set(1.15, PI / 2, 0)
    else {
      const a = k * 2.4,
        d = 0.24 * Math.sqrt(k) * (q.small ? 0.8 : 1)
      c.position.set(cos(a) * d, -0.2 + s * 0.17 * floor((q.count - k) / 3.4), sin(a) * d)
      c.rotation.set((r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6 + (r() < 0.4 ? PI : 0))
    }
    root.add(c)
  }
  return root
}

// ── Beads ──
function beads(q) {
  const r = rand(77),
    parts = [],
    tint = new T.Color()
  for (let k = 0; k < 46; k++) {
    const size = 0.1 + 0.055 * r()
    let g
    if (q.long) g = new T.CylinderGeometry(size * 0.8, size * 0.8, size * (1.4 + r() * 1.4), 12, 1, true)
    else g = new T.TorusGeometry(size * 0.62, size * 0.46, 9, 16)
    if (!q.long) g.scale(1, 1, 1 + r() * 0.8)
    const a = k * 2.4,
      d = 0.115 * Math.sqrt(k)
    g.rotateX(r() * 3)
    g.rotateY(r() * 6)
    g.translate(cos(a) * d, -0.3 + max(0, 0.34 - d * 0.5) * r(), sin(a) * d)
    tint.set(q.tints[floor(r() * q.tints.length)])
    const n = g.attributes.position.count,
      col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const w = 0.85 + 0.3 * (q.long ? 0.5 + 0.5 * sin(i * 2.6) : r())
      col.set([tint.r * w, tint.g * w, tint.b * w], i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3))
    g.deleteAttribute('uv')
    parts.push(g)
  }
  const root = new T.Group()
  root.add(
    new T.Mesh(
      mergeGeometries(parts),
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.32,
        clearcoat: 0.6,
        clearcoatRoughness: 0.3,
        side: T.DoubleSide,
      }),
    ),
  )
  parts.forEach((g) => g.dispose())
  return root
}

// ── Seals and the ring stone ──
const stamped = (round) =>
  sheet(512, 512, round ? '#cfc4ab' : '#d9d0ba', (p) => {
    const cut = (points, w) => p.line(points, w, { up: -0.95, tone: '#6a5c45aa' }),
      hollow = (points) => p.fill(points, { up: -0.75, tone: '#8b7c60aa' })
    if (round) {
      // A dragon between two gazelles leaping.
      cut(arc(256, 256, 226, 0, PI * 2, 60), 5)
      hollow([
        [196, 312],
        [204, 236],
        [238, 196],
        [276, 192],
        [306, 222],
        [312, 276],
        [296, 330],
        [276, 276],
        [240, 270],
        [226, 326],
      ])
      cut(
        [
          [276, 196],
          [292, 152],
          [330, 132],
          [352, 146],
        ],
        17,
      )
      cut(
        [
          [238, 198],
          [218, 150],
          [184, 134],
          [162, 150],
        ],
        17,
      )
      cut(
        [
          [310, 286],
          [342, 320],
          [330, 356],
        ],
        12,
      )
      cut(
        [
          [204, 286],
          [176, 330],
          [188, 362],
        ],
        12,
      )
      for (const s of [-1, 1]) {
        const at = ([x, y]) => [256 + s * x, y]
        hollow(
          [
            [112, 226],
            [146, 206],
            [182, 220],
            [186, 246],
            [150, 256],
            [118, 248],
          ].map(at),
        )
        cut(
          [
            [180, 224],
            [196, 194],
            [192, 176],
          ].map(at),
          13,
        )
        cut(
          [
            [190, 178],
            [176, 146],
            [186, 128],
          ].map(at),
          6,
        )
        cut(
          [
            [122, 248],
            [104, 292],
          ].map(at),
          8,
        )
        cut(
          [
            [136, 252],
            [134, 300],
          ].map(at),
          8,
        )
        cut(
          [
            [174, 250],
            [196, 286],
          ].map(at),
          8,
        )
        cut(
          [
            [164, 254],
            [176, 298],
          ].map(at),
          8,
        )
      }
    } else {
      cut(
        [
          [30, 30],
          [482, 30],
          [482, 482],
          [30, 482],
        ].concat([[30, 30]]),
        6,
      )
      // The one-horned beast and the stand before it.
      hollow([
        [92, 306],
        [104, 250],
        [168, 228],
        [252, 236],
        [296, 214],
        [318, 182],
        [352, 176],
        [390, 206],
        [384, 222],
        [344, 232],
        [326, 268],
        [322, 330],
        [276, 346],
        [170, 338],
        [112, 344],
      ])
      cut(
        [
          [336, 178],
          [348, 132],
          [326, 92],
        ],
        10,
      )
      cut(
        [
          [322, 182],
          [306, 160],
        ],
        9,
      )
      for (const [x, y] of [
        [112, 340],
        [142, 336],
        [282, 344],
        [306, 336],
      ])
        cut(
          [
            [x, y],
            [x - 6, y + 52],
            [x + 2, y + 104],
          ],
          13,
        )
      cut(
        [
          [94, 262],
          [70, 320],
          [74, 404],
        ],
        7,
      )
      for (let k = 0; k < 5; k++)
        cut(
          [
            [298 + k * 7, 232 + k * 5],
            [290 + k * 8, 300],
          ],
          4,
        )
      cut(
        [
          [414, 452],
          [414, 326],
        ],
        8,
      )
      cut(
        [
          [384, 326],
          [444, 326],
          [436, 292],
          [392, 292],
          [384, 326],
        ],
        6,
      )
      cut(
        [
          [392, 276],
          [436, 276],
          [428, 236],
          [400, 236],
          [392, 276],
        ],
        6,
      )
      // Signs along the top, copied in manner and not a reading.
      const y = 52
      cut(
        [
          [84, y],
          [84, y + 58],
        ],
        7,
      )
      cut(
        [
          [104, y],
          [104, y + 58],
        ],
        7,
      )
      cut(
        [
          [142, y + 58],
          [142, y + 12],
          [128, y + 28],
        ],
        7,
      )
      cut(
        [
          [142, y + 12],
          [156, y + 28],
        ],
        7,
      )
      cut(arc(200, y + 32, 22, 0, PI * 2, 20, 28), 7)
      cut(
        [
          [186, y + 32],
          [214, y + 32],
        ],
        6,
      )
      cut(
        [
          [244, y],
          [252, y + 56],
          [274, y + 56],
          [282, y],
        ],
        7,
      )
    }
    p.age(['#8a7c62', '#5e5340', '#f3ecd9'], 260, 24)
  })
function seal(q) {
  const root = new T.Group(),
    face = clad(stamped(q.round), { roughness: 0.55, bumpScale: 9 }),
    plain = new T.MeshStandardMaterial({ color: q.round ? '#bfb296' : '#cbc1a8', roughness: 0.7 })
  if (q.round) {
    const g = new T.CylinderGeometry(0.98, 0.94, 0.26, 48)
    const disc = new T.Mesh(g, [plain, face, plain])
    disc.rotation.y = PI / 2
    root.add(disc)
    const back = new T.Mesh(new T.SphereGeometry(0.8, 28, 12, 0, PI * 2, 0, PI / 2), plain)
    back.scale.y = 0.42
    back.rotation.x = PI
    back.position.y = -0.12
    root.add(back)
  } else {
    root.add(new T.Mesh(new T.BoxGeometry(1.72, 0.34, 1.72), [plain, plain, face, plain, plain, plain]))
    const boss = new T.Mesh(new T.SphereGeometry(0.44, 20, 12, 0, PI * 2, 0, PI / 2), plain)
    boss.scale.y = 0.7
    boss.rotation.x = PI
    boss.position.y = -0.16
    root.add(boss)
  }
  const tilt = new T.Group()
  root.rotation.x = 1.0
  tilt.add(root)
  return tilt
}
function gem() {
  const cutHead = sheet(384, 384, '#8a4a1e', (p) => {
    const at = ([x, y]) => [86 + x * 212, 74 + y * 232]
    p.fill(profile.map(at), { up: -0.8, tone: '#5a2a0fcc' })
    for (let k = 0; k < 8; k++)
      p.line(arc(...at([0.44, 0.3]), 18 + k * 7, PI + 0.3, PI * 2 - 0.4, 14, 12 + k * 5), 4, {
        up: 0.5,
        tone: '#a8602acc',
      })
    p.age(['#5b2a10', '#b9702f'], 90, 30)
  })
  const g = new T.SphereGeometry(1, 48, 24)
  g.scale(0.78, 0.24, 0.98)
  const pos = g.attributes.position,
    uv = g.attributes.uv
  for (let k = 0; k < pos.count; k++) {
    pos.setY(k, min(0.13, pos.getY(k)))
    uv.setXY(k, 0.5 + pos.getX(k) / 1.7, 0.5 - pos.getZ(k) / 2.1)
  }
  g.computeVertexNormals()
  const m = new T.Mesh(
    g,
    clad(cutHead, {
      roughness: 0.12,
      clearcoat: 1,
      sheen: 0.2,
      emissive: '#5c1d06',
      emissiveIntensity: 0.35,
    }),
  )
  m.rotation.x = 1.05
  const root = new T.Group()
  root.add(m)
  return root
}

// ── Pots, the bell and the bowls ──
// points: half-width and height, from the bottom of the outside round to the inside.
const turned = (points, n = 56) =>
  new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
function pot() {
  const rings = sheet(1024, 512, '#7f8480', (p) => {
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 13; k++) {
        const x = (k + (row % 2) * 0.5) * (1024 / 13) + 20,
          y = 150 + row * 110
        for (const r of [34, 20]) p.line(arc(x, y, r, 0, PI * 2, 26), 6, { up: -0.9, tone: '#3e423ecc' })
        p.fill(arc(x, y, 7, 0, PI * 2, 10), { up: -1, tone: '#2f332fcc' })
      }
    for (const y of [82, 98, 470, 486])
      p.line(
        [
          [0, y],
          [1024, y],
        ],
        6,
        { up: -0.9, tone: '#3e423ecc' },
      )
    p.age(['#4d524e', '#a7aca2', '#8b7d63'], 420, 34)
  })
  const skin = clad(rings, { roughness: 0.5, side: T.DoubleSide })
  const root = new T.Group()
  root.add(
    new T.Mesh(
      turned([
        [0, -0.62],
        [0.46, -0.62],
        [0.74, -0.42],
        [0.86, -0.1],
        [0.8, 0.2],
        [0.62, 0.36],
        [0.56, 0.4],
        [0.5, 0.36],
        [0.62, 0.1],
        [0.5, -0.4],
        [0, -0.46],
      ]),
      skin,
    ),
  )
  const lid = new T.Mesh(
    turned([
      [0.68, 0],
      [0.7, 0.06],
      [0.52, 0.17],
      [0.2, 0.24],
      [0.12, 0.3],
      [0.17, 0.42],
      [0.1, 0.48],
      [0, 0.48],
    ]),
    skin,
  )
  lid.position.set(0.05, 0.4, 0)
  lid.rotation.z = -0.07
  root.add(lid)
  return root
}
function bell() {
  const scrolls = sheet(1024, 1024, '#5d6f58', (p) => {
    const cols = 6,
      rows = 3
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const x0 = (i / cols) * 1024 + 14,
          w = 1024 / cols - 28,
          y0 = [96, 372, 612][j],
          h = [250, 214, 176][j]
        const ridge = (pts, l = 7) => p.line(pts, l, { up: 0.9, tone: '#8fa27a99' })
        ridge([
          [x0, y0],
          [x0 + w, y0],
          [x0 + w, y0 + h],
          [x0, y0 + h],
          [x0, y0],
        ])
        for (const s of [0, 1]) {
          const cx = x0 + w / 2 + (s ? 14 : -14),
            cy = y0 + h * (s ? 0.71 : 0.29),
            r = min(w, h / 2) * 0.42
          ridge(
            Array.from({ length: 40 }, (_, k) => {
              const f = k / 39,
                a = s * PI + f * 2.4 * PI * 2
              return [cx + r * (1 - f) * cos(a), cy + r * (1 - f) * sin(a)]
            }),
            6,
          )
          p.fill(arc(cx, cy, 8), { up: 1 })
        }
      }
    for (const y of [70, 82, 830, 846, 960])
      p.line(
        [
          [0, y],
          [1024, y],
        ],
        7,
        { up: 0.8, tone: '#8fa27a99' },
      )
    p.age(['#2f4a3c', '#7fa488', '#3a3a26', '#a98f56'], 700, 46)
  })
  const skin = clad(scrolls, { metalness: 0.45, roughness: 0.58, bumpScale: 10, side: T.DoubleSide })
  const g = turned(
    [
      [0.5, -0.98],
      [0.52, -0.94],
      [0.44, -0.3],
      [0.36, 0.34],
      [0.27, 0.62],
      [0.13, 0.68],
      [0.12, 0.74],
      [0.24, 0.98],
      [0.21, 0.98],
      [0.08, 0.74],
      [0, 0.7],
    ],
    64,
  )
  g.scale(1, 1, 0.74)
  const root = new T.Group()
  root.add(new T.Mesh(g, skin))
  return root
}
// A dish or bowl whose inside picture is laid on from above.
function opened(points, inside, outside) {
  const root = new T.Group(),
    split = points.findIndex(([, , rim]) => rim)
  root.add(new T.Mesh(turned(points.slice(0, split + 1)), outside))
  const g = turned(points.slice(split)),
    pos = g.attributes.position,
    uv = g.attributes.uv,
    wide = points[split][0]
  for (let k = 0; k < pos.count; k++) uv.setXY(k, 0.5 + pos.getX(k) / wide / 2, 0.5 + pos.getZ(k) / wide / 2)
  root.add(new T.Mesh(g, inside))
  return root
}
function dish() {
  const rings = sheet(768, 768, '#20201f', (p) => {
    for (const [r0, n] of [
      [78, 5],
      [168, 7],
    ])
      for (let j = 0; j < n; j++) {
        const r = r0 + j * 8,
          m = floor(r * 0.7)
        for (let k = 0; k < m; k++) {
          const a = ((k + (j % 2) * 0.5) / m) * PI * 2
          p.line(
            [
              [384 + r * cos(a), 384 + r * sin(a)],
              [384 + (r + 4) * cos(a + 0.012), 384 + (r + 4) * sin(a + 0.012)],
            ],
            3.2,
            { up: -1, tone: '#6d675c' },
          )
        }
      }
    p.age(['#3d3a35', '#57504a', '#0c0c0c', '#6b5b45'], 260, 40)
  })
  const look = { roughness: 0.26, clearcoat: 0.55, clearcoatRoughness: 0.3, side: T.DoubleSide }
  const root = opened(
    [
      [0, -0.2],
      [0.72, -0.18],
      [0.94, 0.02],
      [1, 0.16],
      [0.93, 0.21, true],
      [0.9, 0.1],
      [0.84, -0.02],
      [0.68, -0.1],
      [0, -0.11],
    ],
    clad(rings, look),
    new T.MeshPhysicalMaterial({ color: '#2a2826', ...look }),
  )
  root.rotation.x = 0.35
  const hold = new T.Group()
  hold.add(root)
  return hold
}
function bowl() {
  const bird = sheet(768, 768, '#cdb98c', (p) => {
    const brown = '#6b3a1a',
      green = '#4f7a52'
    const paint = (pts, w, tone) => p.line(pts, w, { up: 0.12, tone })
    // Dipped patches at four places on the rim.
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * PI * 2 + PI / 4
      p.fill(arc(384 + 370 * cos(a), 384 + 370 * sin(a), 118, 0, PI * 2, 26), { tone: '#7a4a22dd' })
    }
    // A bird walking among leaves.
    const body = [
      [300, 430],
      [330, 370],
      [400, 350],
      [462, 372],
      [486, 410],
      [452, 446],
      [384, 462],
      [330, 456],
    ]
    p.fill(body, { tone: '#5f8a5caa' })
    paint([...body, body[0]], 7, brown)
    paint(
      [
        [466, 376],
        [492, 322],
        [530, 306],
        [544, 324],
        [508, 346],
        [488, 412],
      ],
      7,
      brown,
    )
    paint(
      [
        [544, 322],
        [576, 330],
      ],
      7,
      brown,
    )
    p.fill(arc(524, 322, 5), { tone: brown })
    paint(
      [
        [304, 428],
        [240, 392],
        [204, 402],
      ],
      8,
      brown,
    )
    paint(
      [
        [306, 438],
        [236, 428],
        [196, 446],
      ],
      8,
      brown,
    )
    paint(
      [
        [352, 388],
        [396, 396],
        [430, 420],
      ],
      6,
      brown,
    )
    paint(
      [
        [350, 408],
        [386, 416],
        [412, 436],
      ],
      6,
      brown,
    )
    paint(
      [
        [384, 462],
        [376, 516],
        [352, 528],
      ],
      6,
      brown,
    )
    paint(
      [
        [420, 456],
        [424, 514],
        [448, 524],
      ],
      6,
      brown,
    )
    for (const [x, y, s] of [
      [250, 520, 1],
      [540, 480, -1],
      [410, 240, 1],
      [270, 290, -1],
    ]) {
      paint(
        [
          [x, y + 46],
          [x + 8 * s, y],
          [x + 34 * s, y - 40],
        ],
        6,
        green,
      )
      for (const k of [0, 1, 2])
        paint(arc(x + (14 + k * 7) * s, y + 14 - k * 22, 17, k, k + 3.4, 10), 6, green)
    }
    p.age(['#a58d5c', '#e6d6ad', '#7f6a42'], 300, 30)
  })
  const glaze = { roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25, side: T.DoubleSide }
  const root = opened(
    [
      [0, -0.42],
      [0.36, -0.42],
      [0.36, -0.34],
      [0.62, -0.18],
      [0.88, 0.14],
      [1, 0.34],
      [0.97, 0.36, true],
      [0.84, 0.14],
      [0.58, -0.13],
      [0.3, -0.26],
      [0, -0.28],
    ],
    clad(bird, glaze),
    new T.MeshPhysicalMaterial({ color: '#b9a275', ...glaze }),
  )
  root.rotation.x = 0.55
  const hold = new T.Group()
  hold.add(root)
  return hold
}

// ── The incense box, the thunder tooth and the board ──
function burner() {
  const side = sheet(512, 512, '#cbbd9c', (p) => {
    for (let k = 0; k < 7; k++)
      p.fill(
        [
          [k * 73 + 4, 66],
          [k * 73 + 70, 66],
          [k * 73 + 37, 122],
        ],
        { up: -0.9, tone: '#7d6e50cc' },
      )
    for (const y of [40, 56, 140, 158])
      p.line(
        [
          [0, y],
          [512, y],
        ],
        6,
        { up: -0.9, tone: '#7d6e50cc' },
      )
    for (const x0 of [0, 392])
      for (let k = -4; k < 9; k++)
        for (const s of [1, -1]) {
          p.lie.save()
          p.skin.save()
          for (const g of [p.lie, p.skin]) {
            g.beginPath()
            g.rect(x0, 330, 120, 182)
            g.clip()
          }
          p.line(
            [
              [x0 + k * 26, s > 0 ? 330 : 512],
              [x0 + k * 26 + 130, s > 0 ? 512 : 330],
            ],
            4,
            { up: -0.8, tone: '#7d6e50aa' },
          )
          p.lie.restore()
          p.skin.restore()
        }
    // The name of a scent in black paint.
    const ink = (pts) => p.line(pts, 11, { tone: '#1b1613dd' })
    ;(ink([
      [190, 200],
      [190, 290],
    ]),
      ink([
        [190, 244],
        [226, 244],
        [226, 290],
      ]))
    ;(ink([
      [262, 200],
      [262, 290],
    ]),
      ink([
        [262, 200],
        [286, 214],
      ]))
    ink([
      [320, 290],
      [320, 200],
      [350, 224],
      [322, 246],
      [350, 268],
      [320, 290],
    ])
    p.age(['#8f8161', '#e9dfc4', '#5a4a34'], 320, 30)
  })
  const skin = clad(side, { roughness: 0.85 }),
    soot = new T.MeshStandardMaterial({ color: '#17120e', roughness: 0.95 }),
    plain = new T.MeshStandardMaterial({ color: '#bdae8c', roughness: 0.88 })
  const root = new T.Group()
  const box = (w, h, d, x, y, z, m) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    b.position.set(x, y, z)
    root.add(b)
  }
  // Four walls with the picture right round, then the feet and the bars between.
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2
    const g = new T.PlaneGeometry(1.4, 1.4)
    const s = new T.Mesh(g, skin)
    s.position.set(sin(a) * 0.701, 0, cos(a) * 0.701)
    s.rotation.y = a
    const hole = new T.Mesh(new T.PlaneGeometry(0.72, 0.3), soot)
    hole.position.set(sin(a) * 0.703, -0.5, cos(a) * 0.703)
    hole.rotation.y = a
    root.add(s, hole)
  }
  box(1.4, 0.06, 1.4, 0, -0.7, 0, plain)
  for (const [w, d, x, z] of [
    [1.4, 0.16, 0, 0.62],
    [1.4, 0.16, 0, -0.62],
    [0.16, 1.08, 0.62, 0],
    [0.16, 1.08, -0.62, 0],
  ])
    box(w, 0.06, d, x, 0.7, z, plain)
  const well = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), soot)
  well.rotation.x = -PI / 2
  well.position.y = 0.52
  root.add(well)
  return root
}
function adze() {
  const g = new T.BoxGeometry(0.86, 0.3, 1.9, 12, 6, 24)
  const pos = g.attributes.position
  for (let k = 0; k < pos.count; k++) {
    let x = pos.getX(k),
      y = pos.getY(k),
      z = pos.getZ(k)
    const f = (z + 0.95) / 1.9
    x *= 0.74 + 0.26 * f
    // One bevel only, as an adze has.
    const edge = max(0, (f - 0.72) / 0.28)
    if (y < 0) y *= 1 - edge
    y = y * (0.86 + 0.24 * sin(f * PI)) + 0.02 * sin(x * 5)
    const corner = max(0, Math.abs(x) - 0.36) * 0.4
    y -= Math.sign(y) * corner
    pos.setXYZ(k, x, y, z + (f > 0.98 ? 0.03 * cos(x * 4) : 0))
  }
  g.computeVertexNormals()
  const veins = sheet(256, 256, '#c08a44', (p) => {
    const r = rand(4)
    for (let k = 0; k < 12; k++) {
      const y = r() * 256
      p.line(
        Array.from({ length: 12 }, (_, i) => [i * 24, y + 14 * sin(i * 0.7 + k)]),
        3 + r() * 10,
        { tone: ['#e7c07c66', '#8a4f2066', '#f4dfae55'][k % 3] },
      )
    }
    p.age(['#e9cf98', '#9a5e2a'], 60, 40)
  })
  const m = new T.Mesh(
    g,
    clad(veins, { roughness: 0.14, clearcoat: 1, bumpScale: 0, emissive: '#7a3c0c', emissiveIntensity: 0.4 }),
  )
  m.rotation.x = 0.7
  const root = new T.Group()
  root.add(m)
  return root
}
function tablet() {
  const r = rand(258)
  const words = sheet(1024, 420, '#7a5b3a', (p) => {
    for (let k = 0; k < 46; k++) {
      const y = r() * 420
      p.line(
        Array.from({ length: 9 }, (_, i) => [i * 128, y + 7 * sin(i * 0.9 + k)]),
        1.5 + r() * 4,
        { up: r() < 0.5 ? -0.3 : 0.15, tone: r() < 0.6 ? '#4a331d55' : '#a5845555' },
      )
    }
    // Seven lines cut in the letters of Palmyra. The shapes follow the script. They are not a reading.
    for (let row = 0; row < 7; row++) {
      const y = 48 + row * 50
      for (let x = 962; x > (row === 6 ? 520 : 70); x -= 25 + r() * 13) {
        const u = floor(r() * 7),
          c = (pts) => p.line(pts, 4.6, { up: -1, tone: '#25170b' })
        if (u === 0)
          (c([
            [x, y],
            [x - 5, y + 26],
          ]),
            c([
              [x, y + 3],
              [x - 16, y],
            ]))
        else if (u === 1)
          (c(arc(x - 6, y + 9, 8, 0, 5, 9)),
            c([
              [x, y + 14],
              [x - 5, y + 30],
            ]))
        else if (u === 2)
          (c([
            [x, y],
            [x - 7, y + 12],
            [x, y + 26],
          ]),
            c([
              [x - 15, y + 2],
              [x - 7, y + 13],
            ]))
        else if (u === 3)
          c([
            [x, y + 26],
            [x - 17, y + 26],
            [x - 17, y + 4],
          ])
        else if (u === 4)
          c([
            [x - 2, y],
            [x - 5, y + 25],
            [x - 16, y + 27],
          ])
        else if (u === 5) c(arc(x - 8, y + 14, 11, 2, 6.8, 11))
        else
          c([
            [x, y + 2],
            [x - 13, y + 2],
            [x - 13, y + 27],
          ])
        if (r() < 0.14) x -= 20
      }
    }
    p.age(['#3c2814', '#a68350', '#5b4327'], 240, 36)
  })
  const wood = new T.MeshStandardMaterial({ color: '#5e4429', roughness: 0.9 })
  const g = new T.BoxGeometry(2, 0.12, 0.82, 24, 1, 8),
    pos = g.attributes.position
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k),
      z = pos.getZ(k)
    pos.setY(k, pos.getY(k) + 0.05 * x * x * 0.5)
    if (Math.abs(x) > 0.99) pos.setX(k, x + 0.012 * sin(z * 17))
    if (Math.abs(z) > 0.4) pos.setZ(k, z + 0.008 * sin(x * 9) + 0.006 * sin(x * 31))
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, [wood, wood, clad(words, { roughness: 0.82 }), wood, wood, wood])
  m.rotation.x = 0.95
  const root = new T.Group()
  root.add(m)
  return root
}

const makers = { coin: coins, beads, seal, gem, pot, bell, dish, bowl, burner, adze, tablet }
// The model of one, about two units across and standing about its own middle.
export function relicModel(key) {
  const q = relics[key]
  const root = makers[q.shape](q)
  root.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true
  })
  return root
}

// A small picture for lists, taken once from the model.
const taken = new Map()
export function relicPicture(key) {
  if (taken.has(key)) return taken.get(key)
  if (typeof document === 'undefined') return ''
  let url = ''
  try {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setSize(208, 200, false)
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(24, 1.04, 0.1, 30),
      root = relicModel(key)
    scene.add(root, new T.HemisphereLight('#fff6e4', '#8a7a62', 2.4))
    for (const [c, p, x, y, z] of [
      ['#fff1da', 3.4, -2, 4, 3],
      ['#dce8ff', 1.4, 3, 2, -2],
      ['#ffe9c8', 1.2, 1, 1, 4],
    ]) {
      const l = new T.DirectionalLight(c, p)
      l.position.set(x, y, z)
      scene.add(l)
    }
    const reach = new T.Box3().setFromObject(root).getBoundingSphere(new T.Sphere())
    root.rotation.y = 0.35
    cam.position.set(0, reach.radius * 1.5, reach.radius * 4.5)
    cam.lookAt(reach.center)
    renderer.render(scene, cam)
    url = renderer.domElement.toDataURL('image/png')
    clearModel(root)
    renderer.dispose()
    renderer.forceContextLoss()
  } catch {
    url = ''
  }
  taken.set(key, url)
  return url
}
export function clearModel(root) {
  root.traverse((m) => {
    if (!m.isMesh) return
    m.geometry.dispose()
    for (const mat of [m.material].flat()) {
      mat.map?.dispose()
      mat.bumpMap?.dispose()
      mat.dispose()
    }
  })
}
