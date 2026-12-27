import { smooth } from './gait.js'

const { sin, cos, PI, abs, sqrt } = Math

// The same sling unloads and reloads a parcel. The porter goes round it
// while it rests on the boards and returns to his starting side empty.
export function handoff(time, dir) {
  const beat = time % 26
  const a = 13 - abs(13 - beat)
  const walk = smooth(6.52, 10.34, a)
  const down = smooth(10.34, 11.1, a)
  const circle = smooth(12.2, 13.8, beat)
  const empty = smooth(21.2, 22.8, beat)
  const arc = PI * (circle - empty)
  // Turn to the tangent before taking the first step around the parcel.
  const pivot = (start) => smooth(start, start + 0.48, beat) - smooth(start + 1.92, start + 2.4, beat)
  const yaw = (dir > 0 ? PI : 0) + dir * (arc + (PI / 2) * (pivot(20.8) - pivot(11.8)))
  const crossing = beat <= 13 ? walk : 2 - walk
  const phase = PI * (11 * crossing + 5 * (circle + empty))
  const pace = (u) => 2 * sqrt(u * (1 - u))
  const speed = 0.59 * pace(walk) + 0.43 * (pace(circle) + pace(empty))
  return {
    lift: smooth(0.32, 2.3, a),
    slide: smooth(2.19, 4.42, a),
    lower: smooth(4.36, 5.82, a),
    loose: smooth(5.89, 6.5, a),
    grip: smooth(5.15, 5.82, a) * (1 - smooth(11.1, 11.39, a)),
    bend: down * (1 - smooth(11.31, 11.85, a)),
    down,
    travel: 4.74 * walk,
    bob: 0.021 * pace(walk) * cos(2 * phase),
    x: 0.76 * sin(arc),
    z: dir * 0.49 * cos(arc),
    yaw,
    phase,
    speed,
  }
}
