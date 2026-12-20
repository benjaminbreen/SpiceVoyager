import { fullHold, occupied, capacityOf } from './hold.js'
import { entries } from './gazetteer.js'
import { button } from './journal.js'
import { account, atQuay } from './quay.js'
import { allowance, carried, rate, quoteDeck } from './consignments.js'
import { station } from './trade.js'
import { cargoCut } from './prints.js'

const act = (action, label, primary = false) => button('quay-' + action, label, primary)
const tab = (title, body) => '<div class="tag">' + title + '</div>' + body
function mark(c) {
  const drawings = [0, null, 4, 2, null, 13, 16, 2, 17, 22, 23, null]
  if (drawings[c.id] != null) return cargoCut(drawings[c.id])
  const trace = {
    case: '<circle fill="#bba692" cx="32" cy="28" r="23"/><circle fill="#814c39" cx="32" cy="28" r="17"/><circle fill="#e4a75a" cx="32" cy="28" r="13"/><path fill="none" d="M12 29Q33 44 52 29M19 23Q28 13 40 19"/>',
    jar: '<path fill="#8a5839" d="M22 8H42L41 15Q58 19 46 45L42 51H22L18 45Q6 19 23 15Z"/><path fill="none" d="M20 11H44M15 23Q32 29 49 23M16 29Q32 35 48 29M23 33L25 43"/>',
    mace: Array.from(
      { length: 6 },
      (_, j) =>
        '<path transform="rotate(' +
        j * 60 +
        ' 32 28)" fill="#db6037" d="M32 27Q15 21 29 6L27 18L34 4L33 17L41 9Q42 23 32 27Z"/>',
    ).join(''),
  }
  return (
    '<svg viewBox="0 0 64 56" class="cargoCut" stroke="currentColor" stroke-width="1.45">' +
    trace[c.form] +
    '</svg>'
  )
}
function headline(c, copy) {
  return (
    '<div class="entry">' +
    mark(c) +
    '<div class="grow"><b>' +
    c.name +
    '</b><div class="caption">' +
    copy +
    '</div></div></div>'
  )
}
export function landingLink(s) {
  const c = carried(s)
  if (s.port < 0 || s.country || s.room || s.below || s.trial || s.skiff)
    return c ? headline(c, 'Passage use · ' + allowance(c)) : ''
  const a = account(s)
  const item = c ?? a.good
  return button(
    'quay',
    (a.job ? 'Report · ' : 'Quay · ') + item.name + ' · ' + (c ? quoteDeck(s, s.port) : a.price) + ' silver',
  )
}
export function quayBook(s, page) {
  const full = s.openVoyage && fullHold(s)
  const { job, rush, good, price, settled, picked, seller, buyer, bond, deadline, wages, n, loss, inbound } =
    account(s)
  const at = atQuay(s)
  const desk = at === 'clerk' || (station(s) && s.y < 3)
  const boat = at === 'boat',
    roof = at === 'roof'
  const lot = carried(s)
  const left = job ? Math.ceil(job.start + deadline - s.time) : deadline
  const cash = s.coins + ' silver'
  if ((boat || roof) && job && !job[at])
    return [
      boat ? 'The boat tally' : 'Above the street',
      entries[s.port].name + ' · ' + good.name,
      headline(good, boat ? (inbound ? 'Coming ashore' : 'Going aboard') : 'Sorting sample') +
        '<p>“' +
        (boat
          ? 'Stand here where you can see the sling. ' +
            n +
            ' packages crossed the rail. Give the clerk my count.'
          : 'Help me ' +
            good.work +
            '. See the ' +
            good.flaw +
            '? Set ' +
            loss +
            ' packages aside before the clerk pays for them.') +
        '”</p>' +
        '<div class="flex">' +
        act('check', boat ? 'Sign for ' + n : 'Set aside ' + loss, true) +
        button('close', 'Leave') +
        '</div>',
    ]
  const done = job?.roof && job?.boat
  const pay = wages + (job?.bonus ?? 0) + (done ? 4 : 0)
  let work = ''
  if (!settled) {
    const rushName = rush === 'roof' ? 'roof' : 'boat'
    const time = job?.bonus
      ? 'Rush bonus · +4 on return'
      : left > 0
        ? 'Rush · reach the ' + rushName + ' in ' + left + 's for +4'
        : 'Rush ended · full basic wages'
    const line = job?.roof
      ? 'Set aside ' + loss + ' for ' + good.flaw + '.'
      : 'Help the rooftop sorter ' + good.work + '.'
    work = tab(
      'Landing work · ' + (inbound ? 'Unloading' : 'Loading'),
      '<p>' +
        (job?.boat ? n + ' packages counted. ' : 'Take the count at the hoist. ') +
        line +
        (done
          ? ' ' + (n - loss) + ' sound. Both reports earn 4 extra.'
          : ' Bring back either report or both for 4 extra.') +
        '</p>' +
        '<p class="caption">' +
        time +
        ' · Finish before sailing. Wages include a 4 silver discount on unsold stock.</p><div class="flex">' +
        (!job?.boat ? act('boat', 'Boat tally · 6', !job && rush === 'boat') : '') +
        (!job?.roof ? act('roof', 'Roof sample · 9', !job && rush === 'roof') : '') +
        (pay
          ? desk
            ? act('collect', 'Settle for ' + pay + ' silver', true)
            : act('return', 'Return for ' + pay + ' silver', true)
          : '') +
        '</div>',
    )
  }
  if (done && desk && !lot && !picked && !full) {
    const at = entries[bond.to].name
    const total = rate(s, s.port, bond.to) + bond.extra
    const cost = good.cost - 4
    work += tab(
      'Alternative · sealed through to ' + at,
      headline(good, buyer + ' offers ' + total + ' silver') +
        '<p>“I can seal the ' +
        (n - loss) +
        ' sound packages for ' +
        buyer +
        '. Put 8 of your wages down. Stop anywhere else first and you lose the ' +
        bond.extra +
        ' silver premium.”</p>' +
        '<p class="caption">Load for ' +
        cost +
        ' · collect ' +
        (pay - 8) +
        ' wages · passage use ' +
        allowance(good) +
        '</p>' +
        (s.coins + pay >= cost + 8
          ? act('bond', 'Seal for ' + at)
          : '<p>Short by ' + (cost + 8 - pay - s.coins) + ' silver.</p>'),
    )
  }
  let cargo = ''
  if (lot) {
    const quote = quoteDeck(s, s.port)
    cargo =
      headline(lot, 'On deck · paid ' + s.quay.lot.paid + ' · local offer ' + quote + ' silver') +
      '<p class="caption">' +
      lot.terms +
      ' Passage use ' +
      allowance(lot) +
      '.</p>' +
      (s.quay.lot.due === s.ship.trade.legs + 1
        ? '<p>Sealed for ' +
          entries[s.quay.lot.to].name +
          ' · +' +
          s.quay.lot.extra +
          ' silver for a direct crossing.</p>'
        : '') +
      (desk ? act('sell', (lot.id === s.port ? 'Return' : 'Sell') + ' for ' + quote + ' silver', true) : '')
  }
  if (!picked) {
    cargo +=
      headline(good, seller + ' · one lot · ' + price + ' silver') +
      '<p>' +
      good.note +
      '</p><p class="caption">' +
      good.terms +
      ' Passage use ' +
      allowance(good) +
      '.</p>' +
      '<p class="caption">Buyers · ' +
      good.buyers.map((i) => entries[i].name + ' ' + rate(s, s.port, i)).join(' / ') +
      '</p>' +
      (lot
        ? ''
        : full
          ? '<b>The hold is full.</b>'
          : desk
            ? s.coins >= price
              ? act('buy', 'Load for ' + price + ' silver', true)
              : '<b>Short by ' + (price - s.coins) + ' silver</b>'
            : '')
  }
  cargo = tab(
    s.openVoyage
      ? 'Hold · ' + occupied(s) + ' / ' + capacityOf(s.ship.trade)
      : 'Deck space · ' + (lot ? '1' : '0') + ' / 1',
    cargo || '<p>The last lot has gone aboard.</p>',
  )
  if (!desk) cargo = act('find', 'Find the quay clerk', true) + cargo
  const report = work && (page === 'quayWork' || (page === 'quay' && (job || at === 'clerk')))
  const nav = work
    ? '<div class="flex">' +
      button('quayWork', job ? 'My tally' : 'Landing work', !!report) +
      button('quayTrade', lot ? 'On deck' : 'Specialty lot', !report) +
      '</div>'
    : ''
  return [entries[s.port].name + ' landing', seller + '’s account · ' + cash, nav + (report ? work : cargo)]
}
