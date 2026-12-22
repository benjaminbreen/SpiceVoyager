import { vouch, trusted } from './goodname.js'
import { household, neighbour } from './neighbours.js'
import { localKeys } from './gazetteer.js'
import { dayOf } from './factors.js'
import { exchange } from './exchange.js'
import { goodsForSale, slots } from './trade.js'
import { rng } from './world.js'

// One paid batch per household per day. A receipt is separate from the
// player's private stock, so it cannot be sold or promised twice.
const practices = {
  cloth: ['Match the border', 'swatch'],
  loom: ['Set the warp', 'swatch'],
  beads: ['Thread the sample', 'swatch'],
  drugs: ['Weigh a packet', 'scale'],
  metal: ['Balance the ingots', 'scale'],
  coffee: ['Match the sample weight', 'scale'],
  books: ['Reconcile the receipts', 'scale'],
  rope: ['Lay the strands', 'twist'],
  stores: ['Secure the bundle', 'twist'],
  sugar: ['Bind the baskets', 'twist'],
}
export function batch(s) {
  const a = household(s)
  if (!a || a.mobile) return null
  const day = dayOf(s),
    record = s.jobsHere?.[a.key]
  const r = rng(s.seed + day * 3917 + a.port * 317 + a.id * 43)
  const [label, mode] = practices[a.kind]
  const t = s.ship.trade
  const freight = [
    [0, 0, 1, 1, 1],
    [1, 0, 1, 0, 1],
    [0, 1, 0, 0, 0],
    [1, 0, 1, 1, 1],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 1],
    [0, 1, 1, 1, 0],
    [1, 0, 1, 1, 1],
  ]
  const key = localKeys(a.port)[freight[a.port - 3][a.id - 2]]
  const [name, price] = goodsForSale[key]
  const discount = 4 + (s.notes.includes(a.key) ? 4 : 0) + (trusted(s, a.port, 2) ? 2 : 0)
  const cost = Math.max(1, price - discount)
  const wage = 6 + Math.floor(5 * r())
  const to = neighbour(a.port, a.country ? 2 + Math.floor(r() * 3) : 5 + Math.floor(r() * 2))
  const pay = 12 + Math.floor(8 * r())
  const values = Array.from({ length: 6 }, (_, j) => 2 * j + 1 + Math.floor(r() * 2))
  const pattern = Array.from({ length: 5 }, () => Math.floor(r() * 3))
  const target = values.filter((_, j) => j % 2 === day % 2).reduce((x, y) => x + y)
  const start = pattern.map((v) => (v + Math.floor(r() * 3)) % 3)
  if (start.every((n, j) => n === pattern[j])) start[0] = (start[0] + 1) % 3
  const step = s.pieces?.[a.key]
  const cells = step?.day === day ? step.cells : mode === 'scale' ? values.map(() => 0) : start
  const sum = values.reduce((v, n, j) => v + cells[j] * n, 0)
  const ready = mode === 'scale' ? sum === target : cells.every((n, j) => n === pattern[j])
  return {
    a,
    label,
    mode,
    day,
    wage,
    name,
    key,
    cost,
    to,
    pay,
    values,
    pattern,
    target,
    cells,
    sum,
    ready,
    canBuy: s.coins >= cost && t.lots.length < slots(t),
    done: record?.day === day,
    record,
  }
}
export function doWork(s, action) {
  const b = batch(s)
  if (!b) return false
  const { a, day, mode, cells, to, wage, pay, ready, done, record } = b
  let w
  const job = s.errand
  if (action === 'cancel' && job?.from === a.key) {
    if (s.goal === 'door-' + job.to) s.goal = 'market'
    s.errand = null
    return true
  }
  if (action === 'hand' && job?.to === a.key) {
    w = exchange(s)
    s.coins += job.pay
    s.earned += job.pay
    const from = w.people[job.from],
      dest = w.people[job.to]
    for (const p of [from, dest]) p.trust = Math.min(4, p.trust + 1)
    const event =
      'Delivered ' + job.object + ' from ' + job.sender + ' to ' + a.name + ' for ' + job.pay + ' silver.'
    for (const p of [from, dest]) p.history = [...p.history.slice(-5), { event }]
    s.jobsHere[job.from].delivery = event
    w.log = [...w.log.slice(-19), { day, text: event }]
    s.errand = null
    s.goal = 'market'
    vouch(s, 'errand', a.name)
    return true
  }
  if (action === 'buy' && done && b.canBuy && !record.purchased) {
    record.purchased = b.name
    s.coins -= b.cost
    s.ship.trade.lots.push({ key: b.key, cost: b.cost, owed: 0, from: s.port })
    return true
  }
  if (done) return false
  if (/^cell-[0-5]$/.test(action)) {
    const j = Number(action.slice(5))
    if (j >= cells.length) return false
    cells[j] = (cells[j] + 1) % (mode === 'scale' ? 2 : 3)
    if (mode === 'twist' && j < 4) cells[j + 1] = (cells[j + 1] + 1) % 3
    s.pieces ??= {}
    s.pieces[a.key] = { day, cells }
    return true
  }
  if (!ready || !['collect', 'send'].includes(action) || (action === 'send' && job)) return false
  w = exchange(s)
  const p = w.people[a.key]
  p.trust = Math.min(4, p.trust + 1)
  s.jobsHere ??= {}
  s.jobsHere[a.key] = { day, task: b.label, wage }
  s.work[a.port] = (s.work[a.port] || 0) + 1
  vouch(s, 'craft', a.name)
  s.coins += wage
  s.earned += wage
  if (action === 'send') {
    s.errand = {
      port: a.port,
      from: a.key,
      sender: a.name,
      object: 'a work receipt',
      to: to.key,
      receiver: to.name,
      shop: to.place,
      pay,
    }
    s.goal = 'door-' + to.key
  }
  return true
}
