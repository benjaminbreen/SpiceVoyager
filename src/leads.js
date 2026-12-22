// Where to go next. Finished work points to the nearest useful thing of another
// kind, so an afternoon in port runs from the quay to the roofs to a workshop.
import { ports, landHeight, solid } from './coasts.js'
import { portPlan } from './portPlan.js'
import { postAt } from './habitat.js'
import { sitesOf } from './sights.js'
import { landmarks } from './velha.js'
import { stations, account } from './quay.js'
import { neighbour } from './neighbours.js'
import { actors } from './factors.js'
import { dayOf } from './factors.js'
import { visit, regard, the, landmark } from './goodname.js'
import { households } from './households.js'
import { caller, parcelOf } from './manners.js'
import { doors } from './world.js'
const { hypot, abs, max, floor, cos, sin, PI, min } = Math

const lists = []
// Every landmark in a port, with a clear place to stand in front of it.
// Open ground a person could stand on.
export function clearAt(i) {
  const o = i < 3 ? ports[i] : { x: 0, z: 0 },
    plan = i >= 3 && portPlan(i)
  return (x, z) =>
    plan
      ? plan.free(x, z) && !postAt(i, false, x, z)
      : landHeight(i, x, z) > 0.7 &&
        !solid(i, ...(i === 0 ? [x - o.x, z - o.z] : i === 1 ? [o.x - x, z - o.z] : [o.z - z, x - o.x]))
}
export function sightsIn(i) {
  if (lists[i]) return lists[i]
  const o = i < 3 ? ports[i] : { x: 0, z: 0 }
  const raw =
    i === 1
      ? landmarks.map((p, n) => ({
          x: p.x,
          z: p.z,
          w: p.w ?? 8,
          d: p.d ?? 6,
          name: p.name,
          about: p.note,
          top: p.h,
          key: '1-' + n,
          goal: 'sight-1-' + n,
        }))
      : sitesOf(i).filter((q) => q.name && q.type !== 'townwall')
  const clear = clearAt(i)
  return (lists[i] = raw.flatMap((q) => {
    let best
    for (let j = 0; j < 40; j++) {
      const a = (j / 40) * PI * 2,
        r = hypot(q.w, q.d) / 2 + 1.6
      const x = max(-q.w / 2 - 2.4, min(q.w / 2 + 2.4, r * cos(a) * 1.3)),
        z = max(-q.d / 2 - 2.4, min(q.d / 2 + 2.4, r * sin(a) * 1.3))
      const X = o.x + q.x + x,
        Z = o.z + q.z + z
      if (![-0.6, 0, 0.6].every((u) => clear(X + u, Z) && clear(X, Z + u))) continue
      const d = hypot(X - o.x, Z - o.z)
      if (!best || d < best.d) best = { x: X, z: Z, d }
    }
    return best ? [{ ...q, X: o.x + q.x, Z: o.z + q.z, point: best }] : []
  }))
}
export function nearSight(s) {
  if (!s.openVoyage || s.port < 0 || s.country || s.room || s.below || s.trial || s.y > (s.port < 3 ? 30 : 3))
    return
  let near,
    d = 6.5
  for (const q of sightsIn(s.port)) {
    const gap = hypot(max(0, abs(s.x - q.X) - q.w / 2), max(0, abs(s.z - q.Z) - q.d / 2))
    if (gap < d) {
      near = q
      d = gap
    }
  }
  return near
}
// Goals set by a lead or picked from the lookout.
export function leadMark(s) {
  if (s.port < 0 || s.country || s.room || s.below || s.trial) return
  if (s.goal === 'roofrun') {
    const p = stations(s).climb
    return { x: p.x, z: p.z, label: 'A way up to the roofs', goal: s.goal, point: p }
  }
  if (s.goal === 'caller') {
    const q = caller(s)
    return q && { x: q.x, z: q.z, label: q.name + ' is calling you', goal: s.goal, point: q.spot }
  }
  if (s.goal === 'parcel') {
    const p = parcelOf(s)
    return p && { x: p.x, z: p.z, label: 'Bundle for ' + p.name, goal: s.goal, point: p }
  }
  if (!s.goal?.startsWith('sight-' + s.port + '-')) return
  const q = sightsIn(s.port).find((q) => q.goal === s.goal)
  return q && { x: q.point.x, z: q.point.z, label: q.name, goal: s.goal, point: q.point }
}

function options(s, r) {
  const i = s.port,
    list = [],
    add = (kind, goal, point, label, line) => list.push({ kind, goal, point, label, line })
  const goods = s.ship.trade.lots.some((l) => l.from !== i && (!l.hire || l.to === i))
  const plan = i >= 3 && portPlan(i)
  if (goods)
    add(
      'trade',
      'market',
      plan ? plan.stops[0] : ports[i].market,
      'Sell your cargo',
      'the buyers are at the scales now',
    )
  const call = caller(s)
  if (call?.kind === 'carry')
    add('errand', 'caller', call, 'See what ' + call.name + ' wants', call.name + ' is waving you over')
  const { settled, job } = account(s)
  if (!settled)
    add(
      'quay',
      'quay',
      stations(s).clerk,
      job ? 'Report to the clerk' : 'Help the quay clerk',
      'the clerk is short of a steady hand',
    )
  const roofs = s.roofs?.filter((q) => q.startsWith(i + '-')).length ?? 0
  if (roofs < 6)
    add('roof', 'roofrun', stations(s).climb, 'Cross the rooftops', 'the quickest way across town is over it')
  const unseen = sightsIn(i).filter((q) => !r.seen.includes(q.key))
  for (const q of (unseen.length ? unseen : sightsIn(i)).slice(0, 8))
    add('sight', q.goal, q.point, q.name, 'you should see ' + landmark(q.name) + ' while you are here')
  if (plan) {
    const today = dayOf(s)
    for (const q of plan.places) {
      const a = q.kind === 'house' && neighbour(i, q.id)
      if (!a || a.mobile || s.jobsHere?.[a.key]?.day === today) continue
      add('craft', q.goal, q, a.name + ' · ' + a.craft, a.name + ' has an order to finish')
    }
  } else
    for (const [id, q] of doors[i].entries())
      if (id < 2)
        add(
          'craft',
          'door-' + i + '-' + id,
          q,
          households[i][id][1] + ' · workshop',
          households[i][id][1] + ' could use a second pair of hands',
        )
  return list.filter((q) => !r.seals.some((v) => v.kind === q.kind))
}
// You are in the house of the person whose order the lead was about.
export function offered(s) {
  const lead = s.openVoyage && s.room && visit(s)?.lead
  if (lead?.kind !== 'craft') return false
  if (s.port < 3) return lead.goal === 'door-' + s.port + '-' + s.room.id
  return portPlan(s.port).places.some((q) => q.goal === lead.goal && q.id === s.room.id)
}
export function speaker(s, seal) {
  if (!seal) return 'Word on the quay'
  return (
    seal.who ||
    { quay: 'The quay clerk', roof: 'A roof runner', sight: 'A porter', trade: actors[s.port + '-m']?.name }[
      seal.kind
    ] ||
    'A neighbour'
  )
}
// A job you have already started, so it is finished before anything new is offered.
export function inHand(s) {
  const { job, settled } = account(s)
  if (job && !settled) {
    const left = job.track !== 'clerk' && !job[job.track]
    return {
      kind: 'quay',
      goal: 'quay',
      label: left
        ? job.track === 'roof'
          ? 'Find the sorter on the roof'
          : 'Count at the hoist'
        : 'Report to the clerk',
      line: left ? 'the clerk is waiting for the count' : 'the clerk has your wages',
      who: 'The quay clerk',
      busy: true,
    }
  }
  if (s.errand && s.errand.port === s.port)
    return {
      kind: 'errand',
      goal: 'door-' + s.errand.to,
      label: 'Take the receipt to ' + s.errand.receiver,
      line: s.errand.receiver + ' is waiting at ' + spot(s.port, s.errand.shop),
      who: s.errand.sender,
      busy: true,
    }
}
// Bundles go to houses and to people who wait beside a landmark.
const spot = (i, n) => (sightsIn(i).some((q) => q.name === n) ? landmark(n) : the(n))
export function lead(s) {
  const r = visit(s)
  if (!r) return null
  const load = parcelOf(s)
  if (load)
    return {
      kind: 'errand',
      goal: 'parcel',
      label: 'Take the bundle to ' + load.name,
      line: load.name + ' is waiting at ' + spot(s.port, load.shop),
      who: load.from,
    }
  const busy = inHand(s)
  if (busy) return busy
  if (
    r.lead &&
    !(r.lead.goal === 'caller' && !caller(s)) &&
    r.lead.kind !== 'sail' &&
    !(r.lead.kind === 'trade' && !s.ship.trade.lots.length)
  )
    return r.lead
  if (r.written)
    return (r.lead = {
      kind: 'sail',
      goal: s.ship.trade.lots.length ? 'outward' : 'market',
      label: s.ship.trade.lots.length ? 'Take the letter to sea' : 'Load freight for the letter',
      line: 'the letter is good at any other port',
      who: speaker(s, r.seals.at(-1)),
    })
  // Nearest first, leaning a different way on each visit.
  const lean = (kind) => {
    const n =
      sin(s.seed * 0.013 + kind.length * 7.3 + kind.charCodeAt(1) + s.port * 3.7 + s.ship.trade.legs * 2.1) *
      997
    return 0.4 + 1.6 * (n - floor(n))
  }
  // A new captain chooses a cargo first, and the marker says the same.
  if (s.novice && !s.ship.trade.lots.length)
    return {
      kind: 'load',
      goal: 'market',
      label: 'Choose a cargo',
      line: actors[s.port + '-m'].name + ' has goods for the next port',
      who: 'Word on the quay',
    }
  const all = options(s, r).map((q) => ({
    ...q,
    d: q.kind === 'trade' ? -1 : (12 + hypot(q.point.x - s.x, q.point.z - s.z)) * lean(q.kind),
  }))
  const best = all.sort((a, b) => a.d - b.d)[0]
  if (!best) return null
  const { kind, goal, label } = best
  let { line } = best
  if (s.novice && !r.seals.length)
    line = 'your cargo is aboard. Sail now, or help here first and earn a letter'
  return (r.lead = { kind, goal, label, line, who: speaker(s, r.seals.at(-1)) })
}
// Follow the lead unless the player is already on their way somewhere.
export function follow(s) {
  const next = lead(s),
    done = regard(s).seals.map((q) => q.kind)
  const busy = next?.busy && s.goal === next.goal
  const free =
    ['auto', 'market'].includes(s.goal) ||
    (s.goal === 'quay' && !busy) ||
    (s.goal === 'roofrun' && done.includes('roof')) ||
    (s.goal === 'caller' && (done.includes('errand') || !caller(s))) ||
    (s.goal?.startsWith('door-') && done.includes('craft') && !busy && !s.errand)
  if (next && free) s.goal = next.goal
  return next
}
