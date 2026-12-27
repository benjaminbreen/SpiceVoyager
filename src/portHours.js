import { clockTime, localHour, nextEvent, quayDay } from './daily.js'
import { fieldJobs } from './countryWork.js'
import { station } from './trade.js'
import { advanceFleet } from './company.js'
import { shortStores, basketFee, yardFee } from './passage.js'
import { button } from './parts.js'

export function waitAtMarket(s) {
  if (!station(s) || s.alarm?.port === s.port) return false
  const next = nextEvent(s)
  if (!next) return false
  s.ship.day = Math.floor(s.ship.day) + (next.hour - 8) / 24
  advanceFleet(s)
  return true
}

function forecast(s, q, next) {
  const { run, open, warehouse, loading, hoist } = next
  if (run) {
    const who = fieldJobs(s.port)[run.worker].name
    if (run.loss === 2 || (run.worker === 1 && run.goods && run.loss))
      return who + ' will arrive empty-handed.'
    return (
      who +
      (run.loss ? ' brings half the usual load of ' : ' brings ') +
      run.produce +
      (run.goods ? ' to the warehouse.' : ' for the ships’ stores.')
    )
  }
  if (warehouse) return q.merchant + ' puts two more lots on sale.'
  if (open) return 'The morning market opens with three fresh lots.'
  if (hoist && q.lostMask & (1 << (hoist - 1))) return 'The crew has lost this load overboard.'
  if (!q.stock) return 'No cargo left for the lighter.'
  if (loading) return 'The crew starts loading ' + q.name.toLowerCase() + '.'
  return hoist === 3 ? 'The last sling goes aboard.' : 'The crew takes another lot.'
}

export function marketHours(s) {
  const q = quayDay(s),
    next = nextEvent(s)
  if (!next || !q) return ''
  const now = clockTime(localHour(s))
  const arrival = clockTime(next.hour)
  const count = q.stock === 1 ? '1 lot' : q.stock + ' lots'
  const price = q.stock ? ' · ' + q.price + ' silver' + (q.stock === 1 ? '' : ' each') : ''
  const stock = q.name + ' · ' + count + price
  const cargo = q.loaded ? ' · ' + q.loaded + ' aboard' : ''
  const yard = shortStores(s)
  const source = q.supplies.at(-1)
  const delivered = source ? fieldJobs(s.port)[source.worker].name + ' brought ' + source.produce + '. ' : ''
  const stores = yard
    ? 'Up to 28 food and 18 water per basket. Repairs and full stores now cost ' + yardFee(s) + ' silver.'
    : 'Your ship is fully stocked.'
  const provisions = q.provisions
    ? '<div class="cargoLine"><div><b>Ship’s provisions · ' +
      q.provisions +
      ' basket' +
      (q.provisions === 1 ? '' : 's') +
      '</b><small>' +
      delivered +
      stores +
      '</small></div>' +
      (yard ? button('basket', 'Buy basket · ' + basketFee, false, s.coins < basketFee) : '') +
      '</div>'
    : ''
  return (
    '<div class="quayLedger"><div class="cargoLine"><div><b><time>' +
    now +
    '</time> ' +
    stock +
    cargo +
    '</b><small>' +
    forecast(s, q, next) +
    '</small></div>' +
    button('wait-quay', 'Wait until ' + arrival) +
    '</div>' +
    provisions +
    '</div>'
  )
}
