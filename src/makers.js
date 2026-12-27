// A person who makes or deals in one of the port's goods sells one lot a day
// at the door, for a little less than the merchant asks at the market. Who
// that is comes from each person's entry in neighbours.js.
import { quayDay } from './daily.js'
import { trusted } from './goodname.js'
import { household } from './neighbours.js'
import { localKeys } from './gazetteer.js'
import { dayOf } from './factors.js'
import { goodsForSale } from './trade.js'
import { fullHold } from './hold.js'
import { carryInland } from './road.js'
import { stamp } from './commerce.js'

export function makerLot(s) {
  const a = household(s)
  if (a?.makes == null) return null
  const key = localKeys(a.port)[a.makes]
  const [name, price] = goodsForSale[key]
  const quay = quayDay(s, a.port)
  const market = quay?.key === key ? (quay.stock ? quay.price : null) : price
  const cost = Math.max(1, Math.min(price, market ?? price) - 4 - (trusted(s, a.port, 2) ? 2 : 0))
  const bought = s.makers?.[a.key] === dayOf(s)
  return { a, key, name, price, market, cost, bought, canBuy: !bought && s.coins >= cost && !fullHold(s) }
}
export function buyFromMaker(s) {
  const b = makerLot(s)
  if (!b?.canBuy) return false
  ;(s.makers ??= {})[b.a.key] = dayOf(s)
  s.coins -= b.cost
  const lot = { key: b.key, cost: b.cost, baseCost: b.price, owed: 0, from: s.port }
  s.ship.trade.lots.push(lot)
  stamp(s, lot)
  // Bought in the country, it has to be walked back to the gate.
  if (b.a.country) carryInland(s, lot)
  return true
}
