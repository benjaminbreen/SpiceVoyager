import { group } from './mesh.js'
import { actors } from './factors.js'
import { appearance } from './appearance.js'
import { traveller } from './people.js'
import { distantWalker } from './distant.js'
import { bindWorker } from './workerSkin.js'
import { contact } from './cargo.js'

export function citizen(scene, person, street = false) {
  const p = appearance(typeof person === 'string' ? actors[person] : person)
  p.street = street
  const npc = traveller(scene, p, p.id, p.seed)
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
    ...arms.flatMap((a) => [a.upper, a.lower, a.hand]),
    ...legs.flatMap((l) => [l.thigh, l.shin, l.foot]),
    ...(flaps ?? []).map((f) => f.flap),
  ])
}

// Everyone made by `passer`, and what they carry, so the camera can see past them.
export const passing = new Set()
// Keep detailed joints and the same walking animation as the hero. Merge
// static parts for people passing by, leaving speakers free to articulate.
export function passer(scene, look) {
  const root = group(scene)
  passing.add(root)
  root.userData.resident = look.key
  root.userData.street = true
  const { skin, coat, hair, sash } = look
  const shadow = contact(root, 0.58)
  shadow.position.y = 0.029
  let distant, worker, release
  return {
    root,
    look,
    move(t, phase, speed, near, glance = 0, pose, motion) {
      if (!near) {
        distant ??= distantWalker(root, skin, coat, hair, sash, look)
        distant.root.scale.fromArray(look.scale)
        distant.root.visible = true
        distant.step(t, phase, speed)
      } else if (!worker) {
        worker = traveller(root, look, look.id, look.seed)
        worker.animate(t, phase, speed)
        release = bindWalker(worker)
      }
      shadow.visible = near
      if (distant) distant.root.visible = !near
      if (worker) worker.actor.visible = near
      root.userData.detailed = near
      if (!near) return
      worker.animate(t, phase, speed, false, 0, 0, false, false, motion)
      worker.rig.head.rotation.y += glance
      pose?.(worker.rig)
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
