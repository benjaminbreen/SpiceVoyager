import { nurses } from './gifts.js'
import { earn, once } from './skills.js'
import { draft, fullHold } from './hold.js'
import { deliver, reservationPrice } from './commerce.js'
import { roll } from './company.js'

export const tideNames = ['Low', 'Rising', 'High']
export const feet = [4, 5.5, 8.5]
export const surfStrength = (time) => (1 + Math.cos(time * 1.2)) * 0.5
export const cutWidth = 9
export const barZ = -98
export const barDepth = (a, x, z) => {
  const off = Math.max(0, Math.abs(x - a.cut) - cutWidth)
  const water = Math.max(0, Math.abs(z - barZ) - 6)
  return Math.round((feet[a.tide] - Math.min(2.5, off * 0.32) + Math.min(28, water * 0.58)) * 10) / 10
}
export function sailingTerms(s, i, to, fast, days) {
  const t = s.ship.trade
  const job = t.lots.some((l) => l.hire && l.to === to)
  const loaded = t.lots.some(
    (l) => l.from !== to && (!l.hire || l.to === to) && (!l.reserved || l.reserved.to === to),
  )
  const fee = loaded ? (fast ? 5 : 8) + Math.min(6, Math.floor(days / 21)) : 0
  const rotation = (s.seed >>> 0) + t.legs * 7 + Math.floor(s.ship.day) + to + 1
  return {
    fee,
    sponsored: job,
    // A new captain's first landfall comes in on high water.
    tide: to === 9 ? (s.novice ? 2 : (rotation + (fast ? 1 : 0)) % 3) : null,
    cut: to === 9 ? (rotation % 2 ? 1 : -1) * (13 + (rotation % 6)) : null,
    rival:
      to === 9 && i === 8 && !t.lostSail && !s.company?.captains[29].retired
        ? t.legs && rotation % 3 === 0
          ? 19
          : 20
        : null,
  }
}
export function loadNightBoat(s, choice) {
  const h = s.ship,
    t = h.trade
  if (
    s.port !== 8 ||
    t.letter ||
    t.night ||
    ![1, 2].includes(choice) ||
    (choice === 2 && (fullHold(s) || s.company?.crew.some((p) => p.key === '8-5')))
  )
    return false
  t.letter = { to: 9, from: 8, witness: choice === 2 }
  if (choice === 2) {
    t.passenger = 'Kaveri'
    h.day++
  }
  s.destination = 9
  s.goal = 'outward'
  return true
}
// In squalls a pale light may settle on the ship. Seamen hold that aloft it means
// the worst of the storm is past, and that on the deck it is a bad sign.
export const mastLight = (s, q) =>
  q.fast && q.risk === 2 ? (roll(s, 'light', s.ship.trade.legs, q.to) % 2 ? 'aloft' : 'deck') : null
export function onDecision(g, q, answer) {
  const s = g.s,
    t = s.ship.trade
  if (answer === 'pilot' && q.pass) delete t.guide[q.from]
  else if (answer === 'treat' && nurses(s, q)) q.treated = true
  else if (answer === 'wait') {
    q.days += 2
    q.food += 4
    q.water += 6
    q.late = true
    if (q.to === 9) q.tide = 2
  } else if (answer === 'race') {
    q.racing = true
  } else if (answer === 'tow' && q.rival) {
    q.aided = true
    t.favour = true
    q.days++
    q.food += 2
    q.water += 3
  } else return false
  q.phase = 'in'
  g.emit('save')
  return true
}
export const rivalName = 'Aminah · Red Kite'
export function arriveAtBar(s, q) {
  const t = s.ship.trade,
    a = t.approach
  Object.assign(a, {
    cut: q.cut,
    tide: q.tide,
    fast: q.fast,
    off: [],
    surveyed: !q.fast || q.pass,
  })
  if (q.rival && !t.lostSail) {
    a.rival = {
      key: q.rival,
      eta: q.late ? 0 : (q.aided ? 34 : q.racing ? 48 : 46) + (s.novice ? 60 : 0) + (q.sight?.lead || 0),
      quantity: 2,
    }
    if (t.sailHp === 0) t.lostSail = true
  }
  if (q.racing && q.risk === 2 && q.light !== 'aloft') wetBale(s)
  if (q.racing && q.risk === 0) s.ship.hull = Math.max(1, s.ship.hull - 7)
  t.surf = null
}
export function depthAhead(s, reach = 32) {
  const a = s.ship.trade.approach
  if (a?.cut == null) return null
  let low = 100
  for (let n = 0; n <= reach; n += 1)
    low = Math.min(low, barDepth(a, s.x + Math.sin(s.heading) * n, s.z - Math.cos(s.heading) * n))
  return low
}
export function castLead(g, power = 0.6) {
  const s = g.s,
    a = s.ship.trade.approach
  if (!a || a.cut == null || a.past || s.skiff || s.port >= 0) return false
  const reach = Math.round(23 + 45 * power),
    low = depthAhead(s, reach)
  a.cast = { at: s.time, x: s.x + Math.sin(s.heading) * reach, z: s.z - Math.cos(s.heading) * reach, low }
  a.surveyed = true
  g.emit('splash', { side: 1, power: 0.76, kind: 'plunge' })
  g.notice(
    low +
      ' ft ahead · ' +
      (low >= draft(s, a.off.length)
        ? 'Clear for ' + reach + ' paces'
        : 'Shoaling · turn into the dark water'),
  )
  return true
}
export function transferPrice(t, tide, lots) {
  const free = Number(t.deck === 'tow') + Number(!!t.favour)
  return tide === 2 ? 0 : Math.max(0, lots - free) * 15
}
export function lighterOffer(s) {
  const t = s.ship.trade,
    a = t.approach
  if (!a || a.cut == null || a.past || s.port >= 0 || s.z < barZ - 48 || s.skiff) return null
  const d = draft(s, a.off.length),
    depth = feet[a.tide]
  const need = Math.max(0, Math.ceil((d - depth) / 1.5))
  const lots = t.lots
    .filter((l) => !a.off.includes(l.id))
    .sort((l, r) => Number(!!l.hire) - Number(!!r.hire))
    .slice(0, need)
  const cost = transferPrice(t, a.tide, need)
  return { need, d, depth, lots, cost, possible: need > 0 && lots.length === need && s.coins >= cost }
}
function unloadRival(s, r = s.ship.trade.approach?.rival) {
  const t = s.ship.trade
  if (!r || r.sold || t.lostSail) return false
  deliver(s, r.key, 9, r.quantity)
  r.sold = true
  return true
}
export function crossBar(g, op) {
  const s = g.s,
    t = s.ship.trade,
    a = t.approach,
    o = lighterOffer(s)
  if (!o) return false
  if (op === 'wait' && a.tide < 2) {
    a.tide = 2
    a.waited = true
    s.ship.day += 4 / 24
    a.elapsed += 48
  } else if (op === 'boats' && o.possible) {
    a.transfer = { x: s.x, z: s.z, at: s.time }
    a.off.push(...o.lots.map((l) => l.id))
    s.coins -= o.cost
    a.expense = (a.expense || 0) + o.cost
    if (o.need > Number(t.deck === 'tow')) t.favour = false
    s.ship.day += 1 / 24
    a.elapsed += 12
  } else if (op === 'sample' && !a.sample) {
    const l = t.lots.find((l) => l.key === 20 && !l.hire && !l.reserved)
    if (!l || t.lots.some((l) => l.reserved) || a.rival?.sold || t.lostSail) return false
    const buyer = s.bourse?.people['9-m']
    const amount = reservationPrice(s, l, 9)
    if (buyer && buyer.cash < amount) return false
    if (buyer) buyer.cash -= amount
    l.reserved = { to: 9, name: 'Nur', amount, funded: buyer ? '9-m' : null }
    a.sample = true
    a.elapsed += 6
    s.ship.day += 0.5 / 24
  } else return false
  if (a.rival && a.elapsed >= a.rival.eta) unloadRival(s)
  a.grounded = false
  g.emit('save')
  return true
}
// Reaching the pier does not stop a rival. Time pauses in dialogue and
// resumes on the walk to the scales. Advancing a day also closes the race.
export function quayWatch(g, dt) {
  const s = g.s,
    a = s.ship.trade.arrival
  if (!a?.rival || a.rival.sold || s.ship.trade.lostSail || s.ship.trade.approach) return
  a.elapsed += dt
  if (a.elapsed < a.rival.eta && s.ship.day < (a.landedDay ?? s.ship.day) + 1) return
  if (unloadRival(s, a.rival)) {
    a.won = s.ship.trade.settledLeg === s.ship.trade.legs
    if (!a.won) g.notice('The Red Kite sold her cloth first · the price here has dropped')
  }
}
export function wetBale(s) {
  const t = s.ship.trade
  const privateLots = t.lots.filter((l) => !l.hire && !l.reserved && [2, 8, 17, 19, 20].includes(l.key))
  const lot = privateLots[t.deck === 'chest' ? 1 : 0]
  if (lot) lot.wet = true
  return !!lot
}
export function portWatch(g, i, dt) {
  const s = g.s,
    t = s.ship.trade,
    a = t.approach
  if (i === 8 && !a && t.surf && s.z < -51) {
    const quiet = surfStrength(s.time) < 0.5 || s.ship.mode === 1 || t.night === 'witness'
    t.surf = null
    if (s.novice && !quiet) {
      g.speed *= 0.7
      g.emit('splash', { kind: 'plunge', power: 1.4, side: -1 })
      g.notice('A breaker over the bow · next time reef, or wait for a lull')
    } else if (quiet) {
      g.boost = 1.6
      g.notice('Clear of the breakers · fair start')
    } else {
      const damp = wetBale(s)
      g.speed *= 0.52
      g.emit('splash', { kind: 'plunge', power: 2, side: -1 })
      g.notice(damp ? 'A wrapper took water · rewrap at market' : 'A breaker over the bow')
    }
  }
  if (!a) return
  a.elapsed += dt
  if (a.rival && a.elapsed >= a.rival.eta && unloadRival(s))
    g.notice('The Red Kite sold her cloth first · the price here has dropped')
  if (a.cut == null || a.past) return
  if (s.z > barZ + 10) {
    a.past = true
    g.notice('Through the bar · make for the quay')
    return
  }
  const was = a.grounded
  a.grounded = barDepth(a, s.x, s.z) < draft(s, a.off.length)
  if (a.grounded) {
    if (!was && (!a.warned || s.time - a.warned > 3)) {
      a.warned = s.time
      g.emit('thud', 1)
      g.notice('Sand under the keel · E for the boat crews')
    }
    g.speed = Math.min(0, g.speed)
    g.boost = 0
    s.z -= dt * 3.5
  }
}
export function finishLanding(g, a) {
  const s = g.s,
    t = s.ship.trade
  delete s.novice
  t.arrival = {
    ...a,
    landedDay: s.ship.day,
    extra: 0,
    rush: 0,
    won: !!a.rival && !a.rival.sold && !t.lostSail,
  }
  t.approach = null
  t.cleared = null
  let news = 'Landed'
  if (a.rival)
    news = t.lostSail
      ? 'The Red Kite was lost'
      : a.rival.sold
        ? 'The Red Kite sold first'
        : 'Landed ahead of the Red Kite'
  if (t.letter?.to === s.port) {
    const witness = t.letter.witness,
      pay = t.letter.pay ?? (witness ? 16 : 6)
    t.arrival.letterPay = pay
    t.night = witness ? 'witness' : 'letter'
    t.letter = null
    t.passenger = null
    s.coins += pay
    t.profit += pay
    news = witness ? 'Kaveri lands with her testimony' : 'Thomas’s letter delivered'
    news += ' · +' + pay
  }
  if (a.expense) t.profit -= a.expense
  if (a.carriage) {
    s.coins += a.carriage
    t.profit += a.carriage
    news += ' · other merchants’ goods landed +' + a.carriage
  }
  earn(s, 15, 'Passage made')
  once(s, 'port-' + s.port, 15, 'New port')
  s.goal = s.arrivalGoal || 'market'
  s.arrivalGoal = null
  g.notice(news)
}
