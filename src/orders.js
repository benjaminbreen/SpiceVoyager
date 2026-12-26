// Crew orders and calls. Each order is a duty the role is recorded as having.
// The English names follow John Smith's Sea Grammar (1627), chapter 8. The
// Indian Ocean counterparts follow the twelve classes of a ship's company in
// the A'in-i Akbari (c. 1595), book 2, a'in 26. Nothing here does more than a
// working crew could: an order moves hands from one job to another for a
// spell, and the cost is whatever they stopped doing.
import { sighting, quarter, weather, clearView, SPEED } from './squalls.js'

export const duties = {
  pilot: {
    name: 'Con the ship',
    said: 'calling every turn of the helm',
    lasts: 20,
    rest: 50,
    gain: 'The helm answers a quarter faster and she makes half the leeway.',
    record:
      'Smith: “he that doth cun the ship cannot have too much judgement.” The A’in’s mu‘allim knew the soundings and guided the ship.',
  },
  topman: {
    name: 'Tend the sheet',
    said: 'hands on the sheet',
    lasts: 18,
    rest: 45,
    gain: 'A tenth more speed while the sail is trimmed to every shift. With a topman aloft, clouds are called sooner.',
    record:
      'Smith’s younkers took in and furled the sails. The A’in’s common seamen were employed in setting and furling them.',
  },
  carpenter: {
    name: 'Stop the leaks',
    said: 'below at the leak',
    lasts: 14,
    rest: 75,
    gain: 'The hull recovers, to four fifths at most. Nothing can be done while she is pressed.',
    record:
      'Smith’s carpenter was “ever ready for calking, breaming, stopping leakes”. The A’in gives stopping leaks to the seamen and bailing to the gumti.',
  },
  gunner: {
    name: 'Stand by the gun',
    said: 'match lit and standing by',
    lasts: 25,
    rest: 40,
    gain: 'The piece reloads two fifths faster.',
    cost: 'She sails a little slower with hands away from the sheet.',
    record: 'Smith’s master gunner had charge of the ordnance, shot, powder, match, ladles and sponges.',
  },
  cook: {
    name: 'Short allowance',
    said: 'half measures until the watch is out',
    lasts: 40,
    rest: 40,
    gain: 'Half the food is used for a watch.',
    cost: 'Hungry hands haul slower: gusts take a third longer to come round.',
    record:
      'Smith’s steward delivered out the victuals “according to the Captaines directions”. The A’in’s bhandari had charge of the stores.',
  },
  purser: {
    name: 'Water by measure',
    said: 'one cup a head until the watch is out',
    lasts: 40,
    rest: 40,
    gain: 'Half the water is used for a watch.',
    cost: 'Thirsty hands haul slower: gusts take a third longer to come round.',
    record: 'The A’in’s karrani kept the ship’s accounts and served out water to the people aboard.',
  },
}

const crew = (s) => s.company?.crew || []
const holder = (s, role) => crew(s).find((p) => p.role === role)
const state = (g) => (g.orders ??= { on: {}, said: {}, seen: null, last: -9 })

// True while the named role is carrying out its order.
export function orderOn(g, role) {
  const o = g.orders?.on[role]
  return !!o && o.until > g.s.time
}

// The orders the present crew can take, in berth order. The first is key 1.
export function orderList(g) {
  const s = g.s,
    o = state(g)
  return crew(s)
    .filter((p) => duties[p.role])
    .slice(0, 2)
    .map((p, i) => {
      const d = duties[p.role],
        at = o.on[p.role]
      const on = at && at.until > s.time,
        resting = at && !on && at.ready > s.time
      return {
        key: String(i + 1),
        role: p.role,
        who: p.name,
        name: d.name,
        gain: d.gain,
        cost: d.cost || '',
        state: on ? 'on' : resting ? 'rest' : 'ready',
        left: on ? at.until - s.time : resting ? at.ready - s.time : 0,
        share: on ? (at.until - s.time) / d.lasts : resting ? 1 - (at.ready - s.time) / d.rest : 1,
      }
    })
}

// The order one of the crew can take, for the ship's book: its key under
// sail, what it does and what the record says of the duty.
export function orderNote(s, p) {
  const d = duties[p?.role]
  if (!d) return null
  const at = crew(s)
    .filter((q) => duties[q.role])
    .findIndex((q) => q.key === p.key)
  return { ...d, key: at >= 0 && at < 2 ? String(at + 1) : '' }
}

// A line from one of the crew. Without that role aboard the line is still
// shown, unsigned, when the ship needs to hear it.
export function say(g, role, text, needed = true) {
  const p = holder(g.s, role)
  if (!p && !needed) return false
  g.emit('call', { who: p?.name || (role === 'topman' ? 'Masthead' : ''), role, text })
  return true
}

export function giveOrder(g, key) {
  const s = g.s
  if (s.port >= 0 || s.skiff || s.ship.trade?.crossing) return false
  const item = orderList(g).find((q) => q.key === key)
  if (!item) return false
  const d = duties[item.role],
    h = s.ship
  if (item.state === 'on') return false
  if (item.state === 'rest') {
    g.notice(item.who + ' needs ' + Math.ceil(item.left) + ' s more')
    return false
  }
  if (item.role === 'carpenter') {
    if (h.hull >= 80) {
      g.notice(item.who + ' · She is tight enough. Nothing to stop.')
      return false
    }
    if (h.mode === 2) {
      g.notice(item.who + ' · Ease her first. The seams cannot be worked while she is pressed.')
      return false
    }
  }
  state(g).on[item.role] = { until: s.time + d.lasts, ready: s.time + d.lasts + d.rest, from: h.hull }
  g.emit('order', item.role)
  say(g, item.role, d.name + ' · ' + d.said)
  return true
}

// Two changes of weather are worth a word before they arrive.
function tellSpell(g, o, air) {
  const news =
    air.next === 'gale' && air.left < 30 ? 'gale' : air.next === 'mist' && air.left < 14 ? 'mist' : null
  if (!news) {
    o.told = null
    return
  }
  if (o.told === news) return
  o.told = news
  if (news === 'gale') say(g, 'pilot', 'A gale is coming on · reef, or make for harbour')
  else say(g, 'topman', 'Mist closing in · rocks and squalls will show late')
}
// The crew's own calls. Run once a step while under sail.
export function orders(g, dt) {
  const s = g.s,
    o = state(g)
  for (const [role, at] of Object.entries(o.on)) {
    if (at.until > s.time || at.done) continue
    at.done = true
    if (role === 'carpenter') {
      const gained = Math.round(s.ship.hull - at.from)
      say(
        g,
        role,
        gained > 0 ? 'Seams stopped · hull ' + Math.round(s.ship.hull) : 'She was pressed. Nothing held.',
      )
    }
  }
  const air = weather(s)
  tellSpell(g, o, air)
  // The lookout reports a cloud once, when it is worth a decision.
  const near = sighting(s, g.speed)
  // A hand kept aloft sees it sooner than the watch on deck. Mist blinds both.
  const reach = (holder(s, 'topman') ? 320 : 220) * clearView(air)
  if (!near || near.cell.id === o.seen || near.range > reach || near.cell.e < 0.45) return
  if (air.rain > 0.1 || s.time - o.last < 4) return
  if (!near.closing && !near.crossing) return
  o.seen = near.cell.id
  o.last = s.time
  const where = quarter(near.off)
  // Where the cloud will be, relative to the bow, at its nearest.
  const dx = near.cell.x - s.x + (near.cell.ux * SPEED - Math.sin(s.heading) * g.speed) * near.eta,
    dz = near.cell.z - s.z + (near.cell.uz * SPEED + Math.cos(s.heading) * g.speed) * near.eta
  const ahead = dx * Math.sin(s.heading) - dz * Math.cos(s.heading) > 0
  say(
    g,
    'topman',
    'Black cloud ' +
      where +
      (near.crossing ? ' · coming down on us' : ' · it will pass ' + (ahead ? 'ahead' : 'astern')),
  )
}
