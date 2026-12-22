// The page for a house or workshop in the later ports: who lives there, what
// they make, and one lot a day at the maker's price.
import { makerLot } from './makers.js'
import { button, note, group, row } from './parts.js'
import { roadWatched } from './road.js'

export function homePage(s, k) {
  const b = makerLot(s),
    { a } = b
  const intro =
    k === 'folio'
      ? '<div class="tag">' + a.place + '</div><p>' + a.detail + '</p>'
      : '<p>“' + a.line + '”</p>'
  const offer = b.bought
    ? note(a.name + ' has sold today’s lot. Come back another day.')
    : row(
        b.name,
        'One lot at the maker’s price. The market asks ' + b.price + '.',
        b.canBuy
          ? button('maker-buy', 'Buy · ' + b.cost, true)
          : '<small>' + (s.coins < b.cost ? 'Costs ' + b.cost : 'Your hold is full') + '</small>',
        b.key,
      )
  return [
    k === 'folio' ? a.object : a.name,
    a.craft + ' · ' + a.place + ' · you have ' + s.coins + ' silver',
    '<div class="freight bills">' +
      intro +
      group(
        'Buy from ' + a.name,
        offer +
          (a.country && roadWatched(s)
            ? note(
                'Robbers have been seen on the road back to the gate. What you buy here you carry past them.',
              )
            : ''),
      ) +
      '</div><div class="flex">' +
      button('map', 'District') +
      button('close', 'Step back') +
      '</div>',
  ]
}
