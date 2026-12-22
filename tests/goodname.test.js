import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, target, dist } from '../src/world.js'
import { allPorts } from '../src/coasts.js'
import { entries } from '../src/gazetteer.js'
import { vouch, smudge, visit, present, letterGain, spendLetter, nameIn, trusted } from '../src/goodname.js'
import { sightsIn, lead, follow, nearSight } from '../src/leads.js'
import { climbUp, tickOutlook, sighted, thingsFrom, idlers, unseen } from '../src/outlook.js'
import { stations, account, quayDeal } from '../src/quay.js'

const start = (port, more = {}) =>
  new Game({
    ...newRun(1, 1679),
    openVoyage: true,
    network: true,
    coins: 96,
    port,
    x: allPorts[port].x,
    z: allPorts[port].z + (port < 3 ? 9 * allPorts[port].sign : -15),
    goal: 'market',
    ...more,
  })
const again = (s) => new Game(JSON.parse(JSON.stringify(s))).s

test('Three kinds of help seal one letter. Repeating a kind adds nothing', () => {
  const { s } = start(7)
  assert.ok(vouch(s, 'quay'))
  assert.equal(vouch(s, 'quay'), false)
  assert.ok(vouch(s, 'roof'))
  assert.equal(visit(s).letter, undefined)
  assert.equal(nameIn(s, 7), 2)
  assert.ok(vouch(s, 'craft', 'Jivan'))
  assert.equal(visit(s).letter.from, 7)
  assert.ok(vouch(s, 'sight'))
  assert.equal(visit(s).letters, 1)
  const r = again(s)
  assert.equal(visit(r).letter.from, 7)
  assert.equal(visit(r).seals.length, 4)
})
test('An assault costs the last seal until the letter is closed', () => {
  const { s } = start(5)
  assert.equal(smudge(s), false)
  vouch(s, 'quay')
  vouch(s, 'roof')
  assert.ok(smudge(s))
  assert.deepEqual(
    visit(s).seals.map((q) => q.kind),
    ['quay'],
  )
  vouch(s, 'roof')
  vouch(s, 'sight')
  assert.equal(smudge(s), false)
  assert.ok(visit(s).letter)
})
test('The letter opens the next port once and never the port that wrote it', () => {
  const { s } = start(7)
  for (const kind of ['quay', 'roof', 'sight']) vouch(s, kind)
  assert.equal(letterGain(s, 7, 200), 0)
  assert.equal(letterGain(s, 8, 200), 20)
  s.ship.trade.legs++
  s.port = 8
  s.life && (s.life.records = { ...s.life.records, 8: -3 })
  present(s)
  assert.ok(nameIn(s, 8) >= 1)
  assert.equal(visit(s).seals.length, 0)
  assert.equal(letterGain(s, 8, 200), 20)
  assert.equal(letterGain(s, 8, 20), 6)
  assert.equal(letterGain(s, 8, 5000), 30)
  assert.equal(letterGain(s, 8, 0), 0)
  assert.equal(letterGain(again(s), 8, 200), 20)
  spendLetter(s)
  assert.equal(letterGain(s, 8, 200), 0)
  const name = nameIn(s, 8)
  present(s)
  assert.equal(nameIn(s, 8), name)
})
test('A name raised during a call changes prices on the next call', () => {
  const { s } = start(9)
  visit(s)
  for (const kind of ['quay', 'roof', 'sight', 'craft', 'stores']) vouch(s, kind)
  assert.equal(trusted(s, 9, 3), false)
  s.ship.trade.legs++
  assert.equal(trusted(s, 9, 3), true)
  s.ship.hull = 40
  vouch(s, 'quay')
  s.ship.trade.legs++
  present(s)
  assert.equal(s.ship.hull, 100)
})
test('The other voyages keep no letter', () => {
  const g = new Game({ ...newRun(1, 1679), port: 1 })
  assert.equal(vouch(g.s, 'quay'), false)
  assert.equal(lead(g.s), null)
  assert.equal(nearSight(g.s), undefined)
  assert.equal(g.s.regard, undefined)
})
for (const { id, name } of entries) {
  test(name + ' · every landmark can be reached, read once and marked', () => {
    const g = start(id),
      s = g.s
    assert.ok(sightsIn(id).length)
    for (const q of sightsIn(id)) {
      Object.assign(s, { x: q.point.x, z: q.point.z, goal: q.goal })
      assert.equal(target(s).goal, q.goal)
      assert.ok(nearSight(s))
      assert.ok(q.about && q.top > 0)
    }
  })
  test(name + ' · leads run from the first job to the letter without repeating a kind', () => {
    const { s } = start(id)
    const kinds = []
    for (let n = 0; n < 3; n++) {
      const next = follow(s)
      assert.ok(next && next.kind !== 'sail')
      assert.ok(!kinds.includes(next.kind))
      kinds.push(next.kind)
      assert.equal(s.goal, next.goal)
      const mark = target(s)
      assert.ok(mark && dist(s, mark) < 260)
      Object.assign(s, { x: mark.x, z: mark.z })
      vouch(s, next.kind)
      if (next.kind === 'sight') s.goal = 'auto'
    }
    assert.equal(lead(s).kind, 'sail')
    assert.equal(lead(s).goal, 'market')
    s.ship.trade.lots.push({ id: 1, key: 'pepper', from: id })
    assert.equal(lead(s).goal, 'outward')
  })
}
test('A lead leaves an errand under way alone', () => {
  const { s } = start(7, { goal: 'door-7-1' })
  s.errand = { to: 'x' }
  vouch(s, 'craft', 'Jivan')
  follow(s)
  assert.equal(s.goal, 'door-7-1')
  s.errand = null
  follow(s)
  assert.notEqual(s.goal, 'door-7-1')
})
test('Pressing E by a landmark takes you up it, and finding what you look for adds the seal', () => {
  const g = start(4),
    s = g.s
  const calls = []
  const emit = g.emit.bind(g)
  g.emit = (k, v) => (calls.push([k, v]), emit(k, v))
  const q = sightsIn(4).find((q) => {
    Object.assign(s, { x: q.point.x, z: q.point.z })
    return g.action?.[1] === 'sight'
  })
  assert.ok(q)
  g.press('e')
  assert.ok(calls.some(([k]) => k === 'sight'))
  assert.equal(visit(s).seals.length, 0)
  const o = g.outlook
  assert.ok(o.target.name)
  let time = 0
  while (!tickOutlook(o, 1 / 60, Math.sign(o.off ?? 0)) && time < 12) time += 1 / 60
  assert.ok(time > 1.5 && time < 6, 'found after ' + time.toFixed(1) + ' s')
  sighted(g, q)
  assert.ok(s.regard.seen.length === 1 && s.regard.seen[0].startsWith('4-'))
  assert.equal(visit(s).seals[0].kind, 'sight')
})
test('Every landmark has something to look for and room for people beside it', () => {
  let peopled = 0,
    total = 0
  for (const { id } of entries) {
    const { s } = start(id)
    for (const q of sightsIn(id)) {
      const list = thingsFrom(s, q)
      assert.ok(list.length, q.name)
      assert.ok(!list.some((o) => o.name === q.name && o.gap < 13))
      assert.ok(climbUp(s, q).target, q.name)
      total++
      const pair = idlers(id, q)
      if (!pair) continue
      peopled++
      for (const p of pair) assert.ok(dist(p, q.point) > 1.6, q.name)
    }
  }
  assert.ok(peopled > total * 0.8, peopled + ' of ' + total)
})
test('Standing still finds nothing, and each new visit has something to look for again', () => {
  const g = start(7),
    { s } = g
  const q = sightsIn(7)[0]
  const o = climbUp(s, q)
  for (let k = 0; k < 900; k++) assert.ok(!tickOutlook(o, 1 / 60))
  sighted(g, q)
  assert.ok(!unseen(s, q.key))
  s.ship.trade.legs++
  assert.ok(unseen(s, q.key))
})
test('Quay wages earn a seal', () => {
  const { s } = start(6)
  Object.assign(s, stations(s).clerk)
  assert.ok(quayDeal(s, 'boat'))
  Object.assign(s, stations(s).boat)
  assert.ok(quayDeal(s, 'check'))
  Object.assign(s, stations(s).clerk)
  assert.ok(quayDeal(s, 'collect'))
  assert.ok(account(s).settled)
  assert.equal(visit(s).seals[0].kind, 'quay')
})

test('landmark names read well inside a sentence', async () => {
  const { landmark } = await import('../src/goodname.js')
  for (const [name, said] of [
    ['Temple of the brokers', 'the temple of the brokers'],
    ['Mosque of Khudawand Khan', 'the Mosque of Khudawand Khan'],
    ['The Gunongan', 'the Gunongan'],
    ['Porters’ banyan', 'the porters’ banyan'],
    ['Sé Cathedral', 'the Sé Cathedral'],
    ['St Cajetan', 'St Cajetan'],
    ['Mannar fort', 'Mannar fort'],
    ['your boat', 'your boat'],
  ])
    assert.equal(landmark(name), said)
})
