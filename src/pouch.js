// What a traveler keeps ready at the belt for a fight. One kind is to hand at a
// time, chosen on the Character page. Each is thrown or eaten, and there are only a
// few of them. They are things a merchant has anyway: a pouch is filled for nothing
// from goods in the hold, or for a few silver ashore.
//
// Read: clay pots of powder with a lit match, thrown by hand. Ten came up from the
// Santo António de Tanna, lost at Mombasa in 1697 (Texas A&M Conservation Research
// Laboratory, report 1). Read only in extracts, page unchecked: soldiers who took
// opium daily and doubled it on the day of battle (Bernier, Travels in the Mogul
// Empire). Unchecked: pepper and silver thrown at robbers, and what betel and dates
// do for a man in a fight.
import { begin } from './specials.js'
import { cue, stance, throwOver, wound } from './combat.js'
import { burst } from './action.js'
import { bearing, dist, wrap } from './world.js'
const { abs, sin, cos, min, max } = Math

export const HANDFUL = 5
const near = (g, range, half) =>
  g.fight.foes.filter(
    (e) =>
      e.hp && e.mode !== 'aloft' && dist(g.s, e) < range && abs(wrap(bearing(g.s, e) - g.s.heading)) < half,
  )

// goods: which wares in the hold will fill it. many: what the pouch holds. cost: what
// that is ashore. tag: the word on the button. move: the pose, in specialPose.js. idle: why it would be wasted now.
export const items = {
  dates: {
    name: 'Dates',
    tag: 'Dates',
    how: 'Eaten',
    does: 'Gives back three health.',
    goods: [16],
    many: 3,
    cost: 2,
    move: 'bite',
    idle: (g) => (g.fight.hp >= g.fight.full ? 'You are not hurt' : ''),
    act(g) {
      const c = g.fight
      c.hp = min(c.full, c.hp + 3)
      cue(c, 'Dates · +3 health')
      g.emit('chime')
    },
  },
  betel: {
    name: 'Betel',
    tag: 'Betel',
    how: 'Chewed',
    does: 'Fills your guard at once, so a special move is ready. For ten seconds it refills twice as fast.',
    goods: [28],
    many: 3,
    cost: 2,
    move: 'bite',
    act(g) {
      const c = g.fight
      c.meter = 1
      c.guardLock = 0
      c.brisk = c.clock + 10
      cue(c, 'Betel · guard full')
      g.emit('chime')
    },
  },
  opium: {
    name: 'Opium',
    tag: 'Opium',
    how: 'Eaten',
    does: 'For twelve seconds no blow stops you, and a heavy one hurts no more than a light one. After that your guard is slow to refill.',
    goods: [44],
    many: 2,
    cost: 6,
    move: 'bite',
    idle: (g) => (g.fight.numb > g.fight.clock ? 'You feel nothing already' : ''),
    act(g) {
      const c = g.fight
      c.numb = c.clock + 12
      cue(c, 'Opium · you feel nothing')
      g.emit('chime')
    },
  },
  pepper: {
    name: 'Pepper',
    tag: 'Pepper',
    how: 'Thrown',
    does: 'Blinds everyone close in front of you for three seconds. They sneeze, and swing at each other.',
    goods: [7, 21],
    many: 3,
    cost: 3,
    move: 'strew',
    act(g) {
      const c = g.fight,
        list = near(g, 4.6, 0.95)
      mark(g, 'pepper')
      g.emit('throw')
      for (const e of list) {
        if (c.clock < (e.wary ?? 0)) {
          cue(c, 'He covers his eyes')
          continue
        }
        e.wary = c.clock + 8
        e.flail = 0.5
        e.hit = 0.7
        e.sneeze = g.s.time
        stance(e, 'blind', 3)
        cue(c, 'Blinded')
      }
    },
  },
  silver: {
    name: 'A handful of silver',
    tag: 'Silver',
    how: 'Thrown',
    does: `Costs ${HANDFUL} silver each time. They stoop to pick it up. Their leader does not.`,
    goods: [],
    move: 'strew',
    act(g) {
      const s = g.s,
        c = g.fight
      mark(g, 'strewn')
      g.emit('silver')
      const list = near(g, 6.5, 1.3).filter((e) => e.type !== 2 && e.mode !== 'blind')
      for (const e of list) stance(e, 'stoop', 2.7)
      cue(c, list.length ? 'They stoop for the silver' : 'He keeps his eyes on you')
    },
  },
  pot: {
    name: 'Powder pots',
    tag: 'Pot',
    how: 'Thrown',
    does: 'A clay pot of powder with a lit match. It bursts, and throws down everyone near it.',
    goods: [],
    many: 2,
    cost: 8,
    move: 'toss',
    act(g, a) {
      const s = g.s,
        e = a.target
      const yaw = e ? bearing(s, e) : s.heading,
        far = e ? min(7, max(2.4, dist(s, e))) : 5
      g.lob = {
        from: { x: s.x + sin(yaw) * 0.5, y: s.y + 1.75, z: s.z - cos(yaw) * 0.5 },
        to: { x: s.x + sin(yaw) * far, z: s.z - cos(yaw) * far },
        t: s.time,
        time: 0.34 + far * 0.045,
        high: 0.9 + far * 0.1,
      }
      g.emit('throw')
    },
  },
}

// ── What is in it ──
// Everyone sets out with a few dates.
export const pouchOf = (s) => (s.pouch ??= { kind: 'dates', have: { dates: items.dates.many } })
export const chosen = (s) => items[pouchOf(s).kind] ?? items.dates
export function count(s, kind = pouchOf(s).kind) {
  if (kind === 'silver') return Math.floor(s.coins / HANDFUL)
  return pouchOf(s).have[kind] ?? 0
}
export function choose(s, kind) {
  if (!Object.hasOwn(items, kind)) return false
  pouchOf(s).kind = kind
  return true
}
const ownLot = (s, kind) =>
  s.ship.trade.lots.find((l) => items[kind].goods.includes(l.key) && !l.hire && !l.share && !l.reserved)
// What filling it takes: nothing from a lot of your own, or a few silver in a port.
export function refill(s, kind) {
  const it = items[kind]
  if (!it.many || count(s, kind) >= it.many) return null
  if (s.wild) return { why: 'Fill it in a port or on board' }
  if (ownLot(s, kind)) return { cost: 0 }
  if (s.port < 0) return { why: 'Sold in every port' }
  const cost = Math.ceil((it.cost * (it.many - count(s, kind))) / it.many)
  return s.coins >= cost ? { cost } : { cost, why: cost - s.coins + ' silver short' }
}
export function fill(s, kind) {
  const r = Object.hasOwn(items, kind) && refill(s, kind)
  if (!r || r.why) return false
  s.coins -= r.cost
  pouchOf(s).have[kind] = items[kind].many
  return true
}

// The words on its button, and what is still working on him.
export const label = (s) => chosen(s).tag + ' ' + count(s)
export const under = (c) =>
  numb(c)
    ? 'Opium ' + Math.ceil(c.numb - c.clock)
    : c.brisk > c.clock
      ? 'Betel ' + Math.ceil(c.brisk - c.clock)
      : ''

// ── Using it ──
export function useItem(g) {
  const c = g.fight,
    s = g.s,
    it = chosen(s)
  const why = count(s) < 1 ? (it.many ? 'Your pouch is empty' : 'You have no silver') : it.idle?.(g)
  if (why) {
    cue(c, why)
    g.emit('miss')
    return false
  }
  g.windup = null
  begin(g, it.move)
  g.attack.item = pouchOf(s).kind
  return true
}
// The moment it leaves the hand, or goes down.
export function spend(g, a) {
  const s = g.s
  if (!a.item || count(s, a.item) < 1) return
  if (items[a.item].many) pouchOf(s).have[a.item]--
  else s.coins -= HANDFUL
  a.spent = true
  items[a.item].act(g, a)
}
const mark = (g, kind, more = {}) => {
  const { x, y, z, heading: yaw, port } = g.s
  g.shows ??= []
  g.shows.push({ kind, t: g.s.time, x, y, z, yaw, port, ...more })
  if (g.shows.length > 12) g.shows.shift()
}
// The pot in the air, and what it does when it comes down.
export function lobStep(g) {
  const q = g.lob,
    c = g.fight
  if (!q || g.s.time - q.t < q.time) return
  g.lob = null
  const at = { ...q.to, y: g.s.y }
  mark(g, 'blast', at)
  g.emit('ordnance', { arm: 'pistol', distance: 4, pan: 0 })
  burst(g, { ...at, y: at.y + 0.3 }, 'powder')
  for (const e of c.foes) {
    if (!e.hp || e.mode === 'aloft' || dist(at, e) > 2.9) continue
    const yaw = dist(at, e) > 0.3 ? bearing(at, e) : bearing(g.s, e)
    wound(g, e, 3, { part: true, push: 0, height: 0.6, freeze: 0.05 })
    if (e.hp) throwOver(e, { x: e.x + sin(yaw) * 2.1, z: e.z - cos(yaw) * 2.1 }, 1.25, 0.62)
    if (c.result || c.between) break
  }
  c.freeze = max(c.freeze, 0.11)
  c.shake = max(c.shake, 1.8)
  if (!c.result && !c.between) cue(c, 'The pot bursts')
}
// How a man gathers himself after the opium: slowly.
export const refillRate = (c) => (c.numb && c.clock > c.numb ? 0.5 : 1) * (c.brisk > c.clock ? 2 : 1)
export const numb = (c) => c.numb > c.clock
