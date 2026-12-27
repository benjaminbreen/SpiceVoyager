import { household } from './neighbours.js'
import { foreign } from './gazetteer.js'
import { acrossTable, closeup, talking, talkView } from './studio.js'
import { buyerActs } from './haggle.js'
import { syncCargo, contact } from './cargo.js'
import { bracePose } from './contact.js'
import { drawContacts } from './contactArt.js'
import * as T from 'three'
import {
  group,
  surface,
  handheld,
  mesh,
  box,
  oval,
  rod,
  cyl,
  ring,
  path,
  lathe,
  cloth,
  wood,
  cream,
  dark,
  brass,
  gold,
  bake,
  V,
} from './mesh.js'
import { rng, TAU, clamp } from './world.js'
import { citizen } from './citizen.js'
import { reef } from './reef.js'
const { cos, sin, PI } = Math
const cedar = '#7f4a30',
  bone = '#ffda8c'
const flask = [
  [0, 0],
  [0.128, 0],
  [0.15, 0.024],
  [0.163, 0.11],
  [0.166, 0.27],
  [0.152, 0.345],
  [0.108, 0.405],
  [0.07, 0.45],
  [0.064, 0.53],
  [0.084, 0.55],
  [0.084, 0.574],
  [0.058, 0.578],
]
// A leaf folded along its rib, hanging from its stalk.
function leaf(g, color, x, y, z, long, wide, turn = 0, swing = 0) {
  const o = cloth(
    g,
    color,
    [
      [0, 0, 0],
      [-wide, -long * 0.38, 0.02],
      [0, -long * 0.42, -0.012],
      [wide, -long * 0.38, 0.02],
      [0, -long, 0.03],
    ],
    [[0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]],
  )
  o.position.set(x, y, z)
  o.rotation.set(0, swing, turn, 'YXZ')
}
function bottle(g, x, y, z, s, color) {
  const b = group(g, x, y, z)
  b.scale.setScalar(s)
  lathe(b, surface('glaze', color), 0, 0, 0, flask, handheld ? 9 : 14)
  cyl(b, wood, 0, 0.592, 0, 0.056, 0.05, 0.07, 8)
  for (const [h, r] of [
    [0.05, 0.156],
    [0.325, 0.164],
  ])
    cyl(b, bone, 0, h, 0, r, r, 0.014, handheld ? 9 : 14)
  box(b, cream, 0, 0.182, 0.164, 0.115, 0.116, 0.017)
  box(b, cedar, 0, 0.182, 0.182, 0.065, 0.058, 0.013).rotation.z = 0.786
}
function bench(g, x, z, w, h, d) {
  for (let a of [-1, 1])
    for (let b of [-1, 1]) {
      let u = x + a * (w / 2 - 0.11),
        v = z + b * (d / 2 - 0.11)
      cyl(g, wood, u, h / 2, v, 0.067, 0.046, h, 7)
      for (let y of [0.08, h - 0.18]) cyl(g, cedar, u, y, v, 0.081, 0.092, 0.09, 7)
    }
  box(g, '#452421', x, h - 0.142, z, w - 0.08, 0.152, d - 0.08)
  box(g, surface('teak', '#e3bca4', 1, 0.48), x, h - 0.053, z, w, 0.103, d)
  box(g, '#db8350', x, h - 0.05, z, w + 0.011, 0.019, d + 0.015)
}
function rug(g, x, y, z, w, d, ink, accent) {
  let m = group(g, x, y, z)
  m.scale.set(w, 1, d)
  for (let j = 0; j < 5; j++)
    box(m, [ink, bone, accent, bone, ink][j], 0, 0.002 * j, 0, 1 - 0.037 * j, 0.009, 1 - 0.037 * j)
  box(
    m,
    surface(y > 0.5 || x > 0 ? 'madder' : 'ajrak', '#fff4d8', w / 2.18, d / 2.18),
    0,
    0.014,
    0,
    0.832,
    0.006,
    0.832,
  )
  for (let a of [-1, 1])
    for (let i = 0; i < 42; i++)
      box(m, i % 3 ? bone : accent, (i - 20.5) / 42, 0.002, a * 0.515, 0.008, 0.005, 0.07)
}
function window(g, x, w, port) {
  let h = group(g, x, 0, -4.04)
  for (let side of [-1, 1]) {
    box(h, wood, side * w * 0.5, 2.27, 0, 0.127, 2.57, 0.27)
    box(h, cedar, 0, 2.27 + side * 1.22, 0, w + 0.28, 0.141, 0.35)
  }
  for (let a = -4; a <= 4; a++) box(h, wood, (a * w) / 10, 2.28, 0.013, 0.034, 2.39, 0.084)
  for (let j = -2; j <= 2; j++) box(h, wood, 0, 2.28 + j * 0.414, 0.02, w, 0.048, 0.084)
  for (let i = -4; i <= 4; i++)
    for (let j of [-2, 2]) {
      box(
        h,
        port === 1 ? '#aa5528' : wood,
        (i * w) / 10,
        2.28 + j * 0.41,
        0.089,
        0.183,
        0.183,
        0.05,
      ).rotation.z = 0.78
    }
  for (let j of [0, 1]) box(h, wood, 0, j ? 4.11 : 0.503, 0, w, j ? 1.26 : 1, 0.24)
}
// What the lattice looks out on: the town in full sun, painted once for each port
// and a little soft, as it is when the eye is on the room.
const outlooks = new Map()
function outlook(port) {
  if (!outlooks.has(port)) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d'),
      R = rng(port * 71 + 5),
      dry = [2, 5, 6].includes(port),
      flat = [2, 3, 5, 6, 7].includes(port)
    const [roof, wall] =
      port >= 3
        ? foreign(port).palette
        : [
            ['#bd8c4d', '#efe0c0'],
            ['#b8492c', '#f6ead2'],
            ['#c9a06c', '#dfba8c'],
          ][port]
    c.width = handheld ? 512 : 1024
    c.height = c.width / 2
    g.scale(c.width / 1024, c.width / 1024)
    const wash = (y, h, from, to) => {
      const paint = g.createLinearGradient(0, y, 0, y + h)
      paint.addColorStop(0, from)
      paint.addColorStop(1, to)
      g.fillStyle = paint
      g.fillRect(0, y, 1024, h)
    }
    const dab = (x, y, r, color, squash = 1, turn = 0) => {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, r, r * squash, turn, 0, 7)
      g.fill()
    }
    wash(0, 330, dry ? '#83b9d8' : '#69b1dc', dry ? '#f3e6c8' : '#dcefe6')
    for (let k = 0; k < 46; k++) {
      const x = R() * 1024
      dab(x, 170 + 50 * sin(x * 0.011) + R() * 46, 16 + R() * 30, 'rgba(255,255,255,.17)', 0.7)
    }
    for (let x = 0; x < 1024; x += 8)
      dab(x, 326 - 13 * sin(x * 0.009) - 8 * sin(x * 0.023), 26, dry ? '#d3b99a' : '#a5c8bb')
    wash(326, 186, '#f2dcae', '#dbb87f')
    const house = (x, y, w, h) => {
      g.fillStyle = 'rgba(108,74,50,.3)'
      g.fillRect(x + 8, y - 2, w + h * 0.3, 11)
      g.fillStyle = new T.Color(wall).lerp(new T.Color('#fffaf0'), 0.25 + 0.4 * R()).getStyle()
      g.fillRect(x, y - h, w, h)
      g.fillStyle = 'rgba(120,84,66,.27)'
      g.fillRect(x + w * 0.76, y - h, w * 0.24, h)
      g.fillRect(x, y - 7, w, 7)
      g.fillStyle = roof
      if (flat) g.fillRect(x - 3, y - h - 5, w + 6, 7)
      else {
        g.beginPath()
        for (const [u, v] of [
          [-9, 3],
          [w * 0.16, -h * 0.42],
          [w * 0.84, -h * 0.42],
          [w + 9, 3],
        ])
          g.lineTo(x + u, y - h + v)
        g.fill()
        g.strokeStyle = 'rgba(70,30,20,.2)'
        for (let k = 1; k < 5; k++) {
          g.beginPath()
          g.moveTo(x + w * 0.036 * k - 9, y - h + 3 - h * 0.09 * k)
          g.lineTo(x + w + 9 - w * 0.036 * k, y - h + 3 - h * 0.09 * k)
          g.stroke()
        }
      }
      for (let u = 13; u < w - 16; u += 27) {
        g.fillStyle = '#5b3f35'
        const door = u > w * 0.4 && u < w * 0.4 + 27
        g.fillRect(x + u, y - h * (door ? 0.55 : 0.72), 11, h * (door ? 0.55 : 0.3))
        g.fillStyle = 'rgba(255,250,232,.7)'
        if (!door) g.fillRect(x + u - 2, y - h * 0.42, 15, 3)
      }
    }
    const tree = (x, y, h) => {
      g.fillStyle = '#7d5c43'
      g.fillRect(x - 4, y - h * 0.7, 8, h * 0.7)
      dab(x + 12, y, h * 0.42, 'rgba(92,66,40,.27)', 0.16)
      for (let k = 0; k < 330; k++) {
        const f = k / 330,
          a = R() * 7,
          r = Math.sqrt(R()) * h * 0.4
        const tone = ['#3f6b3c', '#578447', '#7da552', '#aec76a'][Math.floor(f * 3.99)]
        dab(x + r * cos(a) - f * 6, y - h * 0.72 + r * 0.66 * sin(a) - f * h * 0.13, 5.5, tone, 0.5, R() * 3)
      }
    }
    const palm = (x, y, h) => {
      const top = [x + h * 0.13, y - h]
      g.strokeStyle = '#8d6c50'
      g.lineWidth = 6
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x, y - h * 0.6, ...top)
      g.stroke()
      g.lineWidth = 2.4
      for (let k = 0; k < 15; k++) {
        const a = (k * 2.4) % (PI * 2),
          reach = h * (0.36 + 0.1 * R())
        g.strokeStyle = ['#4c7a3e', '#6d9a48', '#9dbb5a'][k % 3]
        for (let t = 0.08; t < 1; t += 0.055) {
          const px = top[0] + reach * t * cos(a),
            py = top[1] + reach * (0.36 * t * sin(a) + 0.62 * t * t - 0.16 * t)
          g.beginPath()
          g.moveTo(px, py)
          g.lineTo(px + 5 * cos(a), py + reach * 0.21 * (1.05 - t))
          g.stroke()
        }
      }
    }
    for (let k = 0; k < 11; k++) house(k * 98 - 24 + R() * 22, 342, 66 + R() * 26, 40 + R() * 20)
    for (let k = 0; k < (dry ? 4 : 11); k++) (k % 3 ? palm : tree)(R() * 1024, 352, 96 + R() * 44)
    for (let k = 0; k < 6; k++) house(k * 190 - 60 + R() * 46, 382, 100 + R() * 34, 66 + R() * 26)
    for (const [x, h] of dry
      ? [[436, 150]]
      : [
          [405, 178],
          [640, 214],
          [250, 190],
          [830, 200],
        ])
      palm(x, 402, h)
    for (const x of dry ? [610] : [552, 330, 742, 120, 930]) tree(x, 408, 120 + R() * 26)
    g.fillStyle = 'rgba(255,248,226,.13)'
    g.fillRect(0, 0, 1024, 512)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    outlooks.set(port, new T.MeshBasicMaterial({ map }))
  }
  const m = new T.Mesh(new T.PlaneGeometry(10, 5), outlooks.get(port))
  m.position.set(0, 1.6, -6.6)
  return m
}
function interior(s) {
  // The older ports' rooms are furnished by port and door, the newer ones by the resident's trade.
  const artisan = s.port >= 3 ? household(s) : null,
    style = artisan?.kind,
    jewels = /goldsmith|jewel/.test(household(s).craft)
  const p = !artisan
      ? s.port
      : style === 'cloth' || style === 'loom'
        ? 2
        : style === 'drugs' || style === 'metal' || style === 'beads' || style === 'books'
          ? 1
          : 0,
    id = s.room.id,
    side = s.room.side,
    R = rng(s.seed + s.port * 92 + id * 937)
  const scene = new T.Scene(),
    g = group(scene)
  scene.background = new T.Color('#b5d9e4')
  const ink = artisan
    ? foreign(s.port).palette[2]
    : [
        ['#125060', '#254960', '#442858', '#185552', '#642a34', '#5b3331'],
        ['#873333', '#256351', '#702c48', '#383560', '#472237'],
        ['#272e54', '#7a2930', '#3f5c6f'],
      ][p][id]
  const accent = artisan
    ? ['#cb542c', '#e99442', '#803638', '#bb7334', '#42597a'][id - 2]
    : [
        ['#ce5830', '#cc8043', '#c69234', '#e6876a', '#c08b46', '#71a58f'],
        ['#397775', '#ba712c', '#417383', '#ba493b', '#b09460'],
        ['#ab3227', '#242951', '#d0542e'],
      ][p][id]
  const writing = artisan ? style === 'books' : (p === 0 && id === 4) || (p === 1 && [2, 4].includes(id))
  const pilot = artisan ? style === 'rope' : (p === 0 && [1, 5].includes(id)) || (p === 2 && id === 2)
  const dye = artisan ? style === 'cloth' : p === 2 && id === 0

  scene.add(outlook(s.port))
  box(g, '#371e20', 0, -0.172, 0, 10.8, 0.32, 8.84)
  // Boards, square tiles, or stone flags.
  if (p === 2) box(g, surface('masonry', '#b3a698', 3, 2.45), 0, -0.024, 0, 10.8, 0.054, 8.8)
  else
    for (let j = 0; j < 20; j++) {
      for (let i = 0; i < (p === 1 ? 23 : 3); i++) {
        const dx = p === 1 ? 0.46 : 3.6
        box(
          g,
          p === 0
            ? surface(
                'teak',
                ['#d5b59c', '#f4cfb6', '#ddc7b6'][Math.floor(R() * 3)],
                i === 1 ? -0.94 : 0.79 + 0.09 * i,
                0.153,
                '',
                ((j + i * 2) % 6) / 6 + 0.006,
              )
            : surface(
                'plaster',
                ['#a4644c', '#bb7e60', '#97583f'][Math.floor(R() * 3)],
                0.57,
                0.28,
                '',
                j * 0.17,
              ),
          (i - (p === 1 ? 11 : 1)) * dx,
          -0.024,
          (j - 9.5) * 0.44,
          dx - 0.016,
          0.054,
          0.428,
        )
      }
    }
  for (let z of [-4, -2, 0, 2, 4]) {
    box(g, dark, 0, 4.53, z, 10.68, 0.22, 0.24)
    for (let a of [-1, 1]) {
      box(g, wood, a * 5.12, 2.19, z, 0.25, 4.54, 0.26)
      rod(g, wood, [a * 5.1, 3.16, z], [a * 3.82, 4.48, z], 0.102)
    }
  }
  for (let a of [-1, 1]) {
    box(g, surface('plaster', p === 1 ? '#fffbff' : '#e5d6c8', 1.5, 1.1), a * 5.3, 2.27, 0, 0.24, 4.71, 8.45)
    box(
      g,
      surface('plaster', p === 1 ? '#fffbff' : '#e5d6c8', 1.5, 1.1),
      3.57 * a,
      2.27,
      -4.12,
      3.51,
      4.75,
      0.21,
    )
    for (let y of [0.23, 1.06, 3.76, 4.25]) {
      box(g, wood, a * 5.19, y, 0, 0.16, 0.104, 8.4)
      box(g, wood, 3.57 * a, y, -3.96, 3.52, 0.128, 0.18)
    }
    for (let k = 0; k < 13; k++)
      box(g, k % 2 ? ink : accent, a * (1.98 + k * 0.25), 0.69, -3.966, 0.17, 0.17, 0.1).rotation.z = 0.785
  }
  window(g, 0, 3.66, p)
  for (let a of [-1, 1]) {
    let u = a * 1.78
    for (let j = 0; j < 7; j++) {
      let x = u - a * j * 0.116
      box(
        g,
        surface(j % 2 ? 'ajrak' : 'madder', '#fffaf0', 0.14, 1.65, '', j * 0.14),
        x,
        3.1 + j * 0.112,
        -3.79 + 0.072 * sin(j),
        0.145,
        2.95 - j * 0.23,
        0.14,
      ).rotation.z = a * 0.089
      box(g, bone, x + 0.114 * a, 1.81 + j * 0.23, -3.708, 0.16, 0.055, 0.061)
    }
  }
  for (let j = 0; j < 5; j++) {
    let q = group(g, (j - 2) * 0.48, 1.08, -3.78)
    bottle(q, 0, 0, 0, 0.49 + 0.38 * R(), j % 2 ? '#286563' : '#9b3d27')
  }
  // Open-backed display cupboards, with a different trade on each coast.
  for (let a of [-1, 1]) {
    const h = group(g, a * 3.45, 0, -3.55)
    for (let j of [-1, 1]) box(h, wood, j * 1.22, 1.56, 0, 0.09, 3.12, 0.59)
    for (let j = 0; j < 5; j++) {
      const y = 0.47 + j * 0.642
      box(h, surface('teak', '#e6c3a9', 1, 0.23), 0, y, 0, 2.55, 0.085, 0.65)
      box(h, bone, 0, y, 0.33, 2.54, 0.017, 0.032)
      if (j === 4) break
      if (writing) {
        for (let j = 0; j < 13; j++) {
          let x = (j - 6) * 0.178,
            bh = R() * 0.23 + 0.301
          box(h, [ink, accent, '#48322a', cedar][j % 4], x, y + 0.045 + bh / 2, 0.038, 0.164, bh, 0.39)
          for (let v of [0.112, bh - 0.028]) box(h, bone, x, y + v, 0.237, 0.15, 0.017, 0.014)
        }
      } else if (style === 'beads' || style === 'metal') {
        for (let l = -2; l <= 2; l++) {
          const x = l * 0.465
          if (style === 'metal') {
            for (let m = 0; m < 3; m++)
              cyl(h, m % 2 ? '#75827c' : '#b0b6b2', x, y + 0.118 + m * 0.14, 0, 0.135, 0.19, 0.14, 7)
          } else {
            box(h, cedar, x, y + 0.098, 0, 0.421, 0.11, 0.46)
            const thread = [ink, bone, accent, '#78c4bf', '#bb6239'][(j + l + 2) % 5]
            for (let k = 0; k < 13; k++) {
              const angle = (k * TAU) / 13
              oval(
                h,
                k % 4 ? thread : cream,
                x + 0.135 * sin(angle),
                y + 0.361 + 0.166 * cos(angle),
                0.156,
                0.036,
                0.043,
                0.036,
                true,
              )
            }
          }
        }
      } else if (jewels) {
        // Locked caskets, gold cups and trays of pearls.
        for (let l = -2; l <= 2; l++) {
          const x = l * 0.48
          if ((l + j + 4) % 3 === 0) {
            box(h, cedar, x, y + 0.16, 0, 0.38, 0.22, 0.34)
            const lid = cyl(h, cedar, x, y + 0.27, 0, 0.17, 0.17, 0.38, 14)
            lid.rotation.z = PI / 2
            for (const e of [-0.13, 0.13]) box(h, gold, x + e, y + 0.17, 0.172, 0.026, 0.23, 0.012)
            box(h, gold, x, y + 0.23, 0.176, 0.06, 0.07, 0.014)
          } else if ((l + j + 4) % 3 === 1) {
            cyl(h, gold, x, y + 0.058, 0, 0.04, 0.072, 0.03, 18)
            cyl(h, gold, x, y + 0.11, 0, 0.018, 0.026, 0.09, 12)
            oval(h, gold, x, y + 0.2, 0, 0.088, 0.066, 0.088)
            cyl(h, gold, x, y + 0.235, 0, 0.096, 0.086, 0.07, 22)
            ring(h, brass, x, y + 0.27, 0, 0.096, 0.007).rotation.x = PI / 2
          } else {
            const tray = group(h, x, y + 0.17, 0.02)
            tray.rotation.x = 0.62
            box(tray, wood, 0, 0, 0, 0.4, 0.04, 0.36)
            box(tray, ink, 0, 0.022, 0, 0.36, 0.012, 0.32)
            for (let k = 0; k < 20; k++)
              oval(tray, cream, ((k % 5) - 2) * 0.068, 0.045, (Math.floor(k / 5) - 1.5) * 0.072, 0.026)
          }
        }
      } else if (p === 1) {
        for (let l = -3; l < 4; l++)
          bottle(
            h,
            l * 0.324,
            y + 0.042,
            0,
            0.46 + R() * 0.49,
            [ink, '#10464b', '#f0c781', '#235673'][Math.floor(R() * 4)],
          )
      } else if (p === 2) {
        for (let l = -1; l <= 1; l++)
          for (let i = 0; i < 4; i++) {
            let x = l * 0.756 + R() * 0.06
            box(
              h,
              surface((j + i + l) % 2 ? 'madder' : 'ajrak', '#fff4ec', 0.5, 0.14, '', j * 0.22),
              x,
              y + 0.099 + i * 0.116,
              0,
              0.71,
              0.114,
              0.55,
            )
            box(h, cream, x + 0.22, y + 0.104 + i * 0.116, 0.277, 0.056, 0.101, 0.014)
          }
      } else
        for (let l = -1; l < 2; l++) {
          let x = 0.756 * l
          if ((l + j + id) % 3) {
            cyl(h, surface('cane', '#f6dcaf', 1, 0.35), x, y + 0.237, 0, 0.325, 0.242, 0.385, 12)
            for (let n = 0; n < 4; n++)
              cyl(h, wood, x, y + 0.107 + n * 0.1, 0, 0.264 + n * 0.022, 0.263 + n * 0.022, 0.027)
            for (let n = 0; n < 10; n++)
              oval(
                h,
                n % 3 ? '#edc18a' : '#98735b',
                x + R() * 0.34 - 0.17,
                y + 0.45 + R() * 0.066,
                R() * 0.33 - 0.17,
                0.103,
                0.037,
                0.132,
                true,
              )
          } else
            for (let k = 0; k < 5; k++)
              ring(h, '#d8a35c', x, y + 0.11 + k * 0.079, 0, 0.225, 0.047).rotation.x = Math.PI / 2
        }
    }
  }
  if (id % 3 === 2) {
    for (let v of [-1, 1])
      rug(g, 1.25 * v, 0.023, -0.12, 2.3, 3.03, v === 1 ? ink : accent, v === 1 ? accent : ink)
  } else if (id % 3 === 1) {
    for (let j = 0; j < 8; j++)
      cyl(
        g,
        [ink, bone, accent, ink][j % 4],
        0,
        0.013 + j * 0.005,
        0.13,
        1.84 - j * 0.17,
        1.84 - j * 0.17,
        0.008,
        12,
      )
    for (let j = 0; j < 12; j++) {
      let a = (j * TAU) / 12
      box(g, cream, 1.157 * sin(a), 0.055, 0.13 + 1.157 * cos(a), 0.215, 0.012, 0.215, a + 0.785)
    }
  } else rug(g, 0, 0.024, 0.13, 4.49, 3.28, ink, accent)
  const bed = group(g, side * 3.96, 0, 2.07)
  if (style === 'metal' || style === 'beads' || style === 'drugs') {
    bench(bed, 0, 0, 1.67, 0.76, 2.58)
    for (let k = 0; k < 3; k++) {
      const z = k * 0.76 - 0.76
      if (style === 'drugs') {
        cyl(bed, '#745752', 0, 1.04, z, 0.31, 0.19, 0.53, 12)
        cyl(bed, '#40282a', 0, 1.316, z, 0.245, 0.24, 0.01)
        rod(bed, wood, [0, 1.31, z], [side * 0.36, 1.83, z], 0.086)
      } else {
        for (let j = 0; j < 5; j++)
          box(bed, j % 2 ? wood : cedar, 0, 0.84, z + (j - 2) * 0.16, 1.32, 0.14, 0.021)
        for (let j = 0; j < 20; j++)
          oval(
            bed,
            style === 'metal' ? '#c1a891' : [accent, ink, cream, brass][(k + j) % 4],
            ((j % 5) - 2) * 0.23,
            0.892,
            z + Math.floor(j / 5) * 0.16 - 0.23,
            0.062,
          )
      }
    }
  } else if (style === 'loom') {
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) box(bed, wood, a * 0.88, 1.06, b * 1.25, 0.11, 2.1, 0.12)
      for (const y of [0.71, 2.04]) box(bed, cedar, 0, y, a * 1.25, 1.94, 0.12, 0.14)
      rod(bed, wood, [-0.96, 1, a * 1.19], [0.96, 1, a * 1.19], 0.12)
    }
    for (let j = -21; j <= 21; j++) {
      const x = j * 0.035
      rod(bed, j % 5 ? cream : accent, [x, 1.12, -1.16], [x, 1.12, 1.16], 0.011, 0.011, 4)
      rod(bed, bone, [x, 1.07, 0.25], [x, 1.66, 0.25], 0.01, 0.01, 4)
    }
    box(bed, wood, 0, 1.72, 0.25, 1.81, 0.12, 0.13)
    box(bed, surface('madder', cream), 0, 1.14, 0.85, 1.5, 0.03, 0.74)
  } else if (style === 'sugar' || style === 'coffee' || style === 'stores') {
    for (let j = -1; j < 2; j++) {
      cyl(bed, surface('cane', bone), 0, 0.43, j, 0.48, 0.38, 0.84, 12)
      for (let v = 0; v < 3; v++)
        ring(bed, wood, 0, 0.19 + 0.31 * v, j, 0.408 + 0.031 * v, 0.02).rotation.x = 1.57
      for (let v = 0; v < 42; v++)
        oval(
          bed,
          style === 'coffee' ? '#68341d' : v % 3 ? '#eecc80' : '#ab682d',
          0.33 * sin(v),
          0.84 + R() * 0.07,
          j + 0.29 * cos(v * 5),
          0.09,
          0.067,
          0.083,
          true,
        )
    }
  } else if (pilot) {
    bed.rotation.y = side * 0.11
    for (let k of [-1, 1]) box(bed, wood, 0, 0.36, k, 0.97, 0.72, 0.185)
    for (let a of [-1, 1]) {
      const edge = []
      for (let j = 0; j <= 18; j++) {
        let z = (j - 9) * 0.187
        edge.push([a * (0.08 + 0.58 * sin((j * Math.PI) / 18)), 0.85 + 0.23 * z * z, z])
        let [x, y] = edge[j]
        rod(bed, j % 2 ? wood : cedar, [0, 0.46 + 0.13 * z * z, z], [x, y, z], 0.104)
      }
      path(bed, brass, edge, 0.061)
    }
    rod(bed, wood, [0, 0.45, 0.14], [0, 2.81, 0.14], 0.052)
    cloth(
      bed,
      bone,
      [
        [0, 1.01, 1.49],
        [0, 2.86, 0.14],
        [-0.19, 1.19, -1.25],
      ],
      [[0, 1, 2]],
    )
    for (let j = 0; j < 5; j++) ring(bed, bone, 0, 0.78 + j * 0.081, -0.71, 0.256, 0.043).rotation.x = 1.57
  } else if (dye || writing) {
    bench(bed, 0, 0, 1.75, 0.721, 2.99)
    for (let j = 0; j < 3; j++) {
      if (writing) {
        for (let m = 0; m < 2 + j; m++) {
          const q = group(bed, 0.032 * m, 0.775 + m * 0.155, j - 0.98)
          q.rotation.y = R() * 0.3
          box(q, cream, 0, 0.044, 0, 1, 0.103, 0.74)
          for (let y of [-0.02, 0.108]) box(q, m % 2 ? ink : cedar, 0, y, 0, 1.09, 0.028, 0.77)
        }
      } else {
        cyl(bed, wood, 0, 1, j - 0.97, 0.49, 0.387, 0.56)
        cyl(bed, j === 1 ? accent : ink, 0, 1.29, j - 0.97, 0.413, 0.414, 0.025)
        rod(bed, bone, [0, 1.23, j - 0.99], [0.52, 1.89, j - 1.1], 0.032)
      }
    }
  } else {
    bench(bed, 0, 0, 1.91, 0.51, 2.99)
    box(bed, '#e7b87c', 0, 0.633, 0, 1.86, 0.249, 2.97)
    rug(bed, 0, 0.768, 0.37, 1.83, 2.19, accent, ink)
    for (let a of [-1, 1])
      oval(bed, surface('linen', a > 0 ? cream : bone), 0.44 * a, 0.83, -1.07, 0.53, 0.187, 0.358)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        cyl(bed, wood, a * 0.931, 0.48, b * 1.46, 0.071, 0.071, 0.96)
        oval(bed, brass, a * 0.931, 0.962, b * 1.46, 0.094)
      }
  }
  if (id === 0 && !p) {
    const rock = group(g, 0, 1.42, -3.07)
    oval(rock, '#634331', 0, 0, 0, 0.34, 0.282, 0.23, true)
    for (let j = -2; j <= 2; j++) ring(rock, bone, 0, j * 0.047, 0, 0.28, 0.029).rotation.x = Math.PI / 2
    rod(rock, wood, [0, 0, 0], [0, 2.82, 0], 0.04)
    for (let j = -1; j <= 1; j += 2)
      path(
        rock,
        cream,
        [
          [j * 0.27, 0, 0],
          [j * 0.28, 0.19, 0],
          [0, 0.52, 0],
        ],
        0.031,
      )
  }
  if (p === 2 && id === 1) {
    for (let j = -2; j <= 2; j++) {
      let block = group(g, j * 0.56, 1.32, -3.31)
      box(block, wood, 0, 0, 0, 0.5, 0.46, 0.16)
      for (let d = 0; d < 3; d++)
        box(
          block,
          [accent, bone, ink][d],
          0,
          0,
          0.1 + 0.018 * d,
          0.304 - 0.091 * d,
          0.304 - 0.091 * d,
          0.028,
        ).rotation.z = 0.785
    }
  }
  bench(g, -2.86, -1.85, 2.57, 0.89, 1.08)
  bench(g, 3.42, -1.97, 2.18, 0.922, 1.13)
  for (let j = 0; j < 4; j++) bottle(g, 4.1 - j * 0.38, 0.94, -2.27, 0.78 + j * 0.067, j % 2 ? accent : ink)
  for (let a of [-1, 1]) {
    let page = group(g, 3.23 + 0.221 * a, 1.019, -1.76)
    page.rotation.z = 0.22 * a
    box(page, wood, 0, -0.052, 0, 0.46, 0.093, 0.67)
    box(page, cream, 0, 0, 0, 0.434, 0.053, 0.634)
    for (let k = 0; k < 12; k++)
      box(page, k % 4 ? wood : accent, 0, 0.028, k * 0.046 - 0.248, 0.195 + 0.146 * R(), 0.006, 0.014)
  }
  const counter = group(scene)
  for (let i = 0; i < 3; i++) {
    let x = -3.65 + 0.72 * i
    if (artisan) {
      const z = -1.72
      if (style === 'cloth' || style === 'loom') {
        for (let j = 0; j < 3; j++)
          box(counter, surface(j === 1 ? 'ajrak' : 'madder', cream), x, 0.94 + j * 0.09, z, 0.66, 0.081, 0.65)
      } else if (style === 'beads') {
        for (let j = 0; j < 24; j++)
          oval(
            counter,
            [ink, bone, accent][(j + i) % 3],
            x + 0.26 * cos((j * TAU) / 24),
            0.945,
            z + 0.25 * sin((j * TAU) / 24),
            0.041,
          )
      } else if (style === 'books') {
        box(counter, wood, x, 0.938, z, 0.62, 0.071, 0.74)
        box(counter, cream, x, 0.982, z, 0.57, 0.018, 0.67)
        for (let j = 0; j < 7; j++)
          box(counter, ink, x, 1, z + 0.07 * j - 0.21, 0.29 + R() * 0.19, 0.008, 0.014)
      } else if (style === 'metal' || style === 'sugar') {
        for (let j = 0; j < 3; j++)
          cyl(counter, style === 'metal' ? '#b5a99d' : cream, x, 0.969 + 0.128 * j, z, 0.19, 0.23, 0.13, 8)
      } else if (style === 'drugs') bottle(counter, x, 0.9, z, 1.14, i === 1 ? ink : accent)
      else if (style === 'rope') {
        for (let k = 0; k < 6; k++) ring(counter, bone, x, 0.95 + k * 0.055, z, 0.24, 0.033).rotation.x = 1.57
      } else {
        cyl(counter, wood, x, 0.98, z, 0.32, 0.23, 0.15)
        for (let j = 0; j < 23; j++)
          oval(
            counter,
            style === 'coffee' ? '#664127' : i % 2 ? bone : cedar,
            x + 0.21 * sin(j),
            1.04 + R() * 0.08,
            z + 0.19 * cos(j * 4),
            0.064,
            0.05,
            0.069,
            true,
          )
      }
    } else if (!p) {
      oval(counter, '#8b6362', x, 0.941, -1.7, 0.34, 0.11, 0.24)
      oval(counter, '#ffdbbd', x, 1.006, -1.7, 0.318, 0.068, 0.22)
      oval(counter, cream, x, 1.103, -1.688, 0.102)
      oval(counter, '#dda988', x, 1.193, -1.96, 0.31, 0.29, 0.076).rotation.x = -0.37
    } else if (p === 1) {
      cyl(counter, gold, x, 1, -1.7, 0.093, 0.213, 0.19)
      oval(counter, '#913927', x, 1.302, -1.7, 0.2, 0.228, 0.2)
      for (let j = 0; j < 8; j++) ring(counter, gold, x, 1.313, -1.7, 0.208, 0.014).rotation.y = j * 0.394
      ring(counter, bone, x, 1.313, -1.7, 0.218, 0.019).rotation.x = Math.PI / 2
    } else rug(counter, x, 0.906, -1.79, 0.67, 0.73, i % 2 ? ink : accent, cream)
  }
  bake(counter)
  // Coast-specific implements overhead and on the side walls.
  for (let a of [-1, 1]) {
    let panel = group(g, a * 5.026, 2.38, 0.13)
    panel.rotation.y = (-a * Math.PI) / 2
    if (!p) {
      for (let l = -11; l <= 11; l++)
        for (let d of [-1, 1])
          rod(panel, '#d8ac72', [l * 0.116, -0.95, 0.04], [l * 0.116 + 0.58 * d, 0.95, 0.04], 0.014, 0.014, 4)
      for (let i = -6; i <= 6; i++) oval(panel, cream, i * 0.26, 0.99, 0.06, 0.077, 0.108, 0.087, true)
    } else if (p === 2) {
      panel.rotation.x = Math.PI / 2
      rug(panel, 0, 0, 0, 3, 2.24, accent, ink)
    } else {
      for (let j = -2; j <= 2; j++) {
        let q = group(panel, j * 0.51, 0.54, 0.06)
        const herb = ['#6f7d3a', '#8a8f4c', '#5d7044'][(j + 2) % 3]
        ring(q, bone, 0, 0.27, 0, 0.034, 0.016).rotation.x = PI / 2
        for (let i = 0; i < (handheld ? 8 : 22); i++) {
          const out = 0.4 * (R() - 0.5)
          leaf(
            q,
            i % 4 ? herb : '#a3a35c',
            0,
            0.4 - R() * 0.16,
            0.05 * R(),
            0.62 + R() * 0.4,
            0.034,
            out,
            3 * R(),
          )
        }
      }
    }
  }
  // A creeper has come in along the beam over the window.
  for (let i = 0; i < 9; i++) {
    const x = -4.2 + i * 1.05 + R() * 0.3,
      drop = 0.35 + R() * 0.55
    rod(g, '#5b5a2c', [x, 4.42, -3.72], [x + 0.04, 4.42 - drop, -3.7], 0.008, 0.006, 4)
    for (let j = 0; j < (handheld ? 5 : 11); j++)
      leaf(
        g,
        ['#4f6d33', '#6d8a3b', '#88a04a'][j % 3],
        x + 0.05 * sin(j * 2.4),
        4.42 - (drop * j) / 11,
        -3.68 + 0.03 * cos(j),
        0.15 + 0.07 * R(),
        0.055,
        (j % 2 ? 1 : -1) * (0.5 + 0.5 * R()),
        0.6 * (R() - 0.5),
      )
  }
  bake(g)
  const lamps = []
  const beams = []
  for (let j = 0; j < 8; j++) {
    const ray = mesh(
      scene,
      new T.PlaneGeometry(0.21 + R() * 0.32, 5.4),
      new T.MeshBasicMaterial({
        color: 0xffcf8e,
        transparent: true,
        opacity: 0.053,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
      -1.08 + j * 0.359,
      1.44,
      -1.77,
    )
    ray.rotation.x = -0.88
    ray.rotation.z = 0.15
    ray.castShadow = false
    beams.push(ray)
  }
  for (let x of [-3.01, 3.01]) {
    const l = group(scene, x, 3.08, 0.27)
    rod(l, wood, [0, 0.48, 0], [0, 1.41, 0], 0.014)
    for (let a of [-1, 1]) cyl(l, brass, 0, a * 0.28, 0, 0.205, 0.285, 0.126, 8)
    cyl(l, new T.MeshBasicMaterial({ color: 0xffd48b }), 0, 0, 0, 0.205, 0.215, 0.49, 8)
    for (let j = 0; j < 8; j++)
      rod(
        l,
        wood,
        [0.221 * sin(j * 0.785), -0.26, 0.221 * cos(j * 0.785)],
        [0.221 * sin(j * 0.785), 0.26, 0.221 * cos(j * 0.785)],
        0.014,
      )
    const light = new T.PointLight(0xff943f, 7, 6, 1.65)
    light.position.y = -0.44
    l.add(light)
    lamps.push(light)
  }
  const light = new T.DirectionalLight(0xffe6bf, 2.48)
  light.position.set(-3, 6, -7)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -8, right: 8, bottom: -7, top: 7, near: 0.1, far: 24 })
  light.shadow.mapSize.set(1024, 1024)
  light.shadow.radius = 2.15
  light.shadow.normalBias = 0.024
  light.shadow.bias = -0.0005
  scene.add(light, new T.HemisphereLight(0xd5edf9, 0xe5ac85, 1.37))
  const sun = new T.PointLight(0xdcefff, 24, 9, 1.8)
  sun.position.set(0, 3, -2.71)
  scene.add(sun)
  const glints = new T.BufferGeometry()
  glints.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 390 }, (_, i) => (i % 3 === 1 ? R() * 3.97 : R() * 6 - 3)),
      3,
    ),
  )
  const dust = new T.Points(
    glints,
    new T.PointsMaterial({ color: 0xffdb96, transparent: true, opacity: 0.66, size: 0.023 }),
  )
  scene.add(dust)
  const host = citizen(scene, artisan ?? s.port + '-' + id)
  host.actor.position.set(-2.64, 0.092, -2.65)
  const shade = contact(scene, 0.71)
  // The window is behind the host, so a lamp on the visitor's side lights the face.
  const near = new T.PointLight(0xffd9ae, 0, 5, 1.4)
  near.position.set(-3.5, 2.1, -0.9)
  scene.add(near)
  return {
    scene,
    host,
    draw(t, r, dialog, haggle) {
      counter.visible = !dialog
      near.intensity = dialog ? 5 : 2
      beams.forEach((b, i) => (b.material.opacity = 0.049 + sin(t * 1.22 + i * 0.64) * 0.024))
      dust.rotation.y = t * 0.047
      dust.position.y = sin(t * 0.54) * 0.24
      lamps.forEach((l, i) => (l.intensity = 9 + sin(t * 7 + i) + 0.45 * sin(t * 18 + i)))
      host.actor.rotation.y = Math.atan2(r.x + 2.64, r.z + 2.65)
      host.animate(t, 0, 0, false, 0, 0, false, {
        dialog,
        greet: !dialog && Math.hypot(r.x + 2.64, r.z + 2.65) < 3.1,
        act: haggle ? buyerActs(haggle) : null,
      })
      shade.position.set(r.x, 0.078, r.z)
    },
  }
}
export function drawInside(view, game, t, dt) {
  const s = game.s,
    r = s.room,
    d = game.dive,
    a = view.people[s.id],
    cam = view.cam
  let key = d ? 'reef' : s.seed + '-' + s.port + '-' + r.id
  view.rooms ??= new Map()
  if (!view.rooms.has(key)) {
    view.rooms.set(key, d ? reef() : interior(s))
    if (view.rooms.size > 4) {
      const old = view.rooms.keys().next().value
      const { scene } = view.rooms.get(old)
      scene.traverse((obj) => {
        if (obj.isLight) obj.shadow?.dispose()
        if (obj.geometry?.isBufferGeometry && obj.geometry.attributes.color) obj.geometry.dispose()
        if (obj.isPoints || obj.geometry?.type === 'PlaneGeometry') obj.geometry.dispose()
        if (obj.material && !obj.material.isMeshStandardMaterial) obj.material.dispose()
      })
      view.rooms.delete(old)
    }
  }
  const room = view.rooms.get(key)
  syncCargo(view, room.scene, game.street, s)
  room.scene.add(a.actor)
  a.actor.visible = true
  view.phase += game.speed * dt * 2.17
  if (d) room.draw(t, d, a, cam, game)
  else {
    room.draw(t, r, game.dialog, game.haggle)
    a.actor.position.set(r.x, 0.041, r.z)
    a.actor.rotation.set(0, Math.PI - r.heading, 0, 'YXZ')
    a.animate(t, view.phase, game.speed / 5, false, 0, 0, true, { ...game.street, push: bracePose(game) })
    const k = cam.aspect < 1 ? 7.9 : 7.23
    const focus = new V(r.x * (cam.aspect < 1 ? 0.92 : 0.52), 1.05, r.z * 0.59 - 0.48)
    cam.position.copy(focus).add(new V(-Math.sin(r.yaw) * k, 3.61, Math.cos(r.yaw) * k))
    cam.position.x = clamp(cam.position.x, -4.6, 4.6)
    cam.lookAt(focus)
    cam.fov = cam.aspect < 1 ? 57 : 49
    if (game.dialog) {
      a.actor.visible = false
      if (game.haggle) acrossTable(cam, room.host, game.haggle)
      else if (talking()) talkView(cam, room.host)
      else closeup(cam, room.host)
    }
  }
  cam.updateProjectionMatrix()
  drawContacts(room.scene, game, cam)
  view.paint(room.scene, cam, 0.69)
  view.scene.add(a.actor)
  view.wasMenu = true
}
