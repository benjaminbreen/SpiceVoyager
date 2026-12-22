import * as T from 'three'
import { handheld, group, mesh, oval, box, cyl, ring, rod, bake, cream, wood, surface } from './mesh'
import { floor, ports, dist } from './world'
import { pitchSpeed, releaseY, rise, gravity } from './physics'

let shadeMap
export function contact(root, r) {
  if (!shadeMap) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d'),
      grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#1d0911ed')
    grad.addColorStop(0.46, '#30181787')
    grad.addColorStop(1, '#32191800')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
    shadeMap = new T.CanvasTexture(c)
    shadeMap.colorSpace = T.SRGBColorSpace
  }
  const soft = new T.MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false, opacity: 0.74 })
  // Drawn as though a hand nearer to the eye, so a rise in the ground or a
  // plank's edge cannot cut in and out of it.
  soft.customProgramCacheKey = () => 'contact'
  soft.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n mvPosition.xyz*=1.-.11/max(.5,length(mvPosition.xyz));\n gl_Position=projectionMatrix*mvPosition;',
    )
  }
  const m = mesh(root, new T.PlaneGeometry(r * 2, r * 2), soft)
  m.rotation.x = -Math.PI / 2
  m.castShadow = m.receiveShadow = false
  return m
}
// Lay a contact shadow along the ground, which may slope.
const lie = new T.Vector3(),
  face = new T.Vector3(0, 0, 1)
export function lay(shade, x, y, z, height) {
  shade.position.set(x, y, z)
  if (!height) return shade.quaternion.setFromAxisAngle(lie.set(1, 0, 0), -Math.PI / 2)
  const r = 0.36,
    u = (height(x + r, z) - height(x - r, z)) / (2 * r),
    v = (height(x, z + r) - height(x, z - r)) / (2 * r)
  // A wall or a drop beside the foot is not a slope.
  const flat = Math.hypot(u, v) > 1.4 ? 0 : 1
  shade.quaternion.setFromUnitVectors(face, lie.set(-u * flat, 1, -v * flat).normalize())
}
const templates = new Map()
function model(kind) {
  if (templates.has(kind)) return templates.get(kind)
  const g = new T.Group()
  const timber = surface('teak', '#f4d6b9', 1, 0.69),
    gold = surface('brass', '#f3af50')
  if (kind === 'crate') {
    box(g, timber, 0, 0, 0, 0.692, 0.692, 0.692)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        box(g, wood, a * 0.32, b * 0.32, 0, 0.091, 0.091, 0.727)
        box(g, wood, a * 0.32, 0, b * 0.32, 0.091, 0.697, 0.091)
        box(g, wood, 0, a * 0.32, b * 0.32, 0.697, 0.091, 0.091)
        if (!handheld) for (const c of [-1, 1]) oval(g, gold, a * 0.32, b * 0.32, c * 0.367, 0.018)
      }
      box(g, '#c3884a', 0, 0, a * 0.349, 0.078, 0.817, 0.024).rotation.z = 0.785
      box(g, '#cc8a59', a * 0.349, 0, 0, 0.023, 0.816, 0.079).rotation.x = -0.785
    }
    for (const x of [-0.17, 0.17]) box(g, '#ecb774', x, 0.353, 0, 0.027, 0.013, 0.72)
  } else if (kind === 'cask') {
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8
      const plank = box(
        g,
        surface('teak', j % 2 ? '#cc976c' : '#e4bc94', 0.38, 0.93),
        0.309 * Math.sin(a),
        0,
        0.309 * Math.cos(a),
        0.121,
        0.91,
        0.067,
        a,
      )
      plank.rotation.order = 'YXZ'
    }
    cyl(g, timber, 0, 0, 0, 0.307, 0.307, 0.879, 24)
    for (const y of [-0.414, -0.247, 0.247, 0.414]) {
      cyl(g, surface('brass', '#603f36'), 0, y, 0, 0.356, 0.356, 0.046, 24)
      if (!handheld)
        for (let j = 0; j < 6; j++)
          oval(g, gold, 0.354 * Math.sin(j * 1.047), y, 0.354 * Math.cos(j * 1.047), 0.014)
    }
    cyl(g, wood, 0.16, 0.44, 0, 0.049, 0.047, 0.025)
  } else if (kind === 'ball') {
    oval(g, surface('cane', '#fff5cf', 1, 0.51), 0, 0, 0, 0.201)
    for (let j = 0; j < 3; j++) {
      let band = ring(g, j === 0 ? '#db4620' : '#117378', 0, 0, 0, 0.199, 0.014)
      band.rotation.y = j * 1.047
    }
    ring(g, cream, 0, 0, 0, 0.198, 0.013).rotation.x = Math.PI / 2
  } else if (kind === 'fruit') {
    oval(g, surface('glaze', '#ff9620'), 0, 0, 0, 0.125, 0.118, 0.124)
    oval(g, '#457338', 0.056, 0.114, 0, 0.089, 0.016, 0.044).rotation.z = 0.31
    rod(g, wood, [0, 0.087, 0], [0, 0.152, 0], 0.011)
  } else {
    const tin = kind === 'tin'
    const clay = surface('glaze', tin ? '#df321e' : '#24676a')
    const profile = tin
      ? [
          [0.18, -0.264],
          [0.218, -0.21],
          [0.218, 0.19],
          [0.184, 0.24],
          [0.187, 0.264],
        ]
      : [
          [0.161, -0.4],
          [0.205, -0.36],
          [0.288, -0.128],
          [0.29, 0.007],
          [0.252, 0.104],
          [0.141, 0.205],
          [0.129, 0.337],
          [0.165, 0.365],
          [0.164, 0.397],
        ]
    for (let j = 1; j < profile.length; j++) {
      const [r, y] = profile[j - 1],
        [s, z] = profile[j]
      cyl(g, clay, 0, (y + z) / 2, 0, s, r, z - y, 24)
    }
    const h = tin ? 0.264 : 0.397
    cyl(g, '#311924', 0, h + 0.003, 0, tin ? 0.155 : 0.126, 0.128, 0.009, 24)
    ring(g, gold, 0, h, 0, tin ? 0.174 : 0.143, 0.015).rotation.x = 1.57
    const y = tin ? 0 : -0.06
    cyl(
      g,
      surface(tin ? 'linen' : 'madder', '#ffedd2', 1, 0.146),
      0,
      y,
      0,
      tin ? 0.221 : 0.295,
      tin ? 0.221 : 0.295,
      0.119,
      24,
    )
    for (let s of [-1, 1]) ring(g, gold, 0, y + 0.084 * s, 0, tin ? 0.218 : 0.287, 0.012).rotation.x = 1.57
    if (!tin) for (let s of [-1, 1]) ring(g, clay, s * 0.199, 0.19, 0, 0.096, 0.022).scale.y = 1.24
  }
  bake(g)
  templates.set(kind, g)
  return g
}
export function cargo(root, street) {
  const group3 = group(root)
  // Share the meshes for identical loose objects. Each rigid body still drives its own transform.
  const batches = new Map()
  const list = street.objects.map((o) => {
    if (!batches.has(o.kind)) {
      const count = street.objects.filter((q) => q.kind === o.kind).length
      const parts = model(o.kind).children.map((piece) => {
        const inst = new T.InstancedMesh(piece.geometry, piece.material, count)
        inst.castShadow = inst.receiveShadow = true
        inst.frustumCulled = false
        inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
        group3.add(inst)
        return inst
      })
      batches.set(o.kind, { parts, next: 0 })
    }
    const b = batches.get(o.kind)
    return { parts: b.parts, index: b.next++, shade: contact(group3, o.r * 1.95) }
  })
  const transform = new T.Object3D()
  const arc = group(group3)
  const dots = []
  if (street.ball) {
    for (let i = 0; i < 16; i++) {
      const t = (i + 1) * 0.049
      const h = releaseY + rise * t - gravity * t * t * 0.5
      dots.push(
        oval(
          arc,
          new T.MeshBasicMaterial({ color: i % 2 ? 0xffecba : 0xff844c }),
          0,
          h,
          0.55 + pitchSpeed * t,
          i === 15 ? 0.087 : 0.035,
        ),
      )
    }
    const goal = group(group3, street.goal.x, street.y + 0.025, street.goal.z)
    for (const k of [1, 1.09]) ring(goal, '#ffebc0', 0, 0, 0, k, 0.021).rotation.x = 1.57
    bake(goal)
  }
  return {
    root: group3,
    draw(street, s, apart) {
      arc.visible = !!street.held
      if (arc.visible) {
        const lead = street.carried?.kind === 'jar' ? 0.2 : 0
        arc.position.set(s.x + lead * Math.sin(s.heading), s.y, s.z - lead * Math.cos(s.heading))
        arc.rotation.y = Math.PI - s.heading
      }
      list.forEach(({ parts, index, shade }, j) => {
        const o = street.objects[j],
          p = o.body.position
        transform.position.copy(p)
        transform.quaternion.copy(o.body.quaternion)
        // Barrels are rolled aside while two people bargain on that spot.
        const aside = apart && dist(p, apart) < 1.9
        transform.scale.setScalar(o.broken || aside ? 0 : o.k)
        transform.updateMatrix()
        for (const part of parts) part.setMatrixAt(index, transform.matrix)
        const height = street.room ? 0.065 : floor(s.port, p.x, p.z) + 0.042
        shade.position.set(p.x, height, p.z)
        shade.material.opacity = 0.72 / (1 + Math.max(0, p.y - height - o.h) * 2.6)
        shade.visible = !o.broken && !aside && (!!street.room || dist(p, ports[s.port]) < ports[s.port].r - 5)
      })
      for (const { parts } of batches.values())
        for (const part of parts) part.instanceMatrix.needsUpdate = true
    },
    dispose() {
      for (const { parts } of batches.values()) for (const part of parts) part.dispose()
      group3.removeFromParent()
      list.forEach(({ shade }) => {
        shade.geometry.dispose()
        shade.material.dispose()
      })
      for (const dot of dots) dot.material.dispose()
      for (const o of group3.children) if (o !== arc && o.isGroup) o.traverse((m) => m.geometry?.dispose())
    },
  }
}
export function syncCargo(view, root, street, s, apart) {
  if (view.street !== street) {
    view.cargo?.dispose()
    view.street = street
    view.cargo = street ? cargo(root, street) : null
  }
  view.cargo?.draw(street, s, apart)
}
