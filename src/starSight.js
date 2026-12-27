// A star sight at midnight with the kamal, a small board on a knotted cord.
// Indian Ocean pilots held its lower edge on the horizon and moved it until the
// upper edge touched the star, then counted knots. Heights are in isba,
// "fingers", of about 1.6 degrees.
import { entries } from './gazetteer.js'
import { gifted } from './skills.js'
import { clamp } from './world.js'

export const isba = 1.6
// The pole star stands as high as the port lies north. Near the equator it is
// lost in the haze, so the pilot turns to Kochab, one of the two Guards, and far
// to the south to the Plough. Each is measured at its highest.
export function starFor(to) {
  const { lat } = entries[to]
  if (lat > 6.4) return { name: 'the Pole Star', fingers: lat / isba }
  if (lat > -8) return { name: 'the brighter Guard', fingers: (14.5 + lat) / isba }
  return { name: 'the Plough', fingers: (26.5 + lat) / isba }
}
export const canSight = (q, s) =>
  !!q && q.phase === 'out' && !q.sight && (!q.fast || (!!s && gifted(s, 'stars')))
export const tries = 3
export function newSight(q, steady = false, pilot = false) {
  return {
    ...starFor(q.to),
    to: q.to,
    t: 0,
    size: 0,
    held: false,
    best: null,
    last: null,
    tries: 0,
    over: 0,
    steady,
    // A pilot who has done this all his life holds the board nearly still.
    still: pilot ? 0.35 : 1,
    frozen: false,
  }
}
// The hand rides the swell. The slower beat is the ship and the quicker one the arm.
export const sway = (v) =>
  v.steady || v.frozen ? 0 : (v.still ?? 1) * (0.34 * Math.sin(v.t * 1.55) + 0.12 * Math.sin(v.t * 3.7 + 1))
export const edge = (v) => v.size + (v.size > 0.2 ? sway(v) : 0)
// A hand can judge a low star more finely than a high one.
export const slack = (v) => 0.12 + v.fingers * 0.03
export const grade = (miss, v) => (miss <= slack(v) ? 'true' : miss <= slack(v) * 2.8 ? 'near' : 'wide')
// Hold to draw the board toward the eye. Letting go takes the reading.
export function tickSight(v, dt, held) {
  v.t += dt
  if (v.over) {
    v.over += dt
    return v.over > 1.9
  }
  if (held) {
    if (!v.held) {
      v.size = 0
      v.frozen = false
    }
    v.held = true
    v.last = null
    v.size = Math.min(v.fingers * 1.5 + 2, v.size + (dt * v.fingers) / 2.7)
  } else if (v.held) {
    v.held = false
    if (v.size < 1.2) {
      v.size = 0
      return false
    }
    const read = edge(v),
      miss = Math.abs(read - v.fingers)
    v.size = read
    v.frozen = true
    v.tries++
    v.last = { read, miss, grade: grade(miss, v), high: read > v.fingers }
    if (!v.best || miss < v.best.miss) v.best = v.last
    if (v.last.grade === 'true' || v.tries >= tries) v.over = 0.001
  }
  return false
}
// Days taken off a passage, with the food and water they would have used.
export function shorten(q, days) {
  const part = days / q.days,
    water = Math.floor(q.water * part)
  q.water -= water
  q.food -= Math.floor(q.food * part)
  q.days -= days
  return water
}
export const spareDays = (q) => (q.days > 12 ? 2 : q.days > 3 ? 1 : 0)
// What a good sight is worth: a shorter passage, less water drunk, and time in
// hand before the next boat unloads.
export function keepSight(q, v) {
  if (q.sight) return q.sight
  const got = v?.best?.grade ?? 'none',
    saved = got === 'true' ? spareDays(q) : 0
  q.sight = {
    grade: got,
    saved,
    water: shorten(q, saved),
    lead: got === 'true' ? 24 : got === 'near' ? 8 : 0,
  }
  return q.sight
}
export const count = (n) =>
  clamp(Math.round(n * 2) / 2, 0, 20)
    .toString()
    .replace('.5', '½')
    .replace(/^0½/, '½')
