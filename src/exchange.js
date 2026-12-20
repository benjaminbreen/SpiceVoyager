import { freightTerms, validFreight, bindReservation } from './bargains.js'
import { carried, consignments } from './consignments.js'
import { province } from './neighbours.js'
import { allPorts as ports } from './coasts.js'
import { lane } from './seaLanes.js'
import { entries } from './gazetteer.js'
import { goodsForSale, requestFor } from './trade.js'
import { rng, goods, people } from './world.js'
import { actors, commodities, dayOf, stoneIds, tokens, titleOf, validReply } from './factors.js'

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
    ? Number(s.bourse.stones[token].owner === key)
    : (key === 'you' ? s.bag : stock(s.bourse, key))[token] || 0
const money = (s, id) => (id === 'you' ? s.coins : s.bourse.people[id].cash)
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
  } else {
    const a = from === 'you' ? s.bag : stock(w, from)
    const b = to === 'you' ? s.bag : stock(w, to)
    a[key] -= n
    if (!a[key]) delete a[key]
    b[key] = (b[key] || 0) + n
    if (from === 'you') s.sold[key] = (s.sold[key] || 0) + n
  }
}

function specimen(r, id, owner) {
  // A costly genuine case can surround a cheap paste. No universal true/false flag.
  const recipe = select(r, ['compound', 'compound', 'paste', 'natural'])
  const maker =
    recipe === 'compound'
      ? select(r, ['College', 'Private shop'])
      : recipe === 'natural'
        ? 'Inland trader'
        : 'Private shop'
  const style = select(r, ['vine', 'star', 'shell', 'rose'])
  const origin = select(r, [
    'a ship from Surat',
    'a Goan household sale',
    'a packet landed at Mannar',
    'a dealer upriver',
  ])
  const slip = select(r, ['College', 'Private shop', 'Inland trader', maker])
  const metal = select(r, ['silver', 'silver', 'gilt brass', 'copper'])
  const weight = { compound: 27, paste: 18, natural: 32 }[recipe] + Math.floor(r() * 11)
  return {
    id,
    owner,
    style,
    metal,
    weight,
    recipe,
    maker,
    slip,
    origin,
    reworked: r() < 0.4,
    cut: false,
    found: [],
    witnesses: {},
    trail: [],
  }
}
export function finding(item, test) {
  if (test === 'case')
    return (
      item.metal +
      ' · ' +
      item.style +
      ' motif · ' +
      (item.reworked ? 'a second set of hinge holes' : 'hinge and lid wear together')
    )
  if (test === 'weight') return item.weight + ' grains on the shop balance, case removed'
  if (test === 'paper')
    return 'The ticket says “' + item.slip + '”. The wrapper bears a mark from ' + item.origin + '.'
  if (test === 'surface')
    return (
      {
        compound: 'A faint resinous scent on the wrapping',
        paste: 'Pale dust caught in the lining',
        natural: 'A smooth, uneven surface under the lid',
      }[item.recipe] + '.'
    )
  if (test === 'core')
    return (
      {
        compound: 'Small pale grains in a dark, fragrant binder',
        paste: 'Chalky paste with a thin dark crust',
        natural: 'Irregular concentric layers around a hard centre',
      }[item.recipe] + '.'
    )
}
function observe(item, id, key) {
  const known = (item.witnesses[id] ??= [])
  if (!known.includes(key)) known.push(key)
}
export function inspect(s, id, token, test) {
  const item = s.bourse.stones[token]
  if (!item || !['case', 'paper', 'weight', 'core'].includes(test) || !['you', id].includes(item.owner))
    return false
  if (test === 'core') {
    if (item.owner !== 'you' || item.cut) return false
    item.cut = true
  }
  if (!item.found.includes(test)) item.found.push(test)
  observe(item, id, test)
  return true
}
export function exchange(s) {
  if (!s.bourse) {
    const r = rng(s.seed ^ 1679),
      people = {},
      stones = {}
    for (const id of original) {
      const a = actors[id],
        stock = { [a.goods]: 1 + Math.floor(r() * 3) }
      if (r() < 0.61) stock[select(r, staples)] = 1
      const need = select(
        r,
        staples.filter((t) => !stock[t]),
      )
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
    }
    const owners = ['1-0', '1-1', '1-m', '0-m', '2-m']
    if (s.botica || s.openVoyage) owners[Math.floor(r() * 3)] = 'you'
    stoneIds.forEach((k, j) => {
      stones[k] = specimen(r, k, owners[j])
    })
    s.bourse = { day: dayOf(s), people, stones, mail: [], log: [], turn: 0 }
  }
  const w = s.bourse
  if ((s.network || s.port >= 3 || s.foreignSea >= 3) && !w.people['11-9']) {
    // Extend a running ledger without rerolling the original cases or promises.
    const firstExpansion = !w.people['3-m']
    const r = rng(s.seed ^ 28661)
    for (const id of names) {
      const a = actors[id]
      if (w.people[id]) continue
      const need = select(
        r,
        staples.filter((k) => k !== a.goods),
      )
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
    }
    // A return address gives the established houses a way to send word east and west.
    if (firstExpansion)
      for (const [j, id] of original.entries()) {
        const partner = 3 + (j % 9)
        if (!w.people[id].history.length && !w.people[id].offer)
          w.people[id].links[1] = partner + '-' + (j < 9 ? 'm' : '0')
      }
  }
  while (w.day < dayOf(s)) settleDay(s)
  return w
}
function evidence(item, id) {
  const seen = new Set(item.witnesses[id] || [])
  if (item.cut) seen.add('core')
  const skill = actors[id].eye
  // A dispenser may infer the composition. Only a cut reveals it unambiguously.
  seen.add(skill === 'core' && !item.cut ? 'surface' : skill)
  return [...seen]
}
export function valuation(s, id, t) {
  const w = s.bourse,
    p = w.people[id],
    item = w.stones[t]
  let base = goods[t]?.price ?? 89
  if (item) {
    const knows = evidence(item, id)
    if (knows.includes('case')) base += item.metal === 'silver' ? 19 : -9
    if (knows.includes('paper') && item.slip === 'College') base += 16
    if (knows.includes('weight') && item.weight < 25) base -= 19
    if (knows.includes('surface')) base += { paste: -12, compound: 6, natural: 10 }[item.recipe]
    if (knows.includes('core')) base += { paste: -56, compound: 16, natural: 51 }[item.recipe]
    if (item.cut) base *= 0.8
  }
  const demand = p.need === t ? (p.deadline - w.day <= 2 ? 1.56 : 1.29) : 1
  const buzz = p.heard.filter((h) => h.subject === t && w.day - h.day < 9).reduce((v, q) => v + q.opinion, 0)
  const scarcity = amount(s, id, t) > 1 ? 0.89 : 1
  return Math.round(base * demand * scarcity * (1 + clamp(buzz, -2, 2) * 0.14))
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
      titleOf(subject) +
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
        add(p.history, { event: 'The player failed to deliver ' + terms(p.offer) })
        reputation(w, id, p.offer, false)
        note(w, 'Missed delivery to ' + actors[id].name + '.')
      }
      p.offer = null
    }
    if (w.day >= p.deadline) {
      const reserved = p.offer?.give === p.need ? p.offer.giveCount : 0
      if (p.stock[p.need] > reserved) {
        p.stock[p.need]--
        p.cash += Math.round(goods[p.need].price * 0.64)
      }
      p.need = select(
        r,
        staples.filter((k) => k !== p.need),
      )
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
    const candidates = stoneIds.filter((t) => w.stones[t].owner === seller)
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
      actors[id].name + ' bought ' + titleOf(t) + ' from ' + actors[seller].name + ' for ' + price + '.'
    add(p.history, { event })
    add(q.history, { event })
    if (w.stones[t]?.trail.some((a) => a.from === 'you')) note(w, event)
  }
}
export function terms(o) {
  const side = (t, n, c) =>
    [n ? n + ' × ' + titleOf(t) : '', c > 0 ? c + ' silver' : ''].filter(Boolean).join(' + ')
  return (
    'You give ' + side(o.take, o.takeCount, -o.pay) + ' · You receive ' + side(o.give, o.giveCount, o.pay)
  )
}
export function fair(s, id, o) {
  if (!o || !available(s, id, o)) return false
  const receive = o.takeCount ? valuation(s, id, o.take) * o.takeCount : 0
  const cost = o.giveCount ? valuation(s, id, o.give) * o.giveCount : 0
  const tolerance = 0.32 + s.bourse.people[id].trust * 0.04
  return cost + Math.max(o.pay, 0) <= (receive + Math.max(-o.pay, 0)) * (1 + tolerance) + 2
}
export function quote(s, id, key, buy = false) {
  const a = s.bourse.people[id],
    base = valuation(s, id, key)
  const owned = !buy && amount(s, 'you', key) > 0
  const pay = owned ? Math.round(base * (0.78 + 0.04 * a.trust)) : -Math.round(base * (1.17 - 0.03 * a.trust))
  const o = {
    take: owned ? key : 'none',
    give: owned ? 'none' : key,
    takeCount: +owned,
    giveCount: +!owned,
    pay,
    days: 0,
  }
  return fair(s, id, o) ? o : null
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
    add(p.history, { event: (o.signed ? 'Player broke a pledge. ' : 'Player declined. ') + terms(o) })
    if (o.signed) {
      p.trust = clamp(p.trust - 1, -4, 4)
      reputation(w, id, o, false)
    }
    p.offer = null
    return true
  }
  if (action === 'promise' && o.days > 0 && !o.signed) {
    o.signed = true
    note(w, actors[id].name + ' · due day ' + o.due + ' · ' + terms(o))
    add(p.history, { event: 'Player pledged delivery by day ' + o.due + '. ' + terms(o) })
    return true
  }
  if (action !== 'settle' || !ready(s, o) || !available(s, id, o)) return false
  pass(s, o.take, o.takeCount, 'you', id)
  pass(s, o.give, o.giveCount, id, 'you')
  wallet(s, id, -o.pay)
  wallet(s, 'you', o.pay)
  if (o.pay > 0) s.earned += o.pay
  if (o.signed) reputation(w, id, o, true)
  if (o.signed || p.lastTrade !== w.day) p.trust = clamp(p.trust + 1, -4, 4)
  p.lastTrade = w.day
  add(p.history, { event: 'Settled in full. ' + terms(o) })
  note(w, actors[id].name + ' · ' + terms(o))
  p.offer = null
  return true
}

// Reports follow visible demand and receipts. A change in stock can change
// who has the most urgent shortage even on the same day.
export function localLead(s, i) {
  const d = province(i)
  const day = dayOf(s)
  const r = rng((s.seed + i * 883 + Math.floor(day / 2) * 911) >>> 0)
  const w = exchange(s)
  const options = d.people.map((a) => {
    const p = w.people[a.key]
    const own = amount(s, 'you', p.need) > 0
    const urgency = Math.max(0, 8 - (p.deadline - day))
    const weight = urgency + (own ? 4 : 0) + (p.stock[p.need] ? 0 : 2) + r() * 4
    return { a, p, weight }
  })
  const { a, p } = options.sort((a, b) => b.weight - a.weight)[0]
  const text =
    a.name + ' at ' + a.place + ' needs ' + titleOf(p.need).toLowerCase() + ' by day ' + p.deadline + '.'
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
  const seen = stoneIds.filter((t) => yours[t] || theirs[t])
  const items = seen.map((key) => {
    const item = w.stones[key]
    const clues = Object.fromEntries(evidence(item, id).map((k) => [k, finding(item, k)]))
    return {
      key,
      clues,
      cut: item.cut,
      owner: item.owner === 'you' ? 'player' : 'speaker',
      motif: item.style,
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
      (s.quay?.job && a.port === s.port ? 'Helping the clerk with ' + s.quay.job.track + ' work. ' : '') +
      'The clerk handles these goods and wages separately.',
    surroundings:
      a.port >= 3
        ? {
            inland: province(a.port).name + ' · ' + province(a.port).note,
            circumstances: a.line,
            workshop: a.detail,
            inspected: a.object && s.notes.includes(id) ? a.object : undefined,
            workTogether: s.jobsHere?.[id],
            consignment: [s.errand?.from, s.errand?.to].includes(id) ? s.errand : undefined,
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
    needBy: p.deadline,
    pressure: p.pressure,
    style: p.style,
    values: Object.fromEntries([...staples, ...seen].map((k) => [k, valuation(s, id, k)])),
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
      fisheryBest: s.bestDive || 0,
      previousWork: s.work[a.port] ?? 0,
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
  const item = w.stones[focus]
  if (r.offer) {
    const { take, days } = r.offer
    if ((!days && !ready(s, r.offer)) || (stoneIds.includes(take) && w.stones[take].owner !== 'you'))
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
        titleOf(news.subject) +
        (lag ? ' · due day ' + (w.day + lag) : '') +
        '.',
    )
  }
  add(p.history, {
    player: line,
    reply: r.speech,
    day: w.day,
    ...(r.offer ? { proposed: terms(r.offer) } : {}),
  })
  return true
}
