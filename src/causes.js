// A short-lived tag follows actual transfers of momentum. Store IDs, not
// references to bodies or actors. A voyage can be saved between impacts.
import { incidentCredit } from './mishaps.js'
export function createCause(s, player, kind) {
  const n = (s.impactSerial = (s.impactSerial || 0) + 1)
  return { id: s.port + '-' + kind + '-' + n, kind, player: !!player, until: s.time + 16 }
}
// One sweep or running impact may reach more than one target.
export function playerCause(g) {
  const s = g.s
  if (g.attack) return (g.attack.cause ??= createCause(s, true, 'strike'))
  const hit = g.runningHit
  if (hit?.port === s.port && s.time >= hit.at && s.time - hit.at < 0.42) return hit.cause
  const cause = createCause(s, true, 'run')
  g.runningHit = { cause, port: s.port, at: s.time }
  return cause
}
export function causeOf(s, object) {
  const c = object?.cause
  if (c?.until >= s.time) return c
}
export function markCause(s, object, cause) {
  if (cause?.until >= s.time) object.cause = cause
  else delete object.cause
}

// Use one record even when a collision is followed by several accidents,
// and even if JSON has separated the copies of the original tag.
export function claimPenalty(s, cause) {
  if (!cause?.player) return 0
  const charged = (s.impactsPaid ??= [])
  if (charged.includes(cause.id)) return 0
  charged.push(cause.id)
  if (charged.length > 24) charged.shift()
  return true
}
export function causePenalty(s, cause, port, reason) {
  return claimPenalty(s, cause) ? incidentCredit(s, port, -1, reason) : 0
}

export function aidCredit(s, cause, port, reason) {
  if (!cause || cause.player) return 0
  const day = Math.floor(s.ship.day)
  const aided = (s.localAid ??= {})
  if (aided[port]?.day === day || aided[port]?.id === cause.id) return 0
  aided[port] = { day, id: cause.id }
  return incidentCredit(s, port, 1, reason)
}
