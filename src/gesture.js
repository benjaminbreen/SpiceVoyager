import { bracePose, onStage } from './contact.js'
import { sweep } from './action.js'
import * as T from 'three'
import { clamp } from './world.js'
import { ground } from './parkour.js'
import { mover } from './specialBody.js'
const { sin, cos, PI, abs, min, max } = Math
const V = T.Vector3,
  down = new V(0, -1, 0),
  along = new V(0, 1, 0)
const blend = (x, y, k) => x + (y - x) * k
const sat = (t) => clamp(t, 0, 1)
// Solve the wrist in torso space, projecting a pole vector into the elbow plane.
export function reach(arm, point, weight) {
  const { upper, lower, hand, s } = arm
  const dir = point.sub(upper.position),
    d = clamp(dir.length(), 0.12, 0.532)
  dir.normalize()
  const pole = new V(s * 0.8, -1, -0.58)
  pole.addScaledVector(dir, -pole.dot(dir)).normalize()
  const a = (0.287 ** 2 - 0.246 ** 2 + d * d) / (2 * d)
  const elbow = dir
    .clone()
    .multiplyScalar(a)
    .addScaledVector(pole, Math.sqrt(max(0, 0.287 ** 2 - a * a)))
  const fore = dir.multiplyScalar(d).sub(elbow).normalize()
  const up = new T.Quaternion().setFromUnitVectors(down, elbow.normalize())
  const low = up.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(down, fore))
  upper.quaternion.slerp(up, weight)
  lower.quaternion.slerp(low, weight)
  hand.rotation.x = blend(hand.rotation.x, -0.42, weight)
}
// Solve to the tool's end, accounting for the traveler's height and the
// offset between the wrist joint and the shaft in the closed hand.
function aimGrip(rig, arm, cut, intoBody, reachLength) {
  const { upper, lower, hand } = arm
  const tip = new V(cut.tx, cut.ty - 0.03, cut.tz)
    .divide(rig.actor.scale)
    .sub(rig.hips.position)
    .applyQuaternion(intoBody)
  const axis = new V(cut.dx, cut.dy, cut.dz).applyQuaternion(intoBody)
  const grip = tip.clone().addScaledVector(axis, -reachLength)
  const offset = new V()
  for (let i = 0; i < 3; i++) {
    offset
      .copy(rig.pole.position)
      .applyQuaternion(hand.quaternion)
      .applyQuaternion(lower.quaternion)
      .applyQuaternion(upper.quaternion)
    reach(arm, grip.clone().sub(offset), 1)
  }
  offset
    .copy(rig.pole.position)
    .applyQuaternion(hand.quaternion)
    .add(hand.position)
    .applyQuaternion(lower.quaternion)
    .add(lower.position)
    .applyQuaternion(upper.quaternion)
    .add(upper.position)
  return tip.sub(offset).normalize()
}
// A limb has weight: it takes a moment to get going and to stop. This is a
// critically damped spring, so position and speed both stay continuous when
// the target jumps, at any frame rate.
const settle = (q, to, rate, dt) => {
  const off = q.x - to,
    e = Math.exp(-rate * dt),
    k = (q.v + rate * off) * dt
  q.v = (q.v - rate * k) * e
  q.x = to + (off + k) * e
  return q.x
}
const springs = (n) => Array.from({ length: n }, () => ({ x: 0, v: 0 }))
const chance = (n) => {
  const x = sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
// Where the two wrists go while someone talks, in the space of the chest: out
// from the middle, up and forward, then how far the hand rolls (palm up is
// positive), folds and bends. The hands rest folded in front of the waist, and
// one gesture lasts a whole phrase.
const rested = [0.075, 0.015, 0.24, -1.1, 0.1, -0.45]
const talkPose = {
  rest: { lead: [0.085, 0.036, 0.268, -1.1, 0.15, -0.45], other: rested, open: 0.08 },
  offer: { lead: [0.2, 0.155, 0.4, 1.1, 0, 0], other: rested, open: 0.62 },
  both: { lead: [0.235, 0.11, 0.35, 0.9, 0, 0], other: [0.225, 0.09, 0.34, 0.9, 0, 0], open: 0.6 },
  stress: { lead: [0.14, 0.19, 0.36, -0.3, 0, 0.3], other: rested, open: 0.3 },
  heart: {
    lead: [0.115, 0.235, 0.208, -0.5, 0.3, -0.45],
    other: [0.15, -0.02, 0.2, -0.9, 0, -0.45],
    open: 0.3,
  },
}
const manner = {
  calm: ['rest', 'offer', 'rest', 'stress', 'both', 'rest'],
  relief: ['both', 'offer', 'rest', 'both', 'stress'],
  pride: ['stress', 'rest', 'offer', 'stress'],
  worry: ['rest', 'heart', 'rest', 'both'],
}
// What a speaker is doing at one moment: which gesture, how hard this word is
// leaned on, and whether the mouth is moving. Phrases differ in length, and
// there is a breath between them.
function delivery(time, length, emotion, seed) {
  if (!(length > 0) || time >= length) return { pose: 'rest', stress: 0, voice: 0, aside: 0, asks: 0, n: -1 }
  let n = 0,
    from = 0,
    span = 1.9
  while (time >= from + span) {
    from += span
    n++
    span = 1.5 + 1.1 * chance(seed + n)
  }
  // A short tail belongs to the phrase before it, so nobody starts a gesture to drop it.
  const last = from + span > length - 0.5
  const t = time - from,
    end = last ? length - from : span
  const list = manner[emotion] ?? manner.calm
  const pose = n === 0 ? (last ? 'offer' : 'heart') : last ? 'offer' : list[(seed + n) % list.length]
  const pulse = (at) => Math.exp(-(((t - at) / 0.17) ** 2))
  return {
    n,
    pose,
    stress: pulse(0.42) + 0.7 * pulse(0.42 + 0.42 * end),
    voice: sat(t * 7) * sat((end - 0.16 - t) * 7),
    aside: n && !last && chance(seed * 3 + n) < 0.34 ? sat((0.75 - t) * 5) * sat(t * 6) : 0,
    asks: last && n ? sat(t * 2) : 0,
  }
}
export function performer(rig) {
  const { hips, spine, arms, legs, head, pole, held: tool, brows, articulate, pupils } = rig
  let lookX = 0,
    lookY = 0,
    sneak = 0,
    guardTool = 0,
    stagger = 0,
    land = 0,
    fall = 0
  const offsets = [0, 0]
  // The same emotion still reads across the cast. Vary the timing, lead
  // hand and reach of the gesture with the speaker's normal posture.
  const actorSeed = rig.look?.seed ?? 0
  const leftHanded = actorSeed % 5 === 2
  const emphasis = actorSeed ? 0.82 + 0.04 * (actorSeed % 8) : 1
  const wrists = { 1: springs(6), '-1': springs(6) },
    nod = springs(7)
  const joining = { x: 0, v: 0 }
  const special = tool ? mover(rig) : null
  let part = 0,
    mood = { concern: 0, joy: 0, pride: 0 },
    said = null,
    fresh = true
  const restBrow = actorSeed ? -0.16 + (actorSeed % 4) * 0.052 : 0
  return function perform(t, dt, step, motion, run, jump, roll, sea) {
    const game = motion?.game,
      move = game?.motion,
      s = game?.s
    const talk = motion?.dialog
    const damp = (a, b, k) => T.MathUtils.damp(a, b, k, dt)
    // The last thing said stays in the body while the speaker lets go of it.
    if (talk) said = talk
    part = sat(settle(joining, talk ? 1 : 0, talk ? 8 : 6, dt))
    if (!talk && part < 0.003) {
      part = joining.x = joining.v = 0
      fresh = true
    }
    const speech = part ? delivery(talk ? talk.time : Infinity, said.length, said.emotion, actorSeed) : null
    const time = talk?.time || 0
    for (const [k, name] of [
      ['concern', 'worry'],
      ['joy', 'relief'],
      ['pride', 'pride'],
    ])
      mood[k] = damp(mood[k], talk?.emotion === name ? 1 : 0, 5)
    const { concern, joy, pride } = mood
    const stress = speech ? speech.stress : 0
    // Syllables. Only the lips follow them: a chest that does looks like shaking.
    const voice = speech ? speech.voice : 0
    const sound =
      voice * sat(0.4 + 0.3 * sin(time * 12.9) + 0.22 * sin(time * 8.3 + 1.1) + 0.16 * sin(time * 20.3 + 0.4))
    const flinch = Math.max(motion?.shock || 0, motion?.bump || 0, game?.hit || 0)
    for (const eye of rig.eyes) eye.scale.y *= 1 - 0.88 * sat((flinch - 0.53) * 3.5)
    const drift = sin(t * 1.12 + sin(3 * t))
    const lift = settle(nod[5], part * (0.006 * stress + (speech?.asks ? 0.008 : 0)), 11, dt)
    const glance = settle(nod[6], part * (speech?.aside || 0), 16, dt)
    for (const [j, b] of brows.entries()) {
      const side = j ? 1 : -1
      b.position.y = 0.038 + 0.002 * drift + lift + part * (0.003 + 0.004 * concern) + (j ? 0.008 * pride : 0)
      b.rotation.z = side * (restBrow - 0.29 * concern + 0.025 * joy + 0.1 * pride + 0.16 * flinch)
      // Eyes stay on the listener in talk and wander a little otherwise.
      pupils[j].position.x =
        (1 - part) * 0.0028 * Math.tanh(4 * sin(t * 1.8)) + part * (0.0007 * sin(t * 1.3) - 0.0062 * glance)
    }
    const smile = blend(0.12, 0.3 + 0.55 * joy + 0.3 * pride - 0.5 * concern, part) - 0.56 * flinch
    articulate(sound, smile, voice * (0.42 + 0.34 * sin(time * 7.1) + 0.12 * sin(time * 11.3)))
    const hit = game?.hit || 0
    stagger = damp(stagger, hit, 25)
    sneak = damp(sneak, game?.creep && !move && !sea && run > 0.01 && !jump ? 1 : 0, 10)
    land = damp(land, game?.landed ? 0 : (game?.landing || 0) * (run > 0.6 ? 0.45 : 1), 29)
    fall = damp(fall, jump && game?.vertical < 0 ? 1 : 0, 9)
    const push = game ? bracePose(game) : motion?.push
    if (push && !move) {
      hips.position.x += 0.14 * push.x
      hips.position.z += 0.13 * push.z
      hips.position.y -= 0.085 * (abs(push.x) + abs(push.z))
      spine.rotation.z -= 0.32 * push.x
      spine.rotation.x += 0.28 * push.z
      head.rotation.z += 0.19 * push.x
      head.rotation.x -= 0.18 * push.z
    }
    const direction = game?.hitSide || 1
    hips.position.y -= 0.155 * sneak + 0.077 * land + 0.084 * stagger
    hips.rotation.y += direction * 0.26 * stagger
    spine.rotation.x += 0.36 * sneak + 0.36 * land - 0.42 * stagger
    spine.rotation.z -= 0.18 * direction * stagger
    head.rotation.x += -0.32 * sneak - 0.21 * land - 0.22 * stagger
    head.rotation.z += 0.13 * direction * stagger
    if (part) {
      if (talk) pole.visible = false
      const breath = sin(t * 1.6 + actorSeed)
      const turn = speech.n >= 0 ? chance(actorSeed + speech.n * 5) - 0.5 : 0
      const aims = [
        // Head: pitch, yaw, tilt. Chest: pitch, yaw.
        0.075 * stress + 0.05 * concern - 0.05 * joy - 0.03 * speech.asks,
        -0.1 + 0.16 * turn - 0.13 * speech.aside,
        0.09 * turn + 0.09 * concern + 0.085 * speech.asks,
        0.035 + 0.02 * stress + 0.06 * speech.asks,
        0.12 * turn,
      ]
      if (fresh) aims.forEach((x, i) => Object.assign(nod[i], { x, v: 0 }))
      const [pitch, yaw, tilt, lean, twist] = aims.map((x, i) => settle(nod[i], x, i < 3 ? 6.5 : 4.2, dt))
      head.rotation.set(
        blend(head.rotation.x, pitch + 0.012 * breath, part),
        blend(head.rotation.y, yaw - twist * 0.6, part),
        blend(head.rotation.z, tilt, part),
      )
      spine.rotation.set(
        blend(spine.rotation.x, lean + 0.011 * breath, part),
        blend(spine.rotation.y, twist, part),
        blend(spine.rotation.z, 0.014 * sin(t * 0.7 + actorSeed), part),
      )
    }
    // Keep the hook outside the head and knees as the arm pumps.
    if (game && !sea && !move && !roll && pole.visible) {
      const side = arms[1]
      // A long shaft trails behind. A short thing points ahead, clear of the legs.
      const axis = (
        tool.tilt
          ? new V(0.34, 0.42 + 0.2 * game.sprint, 0.78)
          : new V(0.14, 0.62 + (0.17 - 0.62) * game.sprint, -0.83)
      ).normalize()
      for (const joint of [hips, spine, side.upper, side.lower, side.hand])
        axis.applyQuaternion(joint.quaternion.clone().invert())
      // Draw a carried tool upright when someone is in the path of its head.
      // The attack solve below takes over as soon as the swing begins.
      const h = game.shoulder,
        b = game.brace
      let close =
        (h && h.port === s.port && !!s.country === h.country && s.time >= h.at && s.time - h.at < 0.48) ||
        (b && onStage(s, b) && s.time - b.last < 0.35)
      const frame = game.footTraffic
      if (
        !close &&
        frame &&
        !s.wild &&
        frame.port === s.port &&
        frame.country === !!s.country &&
        s.time - frame.at < 0.2
      ) {
        const x = s.x + 0.67 * sin(s.heading) - 0.22 * cos(s.heading),
          z = s.z - 0.67 * cos(s.heading) - 0.22 * sin(s.heading)
        for (let i = 0; i < frame.count; i++) {
          const p = frame.bodies[i]
          if ((x - p.x) ** 2 + (z - p.z) ** 2 < 0.61 && abs(s.y - p.y) < 1.15) {
            close = true
            break
          }
        }
      }
      guardTool = damp(guardTool, close && !game.fight ? 1 : 0, close ? 24 : 9)
      const carry = clamp(run * 1.45 + (game.bound ? 1 : 0), 0, 1)
      pole.quaternion.slerp(new T.Quaternion().setFromUnitVectors(along, axis), carry)
      if (guardTool > 0.01) {
        const safe = new V(0.33, 0.94, -0.17).normalize()
        for (const joint of [hips, spine, side.upper, side.lower, side.hand])
          safe.applyQuaternion(joint.quaternion.clone().invert())
        pole.quaternion.slerp(new T.Quaternion().setFromUnitVectors(along, safe), guardTool)
      }
    }
    const search = motion?.search
    if (search) {
      const k = search.weight,
        lean = search.lean * k
      hips.position.y -= 0.22 * lean
      hips.position.z += 0.17 * lean
      spine.rotation.x += 0.74 * lean
      spine.rotation.y -= 0.24 * lean
      head.rotation.x += 0.42 * k - 0.35 * lean
      if (k > 0.08) pole.visible = false
    }
    const stroke = !motion?.held && game?.attack
    const pointer = game?.fight && !game.fight.guarding && !game.fight.dodge && !game.fight.stun
    const aim = pointer ? (stroke ? stroke.aim : game.windup?.aim || game.previewAim) : null
    lookX = damp(lookX, aim?.dir || 0, 19)
    lookY = damp(lookY, aim?.zone === 'high' ? 1 : aim?.zone === 'low' ? -1 : 0, 20)
    const cut =
      stroke && !stroke.special && game.swing > 0 && !sea && !move
        ? sweep(stroke.n, stroke.phase, stroke.aim, stroke.tool ?? tool)
        : null
    head.rotation.x -= lookY * 0.17
    head.rotation.y -= lookX * 0.18
    for (const eye of pupils) eye.position.x -= lookX * 0.004
    spine.rotation.y += 0.125 * lookX
    spine.rotation.x -= lookY * 0.09
    if (cut) {
      const w = cut.weight
      const twist = Math.atan2(cut.dx, cut.dz)
      const snap = stroke.aim?.target || stroke.aim?.level != null ? 0.32 : stroke?.strong ? 0.28 : 0.14
      hips.rotation.y = blend(hips.rotation.y, twist * 0.29, w)
      hips.position.x += 0.096 * twist * w
      hips.position.z += 0.114 * w
      hips.position.y -= snap * 0.43 * w
      spine.rotation.y = blend(spine.rotation.y, twist * 0.58 - 0.22, w)
      spine.rotation.x += snap * w
      spine.rotation.z += 0.16 * twist * w
      head.rotation.y -= twist * 0.69 * w
      head.rotation.x -= 0.12 * w
      if (game.recoil) spine.rotation.x -= (0.11 * game.recoil) / 0.14
    }
    const hang = move?.kind === 'hang',
      climbing = move?.kind === 'climb',
      pull = move?.kind === 'pull'
    const f = move?.f || 0
    const swing = sin(f * PI)
    const cycle = climbing ? f * (move.catching ? 2 : 6) * PI : hang ? (move.travel || 0) * 6.7 : t * 9
    const slide = hang ? abs(move.slide || 0) : 0
    const work = climbing ? 1 : slide
    const weight = climbing ? sat(f * 6) : pull ? sat((1 - f) * 5) : hang ? 1 : 0
    const tuck = pull ? sin(f * PI) : 0
    const vault = move?.kind === 'vault',
      leap = move?.kind === 'leap'
    if (move) {
      pole.visible = false
      hips.position.x = work * 0.055 * sin(cycle) + (vault ? 0.21 * swing : 0)
      hips.position.z = -0.089 * weight
      hips.position.y = 0.9 - 0.23 * tuck - (vault ? 0.402 : leap ? 0.097 : 0) * swing
      hips.rotation.set(0, 0.135 * work * sin(cycle), 0.071 * work * cos(cycle))
      spine.rotation.set(
        0.12 * weight + 0.87 * tuck + (vault ? 1.34 : 0.21) * swing,
        0.15 * work * cos(cycle),
        vault ? 0.71 * swing : 0,
      )
      head.rotation.set(
        -0.42 * weight - 0.57 * tuck - (vault ? 0.66 : 0.14) * swing,
        -0.52 * (move.slide || 0),
        0.07 * sin(t * 4),
      )
    }
    if (roll > 0) pole.visible = false
    for (const [j, { thigh, shin, foot, s: side }] of legs.entries()) {
      const r = side > 0 ? 1 : -1
      let slope = 0
      if (
        s &&
        !s.wild &&
        !s.room &&
        !sea &&
        !jump &&
        !move &&
        !roll &&
        s.port >= 0 &&
        (s.port < 3 || s.y > 3)
      ) {
        const x = s.x - r * 0.115 * cos(s.heading),
          z = s.z - r * 0.115 * sin(s.heading)
        const sample = (k) => ground(s, x + sin(s.heading) * k, z - cos(s.heading) * k)
        slope = clamp((sample(0.12) - sample(-0.12)) / 0.24, -0.54, 0.54)
        offsets[j] = damp(offsets[j], clamp(sample(0) - s.y, -0.13, 0.15), 19)
      } else offsets[j] = 0
      const flex = 0.43 * sneak + 0.21 * land + 0.32 * stagger + offsets[j] * 2.4
      thigh.rotation.x -= flex + fall * 0.36 * r
      shin.rotation.x += flex * 1.92 + 0.21 * fall
      foot.rotation.x -= flex * 0.92 + slope * 0.8
      if (search) {
        const bend = search.lean * search.weight
        thigh.rotation.x -= bend * (r > 0 ? 0.97 : 0.38)
        shin.rotation.x += bend * 1.19
        foot.rotation.x -= bend * (r > 0 ? 0.2 : 0.77)
      }
      if (cut && !jump) {
        const brace = cut.weight
        thigh.rotation.z += 0.21 * r * brace
        thigh.rotation.x -= brace * (r > 0 ? 0.45 : 0.05)
        shin.rotation.x += brace * (r > 0 ? 0.55 : 0.26)
        foot.rotation.x -= brace * 0.14
      }
      if (weight) {
        const pedal = 0.48 * work * r * cos(cycle) + r * 0.22
        thigh.rotation.x = blend(thigh.rotation.x, -1.12 + pedal - tuck * (r > 0 ? 1.02 : 0.14), weight)
        shin.rotation.x = blend(shin.rotation.x, 1.43 - pedal + 0.35 * tuck, weight)
        foot.rotation.x = blend(foot.rotation.x, -0.73, weight)
        thigh.rotation.z += r * (0.14 + 0.35 * tuck) * weight
      }
      if (leap || vault) {
        thigh.rotation.x += swing * (vault ? -1.86 : r > 0 ? -1.42 : 0.61)
        shin.rotation.x += swing * (vault ? 1.65 : r > 0 ? 0.74 : 1.49)
        foot.rotation.x += swing * 0.38
        thigh.rotation.z += r * swing * (vault ? 0.41 : 0.12)
      }
    }
    if (rig.flaps)
      for (const { flap, side } of rig.flaps) {
        if (!flap.parent.visible) continue
        const stride = max(0, side * cos(step - 0.58)) * run
        const drag = 0.065 + 0.67 * stride + 0.38 * run + 0.35 * fall + 0.51 * weight + 0.54 * swing
        flap.rotation.x = damp(flap.rotation.x, drag + 0.05 * sin(5 * t + side), 16)
        flap.rotation.z = damp(flap.rotation.z, side * (0.05 + 0.22 * stride + 0.2 * tuck), 11)
      }
    for (const arm of arms) {
      const { upper, lower, s: side, hand } = arm
      upper.rotation.x -= stagger * (1.14 + 0.31 * direction * side) + 0.63 * land + 0.21 * sneak
      upper.rotation.z += side * (0.41 * stagger + 0.55 * land + 0.59 * fall)
      lower.rotation.x -= stagger * 0.41
      hand.rotation.y = 0
      hand.rotation.z = 0.23 * side * stagger
      const gripping =
        weight > 0.45 ||
        motion?.held ||
        (side === 1 && pole.visible) ||
        (side < 0 && rig.carryLamp && !move && !jump && !roll && !sea)
      const lead = side === (leftHanded ? -1 : 1)
      const pose = part ? talkPose[speech.pose] : null
      const held = pose && !lead && speech.pose !== 'both' && speech.pose !== 'heart' ? 0.12 : pose?.open
      const open = part ? part * held : vault || leap || jump || flinch > 0.1 ? 0.84 : 0
      const free =
        search && side === 1 ? search.weight * 0.74 : gripping && side === 1 && pole.visible ? 0 : open
      arm.pose(free, gripping && !talk ? 1 - free : 0, 0, part ? dt * 0.45 : dt)
      if (rig.lamp && side === -1) {
        const { anchor, frame } = rig.lamp
        anchor.visible =
          rig.carryLamp && !move && !roll && !jump && !motion?.held && (!sea || !!motion?.fitting)
        if (anchor.visible) {
          upper.rotation.set(-0.38 + 0.12 * sin(step) * run, 0, -0.37)
          lower.rotation.set(-0.82, 0, 0.07)
          hand.getWorldQuaternion(frame.quaternion)
          frame.quaternion
            .invert()
            .multiply(
              new T.Quaternion().setFromEuler(
                new T.Euler(0.05 * sin(3 * t) + run * 0.34 * cos(step - 0.38), 0, 0.07 * sin(4 * t)),
              ),
            )
        }
      }
      if (part) {
        // The wrist is sent to the gesture on a spring and the arm is solved to
        // follow it, so no joint can jump. A stressed word drops the leading hand.
        const [x, y, z, roll, flex, bend] = lead ? pose.lead : pose.other
        const reachOut = speech.pose === 'rest' ? 1 : emphasis
        const beat = lead ? stress : 0.35 * stress
        const to = [
          x,
          y - 0.022 * beat + 0.004 * sin(t * 1.6 + actorSeed),
          blend(0.25, z, reachOut) + 0.012 * beat,
          roll,
          flex - 0.12 * beat,
          bend,
        ]
        const w = wrists[side]
        if (fresh) to.forEach((v, i) => Object.assign(w[i], { x: talkPose.rest.lead[i] ?? v, v: 0 }))
        const rate = lead ? 6.4 : 5.4
        const [wx, wy, wz, wr, wf, wb] = to.map((v, i) => settle(w[i], v, rate, dt))
        reach(arm, new V(side * wx, wy, wz), part)
        hand.rotation.set(
          blend(hand.rotation.x, wf, part),
          blend(hand.rotation.y, side * wr, part),
          blend(hand.rotation.z, side * wb, part),
        )
        if (side > 0) fresh = false
      }
      if (weight) {
        const dy = climbing
          ? 0.29 * work * (side * cos(cycle) - 0.57)
          : hang
            ? -0.11 * slide * (1 + side * cos(cycle))
            : 0
        const y = climbing ? 1.72 + dy : hang ? 1.77 + dy : move.edge.y - s.y
        const target = new V(side * (0.211 + (hang ? 0.105 : 0.032) * work * sin(cycle)), y, 0.323)
        if (pull) target.z = (move.edge.x - s.x) * sin(s.heading) - (move.edge.z - s.z) * cos(s.heading)
        target
          .sub(hips.position)
          .applyQuaternion(hips.quaternion.clone().invert())
          .applyQuaternion(spine.quaternion.clone().invert())
        reach(arm, target, weight)
      }
      if (vault || leap) {
        upper.rotation.x += swing * (leap ? (side === 1 ? 1.02 : -2.36) : side > 0 ? 1.11 : -1.11)
        upper.rotation.z += side * swing * (leap ? 0.68 : 1.16)
        lower.rotation.x -= swing * 0.27
        if (vault && side < 0) {
          const { grip } = move,
            dx = grip.x - s.x,
            dz = grip.z - s.z
          const target = new V(
            -cos(s.heading) * dx - sin(s.heading) * dz,
            grip.y - s.y + 0.056,
            dx * sin(s.heading) - dz * cos(s.heading),
          )
          target
            .sub(hips.position)
            .applyQuaternion(hips.quaternion.clone().invert())
            .applyQuaternion(spine.quaternion.clone().invert())
          reach(arm, target, sat(1.5 - abs(f - move.contact) * 5.8) * swing)
        }
      }
      if (search && side === 1) {
        const target = new V(search.x, search.y + 0.01, search.z - 0.056)
          .divide(rig.actor.scale)
          .sub(hips.position)
          .applyQuaternion(hips.quaternion.clone().multiply(spine.quaternion).invert())
        reach(arm, target, search.weight)
        hand.rotation.z = -0.59 * search.weight
      }
      if (cut) {
        const w = cut.weight
        if (side > 0) {
          const intoBody = hips.quaternion.clone().multiply(spine.quaternion).invert()
          const wrist = new V(cut.x, cut.y + 0.065, cut.z).sub(hips.position).applyQuaternion(intoBody)
          reach(arm, wrist, w)
          // Aim the pole in actor space, independently of elbow flexion.
          const localAxis =
            (stroke.aim?.target || stroke.aim?.rebound || stroke.aim?.level != null) && w > 0.99
              ? aimGrip(rig, arm, cut, intoBody, stroke.tool.reach)
              : new V(cut.dx, cut.dy, cut.dz).applyQuaternion(intoBody)
          for (const joint of [upper, lower, hand])
            localAxis.applyQuaternion(joint.quaternion.clone().invert())
          // The edge leads, whichever way the cut goes.
          const edge = new T.Quaternion().setFromAxisAngle(along, tool.tilt ? (-PI / 2) * cut.side : 0)
          pole.quaternion.slerp(new T.Quaternion().setFromUnitVectors(along, localAxis).multiply(edge), w)
          pole.translateY((stroke.tool ?? tool).choke * w)
        } else {
          upper.rotation.x = blend(upper.rotation.x, 0.56 - 0.64 * cut.dx, w)
          upper.rotation.z -= w * 0.68
          lower.rotation.x = blend(lower.rotation.x, -1.12, w)
        }
      }
      if (sea && game && !s.room) {
        upper.rotation.z += side * (0.29 + 0.09 * sin(t * 3))
        upper.rotation.x -= 0.37 + 0.19 * side * sin(t * 1.4)
        lower.rotation.x -= 0.55
      }
    }
    // Add the combat stance after the gait, so a guard can follow moving feet.
    const duel = game?.fight || game?.duel
    if (duel) {
      const brace = duel.block || 0,
        wind = duel.wind || 0,
        rest = duel.rest || 0
      const stepAside = duel.dodge ? sin((PI * duel.dodge) / 0.355) : 0
      const side = duel.evadeSide || 0
      const shift = duel.lateral || 0
      const knock = (duel.braced || 0) * 4
      const drop = duel.down || 0
      const loading = wind * (duel.heavy ? 1 : 0.53)
      const stance = (1 - (cut?.weight || 0)) * (1 - stepAside)
      const counter = stroke?.counter && cut ? cut.weight : 0
      const weight = cut?.weight || 0
      const low = aim?.zone === 'low' ? weight : 0
      const high = aim?.zone === 'high' ? weight : 0
      const offBalance = duel.stumble || 0
      hips.position.y -= 0.117 * low + 0.24 * offBalance
      spine.rotation.x += 0.24 * low - high * 0.18 * (1 - (stroke?.phase || 0) * 2)
      spine.rotation.z += offBalance * 0.32
      head.rotation.z -= offBalance * 0.27
      const arc = duel.dodge ? 1 - duel.dodge / 0.355 : 0
      const leap = 4 * arc * (1 - arc)
      const flip = duel.flip && !!duel.dodge
      const defeated = duel.result === 'loss' ? 1 - duel.outro / 0.82 : 0
      hips.position.y += leap * (flip ? 0.83 : 0.49) - counter * 0.09 - defeated * 0.41
      spine.rotation.x += 0.38 * counter + defeated * 0.69
      hips.position.z += counter * 0.12
      if (flip) {
        const f = sat((arc - 0.065) / 0.87)
        hips.rotation.x -= PI * 2 * f * f * (3 - 2 * f)
        head.rotation.x += 0.51 * leap
        spine.rotation.x += 0.33 * leap
        pole.visible = false
      }
      hips.position.y -=
        0.056 * stance + 0.19 * stepAside + 0.057 * brace + 0.14 * rest + 0.13 * loading + 0.071 * knock
      hips.rotation.z += side * 0.45 * stepAside + 0.075 * shift
      spine.rotation.z += side * 0.48 * stepAside + 0.14 * shift
      spine.rotation.x += 0.77 * rest + 0.32 * stepAside + 0.14 * brace - 0.46 * loading - 0.28 * knock
      spine.rotation.y += 0.25 * stance
      head.rotation.x -= 0.17 * brace + 0.3 * rest
      head.rotation.y -= 0.23 * stance
      for (const { s, thigh, shin, foot } of legs) {
        thigh.rotation.z += s * (0.136 * stance + 0.32 * stepAside) + shift * 0.26 * sin(step + s * PI * 0.5)
        thigh.rotation.x -=
          (s === 1 ? 0.34 : 0.02) * stance + 0.37 * stepAside + 0.23 * brace + 0.28 * loading + 0.75 * drop
        shin.rotation.x += 0.28 * stance + 0.67 * stepAside + 0.44 * brace + 0.44 * loading + 0.93 * drop
        foot.rotation.x -= 0.16 * stance + 0.16 * brace
        const crouch = low * 0.22 + 0.52 * offBalance
        thigh.rotation.x -= crouch
        shin.rotation.x += 1.85 * crouch
        foot.rotation.x -= 0.85 * crouch
        if (arc) {
          const trailing = side * s > 0
          thigh.rotation.x = blend(thigh.rotation.x, flip ? -1.72 : trailing ? -1.15 : -0.29, leap)
          shin.rotation.x = blend(shin.rotation.x, flip ? 1.82 : trailing ? 1.48 : 0.86, leap)
          foot.rotation.x = blend(foot.rotation.x, flip ? 0.33 : -0.41, leap)
          thigh.rotation.z += leap * (flip ? 0 : side * 0.32)
        }
        thigh.rotation.x -= defeated * 0.66
        shin.rotation.x += defeated * 1.44
      }
      if (stance > 0.005) {
        const body = hips.quaternion.clone().multiply(spine.quaternion)
        for (const arm of arms) {
          const r = arm.s
          const target = new V(
            r * (0.345 - 0.15 * brace) + lookX * 0.037,
            1.02 + 0.29 * brace + (r > 0 ? 0.12 : -0.055) - 0.12 * rest + (r > 0 ? 0.179 : 0.076) * lookY,
            0.36 + 0.065 * brace,
          )
          target.sub(hips.position).applyQuaternion(body.clone().invert())
          reach(arm, target, stance)
        }
        const dir = new V(
          -0.54 - 0.39 * brace + 0.43 * lookX,
          0.82 - 0.54 * brace + 0.46 * lookY,
          0.19 - 0.34 * brace - 0.31 * lookY,
        ).normalize()
        dir.applyQuaternion(body.clone().invert())
        for (const j of [arms[1].upper, arms[1].lower, arms[1].hand])
          dir.applyQuaternion(j.quaternion.clone().invert())
        // A blade is turned to show its side, so it can be seen from behind.
        const flat = new T.Quaternion().setFromAxisAngle(along, tool.tilt ? 1 : 0)
        pole.quaternion.slerp(new T.Quaternion().setFromUnitVectors(along, dir).multiply(flat), stance)
      }
      if (stepAside) {
        for (const { upper, lower, s } of arms) {
          upper.rotation.z += s * stepAside * (flip ? 0.17 : 0.66)
          upper.rotation.x = blend(upper.rotation.x, flip ? -1.19 : s * side * 0.79, leap)
          lower.rotation.x = blend(lower.rotation.x, flip ? -1.49 : -0.46, leap)
        }
      }
    }
    if (special && game && !sea && !move) special(game, t, dt)
  }
}
