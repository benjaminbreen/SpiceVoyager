// Each merchant keeps one cargo of the port's own for a visiting ship, apart
// from the lots on the open market. It can be bought plain, or sealed for a
// named correspondent in another port who pays more if it comes straight there.
import { fullHold } from './hold.js'
import { watchSeed } from './quay.js'
import { consignments, carried, quoteDeck } from './consignments.js'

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
export function houseDeal(s, action) {
  if (!(s.port >= 0) || s.room || s.country || s.skiff) return false
  const i = s.port
  const q = (s.quay ??= {})
  if (action === 'sell') {
    if (!carried(s)) return false
    const value = quoteDeck(s, i)
    s.coins += value
    if (s.ship.trade.profit != null) s.ship.trade.profit += value - q.lot.paid
    s.earned += Math.max(0, value - q.lot.paid)
    delete q.lot
    return 'Sold · +' + value + ' silver'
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
