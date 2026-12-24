import { earn, has, pieceSkill } from './skills.js'
import { freightTerms, validFreight, bindReservation } from './bargains.js'
import { carried, consignments } from './consignments.js'
import { province } from './neighbours.js'
import { allPorts as ports } from './coasts.js'
import { lane } from './seaLanes.js'
import { entries } from './gazetteer.js'
import { goodsForSale, requestFor } from './trade.js'
import { rng, goods, people, inline } from './world.js'
import {
  actors,
  commodities,
  dayOf,
  stoneIds,
  tokens,
  titleOf,
  validReply,
  dealer,
  wantsOf,
} from './factors.js'
import {
  appraise,
  attempt,
  doubtful,
  draw,
  finding,
  flawShare,
  free,
  kinds,
  label,
  mint,
  provenance,
  shown,
  state,
  trials,
  worth,
} from './lots.js'
export { finding }

const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const names = Object.keys(actors),
  original = names.filter((id) => actors[id].port < 3),
  staples = Object.keys(commodities)
const select = (r, list) => list[Math.floor(r() * list.length)]
const sameTown = (id) => names.filter((k) => k !== id && actors[k].port === actors[id].port)
const add = (list, text, max = 6) => {
  list.push(text)
  if (list.length > max) list.shift()
}
const note = (w, text) => add(w.log, { day: w.day, text }, 12)
const stock = (w, key) => (key === 'you' ? null : w.people[key].stock)
const amount = (s, key, token) =>
  stoneIds.includes(token)
    ? Number(s.bourse.stones[token]?.owner === key)
    : (key === 'you' ? s.bag : stock(s.bourse, key))[token] || 0
const money = (s, id) => (id === 'you' ? s.coins : s.bourse.people[id].cash)
// Only someone whose trade is dealing keeps a stock of rare goods and looks
// for more. Anyone else may hold a single piece, as the warehouse keeper at
// Goa does, and will sell it. They buy nothing.
const deals = (id) => dealer(actors[id])
// The next thing a dealer looks for: something their trade uses, and not what
// `skip` rules out unless that is all they use.
const nextWant = (r, id, skip) => {
  const list = wantsOf(actors[id]),
    fresh = list.filter((k) => !skip(k))
  return select(r, fresh.length ? fresh : list)
}
const lay = (p) => {
  p.stock = {}
  p.need = null
}
// Whether there is anything to trade with this person.
export const trades = (s, id) =>
  deals(id) || !!s.bourse.people[id].offer || pieces(s.bourse).some((t) => s.bourse.stones[t].owner === id)
const wallet = (s, id, n) => {
  if (id === 'you') s.coins += n
  else s.bourse.people[id].cash += n
}
export const inventory = (s, id) =>
  Object.fromEntries(tokens.filter((t) => amount(s, id, t) > 0).map((t) => [t, amount(s, id, t)]))
function pass(s, key, n, from, to) {
  if (!n) return
  const w = s.bourse
  if (w.stones[key]) {
    const item = w.stones[key]
    item.owner = to
    add(item.trail, { day: w.day, from, to }, 8)
    if (from === 'you') s.sold[item.kind] = (s.sold[item.kind] || 0) + 1
  } else {
    const a = from === 'you' ? s.bag : stock(w, from)
    const b = to === 'you' ? s.bag : stock(w, to)
    a[key] -= n
    if (!a[key]) delete a[key]
    b[key] = (b[key] || 0) + n
    if (from === 'you') s.sold[key] = (s.sold[key] || 0) + n
  }
}

// Five pieces are in dealers' hands at the start. Each holder has the kind
// their trade would bring them. The traveler's own is a bezoar, the kind the
// sources say is most often tampered with.
// The warehouse keeper at Goa holds a bezoar without knowing drugs, as the
// goldsmith did in the English case of 1603.
const firstKinds = ['pearl', 'bezoar', 'ambergris', 'pearl', 'bezoar', 'bezoar', 'ambergris']
const firstOwners = ['1-0', '1-1', '1-m', '0-m', '2-m', '1-3', '0-2']
const dealerFloor = {
  bezoar: 4,
  pearl: 8,
  ambergris: 4,
  camphor: 6,
  musk: 4,
  dragonsblood: 6,
  saffron: 4,
  benzoin: 6,
}
// The shared generator's first draws barely differ between neighbouring
// seeds, so each piece starts from a scrambled one.
function mix(a, b) {
  let x = (a ^ Math.imul(b, 0x9e3779b1)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}
const spare = stoneIds.slice(firstKinds.length)
const pieces = (w) => stoneIds.filter((t) => w.stones[t])
function piece(seed, id, owner) {
  const j = stoneIds.indexOf(id)
  const kind = owner === 'you' ? 'bezoar' : firstKinds[j]
  const r = rng(mix(seed, j + 1))
  return stocked(r, mint(r, { id, owner, kind, floor: dealerFloor[kind] }))
}
// A practised dealer has already steeped the sound stones. The untried ones
// on an apothecary's shelf are mostly those that would not stand it.
function stocked(r, lot) {
  const a = actors[lot.owner]
  if (a && doubtful(lot) && lot.flaw === 'none' && versed(a, lot.kind) && r() < 0.8) {
    attempt(lot, 'steep')
    lot.found.push('steep')
  }
  return lot
}
// An apothecary knows drugs and a jeweller knows pearls, whatever they stock.
export const versed = (a, kind) =>
  a.goods === kind ||
  (kind === 'pearl' ? /jewel|goldsmith/i.test(a.craft) : /apothecar|dispens/i.test(a.craft))
function observe(item, id, key) {
  const known = (item.witnesses[id] ??= [])
  if (!known.includes(key)) known.push(key)
}
// Whoever is present watches the trial. Water and the hot iron change the
// piece for good, so only its owner may use them.
export function inspect(s, id, token, trial) {
  const item = s.bourse.stones[token]
  if (!item || !trials[trial] || !['you', id].includes(item.owner)) return false
  if (trials[trial].own && item.owner !== 'you') return false
  if (!attempt(item, trial, has(s, 'iron'))) return false
  earn(s, 4, 'Tested a piece')
  if (!item.found.includes(trial)) item.found.push(trial)
  observe(item, id, trial)
  return true
}
// A find heavy enough to be kept apart waits here until the ledger is open.
export function strike(s, kind, place) {
  if (!kinds[kind]) return null
  s.strikes = (s.strikes || 0) + 1
  const r = rng(mix(s.seed, 97 + s.strikes))
  const weight = draw(r, kind)
  if (weight < kinds[kind].keep) return null
  const lot = mint(r, { owner: 'you', kind, own: true, weight, place, by: 'your own find' })
  ;(s.kept ??= []).push(lot)
  if (s.bourse) shelve(s)
  return lot
}
// Award a guaranteed rare specimen directly (e.g. from a cave vault or wild island cache).
export function claimPiece(s, kind, place) {
  if (!kinds[kind]) return null
  s.strikes = (s.strikes || 0) + 1
  const r = rng(mix(s.seed, 211 + s.strikes))
  const weight = draw(r, kind, kinds[kind].keep)
  const lot = mint(r, { owner: 'you', kind, own: true, weight, place, by: 'your own find' })
  ;(s.kept ??= []).push(lot)
  if (s.bourse) shelve(s)
  return lot
}
// When every place is taken, the piece longest in another's hands drops out
// of the story. The traveler's own are never displaced.
function shelve(s) {
  const w = s.bourse
  while (s.kept?.length) {
    const id =
      spare.find((k) => !w.stones[k]) ??
      spare
        .filter((k) => w.stones[k].owner !== 'you' && !w.stones[k].sale)
        .sort((a, b) => (w.stones[a].trail.at(-1)?.day ?? 0) - (w.stones[b].trail.at(-1)?.day ?? 0))[0]
    if (!id) break
    w.stones[id] = { ...s.kept.shift(), id }
  }
}
export function exchange(s) {
  if (!s.bourse) {
    const r = rng(s.seed ^ 1679),
      people = {},
      stones = {}
    for (const id of original) {
      const a = actors[id],
        stock = { [a.goods]: 1 + Math.floor(r() * 3) }
      // Something of their trade is always left to look for.
      if (r() < 0.61) {
        const second = select(r, wantsOf(a))
        if (!stock[second] && wantsOf(a).some((k) => k !== second && !stock[k])) stock[second] = 1
      }
      const need = nextWant(r, id, (k) => stock[k])
      const local = select(r, sameTown(id)),
        remote = select(
          r,
          original.filter((k) => actors[k].port !== a.port),
        )
      people[id] = {
        cash: 65 + Math.floor(r() * 210),
        stock,
        trust: 0,
        need,
        pressure: select(r, [
          'a creditor waiting on the quay',
          'a delayed consignment',
          'a relative seeking work',
          'a customer who pays late',
          'a patron demanding discretion',
          'a costly dispute over a short weight',
        ]),
        style: select(r, [
          'dry and exact',
          'curious and talkative',
          'guarded about money',
          'blunt with strangers',
          'slow to take offence',
        ]),
        deadline: dayOf(s) + 2 + Math.floor(r() * 9),
        links: [local, remote],
        heard: [],
        history: [],
        memory: '',
        offer: null,
      }
      if (!deals(id)) lay(people[id])
    }
    const owners = [...firstOwners]
    owners[Math.floor(r() * 3)] = 'you'
    owners.forEach((owner, j) => {
      stones[stoneIds[j]] = piece(s.seed, stoneIds[j], owner)
    })
    s.bourse = { day: dayOf(s), people, stones, mail: [], log: [], turn: 0 }
  }
  const w = s.bourse
  // Saves made before pieces had a kind are given new pieces. Owners and trails are kept.
  for (const [k, old] of Object.entries(w.stones))
    if (!old.kind) w.stones[k] = { ...piece(s.seed, k, old.owner), trail: old.trail ?? [] }
  shelve(s)
  if (!w.people['11-9']) {
    // Extend a running ledger without rerolling the original cases or promises.
    const firstExpansion = !w.people['3-m']
    const r = rng(s.seed ^ 28661)
    for (const id of names) {
      const a = actors[id]
      if (w.people[id]) continue
      const need = nextWant(r, id, (k) => k === a.goods)
      const peer = select(
        r,
        names.filter((k) => actors[k].port !== a.port),
      )
      w.people[id] = {
        cash: Math.floor(80 + 180 * r()),
        stock: { [a.goods]: 1 + Math.floor(r() * 3) },
        need,
        trust: 0,
        deadline: w.day + 5 + Math.floor(9 * r()),
        heard: [],
        history: [],
        memory: '',
        offer: null,
        pressure: select(r, [
          'an overdue shipment',
          'a partner asking for a larger share',
          'a disputed weight',
          'a correspondent who needs credit',
        ]),
        style: select(r, [
          'quiet and precise',
          'good-humoured, easily distracted',
          'suspicious of easy promises',
        ]),
        links: [select(r, sameTown(id)), peer],
      }
      if (!deals(id)) lay(w.people[id])
    }
    // A return address gives the established houses a way to send word east and west.
    if (firstExpansion)
      for (const [j, id] of original.entries()) {
        const partner = 3 + (j % 9)
        if (!w.people[id].history.length && !w.people[id].offer)
          w.people[id].links[1] = partner + '-' + (j < 9 ? 'm' : '0')
      }
  }
  // In a save made when everyone held a stock, those who are not dealers
  // put theirs down once any promise to the player is settled.
  // A dealer who was after something their trade has no use for turns to what it does use.
  for (const [id, p] of Object.entries(w.people)) {
    if (!p.need || p.offer) continue
    if (!deals(id)) lay(p)
    else if (!wantsOf(actors[id]).includes(p.need)) {
      const list = wantsOf(actors[id])
      p.need = list.find((k) => !p.stock[k]) ?? list[0]
    }
  }
  while (w.day < dayOf(s)) settleDay(s)
  return w
}
// A dealer checks whatever is on the counter, so knows what the free trials
// show, and can read water and iron off the stone. A practised hand adds an
// unaided opinion on goods they know.
function evidence(item, id) {
  const seen = [...free(item.kind), ...['steep', 'iron'].filter((k) => item.found.includes(k))]
  if (versed(actors[id], item.kind)) seen.push('eye')
  return seen
}
// A piece is worth what its holder or buyer believes of it. A buyer's doubt
// about an untried stone narrows with trust in the traveler offering it.
// as 'claim': what the piece is taken for by the traveler, who has checked
// only what is in its record. as 'warranted': with the seller's purse behind it.
export function valuation(s, id, t, as) {
  const w = s.bourse,
    p = w.people[id],
    item = w.stones[t]
  const base = !item
    ? (goods[t]?.price ?? 89)
    : as === 'claim'
      ? appraise(item, item.found)
      : appraise(item, free(item.kind), {
          expert: versed(actors[id], item.kind),
          trust: item.owner === 'you' ? p.trust : 0,
          warranted: as === 'warranted',
        })
  const wanted = p.need === (item?.kind ?? t)
  const demand = wanted ? (p.deadline - w.day <= 2 ? 1.56 : 1.29) : 1
  const buzz = p.heard.filter((h) => h.subject === t && w.day - h.day < 9).reduce((v, q) => v + q.opinion, 0)
  const mine = item?.owner === 'you' && as !== 'claim' ? pieceSkill(s, item.found.length > 0) : 1
  const scarcity = amount(s, id, t) > 1 ? 0.89 : 1
  return Math.max(item ? 1 : 0, Math.round(base * demand * scarcity * (1 + clamp(buzz, -2, 2) * 0.14) * mine))
}
// Let the buyer beware. A seller asks for what the piece is taken for, and it
// is taken at the seller's word until the traveler checks. A seller who knows
// it is better than it looks asks more. To someone they trust they name what
// they believe it is worth.
function asking(s, id, t) {
  const w = s.bourse,
    item = w.stones[t],
    own = valuation(s, id, t)
  if (!item || item.owner !== id || w.people[id].trust >= 2) return own
  return Math.max(own, valuation(s, id, t, 'claim'))
}
// A dealer takes a warranty only on a stone that passes the free trials, and
// only from someone whose word has not yet failed them.
const bondable = (s, id, t) => {
  const item = s.bourse.stones[t]
  return (
    !!item &&
    item.owner === 'you' &&
    doubtful(item) &&
    item.flaw !== 'paste' &&
    s.bourse.people[id].trust >= 0
  )
}
function available(s, id, offer) {
  return (
    money(s, id) >= Math.max(0, offer.pay) &&
    (!offer.giveCount || amount(s, id, offer.give) >= offer.giveCount)
  )
}
function tell(w, id, recipient, report) {
  const a = actors[recipient].port,
    b = actors[id].port
  const lag = a === b ? 0 : a < 3 && b < 3 ? 4 : Math.max(4, Math.ceil(lane(a, b).miles / 110))
  w.mail.push({ ...report, recipient, from: id, day: w.day + lag })
  deliverNews(w)
  return lag
}
function reputation(w, id, o, kept) {
  const p = w.people[id]
  const subject = o.take === 'none' ? o.give : o.take
  const report = {
    subject,
    opinion: 0,
    reputation: kept ? 1 : -1,
    claim:
      'The traveler ' +
      (kept ? 'kept' : 'broke') +
      ' a pledge for ' +
      titleOf(subject, w) +
      ' due on day ' +
      o.due +
      '.',
  }
  // Prefer the contact currently looking for the goods.
  const receiver = p.links.find((k) => w.people[k].need === subject) ?? p.links[0]
  tell(w, id, receiver, report)
  note(
    w,
    actors[id].name + ' told ' + actors[receiver].name + ' of your ' + (kept ? 'delivery.' : 'broken word.'),
  )
}
function deliverNews(w) {
  w.mail = w.mail.filter((m) => {
    if (m.day > w.day) return true
    const listener = w.people[m.recipient]
    if (m.reputation) listener.trust = clamp(listener.trust + m.reputation, -4, 4)
    // Repeating the same claim to one buyer cannot compound its effect.
    else
      listener.heard = listener.heard.filter(
        (q) => q.reputation || q.from !== m.from || q.subject !== m.subject,
      )
    add(listener.heard, m, 5)
    return false
  })
}
function settleDay(s) {
  const w = s.bourse
  w.day++
  const r = rng(s.seed + Math.imul(w.day, 52391))
  deliverNews(w)
  for (const [id, p] of Object.entries(w.people)) {
    if (p.offer && p.offer.due < w.day) {
      if (p.offer.signed) {
        p.trust = clamp(p.trust - 2, -4, 4)
        add(p.history, { event: 'The player failed to deliver ' + terms(p.offer, w) })
        reputation(w, id, p.offer, false)
        note(w, 'Missed delivery to ' + actors[id].name + '.')
      }
      p.offer = null
    }
    if (!p.need) continue
    if (w.day >= p.deadline) {
      const reserved = p.offer?.give === p.need ? p.offer.giveCount : 0
      if (p.stock[p.need] > reserved) {
        p.stock[p.need]--
        p.cash += Math.round(goods[p.need].price * 0.64)
      }
      p.need = nextWant(r, id, (k) => k === p.need)
      p.deadline = w.day + 4 + Math.floor(r() * 9)
    }
    if (r() < 0.19) {
      const t = actors[id].goods
      p.stock[t] = Math.min(4, (p.stock[t] || 0) + 1)
    }
    // A holding promise commits both goods and cash. The other shops can trade
    // without the player, even moving a specimen they previously handled.
    if (p.offer || r() > 0.49) continue
    const seller = select(r, sameTown(id)),
      q = w.people[seller]
    const want = p.need
    const candidates = pieces(w).filter((t) => w.stones[t].owner === seller && !w.stones[t].warrant)
    const t = q.stock[want] ? want : select(r, candidates)
    if (!t || q.offer || amount(s, id, t) > 1) continue
    const ask = valuation(s, seller, t),
      bid = valuation(s, id, t)
    const price = Math.round((ask + bid) / 2)
    if (bid < ask + 4 || price > p.cash) continue
    pass(s, t, 1, seller, id)
    p.cash -= price
    q.cash += price
    const event =
      actors[id].name + ' bought ' + titleOf(t, w) + ' from ' + actors[seller].name + ' for ' + price + '.'
    add(p.history, { event })
    add(q.history, { event })
    if (w.stones[t]?.trail.some((a) => a.from === 'you')) note(w, event)
  }
  // Sooner or later a holder steeps an untried bezoar, and soonest one that
  // came with a warranty. A stone sold as it was stays sold. The buyer took
  // the risk and only thinks the less of the seller. A warranted stone that
  // sheds its coats comes back, and the price with it.
  for (const t of pieces(w)) {
    const item = w.stones[t],
      holder = item.owner
    if (!w.people[holder] || item.sale || !doubtful(item) || item.flaw === 'paste') continue
    const bond = item.warrant?.to === holder ? item.warrant : null
    if (r() > (bond ? 0.6 : 0.14)) continue
    const sound = item.flaw === 'none',
      what = label(item).toLowerCase()
    attempt(item, 'steep')
    if (!item.found.includes('steep')) item.found.push('steep')
    delete item.warrant
    const sale = item.trail.at(-1)
    if (sale?.from !== 'you' || sale.to !== holder || (sound && !bond)) continue
    const p = w.people[holder],
      name = actors[holder].name
    let text
    if (sound) {
      p.trust = clamp(p.trust + 1, -4, 4)
      text = name + ' steeped the ' + what + ' you warranted. It stood the water.'
    } else if (!bond) {
      p.trust = clamp(p.trust - 1, -4, 4)
      text = name + ' steeped the ' + what + ' you sold as it was. ' + finding(item, 'steep')
    } else {
      const paid = Math.min(s.coins, bond.pay)
      s.coins -= paid
      p.cash += paid
      item.owner = 'you'
      add(item.trail, { day: w.day, from: holder, to: 'you' }, 8)
      s.sold[item.kind] = Math.max(0, (s.sold[item.kind] || 0) - 1)
      p.trust = paid < bond.pay ? -4 : clamp(p.trust - 2, -4, 4)
      text =
        name +
        ' steeped the ' +
        what +
        ' you warranted. ' +
        finding(item, 'steep') +
        ' ' +
        name +
        ' sent it back and took ' +
        paid +
        ' silver' +
        (paid < bond.pay ? ' of the ' + bond.pay + ' owed.' : '.')
      tell(w, holder, p.links[0], {
        subject: t,
        opinion: -1,
        reputation: -1,
        claim: 'The traveler warranted a stone that did not stand the water.',
      })
    }
    add(p.history, { event: text })
    note(w, text)
    ;(w.tidings ??= []).push(text)
  }
  // A lump that went to paste in the water lies on the counter for a day,
  // so its owner can see what the water left, and is then thrown out.
  for (const t of pieces(w)) {
    const item = w.stones[t]
    if (item.weight || item.sale) continue
    if (item.lump) delete w.stones[t]
    else item.lump = true
  }
  arrivals(s, r)
  proceeds(s)
}
// A shop cannot pay for a great piece. It sends the piece to a buyer who can
// and keeps a share. Orta's large bezoar was sold in Portugal by an agent who
// worked hard to sell it well. The far buyer has the piece tried before
// paying, so it sells for what it is, whatever was shown at the counter.
// The share and the wait are the game's own.
const share = 0.15,
  wait = 6
export function errand(s, id, t) {
  const w = s.bourse,
    item = w.stones[t]
  if (!deals(id) || !item || item.owner !== 'you' || !item.weight || quote(s, id, t)) return null
  return { pay: Math.round(worth({ ...item, weight: shown(item) }) * (1 - share)), due: w.day + wait }
}
export function send(s, id, t) {
  const q = errand(s, id, t)
  if (!q) return false
  const w = s.bourse,
    item = w.stones[t],
    name = actors[id].name,
    what = label(item).toLowerCase()
  item.owner = 'abroad'
  item.sale = { by: id, due: q.due }
  add(item.trail, { day: w.day, from: 'you', to: id }, 8)
  add(w.people[id].history, {
    event: 'Player gave ' + name + ' a ' + what + ' to sell for a share. Due day ' + q.due + '.',
  })
  note(w, name + ' took your ' + what + ' to sell · answer by day ' + q.due)
  return true
}
function proceeds(s) {
  const w = s.bourse
  for (const t of pieces(w)) {
    const item = w.stones[t]
    if (!item.sale || w.day < item.sale.due) continue
    const agent = w.people[item.sale.by],
      name = actors[item.sale.by].name,
      what = label(item).toLowerCase(),
      sound = item.flaw === 'none',
      trial =
        {
          bezoar: 'steep',
          ambergris: 'pin',
          camphor: 'float',
          musk: 'pin',
          dragonsblood: 'fracture',
          saffron: 'stain',
          benzoin: 'fracture',
        }[item.kind] ?? 'light'
    if (item.kind === 'bezoar') attempt(item, 'steep')
    const pay = Math.round(worth(item) * flawShare(item) * (1 - share))
    s.coins += pay
    s.sold[item.kind] = (s.sold[item.kind] || 0) + 1
    agent.trust = clamp(agent.trust + (sound ? 1 : -2), -4, 4)
    const text =
      name +
      '’s buyer ' +
      (sound ? 'took your ' + what : 'had your ' + what + ' tried. ' + finding(item, trial)) +
      ' · ' +
      (pay ? pay + ' silver paid to you' : 'nothing paid')
    add(agent.history, { event: text })
    note(w, text)
    ;(w.tidings ??= []).push(text)
    delete w.stones[t]
  }
}
// Stock turns over. Now and then a dealer takes in a new piece, and the one
// longest on another's shelf has gone to a buyer passing through. How often
// is the game's own.
function arrivals(s, r) {
  const w = s.bourse
  if (r() > 0.22) return
  const owner = select(r, Object.keys(w.people)),
    a = actors[owner]
  const kind = kinds[a.goods] && r() < 0.6 ? a.goods : select(r, Object.keys(kinds))
  const held = (k) =>
    Object.values(w.people).some((p) => p.offer && (p.offer.take === k || p.offer.give === k))
  const stale = (k) => w.stones[k].trail.at(-1)?.day ?? w.stones[k].since ?? 0
  const id =
    spare.find((k) => !w.stones[k]) ??
    stoneIds.find((k) => !w.stones[k]) ??
    stoneIds
      .filter((k) => w.people[w.stones[k].owner] && !w.stones[k].warrant && !w.stones[k].sale && !held(k))
      .sort((x, y) => stale(x) - stale(y))[0]
  if (!id) return
  // Talk about the piece that stood here before does not pass to the new one.
  for (const p of Object.values(w.people)) p.heard = p.heard.filter((h) => h.subject !== id)
  w.mail = w.mail.filter((m) => m.subject !== id)
  w.stones[id] = { ...stocked(r, mint(r, { id, owner, kind, floor: dealerFloor[kind] })), since: w.day }
  if (a.port === s.port) note(w, a.name + ' has taken in a ' + label(w.stones[id]).toLowerCase() + '.')
}
export function terms(o, w) {
  const side = (t, n, c) =>
    [n ? n + ' × ' + titleOf(t, w) : '', c > 0 ? c + ' silver' : ''].filter(Boolean).join(' + ')
  return (
    'You give ' +
    side(o.take, o.takeCount, -o.pay) +
    (o.warrant ? ', warranted sound' : '') +
    ' · You receive ' +
    side(o.give, o.giveCount, o.pay)
  )
}
export function fair(s, id, o) {
  if (!o || !available(s, id, o)) return false
  // Nobody deals in what the water left of a stone that was paste throughout.
  if ([o.take, o.give].some((t) => s.bourse.stones[t] && !s.bourse.stones[t].weight)) return false
  // Someone who is not a dealer buys nothing, and sells only a piece they hold.
  if (!deals(id) && (o.takeCount || s.bourse.stones[o.give]?.owner !== id)) return false
  const receive = o.takeCount ? valuation(s, id, o.take, o.warrant && 'warranted') * o.takeCount : 0
  const cost = o.giveCount ? valuation(s, id, o.give) * o.giveCount : 0
  const tolerance = 0.32 + s.bourse.people[id].trust * 0.04
  return cost + Math.max(o.pay, 0) <= (receive + Math.max(-o.pay, 0)) * (1 + tolerance) + 2
}
// warrant: the traveler stands behind an untried bezoar. The dealer pays for
// it as proven. If it later sheds its coats in water it comes back, and the
// price with it. Without a warranty a sale is final. An English court said so
// in 1603, of a stone a goldsmith had only affirmed to be a bezoar.
export function quote(s, id, key, buy = false, warrant = false) {
  const a = s.bourse.people[id]
  const owned = !buy && amount(s, 'you', key) > 0
  if (warrant && !(owned && bondable(s, id, key))) return null
  const base = owned ? valuation(s, id, key, warrant && 'warranted') : asking(s, id, key)
  const pay = owned ? Math.round(base * (0.78 + 0.04 * a.trust)) : -Math.round(base * (1.17 - 0.03 * a.trust))
  const o = {
    take: owned ? key : 'none',
    give: owned ? 'none' : key,
    takeCount: +owned,
    giveCount: +!owned,
    pay,
    days: 0,
    ...(warrant && { warrant: true }),
  }
  return fair(s, id, o) ? o : null
}
// What a single piece comes to across this counter: the price asked if it is
// theirs, what they would pay if it is the traveler's, and otherwise what a
// piece like it fetches by what has been tried. bond: their price with the
// traveler's warranty behind it.
export function reckon(s, id, t) {
  const item = s.bourse.stones[t]
  if (!item?.weight) return null
  const mine = item.owner === 'you',
    open = !s.bourse.people[id].offer?.signed
  const q = open && quote(s, id, t, !mine)
  if (!q) return { deal: '', pay: Math.round(appraise(item, item.found)) }
  const bond = mine && quote(s, id, t, false, true)
  return { deal: mine ? 'sell' : 'buy', pay: Math.abs(q.pay), ...(bond && { bond: bond.pay }) }
}
export function ready(s, o) {
  return !!o && s.coins >= Math.max(0, -o.pay) && (!o.takeCount || amount(s, 'you', o.take) >= o.takeCount)
}
export function conclude(s, id, action) {
  const w = exchange(s),
    p = w.people[id],
    o = p.offer
  if (!o) return false
  if (action === 'decline') {
    add(p.history, { event: (o.signed ? 'Player broke a pledge. ' : 'Player declined. ') + terms(o, w) })
    if (o.signed) {
      p.trust = clamp(p.trust - 1, -4, 4)
      reputation(w, id, o, false)
    }
    p.offer = null
    return true
  }
  if (action === 'promise' && o.days > 0 && !o.signed) {
    o.signed = true
    note(w, actors[id].name + ' · due day ' + o.due + ' · ' + terms(o, w))
    add(p.history, { event: 'Player pledged delivery by day ' + o.due + '. ' + terms(o, w) })
    return true
  }
  if (action !== 'settle' || !ready(s, o) || !available(s, id, o)) return false
  pass(s, o.take, o.takeCount, 'you', id)
  pass(s, o.give, o.giveCount, id, 'you')
  if (w.stones[o.take]) {
    if (o.warrant) w.stones[o.take].warrant = { to: id, pay: o.pay }
    else delete w.stones[o.take].warrant
  }
  wallet(s, id, -o.pay)
  wallet(s, 'you', o.pay)
  if (o.signed) reputation(w, id, o, true)
  if (o.signed || p.lastTrade !== w.day) p.trust = clamp(p.trust + 1, -4, 4)
  p.lastTrade = w.day
  add(p.history, { event: 'Settled in full. ' + terms(o, w) })
  note(w, actors[id].name + ' · ' + terms(o, w))
  p.offer = null
  return true
}

// Reports follow visible demand and receipts. A change in stock can change
// who has the most urgent shortage even on the same day.
export function localLead(s, i) {
  const day = dayOf(s)
  const r = rng((s.seed + i * 883 + Math.floor(day / 2) * 911) >>> 0)
  const w = exchange(s)
  // Word goes round about the port's dealers: its merchant and whoever else trades in rare goods.
  const options = names
    .filter((k) => actors[k].port === i && dealer(actors[k]))
    .map((k) => {
      const a = actors[k]
      const p = w.people[k]
      const own = amount(s, 'you', p.need) > 0
      const urgency = Math.max(0, 8 - (p.deadline - day))
      const weight = urgency + (own ? 4 : 0) + (p.stock[p.need] ? 0 : 2) + r() * 4
      return { a, p, weight }
    })
  const { a, p } = options.sort((a, b) => b.weight - a.weight)[0]
  const text =
    a.name +
    ', ' +
    a.craft +
    ', is looking for ' +
    inline(titleOf(p.need)) +
    ' and wants it by day ' +
    p.deadline +
    '.'
  return { a, text }
}
// Keep dialogue referrals tied to streets and trusted character IDs. Model
// text is never used as markup, a command or a destination.
export function mentioned(s, person, reply) {
  if (!reply) return []
  const current = actors[person]
  const peers = s.bourse.people[person].links
  const words = reply
    .toLocaleLowerCase()
    .split(/[^\p{L}\p{M}]+/u)
    .join(' ')
  return [...new Set([...sameTown(person), ...peers])]
    .map((k) => actors[k])
    .filter(
      (a) =>
        a &&
        a !== current &&
        (' ' + words + ' ').includes(' ' + a.name.toLocaleLowerCase().replace(/[^\p{L}\p{M}]+/gu, ' ') + ' '),
    )
    .slice(0, 2)
}
// Only share what this speaker can know about this meeting.
export function brief(s, id, focus) {
  const w = exchange(s),
    a = actors[id],
    p = w.people[id]
  const yours = inventory(s, 'you'),
    theirs = inventory(s, id)
  const seen = pieces(w).filter((t) => yours[t] || theirs[t])
  const items = seen.map((key) => {
    const item = w.stones[key]
    const clues = Object.fromEntries(evidence(item, id).map((k) => [k, finding(item, k)]))
    return {
      key,
      name: label(item),
      origin: provenance(item),
      condition: state(item),
      clues,
      owner: item.owner === 'you' ? 'player' : 'speaker',
      dealings: item.trail
        .filter((e) => e.from === id || e.to === id)
        .slice(-2)
        .map((e) => ({
          day: e.day,
          from: actors[e.from]?.name ?? 'player',
          to: actors[e.to]?.name ?? 'player',
        })),
    }
  })
  const order = requestFor(s, a.port)
  const context = {
    freightTerms: freightTerms(s, id),
    freightInterest:
      order?.buyer === a.name
        ? { cargo: order.item, source: order.source, sampleSeen: order.signed, premiumAtQuay: order.bonus }
        : undefined,
    person: id,
    traveler: people[s.id].name,
    background: people[s.id].story,
    port: ports[a.port].name,
    district:
      entries[a.port].note +
      ' Landing specialty: ' +
      consignments[a.port].name +
      '. ' +
      (carried(s) ? 'On the player’s deck: ' + carried(s).name + '. ' : '') +
      'The port’s merchant sells it, plain or sealed for a correspondent.',
    surroundings:
      a.port >= 3
        ? {
            inland: province(a.port).name + ' · ' + province(a.port).note,
            circumstances: a.line,
            workshop: a.detail,
            inspected: a.object && s.notes.includes(id) ? a.object : undefined,
            publicNews: localLead(s, a.port).text,
          }
        : undefined,
    day: w.day,
    focus: seen.includes(focus) ? focus : null,
    cash: p.cash,
    stock: theirs,
    playerSilver: s.coins,
    playerStock: yours,
    items,
    trust: p.trust,
    need: p.need,
    needBy: p.need ? p.deadline : undefined,
    pressure: p.pressure,
    style: p.style,
    values: Object.fromEntries(
      (deals(id) ? [...staples, ...seen] : seen.filter((k) => theirs[k])).map((k) => [k, asking(s, id, k)]),
    ),
    hearsay: p.heard
      .slice(-3)
      .map((m) => ({ from: actors[m.from].name, subject: m.subject, claim: m.claim, day: m.day })),
    neighbors: sameTown(id).map(
      (k) => actors[k].name + ' · ' + actors[k].craft + (a.port >= 3 ? ' at ' + actors[k].place : ''),
    ),
    correspondents: p.links.map((k) => ({
      id: k,
      name: actors[k].name,
      port: ports[actors[k].port].name,
      craft: actors[k].craft,
    })),
    privateMemory: p.memory,
    history: p.history.slice(-4),
    terms: p.offer,
    localTrade: {
      cargo: s.ship.trade.lots.map((l) => goodsForSale[l.key][0]),
      arrivals: s.ship.trade.legs,
      sales: Object.keys(s.sold),
      shipLosses: s.ship.losses,
    },
  }
  // Bound multi-byte text by encoded size, keeping the newest turns.
  const encoder = new TextEncoder()
  while (context.history.length && encoder.encode(JSON.stringify(context)).length > 7700)
    context.history.shift()
  return context
}
export function receive(s, id, focus, line, r) {
  const w = exchange(s),
    p = w.people[id]
  if (!validReply(r) || !p || (r.freight && !validFreight(s, id, r.freight))) return false
  r = bindReservation(s, r)
  // A reply cannot make a dealer of someone who is not one.
  if (r.offer && !deals(id) && !fair(s, id, r.offer)) r = { ...r, offer: null }
  const item = w.stones[focus]
  if (r.offer) {
    const { take, days } = r.offer
    if ((!days && !ready(s, r.offer)) || (stoneIds.includes(take) && w.stones[take]?.owner !== 'you'))
      return false
  }
  const news = r.dispatch
  if (
    news &&
    (!p.links.includes(news.recipient) ||
      w.mail.length >= 64 ||
      (!commodities[news.subject] && ![id, 'you'].includes(w.stones[news.subject]?.owner)))
  )
    return false
  if (r.offer && (!fair(s, id, r.offer) || p.offer?.signed)) return false
  if (
    r.appraisal !== 'none' &&
    (!item || ![id, 'you'].includes(item.owner) || !evidence(item, id).includes(r.appraisal))
  )
    return false
  w.turn++
  p.trust = clamp(p.trust + r.trust, -4, 4)
  p.memory = r.memory
  p.shipment = r.freight ? { ...r.freight, day: w.day, to: s.destination ?? null } : null
  if (r.appraisal !== 'none') {
    if (!item.found.includes(r.appraisal)) item.found.push(r.appraisal)
    observe(item, id, r.appraisal)
  }
  if (r.offer) p.offer = { ...r.offer, due: w.day + r.offer.days, signed: false }
  if (news) {
    const lag = tell(w, id, news.recipient, news)
    note(
      w,
      actors[id].name +
        ' sent word to ' +
        actors[news.recipient].name +
        ' about ' +
        titleOf(news.subject, w) +
        (lag ? ' · due day ' + (w.day + lag) : '') +
        '.',
    )
  }
  add(p.history, {
    player: line,
    reply: r.speech,
    day: w.day,
    ...(r.offer ? { proposed: terms(r.offer, w) } : {}),
  })
  return true
}
