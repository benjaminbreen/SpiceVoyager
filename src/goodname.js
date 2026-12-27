// Your standing in a port. It rises once for each kind of dealing in a call:
// a sale, duty paid to the port's officer, freight or a sealed cargo delivered
// to the person it was for, an order kept for a captain, and landing a cargo
// ahead of a rival. The
// crews of that port deal with you by the same standing when you meet them
// at sea. A merchant who knows you will write to a correspondent elsewhere.
import { standing, credit } from './shipping.js'
import { bearsSeal, introductionPorts } from './affiliations.js'
import { person } from './cast.js'
const { max, min, round } = Math

export const ranks = [
  { at: -99, name: 'Watched', gain: 'People turn away, and the watch asks more to let you go.' },
  { at: 0, name: 'A stranger', gain: 'Trade here to become known.' },
  {
    at: 1,
    name: 'Known',
    gain: 'People pass on news of prices. The merchant will write you a letter of introduction.',
  },
  {
    at: 4,
    name: 'Trusted',
    gain: 'A pilot and full stores cost 12 silver, not 18. Buyers bargain for a fourth round.',
  },
  { at: 6, name: 'One of their own', gain: 'The shipwright mends your hull when you land.' },
]
export const nameIn = (s, i) => standing(s, i)
// A correspondent can vouch for you locally. A complaint still counts, and
// changing employers never alters the standing you earned yourself.
export function rankIn(s, i) {
  const n = nameIn(s, i)
  const local = ranks.findLastIndex((r) => n >= r.at)
  if (n < 0) return local
  return max(local, bearsSeal(s, i) ? 3 : introductionPorts(s).includes(i) ? 2 : 0)
}
// A port deals with you by the standing you arrived with, so a price holds for the call.
export function trusted(s, i, level) {
  const r = s.port === i && visit(s)
  return (r ? r.rank : rankIn(s, i)) >= level
}

export function regard(s) {
  return (s.regard ??= { key: '', beat: 0 })
}
// The present call at a port. Leaving for the roadstead and coming back
// continues it. A passage begins another.
export function visit(s) {
  if (!(s.port >= 0)) return null
  const r = regard(s),
    key = s.port + '.' + s.ship.trade.legs
  if (r.key !== key)
    Object.assign(r, {
      key,
      kinds: [],
      news: null,
      rank: rankIn(s, s.port),
      // One favour, one bargain and one rumour in a call.
      called: false,
      dealt: false,
      heard: false,
    })
  r.kinds ??= []
  return r
}
export function vouch(s, kind) {
  const r = visit(s)
  if (!r || r.kinds.includes(kind)) return false
  const before = rankIn(s, s.port)
  r.kinds.push(kind)
  credit(s, s.port, 1)
  r.beat = (r.beat || 0) + 1
  r.news = { kind, rose: rankIn(s, s.port) > before }
  return true
}

// A letter of introduction is written to one named port and is good for the
// first sale there.
export const mayIntroduce = (s, to) =>
  !!visit(s) && to !== s.port && rankIn(s, s.port) >= 2 && !regard(s).letter
export function takeLetter(s, to) {
  if (!mayIntroduce(s, to)) return false
  regard(s).letter = { from: s.port, to }
  return true
}
// Hand the letter over on landing.
export function present(s) {
  const r = visit(s)
  if (!r) return
  const i = s.port,
    news = {}
  if (r.letter && r.letter.to === i) {
    const id = r.letter.recipient
    const recipient = id && s.bourse?.people?.[id]
    if (recipient && person(id)?.port === i) recipient.trust = min(4, recipient.trust + 1)
    r.open = { at: i, from: r.letter.from, key: r.key }
    r.letter = null
    credit(s, i, max(1, 1 - nameIn(s, i)))
    news.from = r.open.from
    r.rank = rankIn(s, i)
  }
  if (trusted(s, i, 4) && s.ship.hull < 100) {
    s.ship.hull = 100
    news.mended = true
  }
  if (news.from != null || news.mended) {
    r.news = { ...news, landed: true }
    r.beat = (r.beat || 0) + 1
  }
}
// A tenth on the first private sale, within the range of a good bargain.
export function letterGain(s, to, gross) {
  const r = s.regard
  if (!r || gross <= 0) return 0
  const here = r.open?.at === to && r.open.key === r.key && s.port === to
  const carried = r.letter?.to === to && s.port !== to
  return here || carried ? max(6, min(30, round(gross * 0.1))) : 0
}
export function spendLetter(s) {
  if (s.regard) s.regard.open = null
}
// Names read inside a sentence.
export const the = (n) => n.replace(/^The /, 'the ')
// Landmarks take an article unless they are named for a saint or a town.
const bare = /^(The |the |your |St |Bom Jesus|Our Lady|Mannar )/
const proper = /^(Viceroys|Sé |College|Oxinden|Santiago|Church|Mosque of|Temple of the Green)/
export const landmark = (n) =>
  bare.test(n) ? the(n) : 'the ' + (proper.test(n) ? n : n[0].toLowerCase() + n.slice(1))
