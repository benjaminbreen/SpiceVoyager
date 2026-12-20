import * as T from 'three'
import { box, cyl, rod, oval, ring, bake, surface } from './mesh.js'
import { shapes, loose } from './looseCargo.js'
import { surfaceHeight } from './habitat.js'
import { regionOf } from './coasts.js'
import { surfaceAt } from './parkour.js'

function model(kind) {
  const body = new T.Group(),
    r = shapes[kind].r
  body.userData.street = true
  const straw = '#d29b55',
    iron = '#3c3931'
  if (kind === 'stone' || kind === 'rock') {
    oval(body, surface('rock', '#b09e81', 1.4, 1.25), 0, 0, 0, r * 1.09, r, r * 0.89, true).rotation.set(
      0.5,
      0.31,
      0.57,
    )
  } else if (kind === 'coconut') {
    oval(body, '#89622a', 0, 0, 0, r, r, r * 0.91)
    for (let j = 0; j < 3; j++)
      oval(
        body,
        '#3e3217',
        0.043 * Math.sin(j * 2.09),
        0.161,
        0.043 * Math.cos(j * 2.09),
        0.015,
        0.012,
        0.016,
        true,
      )
  } else if (kind === 'crate') {
    box(body, surface('teak', '#cc8b56', 1, 1), 0, 0, 0, r * 2, r * 2, r * 2)
    for (const k of [-1, 1]) {
      box(body, '#6a3c24', k * r * 0.77, 0, 0, 0.08, r * 2 + 0.04, r * 2 + 0.04)
      box(body, straw, k * r * 0.77, 0, 0, 0.02, r * 2 + 0.055, r * 2 + 0.055)
      box(body, '#905027', 0, 0, k * r, 0.079, 1.11, 0.053).rotation.z = 0.74
    }
  } else if (kind === 'jar') {
    const bands = [
      [-0.29, 0.13],
      [-0.21, 0.207],
      [0.012, 0.285],
      [0.148, 0.249],
      [0.215, 0.115],
      [0.276, 0.108],
      [0.306, 0.129],
    ]
    for (let j = 1; j < bands.length; j++) {
      const [h, a] = bands[j - 1],
        [y, b] = bands[j]
      cyl(
        body,
        ['', '#8b422a', '#b46139', '#c57648', '#d59164', '#b46740', '#d5966a'][j],
        0,
        (h + y) / 2,
        0,
        b,
        a,
        y - h,
        12,
      )
    }
    for (const y of [0.056, 0.079]) cyl(body, '#6b2e26', 0, y, 0, 0.286 - y * 0.26, 0.29 - y * 0.26, 0.012)
    cyl(body, '#372120', 0, 0.308, 0, 0.096, 0.1, 0.009)
    for (const k of [-1, 1]) ring(body, '#ae5934', k * 0.205, 0.19, 0, 0.066, 0.021)
  } else {
    const h = r * 1.14,
      wood = surface('teak', '#d4985b', 0.79, 0.7)
    for (const k of [-1, 1]) {
      rod(body, wood, [0, 0, 0], [h * k, 0, 0], r, 0.82 * r, 12)
      rod(body, '#814322', [h * k, 0, 0], [(h + 0.03) * k, 0, 0], 0.82 * r, 0.81 * r, 12)
      rod(body, straw, [(h + 0.031) * k, 0, 0], [(h + 0.039) * k, 0, 0], 0.66 * r, 0.66 * r, 12)
      for (const a of [0.21, 0.81])
        rod(
          body,
          iron,
          [a * h * k, 0, 0],
          [(a + 0.117) * h * k, 0, 0],
          r * (1.04 - 0.18 * a),
          r * (1.02 - 0.18 * a),
          12,
        )
      box(body, '#4f301a', (h + 0.04) * k, 0, 0, 0.015, r * 0.64, r * 0.181).rotation.x = 0.68
    }
  }
  bake(body)
  return body.children
}
export function propArt(root) {
  const batches = new Map(),
    matrix = new T.Object3D(),
    all = []
  function batch(geo, mat, n = 224) {
    const m = new T.InstancedMesh(geo, mat, n)
    m.frustumCulled = false
    m.count = 0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.castShadow = m.receiveShadow = true
    root.add(m)
    all.push(m)
    return m
  }
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.09,.043,.034,.57*(1.-smoothstep(.03,.97,length(v))));}`,
  })
  const shadow = batch(new T.PlaneGeometry(1, 1), shade)
  shadow.castShadow = false
  function update(g, s, wide, light, t) {
    for (const m of all) m.count = 0
    const i = regionOf(s)
    if (wide < 0.44)
      for (const o of loose(g.s)) {
        const d = Math.hypot(s.x - o.x, s.z - o.z)
        if (o.gone || (!o.held && d > (light ? 17 : 45))) continue
        if (!batches.has(o.kind))
          batches.set(
            o.kind,
            model(o.kind).map((m) => batch(m.geometry, m.material)),
          )
        const meshes = batches.get(o.kind)
        const r = shapes[o.kind].r
        let x = o.x,
          y = o.y,
          z = o.z
        if (o.held) {
          const f = Math.min(1, (s.time - (g.liftAt ?? -1)) * 4)
          x += (s.x + 0.49 * Math.sin(s.heading) - x) * f
          z += (s.z - 0.49 * Math.cos(s.heading) - z) * f
          y += (s.y + 1.14 + 0.025 * Math.cos(g.stride * 2) - y) * f
        }
        matrix.position.set(x, y, z)
        matrix.rotation.set(o.turn, o.axis, 0, 'YXZ')
        matrix.scale.setScalar(1)
        matrix.updateMatrix()
        for (const m of meshes) m.setMatrixAt(m.count++, matrix.matrix)
        if (o.wet || o.held || o.stem || d > 24) continue
        const h =
          (y > 3.4 ? surfaceAt(i, x, z, s.country)?.y : undefined) ?? surfaceHeight(i, x, z, s.country)
        if (Math.abs(h - y + r) > 0.45) continue
        matrix.position.set(x, h + 0.046, z)
        matrix.rotation.set(-Math.PI / 2, 0, 0)
        matrix.scale.set(3 * r, 2.44 * r, 1)
        matrix.updateMatrix()
        shadow.setMatrixAt(shadow.count++, matrix.matrix)
      }
    for (const m of all) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
  return {
    update,
    dispose() {
      for (const m of all) m.dispose()
      shade.dispose()
    },
  }
}
