// Everything the player has agreed to and not yet finished, in one list.
import { ledger, deadline } from './deals.js'
import { entries } from './gazetteer.js'
import { button, note, group, row } from './parts.js'

function line(s, d) {
  const here = d.where != null && d.where === s.port
  const facts = [
    d.who + ', ' + d.role,
    d.pay > 0 ? 'pays ' + d.pay : d.pay < 0 ? 'costs ' + -d.pay : '',
    deadline(d),
  ].filter(Boolean)
  const go = !here
    ? ''
    : d.go === 'market'
      ? button('track-market', 'Find ' + d.who)
      : d.go === 'company'
        ? button('co:signed', 'See ' + d.who)
        : ''
  return row(d.what, facts.join(' · ') + '.', go)
}
export function dealsPage(s) {
  const list = ledger(s)
  const here = list.filter((d) => d.where != null && d.where === s.port)
  const away = list.filter((d) => !here.includes(d))
  const body =
    '<div class="freight bills">' +
    (list.length
      ? group(
          'To finish in ' + (entries[s.port]?.name ?? 'this port'),
          here.map((d) => line(s, d)).join(''),
        ) + group(here.length ? 'Elsewhere' : 'Open', away.map((d) => line(s, d)).join(''))
      : note(
          'Nothing agreed yet. A merchant may ask you to carry freight or fix a price. A captain in port may give an order.',
        )) +
    '</div><div class="flex">' +
    button('close', 'Close') +
    '</div>'
  return [
    'Your deals',
    (list.length ? list.length + ' open' : 'None open') + ' · you have ' + s.coins + ' silver',
    body,
  ]
}
