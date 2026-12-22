// The shadow map follows the player. If it slides by less than one of its own
// cells, every shadow edge is drawn from a new set of samples and shimmers.
// Moving it in whole cells, measured from a point nearby that seldom changes,
// keeps the edges still while the sun itself moves on smoothly.
import * as T from 'three'
const { round } = Math
const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  d = new T.Vector3()
const FAR = 24

export function plantSun(sun, pos, toSun) {
  const { left, right } = sun.shadow.camera
  const cell = (right - left) / sun.shadow.mapSize.x
  const anchor = (sun.userData.anchor ??= pos.clone())
  if (anchor.distanceToSquared(pos) > FAR * FAR) anchor.copy(pos)
  // The same axes as the light's own camera, which looks back along z.
  z.copy(toSun).normalize()
  x.set(0, 1, 0).cross(z).normalize()
  y.copy(z).cross(x)
  d.subVectors(pos, anchor)
  const a = round(d.dot(x) / cell) * cell,
    b = round(d.dot(y) / cell) * cell,
    c = d.dot(z)
  sun.target.position.copy(anchor).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c)
  sun.position.copy(sun.target.position).add(toSun)
}
