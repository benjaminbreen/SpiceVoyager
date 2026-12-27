// Customs. Each port's harbour officer takes a share of what a visiting
// merchant sells there. Freight is its owner's to answer for. A merchant can
// have a cargo landed unseen instead, and then may have the harbour watch to
// deal with.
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
// The officer's men see two boats in three. The roll is fixed for the call.
export const seenLanding = (s, port = s.port) => (watchSeed(s, port) >>> 7) % 3 > 0

// Land this call's cargo without the officer's list. `value` is what it would
// sell for here. Nothing sold on this call pays duty. Returns the fine the
// watch will ask if the boat was seen, and 0 if it was not.
export function landUnseen(s, value) {
  if (s.port < 0 || s.room || s.country || s.alarm || !(value > 0) || attempted(s)) return null
  const fine = seenLanding(s) ? fineFor(s, value) : 0
  s.customs = { port: s.port, visit: watchSeed(s) }
  return fine
}
