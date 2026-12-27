// Bargaining at the scales. The buyer says nothing useful. Their hands do.
// Read the gesture, answer it, then close the price by touch under the seller's
// sash. Jean-Baptiste Tavernier describes the covered handshake for goods of
// every kind (Travels in India, Ball's translation, book 2, chapter 15, vol. 2,
// pp. 67-68). Ball has "waistband", the English of 1678 "girdle".
import { earn, has } from './skills.js'
import { allPorts as ports } from './coasts.js'
import { portPlan } from './portPlan.js'
import { actors, titleOf } from './factors.js'
import { rng } from './world.js'
import { station, invoice, requestFor, goodsForSale } from './trade.js'
import { settle } from './commerce.js'
import { boughtHere, dealOn, exchange, quote } from './exchange.js'
import { cargoOf } from './goods.js'
import { visit, regard, rankIn } from './goodname.js'
const { min, max, round, floor } = Math

export const tells = {
  keen: {
    answer: 'hold',
    text: [
      'turns the goods over a second time',
      'leans in and will not put it down',
      'keeps both hands on it',
    ],
  },
  doubt: {
    answer: 'show',
    text: ['rubs their chin', 'tilts their head and frowns at it', 'looks for the flaw'],
  },
  restless: {
    answer: 'treat',
    text: ['folds their arms and looks down the road', 'taps a foot', 'glances back at the other sellers'],
  },
}
export const treat = (i) => (i === 5 || i === 6 ? 'coffee' : 'betel')
export const moves = (i, buying = false) => ({
  hold: 'Hold your price',
  show: buying ? 'Show your silver' : 'Show the goods',
  treat: 'Offer ' + treat(i),
})
// Cloth is felt between the fingers. Everything else goes on the hand balance.
const woven = (k) => /cloth|cotton|chintz|yarn|silk|calico|muslin|sash/i.test(goodsForSale[k][0])
const steps = [0.07, 0.08, 0.09, 0.09],
  more = 0.1,
  presses = 2
const yours = (lot) => !lot.hire && !lot.share && !lot.reserved
export const lots = (s) => s.ship.trade.lots.filter((l) => yours(l) && l.from !== s.port)
const bill = (s) => invoice(s, s.port, yours)
// Even a cheap lot is worth reading. Each right answer keeps at least 2 silver.
const priced = (s, v, rate, won = 0) => {
  const own = v.rows.reduce((n, r) => n + r.amount, 0)
  const extra = rate > 0 ? max(1, 2 * won, round(own * rate)) : 0
  return { ...v, premium: v.premium + extra, cash: v.cash + extra, profit: v.profit + extra, bargain: extra }
}
export function canHaggle(s) {
  if (!station(s) || !lots(s).length) return false
  const v = bill(s)
  return v.count > 0 && s.coins + v.cash >= 0
}
// A house bargains once in a call. After that the price is the price.
export const mayHaggle = (s) => canHaggle(s) && !visit(s).dealt
export function openHaggle(s) {
  if (!mayHaggle(s)) return null
  const tip = regard(s).tip
  const known = tip?.to === s.port && lots(s).some((l) => l.key === tip.key) ? (tip.who ?? 'the quay') : null
  return begin(s, {
    who: actors[s.port + '-m'].name,
    woven: woven(lots(s)[0].key),
    keys: lots(s).map((l) => l.key),
    names: lots(s).map((l) => goodsForSale[l.key][0]),
    rate: known ? 0.06 : 0,
    known,
    asked: bill(s).cash,
  })
}
// A dealer in a house bargains over one costly thing a day, bought or sold.
const costly = 40,
  furthest = 0.3
const priceOf = (s, { id, key, buy, bond }) => quote(s, id, key, buy, bond)
export function mayBargain(s, id, key, buy = false, bond = false) {
  const p = s.bourse?.people[id],
    q = p && !p.offer?.signed && p.haggled !== s.bourse.day && priceOf(s, { id, key, buy, bond })
  // A piece bought in this port, and not tried since, goes back for no more than it cost.
  return !!q && q.pay < 0 === buy && Math.abs(q.pay) >= costly && (buy || !boughtHere(s, key))
}
export function openHouse(s, id, key, buy, bond) {
  exchange(s)
  if (!mayBargain(s, id, key, buy, bond)) return null
  return begin(s, {
    who: actors[id].name,
    deal: { id, key, buy, bond },
    woven: false,
    keys: [cargoOf[key] ?? 0],
    names: [titleOf(key, s.bourse)],
    rate: 0,
    known: null,
    asked: Math.abs(priceOf(s, { id, key, buy, bond }).pay),
  })
}
// What the talk has moved the price to. A buyer cannot pay more than they have.
function moved(s, h) {
  const { id, buy } = h.deal
  const by = h.rate > 0 ? max(1, 2 * h.kept, round(h.asked * min(furthest, h.rate))) : 0
  return buy ? max(1, h.asked - by) : min(s.bourse.people[id].cash, h.asked + by)
}
function begin(s, about) {
  const rank = rankIn(s, s.port)
  const roll = rng(s.seed * 31 + s.port * 877 + s.ship.trade.legs * 4513 + (s.bargains || 0) * 97)
  const kinds = Object.keys(tells),
    rounds = []
  const count = rank >= 3 ? 4 : 3
  // The last two are only used if you press for more after the talk is over.
  for (let n = 0; n < count + presses; n++) {
    let kind
    do kind = kinds[floor(roll() * 3)]
    while (n > 1 && kind === rounds[n - 1].kind && kind === rounds[n - 2].kind)
    // Later on, a good buyer starts one gesture and settles into another.
    const feint =
      n >= count || (n > 1 && roll() < 0.6) ? kinds.filter((k) => k !== kind)[floor(roll() * 2)] : null
    rounds.push({ kind, feint, line: floor(roll() * 3) })
  }
  return {
    ...about,
    port: s.port,
    rounds: rounds.slice(0, count),
    spare: rounds.slice(count),
    kept: 0,
    n: 0,
    won: 0,
    misses: 0,
    patience: (rank === 0 ? 1 : 2) + Number(has(s, 'patience')),
    rank,
    learning: (s.bargains || 0) < 2,
    phase: 'greet',
    t: 0,
    clock: 0,
    gate: visit(s).key,
  }
}
export const offered = (s, h) =>
  h.sold ? h.sold.cash : h.deal ? moved(s, h) : priced(s, bill(s), h.rate, h.kept).cash
const lengths = { greet: 2.9, answer: 1.35, clasp: 1.7, count: 1.9 }
// A learner sees the gesture until they answer.
export const tellTime = (h) =>
  h.learning ? Infinity : ([2.6, 2.3, 2, 1.8][h.n] ?? 1.7) + (h.rounds[h.n]?.feint ? 0.7 : 0)
export const limit = (h) => (h.learning ? Infinity : 8)
const enter = (h, phase) => {
  h.phase = phase
  h.t = 0
}
// What the buyer is showing right now.
export function showing(h) {
  if (h.phase !== 'tell') return null
  const q = h.rounds[h.n]
  if (h.t > tellTime(h)) return null
  return q.feint && h.t < 0.95 ? q.feint : q.kind
}
export function reply(s, h, move) {
  if (h.phase !== 'tell') return null
  if (h.deal) s.bourse.people[h.deal.id].haggled = s.bourse.day
  else visit(s).dealt = true
  const right = tells[h.rounds[h.n].kind].answer === move
  h.last = { move, right }
  ;(h.marks ??= []).push(right)
  if (right) {
    h.rate += h.pressing ? more : steps[h.won]
    h.won++
    h.kept++
  } else if (h.pressing) {
    // Pressed too far. Half of what you had won goes, and the talk is over.
    h.misses = h.patience
    h.rate /= 2
    h.kept = floor(h.kept / 2)
  } else {
    h.misses++
    h.rate = max(0, h.rate - 0.03)
    h.kept = max(0, h.kept - 1)
  }
  h.n++
  enter(h, 'answer')
  return right
}
// After a good talk the buyer holds out a hand. Take it, or ask for one more step.
export const mayPress = (s, h) =>
  h.won > 0 && h.misses < h.patience && h.spare.length > 0 && (s.bargains || 0) > 0
export function press(s, h) {
  if (h.phase !== 'close' || !mayPress(s, h)) return false
  h.rounds.push(h.spare.shift())
  h.pressing = true
  enter(h, 'tell')
  return true
}
// Freight for this port is signed for before anyone talks about a price.
export function handFreight(s) {
  if (!station(s)) return null
  const v = invoice(s, s.port, (l) => l.hire && l.to === s.port)
  if (!v.count || s.coins + v.cash < 0) return null
  const owner = v.rows[0].lot.owner
  return settle(s, v, null) ? { owner, cash: v.cash } : null
}
export function shake(s, h) {
  if (!['tell', 'greet', 'answer', 'close'].includes(h.phase) || h.sold) return false
  if (visit(s).key !== h.gate) return false
  if (h.deal) {
    const { id, buy } = h.deal,
      cash = moved(s, h),
      q = priceOf(s, h.deal)
    if (!q || !dealOn(s, id, { ...q, pay: buy ? -cash : cash })) return false
    s.bourse.people[id].haggled = s.bourse.day
    h.sold = { cash, over: Math.abs(cash - h.asked), count: 1 }
  } else {
    if (!canHaggle(s)) return false
    const v = priced(s, bill(s), h.rate, h.kept)
    if (!settle(s, v, requestFor(s, s.port))) return false
    h.sold = { cash: v.cash, over: v.bargain, count: v.count, voyage: s.ship.trade.cleared?.legProfit }
  }
  s.bargains = (s.bargains || 0) + 1
  if (h.won) earn(s, 4 * h.won, 'Good bargain')
  if (h.known) regard(s).tip = null
  enter(h, 'clasp')
  return true
}
export function haggleTick(s, h, dt) {
  h.t += dt
  h.clock += dt
  if (h.phase === 'greet' && h.t > lengths.greet) {
    enter(h, 'tell')
    return 'tell'
  }
  if (h.phase === 'tell' && h.t > limit(h)) {
    reply(s, h, 'silence')
    return 'late'
  }
  if (h.phase === 'answer' && h.t > lengths.answer) {
    const over = h.misses >= h.patience
    if (!over && h.n >= h.rounds.length && mayPress(s, h)) {
      enter(h, 'close')
      return 'close'
    }
    if (over || h.n >= h.rounds.length) return shake(s, h) ? 'clasp' : 'stop'
    enter(h, 'tell')
    return 'tell'
  }
  if (h.phase === 'clasp' && h.t > lengths.clasp) {
    enter(h, 'count')
    return 'count'
  }
  if (h.phase === 'count' && h.t > lengths.count) {
    enter(h, 'done')
    return 'done'
  }
}

// Both parties stand in front of the stall, side on to the camera.
export function stage(i) {
  if (i < 3) {
    const { x, z } = ports[i].market,
      y = 1.24
    return {
      y,
      hero: { x: x - 0.62, z: z + 2.15, yaw: Math.PI / 2 },
      buyer: { x: x + 0.62, z: z + 2.15, yaw: -Math.PI / 2 },
      out: 1,
      mid: { x, z: z + 2.15 },
      back: { x, z: z - 3.4, side: 3.1 },
    }
  }
  const q = portPlan(i).stops[0]
  return {
    y: 1.36,
    hero: { x: q.x + 0.62, z: q.z + 0.75, yaw: -Math.PI / 2 },
    buyer: { x: q.x - 0.62, z: q.z + 0.75, yaw: Math.PI / 2 },
    out: -1,
    mid: { x: q.x, z: q.z + 0.75 },
    back: { x: q.x, z: q.z + 7.4, side: 3.7 },
  }
}
const reaction = { keen: 'nod', doubt: 'nod', restless: 'nod' }
export function buyerActs(h) {
  if (h.phase === 'greet') return [{ name: h.t < 0.95 ? 'salaam' : h.woven ? 'keen' : 'weigh' }]
  if (h.phase === 'tell') {
    const k = showing(h)
    return k ? [{ name: k }] : [{ name: 'ponder' }]
  }
  if (h.phase === 'answer') return [{ name: h.last.right ? reaction.keen : 'recoil' }]
  if (h.phase === 'close') return [{ name: 'palm' }]
  if (h.phase === 'clasp') return [{ name: 'clasp' }]
  if (h.phase === 'count') return [{ name: 'count' }]
  return [{ name: 'salaam' }]
}
// Your staff stays out of the way for the whole bargain.
export const heroActs = (h) => heroMoves(h).map((a) => ({ ...a, bare: true }))
function heroMoves(h) {
  if (h.phase === 'greet') return [{ name: h.t < 0.95 ? 'salaam' : 'wares' }]
  if (h.phase === 'answer')
    return [{ name: { hold: 'hold', show: 'show', treat: 'treat' }[h.last.move] ?? 'ponder' }]
  if (h.phase === 'close') return [{ name: 'ponder' }]
  if (h.phase === 'clasp') return [{ name: 'clasp' }]
  if (h.phase === 'count') return [{ name: 'palm' }]
  if (h.phase === 'done') return [{ name: h.sold?.over > 0 ? 'pleased' : 'salaam' }]
  return [{ name: 'wares' }]
}
