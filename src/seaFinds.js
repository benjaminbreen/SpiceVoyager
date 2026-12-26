// The lucky meetings of a passage: a lump of ambergris on the water, a ship with
// nobody aboard, and pilgrims who have run out of water.
import { allPorts as ports } from './coasts.js'
import { clamp, inline } from './world.js'
import { catalog, goodInfo, homePortOf } from './goods.js'
import { priceAt, stamp } from './commerce.js'
import { capacityOf, occupied } from './hold.js'
import { hands, log, survivor } from './company.js'
import { claimPiece } from './exchange.js'
import { credit } from './shipping.js'
import { earn } from './skills.js'
import { luck } from './seaLuck.js'
const { abs, floor, max, min, round, sin, PI } = Math

const found = (s, q, v, got) => {
  s.ship.trade.find = { leg: s.ship.trade.legs, kind: v.kind }
  return (q.day = { kind: v.kind, grade: v.grade ?? 'none', ...got })
}

// ── Ambergris ──
export const netTries = 3
// How far off the lump swims, in metres from the rail. It comes and goes with
// the swell, and the net has to be let down where it will be.
export const drift = (v, t = v.t) => 2.9 + 0.95 * sin(t * 1.15 + v.phase) + 0.35 * sin(t * 2.3 + 2 * v.phase)
const dip = 0.3
export const amber = {
  make(s, q) {
    const r = luck(s, q, 'amber')
    return { pounds: 12 + floor(24 * r() * r()), phase: r() * 2 * PI, reach: 0.6, tries: 0, held: false }
  },
  tick(v, dt, held) {
    if (v.t < 1.4) return false
    if (v.dipped) {
      // The net goes in, and a moment later there is something in it or not.
      v.dipped += dt
      if (v.dipped > dip && !v.last) {
        const miss = v.reach - drift(v)
        v.last = abs(miss) < 0.48 ? 'in' : miss > 0 ? 'over' : 'short'
        v.tries++
      }
      if (v.dipped < 1.15) return false
      if (v.last === 'in') v.grade = 'taken'
      else if (v.tries >= netTries) v.grade = 'gone'
      v.dipped = 0
      v.reach = 0.6
      return !!v.grade
    }
    if (held) {
      v.held = true
      v.last = null
      v.reach = min(4.6, v.reach + dt * 1.35)
    } else if (v.held) {
      v.held = false
      if (v.reach > 1.3) v.dipped = 0.001
      else v.reach = 0.6
    }
    return false
  },
  keep(g, q, v) {
    const s = g.s,
      t = s.ship.trade
    // Left to the crew, they get it as often as not.
    if (!v.grade) v.grade = luck(s, q, 'crew')() < 0.5 ? 'taken' : 'gone'
    if (v.grade === 'taken') {
      const lot = { key: 35, from: q.from, cost: 0, baseCost: 9 * v.pounds, owed: 0, sailed: true }
      // It lies in the cabin and takes no space in the hold.
      t.lots.push({ ...lot, small: true, pounds: v.pounds })
      stamp(s, t.lots.at(-1))
      earn(s, 12, 'Ambergris found')
      log(s, `You took up ${v.pounds} pounds of ambergris at sea.`)
    }
    return found(s, q, v, { pounds: v.pounds, worth: worthOf(s, 35, 9 * v.pounds, q.to) })
  },
  words(v) {
    const left = netTries - v.tries
    return {
      title: 'A grey lump on the water',
      say:
        v.grade === 'taken'
          ? `Ambergris, ${v.pounds} pounds of it. ${v.kept?.worth?.say ?? ''}`
          : v.grade === 'gone'
            ? 'It goes astern, and the birds go with it.'
            : v.last === 'over'
              ? 'The net fell beyond it.'
              : v.last === 'short'
                ? 'The net fell short.'
                : v.dipped
                  ? 'The net is down.'
                  : v.held
                    ? 'Let go when the net is over it.'
                    : 'Birds are sitting on it. It smells of musk: this is ambergris. Reach out with the net.',
      tone: v.grade ? (v.grade === 'taken' ? 'true' : 'bad') : v.last ? 'warn' : '',
      note: v.grade ? '' : left === 1 ? 'Last try' : left + ' tries before it goes astern',
      hold: 'Hold to reach out',
      skip: 'Leave it to the crew',
    }
  },
  log: (d) =>
    d.grade === 'taken'
      ? 'The whole ship smells of ambergris.'
      : 'The men still talk of the lump that got away.',
}
// The best that is known to be paid for it, here or elsewhere.
function worthOf(s, key, cost, to) {
  const list = ports.map((_, i) => ({ i, n: priceAt(s, key, i, cost) })),
    here = list[to],
    best = list.reduce((a, b) => (b.n > a.n ? b : a)),
    at = here.n > best.n * 0.8 ? here : best
  return { ...at, say: `It should fetch about ${at.n} silver in ${ports[at.i].name}.` }
}

// ── A ship with nobody aboard ──
// She sinks by an unknown amount each time the men go down for more. The words
// for how she lies are always true: steady means one more trip is safe.
export const lies = (v) => (v.left > 0.42 ? 'steady' : v.left > 0.2 ? 'settling' : 'awash')
const trip = 1.7
export const hulk = {
  make(s, q) {
    const r = luck(s, q, 'hulk'),
      room = max(0, capacityOf(s.ship.trade) - occupied(s))
    const goods = catalog
      .map((_, k) => k)
      .filter((k) => homePortOf(k) !== q.to && catalog[k].cost >= 34 && catalog[k].cost <= 66)
    const bale = () => ({ key: goods[floor(r() * goods.length)] })
    const from = [3, 5, 6, 7, 8, 9, 10][floor(r() * 7)]
    const list = [
      room > 0 ? bale() : { silver: 24 + floor(r() * 20) },
      r() < 0.4 && !s.company?.rescued ? { man: true } : room > 1 ? bale() : { silver: 30 + floor(r() * 25) },
      { silver: 90 + floor(r() * 70), chest: true },
      { piece: r() < 0.5 ? 'bezoar' : 'pearl' },
    ]
    return { list, from, boat: [], left: 1, r, ease: hands(s, 'carpenter') ? 0.82 : 1, going: 0 }
  },
  tick(v, dt) {
    if (!v.going || v.grade) return !!v.grade
    v.going += dt
    if (v.going < trip) return false
    v.going = 0
    v.left -= (0.18 + 0.24 * v.r()) * v.ease
    if (v.left <= 0) {
      v.left = 0
      v.grade = 'lost'
    } else v.boat.push(v.list[v.boat.length])
    if (v.boat.length === v.list.length) v.grade = 'rich'
    return !!v.grade
  },
  choose(g, q, v, a) {
    if (v.grade || v.going) return false
    if (a === 'hulk-more') v.going = 0.001
    else if (a === 'hulk-back')
      v.grade = v.boat.length ? (v.boat.some((o) => o.chest) ? 'rich' : 'some') : 'left'
    else return false
    return true
  },
  keep(g, q, v) {
    const s = g.s,
      t = s.ship.trade,
      got = v.grade === 'lost' ? [] : v.boat
    for (const o of got) {
      if (o.silver) s.coins += o.silver
      if (o.piece) claimPiece(s, o.piece, 'sea, in a cabin with nobody aboard')
      if (o.man) survivor(s, { home: v.from })
      if (o.key == null) continue
      t.lots.push({
        key: o.key,
        from: q.from,
        cost: 0,
        baseCost: goodInfo(o.key).cost,
        owed: 0,
        sailed: true,
      })
      stamp(s, t.lots.at(-1))
    }
    if (got.length) earn(s, 4 + 3 * got.length, 'Salvage')
    return found(s, q, v, { got: got.map(named) })
  },
  words(v) {
    const next = v.list[v.boat.length],
      how = lies(v),
      state = {
        steady: 'She lies steady.',
        settling: 'She groans and settles lower.',
        awash: 'Her deck is awash.',
      }[how]
    const have = v.boat.length ? `In your boat: ${series(v.boat.map(named))}. ` : ''
    return {
      title: 'A ship with nobody aboard',
      say: v.grade
        ? v.grade === 'lost'
          ? 'She rolls over and goes down, and takes the loaded boat with her. The men are pulled out of the water.'
          : v.grade === 'left'
            ? 'You leave her to the sea.'
            : `Safe aboard: ${series(v.boat.map(named))}.`
        : v.going
          ? 'The men go below.'
          : v.boat.length
            ? have + state
            : `Her mast is gone and so are her boats. She was out of ${ports[v.from].name}. ${state}`,
      tone: v.grade
        ? v.grade === 'lost'
          ? 'bad'
          : v.grade === 'left'
            ? ''
            : 'true'
        : how === 'steady'
          ? ''
          : 'warn',
      choices:
        v.grade || v.going
          ? []
          : [
              {
                a: 'hulk-more',
                say: v.boat.length ? 'Send them down again' : 'Send the boat across',
                note: lure(next),
              },
              { a: 'hulk-back', say: v.boat.length ? 'Call them back' : 'Sail on' },
            ],
    }
  },
  log: (d) =>
    d.grade === 'lost'
      ? 'Nobody talks of the ship that sank.'
      : d.got.length
        ? 'What came off the wreck is shared out and stowed.'
        : 'The empty ship is out of sight.',
}
const named = (o) =>
  o.silver
    ? (o.chest ? 'a chest of ' : '') + o.silver + ' silver'
    : o.man
      ? 'a man found alive'
      : o.piece
        ? 'a ' + o.piece
        : inline(goodInfo(o.key).name)
const lure = (o) =>
  o.chest
    ? 'In the cabin: a locked chest'
    : o.silver
      ? 'By the helm: a box of silver'
      : o.man
        ? 'Somebody is knocking below'
        : o.piece
          ? 'In the cabin: the master’s own box'
          : `In the hold: ${inline(goodInfo(o.key).name)}`
const series = (list) =>
  list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1)

// ── Pilgrims out of water ──
const masters = ['Hamid', 'Daud', 'Nasir', 'Khalfan', 'Masud', 'Rahim']
export const pilgrims = {
  make(s, q) {
    const r = luck(s, q, 'pilgrims'),
      spare = s.ship.water - q.water
    return {
      who: { key: 'nakhuda-' + s.ship.trade.legs, name: masters[floor(r() * masters.length)], port: 7 },
      souls: 60 + 10 * floor(r() * 9),
      water: round(clamp(spare - 3, 5, 18)),
      silver: 70 + 5 * floor(r() * 8),
      piece: r() < 0.6 ? 'pearl' : 'bezoar',
    }
  },
  tick: (v) => !!v.grade,
  choose(g, q, v, a) {
    if (v.grade || !['pilgrims-give', 'pilgrims-sell', 'pilgrims-on'].includes(a)) return false
    v.grade = a.slice(9)
    return true
  },
  keep(g, q, v) {
    const s = g.s
    if (v.grade === 'give' || v.grade === 'sell') s.ship.water -= v.water
    if (v.grade === 'sell') s.coins += v.silver
    if (v.grade === 'give') {
      credit(s, 7, 2)
      credit(s, 5, 1)
      claimPiece(s, v.piece, 'Mocha', v.who.name)
      earn(s, 12, 'Water given at sea')
      log(s, `${v.who.name} tells all Surat that you gave the pilgrims water.`)
    }
    return found(s, q, v, { name: v.who.name })
  },
  words(v) {
    const { name } = v.who
    return {
      title: `${name}, master of a pilgrim ship`,
      say:
        v.grade === 'give'
          ? `The casks go across. ${name} unties a ${v.piece} from a sash and puts it in your hand.`
          : v.grade === 'sell'
            ? `${name} counts out ${v.silver} silver without a word.`
            : v.grade
              ? 'They watch you go.'
              : `“We are ${v.souls} pilgrims, home from Mecca for Surat, and the last cask is dry. Have you water?”`,
      tone: v.grade && v.grade !== 'on' ? 'true' : '',
      choices: v.grade
        ? []
        : [
            {
              a: 'pilgrims-give',
              say: `Give them water · ${v.water}`,
              note: 'It will be remembered in Surat and Mocha',
            },
            {
              a: 'pilgrims-sell',
              say: `Sell it to them · ${v.silver} silver`,
              note: 'They will pay what you ask',
            },
            { a: 'pilgrims-on', say: 'You have none to spare' },
          ],
    }
  },
  log: (d) =>
    d.grade === 'on'
      ? 'The pilgrim ship is a speck astern.'
      : 'The pilgrims’ singing carries over the water.',
}
