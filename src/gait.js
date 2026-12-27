// The path of an ankle through one stride, for a walk, a run and a sprint.
// Distances are in metres from the hip joint and the ground. The foot on the
// ground goes straight back at the speed of the ground, so it does not slide.
import { clamp } from './world.js'
const { cos, PI } = Math
const TAU = PI * 2
const mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, t) => {
  const f = clamp((t - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
// Each swing begins where the toe leaves the ground: [when, forward, height].
const kinds = {
  walk: {
    plant: 0.6,
    front: 0.35,
    back: 0.39,
    heel: 0.11,
    swing: [
      [0, -0.39, 0.11],
      [0.24, -0.25, 0.17],
      [0.5, 0.05, 0.1],
      [0.76, 0.31, 0.06],
      [1, 0.35, 0.01],
    ],
  },
  run: {
    plant: 0.33,
    front: 0.27,
    back: 0.5,
    heel: 0.15,
    swing: [
      [0, -0.5, 0.15],
      [0.2, -0.56, 0.36],
      [0.42, -0.28, 0.47],
      [0.64, 0.12, 0.34],
      [0.84, 0.38, 0.15],
      [1, 0.27, 0],
    ],
  },
  sprint: {
    plant: 0.27,
    front: 0.3,
    back: 0.6,
    heel: 0.19,
    swing: [
      [0, -0.6, 0.19],
      [0.18, -0.68, 0.46],
      [0.38, -0.36, 0.62],
      [0.6, 0.14, 0.5],
      [0.8, 0.48, 0.27],
      [1, 0.3, 0],
    ],
  },
}
// A smooth curve through the marks, in and out along the ground.
function along(marks, u, k) {
  let j = 0
  while (j < marks.length - 2 && u > marks[j + 1][0]) j++
  const a = marks[j],
    b = marks[j + 1],
    d = b[0] - a[0],
    t = clamp((u - a[0]) / d, 0, 1)
  // At either end the foot is moving back with the ground.
  const drift = k === 1 ? -0.12 : 0
  const before = marks[j - 1],
    after = marks[j + 2]
  const m0 = before ? ((b[k] - before[k]) / (b[0] - before[0])) * d : k === 1 ? drift : (b[k] - a[k]) * 0.8,
    m1 = after ? ((after[k] - a[k]) / (after[0] - a[0])) * d : drift
  const t2 = t * t,
    t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1
}
function step(kind, cycle, plant) {
  const g = kinds[kind]
  if (cycle < plant) {
    const f = cycle / plant
    const off = smooth(0.52, 1, f)
    return {
      z: mix(g.front, -g.back, f),
      y: g.heel * off * off,
      // Toe up at first touch, then flat, then over the ball of the foot.
      pitch:
        -(kind === 'walk' ? 0.32 : 0.1) * (1 - smooth(0, 0.2, f)) + (kind === 'walk' ? 0.62 : 0.86) * off,
    }
  }
  const u = (cycle - plant) / (1 - plant)
  return {
    z: along(g.swing, u, 1),
    y: Math.max(0, along(g.swing, u, 2)),
    pitch: mix(kind === 'walk' ? 0.62 : 1.05, kind === 'walk' ? -0.3 : -0.14, smooth(0.1, 0.86, u)),
  }
}
// `walk` and `sprint` are shares from 0 to 1. The run lies between them.
export function plantOf(walk, sprint) {
  return mix(mix(kinds.run.plant, kinds.sprint.plant, sprint), kinds.walk.plant, walk)
}
export function ankle(phase, walk, sprint) {
  const cycle = (((phase / TAU) % 1) + 1) % 1
  const plant = plantOf(walk, sprint)
  const out = { z: 0, y: 0, pitch: 0 }
  for (const [kind, share] of [
    ['walk', walk],
    ['run', (1 - walk) * (1 - sprint)],
    ['sprint', (1 - walk) * sprint],
  ]) {
    if (share < 0.004) continue
    const q = step(kind, cycle, plant)
    out.z += q.z * share
    out.y += q.y * share
    out.pitch += q.pitch * share
  }
  return out
}
// The hips are highest over the straight leg in a walk, and lowest over the
// bent leg in a run, which leaves the ground between steps.
export function rise(phase, walk, sprint) {
  const c = cos(2 * (phase - PI * plantOf(walk, sprint)))
  return walk * (-0.026 + 0.02 * c) + (1 - walk) * (-0.052 - 0.012 * sprint - (0.046 + 0.008 * sprint) * c)
}
// Ground covered by one step at a given speed.
export const stepLength = (v) => 0.42 + 0.146 * Math.min(10.5, v)
export const walkShare = (energy) => 1 - smooth(0.5, 0.86, energy)

// A resident walks from -radius to +radius and back. Fit a whole number of
// steps to each crossing so the feet keep their phase through both turns.
export function laneGait(offset, radius, velocity, heading, speakerYaw = null) {
  const length = 2 * radius
  const distance = velocity < 0 ? length + (radius - offset) : radius + offset
  const turn = 1 - smooth(-0.135, 0.135, velocity)
  return {
    phase: (distance * PI * Math.round(length / 0.47)) / length,
    yaw: speakerYaw ?? heading - PI * turn,
    speed: speakerYaw == null ? Math.abs(velocity) : 0,
  }
}
export { smooth, mix }
