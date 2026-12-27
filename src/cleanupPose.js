import { Vector3 } from 'three'
import { reach } from './gesture.js'
import { shapes } from './rigid.js'

const wrist = new Vector3()
const { sin, cos, min, max, atan2, acos, hypot } = Math
// Solve both hands against the moving object's world position, including
// the roll and pitch when it first leaves the ground.
export function cleanupPose(g, p, rig, save) {
  const a = g.cleanup
  if (!a || a.id !== p.id) return false
  if (!rig) return true
  const { hips, head, spine, legs, arms } = rig
  const down = a.bend,
    held = a.job?.carried && g.strayLoad === a.job
  const surprise = a.mode === 'turn' ? sin(Math.PI * min(1, (g.s.time - a.at) / 0.32)) : 0
  const give = !a.job && a.mode === 'lift'
  save(head).rotation.x += 0.36 - 0.21 * down + 0.19 * surprise
  save(spine).rotation.x += 0.94 * down + 0.12 * (held ? 1 : a.pace) - 0.36 * surprise
  spine.rotation.z += 0.09 * down
  save(hips).position.y -= 0.414 * down + 0.06 * surprise
  hips.position.z -= 0.08 * down
  if (down && rig.hem) {
    save(rig.hem).rotation.x -= 0.5 * down
    rig.hem.position.y += 0.23 * down
  }
  if (down)
    for (const { s, thigh, shin, foot } of legs) {
      const z = (s < 0 ? 0.17 : -0.37) * down,
        h = hips.position.y - 0.106
      const bend = acos(min(1, hypot(z, h) / 0.798)),
        tilt = -atan2(z, h) - bend
      save(thigh).rotation.x += (tilt - thigh.rotation.x) * down
      thigh.rotation.z += s * 0.21 * down
      save(shin).rotation.x += (2 * bend - shin.rotation.x) * down
      save(foot).rotation.x += (-tilt - 2 * bend - foot.rotation.x) * down
    }
  const weight = held || give ? 1 : min(1, down * 2 + surprise)
  if (weight) {
    const o = a.item,
      hand = held ? a.job.hand : o
    for (const arm of arms) {
      const side = arm.s
      const width = a.job ? min(0.31, shapes[o.kind].r * 0.92) : 0.078
      const grip = held ? 1 : down
      const off = width * side,
        open = 0.32 * side
      const high = give ? 0.91 + 0.22 * (1 - down) : 0.92
      const forward = give ? 0.52 : 0.36
      wrist.set(
        a.x + forward * sin(a.yaw) + open * cos(a.yaw),
        a.y + high,
        a.z + forward * cos(a.yaw) - open * sin(a.yaw),
      )
      if (grip) {
        wrist.x += (hand.x + off * cos(a.yaw) - wrist.x) * grip
        wrist.y += (hand.y - 0.03 - wrist.y) * grip
        wrist.z += (hand.z - off * sin(a.yaw) - wrist.z) * grip
      }
      save(arm.upper)
      save(arm.lower)
      save(arm.hand)
      reach(arm, spine.worldToLocal(wrist), weight)
    }
  }
  return true
}
