import * as T from 'three'
import { landHeight } from './coasts.js'
import { rng } from './world.js'

// Clumps of shell, dark seed pods and ribbons of wrack accumulate at the upper
// limit of the wash. Small, low-relief pieces keep the larger collectibles legible.
export function wrack(scene, port, patch, u, v) {
  const random = rng(1007 + port * 78011 + u * 431 + v)
  const verts = [],
    colors = []
  const palette = [
    '#d6a173',
    '#955436',
    '#fff3ca',
    '#ca7750',
    '#73412a',
    '#f2dac1',
    '#73522f',
    '#8e7b37',
  ].map((c) => new T.Color(c))
  const { sin, cos, PI } = Math
  function point(x, y, z, c, k) {
    verts.push(x, y, z)
    colors.push(c.r * k, c.g * k, c.b * k)
  }
  const xy = patch.geometry.attributes.position
  for (let n = 0; n < xy.count; n++) {
    const y = xy.getY(n)
    if (y < -0.23 || y > 0.94 || random() > 0.23) continue
    const x = xy.getX(n),
      z = xy.getZ(n)
    const dx = landHeight(port, x + 0.4, z) - landHeight(port, x - 0.4, z)
    const dz = landHeight(port, x, z + 0.4) - landHeight(port, x, z - 0.4)
    const dir = Math.atan2(dx, -dz)
    const count = 2 + Math.floor(13 * random())
    for (let j = 0; j < count; j++) {
      const offset = random() * 1.95 - 0.975
      const X = x + offset * cos(dir) + 0.37 * (random() - 0.5),
        Z = z + offset * sin(dir) + 0.37 * (random() - 0.5)
      const Y = landHeight(port, X, Z)
      if (Y < -0.22 || Y > 0.93) continue
      const leaf = random() < 0.15
      const tint = palette[leaf ? 6 + Math.floor(random() * 2) : Math.floor(random() * 6)]
      const yaw = dir + (random() - 0.5) * (leaf ? 1.25 : PI * 2)
      const l = leaf ? 0.075 + random() * 0.21 : 0.019 + 0.065 * random() ** 2
      const w = leaf ? 0.013 + random() * 0.014 : l * (0.49 + 0.48 * random())
      const h = leaf ? 0.019 : 0.01 + w * random() * 0.51
      const a = sin(yaw),
        b = cos(yaw)
      const sides = leaf ? 5 : 8
      const rim = []
      for (let k = 0; k < sides; k++) {
        const t = (2 * PI * k) / sides,
          r = 0.76 + 0.34 * random()
        const xx = X + r * (cos(t) * l * b - sin(t) * w * a),
          zz = Z + r * (cos(t) * l * a + sin(t) * w * b)
        rim.push([xx, landHeight(port, xx, zz) + 0.008, zz])
      }
      for (let k = 0; k < sides; k++) {
        const light = 0.8 + 0.18 * cos((k * 2 * PI) / sides)
        point(X, Y + h + 0.012, Z, tint, 1.12)
        point(...rim[k], tint, light * 0.76)
        point(...rim[(k + 1) % sides], tint, light)
      }
    }
  }
  if (!verts.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  scene.add(m)
  return m
}
