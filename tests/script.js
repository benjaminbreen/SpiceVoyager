// Every screen the player can read, as plain text, for each port and for the
// states that change what a screen says. `node tests/script.mjs` prints it.
// The voice test reads the same list, so a screen added here is checked too.
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { exchange } from '../src/exchange.js'
import { company } from '../src/company.js'
import { merchantPage, cargoPage } from '../src/merchantBook.js'
import { dealsPage } from '../src/dealsBook.js'
import { homePage } from '../src/homes.js'
import { ledger as shipPage, manual } from '../src/ledger.js'
import { houseDeal } from '../src/house.js'
import { takeLetter, mayIntroduce, vouch } from '../src/goodname.js'
import { districts } from '../src/neighbours.js'

// HTML to the words a reader sees. Buttons are in square brackets, the main
// one in double brackets. A fold is marked with a triangle.
export const words = (html) =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<canvas[\s\S]*?<\/canvas>/g, '')
    .replace(/<button[^>]*class="[^"]*main[^"]*"[^>]*>/g, '\n[[')
    .replace(/<button[^>]*>/g, '\n[')
    .replace(/<\/button>/g, ']')
    .replace(/<summary>/g, '\n▸ ')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<(h\d|div class="tag")[^>]*>/g, '\n\n## ')
    .replace(/<\/(p|div|summary|h\d|li|small|b|span|i)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

export function start(port, coins = 96) {
  const g = new Game({
    ...newRun(0, 1679),
    openVoyage: true,
    network: true,
    novice: true,
    port,
    ...allPorts[port].market,
    coins,
    goal: 'market',
  })
  exchange(g.s)
  company(g.s)
  return g
}
// The words showing before any fold is opened.
const unfolded = (html) => words(html.replace(/<details[\s\S]*?<\/details>/g, ''))
const page = ([name, sub, body]) => ({
  text: '# ' + name + '\n' + words(sub) + '\n\n' + words(body),
  open: unfolded(body).split(/\s+/).filter(Boolean).length,
})

// The states that change what the merchant says.
const states = [
  ['on arrival with 96 silver', () => {}],
  ['with 5 silver', (s) => (s.coins = 5)],
  [
    'after buying the merchant’s cargo sealed',
    (s) => {
      houseDeal(s, 'sealed')
    },
  ],
  [
    'known in the port, carrying a letter of introduction',
    (s) => {
      for (const kind of ['trade', 'freight', 'word', 'stores']) vouch(s, kind)
      const to = allPorts.findIndex((_, i) => mayIntroduce(s, i))
      if (to >= 0) takeLetter(s, to)
    },
  ],
]
export function script() {
  const out = []
  const add = (port, screen, state, p) =>
    out.push({
      port,
      place: entries[port].name,
      screen,
      state,
      ...(typeof p === 'string' ? { text: p, open: 0 } : p),
    })
  for (const port of allPorts.keys()) {
    for (const [state, prepare] of states) {
      const g = start(port)
      prepare(g.s)
      add(port, 'merchant', state, page(merchantPage(g.s)))
      if (state.startsWith('after buying')) {
        add(port, 'deals', state, page(dealsPage(g.s)))
        add(port, 'cargo', state, words(cargoPage(g.s)))
      }
    }
    const g = start(port)
    add(port, 'ship', 'in port', page(shipPage('orders', g.s)))
    add(port, 'shipwright', 'in port', page(shipPage('yard', g.s)))
    if (!port) for (const k of ['help', 'sources']) add(port, k, 'from the pause menu', page(manual(k)))
    const homes = districts.find((d) => d.port === port)
    for (const a of homes?.people ?? []) {
      if (a.mobile) continue
      const h = start(port)
      h.s.room = { id: a.id, x: 0, z: 1.85, yaw: 0, heading: 0, side: 1 }
      h.s.country = a.country
      add(port, 'house', a.name, page(homePage(h.s, 'host')))
    }
  }
  return out
}
