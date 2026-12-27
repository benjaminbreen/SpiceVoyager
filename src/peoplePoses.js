// The camera already tracks pedestrians. Some roots carry several
// people, e.g. the two ends of a litter. Keep a marker for each pair of feet.
import { Quaternion, Vector3 } from 'three'
import { passing, contactRigs } from './citizen.js'
import { openStep } from './peopleContact.js'
import { cleanupPose } from './cleanupPose.js'
const { abs, sin, exp, min, hypot } = Math

const groups = new WeakMap()
export function markWorker(root, body, lift = 0, rig) {
  if (!groups.has(root)) groups.set(root, new Map())
  const actors = groups.get(root)
  actors.set(body, lift)
  if (rig) contactRigs.set(body, rig)
  return () => actors.delete(body)
}

function age(s, h) {
  return h && h.port === s.port && h.country === !!s.country ? s.time - h.at : -1
}

// The face and blink take their cue from the first shock.
export function shoulder(g) {
  const t = age(g.s, g.shoulder)
  return t >= 0 && t < 0.36 ? g.shoulder.force * 0.45 * min(1, t * 17) * (1 - t / 0.36) : 0
}

const world = new Vector3(),
  dir = new Vector3(),
  turn = new Quaternion()

// The handoff, expression and gait poses must not inherit an extra rotation
// at each frame. Only save transforms when a contact is actually in progress.
function save(f, bone) {
  const row = (f.rest[f.n] ??= { p: new Vector3(), q: new Quaternion() })
  f.n++
  row.bone = bone
  row.p.copy(bone.position)
  row.q.copy(bone.quaternion)
  return bone
}

// A quick compression, a balancing step and a smaller counter-movement.
// A hand already holding a basket or a tool should not wave out to the side.
function brace(f, actor, rig, h, t, player, busy) {
  if (t < 0 || t >= 0.56 || !actor?.visible) return
  const k = h.force * (player ? 0.78 : 1) * (h.sleeve ? 0.86 : 1)
  const tilt = k * sin(10.9 * t) * exp(-4.35 * t) * min(1, (0.56 - t) * 9)
  const step = k * sin(5.61 * t) ** 2
  const sign = player ? 1 : -1
  if (!rig || actor.userData.detailed === false) {
    const axis = dir.set(h.nz * sign, 0, -h.nx * sign)
    axis.applyQuaternion(actor.parent.getWorldQuaternion(turn).invert())
    save(f, actor).quaternion.premultiply(turn.setFromAxisAngle(axis, tilt * 0.32))
    return
  }
  dir.set(sign * h.nx, 0, sign * h.nz).applyQuaternion(actor.getWorldQuaternion(turn).invert())
  const side = dir.x,
    forward = dir.z
  const { hips, spine, head, legs, arms } = rig
  const guard = busy || rig.working || rig.basket || actor.userData.handsFull || actor.userData.loaded
  const sway = tilt * (guard ? 0.59 : 1)
  save(f, hips).position.y -= 0.046 * step
  hips.rotation.y += 0.14 * side * sway
  save(f, spine).rotation.x += 0.46 * forward * sway
  spine.rotation.z -= 0.47 * side * sway
  spine.rotation.y -= 0.31 * side * sway
  save(f, head).rotation.x -= 0.22 * forward * tilt
  head.rotation.z += 0.29 * side * tilt
  head.rotation.y -= 0.43 * side * step
  for (const l of legs) {
    const foot = l.foot ?? l.shoe,
      shin = l.shin ?? l.knee
    const knee = (l.s * side > 0 ? 0.37 : 0.19) * step
    const thigh = save(f, l.thigh ?? l.hip)
    thigh.rotation.x -= knee * 0.5 + forward * sway * l.s * 0.12
    thigh.rotation.z += side * sway * 0.12
    save(f, shin).rotation.x += knee
    save(f, foot).rotation.x -= knee * 0.5 - forward * sway * l.s * 0.12
  }
  if (!guard)
    for (const a of arms) {
      const lift = (a.s * side > 0 ? 0.67 : 0.34) * tilt
      save(f, a.upper).rotation.z += a.s * lift
      a.upper.rotation.x -= 0.34 * tilt
      save(f, a.lower).rotation.x -= 0.63 * tilt
    }
}

// After bracing, glance at the person just passed. A free hand opens
// towards them, then drops. A worker keeps both hands on the job.
function apology(f, p, actor, rig, time) {
  const h = p?.reply
  if (!h || !rig || actor.userData.detailed === false) return
  const t = time - h.at
  if (t < 0.09 || t >= 1.62) return
  const k = min(1, (t - 0.09) * 4.1, (1.62 - t) * 1.89)
  const r = k * k * (3 - 2 * k)
  const to = f.near.get(h.id)
  const dx = (to?.x ?? h.x) - p.x,
    dz = (to?.z ?? h.z) - p.z
  dir.set(dx, 0, dz).applyQuaternion(actor.getWorldQuaternion(turn).invert())
  const face = Math.atan2(dir.x, dir.z)
  const side = h.side ?? (face < 0 ? -1 : 1)
  if (abs(face) > 0.52) h.side = side
  const toward = min(1, abs(face) * 0.73) * side * r
  const free = !rig.working && !rig.basket && !p.handsFull && !p.working
  const nod = sin(Math.PI * min(1, (t - 0.09) / 0.85)) ** 2
  save(f, rig.head).rotation.y += 0.84 * toward
  rig.head.rotation.x += 0.26 * nod + (h.animal ? 0.46 * r : 0)
  save(f, rig.spine).rotation.y += (free ? 0.59 : 0.16) * toward
  if (!free) return
  rig.spine.rotation.x += 0.095 * nod
  const arm = rig.arms.find((a) => a.s === side)
  if (!arm) return
  const raise = sin(Math.PI * min(1, (t - 0.09) / 1.19)) ** 2
  save(f, arm.upper).rotation.z += side * 0.57 * raise
  arm.upper.rotation.x -= (h.animal ? 0.38 : 0.72) * raise
  save(f, arm.lower).rotation.x -= (h.animal ? 0.3 : 1.36) * raise
  save(f, arm.hand).rotation.z += 0.79 * side * raise
}

// Short yielding step from the nominal path. The same displaced coordinates
// are read by movement, watch, cargo and rendering. Never step into a wall.
function yieldToHit(g, actor, point, rig, t) {
  const h = point.jostle
  const constrained = rig?.working || actor.userData.handsFull || actor.userData.contactRadius
  const amplitude = h.force * (constrained ? 0.105 : 0.286) * (h.sleeve ? 0.66 : 1)
  const dx = -h.nx + h.nz * h.drag * 0.73,
    dz = -h.nz - h.nx * h.drag * 0.73
  let d = amplitude * (18.5 * t) * exp(-6.8 * t) * min(1, (0.78 - t) * 5)
  while (d > 0.002 && !openStep(g.s, point.x + d * dx, point.z + d * dz)) d *= 0.5
  if (d > 0.002) {
    point.x += d * dx
    point.z += d * dz
  }
  brace(g.footTraffic, actor, rig, h, t, false, false)
}

function record(g, scene, actor, lift) {
  const s = g.s
  for (let a = actor; a !== scene; a = a.parent) if (!a?.visible) return
  const p = actor.parent === scene ? actor.position : actor.getWorldPosition(world)
  if (abs(s.x - p.x) > 12 || abs(s.z - p.z) > 12 || abs(s.y - p.y + lift) > 2.7) return
  const f = g.footTraffic
  const data = actor.userData,
    lane = data.crowd,
    rig = contactRigs.get(actor)
  let point = f.near.get(actor.id)
  if (!point) {
    const worker = actor.parent.userData.fieldWorker
    const key = data.resident ?? lane ?? (worker != null ? 'field-' + worker : actor.name || actor.id)
    point = { id: actor.id, actor, worker, key, radius: data.contactRadius ?? 0.58, sx: 0, sz: 0 }
    f.near.set(actor.id, point)
  }
  const x0 = point.x,
    z0 = point.z
  const witness = lane && g.civilians?.get(lane)
  point.lane = lane
  point.basket = !!witness?.basket && witness.time === s.time
  point.handsFull = !!(data.loaded || data.handsFull || actor.parent.userData.handsFull || rig?.basket)
  point.working = !!rig?.working || !lane || lane.startsWith('factor-') || lane.startsWith('quay-')
  point.pace = data.pace
  point.phase = data.phase
  point.yaw = actor.rotation.y
  point.x = p.x
  point.y = p.y - lift
  point.z = p.z
  point.busy = !!(lane && (s.spill?.lane === lane || g.fleeing?.[lane]))
  if (!point.busy && cleanupPose(g, point, rig, f.save)) {
    point.busy = true
    const dest = actor.parent === scene ? actor.position : actor.getWorldPosition(world)
    point.x = dest.x
    point.y = dest.y - lift
    point.z = dest.z
    point.yaw = actor.rotation.y
  }
  const dx = point.x - point.routeX,
    dz = point.z - point.routeZ
  const steady = f.elapsed > 0 && dx * dx + dz * dz < (f.elapsed * 8) ** 2
  point.walkX = steady ? dx / f.elapsed : 0
  point.walkZ = steady ? dz / f.elapsed : 0
  point.routeX = point.x
  point.routeZ = point.z
  if (point.busy || dx * dx + dz * dz > 1.44) point.sx = point.sz = 0
  if (!point.busy) {
    point.x += point.sx
    point.z += point.sz
    const t = age(s, point.jostle)
    if (t >= 0 && t < 0.78) yieldToHit(g, actor, point, rig, t)
    if (point.x !== point.routeX || point.z !== point.routeZ) {
      world.set(point.x, point.y + lift, point.z)
      if (actor.parent !== scene) actor.parent.worldToLocal(world)
      save(f, actor).position.copy(world)
    }
    apology(f, point, actor, rig, s.time)
  }
  if (witness?.time === s.time) {
    witness.x = point.x
    witness.z = point.z
  }
  point.dx = x0 == null ? 0 : point.x - x0
  point.dz = z0 == null ? 0 : point.z - z0
  const sane = f.elapsed > 0 && hypot(point.dx, point.dz) < f.elapsed * 8
  point.vx = sane ? point.dx / f.elapsed : 0
  point.vz = sane ? point.dz / f.elapsed : 0
  point.frame = f.frame
  f.bodies[f.count++] = point
}

// Use the already-visible poses. Match a body by identity even when the
// order changes as other walkers arrive. No scene traversal or save data.
export function paintPeople(view, game, scene, camera, level, locals) {
  const f = (game.footTraffic ??= { bodies: [], near: new Map(), rest: [], frame: 0 })
  const s = game.s
  f.save ??= (bone) => save(f, bone)
  const continuous = f.port === s.port && f.country === !!s.country && s.time >= f.at && s.time - f.at <= 0.2
  if (!continuous) f.near.clear()
  f.elapsed = continuous ? s.time - f.at : 0
  f.frame++
  f.n = f.count = 0
  f.port = s.port
  f.country = !!s.country
  f.at = s.time
  try {
    if (locals && !game.fight && !game.dialog && !game.atBench) {
      for (const { actor } of locals) record(game, scene, actor, 0)
      for (const actor of passing) {
        if (!actor.visible) continue
        const group = groups.get(actor)
        if (group) for (const [body, lift] of group) record(game, scene, body, lift)
        else if (actor.userData.resident != null) record(game, scene, actor, 0)
      }
      const anchors = groups.get(scene)
      if (anchors) for (const [body, lift] of anchors) record(game, scene, body, lift)
      const hero = view.people?.[s.id]
      if (hero && !game.motion && !game.swimming && !game.roll)
        brace(
          f,
          hero.actor,
          hero.rig,
          game.shoulder,
          age(s, game.shoulder),
          true,
          game.swing || s.holding || game.local?.held,
        )
      const st = game.local
      if (st?.port === s.port && !st.room)
        for (const a of st.walkers) {
          if ((!a.jostle && !a.person?.reply) || a.hired) continue
          const npc = a.j < 3 ? view.locals?.[a.j] : a.j === 3 ? view.sellers?.[s.port] : view.monk
          if (npc?.actor.visible) {
            brace(f, npc.actor, npc.rig, a.jostle, age(s, a.jostle), false, false)
            apology(f, a.person, npc.actor, npc.rig, s.time)
          }
        }
    }
    for (const [id, p] of f.near) if (p.frame !== f.frame) f.near.delete(id)
    f.bodies.length = f.count
    view.paint(scene, camera, level)
  } finally {
    while (f.n) {
      const row = f.rest[--f.n]
      row.bone.position.copy(row.p)
      row.bone.quaternion.copy(row.q)
      row.bone = null
    }
  }
}
