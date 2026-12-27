// What a person sells and what they buy, as rows. A house page and the Trade
// page both show these, so a price is found and taken the same way at each.
// An outlined price opens the terms under its row. Only a gold button does the deal.
import { actors, commodities, dayOf, stoneIds, titleOf } from './factors.js'
import { gifted } from './skills.js'
import {
  barter,
  bidFor,
  dealAtPrice,
  dealOn,
  errand,
  exchange,
  inventory,
  provedFalse,
  quote,
  ready,
  roomFor,
  sampled,
  send,
  spots,
  terms,
  toSell,
  trySample,
} from './exchange.js'
import { kinds, sampleShows, sampleTrial, trials, unchecked, verdict } from './lots.js'
import { cargoOf } from './goods.js'
import { heardAgo } from './market.js'
import { defaultBuyer } from './commerce.js'
import { bid, invoice } from './trade.js'
import { mayBargain } from './haggle.js'
import { entries } from './gazetteer.js'
import { group, note, row, fold } from './parts.js'
import { pieceCut, tokenCut } from './prints.js'
import { inline } from './world.js'
import { purse, priceTag } from './silver.js'
import { capacityOf, occupied } from './hold.js'

const isPiece = (key) => stoneIds.includes(key)
const nameOf = (s, key) => titleOf(key, s.bourse)
const art = (s, key) => (isPiece(key) ? pieceCut(s.bourse.stones[key]) : tokenCut(key))
const quiet = (text) => '<small class="figure">' + text + '</small>'
const tested = (item) => {
  const { head } = verdict(item)
  return head === 'Unproved' ? 'Not yet tested' : head
}
const within = (days) => (days <= 0 ? 'today' : days === 1 ? 'by tomorrow' : 'within ' + days + ' days')

// Compare only drug samples offered here. A rare individual piece still has
// its own trials, and the next batch must be sampled anew.
function shelfDrugs(s, id) {
  const p = s.bourse?.people[id]
  if (!p || p.offer?.signed || actors[id]?.port !== s.port || !gifted(s, 'pinch')) return []
  return Object.keys(p.stock).filter(
    (k) => commodities[k] && k !== 'pearl' && k !== p.need && p.stock[k] > 0 && !sampled(s, id, k),
  )
}

// `act` makes the page's own buttons, and `asked` is the row lying open.
// `bargains` is false on a page that cannot open the bargaining.
export function shopRows(s, a, { act, asked = '', first, bargains = true }) {
  const w = exchange(s),
    p = w.people[a.key],
    pledged = !!p.offer?.signed,
    mine = inventory(s, 'you')
  const price = (op, key, text) =>
    act('open-' + op + '-' + key, text).replace(
      '<button ',
      '<button aria-expanded="' + (asked === op + '-' + key) + '" ',
    )
  const opened = (op, key, text, buttons) =>
    asked === op + '-' + key
      ? '<div class="askRow">' + (text && '<p>' + text + '</p>') + '<div>' + buttons + '</div></div>'
      : ''

  const talkDown = (op, key, bond) =>
    bargains && mayBargain(s, a.key, key, op === 'buy', bond)
      ? act('haggle-' + op + '-' + key, 'Bargain')
      : ''
  // Goods in place of silver, when one side has too little of it.
  const partly = (op, key) => {
    const o = barter(s, a.key, key, op === 'buy')
    if (!o) return ''
    const given = 'the ' + inline(nameOf(s, op === 'buy' ? o.take : o.give)),
      silver = Math.abs(o.pay)
    const text =
      op === 'buy'
        ? a.name +
          ' will take ' +
          given +
          ' you carry' +
          (o.pay < 0 ? ' and ' + silver + ' silver' : o.pay > 0 ? ' and pay you ' + silver + ' silver' : '') +
          ' for it.'
        : a.name +
          ' offers ' +
          given +
          ' from the shelf' +
          (o.pay > 0 ? ' and ' + silver + ' silver' : o.pay < 0 ? ' if you add ' + silver + ' silver' : '') +
          ' for it.'
    return {
      button: price(op, key, 'Pay part in goods'),
      text,
      take: act('swap-' + op + '-' + key, 'Agree', true),
    }
  }
  function forSale(key, n) {
    const q = quote(s, a.key, key, true),
      piece = isPiece(key),
      item = w.stones[key],
      cargo = cargoOf[key]
    if (!q) return ''
    const cost = -q.pay,
      shows = piece ? '' : sampled(s, a.key, key),
      untried = piece ? unchecked(item, a.key) : !shows,
      short = cost - s.coins,
      full = !roomFor(s, key),
      part = short > 0 && !pledged && partly('buy', key),
      opens = part || short <= 0
    // What a sample showed stands beside the price while the row is open.
    const found = shows && opens ? '<b role="status">' + shows + '</b> ' : ''
    const about = piece
      ? untried
        ? 'One piece, not yet tested. The price takes ' + a.name + '’s word for it.'
        : 'One piece. ' + tested(item) + '.'
      : cargo
        ? n > 1
          ? n + ' lots.'
          : 'One lot.'
        : (n > 1 ? n : 'One') + ' left.'
    // A piece may be looked at by someone who cannot yet pay for it.
    const button = pledged
      ? ''
      : full && !part
        ? quiet(priceTag('Costs', cost))
        : short <= 0
          ? price('buy', key, priceTag('Buy', cost))
          : part
            ? part.button
            : piece
              ? act('see-' + key, 'Examine')
              : quiet(priceTag('Costs', cost))
    const to = defaultBuyer(s, a.port)
    const abroad = cargo ? bid(s, cargo, to) : 0
    const sample = piece
      ? act('see-' + key, 'Examine it', untried)
      : shows
        ? ''
        : act('try-' + key, trials[sampleTrial(key)].name, true)
    return (
      row(
        nameOf(s, key),
        about +
          (shows && (!opens || asked !== 'buy-' + key) ? ' ' + shows : '') +
          (short > 0 && !pledged
            ? (piece || part ? ' Costs ' + cost + ', and you' : ' You') + ' are ' + short + ' short.'
            : ''),
        button,
        art(s, key),
      ) +
      (part
        ? opened('buy', key, found + part.text, part.take + (untried ? sample : ''))
        : short > 0
          ? ''
          : opened(
              'buy',
              key,
              found +
                (abroad ? entries[to].name + ' pays about ' + abroad + ', ' + heardAgo(s, to) + '.' : '') +
                (untried ? ' A sale is final, so test it first.' : ''),
              sample + act('take-buy-' + key, 'Buy for ' + cost, !untried) + talkDown('buy', key),
            ))
    )
  }

  function wanted(key) {
    const all = mine[key] ?? 0,
      own = toSell(s, key),
      wants = p.need === (w.stones[key]?.kind ?? key),
      piece = isPiece(key),
      q = own && quote(s, a.key, key),
      bond = q && quote(s, a.key, key, false, true),
      abroad = own && !q && errand(s, a.key, key),
      days = p.deadline - w.day,
      pays = bidFor(s, a.key, key),
      cargo = cargoOf[key],
      bad = own && !piece ? Math.min(own, provedFalse(s, key)) : 0,
      part = own && !q && !pledged && partly('sell', key)
    const about = [
      wants && '<em>Wanted ' + within(days) + '</em>' + (days <= 2 ? ', so the price is up.' : '.'),
      all > own &&
        'You bought ' + (own ? all - own + ' of yours' : 'yours') + ' in this port. Sell it in another.',
      own &&
        (piece
          ? tested(w.stones[key]) + '.'
          : 'You carry ' +
            own +
            (bad ? (bad === own ? ', and it is false.' : ', of which ' + bad + ' false.') : '.')),
      own && !piece && spots(s, a.key, key) && a.name + ' tried it. ' + sampleShows(key, true),
      !pledged &&
        !abroad &&
        (own || !all) &&
        p.cash < pays &&
        a.name + ' has too little silver for it today.',
    ]
      .filter(Boolean)
      .join(' ')
    const button = pledged
      ? ''
      : q
        ? price('sell', key, priceTag('Sell', q.pay))
        : part
          ? price('sell', key, 'Take part in goods')
          : abroad
            ? price('sell', key, 'Send to be sold')
            : all
              ? ''
              : quiet(priceTag('Pays', pays))
    const see = piece ? act('see-' + key, 'Examine it') : ''
    // What the merchant at the landing would give for the same lot.
    const lot =
      cargo && s.ship.trade.lots.find((l) => l.key === cargo && !l.hire && !l.share && l.from !== s.port)
    const scales = lot && a.port === s.port ? invoice(s, s.port, lot.id).cash : 0
    return (
      row(nameOf(s, key), about, button, art(s, key)) +
      (part
        ? opened(
            'sell',
            key,
            part.text +
              (abroad ? ' Or it can go to a buyer elsewhere, for about ' + abroad.pay + ' silver.' : ''),
            part.take + (abroad ? act('send-' + key, 'Send it') : '') + see,
          )
        : abroad
          ? opened(
              'sell',
              key,
              'This shop cannot pay for such a piece. ' +
                a.name +
                ' will send it to ' +
                kinds[w.stones[key].kind].buyer +
                ' and keep fifteen in the hundred. About ' +
                abroad.pay +
                ' silver by day ' +
                abroad.due +
                ', once the buyer has had it tested.',
              act('send-' + key, 'Send it', true) + see,
            )
          : q
            ? opened(
                'sell',
                key,
                (scales > 0 ? 'The merchant at the landing would pay ' + scales + '.' : '') +
                  (bond
                    ? ' Warranted, it pays more, but if it proves false it comes back and so does the silver.'
                    : ''),
                act('take-sell-' + key, bond ? 'Sell as it is · ' + q.pay : 'Sell for ' + q.pay, true) +
                  (bond ? act('take-bond-' + key, 'Sell warranted · ' + bond.pay) : '') +
                  talkDown('sell', key) +
                  see,
              )
            : '')
    )
  }

  const theirs = Object.entries(inventory(s, a.key)).filter(([k]) => k !== p.need)
  const samples = shelfDrugs(s, a.key)
  const compare = samples.length
    ? '<div class="flex">' +
      act('try-shelf', samples.length > 1 ? 'Compare drug samples' : 'Test a pinch') +
      '</div>'
    : ''
  const sale =
    (first ? first({ price, opened, quiet }) : '') + compare + theirs.map(([k, n]) => forSale(k, n)).join('')
  // Someone who does not deal in rare goods may sell the one piece they hold. They buy nothing.
  const others = p.need ? Object.keys(mine).filter((k) => k !== p.need) : []
  const asksFor = (k) => w.stones[k]?.kind === p.need
  const pays = (k) => (asksFor(k) ? 1e6 : 0) + (quote(s, a.key, k)?.pay ?? 0)
  others.sort((x, y) => pays(y) - pays(x))
  // Someone who wants a bezoar, shown one, is asking for that one.
  const want = !p.need ? '' : mine[p.need] || !others.some(asksFor) ? wanted(p.need) : ''
  const shown = others.slice(0, 3),
    rest = others.slice(3)
  const space = capacityOf(s.ship.trade) - occupied(s)
  const room = space > 0 ? 'Room for ' + space + ' lot' + (space > 1 ? 's' : '') : 'Your hold is full'
  const offer = !p.offer
    ? ''
    : p.offer.signed
      ? row(
          'Your promise to ' + a.name,
          terms(p.offer, w) + '. Due ' + within(p.offer.due - w.day) + '.',
          act('talk', ready(s, p.offer) ? 'Settle' : 'Talk', ready(s, p.offer)),
        ) + note('Keep or break this promise before you trade other rare goods here.')
      : p.offer.posted
        ? ''
        : row(a.name + '’s offer', terms(p.offer, w) + '.', act('talk', 'Answer', true))
  return {
    offer: group('Agreed between you', offer),
    sale: group(a.name + ' sells<span>' + room + '</span>', sale),
    buys: p.need
      ? group(
          a.name + ' buys' + purse(p.cash, a.name + ' has'),
          want +
            shown.map(wanted).join('') +
            (rest.length ? fold('Everything else you carry', rest.map(wanted).join('')) : ''),
        )
      : '',
  }
}

// A deal from one of those rows: what to say about it, or nothing if the terms no longer hold.
export function shopDeal(s, id, op) {
  const [verb, how, token] = op.split('-'),
    who = actors[id].name,
    key = verb === 'send' ? how : token,
    what = 'the ' + inline(nameOf(s, key))
  if (verb === 'send') {
    const q = errand(s, id, key)
    return q && send(s, id, key)
      ? who + ' took ' + what + ' to sell. Expect an answer by day ' + q.due + '.'
      : ''
  }
  if (verb === 'swap') {
    const o = barter(s, id, key, how === 'buy')
    return dealOn(s, id, o) ? 'Agreed. ' + terms(o, s.bourse) + '.' : ''
  }
  const q = dealAtPrice(s, id, key, how === 'buy', how === 'bond')
  if (!q) return ''
  return how === 'buy'
    ? 'You bought ' + what + ' for ' + -q.pay + ' silver.'
    : who + ' paid you ' + q.pay + ' silver for ' + what + '.'
}
// Try a sample from the shelf, and say what it shows.
export function shopSample(s, id, key) {
  if (key === 'shelf')
    return shelfDrugs(s, id)
      .map((k) => trySample(s, id, k))
      .join(' ')
  return trySample(s, id, key) ?? ''
}
// Let a day go by at the counter, and say what changed.
export function shopWait(s, id) {
  s.ship.day = Math.floor(s.ship.day) + 1
  const w = exchange(s),
    news = (w.tidings ?? []).splice(0).join(' '),
    { need } = w.people[id]
  return (
    news ||
    'It is day ' +
      dayOf(s) +
      '.' +
      (need ? ' ' + actors[id].name + ' is looking for ' + inline(titleOf(need)) + '.' : '')
  )
}
