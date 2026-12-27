// Puts a traveler into the poses of specialPose.js: the hips where the mark says,
// both feet where they were planted, and both hands on what they hold.
import * as T from 'three'
import { clamp } from './world.js'
import { reach } from './gesture.js'
import { at, poseAt, SIZE } from './specialPose.js'
import { held } from './specials.js'
import { movesOf } from './tools.js'
const { sin, cos, PI, sqrt, max, min, round, exp } = Math
const TAU = PI * 2,
  THIGH = 0.403,
  SHIN = 0.395,
  ANKLE = 0.105
const V = T.Vector3,
  Q = T.Quaternion
const upward = new V(0, 1, 0)

export function mover(rig) {
  const { actor, hips, spine, head, arms, legs, pole, held: tool } = rig
  const now = new Float64Array(SIZE),
    want = new Float64Array(SIZE)
  let weight = 0,
    was = null
  const e = new T.Euler(),
    q = new Q(),
    q2 = new Q(),
    q3 = new Q(),
    spun = new Q(),
    into = new Q(),
    m = new T.Matrix4(),
    p = new V(),
    dir = new V(),
    x = new V(),
    y = new V(),
    z = new V(),
    edge = new V(0, 0, 1),
    tip = new V(),
    last = new V(),
    back = new T.Matrix4()
  const top = (tool.reach - tool.choke) / tool.size[1]
  const basis = (up, ahead) => {
    y.copy(up).normalize()
    z.copy(ahead).addScaledVector(y, -ahead.dot(y)).normalize()
    x.crossVectors(y, z)
    return m.makeBasis(x, y, z)
  }
  const spot = (i, more = 0) =>
    p.set(now[i], now[i + 1] + now[at.rise] + more, now[i + 2]).applyQuaternion(spun)

  function leg({ thigh, shin, foot, s }, i, w) {
    // A foot a long way behind stands on its toes.
    const heel = clamp((-now[i + 2] - 0.2) * 1.5, 0, 0.7) + clamp(now[i + 1] * 2.4, 0, 0.8)
    const goal = spot(i, ANKLE + 0.09 * heel)
      .sub(hips.position)
      .applyQuaternion(q.copy(hips.quaternion).invert())
      .sub(thigh.position)
      .clone()
    const d = clamp(goal.length(), 0.2, THIGH + SHIN - 0.004)
    goal.normalize()
    const lean = (THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d)
    const ahead = new V(0.22 * s, 0.05, 1)
    ahead.addScaledVector(goal, -ahead.dot(goal)).normalize()
    const knee = goal
      .clone()
      .multiplyScalar(THIGH * lean)
      .addScaledVector(ahead, THIGH * sqrt(max(0, 1 - lean * lean)))
    const upper = new Q().setFromRotationMatrix(basis(knee.clone().negate(), ahead))
    const low = goal.multiplyScalar(d).sub(knee)
    const under = new Q().setFromRotationMatrix(basis(low.negate(), ahead))
    thigh.quaternion.slerp(upper, w)
    shin.quaternion.slerp(q.copy(upper).invert().multiply(under), w)
    // The sole stays level with the ground, or tips on to the toes.
    q.copy(spun).multiply(q2.setFromEuler(e.set(heel, s * 0.16, 0)))
    q3.copy(hips.quaternion).multiply(under).invert().multiply(q)
    foot.quaternion.slerp(q3, w)
  }
  return function move(game, t, dt) {
    const stroke = game?.attack?.special ? game.attack : null,
      hold = !stroke && game?.windup && (game.windup.time > 0.05 || game.windup.loading) ? game.windup : null
    // It has left the hand.
    if (game?.thrown) pole.visible = false
    if (!stroke && !hold && weight < 0.004) {
      weight = 0
      was = null
      return 0
    }
    let key = was,
      goal = 0,
      quick = 14
    if (stroke) {
      key = stroke.special
      goal = min(1, (1 - stroke.phase) / 0.13)
      goal *= goal * (3 - 2 * goal) || 0
      quick = 60
      poseAt(key, stroke.phase, want)
    } else if (hold && !game.thrown) {
      key = hold.loading ? 'load' : (held(game) ?? movesOf(game.s)[0])
      goal = 1
      quick = 12
      poseAt(key, hold.loading ? (t * 1.7) % 1 : 0, want)
      // Drawn tight, and trembling a little with it.
      const strain = min(1, hold.time) * 0.006
      want[at.y] += strain * sin(t * 31) - 0.012 * min(1, hold.time * 2)
      want[at.h + 1] += strain * sin(t * 27 + 1)
      if (hold.flash && game.s.time - hold.flash < 0.2)
        want[at.y] -= 0.03 * sin(((game.s.time - hold.flash) / 0.2) * PI)
    }
    if (key !== was) {
      if (weight < 0.02) now.set(want)
      // A whole turn is where it started. Take the short way from there.
      else for (const i of [at.spin, at.a, at.a + 1]) now[i] -= TAU * round((now[i] - want[i]) / TAU)
      was = key
    }
    const k = 1 - exp(-dt * (stroke ? 55 : 13))
    for (let i = 0; i < SIZE; i++) now[i] += (want[i] - now[i]) * k
    weight += (goal - weight) * (1 - exp(-dt * quick))
    const w = weight
    spun.setFromAxisAngle(upward, now[at.spin])

    p.set(now[at.x], 0.9 + now[at.y] + now[at.rise], now[at.z]).applyQuaternion(spun)
    hips.position.lerp(p, w)
    q.copy(spun).multiply(q2.setFromEuler(e.set(now[at.lean], now[at.turn], now[at.tilt], 'YXZ')))
    hips.quaternion.slerp(q, w)
    e.order = 'XYZ'
    const [pitch, yaw, roll] = [now[at.sp], now[at.sp + 1], now[at.sp + 2]]
    spine.quaternion.slerp(q.setFromEuler(e.set(pitch, yaw, roll)), w)
    // The eyes stay on what is ahead, however the chest is turned.
    head.quaternion.slerp(
      q.setFromEuler(
        e.set(
          -0.62 * (now[at.lean] + pitch) + now[at.hd],
          clamp(-0.74 * (now[at.turn] + yaw), -1.05, 1.05) + now[at.hd + 1],
          now[at.hd + 2] - 0.5 * roll,
        ),
      ),
      w,
    )
    leg(legs[0], legs[0].s < 0 ? at.l : at.r, w)
    leg(legs[1], legs[1].s < 0 ? at.l : at.r, w)

    into.copy(hips.quaternion).multiply(spine.quaternion).invert()
    const right = arms[1],
      left = arms[0]
    // A hand never folds up against its own shoulder.
    const clear = (arm, v) => {
      const off = v.clone().sub(arm.upper.position),
        d = off.length()
      if (d < 0.29)
        v.copy(arm.upper.position).addScaledVector(
          off.add(p.set(arm.s * 0.05, -0.05, 0.09)).normalize(),
          0.29,
        )
      return v
    }
    const a = now[at.a],
      up = now[at.a + 1]
    dir.set(sin(a) * cos(up), sin(up), cos(a) * cos(up)).applyQuaternion(spun)
    const grip = spot(at.h).clone()
    // The edge goes first, whichever way the weapon is moving.
    tip.copy(grip).addScaledVector(dir, tool.reach)
    p.copy(tip).sub(last)
    p.addScaledVector(dir, -p.dot(dir))
    if (dt && p.length() / dt > 2.2) edge.lerp(p.normalize(), 1 - exp(-dt * 40)).normalize()
    last.copy(tip)
    reach(
      right,
      clear(
        right,
        p
          .copy(grip)
          .setY(grip.y + 0.065)
          .sub(hips.position)
          .applyQuaternion(into)
          .clone(),
      ),
      w,
    )
    q.setFromRotationMatrix(basis(dir, edge.lengthSq() > 0.1 ? edge : z.set(0, 0, 1)))
    q2.copy(into)
    for (const joint of [right.upper, right.lower, right.hand])
      q2.premultiply(q3.copy(joint.quaternion).invert())
    pole.quaternion.slerp(q2.multiply(q), w)
    pole.translateY((tool.choke + now[at.s]) * w)
    pole.userData.fold?.(now[at.fold] * w)

    const on = clamp(now[at.g], 0, 1)
    const free = spot(at.o).clone().lerp(p.copy(grip).addScaledVector(dir, now[at.gd]), on)
    free.y += 0.065 * on
    reach(left, clear(left, free.sub(hips.position).applyQuaternion(into)), w)
    left.hand.rotation.z *= 1 - w
    left.pose(on > 0.5 ? 0 : 0.7 * w, on * w, 0, dt)

    const { s } = game,
      turned = PI - s.heading
    pole.updateWorldMatrix(true, false)
    const world = (v, of) => {
      v.applyMatrix4(back.copy(actor.matrixWorld).invert().multiply(of.matrixWorld)).multiply(actor.scale)
      return [
        s.x + v.x * cos(turned) + v.z * sin(turned),
        s.y + v.y,
        s.z - v.x * sin(turned) + v.z * cos(turned),
      ]
    }
    if (hold) hold.tip = world(p.set(0, top, 0), pole)
    if (stroke) {
      left.hand.updateWorldMatrix(true, false)
      game.offHand = world(p.set(0, -0.06, 0), left.hand)
    }
    if (stroke && stroke.phase < 0.93 && !game.thrown && !stroke.item) {
      // Where the far half of the weapon has been, for the streak behind it.
      ;(stroke.trail ??= []).push({
        t: s.time,
        f: stroke.phase,
        tip: world(p.set(0, top, 0), pole),
        in: world(p.set(0, top * 0.36, 0), pole),
      })
      if (stroke.trail.length > 40) stroke.trail.shift()
    }
    return w
  }
}
