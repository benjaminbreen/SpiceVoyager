import * as T from 'three'
import { height, site } from './coasts.js'
import { handheld } from './mesh.js'
import { groves } from './groves.js'
const { abs, sin, cos } = Math
import { receiveSun } from './goaLight.js'
import { paving } from './paving.js'
function relief(i) {
  const xyz = [],
    rgb = [],
    idx = [],
    color = new T.Color()
  const step = handheld ? 8.5 : i === 1 ? 4 : 3,
    w = 1020 / step + 1
  for (let v = -381; v <= 381; v += step)
    for (let u = -510; u <= 510; u += step) {
      const h = height(i, u, v)
      const n = xyz.length / 3,
        p = site(i, u, v)
      xyz.push(p.x, h, p.z)
      const steep = abs(height(i, u + 2, v) - h) + abs(height(i, u, v + 2) - h)
      color.set(h < 0.84 ? 0xeabc84 : steep > 2.27 ? 0x925438 : i === 1 ? 0x628037 : i ? 0xbd8150 : 0x9f9e40)
      const f =
        0.86 +
        0.11 * sin(0.13 * u + v * 0.14) +
        0.129 * cos(v * 0.061 - u * 0.074) +
        0.059 * sin(u * 1.22 + v)
      color.multiplyScalar(f)
      rgb.push(color.r, color.g, color.b)
      if (u === -510 || v === -381) continue
      if (h < -3 && xyz[(n - 1) * 3 + 1] < -3 && xyz[(n - w) * 3 + 1] < -3 && xyz[(n - w - 1) * 3 + 1] < -3)
        continue
      if (i === 1) idx.push(n - w - 1, n - w, n - 1, n - 1, n - w, n)
      else idx.push(n - w - 1, n - 1, n - w, n - 1, n, n - w)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const focus = { value: new T.Vector3() },
    mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.customProgramCacheKey = () => 'hills-' + i
  mat.onBeforeCompile = (s) => {
    s.uniforms.focus = focus
    if (i === 1) {
      paving(s, true)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb=street(diffuseColor.rgb,streetPoint);',
      )
    }
    if (i !== 1) receiveSun(s, 0.92)
    s.vertexShader =
      'uniform vec3 focus;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    transformed.y-=.09+(1.-smoothstep(focus.y*.57,focus.y,distance(position.xz,focus.xz)))*5.5;`,
      )
  }
  // Share vertices and smooth normals between patches. A compact index
  // buffer and explicit bounds let Three reject hills behind the camera.
  const root = new T.Group(),
    chunks = new Map()
  for (let k = 0; k < idx.length; k += 3) {
    const j = idx[k] * 3
    const key = Math.floor(xyz[j] / 178) * 64 + Math.floor(xyz[j + 2] / 178)
    if (!chunks.has(key)) chunks.set(key, [])
    chunks.get(key).push(idx[k], idx[k + 1], idx[k + 2])
  }
  for (const indices of chunks.values()) {
    const patch = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(geo.attributes)) patch.setAttribute(name, attr)
    patch.setIndex(indices)
    const box = new T.Box3()
    const v = new T.Vector3()
    for (const index of indices) box.expandByPoint(v.fromArray(xyz, index * 3))
    box.min.y -= 6
    patch.boundingSphere = box.getBoundingSphere(new T.Sphere())
    root.add(new T.Mesh(patch, mat))
  }
  root.userData.focus = focus
  return root
}

export function riverland(scene) {
  const charts = []
  return (s, i, wide, light) => {
    if (!charts[i]) {
      const land = relief(i),
        canopy = groves(i)
      scene.add(land, canopy)

      charts[i] = { land, canopy }
    }
    charts.forEach(({ land, canopy }, j) => {
      land.visible = canopy.visible = i === j
      if (i === j) land.userData.focus.value.set(wide > 0.48 ? 5000 : s.x, light ? 45 : 103, s.z)
    })
    const trees = charts[i].canopy
    if (handheld)
      for (const branch of trees.children) {
        const geo = branch.userData.canopy
        if (!geo) continue
        const { center, radius } = branch.boundingSphere
        const d = Math.hypot(center.x - s.x, center.z - s.z) - radius
        branch.geometry = light && (wide > 0.36 || d > 65) ? geo.farLeaf : geo.leaf
      }
    return trees
  }
}
