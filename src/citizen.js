import { group } from './mesh.js'
import { actors } from './factors.js'
import { appearance } from './appearance.js'
import { traveller } from './people.js'
import { distantWalker } from './distant.js'
import { bindWorker } from './workerSkin.js'
import { contact } from './cargo.js'
import { Vector3 } from 'three'
import { reach } from './gesture.js'

// The same joints drive both the detailed walker and the batched skin.
export const contactRigs = new WeakMap()

export function citizen(scene, person, street = false) {
  const p = appearance(typeof person === 'string' ? actors[person] : person)
  p.street = street
  const npc = traveller(scene, p, p.id, p.seed)
  contactRigs.set(npc.actor, npc.rig)
  if (street) {
    npc.animate(0)
    npc.release = bindWalker(npc)
  }
  return npc
}

function bindWalker(worker) {
  const { hips, spine, head, eyes, legs, arms, flaps } = worker.rig
  return bindWorker(worker, [
    spine,
    hips,
    head,
    ...eyes,
    ...(worker.rig.look?.benchName ? worker.rig.pupils : []),
    ...arms.flatMap((a) => [a.upper, a.lower, a.hand]),
    ...legs.flatMap((l) => [l.thigh, l.shin, l.foot]),
    ...(flaps ?? []).map((f) => f.flap),
    ...(worker.rig.basket ? [worker.rig.basket] : []),
  ])
}

// Keep the original walker and skin. The basket has its own joint so the
// loose basket can take its place without building a second pedestrian.
function gatherFruit(rig, a, state) {
  const { hips, spine, head, body, hem, arms, legs } = rig
  const now = state.time
  const age = Math.max(0, now - a.at)
  const shock = age < 0.73 ? Math.sin((Math.PI * age) / 0.73) : 0
  const side = Math.sin((a.recoil ?? a.yaw) - a.yaw)
  const down = a.bend ?? 0
  const finish = a.ready == null ? 0 : Math.min(1, (now - a.ready) / 0.7)
  hips.position.y -= 0.435 * down + 0.102 * shock
  hips.position.z -= 0.068 * down
  spine.rotation.x += 0.12 + 1.02 * down - 0.49 * shock
  spine.rotation.z -= 0.34 * side * shock + 0.092 * down
  head.rotation.x += 0.36 - 0.49 * shock - 0.18 * down
  head.rotation.y += Math.sin(2.72 * age) * (1 - down) * 0.34
  // Fold the robe over the raised knee, and brace the other leg behind.
  hem.scale.y = Math.min(1, (hips.position.y - 0.038) / rig.look.hem)
  hem.scale.z = 1 + 0.48 * down
  hem.rotation.x = -0.32 * down
  for (const { s, thigh, shin, foot } of legs) {
    const weight = down + shock
    if (!weight) continue
    const z = (s < 0 ? 0.16 : -0.42) * down + s * 0.22 * shock
    const h = hips.position.y - 0.106
    const bend = Math.acos(Math.min(1, Math.hypot(z, h) / 0.798))
    const tilt = -Math.atan2(z, h) - bend
    thigh.rotation.x += (tilt - thigh.rotation.x) * weight
    thigh.rotation.z += s * 0.19 * down
    shin.rotation.x += (2 * bend - shin.rotation.x) * weight
    foot.rotation.x += (-tilt - 2 * bend - foot.rotation.x) * weight
  }
  // One hand steadies the load while the other closes on the fruit at
  // the bottom of the kneel. Solve in torso space after the body bends.
  const target =
    down &&
    state.waters?.[a.country ? 'inland' : 'loose']?.find((o) => o.incident === a.id && o.item === a.target)
  const wrist = new Vector3()
  const full = a.basket != null || a.recovered > 0
  for (const arm of arms) {
    const grip = full && arm.s < 0 ? 1 : Math.min(1, shock * 3 + down * 3 + (full ? finish : 0))
    if (!grip) continue
    if (arm.s > 0) {
      wrist.set(0.23 + 0.31 * shock, 0.82 + 0.5 * shock, 0.25)
      if (target) {
        const item = new Vector3(target.x, target.y + 0.04, target.z)
        wrist.lerp(body.worldToLocal(item), down)
      } else if (down) wrist.lerp(new Vector3(0.07, 0.1, 0.51), down)
    } else wrist.set(-0.33 - 0.23 * shock, 0.95 + 0.43 * shock - 0.38 * down, 0.33)
    if (full && finish) wrist.lerp(new Vector3(0.223 * arm.s, 0.96, 0.39), finish)
    reach(arm, spine.worldToLocal(body.localToWorld(wrist)), grip)
  }
}

// Everyone made by `passer`, and what they carry, so the camera can see past them.
export const passing = new Set()
// Keep detailed joints and the same walking animation as the hero. Merge
// static parts for people passing by, leaving speakers free to articulate.
export function passer(scene, look) {
  const root = group(scene)
  passing.add(root)
  root.userData.resident = look.key
  root.userData.loaded = !!look.work && look.work !== 'none'
  root.userData.street = true
  const { skin, coat, hair, sash } = look
  const shadow = contact(root, 0.58)
  shadow.position.y = 0.029
  let distant, worker, release
  return {
    root,
    look,
    move(t, phase, speed, near, glance = 0, pose, motion) {
      root.userData.pace = speed
      root.userData.phase = phase
      if (!near) {
        distant ??= distantWalker(root, skin, coat, hair, sash, look)
        distant.root.scale.fromArray(look.scale)
        distant.root.visible = true
        distant.step(t, phase, speed, motion?.wrist)
      } else if (!worker) {
        worker = traveller(root, look, look.id, look.seed)
        contactRigs.set(root, worker.rig)
        worker.animate(t, phase, speed)
        release = bindWalker(worker)
      }
      shadow.visible = near
      if (distant) distant.root.visible = !near
      if (worker) worker.actor.visible = near
      root.userData.detailed = near
      if (!near) return
      worker.animate(t, phase, speed, false, 0, 0, false, motion)
      const rig = worker.rig
      if (rig.basket) {
        if (motion?.spill) return gatherFruit(rig, motion.spill, motion.state)
        rig.hem.scale.set(1, 1, 1)
        rig.hem.rotation.x = 0
      }
      rig.head.rotation.y += glance
      pose?.(rig)
    },
    dispose() {
      passing.delete(root)
      release?.()
      distant?.root.traverse((m) => m.geometry?.dispose())
      shadow.geometry.dispose()
      shadow.material.dispose()
      root.removeFromParent()
    },
  }
}

export function retire(npc) {
  if (npc.release) {
    npc.release()
    return
  }
  npc.actor.traverse((o) => {
    if (o.geometry?.attributes.color || o.geometry?.type === 'TubeGeometry') o.geometry.dispose()
  })
  npc.actor.removeFromParent()
}
