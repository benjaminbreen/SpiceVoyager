// Customs. Each port's harbour officer takes a share of what a visiting
// merchant sells there. Freight is its owner's to answer for. A merchant can
// anchor down the coast instead and bring the cargo in by boat, and then may
// have the harbour watch to deal with.
import { allPorts } from './coasts.js'
import { daylight, hourOf } from './daylight.js'
import { dutyShare } from './skills.js'
import { officerOf } from './cast.js'
import { watchSeed } from './quay.js'
import { pleased, presentShare } from './gifts.js'

// The officer's share, in hundredths.
export const rate = (port) => officerOf(port)?.duty ?? 0
// True once the cargo of this call has been landed unseen.
export const landedUnseen = (s, port = s.port) => attempted(s, port) && !s.customs.inspected
export const attempted = (s, port = s.port) =>
  !!s.customs && s.customs.port === port && s.customs.visit === watchSeed(s, port)
// Reckoned lot by lot, so selling a cargo piecemeal costs the same as selling it whole.
export const dutyOn = (s, value, port = s.port) =>
  value > 0 && !landedUnseen(s, port)
    ? Math.round((value * rate(port) * dutyShare(s) * (pleased(s, port) ? presentShare : 1)) / 100)
    : 0
// The watch wants twice the duty, and never less than an ordinary fine.
export const fineFor = (s, value, port = s.port) => Math.max(12, 2 * Math.round((value * rate(port)) / 100))
// How likely the officer's men are to see a boat come in at a place: nearly sure
// beside the town by day, and unlikely two hundred paces off or after dark.
export function chanceSeen(s, port, at) {
  const { dock } = allPorts[port],
    far = Math.hypot(at.x - dock.x, at.z - dock.z)
  const day = Math.min(0.95, Math.max(0.08, 1.12 - far / 185))
  return day * (1 - 0.55 * daylight(hourOf(s)).night)
}
// The roll is fixed for the call. A better place or hour can still save it.
export const seenLanding = (s, port, at) =>
  ((watchSeed(s, port) >>> 7) % 1000) / 1000 < chanceSeen(s, port, at)

// Land this call's cargo at `at` without the officer's list. `value` is what it
// would sell for here. Nothing sold on this call pays duty. Returns the fine the
// watch will ask if the boat was seen, and 0 if it was not.
export function landUnseen(s, value, at) {
  if (s.port < 0 || s.room || s.country || s.alarm || !(value > 0) || attempted(s)) return null
  const fine = seenLanding(s, s.port, at) ? fineFor(s, value) : 0
  s.customs = { port: s.port, visit: watchSeed(s) }
  return fine
}
