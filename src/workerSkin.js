import * as T from 'three'
import { finish } from './mesh.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Freeze clothing to the moving joints of the player's rig. Keep the hem
// on its own morph targets, even for figures several houses down the road.
export function bindWorker(worker, joints) {
  const { actor, rig } = worker
  const hem = rig.hem
  if (hem) hem.visible = false
  // The worker may have just turned or moved into view.
  actor.updateWorldMatrix(true, true)
  const unplace = actor.matrixWorld.clone().invert()

  // Tools at the counter require a changing grip. Preserve the two small
  // finger meshes on the wrist joints, with their original morph targets.
  const fingers = new Set()
  if (rig.look?.benchName)
    for (const { hand } of rig.arms)
      for (const part of hand.children) if (part.morphTargetInfluences) fingers.add(part)
  const batches = new Map()
  actor.traverseVisible((o) => {
    if (!o.isMesh || fingers.has(o)) return
    let joint = o.parent
    while (joint && !joints.includes(joint)) joint = joint.parent
    const bone = Math.max(0, joints.indexOf(joint))
    const geom = o.geometry.clone(),
      count = geom.attributes.position.count
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(unplace, o.matrixWorld))
    geom.morphAttributes = {}
    // The surfaces are the ones everything else is made of.
    const name = (o.material.map && o.material.userData.finish) || ''
    // Rigid cargo uses one joint per vertex. Drop the character rig's
    // extra attributes before batching parts that share a fabric.
    for (const key of Object.keys(geom.attributes)) {
      if (!['position', 'normal', 'color'].includes(key) && !(name && key === 'uv')) geom.deleteAttribute(key)
    }
    if (!geom.attributes.normal) geom.computeVertexNormals()
    if (name && !geom.attributes.uv)
      geom.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2))
    if (!geom.index) geom.setIndex(Array.from({ length: count }, (_, i) => i))
    if (!geom.attributes.color) {
      const colors = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) o.material.color.toArray(colors, i * 3)
      geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    const indices = new Uint16Array(count * 4),
      weights = new Float32Array(count * 4)
    for (let j = 0; j < count * 4; j += 4) {
      indices[j] = bone
      weights[j] = 1
    }
    geom.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
    geom.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    if (!batches.has(name)) batches.set(name, [])
    batches.get(name).push(geom)
  })
  const skeleton = new T.Skeleton(joints)
  // Leave bone transforms active. The original per-part meshes are no
  // longer needed and their shared source geometries belong to mesh.js.
  const partsToRemove = []
  actor.traverse((o) => {
    if (o.isMesh && o.parent !== hem && !fingers.has(o)) partsToRemove.push(o)
  })
  for (const part of partsToRemove) part.removeFromParent()
  if (hem) hem.visible = true
  const parts = []
  for (const [name, geometries] of batches) {
    const body = new T.SkinnedMesh(mergeGeometries(geometries), finish(name))
    body.bind(skeleton, actor.matrixWorld)
    body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.18)
    body.castShadow = body.receiveShadow = true
    rig.body.add(body)
    parts.push(body)
  }
  return () => {
    actor.removeFromParent()
    for (const part of parts) part.geometry.dispose()
    if (hem) for (const o of hem.children) o.geometry.dispose()
    for (const part of fingers) part.geometry.dispose()
    skeleton.dispose()
  }
}
