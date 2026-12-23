// The page for a house or workshop in any port: who lives there, what they
// say, what they are looking for, and one lot a day from those who make or
// deal in one of the port's goods. In Helm the resident says who they are and
// what they have to do with a merchant. The remark about their work is kept
// with the thing it is about, in a fold and on the shelf.
import { makerLot } from './makers.js'
import { household } from './neighbours.js'
import { exchange, inventory, trades } from './exchange.js'
import { actors, titleOf, dealer, wantsOf, purposeOf, goalFor, stoneIds } from './factors.js'
import { button, note, group, row, fold } from './parts.js'
import { roadWatched } from './road.js'
import { berth, roles, aboard, localPerson } from './company.js'
import { inline } from './world.js'

const list = (words) => words.join(', ').replace(/, ([^,]*)$/, ' and $1')
const single = ['pearl', 'bezoar']
// A good inside a sentence. Pearls and bezoars are counted, drugs are not.
const one = (key) => (single.includes(key) ? 'a ' : '') + inline(titleOf(key))
const plural = (key) => inline(titleOf(key)) + (single.includes(key) ? 's' : '')
const piecesOf = (s, id) => Object.values(exchange(s).stones).filter((q) => q.owner === id)
const carries = (s, key) => !!s.bag[key] || piecesOf(s, 'you').some((q) => q.kind === key)
// The dealer in this port someone with nothing to sell sends a merchant to.
function neighbourlyWord(s, a) {
  const { people } = exchange(s)
  if (dealer(a) || berth(a)) return null
  const near = [...people[a.key].links, ...Object.keys(actors)]
  const key = near.find((k) => actors[k].port === a.port && people[k].need)
  return key ? { a: actors[key], need: people[key].need, deadline: people[key].deadline } : null
}
// What anyone says to the player on meeting. It is put together from what they
// have to offer, so it never promises something the page does not.
export function greeting(s, a) {
  const p = exchange(s).people[a.key],
    lot = s.room && household(s) === a ? makerLot(s) : null,
    job = berth(a),
    word = neighbourlyWord(s, a),
    held = dealer(a) ? [] : piecesOf(s, a.key)
  const says = [p.history.length || p.trust > 0 ? 'Good to see you again.' : 'Good day. I am ' + a.name + '.']
  if (dealer(a)) {
    const uses = wantsOf(a),
      what = uses.length < 5 ? 'I buy ' + list(uses.map(plural)) : 'I buy and sell rare goods'
    says.push(what + (purposeOf(a) ? ' ' + purposeOf(a) : '') + '.')
    if (p.need) says.push('Do you have ' + (single.includes(p.need) ? '' : 'any ') + one(p.need) + '?')
  }
  if (held.length) says.push('I have ' + one(held[0].kind) + ' to sell.')
  if (lot)
    says.push(lot.bought ? 'I have sold today’s lot.' : 'I can sell you a lot of ' + inline(lot.name) + '.')
  if (job)
    says.push(
      aboard(s, a.key)
        ? 'I am ready when you sail.'
        : 'If your ship needs a ' + roles[job][0].toLowerCase() + ', I would sign on.',
    )
  if (word && !lot && !held.length)
    says.push('I have nothing to sell you, but ' + word.a.name + ' is looking for ' + one(word.need) + '.')
  return says.join(' ')
}
// How long it takes to say the first words on the page aloud, and how it is said.
export const opening = (body) => ({
  emotion: 'calm',
  time: 0,
  length: Math.min(13, Math.max(2.6, body.split('</p>')[0].replace(/<[^>]*>/g, '').length / 16)),
})
// The remark a person makes about the work in front of them, for those who ask.
export const remark = (a) =>
  a.line
    ? fold(
        a.object ? 'On the shelf: ' + inline(a.object) : 'Ask about the work',
        '<p>“' + a.line + '”</p>' + (a.detail ? '<p>' + a.detail + '</p>' : ''),
      )
    : ''
// Who to see instead, with the way there.
export function referral(s, a) {
  const word = neighbourlyWord(s, a)
  return word
    ? row(
        word.a.name + ' · ' + word.a.craft,
        'Wants ' + one(word.need) + ' by day ' + word.deadline + '.',
        button('track-' + goalFor(word.a.key), 'Show the way'),
      )
    : ''
}
// One row for what this person and a merchant can do for each other.
function dealings(s, a) {
  const p = exchange(s).people[a.key],
    job = berth(a)
  if (trades(s, a.key)) {
    const has = p.need && carries(s, p.need)
    const stock = Object.entries(inventory(s, a.key))
      .filter(([k]) => k !== p.need)
      .map(([k, n]) =>
        stoneIds.includes(k)
          ? (single.includes(s.bourse.stones[k].kind) ? 'a ' : '') + inline(titleOf(k, s.bourse))
          : n > 1
            ? plural(k)
            : one(k),
      )
    return row(
      'Rare goods',
      (p.need ? 'Wants ' + one(p.need) + ' by day ' + p.deadline + '. ' : '') +
        (has ? 'You carry ' + (single.includes(p.need) ? 'one' : 'some') + '. ' : '') +
        (stock.length ? 'Sells ' + list(stock) + '.' : ''),
      button('parley', p.offer?.signed ? 'Settle' : 'Trade', !!has || !!p.offer?.signed),
    )
  }
  if (job && !aboard(s, a.key))
    return row(
      'Would sign on as ' + roles[job][0].toLowerCase(),
      roles[job][1] + '. Asks ' + localPerson(s, a.key).wage + ' silver a passage.',
      button('parley', 'Talk'),
    )
  return referral(s, a)
}

export function homePage(s, k, helm = false) {
  const a = household(s),
    b = makerLot(s),
    shelf = k === 'folio'
  const intro = shelf
    ? '<div class="tag">' +
      a.place +
      '</div><p>' +
      a.detail +
      '</p>' +
      (helm ? '<p>' + a.name + ': “' + a.line + '”</p>' : '')
    : '<p>“' + (helm ? greeting(s, a) : a.line) + '”</p>'
  const lot =
    !b || shelf
      ? ''
      : group(
          'Buy from ' + a.name,
          (b.bought
            ? note(a.name + ' has sold today’s lot. Come back another day.')
            : row(
                b.name,
                'One lot at the maker’s price. The market asks ' + b.price + '.',
                b.canBuy
                  ? button('maker-buy', 'Buy · ' + b.cost, true)
                  : '<small>' + (s.coins < b.cost ? 'Costs ' + b.cost : 'Your hold is full') + '</small>',
                b.key,
              )) +
            (a.country && roadWatched(s)
              ? note(
                  'Robbers have been seen on the road back to the gate. What you buy here you carry past them.',
                )
              : ''),
        )
  const p = exchange(s).people[a.key],
    offer = helm ? dealings(s, a) : ''
  const wants =
    shelf || !p || !dealer(a)
      ? ''
      : note(
          a.name + ' is looking for ' + inline(titleOf(p.need)) + ', and wants it by day ' + p.deadline + '.',
        )
  return [
    shelf ? a.object : a.name,
    a.craft + ' · ' + a.place + (helm && !shelf ? '' : ' · you have ' + s.coins + ' silver'),
    '<div class="freight bills">' +
      intro +
      lot +
      (helm && !shelf ? offer + remark(a) : wants) +
      '</div><div class="flex">' +
      (helm && !shelf && !offer.includes('"parley"') ? button('parley', 'Talk') : '') +
      button('map', 'Port map') +
      button('close', 'Step back') +
      '</div>',
  ]
}
