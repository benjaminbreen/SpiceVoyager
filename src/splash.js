import * as T from 'three'
import { rng, seaState } from './world.js'
import { waveHeight } from './tide.js'
import { handheld } from './mesh.js'
import { softPuffs } from './dustArt.js'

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
  // A body going in throws up froth, and leaves a white patch where it went under.
  const froth = softPuffs(scene, 'Froth', handheld ? 40 : 90)
  const white = new T.Color('#f4ffff'),
    pale = new T.Color('#c9eeee')
  const heave = (e, light) => {
    const k = Math.sqrt(e.power),
      wide = e.wide ?? 1
    for (let i = 0; i < (light || handheld ? 14 : 34); i++) {
      const a = R() * 6.283,
        out = R() ** 0.7,
        up = (1.6 + 3.5 * (1 - out) + R() * 1.4) * k * (e.tall ?? 1)
      froth.add({
        t: e.t + R() * 0.05,
        life: 0.75 + R() * 0.45,
        x: e.x + Math.cos(a) * 0.2 * wide,
        y: e.y,
        z: e.z + Math.sin(a) * 0.2 * wide,
        vx: Math.cos(a) * out * 1.5 * k * wide + e.vx * 0.5,
        vz: Math.sin(a) * out * 1.5 * k * wide + e.vz * 0.5,
        up,
        size: (0.24 + 0.3 * R()) * k,
        seed: R(),
        thick: 0.9,
        c: i % 3 ? white : pale,
      })
    }
    for (let i = 0; i < (handheld ? 4 : 9); i++) {
      const a = i * 2.4,
        r = 0.32 * Math.sqrt(i) * wide
      froth.add({
        t: e.t + 0.1 + 0.04 * i,
        life: 1.9 + R() * 1.1,
        flat: true,
        x: e.x + Math.cos(a) * r,
        y: e.y,
        z: e.z + Math.sin(a) * r,
        vx: Math.cos(a) * 0.7,
        vz: Math.sin(a) * 0.7,
        size: (0.7 + 0.5 * R()) * k,
        seed: R(),
        thick: 0.5,
        c: white,
      })
    }
  }
  return (game, s, light, cam) => {
    sheet(game.splashes, s)
    for (const e of game.splashes)
      if (e.kind === 'plunge' && !e.frothed && e.port === s.port) {
        e.frothed = true
        if (s.time - e.t < 0.3) heave(e, light)
      }
    if (s.port < 0) froth.clear()
    froth.draw(s, cam, (p, x, z) => waveHeight(x, z, s.time, seaState(s)))
    let n = 0
    for (const e of game.splashes) {
      const life = s.time - e.t
      if (e.port !== s.port || life < 0 || life > 1.1) continue
      const k = Math.sqrt(e.power),
        count = Math.min(light ? 24 : 60, Math.ceil((light ? 21 : 44) * e.power))
      for (let j = 0; j < count; j++) {
        const d = seed[j],
          t = life - d.lag
        const blob = j % 4 === 0
        const v = d.up * k * (e.tall ?? 1) * (blob ? 0.6 : 1),
          h = t * (v - 6.8 * t)
        if (t < 0 || h < 0) continue
        const a = e.a + d.angle + e.t * 1.46
        const dx = Math.sin(a) * d.speed * k * (e.wide ?? 1) + e.vx
        const dz = Math.cos(a) * d.speed * k * (e.wide ?? 1) + e.vz
        dummy.position.set(e.x + dx * t, e.y + 0.022 + h, e.z + dz * t)
        axis.set(dx, v - 13.6 * t, dz).normalize()
        dummy.quaternion.setFromUnitVectors(up, axis)
        const size =
          d.r * Math.min(1.12, k) * (blob ? 2.2 : 1) * Math.min(1, t * 54) * (1 - (0.72 * t * 6.8) / v)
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
// A foot or a falling body throws one up. A swimmer's hand slides in without it.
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
      if (e.port !== s.port || t < 0 || t > 0.4 * k || e.power < 0.26 || e.kind === 'stroke') continue
      const h = t * (3.32 * k * (e.tall ?? 1) - 8.3 * t)
      // A big entry breaks up into froth, so its sheet stays thin.
      const opacity = Math.min(1, h * 14) * (e.kind === 'plunge' ? 0.26 * Math.max(0, 1 - t / 0.3) : 1)
      const r = (0.092 + 1.24 * t) * k * (e.wide ?? 1)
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
