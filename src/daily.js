// The ship's log changes date at 08:00. Use the same clock for footsteps,
// loading, market quotes and passages, including when several days elapse.
import { hourOf } from './daylight.js'
import { goodInfo } from './goods.js'
import { merchant } from './commerce.js'

export { hourOf as localHour }
const { floor, max, min, round } = Math
const exportKeys = [1, 2, 5, 10, 11, 13, 16, 17, 19, 21, 24, 26]
const crops = [
  ['salt', 'salt'],
  ['rice', 'rice'],
  ['goat'],
  ['orange', 'millet'],
  ['sheep', 'millet'],
  ['goat', 'water'],
  ['dates', 'goat'],
  ['cotton', 'cotton'],
  ['cloth', 'rice'],
  ['rice', 'grain'],
  ['banana', 'goat'],
  ['cane', 'rice'],
]
const produce = {
  salt: 'salt',
  rice: 'rice',
  goat: 'goats',
  orange: 'oranges',
  sheep: 'sheep',
  millet: 'millet',
  water: 'fresh water',
  dates: 'dates',
  cotton: 'cotton',
  cloth: 'washed cloth',
  grain: 'grain',
  banana: 'bananas',
  cane: 'sugar cane',
}
// Durations follow measured walks through the gates, along the lanes and
// across the two maps. Schedules and quantities are inventions for play.
const hours = [3.5, 3.5, 3.5, 0.8, 1.2, 2.15, 1.95, 2.25, 2.85, 2.1, 0.95, 2.75]
const plans = crops.map((loads, i) => {
  const runs = loads.map((cargo, worker) => {
    const depart = worker === 0 ? 8.15 : i === 7 ? 11.25 : 11.5 + (i % 4) * 0.25
    const duration = i === 7 && worker === 1 ? 3.5 : hours[i]
    const arrive = depart + duration,
      leave = arrive + 0.55
    const goods = ['cotton', 'dates', 'cloth', 'cane'].includes(cargo)
    return { worker, cargo, produce: produce[cargo], depart, arrive, leave, home: leave + duration, goods }
  })
  const start = 15.75 + (i % 5) * 0.25
  // Stores that have nothing to do with a farm delivery are released by
  // the merchant separately. An orange grower does not supply coir.
  const restock = runs[0].goods ? runs[0].arrive : 10.25 + (i % 4) * 0.25
  const end = start + 1.25
  const events = runs.map((run) => ({ hour: run.arrive, run }))
  if (!runs[0].goods) events.push({ hour: restock, warehouse: true })
  events.push({ hour: start, loading: true })
  for (let n = 1; n <= 3; n++) events.push({ hour: start + ((end - start) * n) / 3, hoist: n })
  events.push({ hour: 32, open: true })
  return { key: exportKeys[i], runs, start, end, restock, events: events.sort((a, b) => a.hour - b.hour) }
})
export const dayPlan = (i) => plans[i]
export const suppliedFee = 8
export function clockTime(hour) {
  const minutes = floor(hour * 60 + 1e-6) % 1440
  return String(floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}
export function nextEvent(s) {
  const h = 8 + (s.ship.day % 1) * 24
  const events = dayPlanFor(s, s.port)?.events
  return events?.find((e) => e.hour > h + 1e-8) ?? events?.at(-1)
}
const shift = (s, i, day) => {
  const r = s.ship.trade?.quays?.[i]
  return r?.day === day ? r : null
}
function book(s, i) {
  const t = s.ship.trade,
    day = floor(s.ship.day)
  const a = shift(s, i, day)
  if (a) return a
  // The first purchase after an overnight stay may precede the fleet tick.
  const previous = t.quays?.[i]
  const record = { day, bought: 0, used: 0, missed: 0 }
  if (previous?.day === day - 1) {
    record.yesterday = manifest(i, previous, 23).loaded
    record.used = previous.dawnLoss || 0
  }
  return ((t.quays ??= {})[i] = record)
}

// Only interrupted runs differ from the timetable. Keep the adjusted
// timetable out of the save, and share it between the market and the road.
const adjusted = new WeakMap()
function timetable(i, r) {
  const changes = r?.changes
  const plan = plans[i]
  if (!changes) return plan
  if (adjusted.has(changes)) return adjusted.get(changes)
  const runs = plan.runs.map((run) => {
    const change = changes[run.worker]
    if (!change) return run
    const { delay, loss } = change
    const next = { ...run, loss, delay }
    for (const k of ['depart', 'arrive', 'leave', 'home']) next[k] += delay
    return next
  })
  const events = plan.events
    .map((e) => {
      if (!e.run) return e
      const run = runs[e.run.worker]
      return { run, hour: run.arrive }
    })
    .sort((a, b) => a.hour - b.hour)
  const result = { ...plan, runs, events, restock: runs[0].goods ? runs[0].arrive : plan.restock }
  adjusted.set(changes, result)
  return result
}
export function dayPlanFor(s, i = s.port) {
  return timetable(i, shift(s, i, floor(s.ship.day)))
}
export function amendRun(s, i, worker, delayHours, loss) {
  const original = plans[i]?.runs[worker]
  if (!original) return false
  const run = dayPlanFor(s, i).runs[worker]
  if (8 + (s.ship.day % 1) * 24 + 1e-8 >= run.arrive) return false
  const r = book(s, i)
  r.changes = {
    ...r.changes,
    [worker]: { delay: min(0.8, max(0, delayHours)), loss: min(2, max(0, round(loss))) },
  }
  return true
}
const countBits = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1)
function manifest(i, r, hour) {
  const p = timetable(i, r)
  const incoming = hour + 1e-8 >= p.restock
  const extra = p.runs[1]?.goods && hour + 1e-8 >= p.runs[1].arrive
  const received =
    (incoming ? 2 - (p.runs[0].goods ? p.runs[0].loss || 0 : 0) : 0) + (extra && !p.runs[1].loss ? 1 : 0)
  const lostMask = r?.lostMask ?? 0
  const lost = countBits(lostMask)
  const available = 3 + received - (r?.bought ?? 0) - lost - (r?.spoiled ?? 0)
  const progress = min(1, max(0, (hour - p.start) / (p.end - p.start)))
  const pulses = floor(progress * 3 + 1e-8)
  const missed = r?.missed ?? 0
  const total = min(3 - missed - lost, available)
  const failed = countBits(lostMask & ((1 << pulses) - 1))
  const loaded = min(total, max(0, pulses - missed - failed))
  return { stock: available - loaded, received, loaded, total, progress, pulses, lostMask }
}

export function quayDay(s, i = s.port) {
  const p = dayPlanFor(s, i)
  if (!p) return null
  const h = 8 + (s.ship.day % 1) * 24,
    hr = h % 24,
    day = floor(s.ship.day)
  const r = shift(s, i, day)
  const lot = manifest(i, r, h)
  const { start, end, key, runs } = p
  const stage =
    hr < 5 || hr >= 20
      ? 'closed'
      : hr < 10
        ? 'unloading'
        : hr + 1e-8 < start
          ? 'selling'
          : hr + 1e-8 < end
            ? 'loading'
            : 'sailed'
  const progress =
    stage === 'loading'
      ? lot.progress
      : stage === 'unloading'
        ? (hr - 5) / 5
        : stage === 'selling'
          ? (hr - 10) / (start - 10)
          : stage === 'sailed'
            ? (hr - end) / (20 - end)
            : 0
  const supplies = runs.filter((run) => !run.goods && run.loss !== 2 && h + 1e-8 >= run.arrive)
  const used = r?.used ?? shift(s, i, day - 1)?.dawnLoss ?? 0
  const provisions = max(0, supplies.reduce((n, a) => n + 2 - (a.loss || 0), 0) - used)
  const base = goodInfo(key).cost
  const stock = lot.stock
  const price = round(
    base * (stock >= 5 ? 0.81 : stock === 4 ? 0.89 : stock === 3 ? 1 : stock === 2 ? 1.09 : 1.19),
  )
  return {
    ...lot,
    day,
    key,
    base,
    price,
    name: goodInfo(key).name,
    merchant: merchant(i),
    stage,
    progress,
    start,
    end,
    provisions,
    supplies,
  }
}

// A lot bought from the quay belongs to the player, even if it was bought
// on credit. Returning it tomorrow cannot replenish today's warehouse.
export function drawLot(s, lot) {
  const r = book(s, s.port)
  r.bought++
  lot.quayDay = r.day
}
export function restoreLot(s, lot) {
  if (lot.quayDay == null || lot.quayDay !== floor(s.ship.day) || lot.key !== plans[s.port]?.key) return
  const r = shift(s, s.port, lot.quayDay)
  if (!r?.bought) return
  const { pulses, loaded } = quayDay(s)
  // A hoist which went up empty cannot take a lot returned afterwards.
  const missed = pulses - loaded - countBits((r.lostMask ?? 0) & ((1 << pulses) - 1))
  if (missed > r.missed) r.lastEmpty = pulses - 1
  r.missed = missed
  r.bought--
}

// A sling can be lost either side of its scheduled handoff. The goods
// cease to be for sale at once. The failed lift can never be filled again.
export function loseSling(s, i, pulse) {
  const q = quayDay(s, i)
  if (!q || !Number.isInteger(pulse) || pulse < 0 || pulse > 2 || q.lostMask & (1 << pulse)) return false
  if (q.stage !== 'loading' && q.stage !== 'sailed') return false
  if (pulse > q.pulses || pulse < q.pulses - 1 || !(pulse === q.pulses ? q.stock : q.loaded)) return false
  if (pulse < q.pulses) {
    const r = shift(s, i, q.day)
    const failed = countBits(q.lostMask & ((1 << q.pulses) - 1))
    if (r?.lastEmpty === pulse || q.loaded + failed + (r?.missed ?? 0) < q.pulses) return false
  }
  book(s, i).lostMask = q.lostMask | (1 << pulse)
  return true
}

// A damaged lot on land is neither a sale nor a failed hoist.
export function spoilLot(s, i) {
  if (!(quayDay(s, i)?.stock > 0)) return false
  const r = book(s, i)
  r.spoiled = (r.spoiled || 0) + 1
  return true
}
export function loseStores(s, i) {
  // Before 08:00 the morning watch is already handling the new day's
  // stores. Carry that shortage forward without touching the old manifest.
  const hour = hourOf(s),
    dawn = hour >= 5 && hour < 8
  const plan = dawn ? plans[i] : dayPlanFor(s, i)
  if (!plan) return false
  const total = plan.runs.reduce((n, r) => n + (r.goods ? 0 : 2 - (r.loss || 0)), 0)
  if (!total) return false
  const r = book(s, i),
    key = dawn ? 'dawnLoss' : 'used'
  if (total <= (r[key] || 0)) return false
  r[key] = (r[key] || 0) + 1
  return true
}

// Captains put to sea at the next change of day. The cargo available
// aboard their lighters still reflects the previous afternoon's sales.
export function shipped(s, i, day) {
  return shift(s, i, day + 1)?.yesterday ?? manifest(i, shift(s, i, day), 23).loaded
}

export function takeStores(s, n = 1) {
  if (!(quayDay(s)?.provisions >= n)) return false
  book(s, s.port).used += n
  return true
}
