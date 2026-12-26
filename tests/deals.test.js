import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { exchange } from '../src/exchange.js'
import { company, day } from '../src/company.js'
import { loadFreight } from '../src/commerce.js'
import { ledger, deadline } from '../src/deals.js'

function campaign(port = 8) {
  const g = new Game({
    ...newRun(0, 1679),
    port,
    ...allPorts[port].market,
    coins: 96,
  })
  exchange(g.s)
  company(g.s)
  return g.s
}

test('a new voyage has an empty ledger', () => {
  assert.deepEqual(ledger(campaign()), [])
})

test('paid freight, a fixed price and a captain’s order all appear in one list', () => {
  const s = campaign(8)
  assert.ok(loadFreight(s, 9))
  s.ship.trade.lots.push({
    key: 21,
    from: 8,
    cost: 30,
    owed: 0,
    reserved: { to: 3, amount: 55, name: 'x', funded: null },
  })
  s.company.jobs.push({ id: 'a', kind: 'news', by: 0, from: 8, to: 5, pay: 9, due: day(s) + 4 })
  const list = ledger(s)
  assert.deepEqual(list.map((d) => d.kind).sort(), ['carry', 'report', 'sale'])
  for (const d of list) {
    assert.ok(d.id && d.who && d.role && /^[A-Z]/.test(d.what), JSON.stringify(d))
    assert.ok(d.go)
  }
  assert.equal(new Set(list.map((d) => d.id)).size, list.length)
})

test('deals with a deadline come first and say how long is left', () => {
  const s = campaign(8)
  loadFreight(s, 9)
  s.company.jobs.push({ id: 'a', kind: 'news', by: 0, from: 8, to: 5, pay: 9, due: day(s) + 4 })
  const [first, second] = ledger(s)
  assert.equal(first.kind, 'report')
  assert.equal(deadline(first), '4 days left')
  assert.equal(deadline(second), '')
})

test('a sealed cargo is listed only while the seal can still be kept', () => {
  const s = campaign(8)
  const legs = s.ship.trade.legs
  s.quay = { lot: { id: 8, paid: 30, to: 9, due: legs + 1, extra: 14 } }
  const [d] = ledger(s)
  assert.equal(d.kind, 'sealed')
  assert.match(deadline(d), /^sail straight to [A-Z]/)
  s.quay.lot.due = legs - 1
  assert.deepEqual(ledger(s), [])
})

test('deals added by new content are listed as they are', () => {
  const s = campaign(8)
  s.deals = [
    {
      id: 'x',
      kind: 'introduce',
      who: 'A',
      role: 'b',
      what: 'Carry a letter',
      where: 3,
      pay: null,
      due: null,
      go: 'market',
    },
  ]
  assert.equal(ledger(s)[0].id, 'x')
})

test('standard captain freight orders set destination port, and recipient NPCs match destination', () => {
  const s = campaign(8)
  loadFreight(s, 9)
  s.company.jobs.push({ id: 'f1', kind: 'freight', by: 0, from: 8, to: 9, key: 19, pay: 30, due: day(s) + 8 })
  const list = ledger(s)
  const carry = list.find((d) => d.kind === 'carry')
  const order = list.find((d) => d.kind === 'order')
  assert.equal(carry.where, 9)
  assert.equal(carry.who, 'Nur')
  assert.equal(order.where, 9)
  // Sealed cargo remains visible while sailing in the destination roadstead
  const legs = s.ship.trade.legs
  s.quay = { lot: { id: 8, paid: 30, to: 9, due: legs, extra: 14 } }
  s.port = -1
  s.foreignSea = 9
  assert.ok(ledger(s).some((d) => d.kind === 'sealed'))
})
