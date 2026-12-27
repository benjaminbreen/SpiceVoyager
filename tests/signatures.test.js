import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, people } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { gate, castOff, advancePassage, passageChoice } from '../src/trade.js'
import { swell } from '../src/passage.js'
import { dayPlan, quayDay } from '../src/daily.js'
import { dockAction, dockTick, slingCycle } from '../src/dockIncident.js'
import { shopRows, shopSample } from '../src/shopRows.js'
import { actors } from '../src/factors.js'
import { button } from '../src/parts.js'
import { exchange, quote, sampled } from '../src/exchange.js'
import { patient, patientLetter, treat } from '../src/gifts.js'
import { merchantPage } from '../src/merchantBook.js'
import { ledger } from '../src/deals.js'
import { present } from '../src/goodname.js'
import { introduced } from '../src/affiliations.js'
import { begin, due, keepBeat, NIGHT, tickBeat } from '../src/seaEvents.js'
import { edge } from '../src/starSight.js'

function start(name, port = 8) {
  const id = people.findIndex((p) => p.name.includes(name))
  assert.ok(id >= 0)
  const g = new Game({ ...newRun(id, 1679), port, ...allPorts[port].market, coins: 96 })
  exchange(g.s)
  return g
}

test('Kit catches a slipping sling beyond arm’s reach while the load is still suspended', () => {
  for (const name of ['Dewi', 'Kit']) {
    const g = start(name, 7),
      s = g.s
    s.ship.day = (dayPlan(7).start - 8 + (1.25 * 0.53) / 3) / 24
    const h = slingCycle(s, 7, quayDay(s)).hand
    Object.assign(s, h, { y: 1.36 })
    Object.assign(g, { speed: 8, vz: 8 * allPorts[7].sign, sprint: 0.7 })
    dockTick(g, 1 / 60)
    assert.equal(dockAction(g)[1], 'dock-catch')
    s.x += 2.75
    if (name === 'Dewi') assert.equal(dockAction(g), undefined)
    else {
      assert.equal(g.action[1], 'dock-catch')
      g.press('e')
      assert.equal(s.dockFall.result, 'caught')
      assert.equal(dockAction(g), undefined)
    }
  }
})

test('Dewi keeps one near miss per crest streak, including across a save', () => {
  function gust(g, wave) {
    const s = g.s
    s.time += g.cool + 0.01
    for (let n = 0; n < 500 && Math.abs(swell(s) - wave) > 0.01; n++) s.time += 0.01
    assert.ok(Math.abs(swell(s) - wave) <= 0.01)
    g.speed = 8
    g.cool = 0
    g.press(' ')
    return s.ship.chain
  }
  for (const name of ['Kit', 'Dewi']) {
    const g = start(name)
    Object.assign(g.s, gate(8), { port: -1, foreignSea: 8 })
    assert.equal(gust(g, 0.92), 1)
    assert.equal(gust(g, 0.68), name === 'Dewi' ? 1 : 0)
    if (name === 'Kit') continue
    assert.equal(g.boost, 2.9)
    const resumed = new Game(JSON.parse(JSON.stringify(g.s)))
    assert.equal(gust(resumed, 0.95), 2)
    assert.equal(gust(resumed, 0.7), 0)
    assert.equal(gust(resumed, 0.93), 1)
    assert.equal(gust(resumed, 0.64), 1)
    assert.equal(gust(resumed, 0.3), 0)
  }
})

test('Inês samples the drug shelf before she can afford it. A false lot is repriced.', () => {
  const s = start('Inês', 5).s,
    id = '5-0'
  const p = s.bourse.people[id]
  s.coins = 32
  p.stock = { ambergris: 1, musk: 1, bark: 1, pearl: 1 }
  p.need = 'benzoin'
  const shelf = () => shopRows(s, actors[id], { act: button }).sale
  const cost = () => -quote(s, id, 'musk', true).pay
  assert.match(shelf(), /try-shelf/)
  assert.ok(cost() > s.coins)
  assert.equal(shopSample(start('Dewi', 5).s, id, 'shelf'), '')
  assert.equal(shopSample(s, '1-m', 'shelf'), '')
  assert.ok(shopSample(s, id, 'shelf'))
  assert.ok(cost() <= s.coins)
  for (const k of ['musk', 'bark', 'ambergris']) assert.ok(sampled(s, id, k))
  assert.equal(sampled(s, id, 'pearl'), '')
  assert.doesNotMatch(shelf(), /try-shelf/)
  assert.equal(s.coins, 32)
  p.sent = { musk: 1 }
  assert.equal(sampled(s, id, 'musk'), '')
  assert.match(shelf(), /try-shelf/)
})

test('Manucci can exchange his fee for a letter to an actual correspondent, credited only once', () => {
  const s = start('Manucci', 5).s
  const p = patient(s),
    l = patientLetter(s)
  assert.match(merchantPage(s)[2], /treat-letter/)
  assert.ok(s.bourse.people[p.key].links.includes(l.key))
  assert.deepEqual(treat(s, true), l)
  assert.doesNotMatch(merchantPage(s)[2], /treat-letter/)
  assert.equal(s.coins, 96)
  assert.equal(treat(s), 0)
  assert.equal(ledger(s).find((d) => d.kind === 'introduce').who, l.name)
  const saved = new Game(JSON.parse(JSON.stringify(s))).s
  saved.ship.trade.legs++
  saved.port = l.to
  const contact = saved.bourse.people[l.key],
    before = contact.trust
  present(saved)
  present(saved)
  assert.equal(contact.trust, before + 1)
  assert.equal(saved.regard.letter, null)
  assert.ok(introduced(saved, l.to))
})

test('A letter carried already cannot be replaced by treating a patient', () => {
  const s = start('Manucci', 7).s
  const older = { from: 1, to: 9 }
  s.regard = { letter: older }
  assert.equal(patientLetter(s), null)
  assert.equal(treat(s, true), 0)
  assert.ok(treat(s) > 0)
  assert.deepEqual(s.regard.letter, older)
})

test('Bakari takes a star sight on a fast passage and still faces the risk decision', () => {
  const g = start('Bakari'),
    s = g.s
  Object.assign(s, gate(8), { port: -1, foreignSea: 8 })
  s.ship.food = s.ship.water = 100
  assert.ok(castOff(g, 5, true))
  const q = s.ship.trade.crossing,
    days = q.days
  assert.equal(due(start('Kit').s, q, NIGHT), null)
  assert.equal(due(s, q, NIGHT), 'sight')
  const v = begin('sight', s, q, true)
  for (let i = 0; i < 500 && edge(v) < v.fingers; i++) tickBeat(v, 1 / 120, true)
  tickBeat(v, 1 / 120, false)
  const result = keepBeat(g, q, v)
  assert.equal(result.grade, 'true')
  assert.ok(result.saved > 0)
  assert.equal(q.days, days - result.saved)
  assert.equal(due(s, q, NIGHT), null)
  assert.ok(advancePassage(g))
  assert.equal(q.phase, 'decision')
  assert.ok(passageChoice(g, 'wait'))
  assert.ok(advancePassage(g))
  assert.equal(s.ship.trade.approach.days, days - result.saved + 2)
})

test('The extra chance to take a sight introduces no extra chance of a leak', () => {
  const s = start('Bakari').s
  s.ship.hull = 10
  const q = { from: 8, to: 5, phase: 'out' }
  s.ship.trade.legs = 2
  assert.equal(due(s, q, NIGHT), 'leak')
  assert.equal(due(s, { ...q, fast: true }, NIGHT), 'sight')
})
