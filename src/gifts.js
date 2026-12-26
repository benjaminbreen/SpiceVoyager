// What six of the travelers can do that nobody else can. Each is a dealing with
// a person who is already in the port, on a page that is already there. The
// line that says so on the title page is `perk`, in travelers.js.
import { ability, earn, gifted } from './skills.js'
import { castOf, officerOf } from './cast.js'
import { vouch } from './goodname.js'
import { watchSeed } from './quay.js'
import { capacityOf, occupied } from './hold.js'

const now = (s) => ({ port: s.port, visit: watchSeed(s, s.port) })
const thisCall = (s, was, port = s.port) => !!was && was.port === port && was.visit === watchSeed(s, port)

// Phaulkon rose at court by knowing whom to please. The officer who has had a
// present takes a quarter of the duty for the rest of the call.
export const presentCost = 3
export const presentShare = 0.25
export const pleased = (s, port = s.port) => thisCall(s, s.pleased, port)
export const mayPlease = (s) => gifted(s, 'court') && s.port >= 0 && !!officerOf(s.port) && !pleased(s)
export function please(s) {
  if (!mayPlease(s) || s.coins < presentCost) return false
  s.coins -= presentCost
  s.pleased = now(s)
  vouch(s, 'gift')
  return true
}

// Manucci lived by treating the sick. One person in each call asks for him.
export function patient(s) {
  if (!gifted(s, 'physic') || s.port < 0 || thisCall(s, s.treated)) return null
  const list = castOf(s.port).filter((p) => p.kind !== 'officer' && !p.key.endsWith('-m'))
  return list.length ? list[watchSeed(s, s.port) % list.length] : null
}
export const physicFee = (s) => 4 + 2 * ability(s, 'knowledge')
export function treat(s) {
  if (!patient(s)) return 0
  const fee = physicFee(s)
  s.treated = now(s)
  s.coins += fee
  vouch(s, 'physic')
  earn(s, 5, 'Patient treated')
  return fee
}

// He also sees to a fever on his own ship, so nobody has to rest at anchor.
export const nurses = (s, q) => gifted(s, 'physic') && q.risk === 1

// Abdul Ghafur filled his ships with other men's bales as well as his own.
export const perSpace = 5
export const spareSpace = (s) =>
  gifted(s, 'freight') ? Math.max(0, capacityOf(s.ship.trade) - occupied(s)) : 0
