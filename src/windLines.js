import * as T from 'three'
import { waveHeight } from './tide.js'
import { currents, squall } from './world.js'

// The fair wind pickups trace converging streaks just above the wave face.
// Use one dynamic strip batch, with a dim tail and a warm sunlit tip.
export function windLines(scene) {
  const count = currents.length * 7 * 12 * 2
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', position)
  geom.setAttribute('color', color)
  const idx = []
  for (let j = 0; j < count; j += 2) if (j % 24 !== 22) idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  geom.setIndex(idx)
  const ribbons = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  ribbons.frustumCulled = false
  ribbons.renderOrder = 2
  scene.add(ribbons)
  return (s, t) => {
    let k = 0
    const storm = squall(s)
    if (s.port < 0)
      currents.forEach(({ x, z }, i) => {
        if (s.gusts.includes(i) || Math.hypot(s.x - x, s.z - z) > 86) return
        const a = i > 4 ? -0.2 : -1.16,
          c = Math.cos(a),
          b = Math.sin(a)
        for (let j = -3; j <= 3; j++) {
          const f = (t * 0.74 + Math.abs(j) * 0.31 + i * 0.47) % 1
          for (let u = 0; u < 12; u++) {
            const p = u / 11,
              l = -2.3 + f * 3.3 + 1.82 * p - 0.24 * Math.abs(j)
            const side = j * (0.54 - 0.19 * p) + 0.16 * Math.sin(2.2 * f + p * 2.7)
            const px = x + c * side + b * l,
              pz = z - b * side + c * l
            const h = waveHeight(px, pz, t, storm) + 0.122 + 0.16 * p * p
            const w = Math.sin(p * Math.PI) * (0.035 + 0.039 * p)
            const alpha = Math.sin(f * Math.PI) * p
            for (const sign of [-1, 1]) {
              position.setXYZ(k, px + sign * w * c, h + sign * w * 0.61, pz - sign * w * b)
              color.setXYZW(k++, 1, 0.91, 0.46 + 0.41 * (j % 2 === 0), alpha)
            }
          }
        }
      })
    geom.setDrawRange(0, (k / 24) * 66)
    ribbons.visible = k > 0
    if (k) position.needsUpdate = color.needsUpdate = true
  }
}
