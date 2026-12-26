// Every screen the player can read, as plain text, for each port and for the
// states that change what a screen says. `node tests/script.mjs` prints it.
// The voice test reads the same list, so a screen added here is checked too.
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { exchange } from '../src/exchange.js'
import { company } from '../src/company.js'
import { merchantPage } from '../src/merchantBook.js'
import { holdPage, openHold, stowed } from '../src/holdPage.js'
import { dealsPage } from '../src/dealsBook.js'
import { homePage } from '../src/homes.js'
import { manual } from '../src/ledger.js'
import { shipPage, openShip } from '../src/shipPage.js'
import { houseDeal } from '../src/house.js'
import { takeLetter, mayIntroduce, vouch } from '../src/goodname.js'
import { housesOf } from '../src/neighbours.js'
import { harbourBook, beginnings } from '../src/portBook.js'
import { routePage } from '../src/routeUI.js'
import { dangerPage } from '../src/dangerUI.js'
import { castOff, advancePassage, gate, buy } from '../src/trade.js'
import { defaultBuyer } from '../src/commerce.js'
import { localKeys } from '../src/gazetteer.js'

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
      add(port, 'merchant', state, page(merchantPage(g.s, true)))
      add(port, 'merchant in Windrose', state, page(merchantPage(g.s)))
      if (state.startsWith('after buying')) {
        add(port, 'deals', state, page(dealsPage(g.s)))
        for (const tab of ['cargo', 'rare'])
          add(
            port,
            'cargo',
            state + ', ' + tab,
            words(holdPage(g.s, { ...openHold(g.s), tab, pick: stowed(g.s)[0]?.id })),
          )
      }
    }
    const g = start(port)
    for (const tab of ['rig', 'deck', 'stern', 'furniture', 'hullType', 'paint', 'log'])
      add(port, 'ship', tab, words(shipPage(g.s, { ...openShip(), tab })))
    if (!port) for (const k of ['help', 'sources']) add(port, k, 'from the pause menu', page(manual(k)))
    add(port, 'district', 'in port', page(harbourBook(g.s, 'map')))
    add(port, 'ships in sight', 'in port', page(dangerPage(g.s, 'harbour')))
    if (port >= 3) add(port, 'officer', 'in port', page(harbourBook(g.s, 'portVisit')))
    add(port, 'chart', 'choosing where to begin', page(beginnings(0, port, false)))
    // The sailing page and what happens on the way, with a lot of the port's own goods aboard.
    for (const fast of [false, true]) {
      const v = start(port)
      buy(v.s, localKeys(port)[0])
      const to = defaultBuyer(v.s, port)
      v.nextPort = to
      v.express = fast
      add(port, 'sailing', fast ? 'alone' : 'with the convoy', page(routePage(v, 'passages')))
      Object.assign(v.s, gate(port), { port: -1, foreignSea: port < 3 ? null : port })
      if (!castOff(v, to, fast)) continue
      add(
        port,
        'at sea',
        (fast ? 'alone' : 'with the convoy') + ', under way',
        page(routePage(v, 'crossing')),
      )
      advancePassage(v)
      if (v.s.ship.trade.crossing?.phase === 'decision')
        add(port, 'at sea', 'alone, a choice on the way', page(routePage(v, 'crossing')))
    }
    for (const a of housesOf(port)) {
      const h = start(port)
      h.s.room = { id: a.id, x: 0, z: 1.85, yaw: 0, heading: 0, side: 1 }
      h.s.country = a.country
      add(port, 'house', a.name, page(homePage(h.s, 'host', true)))
      add(port, 'house in Windrose', a.name, page(homePage(h.s, 'host')))
    }
  }
  return out
}
