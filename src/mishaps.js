// A repair can restore the standing lost in the accident. Record the actual
// change so someone at the lower limit cannot earn credit by causing trouble.
import { credit, standing } from './shipping.js'
import { log } from './company.js'

export function incidentCredit(s, i, delta, reason) {
  const before = standing(s, i)
  credit(s, i, delta)
  const change = standing(s, i) - before
  if (s.company) log(s, reason + (change ? ' · Standing ' + (change > 0 ? '+' : '') + change : ''))
  return change
}
