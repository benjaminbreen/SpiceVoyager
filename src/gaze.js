// Stand back from a landmark while its card is open, and drift slowly past it.
import * as T from 'three'
const { max, min, sin, cos, atan2 } = Math
export function gaze(view, cam, q, low, dt, lift = 0.3) {
  if (!q) {
    view.gaze = 0
    return
  }
  view.gaze = (view.gaze || 0) + dt
  const turn = atan2(q.point.z - q.Z, q.point.x - q.X) + 0.34 * sin(view.gaze * 0.13 + 0.7)
  const range = (q.top * 1.5 + max(q.w, q.d) * 1.15 + 5) / max(0.62, min(1, cam.aspect * 0.8))
  const near = T.MathUtils.smoothstep(view.gaze, 0, 1.7)
  const eye = new T.Vector3(
    q.X + cos(turn) * range,
    low + q.top * 0.72 + range * lift,
    q.Z + sin(turn) * range,
  )
  cam.position.lerp(eye, near)
  cam.lookAt(view.focus.clone().lerp(new T.Vector3(q.X, low + q.top * 0.42, q.Z), near))
  // Leave room for the card, on the left of a wide screen and below on a tall one.
  const wide = cam.aspect > 1.1
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    wide ? -innerWidth * 0.15 * near : 0,
    wide ? innerHeight * 0.03 * near : innerHeight * 0.17 * near,
    innerWidth,
    innerHeight,
  )
  cam.updateProjectionMatrix()
}
