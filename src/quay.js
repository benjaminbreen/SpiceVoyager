import { fullHold } from './hold.js'
import { allPorts as ports } from './coasts.js'
import { portPlan } from './portPlan.js'
import { roofStart, approach, underfoot } from './parkour.js'
import { consignments, carried, quoteDeck } from './consignments.js'
import { actors } from './factors.js'
import { vouch, trusted } from './goodname.js'

const berths = []
export function workBoat(i) {
  if (!berths[i]) {
    const p = ports[i],
      x = p.x - (i < 3 ? 3.96 : 4.55)
    let z = p.z + p.sign * 23.95
    // Aceh's channel bends sharply at the foot of the quay.
    if (i >= 3) {
      const sea = portPlan(i).distance
      while (Math.abs(z - p.z) < 36 && sea(x, z) > -2.27) z += p.sign * 0.5
    }
    berths[i] = { x, z }
  }
  return berths[i]
}
export function hitsLighter(i, x, z, prevX, prevZ) {
  const b = workBoat(i)
  const gap = (u, v) => Math.hypot(u - b.x, Math.max(0, Math.abs(v - b.z) - 1.53))
  const d = gap(x, z)
  return d < 1.86 && d < gap(prevX, prevZ)
}

// Keep the middle lane clear, including for a return from an old save.
export function quayObstacle(s, x, z) {
  if (s.port < 0 || s.country || s.skiff || s.y > 2.3 || s.room || s.trial || s.below) return false
  const p = ports[s.port]
  const overlap = (u, v) => {
    const cross = u - p.x,
      along = (v - p.z) * p.sign
    if (cross < -0.74 && cross > -3.37 && Math.abs(along - (s.port < 3 ? 12 : 9)) < 1.59) return 1
    if (Math.abs(cross - 1.114) < 0.56 && Math.abs(along - 14.09) < 1.08) return 2
    return 0
  }
  const hit = overlap(x, z)
  return hit !== 0 && hit !== overlap(s.x, s.z)
}

const cache = new Map()
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function watchSeed(s, i = s.port) {
  const n = (s.seed ^ Math.imul(7919, i + 1) ^ Math.imul(104729, s.ship?.trade?.legs ?? 0)) >>> 0
  const mixed = Math.imul(n ^ (n >>> 12), 0x45d9f3b)
  return (mixed ^ (mixed >>> 16)) >>> 0
}

// Keep the current watch stable while the player waits or saves midway through a task.
// A ship returning on a later passage finds another tally, roof and commission.
export function stations(s, i = s.port) {
  const pick = watchSeed(s, i) % 3
  const key = 3 * i + pick
  if (!cache.has(key)) {
    const p = ports[i],
      y = i < 3 ? 1.24 : 1.36
    const climb = roofStart(i, pick)
    const lip = approach(climb)
    cache.set(key, {
      clerk: { x: p.x - 0.72, z: p.z + p.sign * (i < 3 ? 12 : 9), y },
      boat: { x: p.x - 0.72, z: p.z + p.sign * 19.4, y },
      climb,
      lip,
      roof: lip.top,
    })
  }
  return cache.get(key)
}
export function account(s) {
  const id = s.port,
    roll = watchSeed(s)
  const n = 7 + ((roll >> 4) & 7)
  const loss = 1 + ((roll >> 9) & 3)
  const rush = roll & 16 ? 'boat' : 'roof'
  const stage = s.quay?.job
  const job = stage?.watch === roll ? stage : null
  const work = (job?.boat ? 6 : 0) + (job?.roof ? 9 : 0)
  const wages = work && work + (trusted(s, id, 3) ? 3 : 0)
  const good = consignments[id]
  const settled = s.quay?.paid?.[id] === roll
  const picked = s.quay?.sold?.[id] === roll
  const price = good.cost - (settled ? 4 : 0)
  const options = good.buyers.filter((i) => s.openVoyage || id >= 3 || i < 3)
  const to = options.length ? options[(roll >>> 15) % options.length] : (id + 1) % 3
  const bond = { to, due: s.ship.trade.legs + 1, extra: 12 + n - loss }
  return {
    roll,
    n,
    loss,
    rush,
    job,
    wages,
    good,
    settled,
    picked,
    price,
    seller: actors[id + '-m'].name,
    bond,
    buyer: actors[to + '-m'].name,
    inbound: !!(roll & 256),
    deadline: Math.ceil(24 + distance(stations(s).climb, stations(s).boat) / 2),
  }
}
export function quayMark(s) {
  if (s.goal !== 'quay' || s.port < 0 || s.country || s.room || s.below || s.trial) return
  const loc = stations(s)
  const { job, settled, deadline, rush } = account(s)
  const current = job?.track || 'clerk'
  const point = current === 'roof' && s.y < 3.3 ? loc.climb : loc[current]
  let label = {
    roof: point === loc.climb ? 'Climb to the roof' : 'Inspect the cargo',
    boat: 'Count the cargo',
    clerk: 'Quay clerk',
  }[current]
  if (job && !settled) {
    const t = Math.ceil(job.start + deadline - s.time)
    if (job.bonus) label += ' · bonus earned'
    else if (t > 0 && current === rush) label += ' · ' + t + 's left for the bonus'
  }
  return { ...point, label, goal: 'quay', point }
}
export function atQuay(s) {
  if (s.port < 0 || s.room || s.skiff || s.below || s.country || s.trial) return
  const p = ports[s.port]
  if (s.y <= 3 && (Math.abs(s.x - p.x) > 4 || (s.z - p.z) * p.sign < 6)) return
  const loc = stations(s)
  if (s.y > 3) {
    if (distance(s, loc.roof) < 2.65 && underfoot(s)?.r === loc.lip.r) return 'roof'
    return
  }
  if (distance(s, loc.clerk) < 2.35) return 'clerk'
  if (distance(s, loc.boat) < 2.15) return 'boat'
}
// The ladder to the roofs, for the sorter's errand or a run across town.
export function wayUp(s) {
  if (s.port < 0 || s.room || s.country || s.below || s.trial || s.skiff || !s.openVoyage) return
  const { climb } = stations(s)
  if (s.y > climb.y + 1.2 || distance(s, climb) > 2) return
  return climb
}
// On the way to a roof the ladder comes before anything else beside it.
export const toRoof = (s) =>
  (s.goal === 'roofrun' || (s.goal === 'quay' && s.quay?.job?.track === 'roof')) && wayUp(s)
export function quayAction(s) {
  const at = atQuay(s)
  if (!at) return
  const { job, settled } = account(s)
  if (at === 'clerk') return [job && !settled ? 'Report to the clerk' : 'Talk to the quay clerk', 'quay']
  if (!job || job[at] || settled) return
  return [at === 'roof' ? 'Inspect the cargo' : 'Count the cargo', 'quay']
}
export function quayDeal(s, action) {
  if (s.port < 0 || s.room || s.below || s.country || s.trial || s.skiff) return false
  const at = atQuay(s)
  const { good, roll, job, rush, deadline, settled, picked, price, n, loss, wages, bond } = account(s)
  const atDesk = at === 'clerk' || (s.y <= 3 && distance(s, ports[s.port].market) < 4.1)
  const q = (s.quay ??= {})
  const id = s.port
  if (s.openVoyage && (action === 'buy' || action === 'bond') && fullHold(s)) return false
  if (action === 'buy' && atDesk && !picked && !q.lot && s.coins >= price) {
    s.coins -= price
    q.lot = { id, paid: price }
    ;(q.sold ??= {})[id] = roll
    return 'Bought ' + good.name + ' · −' + price + ' silver'
  }
  if (action === 'sell' && atDesk && carried(s)) {
    const value = quoteDeck(s, id)
    s.coins += value
    if (s.openVoyage) s.ship.trade.profit += value - q.lot.paid
    s.earned += Math.max(0, value - q.lot.paid)
    delete q.lot
    return 'Cargo sold · +' + value + ' silver'
  }
  if (action === 'find' || (job && action === 'return')) {
    if (job) job.track = 'clerk'
    s.goal = 'quay'
    return 'The clerk is marked on the quay'
  }
  if (settled) return false
  if (action === 'boat' || action === 'roof') {
    if (job?.[action]) return false
    q.job = job ?? { watch: roll, start: s.time }
    q.job.track = action
    s.goal = 'quay'
    return action === 'boat' ? 'Follow the marker to the boat' : 'The ladder is by the marked house'
  }
  if (job && (at === 'boat' || at === 'roof') && action === 'check' && !job[at]) {
    job[at] = true
    if (at === rush && s.time <= job.start + deadline) job.bonus = 4
    job.track = 'clerk'
    s.goal = 'quay'
    return (
      (at === 'boat' ? 'Counted ' + n + ' packages' : 'Set aside ' + loss + ' damaged') +
      ' · go back to the clerk for your pay'
    )
  }
  if (job && atDesk && wages && (action === 'collect' || action === 'bond')) {
    const full = job.boat && job.roof
    let pay = wages + (job.bonus ?? 0) + (full ? 4 : 0)
    if (action === 'bond') {
      const cost = good.cost - 4
      if (!full || q.lot || picked || s.coins + pay < cost + 8) return false
      pay -= 8
      s.coins -= cost
      q.lot = { id, paid: cost + 8, ...bond }
      ;(q.sold ??= {})[id] = roll
      s.destination = bond.to
    }
    s.coins += pay
    s.earned += pay
    ;(q.paid ??= {})[id] = roll
    delete q.job
    vouch(s, 'quay')
    if (s.goal === 'quay') s.goal = 'market'
    return action === 'bond'
      ? 'Sealed cargo bought · −' + (good.cost + 4) + ' silver · +' + (pay + 8) + ' pay'
      : 'Paid ' + pay + ' silver' + (picked ? '' : ' · the cargo here now costs 4 less')
  }
  return false
}
