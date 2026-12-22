import { stands } from './solids.js'
import { Vector3 } from 'three'
import { group, box, oval, cyl, rod, ring, cloth, bake, surface, path } from './mesh.js'
import { height, site, lanes, lodge } from './coasts.js'
import { rng, dist } from './world.js'
const timber = '#643626',
  shell = '#f7dcac',
  ink = '#372225',
  rope = '#c19052'
const quad = (g, c, a, b, d, e) => cloth(g, c, [a, b, d, e], [[0, 1, 2, 0, 2, 3]])
const plank = () => surface('teak', '#ecbe9e', 0.5, 1)
function urn(g, x, y, z, k = 1) {
  const v = group(g, x, y, z)
  v.scale.setScalar(k)
  const c = '#bb5b34'
  cyl(v, c, 0, 0.24, 0, 0.36, 0.21, 0.45)
  cyl(v, c, 0, 0.58, 0, 0.135, 0.36, 0.25)
  cyl(v, ink, 0, 0.72, 0, 0.13, 0.13, 0.06)
  for (let h of [0.396, 0.44, 0.744])
    ring(v, h > 0.5 ? c : shell, 0, h, 0, h > 0.5 ? 0.15 : h === 0.44 ? 0.347 : 0.34, 0.016).rotation.x =
      1.571
}
function arch(g, x, y, z, r, hue) {
  const line = [],
    outer = []
  for (let j = 0; j <= 16; j++) {
    const a = (Math.PI * j) / 16,
      dy = r * Math.sin(a) * (1.24 - 0.36 * Math.abs(Math.cos(a)))
    line.push([x + r * Math.cos(a), y + dy, z])
    outer.push([x + r * Math.cos(a), y + 1.37 * r, z])
    if (j) quad(g, hue, line[j - 1], line[j], outer[j], outer[j - 1])
  }
  path(g, shell, line, 0.071)
  path(
    g,
    '#215061',
    line.map(([x, y, z]) => [x, y + 0.128, z]),
    0.046,
  )
}
function house(parent, i, n) {
  const [u, v, w, d] = lanes[n],
    inn = n === 1
  const g = group(parent, u, 0, v)
  if (n > 2) g.rotation.y = Math.PI
  const high = inn ? 3.98 : n === 4 ? 3.35 : 2.85
  const front = d / 2,
    wall = surface(i === 2 ? 'masonry' : 'plaster', ['#ffe0aa', '#fff6e0', '#ffbf93'][i], 2, 1.6)
  const skirt = surface('masonry', i === 1 ? '#ae4d39' : '#cb9568', 2, 1)
  const sash = ['#884427', '#236155', '#1d5662'][i]
  const shed = n === 3
  box(g, skirt, 0, -0.55, 0, w + 0.24, 1.47, d + 0.19)
  if (!shed) {
    box(g, wall, 0, high / 2, 0, w, high, d)
    box(g, skirt, 0, 0.37, 0, w + 0.08, 0.48, d + 0.08)
    box(g, plank(), 0, 1.12, front + 0.04, 1.47, 2.24, 0.14)
    box(g, ink, 0, 1, front + 0.13, 1.2, 2, 0.03)
    if (!inn) box(g, plank(), -0.14, 1, front + 0.21, 1, 2, 0.061, -0.19)
    for (let a of [-1, 1]) {
      let x = a * w * 0.32
      box(g, timber, x, 1.5, front + 0.04, 1.17, 1.32, 0.13)
      for (let j = 0; j < 7; j++)
        box(g, sash, x, 0.99 + j * 0.17, front + 0.14, 1.04, 0.142, 0.1).rotation.x = -0.31
      for (let j = 0; j < 3; j++) box(g, timber, w * 0.502 * a, 1.82, (j - 1) * 0.42, 0.08, 0.65, 0.17)
      for (let b of [-1, 1])
        box(g, i === 2 ? skirt : plank(), (a * w) / 2, high * 0.5, (b * d) / 2, 0.19, high, 0.19)
    }
  }
  const over = inn ? 2.26 : 0.86
  for (let j = 0; j <= (inn ? 3 : 2); j++) {
    if (!inn && j === 1) continue
    const x = (j / (inn ? 3 : 2) - 0.5) * w,
      z = front + over - 0.13
    const r = i === 2 ? 0.21 : 0.101
    box(g, i === 2 ? wall : plank(), x, high * 0.48, z, 2 * r, high * 0.96, 2 * r)
    for (const t of [0.22, high * 0.82, high * 0.91])
      box(g, t < 1 ? skirt : sash, x, t, z, r * 2.84, t < 1 ? 0.45 : 0.105, r * 2.84)
    if (i !== 2)
      for (const a of [-1, 1]) rod(g, timber, [x, high - 0.93, z], [x + a * 0.54, high - 0.26, z], 0.049)
  }
  box(g, timber, 0, high - 0.19, front + over - 0.15, w + 0.69, 0.24, 0.25)
  if (i === 2) {
    const z = front + over
    box(g, wall, 0, high, 0.5 * over, w + 0.62, 0.43, d + over + 0.7)
    for (let a of [-1, 1]) box(g, wall, a * w * 0.5, high + 0.35, 0.5 * over, 0.26, 0.88, d + over + 0.39)
    box(g, sash, 0, high + 0.13, z + 0.36, w + 0.68, 0.12, 0.15)
    for (let x = -w / 2; x <= w / 2; x += 0.54) box(g, skirt, x, high + 0.44, z, 0.28, 0.64, 0.34)
    if (inn) {
      for (let x of [-3, 0, 3]) arch(g, x, 2.1, z + 0.05, 1.33, wall)
      for (const a of [-1, 1]) {
        const x = a * 4.7
        cyl(g, skirt, x, 2.26, z - 0.59, 0.78, 0.93, 5.25, 8)
        for (const y of [4.13, 4.6, 4.96])
          cyl(g, y === 4.6 ? sash : shell, x, y, z - 0.59, 0.87, 0.91, 0.12, 8)
        oval(g, '#5e9490', x, 4.97, z - 0.59, 0.77, 0.67, 0.77)
        cyl(g, rope, x, 5.72, z - 0.59, 0.018, 0.109, 0.49)
      }
    }
  } else {
    const mat = surface(i ? 'tile' : 'cane', i ? '#ef9973' : '#eac487', 2.8, 2.4)
    const span = front + over * 0.5 + 0.63,
      rise = i ? 1.95 : 1.45,
      cz = over * 0.5
    const w2 = w * 0.5 + 0.57
    const ridge = w2 - (i ? 1.22 : 1.89)
    for (let a of [-1, 1]) {
      const z = cz + a * span,
        y = high - 0.24
      const f = [
        [w2, y, z],
        [-w2, y, z],
        [-ridge, y + rise, cz],
        [ridge, y + rise, cz],
      ]
      quad(g, mat, ...f)
      cloth(
        g,
        mat,
        [
          [w2 * a, y, cz + span],
          [w2 * a, y, cz - span],
          [ridge * a, y + rise, cz],
        ],
        [[0, 1, 2]],
      )
      for (let side of [-1, 1])
        rod(g, i ? '#ae4824' : rope, [side * w2, y, z], [side * ridge, y + rise, cz], 0.095)
      for (let j = 0; j < 36; j++) {
        const q = (j / 35) * 2 - 1
        rod(
          g,
          i ? '#ae5031' : j % 3 ? rope : '#ae7940',
          [w2 * q, y, z],
          [ridge * q, y + rise, cz],
          i ? 0.036 : 0.026,
        )
        if (!i)
          rod(
            g,
            j % 2 ? '#976137' : rope,
            [w2 * q, y, z],
            [w2 * q, y - 0.16 - (j % 5) * 0.048, z + a * 0.18],
            0.116,
            0.014,
          )
      }
    }
    rod(g, timber, [-ridge, high + rise - 0.23, cz], [ridge, high + rise - 0.23, cz], 0.13)
  }
  if (inn || shed) {
    const tex = surface(i === 2 ? 'ajrak' : i ? 'madder' : 'linen', i ? '#ffffff' : '#df934c', 2, 0.8)
    box(g, tex, 0, high - 0.55, front + over + 0.11, w + 0.3, 0.53, 0.04)
    for (let x = -w / 2; x <= w / 2; x += 0.375)
      cloth(
        g,
        x % 2 ? sash : rope,
        [
          [x, high - 0.81, front + over + 0.1],
          [x + 0.35, high - 0.81, front + over + 0.1],
          [x + 0.18, high - 1.04, front + over + 0.14],
        ],
        [[0, 1, 2]],
      )
  }
  for (let j = 0; j < 3; j++) urn(g, w * 0.26 + j * 0.49, 0, front + 0.53 + (j % 2) * 0.36, 0.71 + j * 0.1)
  if (shed)
    for (let j = 0; j < 12; j++)
      box(g, surface('cane', '#f1d69b'), (j % 4) - 1.5, 0.37 + Math.floor(j / 4) * 0.7, -0.7, 0.93, 0.67, 1.4)
}
function camel(g, x, z, hide) {
  const b = group(g, x, 0, z)
  oval(b, hide, 0, 1.53, 0, 0.38, 0.52, 0.95)
  oval(b, hide, 0, 1.94, -0.14, 0.324, 0.49, 0.51)
  rod(b, hide, [0, 1.32, 0.52], [0, 1.65, 1.17], 0.37, 0.21)
  rod(b, hide, [0, 1.61, 1.15], [0, 2.46, 1.36], 0.215, 0.145)
  oval(b, hide, 0, 2.54, 1.51, 0.17, 0.19, 0.35)
  oval(b, '#865036', 0, 2.45, 1.79, 0.147, 0.1, 0.16)
  for (const a of [-1, 1]) {
    oval(b, ink, a * 0.156, 2.59, 1.56, 0.031)
    oval(b, hide, a * 0.14, 2.72, 1.34, 0.057, 0.12, 0.065)
    for (const l of [-1, 1]) {
      const k = a * l * 0.081
      rod(b, hide, [a * 0.23, 1.48, l * 0.57], [a * 0.21, 0.7, l * 0.62 + k], 0.164, 0.06)
      rod(b, hide, [a * 0.21, 0.7, l * 0.62 + k], [a * 0.21, 0.12, l * 0.58 + k], 0.074, 0.052)
      oval(b, '#58382a', a * 0.21, 0.085, l * 0.58 + k, 0.091, 0.082, 0.158)
    }
    box(b, surface('ajrak'), a * 0.36, 1.78, -0.12, 0.16, 0.98, 1.27)
    box(b, surface('cane'), a * 0.55, 1.55, -0.12, 0.38, 0.59, 0.91)
    path(
      b,
      rope,
      [
        [a * 0.13, 2.5, 1.77],
        [a * 0.195, 2.6, 1.38],
        [a * 0.51, 1.98, 0.21],
      ],
      0.022,
    )
  }
}
function plots(g, i, R) {
  const tex = surface('cane', '#ffce87')
  if (!i) {
    for (let j = 0; j < 6; j++) {
      const x = 166 + j * 3.1,
        z = 10.1
      cyl(g, timber, x, 1.28, z, 0.055, 0.083, 2.74)
      if (j === 5) break
      for (let h = 0; h < 10; h++)
        path(
          g,
          '#835335',
          [
            [x, 2.4 - h * 0.15, z],
            [x + 1.55, 2 - h * 0.15, z + 0.16],
            [x + 3.1, 2.4 - h * 0.15, z],
          ],
          0.014,
        )
      for (let h = 0; h < 17; h++) {
        const p = h / 16
        rod(
          g,
          rope,
          [x + 3.1 * p, 2.4 - 0.38 * Math.sin(p * 3.14), z],
          [x + 3.1 * p, 0.48 + 0.21 * R(), z + 0.1],
          0.014,
        )
      }
    }
    for (let j = 0; j < 150; j++) {
      const a = R() * 6.28,
        r = R() * 1.84
      oval(
        g,
        R() > 0.33 ? shell : '#ba9692',
        178 + r * Math.cos(a),
        0.1 + (1 - r / 1.85) * 0.6,
        11.9 + r * Math.sin(a),
        0.184,
        0.083,
        0.137,
        true,
      ).rotation.x = R()
    }
    for (let j = 0; j < 9; j++)
      cyl(g, tex, 169 + (j % 3) * 0.67, 0.28 + Math.floor(j / 3) * 0.51, 11.7, 0.34, 0.27, 0.52)
  } else if (i === 2) {
    camel(g, 166, 10.4, '#c8844e')
    camel(g, 168, 11.3, '#e7b174')
    for (let j = 0; j < 7; j++) {
      const x = 177.4 + (j % 4) * 1.03,
        y = 0.44 + Math.floor(j / 4) * 0.82
      box(g, surface('ajrak'), x, y, 11.1, 1, 0.82, 1.3)
      for (let a of [-1, 1]) box(g, rope, x + a * 0.3, y, 11.1, 0.06, 0.84, 1.32)
    }
    for (let x of [160.7, 187.3])
      for (let a of [-1, 1])
        box(g, surface('masonry', '#f4bb86', 3, 1), x, 1.04, 6 + a * 6.74, 0.54, 2.24, 7.6)
  }
  for (const a of [-1, 1]) {
    const x = 174 + a * 3.3,
      z = 15.8
    box(g, i === 1 ? '#518784' : '#765030', x, 0.047, z, 5.68, 0.09, 6.16)
    for (const side of [-1, 1]) box(g, '#96623d', x + side * 2.91, 0.122, z, 0.21, 0.23, 6.3)
    for (let j = 0; j < 13; j++)
      for (let k = 0; k < 11; k++) {
        const b = x - 2.57 + j * 0.42 + R() * 0.17,
          c = z - 2.7 + k * 0.51 + R() * 0.13,
          h = 0.29 + R() * (i === 1 ? 0.42 : 0.63)
        for (let d of [-1, 1]) {
          const green = i === 1 ? (j % 2 ? '#87ad39' : '#b8bf48') : i === 2 ? '#879040' : '#739443'
          cloth(
            g,
            green,
            [
              [b - 0.046, 0.08, c],
              [b + 0.046, 0.08, c + 0.07],
              [b + d * 0.24, h, c + 0.13],
              [b, 0.24, c + 0.26],
            ],
            [[0, 1, 2, 0, 2, 3]],
          )
        }
        if (i === 2 && j % 2) oval(g, shell, b, h * 0.8, c, 0.082, 0.1, 0.09, true)
      }
  }
  if (i === 1) {
    box(g, '#47807d', 174, 0.11, 15, 0.84, 0.14, 9.1)
    for (const a of [-1, 1]) box(g, plank(), 174 + a * 0.68, 0.81, 13, 0.22, 1.62, 0.25)
    for (let j = 0; j < 5; j++) box(g, plank(), 174, j * 0.19 + 0.18, 13, 1.21, 0.18, 0.071)
    box(g, timber, 174, 1.47, 13, 1.76, 0.19, 0.29)
  }
}
function roadside(g, i, R) {
  // Pitch a covered drying yard beside the track. Keep the lane open for the carriers.
  const tint = ['#a9502c', '#17636a', '#353052'][i]
  const weave = surface(i === 2 ? 'ajrak' : i ? 'madder' : 'linen', i ? '#fff4d6' : '#f2cd92', 1, 2)
  for (const x of [171.42, 176.58]) {
    cyl(g, timber, x, 1.91, 4.1, 0.063, 0.077, 3.86)
    rod(g, rope, [x, 3.81, 4.1], [x, 3.72, -1], 0.028)
    for (let y of [1.3, 1.4, 1.5, 3.64, 3.73]) cyl(g, shell, x, y, 4.1, 0.083, 0.083, 0.042)
  }
  for (let j = 0; j < 8; j++) {
    const side = (u, z) => [
      171.42 + u * 5.16,
      3.83 - 0.57 * Math.sin(Math.PI * u) + 0.033 * Math.sin(u * 28) - 0.09 * (4 - z),
      z,
    ]
    const a = j / 8,
      b = (j + 1) / 8
    quad(
      g,
      j === 0 || j === 7 ? weave : j % 2 ? shell : tint,
      side(a, -0.78),
      side(b, -0.78),
      side(b, 4.11),
      side(a, 4.11),
    )
    const l = side(a, 4.11),
      r = side(b, 4.11)
    quad(g, j % 2 ? shell : tint, l, r, [r[0], r[1] - 0.26, 4.18], [l[0], l[1] - 0.26, 4.18])
  }
  for (const x of [166.4, 182.3]) {
    for (let j = 0; j < 5; j++) {
      const a = x + R() * 1.8,
        b = 1.6 * R(),
        radius = R() * 0.24 + 0.19
      cyl(g, surface('cane'), a, 0.23, b, radius, radius * 0.79, 0.44, 10)
      ring(g, timber, a, 0.466, b, radius, 0.018).rotation.x = 1.57
      for (let j = 0; j < 7; j++)
        oval(
          g,
          ['#d2842d', '#b5452b', '#b9aa41'][j % 3],
          a + Math.sin(j) * radius * 0.6,
          0.45 + R() * 0.057,
          b + Math.cos(j) * radius * 0.6,
          0.088,
          0.091,
          0.092,
          true,
        )
    }
  }
  // Drying cloth and fish on a sagging line.
  const mast = (x) => [x, 3.51 - 0.45 * Math.sin(((x - 162) * Math.PI) / 6.8), 9.84]
  rod(g, timber, [162, 0, 9.84], mast(162), 0.062)
  rod(g, timber, [168.8, 0, 9.84], mast(168.8), 0.062)
  for (let j = 0; j < 23; j++) {
    const x = 162 + (j * 6.8) / 23,
      p = mast(x)
    rod(g, rope, p, mast(x + 6.8 / 23), 0.016)
    if (!i) {
      const length = 0.43 + R() * 0.33
      oval(g, j % 2 ? '#c29163' : '#eacc88', x, p[1] - 0.33, p[2], 0.115, length * 0.54, 0.061, true)
      cloth(
        g,
        '#966346',
        [
          [x - 0.11, p[1] - 0.06, p[2]],
          [x + 0.11, p[1] - 0.06, p[2]],
          [x, p[1] - 0.32, p[2]],
        ],
        [[0, 1, 2]],
      )
    } else if (j % 4 === 0 && j < 20) {
      const q = mast(x + 0.94)
      quad(
        g,
        j % 8 ? weave : surface('linen', j % 3 ? tint : shell),
        p,
        q,
        [q[0], q[1] - 0.93, 10.13],
        [x, p[1] - 0.93, 10.24],
      )
    }
  }
  for (let n = 0; n < 86; n++) {
    const x = 160 + R() * 28,
      z = (n % 2 ? 4 : 8.95) + R() * 0.38
    const a = R() * 0.093 + 0.019
    oval(g, n % 3 ? '#a37a53' : '#e1be92', x, 0.03, z, a, 0.03, a * 0.66, true)
  }
}
function village(scene, i) {
  const g = stands(group(scene)),
    p = site(i, 0, 0)
  g.position.set(p.x, height(i, 174, 6), p.z)
  if (i === 1) g.scale.x = -1
  if (i === 2) g.rotation.y = Math.PI / 2
  for (let n = 0; n < 5; n++) house(g, i, n)
  const R = rng(1679 + i)
  plots(g, i, R)
  roadside(g, i, R)
  cyl(g, surface('masonry'), 174, 0.39, 11, 0.88, 0.94, 0.78, 16)
  cyl(g, ink, 174, 0.8, 11, 0.72, 0.72, 0.03)
  for (const a of [-1, 1]) box(g, plank(), 174 + a * 0.81, 1.19, 11, 0.12, 2.48, 0.11)
  rod(g, timber, [173, 2.36, 11], [175, 2.36, 11], 0.094)
  rod(g, rope, [174, 2.39, 11], [174, 0.61, 11], 0.027)
  box(g, plank(), 174, 0.52, 1.3, 3.4, 1.02, 1.15)
  box(g, surface(i === 2 ? 'ajrak' : 'madder'), 174, 1.05, 1.3, 2.46, 0.05, 1.26)
  for (let j = 0; j < 4; j++) urn(g, 173 + j * 0.63, 1.09, 1.37, 0.48 + j * 0.066)
  for (let side of [-1, 1]) {
    const x = 174 + side * 2.42
    cyl(g, timber, x, 1.84, 1.88, 0.049, 0.068, 3.88)
    const col = [rope, '#cb4e29', '#166068'][i]
    for (let j = 0; j < 6; j++) box(g, j % 2 ? col : shell, x, 3.58 - j * 0.26, 1.94, 0.54, 0.26, 0.047)
  }
  bake(g)
  // Fade close foreground edges and anything directly between the lens and the player.
  const focus = (g.userData.focus = { value: new Vector3() })
  for (const m of g.children) {
    const base = m.material,
      mat = (m.material = base.clone())
    mat.customProgramCacheKey = () => 'caravan'
    mat.onBeforeCompile = (shader) => {
      base.onBeforeCompile(shader)
      shader.uniforms.follow = focus
      shader.fragmentShader =
        'uniform vec3 follow;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        vec3 ray = follow-cameraPosition;
        vec3 delta=brush-cameraPosition;
        float depth=dot(delta,ray)/max(.001,dot(ray,ray));
        if(depth<.94){
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
          float cover=length(delta-depth*ray);
          float keep=1.-smoothstep(.16,.62,brush.y-follow.y+1.1);
          if(noise>max(keep,smoothstep(.8,1.7,length(delta))*smoothstep(.68,1.44,cover)))discard;
        }
        #include <color_fragment>`,
        )
    }
  }
  return g
}
export function hamlets(scene) {
  const built = []
  return (s, t, light, locals, sellers, shades) => {
    for (let i = 0; i < 3; i++) {
      const p = lodge(i),
        d = dist(s, p)
      if (d < 91) built[i] ??= village(scene, i)
      if (!built[i]) continue
      built[i].userData.focus.value.set(s.x, s.y + 1.1, s.z)
      built[i].visible = d < (light ? 54 : 89)
      if (i !== s.port || s.room || d > 44) continue
      const npcs = [sellers[i], ...locals]
      npcs.forEach((npc, j) => {
        const f = t * (0.47 + j * 0.037) + j * 1.79
        const u = j === 0 ? 174 : j === 1 ? 174 + 8 * Math.sin(f * 0.44) : j === 2 ? 169 : 180
        const v = j === 0 ? 0.32 : j === 1 ? 7.93 : j === 2 ? 2 + Math.sin(f) * 1.6 : 3.1
        const q = site(i, u, v),
          y = height(i, u, v)
        const speed =
          j === 1 ? 0.54 * Math.abs(Math.cos(f * 0.44)) : j === 2 ? 0.31 * Math.abs(Math.cos(f)) : 0
        const a = j === 1 ? (Math.cos(f * 0.44) > 0 ? 1 : -1) : 0,
          b = j === 2 ? Math.cos(f) : 1
        const toward = site(i, u + a, v + (j === 1 ? 0 : b))
        const separation = dist(s, q)
        if (j && separation < 0.78 && separation > 0.001) {
          q.x += ((q.x - s.x) * (0.78 - separation)) / separation
          q.z += ((q.z - s.z) * (0.78 - separation)) / separation
        }
        const close = separation < 4
        npc.actor.visible = true
        npc.actor.position.set(q.x, y + 0.015, q.z)
        const look = close ? s : toward
        npc.actor.rotation.y = Math.atan2(look.x - q.x, look.z - q.z)
        if (!npc.distant(dist(s, q) > (light ? 8.8 : 17), t, t * 6, speed))
          npc.animate(t + j, t * 6, speed, false, 0, 0, false, false, { greet: close && Math.sin(t) > 0 })
        const blob = shades[j]
        blob.visible = true
        blob.position.set(q.x, y + 0.047, q.z)
      })
    }
  }
}
