import { fullHold, occupied, capacityOf } from './hold.js'
import { entries } from './gazetteer.js'
import { button } from './journal.js'
import { account, atQuay } from './quay.js'
import { carried, rate, quoteDeck } from './consignments.js'
import { station } from './trade.js'
import { cargoCut } from './prints.js'
import { trusted } from './goodname.js'

const act = (action, label, primary = false) => button('quay-' + action, label, primary)
const tab = (title, body) => '<div class="tag">' + title + '</div>' + body
// Anything a player does not need in order to choose goes behind one of these.
const more = (title, body) => '<details class="more"><summary>' + title + '</summary>' + body + '</details>'
const note = (text) => '<p class="caption">' + text + '</p>'
const packs = (k) => k + (k === 1 ? ' package' : ' packages')
// A positive number is extra stores the passage needs with this cargo aboard.
const stores = (c) =>
  'Carrying it takes ' +
  [
    ['water', c.water],
    ['food', c.food],
  ]
    .map(([k, v]) => Math.abs(v) + (v > 0 ? ' more ' : ' less ') + k)
    .join(' and ') +
  ' on the passage.'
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
    return c ? headline(c, stores(c)) : ''
  const a = account(s)
  const offers = []
  if (c)
    offers.push(c.id === s.port ? 'cargo aboard' : 'sell your cargo for ' + quoteDeck(s, s.port) + ' silver')
  if (!a.settled) offers.push(a.job ? 'job under way' : '2 jobs')
  if (!c && !a.picked) offers.push('cargo for ' + a.price + ' silver')
  return button('quay', ['Quay clerk', ...offers].join(' · '))
}
export function quayBook(s) {
  const full = s.openVoyage && fullHold(s)
  const { job, rush, good, price, settled, picked, seller, buyer, bond, deadline, wages, n, loss, inbound } =
    account(s)
  const at = atQuay(s)
  const desk = at === 'clerk' || (station(s) && s.y < 3)
  const lot = carried(s)
  const place = entries[s.port].name + ' quay'
  if ((at === 'boat' || at === 'roof') && job && !job[at]) {
    const boat = at === 'boat'
    return [
      boat ? 'Count the cargo' : 'Inspect the cargo',
      place + ' · job',
      headline(good, boat ? (inbound ? 'Coming ashore' : 'Going aboard') : 'Laid out on the roof') +
        '<p>“' +
        (boat
          ? packs(n) + (inbound ? ' came ashore' : ' went aboard') + '. Take my count to the clerk.'
          : packs(loss) +
            (loss === 1 ? ' has ' : ' have ') +
            good.flaw +
            '. Set ' +
            (loss === 1 ? 'it' : 'them') +
            ' aside and tell the clerk.') +
        '”</p><div class="flex">' +
        act('check', boat ? 'Take the count' : 'Set ' + loss + ' aside', true) +
        button('close', 'Leave') +
        '</div>',
    ]
  }
  const done = job?.roof && job?.boat
  const pay = wages + (job?.bonus ?? 0) + (done ? 4 : 0)
  const owed = pay && !settled

  let work = ''
  if (!settled) {
    const left = job ? Math.ceil(job.start + deadline - s.time) : deadline
    const extras = [done ? 'Both jobs done: 4 more silver, earned.' : 'Do both jobs: 4 more silver.']
    if (job?.bonus) extras.push('Quick start: 4 more silver, earned.')
    else if (!job)
      extras.push('Reach the ' + rush + ' within ' + left + ' seconds of starting: 4 more silver.')
    else if (!job[rush] && left > 0)
      extras.push('Reach the ' + rush + ' in the next ' + left + ' seconds: 4 more silver.')
    if (trusted(s, s.port, 3)) extras.push('Your good name here: 3 more silver.')
    if (!picked) extras.push('Once you are paid, the cargo for sale here costs 4 less.')
    extras.push('Unpaid work is lost when you sail.')
    const status = !job
      ? 'Two jobs. Do one or both, then see the clerk to be paid.'
      : done
        ? '✓ Both jobs done.'
        : job.boat
          ? '✓ Cargo counted. The roof job is still open until you collect.'
          : job.roof
            ? '✓ Cargo inspected. The boat job is still open until you collect.'
            : 'Follow the marker to the job, then see the clerk to be paid.'
    work = tab(
      'Paid work' + (job ? '' : ' · 2 jobs'),
      '<p>' +
        status +
        '</p><div class="flex">' +
        (owed && desk ? act('collect', 'Collect ' + pay + ' silver', true) : '') +
        (job?.boat ? '' : act('boat', 'Count cargo at the boat · 6 silver')) +
        (job?.roof ? '' : act('roof', 'Inspect cargo on the roof · 9 silver')) +
        '</div>' +
        more('Ways to earn more', note(extras.join('<br>'))),
    )
  }
  if (done && desk && !lot && !picked && !full) {
    const to = entries[bond.to].name
    const total = rate(s, s.port, bond.to) + bond.extra
    const plain = good.cost - 4
    const cost = plain + 8
    work += tab(
      'Or deliver to ' + to,
      '<p>' +
        buyer +
        ' in ' +
        to +
        ' pays ' +
        total +
        ' silver for this cargo if you sail straight there. Sealed for ' +
        buyer +
        ', it costs ' +
        cost +
        ' silver. Your pay is settled at the same time.</p>' +
        (s.coins + pay >= cost
          ? '<div class="flex">' + act('bond', 'Buy sealed for ' + to + ' · ' + cost + ' silver') + '</div>'
          : '<p><b>You need ' + (cost - pay - s.coins) + ' more silver.</b></p>') +
        more(
          'The terms',
          note(
            'Call at any other port first and ' +
              buyer +
              ' pays ' +
              (total - bond.extra) +
              '.<br>Without the seal the cargo costs ' +
              plain +
              ' once you are paid.<br>' +
              stores(good),
          ),
        ),
    )
  }

  let cargo = ''
  if (lot) {
    const held = s.quay.lot
    const quote = quoteDeck(s, s.port)
    const sealed = held.due === s.ship.trade.legs + 1
    const local = lot.id === s.port
    cargo += tab(
      'Your cargo',
      headline(
        lot,
        'Bought for ' +
          held.paid +
          ' · ' +
          (local
            ? 'sells for ' + lot.buyers.map((i) => rate(s, s.port, i) + ' in ' + entries[i].name).join(' · ')
            : 'sells here for ' + quote + ' silver'),
      ) +
        (sealed
          ? '<p>Sealed for ' +
            entries[held.to].name +
            ': ' +
            quoteDeck(s, held.to, true) +
            ' silver there if you sail straight to it.</p>'
          : '') +
        (desk
          ? '<div class="flex">' +
            act('sell', (local ? 'Sell back' : 'Sell') + ' for ' + quote + ' silver', !owed && !local) +
            '</div>'
          : '') +
        more('About this cargo', note(lot.terms + ' ' + stores(lot))),
    )
  }
  let sale = ''
  if (!picked) {
    const space = s.openVoyage
      ? 'Hold: ' + occupied(s) + ' of ' + capacityOf(s.ship.trade) + ' full.'
      : 'Deck space: ' + (lot ? 1 : 0) + ' of 1 used.'
    sale = tab(
      'For sale',
      headline(
        good,
        price +
          ' silver here · ' +
          good.buyers.map((i) => rate(s, s.port, i) + ' in ' + entries[i].name).join(' · '),
      ) +
        (lot
          ? note('You can carry one cargo like this at a time. Sell yours first.')
          : full
            ? '<p><b>Your hold is full.</b></p>'
            : !desk
              ? ''
              : s.coins >= price
                ? '<div class="flex">' +
                  act('buy', 'Buy for ' + price + ' silver', !owed) +
                  '</div>' +
                  (owed ? note('Collect your pay first and it costs ' + (price - 4) + '.') : '')
                : '<p><b>You need ' + (price - s.coins) + ' more silver.</b></p>') +
        more(
          'About this cargo',
          '<p>' +
            good.note +
            '</p>' +
            note('Sold by ' + seller + '. ' + good.terms + ' ' + stores(good) + ' ' + space),
        ),
    )
  } else if (!lot) sale = tab('For sale', '<p>Nothing more for sale on this visit.</p>')

  const way = desk
    ? ''
    : '<div class="flex">' +
      (owed
        ? act('return', 'Go to the clerk · collect ' + pay + ' silver', true)
        : act('find', 'Show the way to the clerk', true)) +
      '</div>'
  return [place, 'You have ' + s.coins + ' silver', way + cargo + work + sale]
}
