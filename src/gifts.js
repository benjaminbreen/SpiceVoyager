// Personal dealings with the people already in a port.
import { ability, earn, gifted } from './skills.js'
import { castOf, officerOf, person } from './cast.js'
import { entries } from './gazetteer.js'
import { regard, vouch } from './goodname.js'
import { watchSeed } from './quay.js'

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
// The addressee must already be one of the patient's correspondents.
// A patient who knows nobody abroad can still pay the normal fee.
export function patientLetter(s) {
  const p = patient(s)
  if (!p || s.regard?.letter) return null
  const contacts = s.bourse?.people[p.key]?.links ?? []
  const recipient = contacts.map(person).find((c) => c && c.port !== s.port)
  if (!recipient) return null
  return { name: recipient.name, port: entries[recipient.port].name, to: recipient.port, key: recipient.key }
}
export function treat(s, askForLetter = false) {
  const p = patient(s)
  if (!p) return 0
  const reward = askForLetter ? patientLetter(s) : physicFee(s)
  if (!reward) return 0
  s.treated = now(s)
  if (askForLetter) regard(s).letter = { from: s.port, to: reward.to, writer: p.key, recipient: reward.key }
  else s.coins += reward
  vouch(s, 'physic')
  earn(s, 5, 'Patient treated')
  return reward
}

// He also sees to a fever on his own ship, so nobody has to rest at anchor.
export const nurses = (s, q) => gifted(s, 'physic') && q.risk === 1
