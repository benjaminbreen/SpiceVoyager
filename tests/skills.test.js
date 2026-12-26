import test from 'node:test'
import assert from 'node:assert/strict'
import * as k from '../src/skills.js'
import { priceAt } from '../src/commerce.js'
import { capacityOf } from '../src/hold.js'
import { schedule } from '../src/trade.js'
import { attempt } from '../src/lots.js'
import { harm } from '../src/survival.js'
import { people } from '../src/world.js'
import { start } from './script.js'

const order = Object.keys(k.branches)
const grow = (s, n) => {
  while (k.level(s) < n) k.earn(s, 50, 'Practice')
}

test('Every branch has a first skill, two that follow it and a last one, each with a plain sentence', () => {
  const all = order.flatMap((b) => k.branches[b].skills)
  assert.deepEqual([...all].sort(), Object.keys(k.skills).sort())
  for (const b of order) assert.equal(k.branches[b].skills.length, 4)
  for (const [name, does] of Object.values(k.skills)) {
    assert.ok(name.length < 20, name)
    assert.match(does, /\.$/)
  }
})

test('Each traveler starts with eleven points and two skills, and is best at something different', () => {
  const best = people.map((_, id) => {
    const n = order.map((b) => k.ability({ id }, b))
    assert.equal(
      n.reduce((a, b) => a + b),
      11,
    )
    assert.equal(Object.keys(k.skills).filter((x) => k.has({ id }, x)).length, 2)
    return n.join()
  })
  assert.equal(new Set(best).size, people.length)
  // What the title says of each of them stays true.
  assert.equal(k.jumps({ id: 0 }), 2)
  assert.equal(k.gustTime({ id: 1 }, 1.45), 2 * 1.45)
  assert.ok(Math.abs(k.salesSkill({ id: 2 }) - 1.1) < 1e-9)
})

test('Experience brings levels, a level brings one skill, and the skill raises its ability', () => {
  const s = { id: 0 }
  assert.equal(k.level(s), 1)
  assert.equal(k.barred(s, 'hands'), 'Reach level 2')
  assert.equal(k.learn(s, 'hands'), false)
  assert.equal(k.earn(s, k.step(1) - 1, 'Sale'), false)
  assert.equal(k.earn(s, 1, 'Sale'), true)
  assert.equal(k.level(s), 2)
  assert.equal(k.unspent(s), 1)
  const before = k.ability(s, 'sailing')
  assert.ok(k.learn(s, 'hands'))
  assert.equal(k.ability(s, 'sailing'), before + 1)
  assert.equal(k.unspent(s), 0)
  assert.equal(k.barred(s, 'hands'), 'Learned')
  // One skill for one level.
  assert.equal(k.learn(s, 'gust'), false)
})

test('A skill waits for the one before it. The last of a branch opens from either side', () => {
  const s = { id: 0 }
  grow(s, 6)
  assert.equal(k.barred(s, 'gust'), 'Learn Quick hands first')
  assert.equal(k.barred(s, 'monsoon'), 'Learn Quick hands first')
  k.learn(s, 'hands')
  assert.equal(k.barred(s, 'monsoon'), 'Learn Long gust or Lead line first')
  k.learn(s, 'lead')
  assert.equal(k.barred(s, 'monsoon'), null)
})

test('There are more skills than levels, and experience stops at the top', () => {
  const s = { id: 2, ship: { trade: {} } }
  grow(s, k.TOP)
  let n = 0
  for (let key; (key = Object.keys(k.skills).find((x) => !k.barred(s, x))); n++) k.learn(s, key)
  assert.equal(n, k.TOP - 1)
  assert.ok(Object.keys(k.skills).some((x) => !k.has(s, x)))
  for (const b of order) assert.ok(k.ability(s, b) <= k.MOST)
  const xp = s.craft.xp
  k.earn(s, 500, 'Sale')
  assert.equal(s.craft.xp, xp)
  assert.equal(
    k.barred(
      s,
      Object.keys(k.skills).find((x) => !k.has(s, x) && !/first/.test(k.barred(s, x))),
    ),
    'No more skills to choose',
  )
})

test('The first time counts once', () => {
  const s = { id: 0 }
  assert.ok(k.once(s, 'port-3', 15, 'New port'))
  assert.equal(k.once(s, 'port-3', 15, 'New port'), false)
  assert.equal(s.craft.xp, 15)
})

test('What is learned changes the voyage: prices, days, the hold, the iron and harm', () => {
  const g = start(0)
  const s = g.s
  s.craft = { xp: 0, got: [], once: [] }
  const days = schedule(s, 1, false).days,
    price = priceAt(s, 3, 6, 100),
    room = capacityOf(s.ship.trade)
  s.craft.got = ['hands', 'gust', 'monsoon', 'measure', 'drugs']
  assert.equal(schedule(s, 1, false).days, Math.max(3, days - 2))
  // Cordials are a drug, so both skills and the point of trading count.
  assert.ok(priceAt(s, 3, 6, 100) > price * 1.1)
  grow(s, 8)
  s.craft.got = ['measure', 'customs']
  assert.ok(k.learn(s, 'stowage'))
  assert.equal(capacityOf(s.ship.trade), room + 1)
  const stone = () => ({ kind: 'bezoar', weight: 8, core: 8, flaw: 'none', found: [] })
  const marked = stone(),
    clean = stone(),
    paste = { ...stone(), flaw: 'padded' }
  attempt(marked, 'iron')
  attempt(clean, 'iron', true)
  attempt(paste, 'iron', true)
  assert.deepEqual([marked.clean, clean.clean, paste.clean], [undefined, true, undefined])
  s.life = { health: 100, breath: 100, losses: 0, records: {}, ammo: 9 }
  s.craft.got = ['drugs', 'iron', 'physic']
  harm(g, 30, 'a fall')
  assert.equal(s.life.health, 80)
})
