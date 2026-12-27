// Stand back from a landmark while its card is open, and drift slowly past it.
import * as T from 'three'
import { passing } from './citizen.js'
const { max, min, sin, cos, atan2 } = Math
// Up on the wall, the tower or the highest branch, looking out over the port.
function fromTop(view, cam, q, low, dt) {
  const { yaw, pitch, t } = q.look
  // A tree is wider than its trunk, so look out from above the leaves.
  const tree = /baobab|banyan/i.test(q.type ?? q.name)
  const out = max(q.w, q.d) * 0.5 + (tree ? 2.4 : 0.8),
    high = max(10.5, q.top * (tree ? 1.12 : 0.94) + (tree ? 3.4 : 1.2))
  const eye = new T.Vector3(q.X + sin(yaw) * out, low + high, q.Z - cos(yaw) * out)
  const at = new T.Vector3(eye.x + sin(yaw) * 40, eye.y - 40 * Math.tan(pitch), eye.z - cos(yaw) * 40)
  if (!view.gazeEye) {
    view.gazeEye = cam.position.clone()
    view.gazeAt = view.focus.clone()
  }
  const k = 1 - Math.exp(-dt * (t < 1 ? 5 : 16))
  cam.position.copy(view.gazeEye.lerp(eye, k))
  cam.lookAt(view.gazeAt.lerp(at, k))
  cam.fov = cam.aspect < 0.9 ? 62 : 52
  cam.updateProjectionMatrix()
  view.gaze = 9
}
export function gaze(view, cam, q, low, dt, lift = 0.3) {
  if (!q) {
    view.gaze = 0
    view.gazeEye = null
    return
  }
  if (q.look && !q.look.done) return fromTop(view, cam, q, low, dt)
  view.gaze = (view.gaze || 0) + dt
  const turn = atan2(q.point.z - q.Z, q.point.x - q.X) + 0.34 * sin(view.gaze * 0.13 + 0.7)
  const range = (q.top * 1.5 + max(q.w, q.d) * 1.15 + 5) / max(0.62, min(1, cam.aspect * 0.8))
  const near = T.MathUtils.smoothstep(view.gaze, 0, 1.7)
  const eye = new T.Vector3(
    q.X + cos(turn) * range,
    low + q.top * 0.72 + range * lift,
    q.Z + sin(turn) * range,
  )
  const center = new T.Vector3(q.X, low + q.top * 0.42, q.Z)
  if (view.gazeEye) {
    // Down from the top, without passing the street on the way.
    cam.position.copy(view.gazeEye.lerp(eye, 1 - Math.exp(-dt * 2.6)))
    cam.lookAt(view.gazeAt.lerp(center, 1 - Math.exp(-dt * 3.4)))
  } else {
    cam.position.lerp(eye, near)
    cam.lookAt(view.focus.clone().lerp(center, near))
  }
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

// People passing close to the camera step out of the picture, not through it.
// Their shadows stay on the ground. Someone at the very edge of the sightline
// keeps the state they had, or they would come and go with every breath.
const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
const away = new Map()
function stepOut(root) {
  const kept = away.get(root) ?? away.set(root, new Map()).get(root)
  root.traverse((o) => {
    if (!o.isMesh || o.material === unseen || o.material.isMeshBasicMaterial) return
    kept.set(o, o.material)
    o.material = unseen
  })
}
function stepIn(root) {
  for (const [o, material] of away.get(root) ?? []) if (o.material === unseen) o.material = material
  away.delete(root)
}
// `people` are the ones who keep a place here. Without them, nobody steps aside.
export function clearView(cam, s, people) {
  // Watch can follow a moving worker far from where the player is standing.
  const focus = cam.userData.fieldFocus
  if (focus) {
    s = focus
    people ??= []
    cam.userData.fieldFocus = null
  }
  const ex = cam.position.x,
    ez = cam.position.z,
    dx = s.x - ex,
    dz = s.z - ez,
    len = Math.hypot(dx, dz) || 1
  const stand = new Set()
  if (people && len <= 14 && cam.position.y <= s.y + 9)
    for (const p of [...people, ...passing]) {
      if (!p?.visible || p.userData.handsFull) continue
      const x = p.matrixWorld.elements[12] - ex,
        z = p.matrixWorld.elements[14] - ez,
        out = away.has(p)
      const along = (x * dx + z * dz) / len,
        aside = Math.abs(x * dz - z * dx) / len
      const close = Math.hypot(x, z) < (along > 0 ? (out ? 2.5 : 2.1) : out ? 1.75 : 1.3),
        between = along > 0 && along < len * (out ? 0.8 : 0.72) && aside < (out ? 0.74 : 0.46)
      if (close || between) stand.add(p)
    }
  for (const p of [...away.keys()]) if (!stand.has(p)) stepIn(p)
  for (const p of stand) stepOut(p)
}
