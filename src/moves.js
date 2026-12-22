// The traveller's larger movements, laid over the ordinary stride: jumps,
// dives, rolls, skids, hard landings, and lying where a fall ended. A pose is
// a set of joint angles. The body moves from one to the next through `current`,
// so an interrupted movement carries on from wherever the limbs are.
import * as T from 'three'
import { clamp, wrap } from './world.js'
import { ROLL } from './footwork.js'
import { reach } from './gesture.js'
const { sin, cos, PI, abs, min, max, exp } = Math
const TAU = PI * 2
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, t) => {
  const f = clamp((t - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
const V = T.Vector3
const THIGH = 0.403,
  SHIN = 0.395

// Angles in radians. Arms: raise (back is positive), turn, out, elbow. Legs:
// swing (back is positive), out, knee, foot. The first of each pair is the left
// of the picture as you face the traveller.
const stand = () => ({
  at: [0, 0.9, 0],
  hips: [0, 0, 0],
  spine: [0.05, 0, 0],
  head: [-0.05, 0, 0],
  lean: [0, 0],
  arms: [
    [0.1, 0, 0.2, -0.4],
    [0.1, 0, 0.2, -0.4],
  ],
  legs: [
    [-0.1, 0.08, 0.2, -0.1],
    [-0.1, 0.08, 0.2, -0.1],
  ],
  // Hands resting on something: a point for each, and how firmly.
  rest: [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
})
const pose = (change) => Object.assign(stand(), change)
function blend(a, b, k) {
  const out = {}
  for (const key in a)
    out[key] = a[key].map((v, i) =>
      Array.isArray(v) ? v.map((n, j) => mix(n, b[key][i][j], k)) : mix(v, b[key][i], k),
    )
  return out
}
// Poses at marks along a movement.
function through(marks, f) {
  let j = 0
  while (j < marks.length - 2 && f > marks[j + 1][0]) j++
  const [a, p] = marks[j],
    [b, q] = marks[j + 1]
  return blend(p, q, smooth(a, b, f))
}
const e = new T.Euler(),
  q = new T.Quaternion(),
  tip = new T.Quaternion(),
  v = new V(),
  spot = new V()
// Bend a leg so that the ankle is at a point, given where the hips are.
function plant(p, j, x, y, z, pitch = 0) {
  const s = j ? 1 : -1
  q.setFromEuler(e.set(...p.hips))
  v.set(s * 0.096, 0, 0).applyQuaternion(q)
  // The ankle stays on the ground while the body leans over it.
  spot.set(x, y, z).applyQuaternion(tip.setFromEuler(e.set(p.lean[0], 0, p.lean[1])).invert())
  v.set(spot.x - p.at[0] - v.x, spot.y - p.at[1] - v.y, spot.z - p.at[2] - v.z).applyQuaternion(q.invert())
  const d = clamp(v.length(), 0.2, THIGH + SHIN - 0.004)
  const out = Math.asin(clamp(v.x / d, -0.9, 0.9))
  const knee = Math.acos(clamp((d * d - THIGH ** 2 - SHIN ** 2) / (2 * THIGH * SHIN), -0.98, 1))
  const swing = -Math.atan2(v.z, -v.y) - Math.atan2(SHIN * sin(knee), THIGH + SHIN * cos(knee))
  p.legs[j] = [swing, s * out, knee, pitch - swing - knee - p.hips[0]]
  return p
}
const both = (l) => [[...l], [...l]]
// Put the leading side first. `n` is 1 when the right leads.
const lead = (a, b, n) => (n ? [b, a] : [a, b])

const ball = pose({
  spine: [0.85, 0, 0],
  head: [0.55, 0, 0],
  arms: both([-1.15, 0, 0.12, -1.3]),
  legs: both([-2.05, 0.06, 2.25, 0.35]),
})
const line = pose({
  // Straight from fingers to toes.
  spine: [-0.04, 0, 0],
  head: [0.16, 0, 0],
  arms: both([-3.02, 0, -0.06, -0.05]),
  legs: both([0.05, 0.02, 0.04, 0.95]),
})
const swan = pose({
  spine: [-0.32, 0, 0],
  head: [-0.3, 0, 0],
  arms: both([-0.35, 0, 1.42, -0.08]),
  legs: both([0.22, 0.02, 0.06, 0.95]),
})
const pike = pose({
  spine: [0.5, 0, 0],
  head: [0.1, 0, 0],
  arms: both([-2.35, 0, 0.1, -0.1]),
  legs: both([-0.95, 0.02, 0.08, 0.9]),
})

function leaping(g, n) {
  const kind = g.leapt?.kind ?? 'run'
  const vy = g.vertical / 8.65
  const spring = pose({
      spine: [-0.06, 0, 0],
      head: [-0.12, 0, 0],
      arms: both([-2.2, 0, 0.32, -0.45]),
      legs: both([0.16, 0.06, 0.12, 0.8]),
    }),
    gather = pose({
      spine: [0.28, 0, 0],
      head: [-0.16, 0, 0],
      arms: both([-1.15, 0, 0.75, -0.55]),
      legs: both([-1.12, 0.16, 1.5, 0.3]),
    }),
    reachDown = pose({
      spine: [0.16, 0, 0],
      head: [0.06, 0, 0],
      arms: both([-0.5, 0, 1.05, -0.55]),
      legs: lead([-0.62, 0.12, 0.62, -0.05], [-0.36, 0.12, 0.5, 0.05], n),
    })
  if (kind === 'stand' || kind === 'flip')
    return through(
      [
        [-1, spring],
        [-0.25, gather],
        [0.2, gather],
        [0.85, reachDown],
      ],
      -vy,
    )
  const far = kind === 'bound' ? 1.25 : 1
  const twist = n ? 1 : -1
  // One knee drives up, the other leg trails, and the arms answer them.
  const off = pose({
      hips: [0.06, 0.16 * twist, 0],
      spine: [0.16, -0.36 * twist, 0],
      head: [-0.14, 0.2 * twist, 0],
      arms: lead([0.85, 0, 0.25, -1.15], [-1.35 * far, 0, 0.18, -1.2], n),
      legs: lead([-1.42 * far, 0.05, 1.5, 0.1], [0.58 * far, 0.05, 0.2, 0.85], n),
    }),
    over = pose({
      hips: [0.05, 0.14 * twist, 0],
      spine: [0.24, -0.28 * twist, 0],
      head: [-0.16, 0.14 * twist, 0],
      arms: lead([0.5, 0, 0.85, -0.7], [-1.3, 0, 0.6, -0.55], n),
      legs: lead([-1.3 * far, 0.05, 0.62, 0.1], [0.62 * far, 0.06, 0.95, 0.75], n),
    }),
    down = pose({
      hips: [0, 0.05 * twist, 0],
      spine: [0.14, -0.1 * twist, 0],
      head: [0, 0, 0],
      arms: lead([0.1, 0, 0.95, -0.7], [-0.7, 0, 0.9, -0.6], n),
      legs: lead([-0.72, 0.06, 0.32, -0.02], [0.02, 0.08, 0.95, 0.3], n),
    })
  return through(
    [
      [-1.05, off],
      [-0.15, over],
      [0.95, down],
    ],
    -vy,
  )
}
function falling(g, t) {
  const c = t * 11.5
  return pose({
    hips: [0.1 + 0.05 * sin(c * 0.6), 0.08 * sin(c * 0.5), 0.07 * sin(c * 0.45)],
    spine: [0.12, 0.12 * sin(c), 0.1 * sin(c * 0.7)],
    head: [0.28, 0, 0],
    // Big circles, a half turn apart.
    arms: [
      [-1.35 + 1.25 * sin(c), 0, 1.0 + 0.45 * cos(c), -0.32],
      [-1.35 + 1.25 * sin(c + 2.6), 0, 1.0 + 0.45 * cos(c + 2.6), -0.32],
    ],
    legs: [
      [-0.55 + 0.5 * sin(c * 0.8), 0.14, 0.85 + 0.35 * cos(c * 0.8), 0.25],
      [-0.55 - 0.5 * sin(c * 0.8), 0.14, 0.85 - 0.35 * cos(c * 0.8), 0.25],
    ],
  })
}
const brace = pose({
  spine: [0.22, 0, 0],
  head: [0.24, 0, 0],
  arms: both([-0.72, 0, 0.85, -0.6]),
  legs: both([-0.5, 0.1, 0.62, -0.12]),
})
function diving(g, a) {
  const f = clamp((a.t - a.t0) / max(0.1, a.T), 0, 1)
  const high = smooth(4.2, 6.2, a.drop ?? 0)
  if (a.style === 'feet') {
    // Upright and narrow. Alternate jumps hold the nose.
    const fly = pose({
        spine: [-0.05, 0, 0],
        head: [0.2, 0, 0],
        arms: lead([-1.25, 0, 0.8, -0.55], [-0.35, 0, 0.95, -0.35], g.leapt?.n % 2),
        legs: lead([-0.95, 0.05, 1.2, 0.4], [-0.12, 0.05, 0.45, 0.7], g.leapt?.n % 2),
      }),
      pin = pose({
        spine: [0, 0, 0],
        head: [0.1, 0, 0],
        arms: both([0.04, 0, 0.03, -0.08]),
        legs: both([0.02, 0, 0.05, 0.95]),
      })
    if (g.leapt?.n % 2) pin.arms[1] = [-1.05, 0, -0.35, -2.05]
    // From a great height the arms and legs work for balance until the water is near.
    const wild = smooth(5, 9, a.drop ?? 0) * smooth(0.32, 0.55, a.eta) * smooth(0.12, 0.35, a.t - a.t0)
    return blend(wild > 0 ? blend(fly, falling(g, a.t), wild * 0.85) : fly, pin, smooth(0.38, 0.16, a.eta))
  }
  if (a.style === 'tuck') return ball
  if (a.style === 'open') {
    const down = cos(a.angle) < 0.35
    return down
      ? line
      : blend(line, pose({ arms: both([0.05, 0, 0.06, -0.06]), legs: both([0.02, 0, 0.04, 0.95]) }), 1)
  }
  const spring = pose({
    spine: [-0.1, 0, 0],
    head: [-0.1, 0, 0],
    arms: both([-2.75, 0, 0.12, -0.12]),
    legs: both([0.14, 0.02, 0.08, 0.95]),
  })
  return through(
    [
      [0, spring],
      [0.36, blend(pike, swan, high)],
      [0.6, blend(blend(pike, line, 0.55), swan, high)],
      [0.92, line],
    ],
    f,
  )
}
function rolling(g, f) {
  const { kind = 'tuck', side = 1 } = g.rolled ?? {}
  const dive = kind === 'dive'
  // The angle through the roll. A diving roll flies flat before the hands touch.
  const turn =
    TAU * (dive ? mix(smooth(-0.35, 1, f) - 0.13 * (1 - f), f, 0.25) : mix(smooth(0, 0.92, f), f, 0.35))
  const height = (y) => [0, y, 0]
  const hands = pose({
      at: height(dive ? 0.92 : 0.7),
      spine: [dive ? 0.15 : 0.75, 0.3 * side, 0],
      head: [dive ? -0.1 : 0.45, 0, 0],
      arms: both([-2.45, 0, 0.2, -0.3]),
      legs: dive
        ? both([0.28, 0.08, 0.35, 0.8])
        : lead([-1.1, 0.1, 1.45, 0], [-0.35, 0.1, 1.2, 0.4], side > 0),
    }),
    tucked = blend(ball, ball, 0),
    rise = pose({
      at: height(0.56),
      spine: [0.72, 0, 0],
      head: [-0.1, 0, 0],
      arms: both([-0.9, 0, 0.3, -0.8]),
      legs: lead([-1.9, 0.08, 1.95, 0], [-0.75, 0.08, 1.95, 0.6], side > 0),
    }),
    up = pose({
      at: height(0.8),
      spine: [0.35, 0, 0],
      head: [-0.2, 0, 0],
      arms: lead([0.5, 0, 0.3, -1.2], [-0.9, 0, 0.2, -1.2], side > 0),
      legs: lead([-1.0, 0.05, 1.1, 0], [0.2, 0.05, 0.7, 0.6], side > 0),
    })
  tucked.at = height(0.6)
  const back = blend(tucked, tucked, 0)
  back.at = height(0.37)
  // Over one shoulder, across the back.
  for (const p of [tucked, back]) {
    p.spine[2] = 0.34 * side
    p.hips[2] = 0.26 * side
    p.hips[1] = 0.4 * side
  }
  return {
    turn,
    p: through(
      [
        [0, hands],
        [dive ? 0.34 : 0.2, dive ? hands : tucked],
        [0.46, tucked],
        [0.66, back],
        [0.84, rise],
        [1, up],
      ],
      f,
    ),
  }
}
function skid(g, k) {
  const h = g.s.heading - k.dir,
    mx = sin(h),
    mz = cos(h)
  const f = clamp(k.t / k.dur, 0, 1)
  const side = abs(mx) > 0.3 ? Math.sign(mx) : k.side
  const j = side > 0 ? 1 : 0
  const out = smooth(0.7, 1, f)
  if (k.kind === 'slide') {
    // Down on one hip with a hand behind, then up over the folded leg.
    const low = pose({
      at: [0, 0.31, -0.1],
      hips: [-0.42, 0, 0.16 * side],
      spine: [0.34, -0.3 * side, -0.2 * side],
      head: [0.05, 0.2 * side, 0.1 * side],
      arms: lead([0.75, 0, 0.75, -0.25], [-1.0, 0, 0.85, -0.45], j === 0 ? 1 : 0),
    })
    plant(low, j, mx * 0.62 + 0.1 * side, 0.13, mz * 0.62, -0.45)
    plant(low, 1 - j, mx * 0.16 - 0.2 * side, 0.1, mz * 0.16 - 0.02, 0.9)
    low.rest[1 - j] = [-0.42 * side, 0.06, -0.42, 1]
    const up = pose({
      at: [0, 0.62, 0],
      spine: [0.62, 0, 0],
      arms: both([-0.7, 0, 0.6, -0.8]),
      legs: lead([-1.35, 0.1, 1.5, 0], [-0.4, 0.1, 1.5, 0.5], j),
    })
    return blend(low, up, smooth(0.66, 0.96, f))
  }
  const deep = k.kind === 'turn' ? 0.22 : 0.13
  const p = pose({
    at: [-mx * 0.08, 0.9 - deep, -mz * 0.1],
    hips: [0, side * (k.kind === 'stop' ? 0.45 : 0.1), 0],
    spine: [0.3 + 0.12 * mz, -side * 0.25, -mx * 0.2],
    head: [-0.1, -side * 0.2, 0],
    lean: [-mz * 0.3 * (1 - f), mx * 0.36 * (1 - f)],
    arms: lead([0.35, 0, 1.15, -0.55], [-0.95, 0, 0.95, -0.7], j),
  })
  // The braced foot goes out along the slide, heel first.
  const reachOut = 0.44 - 0.16 * f
  plant(p, j, 0.1 * side + mx * reachOut, 0.115, mz * reachOut, -0.24 * max(0, mz))
  plant(p, 1 - j, -0.12 * side - mx * 0.1, 0.13, -0.16 - 0.06 * mz, 0.3)
  return out && k.kind === 'stop'
    ? blend(p, plant(plant(stand(), 0, -0.1, 0.105, 0), 1, 0.1, 0.105, 0.05), out)
    : p
}
function crouch(y, spread, bow, hands, side = 1) {
  const p = pose({
    at: [0, y, -0.06],
    hips: [0.12, 0, 0],
    spine: [bow, 0, 0],
    head: [-bow * 0.45, 0, 0],
    arms: both([-0.7, 0, 0.55, -0.7]),
  })
  plant(p, 0, -spread, 0.105, side < 0 ? 0.16 : -0.06, side < 0 ? 0 : 0.25)
  plant(p, 1, spread, 0.105, side < 0 ? -0.06 : 0.16, side < 0 ? 0.25 : 0)
  if (hands) {
    p.rest[side > 0 ? 1 : 0] = [side * 0.24, 0.06, 0.42, 1]
    if (hands > 1) p.rest[side > 0 ? 0 : 1] = [-side * 0.24, 0.06, 0.36, 1]
    else p.arms[side > 0 ? 0 : 1] = [0.75, 0, 0.8, -0.35]
  }
  return p
}
// Hands and knees, and flat on the ground.
const fours = pose({
  at: [0, 0.46, -0.12],
  hips: [1.32, 0, 0],
  spine: [0.1, 0, 0],
  head: [-0.75, 0, 0],
  arms: both([-1.5, 0, 0.1, -0.1]),
  legs: [
    [-1.42, 0.12, 1.62, 0.75],
    [-1.28, 0.12, 1.52, 0.75],
  ],
  rest: [
    [-0.24, 0.06, 0.5, 1],
    [0.24, 0.06, 0.46, 1],
  ],
})
const prone = pose({
  at: [0, 0.17, 0.05],
  hips: [1.5, 0.05, 0.04],
  spine: [-0.06, 0.05, 0.05],
  head: [-0.32, 0.5, 0],
  arms: [
    [-2.4, 0, 0.55, -1.0],
    [-1.6, 0, 0.7, -1.5],
  ],
  legs: [
    [0.06, 0.16, 0.12, 0.9],
    [-0.3, 0.3, 0.75, 0.9],
  ],
})
const kneel = pose({
  at: [0, 0.5, -0.05],
  hips: [0.12, 0, 0],
  spine: [0.42, 0, 0],
  head: [-0.2, 0, 0],
  arms: both([-0.55, 0, 0.25, -0.7]),
  legs: [
    [-0.12, 0.08, 1.62, 0.85],
    [-1.5, 0.1, 1.42, 0],
  ],
})
function landing(g, l) {
  const f = clamp(l.t / l.dur, 0, 1)
  const rest = plant(plant(stand(), 0, -0.12, 0.105, 0), 1, 0.12, 0.105, 0.04)
  if (l.kind === 'deep' || l.kind === 'hard') {
    const hard = l.kind === 'hard'
    const low = crouch(hard ? 0.4 : 0.5, 0.17, hard ? 0.95 : 0.7, hard ? 2 : 1, l.side)
    return through(
      [
        [0, crouch(0.66, 0.15, 0.4, 0, l.side)],
        [0.16, low],
        [hard ? 0.5 : 0.34, low],
        [1, rest],
      ],
      f,
    )
  }
  const down = crouch(0.44, 0.16, 0.9, 2, l.side)
  if (l.kind === 'knees')
    return through(
      [
        [0, down],
        [0.2, fours],
        [0.48, fours],
        [0.7, kneel],
        [0.98, rest],
      ],
      f,
    )
  return through(
    [
      [0, down],
      [0.13, fours],
      [0.22, prone],
      [0.46, prone],
      [0.62, fours],
      [0.8, kneel],
      [0.99, rest],
    ],
    f,
  )
}
function lying(g, d, t) {
  const s = d.side
  if (d.wet)
    return pose({
      at: [0, 0.94, 0],
      hips: [1.5, 0.1 * sin(t * 0.7), 0.05 * sin(t)],
      spine: [0.16, 0, 0],
      head: [0.35, 0.1, 0],
      arms: [
        [-1.9, 0, 0.75 + 0.08 * sin(t * 1.1), -0.4],
        [-1.5, 0, 0.9, -0.5],
      ],
      legs: [
        [-0.42, 0.18, 0.35, 0.8],
        [-0.55 + 0.05 * sin(t * 0.9), 0.14, 0.45, 0.8],
      ],
    })
  const down = crouch(0.4, 0.18, 1.0, 2, s)
  const still = blend(prone, prone, 0)
  still.at = [0, 0.16, 0.05]
  still.hips = [1.52, 0.1, 0.3 * s]
  still.spine = [0.02, 0.18 * s, 0.1 * s]
  still.head = [0.02, 0.75 * s, 0.1]
  still.arms = lead([-2.6, 0, 0.35, -0.55], [0.25, 0, 0.55, -0.7], s > 0)
  still.legs = lead([-0.75, 0.35, 1.25, 0.8], [0.04, 0.12, 0.1, 0.95], s > 0)
  const thrown = blend(still, still, 0)
  thrown.at = [0, 0.24, 0.05]
  return through(
    [
      [0, down],
      [0.12, crouch(0.32, 0.18, 1.15, 2, s)],
      [0.27, thrown],
      [0.4, still],
      [2, still],
    ],
    d.t,
  )
}
function teetering(t) {
  const c = t * 8.5
  const p = pose({
    at: [0, 0.8, -0.1],
    hips: [0.1, 0, 0.04 * sin(c * 0.5)],
    spine: [0.22 + 0.16 * sin(c * 0.5), 0, 0.08 * sin(c * 0.5 + 1)],
    head: [0.3, 0, 0],
    lean: [0.05 * sin(c * 0.5) - 0.03, 0],
    arms: [
      [-1.2 + 0.85 * sin(c), 0, 1.1 + 0.4 * cos(c), -0.25],
      [-1.2 + 0.85 * sin(c + 2.2), 0, 1.1 + 0.4 * cos(c + 2.2), -0.25],
    ],
  })
  plant(p, 0, -0.11, 0.105, 0.02)
  return plant(p, 1, 0.11, 0.105, -0.05)
}
function sinking(g, k) {
  const { way, angle } = g.plunged
  const p = way === 'head' ? line : way === 'ball' ? ball : way === 'flat' ? falling(g, g.s.time * 0.5) : null
  if (way === 'head') {
    // Level off and swim up.
    const up = smooth(1.5, -1.4, k.v)
    return { p: blend(line, swan, up * 0.8), turn: mix(angle, 0.75, up) }
  }
  return {
    p: p ?? pose({ arms: both([-1.9, 0, 0.7, -0.3]), legs: both([-0.1, 0.1, 0.4, 0.9]) }),
    turn: angle * smooth(-1.5, 2, k.v),
  }
}

export function acrobat(rig) {
  const { body, hips, spine, head, arms, legs, pole } = rig
  let current = null,
    weight = 0,
    turn = 0,
    spin = 0,
    was = '',
    vx = 0,
    vz = 0,
    ax = 0,
    az = 0
  const to = new T.Quaternion(),
    whole = new T.Quaternion(),
    side = new V(1, 0, 0),
    point = new V()
  const set = (joint, x, y, z, w) => joint.quaternion.slerp(to.setFromEuler(e.set(x, y, z)), w)
  return function stunt(g, dt, sea, wet = false) {
    const s = g.s
    if (g.swimming !== wet) return
    let want = null,
      name = '',
      angle = 0,
      quick = 26,
      share = 1,
      feet = 1
    const outside = !sea && !s.below && !g.fight && !g.kites
    if (!outside && !g.fallen) name = ''
    else if (g.fallen) {
      name = 'fallen'
      want = lying(g, g.fallen, s.time)
      quick = 30
    } else if (wet) {
      if (g.sink && g.plunged && s.time - g.plunged.t < 3) {
        const q = sinking(g, g.sink)
        want = q.p
        angle = q.turn
        name = 'sink'
        quick = 11
        share = smooth(-2.1, -0.6, g.sink.v)
      }
    } else if (g.roll > 0) {
      const q = rolling(g, 1 - g.roll / ROLL)
      want = q.p
      angle = q.turn
      name = 'roll'
      quick = 34
    } else if (g.motion || g.reel) name = ''
    else if (g.jumpCount) {
      const a = g.air
      if (a?.style) {
        want = diving(g, a)
        angle = a.angle
        name = 'dive'
        quick = a.style === 'tuck' ? 20 : 15
      } else {
        want = leaping(g, (g.leapt?.n ?? 0) % 2)
        const fall = smooth(6.8, 10.5, -g.vertical) * (s.trial ? 0 : 1)
        if (fall) {
          const near = a && a.eta < 0.24 ? smooth(0.24, 0.08, a.eta) : 0
          want = blend(want, blend(falling(g, s.time), brace, near), fall)
        }
        if (g.leapt?.kind === 'flip' && s.time - g.leapt.t < 0.56) {
          // The second spring goes over forwards.
          const f = clamp((s.time - g.leapt.t) / 0.54, 0, 1)
          angle = TAU * mix(smooth(0, 1, f), f, 0.4)
          want = blend(want, ball, sin(PI * f))
        }
        name = 'jump'
        quick = 21
      }
    } else if (g.landed) {
      name = g.landed.kind
      if (name === 'absorb' || name === 'stumble') {
        // The legs run on. The trunk pitches forward and the arms catch up.
        const f = g.landed.t / g.landed.dur,
          c = g.landed.t * 15,
          k = name === 'stumble' ? 1 : 0.55
        want = pose({
          at: [0, 0.9 - 0.2 * k * (1 - f), 0],
          hips: [0.2 * k, 0, 0],
          spine: [0.72 * k * (1 - f) + 0.1, 0.2 * sin(c), 0.12 * sin(c * 0.7) * k],
          head: [-0.4 * k, 0, 0],
          arms: [
            [-1.1 + 0.8 * sin(c), 0, 0.8 + 0.4 * cos(c), -0.5],
            [-1.1 + 0.8 * sin(c + 2.4), 0, 0.8 + 0.4 * cos(c + 2.4), -0.5],
          ],
        })
        feet = 0
        share = min(1, 1.5 * (1 - f)) * (name === 'stumble' ? 1 : 0.75)
      } else {
        want = landing(g, g.landed)
        quick = name === 'deep' ? 26 : 17
      }
    } else if (g.skid) {
      want = skid(g, g.skid)
      name = 'skid'
      quick = 24
    } else if (g.teeter > 0.03 && g.speed < 1) {
      want = teetering(s.time)
      share = g.teeter
      name = 'edge'
    }
    // Lean into a change of speed or direction, from the feet.
    if (dt > 0) {
      const k = 1 - exp(-dt * 9)
      const run = !g.jumpCount && !g.roll && !g.motion && !wet && outside && !g.skid && !g.landed
      ax += ((run ? clamp((g.vx - vx) / dt, -46, 46) : 0) - ax) * k
      az += ((run ? clamp((g.vz - vz) / dt, -46, 46) : 0) - az) * k
      vx = g.vx || 0
      vz = g.vz || 0
    }
    const h = s.heading
    const forward = ax * sin(h) - az * cos(h),
      left = -ax * cos(h) - az * sin(h)
    let leanX = clamp(forward * 0.0125, -0.2, 0.26),
      leanZ = clamp(-left * 0.0125, -0.3, 0.3)
    if (want) {
      if (!current || weight < 0.02) current = blend(want, want, 0)
      else current = blend(current, want, 1 - exp(-dt * quick))
      if (name !== was) quick = 0
      weight += (share - weight) * (1 - exp(-dt * (name === 'roll' || name === 'fallen' ? 40 : 24)))
    } else weight *= exp(-dt * (wet ? 6 : 13))
    was = name
    // A whole turn ends where it began. A part of one is brought back.
    if (angle || (want && ['roll', 'dive', 'sink', 'jump'].includes(name))) {
      turn = angle
      spin = 1
    } else {
      turn = wrap(turn) * exp(-dt * 13)
      spin = abs(turn) > 0.01 ? 1 : 0
    }
    if (weight > 0.004 && current) {
      const p = current,
        w = weight
      hips.position.lerp(point.set(...p.at), w)
      set(hips, ...p.hips, w)
      set(spine, ...p.spine, w)
      set(head, ...p.head, w)
      leanX = mix(leanX, p.lean[0], w)
      leanZ = mix(leanZ, p.lean[1], w)
      for (const [j, { s: r, upper, lower, hand }] of arms.entries()) {
        const [x, y, z, bend] = p.arms[j]
        set(upper, x, y, r * z, w)
        set(lower, bend, 0, 0, w)
        hand.rotation.x *= 1 - w
      }
      if (feet)
        for (const [j, { s: r, thigh, shin, foot }] of legs.entries()) {
          const [x, z, bend, pitch] = p.legs[j]
          set(thigh, x, 0, r * z, w)
          set(shin, bend, 0, 0, w)
          set(foot, pitch, 0, 0, w)
        }
      if (w > 0.4 && (!['skid', 'edge', 'absorb', 'jump'].includes(name) || g.skid?.kind === 'slide'))
        pole.visible = false
    }
    if (spin && turn) hips.quaternion.premultiply(whole.setFromAxisAngle(side, turn))
    if (weight > 0.004 && current && !turn)
      for (const [j, arm] of arms.entries()) {
        const [x, y, z, hold] = current.rest[j]
        if (hold < 0.05) continue
        point
          .set(x, y, z)
          .sub(hips.position)
          .applyQuaternion(whole.copy(hips.quaternion).invert())
          .applyQuaternion(whole.copy(spine.quaternion).invert())
        reach(arm, point, hold * weight)
        arm.hand.rotation.x = mix(arm.hand.rotation.x, -1.1, hold * weight)
      }
    body.rotation.x = leanX
    body.rotation.z = leanZ
  }
}
