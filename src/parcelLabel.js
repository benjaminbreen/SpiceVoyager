import * as T from 'three'
import { box, group, rod } from './mesh.js'
import { ownerStrokes } from './cargoMarks.js'

// Stamp the cloth once as a new parcel is made, before its meshes are merged.
// Locate the front of the actual stack, including any turned or open packages.
export function tieLabel(root, kind, scale = 1) {
  const front = new T.Vector3()
  front.z = -Infinity
  const point = new T.Vector3()
  function visit(o, matrix) {
    o.updateMatrix()
    const local = new T.Matrix4().multiplyMatrices(matrix, o.matrix)
    const pos = o.geometry?.attributes.position
    if (pos)
      for (let j = 0; j < pos.count; j++) {
        point.fromBufferAttribute(pos, j).applyMatrix4(local)
        if (point.z > front.z && point.y > 0.085 * scale) front.copy(point)
      }
    for (const child of o.children) visit(child, local)
  }
  visit(root, new T.Matrix4())
  if (!isFinite(front.z)) return
  const g = group(root, front.x * 0.72, Math.max(scale * 0.125, front.y - 0.045 * scale), front.z + 0.009)
  g.rotation.z = kind === 'buy' ? -0.11 : 0.09
  g.scale.setScalar(scale)
  const ink = kind === 'share' ? '#ad291d' : kind === 'carry' ? '#204354' : '#442512'
  box(g, '#eddaac', 0, 0, 0, 0.176, 0.223, 0.008)
  box(g, ink, 0, 0.093, 0.005, 0.175, 0.019, 0.004)
  rod(g, '#af8052', [0, 0.1, 0], [0, 0.15, -0.195], 0.007)
  const pt = ([x, y]) => [(x - 12) * 0.006, (10 - y) * 0.006, 0.006]
  for (const line of ownerStrokes(kind)) {
    for (let i = 1; i < line.length; i++) rod(g, ink, pt(line[i - 1]), pt(line[i]), 0.007, 0.007, 4)
  }
}
