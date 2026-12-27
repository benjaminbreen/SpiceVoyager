import * as T from 'three'
import { smooth } from './coasts.js'
import { group, handheld, oval } from './mesh.js'
import { contact } from './cargo.js'
import { passing } from './citizen.js'
import { worker } from './streetHands.js'
import { bindWorker } from './workerSkin.js'
import { stands } from './standSites.js'
import { trestle, wares } from './standArt.js'

const { abs, cos, sin, hypot, min, max, PI } = Math

// Keep the worker's sculpted face and moving eyelids. A seller seen from
// the road needs fewer facets in the cuffs, earrings, hands and shoes.
function smallSeller(actor, joints) {
  for (const eye of joints) {
    if (eye.position.z < 0.11 || abs(eye.position.x) > 0.087) continue
    eye.clear()
    oval(eye, '#fff1d6', 0, 0, 0.005, 0.034, 0.012, 0.009)
    oval(eye, '#311a17', -0.004 * Math.sign(eye.position.x), 0, 0.013, 0.016, 0.013, 0.006)
  }
  const round = new T.SphereGeometry(1, 5, 3),
    dot = new T.OctahedronGeometry(1)
  actor.traverse((o) => {
    if (!o.isMesh) return
    const { type, parameters: p } = o.geometry
    if (type === 'SphereGeometry' && o.scale.x < 0.19) o.geometry = o.scale.x < 0.014 ? dot : round
    if (type === 'TorusGeometry') o.geometry = new T.TorusGeometry(p.radius, p.tube, 3, 7)
    if (type === 'CylinderGeometry')
      o.geometry = new T.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, 5, 1, p.height < 0.12)
  })
}

function seller(parent, q, i, country, light) {
  const actor = group(parent),
    joints = [actor]
  actor.userData.street = true
  const pose = worker(
    {
      root: actor,
      country,
      joints,
      joint(...args) {
        const o = group(...args)
        joints.push(o)
        return o
      },
    },
    i,
    q.seller,
    q.model,
  )
  // The wrap is the loose joint at the hip. Move it over the knees
  // when the seller crouches, before the legs emerge through the cloth.
  const hem =
    q.model === 5 &&
    joints.find((o) => o.position.lengthSq() === 0 && o.children.length && o.children.every((c) => c.isMesh))
  if (light || handheld) smallSeller(actor, joints)
  const release = bindWorker({ actor, rig: { body: group(actor) } }, joints)
  passing.add(actor)
  return { actor, pose, release, hem }
}

function build(scene, q, i, country, light) {
  const root = group(scene, q.x, q.y + 0.003, q.z)
  root.name = 'Wayside · ' + q.seller
  root.userData.street = true
  root.rotation.y = q.yaw
  const frame = trestle(root, i, q),
    goods = wares(frame, q)
  const { actor, pose, release, hem } = seller(root, q, i, country, light)
  // A banana plant grows over the right end of the Melaka stall.
  // Serve and lift from the clear end, keeping both hands on the lip.
  const serving = i === 10 && !country ? -0.52 : 0
  const shade = contact(root, 1.22)
  shade.scale.y = 0.85
  return {
    root,
    scene,
    q,
    light,
    update(s, a, brush) {
      const t = s.time,
        age = a ? t - a.at : -1
      const lift = a ? t - (a.rightAt ?? a.at + 9) : -12
      const active = age >= 0 && lift < 2
      const forward = active ? a.dx * sin(q.yaw) + a.dz * cos(q.yaw) : 1
      const side = forward < 0 ? -1 : 1
      const across = active ? a.dx * cos(q.yaw) - a.dz * sin(q.yaw) : 0
      // Fall about the feet, meeting the ground first at the rim. Lift
      // in two movements, taking the weight before straightening up.
      const fall = max(0, min(age / 0.449, 1))
      const bounce = age > 0.449 && age < 0.57 ? 0.066 * sin(((age - 0.449) * PI) / 0.121) : 0
      const up = 0.28 * smooth(a?.helped ? 0.22 : 0, 0.75, lift) + 0.72 * smooth(0.56, 1.94, lift)
      const tipped = active ? (fall * (0.31 + 0.69 * fall) - bounce) * (1 - up) : 0
      const tilt = tipped * 1.521
      const edge = q.depth * 0.5 + 0.01
      frame.rotation.set(side * tilt, across * tipped * 0.213, 0, 'YXZ')
      frame.position.set(
        0.129 * tipped * across,
        max(0.32 * sin(tilt), edge * sin(tilt) - 0.618 * cos(tilt)),
        side * edge * (1 - cos(tilt)),
      )
      goods.visible = !active || !(a.spilled ?? age >= 0.18)

      // A brush tips the board about its feet. Goods lag, hop and settle.
      const since = brush?.q === q && !active ? t - brush.at : -1
      const tap = since >= 0 && since < 0.75 ? brush.force * Math.exp(-5.5 * since) : 0
      const glance =
        since >= 0 && since < 1.7
          ? (brush.look ?? 0) * smooth(0, 0.25, since) * (1 - smooth(0.66, 1.7, since))
          : 0
      const rock = tap * sin(24 * since)
      frame.rotation.x += 0.146 * (brush?.z ?? 0) * rock
      frame.rotation.z -= 0.112 * (brush?.x ?? 0) * rock
      const hop = sin(20 * since) * tap
      goods.position.set(
        -0.065 * (brush?.x ?? 0) * hop,
        q.height + 0.094 * Math.abs(hop),
        -0.077 * (brush?.z ?? 0) * hop,
      )
      goods.rotation.z = -0.093 * hop
      // Recoil from the falling frame, look after the cause of the spill,
      // then step to whichever face of the trestle is now uppermost.
      const alarm =
        tap * 2.15 * smooth(0, 0.085, since) + smooth(0, 0.23, age) * (1 - smooth(0.29, 0.88, age))
      const prepare = a?.helped ? smooth(0, 0.38, lift) : smooth(-1.12, -0.15, lift)
      const survey = active ? smooth(0.38, 1.4, age) * (1 - prepare) : 0
      const approach = prepare * (1 - smooth(1.61, 2, lift))
      const grip =
        (a?.helped ? smooth(0.13, 0.49, lift) : smooth(-0.45, 0.03, lift)) * (1 - smooth(1.65, 2, lift))
      const down = grip * (1 - 0.91 * up)
      const check = survey * smooth(3.1, 4, age) * (1 - smooth(4.15, 5.38, age))
      const busy = 0.5 + 0.5 * sin(t * 1.755 + q.x)
      const slide = side < 0 ? -0.78 * tipped + 0.116 * sin(PI * up) : 0.64 * tipped * approach
      const back = 0.112 * alarm + 0.119 * survey
      const offset = serving * (1 - 0.12 * grip)
      actor.position.set(
        frame.position.x + offset * cos(frame.rotation.y) + 0.102 * across * alarm,
        0,
        -0.804 + slide - back - offset * sin(frame.rotation.y),
      )
      actor.rotation.y = frame.rotation.y - serving * (1 - grip) - 0.18 * across * survey + 0.33 * glance
      actor.userData.handsFull = active
      const hands = [-1, 1].map((s) => {
        const handle = s > 0 ? busy * (1 - survey) : 0
        const x = s * (0.314 - 0.124 * handle + (s > 0 ? -0.144 : 0.198) * alarm)
        const y = 0.861 + 0.174 * (s === 1 ? busy : 1 - busy) + (s > 0 ? 0.39 : 0.067) * alarm - 0.21 * check
        const z = 0.371 + 0.078 * sin(2 * t + s) + 0.201 * handle - 0.11 * alarm
        if (!grip) return [x, y, z]
        // Grip the raised plank lip when it has fallen towards the seller.
        // If the underside faces them, the near stretcher is the handhold.
        const p =
          side < 0
            ? new T.Vector3(offset + s * 0.28, q.height + 0.016, edge * (1 - 2 * smooth(0.13, 0.76, up)))
            : new T.Vector3(offset + s * 0.28, 0.148 + 0.523 * up, -0.171 - 0.17 * up)
        actor.worldToLocal(frame.localToWorld(p))
        return [x + grip * (p.x - x), y + grip * (p.y - y + 0.039), z + grip * (p.z - z)]
      })
      const stride = sin(PI * approach)
      pose(t, age * 8, 0.54 * stride, {
        hands,
        drop: 0.048 * busy + 0.235 * alarm + 0.187 * check + 0.241 * down,
        bend: 0.093 + 0.119 * busy + 0.32 * alarm + 0.366 * check + 0.551 * down,
        nod: 0.119 + 0.135 * busy - 0.213 * alarm - 0.175 * down,
        turn:
          (1 - grip) *
          (0.413 * sin(0.75 * t + q.x) + survey * (0.73 * sin(2.67 * age) - 0.26 * across) + 0.55 * glance),
        kick: 0.45 * alarm,
      })
      if (hem) {
        const fold = min(1, down + 0.8 * check + alarm)
        hem.rotation.x = -0.51 * fold
        hem.scale.z = 1 + 0.26 * fold
      }
      shade.position.set(frame.position.x, 0.016, -0.225 + 0.458 * side * tipped)
    },
    dispose() {
      passing.delete(actor)
      release()
      root.removeFromParent()
      frame.traverse((o) => o.geometry?.dispose())
      shade.geometry.dispose()
      shade.material.dispose()
    },
  }
}

// The table and loose bodies use the same place and game clock, including
// when a saved fall is first seen partway through the recovery.
export function wayside(view, scene, game, light, wide, hidden) {
  const s = game.s,
    i = s.port,
    country = !!s.country
  const sites = stands(i, country)
  let shop = view.wayside
  const a = s.topple
  const incident = a && a.port === i && a.country === country ? a : null
  const q = sites[incident?.index ?? 0]
  if (shop && (shop.scene !== scene || shop.q !== q || shop.light !== light)) {
    shop.dispose()
    shop = view.wayside = null
  }
  const visible =
    !!q &&
    !hidden &&
    !s.room &&
    !s.wild &&
    !s.skiff &&
    !game.yard &&
    wide < 0.67 &&
    hypot(s.x - q.x, s.z - q.z) < (light ? 17 : 40)
  if (visible && !shop) shop = view.wayside = build(scene, q, i, country, light)
  if (!shop) return
  shop.root.visible = visible
  if (visible) shop.update(s, incident, game.trestle)
}
