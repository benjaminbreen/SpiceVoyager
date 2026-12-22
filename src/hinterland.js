import { stands } from './solids.js'
import { PaintedMaterial } from './finish.js'
import * as T from 'three'
import { box, group, mesh, bake, cyl, rod, ring, cloth, oval, surface, wood, cream, brass } from './mesh'
import { height, site, terrace, outerEnd, falls } from './coasts'
import { rng, dist, TAU } from './world'
const { sin, cos, PI, abs } = Math
function local(scene, i) {
  const p = site(i, 0, 0)
  const root = stands(group(scene, p.x, 0, p.z))
  if (i === 1) root.scale.x = -1
  if (i === 2) root.rotation.y = PI / 2
  return root
}
function ponds(root, i) {
  const dirt = surface('clay', i ? '#a9894a' : '#e2d3af', 0.9, 0.86, 'xz')
  const seed = rng(553 + i)
  const farms = group(root),
    plants = group(root)
  const tiles = [],
    tint = [],
    tri = []
  const timber = surface('teak', '#b28354', 1, 0.8)
  for (const side of [-1, 1])
    for (let row = 0; row < 2; row++)
      for (let k = 0; k < 4; k++) {
        const x = 196 + k * 12,
          z = 6 + side * (5.25 + row * 7.5)
        const y = i ? terrace(x) + row * 1.12 : 1.12
        const w = 4.83 - seed() * 0.33,
          d = 2.48 - seed() * 0.27
        box(farms, dirt, x, y - 0.22, z, w * 2, 0.47, d * 2)
        for (const dir of [-1, 1]) {
          box(farms, dirt, x, y + 0.053, z + dir * d, 2 * w + 0.21, 0.23, 0.27)
          box(farms, dirt, x + w * dir, y + 0.057, z, 0.28, 0.235, 2 * d)
        }
        const n = tiles.length / 3
        const color = new T.Color(
          (i ? ['#93ad6f', '#518d75', '#83995c'] : ['#d89e8c', '#88c6bc', '#97b6b7', '#f4d1ac'])[
            (row + k + (side < 0 ? 1 : 0)) % (i ? 3 : 4)
          ],
        )
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          tiles.push(x + u * w, y + 0.072, z + v * d)
          tint.push(...color.toArray())
        }
        tri.push(n, n + 2, n + 1, n + 2, n, n + 3)
        if (i) {
          for (let a = -7; a <= 7; a++)
            for (let b = -3; b <= 3; b++) {
              const u = x + a * 0.603 + seed() * 0.18,
                v = z + b * 0.65 + seed() * 0.14
              const h = 0.18 + 0.21 * seed() + 0.14 * row
              for (let j = 0; j < 4; j++) {
                const angle = j * 1.57 + seed()
                cloth(
                  plants,
                  j % 2 ? '#a3be35' : '#659b38',
                  [
                    [u - 0.065, y, v],
                    [u + 0.065, y, v + 0.065],
                    [u + 0.15 * sin(angle), y + h, v + 0.15 * cos(angle)],
                  ],
                  [[0, 1, 2]],
                )
              }
            }
        } else {
          for (let j = 0; j < 6; j++) {
            const u = x + seed() * 9 - 4.5
            oval(plants, cream, u, y + 0.08, z + d * side, 0.53, 0.06 + seed() * 0.11, 0.26, true)
          }
          for (let j = 0; j < 1 + Math.round(seed() * 2); j++) {
            const u = x + 5.65 + 0.24 * seed(),
              v = z + 1.25 * (j - 1) + seed() * 0.38
            const r = 0.51 + 0.43 * seed()
            cyl(plants, '#fff0d7', u, y + 0.46 * r, v, 0.085, r, 1.08 * r, 9)
            oval(plants, '#d6c4ae', u, y + 0.06, v, 1.24 * r, 0.184, 1.17 * r, true)
          }
          if (!row && (k % 2 === 0) === side > 0) {
            rod(
              farms,
              timber,
              [x - 3, y, z - side * 3.37],
              [x - 1.87 + seed(), y + 1.55 + seed() * 0.3, z - side * 2.9],
              0.038,
            )
            box(farms, timber, x - 3, y + 0.08, z - side * 3.37, 0.23, 0.14, 1)
          }
        }
      }
  bake(farms)
  bake(plants)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(tiles, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(tri)
  const time = { value: 0 }
  const water = mesh(
    root,
    geo,
    new PaintedMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      uniforms: { time },
      vertexShader: `varying vec3 p,c;void main(){p=(modelMatrix*vec4(position,1.)).xyz;c=color;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p,c;uniform float time;
  void main(){float r=sin(p.x*22.+sin(p.z*4.+time*1.3)+time*2.)*.5+.5;
  float f=.59*pow(1.-abs(normalize(cameraPosition-p).y),3.);
  vec3 light=mix(c*.85,vec3(.71,.87,.96),.09+f*.77)+.046*r;
  gl_FragColor=vec4(light,1.);
  #include <colorspace_fragment>
  }`,
    }),
  )
  water.castShadow = false
  let wheel
  if (i) {
    const works = group(root)
    const y = terrace(196)
    wheel = group(root, 201.6, y + 1.83, 2.65)
    for (let a of [-1, 1]) {
      const z = a * 0.45
      ring(wheel, wood, 0, 0, z, 1.97, 0.116)
      ring(wheel, '#c69a5b', 0, 0, z, 1.81, 0.041)
      for (let k = 0; k < 16; k++) {
        const b = (TAU * k) / 16
        rod(wheel, wood, [0, 0, z], [1.99 * sin(b), 1.99 * cos(b), z], 0.05)
        if (a === 1)
          box(wheel, '#ab6235', 2 * sin(b), 2 * cos(b), 0, 0.126, 0.39, 1.08).rotation.z = -b + 0.28
      }
      for (let d of [-1, 1])
        rod(
          works,
          timber,
          [201.6 + d * 0.97, y - 1.53, 2.65 + z * 1.62],
          [201.6, y + 2.17, 2.65 + z * 1.62],
          0.115,
        )
    }
    rod(works, wood, [201.6, y + 1.83, 1.5], [201.6, y + 1.83, 3.8], 0.18)
    for (let j = 0; j < 12; j++) {
      box(works, timber, 190 + j * 1.01, y + 0.55, 4.12, 1.03, 0.15, 0.49)
      for (let a of [-1, 1]) box(works, timber, 190 + j * 1.01, y + 0.7, 4.12 + a * 0.25, 1.03, 0.27, 0.044)
    }
    box(works, '#639891', 195.6, y + 0.715, 4.12, 11.8, 0.095, 0.45)
    for (let x of [191, 194, 197, 200]) rod(works, wood, [x, y - 0.35, 4.12], [x, y + 0.54, 4.12], 0.084)
    bake(works)
    bake(wheel)
  }
  return (t) => {
    time.value = t
    if (wheel) wheel.rotation.z = -t * 0.39
  }
}
function gate(root) {
  const R = rng(879)
  const walls = group(root)
  const rock = surface('rock', '#f8a16a', 0.22, 0.29, 'zy')
  for (let j = 0; j < 2; j++) {
    const u = 211 + j * 19,
      y = height(2, u, 6)
    const cross = [],
      tri = []
    for (let a = 0; a <= 18; a++) {
      const t = (a * PI) / 18
      for (let k = 0; k < 10; k++) {
        const b = (k * TAU) / 10
        const size = 1.74 + 0.69 * cos(t * 6 + j * 3) + 0.58 * R() + 3.7 * abs(cos(t)) ** 5
        cross.push([
          u + cos(b) * size + cos(t) * (j ? 4 : -2),
          y - 3 + sin(t) * (14 + size * sin(b) + 1.34 * cos(t * 3.6) - 3 * j),
          6 + cos(t) * (10 + size * sin(b)) + sin(t) * (j ? -2.4 : 2),
        ])
        const n = a * 10 + k,
          m = a * 10 + ((k + 1) % 10)
        if (a) tri.push([n - 10, m - 10, m, n - 10, m, n])
      }
    }
    cloth(walls, rock, cross, tri)
    for (let side of [-1, 1])
      for (let layer = 0; layer < 7; layer++) {
        const z = 6 + side * (9.63 + R())
        oval(walls, rock, u + 0.53 * R(), y + layer * 1.21, z, 3.7 + R(), 2.4, 4.8 - layer * 0.27, true)
      }
  }
  for (let j = 0; j < 153; j++) {
    const u = 191 + R() * 63,
      v = 6 + (j % 2 ? 1 : -1) * (2.71 + R() * 4.7)
    const y = height(2, u, v),
      r = 0.1 + R() ** 3 * 0.97
    oval(walls, j % 3 ? rock : '#a4684a', u, y - 0.18 * r, v, r, r * 0.61, r * 0.83, true).rotation.y =
      4 * R()
    if (j % 5 === 0)
      for (let k = 0; k < 9; k++) {
        const a = 2.4 * k,
          w = 0.23 + R() * 0.27
        cloth(
          walls,
          k % 2 ? '#afa05a' : '#c7a55d',
          [
            [u - 0.045, y - 0.05, v],
            [u + 0.05, y - 0.05, v + 0.03],
            [u + sin(a) * w, y + 0.39 + R() * 0.32, v + cos(a) * w],
          ],
          [[0, 1, 2]],
        )
      }
  }
  for (let j = 0; j < 9; j++) {
    const u = 197 + j * 6.27 + R() * 1.72,
      v = 6 + (j % 2 ? 1 : -1) * (2.37 + R())
    let y = height(2, u, v)
    for (let k = 0; k < 2 + R() * 3; k++) {
      oval(
        walls,
        k % 2 ? '#d38558' : '#ecb272',
        u + 0.14 * R(),
        y,
        v,
        0.49 - k * 0.076,
        0.145,
        0.37 - k * 0.05,
        true,
      ).rotation.y = R() * 3
      y += 0.208
    }
  }
  bake(walls)
}
function hangingGardens(scene, u, v) {
  const root = local(scene, 1)
  const R = rng(u)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 18; j++) {
      const z = v + side * (3.32 + R() * 6.53),
        x = u + R() * 3
      const h = height(1, x, z)
      if (h < height(1, x - 3, z) + 1) continue
      const L = 1.24 + R() * 5
      const start = x - 1.7
      rod(root, '#557836', [x + 0.14, h - 0.1, z], [start, h + 0.21, z], 0.047)
      rod(root, '#25452a', [start, h + 0.21, z], [start - 0.73, h - L, z + 0.29], 0.033)
      for (let k = 0; k < 8; k++) {
        const a = k / 8,
          b = start - 0.73 * a,
          y = h - a * L
        const o = oval(
          root,
          k % 3 ? '#326130' : '#74a238',
          b,
          y,
          z + 0.31 * a + (k % 2 ? 0.131 : -0.131),
          0.104,
          0.27,
          0.133,
          true,
        )
        o.rotation.x = k % 2 ? -0.62 : 0.62
      }
    }
  }
  bake(root)
  return (s) => (root.visible = dist(s, site(1, u, v)) < 62)
}
export function farther(scene) {
  const roots = []
  const greens = falls.map(([u, v]) => hangingGardens(scene, u, v))
  for (let i = 0; i < 3; i++) {
    const root = local(scene, i)
    const animate = i === 2 ? gate(root) : ponds(root, i)
    const [u, v] = outerEnd[i]
    const chest = group(root, u, height(i, u, v), v)
    box(chest, surface('teak', '#dfac73'), 0, 0.4, 0, 1.38, 0.82, 0.84)
    for (const a of [-1, 1]) box(chest, brass, a * 0.49, 0.42, 0, 0.089, 0.89, 0.898)
    for (const a of [-1, 1]) box(chest, cream, a * 0.7, 0.39, 0, 0.064, 0.18, 0.18)
    cyl(chest, wood, 0, 2.18, -0.66, 0.049, 0.07, 4.38)
    cloth(
      chest,
      '#c73722',
      [
        [0, 4.37, -0.66],
        [0, 3.45, -0.66],
        [-1.8, 3.58, -0.37],
      ],
      [[0, 1, 2]],
    )
    bake(chest)
    roots.push({ i, root, animate, chest, p: site(i, 224, 6) })
  }
  return (s, t) => {
    for (const f of greens) f(s)
    for (const { root, animate, chest, i, p } of roots) {
      root.visible = dist(s, p) < 101
      if (!root.visible) continue
      chest.visible = !s.survey?.includes(i)
      animate?.(t)
    }
  }
}
