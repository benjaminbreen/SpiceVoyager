import * as T from 'three'
import { group, cloth, rod, oval, bake } from './mesh'
import { skyway } from './kites'

function paper(parent, ghost) {
  const root = group(parent)
  const a = [0, 0.69, 0],
    b = [0.53, 0.06, -0.06],
    c = [0, -0.85, 0],
    d = [-0.53, 0.06, -0.06],
    o = [0, 0, 0.1]
  const points = [a, b, c, d]
  const colors = ghost
    ? ['#82fff4', '#21979c', '#c1fff2', '#3089a7']
    : ['#fa4c2b', '#ffaf59', '#9f1230', '#ffebaf']
  for (let i = 0; i < 4; i++) {
    const p = points[i],
      q = points[(i + 1) % 4]
    cloth(root, colors[i], [p, q, o], [[0, 1, 2]])
    rod(root, '#ffe1a1', p, q, 0.014)
  }
  rod(root, '#623829', a, c, 0.017)
  rod(root, '#623829', b, d, 0.017)
  oval(root, '#ffcd78', 0, 0, 0.108, 0.089, 0.089, 0.031, true)
  for (let i = 0; i < 4; i++) {
    const z = i * 0.163,
      y = -0.88 - 0.17 * i,
      x = 0.055 * Math.sin(i * 2)
    rod(root, '#fddba0', [x, y, z], [0.055 * Math.sin(2 * i + 2), y - 0.17, z + 0.163], 0.013)
    for (let side of [-1, 1])
      cloth(
        root,
        colors[i],
        [
          [x, y, z],
          [x + 0.128 * side, y + 0.06, z],
          [x + 0.128 * side, y - 0.059, z],
        ],
        [[0, 1, 2]],
      )
  }
  bake(root)
  return root
}
export function kiteArt(scene) {
  const root = group(scene)
  const kites = skyway().map((gate, i) => {
    const o = paper(root, false)
    const hoop = new T.Mesh(
      new T.RingGeometry(0.88, 1.04, 48),
      new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xffc744 }),
    )
    root.add(hoop)
    const landing = group(root)
    const right = [Math.cos(gate.aim), Math.sin(gate.aim)]
    // Slender poles mark the takeoff line on either side of the lane.
    for (const side of [-1, 1]) {
      const x = gate.lip.x + side * right[0] * 0.99,
        z = gate.lip.z + side * right[1] * 0.99
      const y = gate.lip.y
      rod(landing, '#70391e', [x, y - 0.74, z], [x, y + 1.43, z], 0.034)
      for (let n = 0; n < 3; n++) {
        const h = y + 1.43 - n * 0.22
        cloth(
          landing,
          n === 1 ? '#fff0c0' : '#ec3e24',
          [
            [x, h, z],
            [x + right[0] * side * 0.53, h - 0.17, z + right[1] * side * 0.53],
            [x, h - 0.22, z],
          ],
          [[0, 1, 2]],
        )
      }
    }
    bake(landing)
    return { o, hoop, landing, gate }
  })
  const ghost = paper(root, true)
  ghost.scale.setScalar(0.52)
  const point = new T.Vector3()
  const count = 60
  const beads = new T.InstancedMesh(
    new T.OctahedronGeometry(0.078),
    new T.MeshBasicMaterial({ color: 0xffe9ad }),
    count,
  )
  beads.frustumCulled = false
  root.add(beads)
  const bead = new T.Object3D()
  return (k, s, cam, t) => {
    root.visible = !!k && !k.finished
    if (!root.visible) return
    for (const [j, { o, hoop, landing, gate }] of kites.entries()) {
      const { goal, lip, aim } = gate
      o.visible = j >= k.index
      landing.visible = hoop.visible = j === k.index && !k.air
      if (!o.visible) continue
      const f = t * 3.1 + j * 3
      o.position.set(
        goal.x + 0.72 * Math.cos(aim),
        goal.y + 2.92 + 0.12 * Math.sin(f),
        goal.z + 0.72 * Math.sin(aim),
      )
      o.quaternion.copy(cam.quaternion)
      o.rotateZ(Math.sin(f) * 0.22 + 0.15)
      o.scale.setScalar(j === k.index ? 1 : 0.51)
      hoop.position.set(lip.x, lip.y + 0.47, lip.z)
      hoop.rotation.set(-Math.PI * 0.5, 0, 0)
      hoop.material.color.set(k.margin < 1.04 ? 0x66ffbd : 0xffaf54)
      if (!hoop.visible) continue
      for (let i = 0; i < count; i++) {
        const v = (i / count + t * 0.29) % 1
        const high = 1.32 * Math.sin(v * Math.PI) + 0.47
        bead.position.set(
          T.MathUtils.lerp(lip.x, goal.x, v),
          T.MathUtils.lerp(lip.y, goal.y, v) + high,
          T.MathUtils.lerp(lip.z, goal.z, v),
        )
        bead.scale.setScalar(i % 5 === 0 ? 1 : 0.43)
        bead.updateMatrix()
        beads.setMatrixAt(i, bead.matrix)
      }
      beads.instanceMatrix.needsUpdate = true
    }
    beads.visible = !k.air
    const path = s.kiteBest?.trace
    const u = k.elapsed * 12,
      i = Math.floor(u)
    ghost.visible = !!path && i + 1 < path.length
    if (ghost.visible) {
      ghost.position
        .fromArray(path[i])
        .lerp(point.fromArray(path[i + 1]), u - i)
        .multiplyScalar(0.01)
      ghost.position.y += 2.68
      ghost.position.x -= 0.92 * Math.cos(s.yaw)
      ghost.position.z -= 0.92 * Math.sin(s.yaw)
      ghost.quaternion.copy(cam.quaternion)
      ghost.rotateZ(Math.sin(5 * t) * 0.31)
    }
  }
}
