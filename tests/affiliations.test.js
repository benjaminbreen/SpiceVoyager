import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { credit, standing } from '../src/shipping.js'
import { commissionLot, returnLot, schedule, sellLots } from '../src/trade.js'
import { exchange } from '../src/exchange.js'
import { rankIn, present, takeLetter, spendLetter, vouch } from '../src/goodname.js'
import { characterAct, characterPage, openCharacter } from '../src/character.js'
import {
  acceptTie,
  affiliation,
  affiliationContext,
  backing,
  canSupply,
  introduced,
  localPatron,
  status,
} from '../src/affiliations.js'

function start(id, port = 0) {
  const { s } = new Game({ ...newRun(id, 1679), port, ...allPorts[port].market, coins: 96 })
  exchange(s)
  return s
}
function arrive(s, port) {
  s.ship.trade.legs++
  Object.assign(s, { port }, allPorts[port].market)
  present(s)
}
const reload = (s) => new Game(JSON.parse(JSON.stringify(s))).s

test('All nine starting ties distinguish local introductions from orders and earned standing', () => {
  const starts = [
    [null, 'Independent', []],
    [null, 'Independent', [9]],
    ['estado', 'Connected', [1]],
    ['eic', 'Connected', [8]],
    ['eic', 'Connected', [8]],
    ['mughal', 'In service', [2, 7]],
    ['ethiopia', 'In service', [5, 7, 11]],
    ['mughal', 'Connected', [7]],
    [null, 'Independent', [4]],
  ]
  for (const [id, [patron, level, ports]] of starts.entries()) {
    const s = start(id)
    assert.equal(affiliation(s).id, patron)
    assert.equal(status(affiliation(s)), level)
    assert.ok(affiliationContext(s).startsWith(level))
    for (let i = 0; i < 12; i++) {
      assert.equal(standing(s, i), 0)
      assert.equal(introduced(s, i), ports.includes(i))
      assert.equal(
        !!backing(s, i, (i + 1) % 12),
        level === 'In service' && (ports.includes(i) || ports.includes((i + 1) % 12)),
      )
    }
  }
})

test('Each local authority can introduce a trader, take them into service and release them', () => {
  const patrons = [
    'voc',
    'estado',
    'mughal',
    'estado',
    'estado',
    'qasimi',
    'oman',
    'mughal',
    'eic',
    'aceh',
    'voc',
    'voc',
  ]
  for (const [i, id] of patrons.entries()) {
    const s = start(0, i)
    assert.equal(acceptTie(s, 'connect'), false)
    assert.ok(vouch(s, 'trade'))
    assert.ok(acceptTie(s, 'connect'))
    assert.equal(affiliation(s).id, id)
    assert.ok(introduced(s, i))
    assert.equal(acceptTie(s, 'serve'), false)
    credit(s, i, 3)
    assert.ok(acceptTie(s, 'serve'))
    const saved = reload(s)
    const to = (i + 1) % 12
    assert.deepEqual(backing(saved, i, to), { id, name: localPatron(i).name })
    assert.equal(backing(saved, i, i), null)
    credit(saved, to, -1)
    assert.equal(backing(saved, i, to), null)
    assert.ok(acceptTie(saved, 'leave'))
    assert.equal(standing(saved, i), 4)
    assert.equal(backing(saved, i, to), null)
  }
})

test('A sponsored parcel takes one space voluntarily. Returning or delivering it releases the obligation', () => {
  const s = start(5, 7)
  assert.equal(s.ship.trade.lots.length, 0)
  assert.ok(commissionLot(s, 5))
  assert.equal(s.ship.trade.lots[0].patron, 'mughal')
  assert.equal(schedule(s, 5, false).fee, 0)
  assert.equal(acceptTie(s, 'leave'), false)
  assert.ok(returnLot(s))
  assert.ok(acceptTie(reload(s), 'leave'))
  assert.ok(commissionLot(s, 5))
  const saved = reload(s)
  assert.equal(acceptTie(saved, 'leave'), false)
  arrive(saved, 5)
  assert.equal(returnLot(saved), false)
  assert.ok(sellLots(saved))
  assert.ok(acceptTie(saved, 'leave'))
  assert.equal(affiliation(reload(saved)).id, null)
  assert.ok(introduced(saved, 5))
  assert.ok(introduced(saved, 7))
  assert.ok(acceptTie(saved, 'connect'))
  assert.ok(acceptTie(saved, 'serve'))
  assert.equal(affiliation(saved).id, 'qasimi')
})

test('Phaulkon earns a choice through delivery. Confirming a stale offer does nothing', () => {
  const s = start(4, 8)
  assert.equal(acceptTie(s, 'siam'), false)
  assert.ok(commissionLot(s, 10))
  arrive(s, 10)
  assert.ok(sellLots(s))
  const fit = openCharacter(s)
  const act = (a) => characterAct(s, fit, a)
  act('tab-ties')
  assert.match(characterPage(s, fit), /Enter Siamese service/)
  act('tie-siam')
  assert.match(characterPage(s, fit), /ends your English Company tie/)
  assert.equal(affiliation(s).id, 'eic')
  credit(s, 10, -9)
  assert.equal(act('sign-siam').save, undefined)
  assert.equal(affiliation(s).id, 'eic')
  credit(s, 10, 9)
  act('tie-siam')
  assert.equal(act('sign-siam').save, true)
  assert.equal(backing(s, 8, 5).id, 'siam')
  assert.equal(backing(s, 10, 7).id, 'siam')
  assert.equal(backing(s, 0, 7), null)
  assert.equal(acceptTie(s, 'siam'), false)
  assert.match(affiliationContext(s), /Kosa Lek/)
})

test('A local introduction gives access to a partnership only in good standing', () => {
  const s = start(3, 8)
  assert.ok(commissionLot(s, 10, 'share'))
  assert.ok(returnLot(s))
  assert.ok(takeLetter(s, 9))
  arrive(s, 9)
  assert.ok(introduced(s, 9))
  spendLetter(s)
  assert.ok(!introduced(s, 9))
  arrive(s, 8)
  credit(s, 8, -1)
  assert.ok(!introduced(s, 8))
  assert.equal(commissionLot(s, 10, 'share'), false)
  assert.ok(acceptTie(s, 'leave'))
  assert.equal(affiliation(reload(s)).id, null)
})

test('The Ethiopian seal gives Murad standing at his three destinations while in service', () => {
  const s = start(6, 7)
  for (let i = 0; i < 12; i++) assert.equal(rankIn(s, i), [5, 7, 11].includes(i) ? 3 : 1)
  credit(s, 5, -1)
  assert.equal(rankIn(s, 5), 0)
  assert.ok(acceptTie(s, 'leave'))
  assert.equal(rankIn(s, 7), 1)
})

test('Kit can claim one Mannar refill when short of stores, without entering service', () => {
  const s = start(0, 0)
  s.ship.food = s.ship.water = 100
  assert.ok(!canSupply(s))
  s.ship.gear.tank = true
  assert.ok(canSupply(s))
  assert.ok(acceptTie(s, 'stores'))
  assert.equal(s.ship.water, 150)
  assert.equal(affiliation(s).id, null)
  s.ship.food = 10
  assert.ok(!acceptTie(reload(s), 'stores'))
  const away = start(0, 1)
  away.ship.water = 5
  assert.ok(!acceptTie(away, 'stores'))
})
