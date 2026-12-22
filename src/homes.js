// The page for a house or workshop in any port: who lives there, what they
// say, what they are looking for, and one lot a day from those who make or
// deal in one of the port's goods.
import { makerLot } from './makers.js'
import { household } from './neighbours.js'
import { exchange } from './exchange.js'
import { titleOf, dealer } from './factors.js'
import { button, note, group, row } from './parts.js'
import { roadWatched } from './road.js'

export function homePage(s, k) {
  const a = household(s),
    b = makerLot(s)
  const intro =
    k === 'folio'
      ? '<div class="tag">' + a.place + '</div><p>' + a.detail + '</p>'
      : '<p>“' + a.line + '”</p>'
  const lot =
    !b || k === 'folio'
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
  const p = exchange(s).people[a.key]
  const wants =
    k === 'folio' || !p || !dealer(a)
      ? ''
      : note(
          a.name +
            ' is looking for ' +
            titleOf(p.need).toLowerCase() +
            ', and wants it by day ' +
            p.deadline +
            '.',
        )
  return [
    k === 'folio' ? a.object : a.name,
    a.craft + ' · ' + a.place + ' · you have ' + s.coins + ' silver',
    '<div class="freight bills">' +
      intro +
      lot +
      wants +
      '</div><div class="flex">' +
      button('map', 'Port map') +
      button('close', 'Step back') +
      '</div>',
  ]
}
