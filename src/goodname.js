// One rule joins the work ashore. Three different kinds of help in a port earn
// a letter of introduction. The letter opens the next port: a better first
// sale and a name to start from. Every kind also raises your name where you
// did it, and the crews of that port already deal with you by that name at sea.
import { standing, credit } from './shipping.js'
const { max, min, round } = Math

export const kinds = {
  quay: 'Quay work',
  craft: 'Workshop',
  errand: 'Errand',
  trade: 'Sale',
  roof: 'Rooftops',
  sight: 'Landmark',
  stores: 'Stores',
  captain: 'Captain',
  sea: 'Landfall',
  wild: 'Country',
  dive: 'High dive',
}
export const ranks = [
  { at: -99, name: 'Watched', gain: 'People turn away, and the watch asks more to let you go.' },
  { at: 0, name: 'Stranger', gain: 'Help out ashore to make a name.' },
  {
    at: 1,
    name: 'Known',
    gain: 'Workshops take 2 silver off a lot. People call you over with errands and news.',
  },
  {
    at: 4,
    name: 'Trusted',
    gain: 'The quay pays 3 more. A pilot and full stores cost no day. Buyers bargain for a fourth round.',
  },
  { at: 6, name: 'One of their own', gain: 'The shipwright mends your hull when you land.' },
]
export const nameIn = (s, i) => standing(s, i)
export const rankIn = (s, i) => ranks.findLastIndex((r) => nameIn(s, i) >= r.at)
// A port deals with you by the name you arrived with, so a price holds for the call.
export function trusted(s, i, level) {
  if (!s.openVoyage) return false
  const r = s.port === i && visit(s)
  return (r ? r.rank : rankIn(s, i)) >= level
}

export function regard(s) {
  return (s.regard ??= { seen: [], letters: 0, seals: [], key: '', beat: 0 })
}
// The present call at a port. Leaving for the roadstead and coming back
// continues it. A passage begins another.
export function visit(s) {
  if (!s.openVoyage || !(s.port >= 0)) return null
  const r = regard(s),
    key = s.port + '.' + s.ship.trade.legs
  if (r.key !== key)
    Object.assign(r, {
      key,
      seals: [],
      lead: null,
      written: false,
      news: null,
      rank: rankIn(s, s.port),
      // One favour, one bargain, one rumour and one gift in a call.
      called: false,
      dealt: false,
      heard: false,
      gift: false,
    })
  return r
}
export function vouch(s, kind, who = '') {
  const r = visit(s)
  if (!r || r.seals.some((q) => q.kind === kind)) return false
  const before = rankIn(s, s.port)
  r.seals.push({ kind, who })
  credit(s, s.port, 1)
  r.lead = null
  r.beat++
  r.news = { kind, rose: rankIn(s, s.port) > before }
  if (r.seals.length === 3 && !r.written) {
    r.written = r.news.sealed = true
    r.letter = { from: s.port, legs: s.ship.trade.legs }
    r.letters++
  }
  return true
}
// Trouble in the street costs the last seal, until the letter is closed.
export function smudge(s) {
  const r = visit(s)
  if (!r || r.written || !r.seals.length) return false
  const { kind } = r.seals.pop()
  r.lead = null
  r.beat++
  r.news = { kind, lost: true }
  return true
}
// Hand the letter over on landing.
export function present(s) {
  const r = visit(s)
  if (!r) return
  const i = s.port,
    news = {}
  if (r.letter && r.letter.from !== i) {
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
    r.beat++
  }
}
// A tenth on the first private sale, within the range of a good bargain.
export function letterGain(s, to, gross) {
  const r = s.regard
  if (!r || !s.openVoyage || gross <= 0) return 0
  const here = r.open?.at === to && r.open.key === r.key && s.port === to
  const carried = r.letter && r.letter.from !== to && s.port !== to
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
export const letterFrom = (s) => s.regard?.open?.from ?? s.regard?.letter?.from
