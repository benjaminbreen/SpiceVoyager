// Each merchant keeps one cargo of the port's own for a visiting ship, apart
// from the lots on the open market. It can be bought plain, or sealed for a
// named correspondent in another port who pays more if it comes straight there.
import { earn } from './skills.js'
import { fullHold } from './hold.js'
import { watchSeed } from './quay.js'
import { consignments, carried, quoteDeck } from './consignments.js'
import { dutyOn } from './customs.js'
import { vouch } from './goodname.js'

// Sealing costs this much more than the plain price.
export const sealFee = 4

export function houseLot(s, i = s.port) {
  const roll = watchSeed(s, i)
  const good = consignments[i]
  const to = good.buyers[(roll >>> 15) % good.buyers.length]
  return {
    good,
    price: good.cost,
    // One to a call.
    taken: s.quay?.sold?.[i] === roll,
    to,
    extra: 18 + ((roll >> 4) & 7) - ((roll >> 9) & 3),
  }
}
// What the merchant's own cargo brings here. A cargo sold back where it was
// bought never passed the customs house.
export function ownSale(s, i = s.port) {
  const value = quoteDeck(s, i)
  const duty = s.quay.lot.id === i ? 0 : dutyOn(s, value, i)
  return { value, duty, cash: value - duty }
}
export function houseDeal(s, action) {
  if (!(s.port >= 0) || s.room || s.country || s.skiff) return false
  const i = s.port
  const q = (s.quay ??= {})
  if (action === 'sell') {
    if (!carried(s)) return false
    const { cash, duty } = ownSale(s, i)
    const soldAbroad = q.lot.id !== i
    if (soldAbroad) vouch(s, 'trade')
    if (duty > 0) vouch(s, 'duty')
    // A sealed cargo brought straight to the person it was sealed for.
    if (q.lot.to === i && q.lot.due === s.ship.trade.legs) vouch(s, 'freight')
    s.coins += cash
    if (soldAbroad) earn(s, 6 + Math.max(0, Math.min(24, (cash - q.lot.paid) / 4)), 'Sale')
    if (s.ship.trade.profit != null) s.ship.trade.profit += cash - q.lot.paid
    delete q.lot
    return 'Sold · +' + cash + ' silver' + (duty ? ' after ' + duty + ' duty' : '')
  }
  if (action !== 'buy' && action !== 'sealed') return false
  const { good, price, taken, to, extra } = houseLot(s)
  const cost = price + (action === 'sealed' ? sealFee : 0)
  if (taken || q.lot || fullHold(s) || s.coins < cost) return false
  s.coins -= cost
  q.lot = { id: i, paid: cost, ...(action === 'sealed' && { to, due: s.ship.trade.legs + 1, extra }) }
  ;(q.sold ??= {})[i] = watchSeed(s)
  if (action === 'sealed') s.destination = to
  return 'Bought ' + good.name + ' · −' + cost + ' silver'
}
