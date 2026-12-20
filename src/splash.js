import * as T from 'three'
import { rng } from './world.js'

// Use one instance pool for all contacts, including falling droplets from earlier strokes.
export function footSpray(scene) {
  const R = rng(982),
    dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.87, depthWrite: false }),
    8 * 60,
  )
  drops.frustumCulled = false
  drops.name = 'Swash droplets'
  drops.renderOrder = 2
  scene.add(drops)
  const seed = Array.from({ length: 60 }, (_, j) => ({
    angle: 2.39996 * j,
    speed: 0.53 + R() * 1.57,
    up: 1.54 + R() * 2.98,
    lag: R() * 0.078,
    r: 0.018 + 0.036 * R() ** 2,
  }))
  const tint = ['#fffdf1', '#eaffff', '#abf1f1', '#b1e6ea'].map((c) => new T.Color(c))
  for (let j = 0; j < 8 * 60; j++) drops.setColorAt(j, tint[j % 4])
  const sheet = makeSheet(scene)
  return (game, s, light) => {
    sheet(game.splashes, s)
    let n = 0
    for (const e of game.splashes) {
      const life = s.time - e.t
      if (e.port !== s.port || life < 0 || life > 1.1) continue
      const k = Math.sqrt(e.power),
        count = Math.min(light ? 24 : 60, Math.ceil((light ? 21 : 44) * e.power))
      for (let j = 0; j < count; j++) {
        const d = seed[j],
          t = life - d.lag
        const froth = j % 4 === 0
        const v = d.up * k * (froth ? 0.6 : 1),
          h = t * (v - 6.8 * t)
        if (t < 0 || h < 0) continue
        const a = e.a + d.angle + e.t * 1.46
        const dx = Math.sin(a) * d.speed * k + e.vx
        const dz = Math.cos(a) * d.speed * k + e.vz
        dummy.position.set(e.x + dx * t, e.y + 0.022 + h, e.z + dz * t)
        axis.set(dx, v - 13.6 * t, dz).normalize()
        dummy.quaternion.setFromUnitVectors(up, axis)
        const size = d.r * k * (froth ? 2.57 : 1) * Math.min(1, t * 54) * (1 - (0.72 * t * 6.8) / v)
        dummy.scale.set(size, size * (1.13 + Math.abs(v - 13.6 * t) * 0.39), size)
        dummy.updateMatrix()
        drops.setMatrixAt(n++, dummy.matrix)
      }
    }
    drops.count = n
    drops.visible = n > 0
    if (n) drops.instanceMatrix.needsUpdate = true
  }
}

// Stretch a thin crown into pointed lobes. Its upper edge fragments into the spray above.
function makeSheet(scene) {
  const N = 32,
    geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(8 * N * 2 * 3), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(8 * N * 2 * 4), 4).setUsage(T.DynamicDrawUsage)
  const indices = []
  for (let k = 0; k < 8; k++)
    for (let j = 0; j < N; j++) {
      const p = 2 * (k * N + j),
        q = 2 * (k * N + ((j + 1) % N))
      indices.push(p, q, q + 1, p, q + 1, p + 1)
    }
  geo.setIndex(indices)
  geo.setAttribute('position', positions)
  geo.setAttribute('color', colors)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  scene.add(mesh)
  return (events, s) => {
    let n = 0
    for (const e of events) {
      const t = s.time - e.t
      const k = Math.sqrt(e.power)
      if (e.port !== s.port || t < 0 || t > 0.4 * k || e.power < 0.26) continue
      const h = t * (3.32 * k - 8.3 * t)
      const opacity = Math.min(1, h * 14)
      const r = (0.092 + 1.24 * t) * k
      for (let j = 0; j < N; j++) {
        const i = n * N * 2 + 2 * j
        const a = (j * 2 * Math.PI) / N + e.a
        const spike = (0.5 + 0.5 * Math.sin(j * 39.03 + e.t * 9)) ** 3
        const v = 0.36 + 0.27 * Math.sin(a * 3 + e.t) + spike * 0.94
        const x = Math.sin(a) * r,
          z = Math.cos(a) * r
        positions.setXYZ(i, e.x + x * 0.65 + e.vx * t * 0.71, e.y - 0.075, e.z + z * 0.65 + e.vz * t * 0.71)
        positions.setXYZ(
          i + 1,
          e.x + x * (1 + v * 0.23) + e.vx * t,
          e.y + v * h,
          e.z + z * (1 + v * 0.23) + e.vz * t,
        )
        colors.setXYZW(i, 0.18, 0.72, 0.87, 0.13 * opacity)
        colors.setXYZW(i + 1, 0.9, 1, 1, opacity * (0.38 + spike * 0.51))
      }
      n++
    }
    mesh.visible = n > 0
    if (n) {
      geo.setDrawRange(0, n * N * 6)
      positions.needsUpdate = colors.needsUpdate = true
    }
  }
}
