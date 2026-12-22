// A workshop sells one lot a day of what it makes, for a little less than
// the merchant asks at the market.
import { trusted } from './goodname.js'
import { household } from './neighbours.js'
import { localKeys } from './gazetteer.js'
import { dayOf } from './factors.js'
import { goodsForSale } from './trade.js'
import { fullHold } from './hold.js'
import { carryInland } from './road.js'

// Which of the port's two goods each workshop makes, by port and house.
const makes = [
  [0, 0, 1, 1, 1],
  [1, 0, 1, 0, 1],
  [0, 1, 0, 0, 0],
  [1, 0, 1, 1, 1],
  [0, 1, 1, 0, 0],
  [0, 1, 1, 1, 0],
  [0, 0, 1, 0, 1],
  [0, 1, 1, 1, 0],
  [1, 0, 1, 1, 1],
]
export function makerLot(s) {
  const a = household(s)
  if (!a || a.mobile) return null
  const key = localKeys(a.port)[makes[a.port - 3][a.id - 2]]
  const [name, price] = goodsForSale[key]
  const cost = Math.max(1, price - 4 - (trusted(s, a.port, 2) ? 2 : 0))
  const bought = s.makers?.[a.key] === dayOf(s)
  return { a, key, name, price, cost, bought, canBuy: !bought && s.coins >= cost && !fullHold(s) }
}
export function buyFromMaker(s) {
  const b = makerLot(s)
  if (!b?.canBuy) return false
  ;(s.makers ??= {})[b.a.key] = dayOf(s)
  s.coins -= b.cost
  const lot = { key: b.key, cost: b.cost, owed: 0, from: s.port }
  s.ship.trade.lots.push(lot)
  // Bought in the country, it has to be walked back to the gate.
  if (b.a.country) carryInland(s, lot)
  return true
}
