// Short performances laid over the walk and the idle. Every gesture is a target
// for the hands in the space of the chest, so it fits any build and any coat.
// Each fades in and out on its own, and two can run together.
import * as T from 'three'
import { reach } from './gesture.js'
const { sin, cos, PI, min, max, abs } = Math
const V = T.Vector3
const mix = (a, b, k) => a + (b - a) * k
const hump = (t, d) => sin(PI * min(1, max(0, t / d)))
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
const hand = (rig, side, x, y, z, w) => {
  const arm = rig.arms.find((a) => a.s === side)
  reach(arm, new V(x, y, z), w)
  return arm
}
const open = (arm, w, dt, grip = 0) => w > 0.3 && arm.pose(grip ? 0 : 1, grip, 0, dt)

// Everyone is right-handed here. The left takes the load.
const poses = {
  glance(rig, t, w, q) {
    const turn = max(-1.1, min(1.1, q.yaw ?? 0))
    rig.head.rotation.y += turn * 0.72 * w
    rig.spine.rotation.y += turn * 0.2 * w
  },
  nod(rig, t, w) {
    rig.head.rotation.x += 0.3 * w * hump(t, 0.55) + 0.17 * w * hump(t - 0.6, 0.45)
    rig.spine.rotation.x += 0.06 * w * hump(t, 0.8)
  },
  wave(rig, t, w, q, run, dt) {
    const arm = hand(rig, 1, 0.34 + 0.12 * sin(t * 9.5), 0.72, 0.14, w)
    open(arm, w, dt)
    arm.hand.rotation.z = 0.3 * sin(t * 9.5 - 0.6) * w
    rig.spine.rotation.z -= 0.05 * w
    rig.head.rotation.z -= 0.07 * w
  },
  // Hand to the heart with a small bow. Good manners in every port on the chart.
  salaam(rig, t, w, q, run, dt) {
    const bow = ease(t, 0.05, 0.4) * (1 - ease(t, 0.75, 1.2))
    open(hand(rig, 1, 0.015, 0.27, 0.19, w * max(bow, 0.35)), w, dt)
    rig.spine.rotation.x += 0.27 * w * bow
    rig.head.rotation.x += 0.2 * w * bow
  },
  // Palm down, fingers sweeping in.
  beckon(rig, t, w, q, run, dt) {
    const pull = 0.5 + 0.5 * sin(t * 6.4)
    const on = w * (0.35 + 0.65 * ease(sin(t * 0.9), -0.5, 0.1))
    const arm = hand(rig, 1, 0.25, 0.52 - 0.17 * pull, 0.47 - 0.15 * pull, on)
    open(arm, on, dt)
    arm.hand.rotation.x = mix(arm.hand.rotation.x, -0.5 + 1.1 * pull, on)
    rig.spine.rotation.x += 0.1 * on
    rig.head.rotation.x -= 0.07 * on
    rig.hips.position.y += 0.012 * on * sin(t * 6.4)
  },
  shun(rig, t, w, q) {
    fold(rig, w)
    const away = -Math.sign(q.yaw || 1)
    rig.head.rotation.y += away * 0.75 * w
    rig.head.rotation.x -= 0.12 * w
    rig.spine.rotation.y += away * 0.34 * w
  },
  // The buyer's three hands.
  keen(rig, t, w, q, run, dt) {
    const turn = sin(t * 4.2)
    for (const s of [-1, 1]) {
      const arm = hand(rig, s, s * 0.13, 0.15 + 0.06 * turn * s, 0.46 + 0.02 * turn, w)
      open(arm, w, dt)
      arm.hand.rotation.z = s * 0.5 * turn * w
    }
    rig.spine.rotation.x += 0.4 * w
    rig.head.rotation.x += 0.16 * w
    rig.head.rotation.z += 0.1 * turn * w
    rig.hips.position.z += 0.07 * w
  },
  doubt(rig, t, w, q, run, dt) {
    const rub = sin(t * 5.6)
    hand(rig, 1, 0.045 + 0.012 * rub, 0.49 + 0.014 * rub, 0.21, w)
    hand(rig, -1, 0.13, 0.13, 0.23, w)
    rig.head.rotation.z += 0.27 * w
    rig.head.rotation.x += 0.15 * w
    rig.spine.rotation.x -= 0.12 * w
    rig.spine.rotation.z += 0.05 * w
  },
  restless(rig, t, w) {
    fold(rig, w)
    const look = ease(sin(t * 1.9 + 0.7), -0.35, 0.25)
    rig.head.rotation.y -= (0.35 + 0.72 * look) * w
    rig.head.rotation.x -= 0.1 * w
    rig.spine.rotation.y -= 0.24 * w
    rig.hips.position.x += 0.05 * w
    rig.hips.rotation.z += 0.05 * w
    const leg = rig.legs[1]
    leg.foot.rotation.x -= 0.42 * w * max(0, sin(t * 13))
  },
  ponder(rig, t, w) {
    rig.head.rotation.y += 0.08 * sin(t * 1.4) * w
    rig.spine.rotation.x += 0.02 * w
  },
  recoil(rig, t, w, q, run, dt) {
    const k = w * hump(t, 1.15)
    for (const s of [-1, 1]) open(hand(rig, s, s * 0.3, 0.26, 0.33, k), k, dt)
    rig.spine.rotation.x -= 0.23 * k
    rig.head.rotation.y += 0.5 * sin(t * 12) * k * 0.55
    rig.hips.position.z -= 0.08 * k
  },
  // Your answers.
  wares(rig, t, w, q, run, dt) {
    for (const s of [-1, 1]) hand(rig, s, s * 0.19, 0.06 + 0.008 * sin(t * 2.1), 0.36, w)
  },
  hold(rig, t, w, q, run, dt) {
    const k = w * ease(t, 0, 0.22)
    hand(rig, -1, -0.19, 0.06, 0.36, w)
    const arm = hand(rig, 1, 0.17, 0.47, 0.44, k)
    open(arm, k, dt)
    arm.hand.rotation.x = mix(arm.hand.rotation.x, -1.1, k)
    rig.head.rotation.y += 0.22 * sin(t * 10) * w * hump(t - 0.15, 0.8)
    rig.spine.rotation.x -= 0.07 * k
  },
  show(rig, t, w) {
    const k = ease(t, 0, 0.35) * (1 - ease(t, 0.95, 1.35))
    for (const s of [-1, 1]) hand(rig, s, s * 0.2, mix(0.06, 0.38, k), mix(0.36, 0.44, k), w)
    rig.spine.rotation.x += 0.06 * w * k
    rig.head.rotation.x -= 0.07 * w * k
  },
  treat(rig, t, w, q, run, dt) {
    const k = ease(t, 0, 0.35)
    hand(rig, -1, -0.19, 0.06, 0.36, w)
    open(hand(rig, 1, 0.08, mix(0.05, 0.24, k), mix(0.3, 0.51, k), w), w, dt)
    rig.spine.rotation.x += 0.17 * w * k
    rig.head.rotation.x += 0.05 * w * k
  },
  clasp(rig, t, w) {
    hand(rig, 1, -0.02, 0.09 + 0.012 * sin(t * 11), 0.51, w)
    rig.spine.rotation.x += 0.1 * w
    rig.head.rotation.x += 0.1 * w * hump(t - 0.7, 0.8)
  },
  // The hand balance hangs from the raised fist.
  weigh(rig, t, w, q, run, dt) {
    const arm = hand(rig, 1, 0.1, 0.5 + 0.012 * sin(t * 3), 0.44, w)
    if (w > 0.3) arm.pose(0, 1, 0, dt)
    const add = hump((t % 1.1) - 0.1, 0.7)
    hand(rig, -1, -0.05, 0.16 + 0.06 * add, 0.36, w)
    rig.spine.rotation.x += 0.05 * w
    rig.head.rotation.x += 0.13 * w
  },
  count(rig, t, w, q, run, dt) {
    const drop = abs(sin(t * 7.5))
    open(hand(rig, 1, 0.02, 0.14 + 0.13 * drop, 0.5, w), w, dt)
    hand(rig, -1, -0.1, 0.09, 0.3, w)
    rig.spine.rotation.x += 0.17 * w
    rig.head.rotation.x += 0.19 * w
  },
  palm(rig, t, w, q, run, dt) {
    const arm = hand(rig, 1, 0, 0.1 - 0.012 * abs(sin(t * 7.5)), 0.47, w)
    open(arm, w, dt)
    rig.head.rotation.x += 0.2 * w
  },
  pleased(rig, t, w, q, run, dt) {
    const toss = hump((t % 1.5) - 0.2, 0.6)
    open(hand(rig, 1, 0.14, 0.18 + 0.1 * toss, 0.36, w), w, dt)
    rig.head.rotation.x -= 0.16 * w * toss
    rig.head.rotation.z += 0.09 * w
  },
  cheer(rig, t, w, q, run, dt) {
    const pump = abs(sin(t * 6.1)),
      k = w * ease(t, 0, 0.18)
    for (const s of [-1, 1]) open(hand(rig, s, s * (0.27 + 0.05 * pump), 0.72 + 0.14 * pump, 0.1, k), k, dt)
    rig.hips.position.y += 0.085 * pump * w * (1 - run)
    rig.head.rotation.x -= 0.24 * k
    rig.spine.rotation.x -= 0.09 * k
    for (const { thigh, shin, foot } of rig.legs) {
      const dip = 0.3 * (1 - pump) * w * (1 - run)
      thigh.rotation.x -= dip
      shin.rotation.x += 2 * dip
      foot.rotation.x -= dip
    }
  },
  slump(rig, t, w) {
    const k = w * hump(t, 1.6)
    rig.spine.rotation.x += 0.33 * k
    rig.head.rotation.x += 0.4 * k
    rig.head.rotation.y += 0.17 * sin(t * 6) * k
  },
  // A bundle on the left shoulder.
  shoulder(rig, t, w, q, run) {
    hand(rig, -1, -0.3, 0.66, 0.16, w)
    rig.spine.rotation.z -= 0.09 * w
    rig.spine.rotation.y *= 1 - 0.55 * w
    rig.head.rotation.z -= 0.12 * w
    rig.head.rotation.y -= 0.1 * w
  },
  trestle(rig, t, w, q, run, dt) {
    const take = ease(t, 0, 0.34)
    const lift = ease(t, 0.48, 1.47)
    const grip = take * (1 - ease(t, 1.51, 1.88))
    const down = grip * (1 - lift) * w
    rig.hips.position.y -= 0.28 * down
    rig.spine.rotation.x += 0.73 * down + 0.12 * grip * w
    rig.head.rotation.x -= 0.27 * down
    for (const side of [-1, 1]) {
      const arm = hand(rig, side, 0.24 * side, -0.33 + 0.34 * lift, 0.53 - 0.13 * lift, w)
      open(arm, w, dt, grip)
    }
  },
  stopCask(rig, t, w, q, run, dt) {
    const catchAt = ease(t, 0, 0.17)
    const yieldToWeight = ease(t, 0.13, 0.36) * (1 - ease(t, 0.42, 0.86))
    rig.hips.position.y -= 0.24 * catchAt * w
    rig.spine.rotation.x += (0.53 - 0.4 * yieldToWeight) * w
    rig.spine.rotation.z += 0.09 * yieldToWeight * w
    for (const side of [-1, 1]) {
      const arm = hand(rig, side, 0.28 * side, -0.145 - 0.14 * yieldToWeight, 0.58 - 0.16 * yieldToWeight, w)
      open(arm, w, dt, 1 - catchAt * 0.65)
    }
  },
  haul(rig, t, w, q, run, dt) {
    const grip = ease(t, 0.02, 0.23)
    const pull = ease(t, 0.2, 0.56) * (1 - ease(t, 0.62, 0.96))
    rig.hips.position.y -= 0.102 * pull * w
    rig.spine.rotation.x += w * (0.26 - 0.51 * pull)
    rig.head.rotation.x -= w * (0.4 - 0.17 * pull)
    for (const side of [-1, 1]) {
      const arm = hand(rig, side, 0.07 * side, 0.42 + 0.069 * side - pull * 0.29, 0.51 - 0.21 * pull, w)
      open(arm, w, dt, grip)
    }
  },
  scoop(rig, t, w, q, run, dt) {
    const k = w * hump(t, 0.61)
    rig.hips.position.y -= 0.31 * k
    rig.spine.rotation.x += 0.8 * k
    rig.head.rotation.x += 0.12 * k
    open(hand(rig, 1, 0.104, -0.36, 0.415, k), k, dt, ease(t, 0.17, 0.37))
    hand(rig, -1, -0.388, -0.045, 0.068, k)
  },
  // Down on the ground with one knee up and the weight on the other hand.
  sit(rig, t, w, q, run, dt) {
    const down = ease(w, 0, 1),
      breath = 0.01 * sin(t * 1.7)
    rig.hips.position.y = mix(rig.hips.position.y, 0.15, down)
    rig.hips.position.z -= 0.1 * down
    rig.hips.rotation.x -= 0.2 * down
    rig.spine.rotation.x = mix(rig.spine.rotation.x, 0.13 + breath, down)
    rig.spine.rotation.y = mix(rig.spine.rotation.y, 0.12, down)
    rig.head.rotation.x = mix(rig.head.rotation.x, 0.03 + breath, down)
    rig.head.rotation.y = mix(rig.head.rotation.y, 0.45 * sin(t * 0.37), down)
    for (const { s, thigh, shin, foot } of rig.legs) {
      const up = s > 0
      thigh.rotation.x = mix(thigh.rotation.x, up ? -1.98 : -1.3, down)
      thigh.rotation.z = mix(thigh.rotation.z, up ? 0.16 : -0.72, down)
      shin.rotation.x = mix(shin.rotation.x, up ? 1.94 : 1.75, down)
      foot.rotation.x = mix(foot.rotation.x, up ? 0.16 : 0.3, down)
    }
    hand(rig, 1, 0.17, 0.06, 0.4, down)
    open(hand(rig, -1, -0.31, -0.03, -0.2, down), down, dt)
  },
}
function fold(rig, w) {
  hand(rig, 1, -0.13, 0.2, 0.225, w)
  hand(rig, -1, 0.13, 0.145, 0.25, w)
}
// Gestures that need the staff put away.
const busy = new Set([
  'salaam',
  'scoop',
  'haul',
  'trestle',
  'stopCask',
  'sit',
  'cheer',
  'hold',
  'show',
  'treat',
  'wares',
  'clasp',
  'palm',
  'pleased',
  'wave',
])

// How far each one opens a smile, and how wide the mouth goes with it.
const joy = { cheer: [1, 0.62], wave: [0.95, 0.22], pleased: [0.95, 0], beckon: [0.8, 0.3], salaam: [0.7, 0] }

export function performances(rig) {
  const on = new Map()
  return (acts, t, dt, run = 0) => {
    if (!acts?.length && !on.size) return
    for (const a of acts ?? []) {
      const q = on.get(a.name) ?? { w: 0, since: t }
      Object.assign(q, a)
      q.live = true
      on.set(a.name, q)
    }
    let smile = 0,
      wide = 0
    for (const [name, q] of on) {
      const slow = name === 'sit'
      q.w = T.MathUtils.damp(q.w, q.live ? 1 : 0, slow ? (q.live ? 5 : 9) : q.live ? 13 : 10, dt)
      if (!q.live && q.w < 0.012) {
        on.delete(name)
        continue
      }
      q.live = false
      if ((busy.has(name) || q.bare) && q.w > 0.05) rig.pole.visible = false
      const [s, m] = joy[name] ?? [0, 0]
      smile = max(smile, s * q.w)
      wide = max(wide, m * q.w)
      poses[name]?.(rig, max(0, t - q.since), q.w, q, min(1, run), dt)
    }
    if (smile > 0.1) rig.articulate?.(wide, smile, 0)
  }
}
