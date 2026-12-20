import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { Game } from '../src/game.js'
import { newRun, target, priest, ports } from '../src/world.js'
import { actors, stoneIds, validReply } from '../src/factors.js'
import { exchange, valuation, receive, inventory, inspect, brief, quote, conclude } from '../src/exchange.js'
import { makeCounter } from '../server/counter.js'

const id = '1-0'
const setup = (n = 13) => {
  const game = new Game({ ...newRun(1, n), port: 1, coins: 115, bag: { pearl: 2 }, botica: true })
  const s = game.s,
    w = exchange(s)
  const token = stoneIds.find((k) => w.stones[k].owner === 'you')
  const p = w.people[id],
    [local, remote] = p.links
  const ask = (overrides) => receive(s, id, token, 'Can I have your opinion?', reply(overrides))
  return { game, s, w, p, token, local, remote, ask }
}
const reply = (overrides) => ({
  speech: 'The hinge is sound.',
  trust: 0,
  memory: 'I saw a case.',
  feeling: 'relief',
  appraisal: 'none',
  offer: null,
  dispatch: null,
  ...overrides,
})
const trade = (overrides) => ({
  give: 'none',
  giveCount: 0,
  take: 'pearl',
  takeCount: 1,
  pay: 15,
  days: 1,
  ...overrides,
})
const letter = (recipient, subject, opinion = 1) => ({
  recipient,
  subject,
  opinion,
  claim: 'The metal appears to be good.',
})
function advance(s, n) {
  s.ship.day += n
  exchange(s)
}

test('Separate travelers can play without forced discoveries or campaign endings', () => {
  const { game, s, w } = setup()
  assert.deepEqual(w, setup().w)
  assert.notDeepEqual(w, setup(45).w)
  assert.equal(Object.keys(w.people).length, 18)
  assert.equal(target(s).goal, 'market')
  s.goal = 'garden'
  assert.equal(target(s).z, priest.z)
  s.goal = 'stall-1'
  assert.equal(target(s).x, ports[1].market.x)
  s.earned = 700
  s.sold = { bark: 1, bezoar: 1, cinnamon: 1, ambergris: 1 }
  s.visited = [0, 1, 2]
  assert.equal(game.finish(), false)
  assert.equal(s.done, false)
  assert.ok(s.seed)
})

test('Only first-hand observations travel with a speaker, a cut permanently changes the piece', () => {
  const { s, w, token, ask } = setup()
  const item = w.stones[token]
  const clues = (k) => brief(s, k, token).items.find((t) => t.key === token).clues
  assert.deepEqual(Object.keys(clues(id)), ['case'])
  assert.ok(clues('1-1').surface)
  assert.ok(!clues('1-1').core)
  assert.equal(ask({ appraisal: 'paper' }), false)
  assert.equal(ask({ appraisal: 'case' }), true)
  assert.deepEqual(item.found, ['case'])
  assert.equal(inspect(s, id, token, 'weight'), true)
  assert.ok(clues(id).weight)
  assert.ok(!clues('1-1').weight)
  assert.equal(brief(s, '1-1', token).privateMemory, '')
  assert.equal(brief(s, '1-1', token).history.length, 0)
  assert.equal(inspect(s, id, 'D', 'core'), false)
  item.recipe = 'paste'
  const price = valuation(s, id, token)
  assert.ok(inspect(s, id, token, 'core'))
  assert.equal(inspect(s, id, token, 'core'), false)
  assert.match(clues('1-1').core, /Chalky/)
  assert.ok(valuation(s, id, token) < price)
  assert.equal(brief(s, id, token).items.find((t) => t.key === token).recipe, undefined)
  assert.equal(brief(s, id, token).seed, undefined)
})

test('An improvised opinion influences one correspondent, crosses the sea slowly and fades', () => {
  const { s, w, token, local, remote, ask } = setup()
  const price = () => valuation(s, local, token)
  const base = price()
  assert.ok(ask({ dispatch: letter(local, token) }))
  assert.ok(price() > base)
  const raised = price()
  assert.ok(ask({ dispatch: letter(local, token) }))
  assert.equal(price(), raised)
  assert.ok(ask({ dispatch: letter(local, token, -1) }))
  assert.ok(price() < base)
  assert.ok(ask({ dispatch: letter(remote, token) }))
  assert.equal(w.mail.length, 1)
  advance(s, 3)
  assert.equal(brief(s, remote, token).hearsay.length, 0)
  const revived = JSON.parse(JSON.stringify(s))
  advance(revived, 1)
  assert.equal(brief(revived, remote, token).hearsay[0].from, 'Isabel')
  advance(s, 7)
  assert.equal(price(), base)
  assert.equal(w.mail.length, 0)
})
test('A rejected or impossible move leaves no invented evidence, cash or opinion behind', () => {
  const { w, ask, token, local } = setup()
  const original = structuredClone(w)
  for (const o of [
    { trust: 12 },
    { extra: true },
    { speech: ' ' },
    { dispatch: letter(id, token) },
    { dispatch: letter(local, 'E') },
    { appraisal: 'core' },
    { offer: trade({ pay: 420 }) },
    { offer: trade({ take: 'bark', days: 0 }) },
    { offer: trade({ take: 'A' }) },
    { offer: trade({ pay: -70 }) },
    { offer: trade({ takeCount: 0 }) },
    { offer: trade({ takeCount: 1.5 }) },
    { offer: trade({ takeCount: 4 }) },
    { offer: trade({ take: token, takeCount: 2 }) },
    { offer: trade({ give: 'bark', giveCount: 1 }) },
    { offer: trade({ give: 'pearl', giveCount: 1 }) },
  ]) {
    assert.equal(ask(o), false, JSON.stringify(o))
    assert.deepEqual(w, original)
  }
  assert.ok(validReply(reply({ offer: trade() })))
})
test('The model can make a counteroffer. The player alone settles it, exactly once', () => {
  const { s, w, p, token, ask } = setup()
  const cost = p.cash
  assert.ok(ask({ offer: trade({ take: token, pay: 50 }) }))
  assert.ok(ask({ offer: trade({ take: token, pay: 60 }) }))
  assert.equal(w.stones[token].owner, 'you')
  assert.equal(s.coins, 115)
  assert.ok(conclude(s, id, 'promise'))
  assert.equal(ask({ offer: trade() }), false)
  assert.ok(conclude(s, id, 'settle'))
  assert.equal(conclude(s, id, 'settle'), false)
  assert.equal(w.stones[token].owner, id)
  assert.deepEqual(w.stones[token].trail, [{ day: 1, from: 'you', to: id }])
  assert.equal(p.cash, cost - 60)
  assert.equal(s.coins, 175)
  assert.equal(inventory(s, 'you')[token], undefined)
  assert.ok(w.people[p.links[0]].trust > 0)
})
test('Commission scarce goods, reserve stock, suffer the cost of a broken pledge', () => {
  const { s, w, p, ask, local } = setup()
  const prom = trade({ take: 'bark', give: 'pearl', giveCount: 3, pay: 20, days: 8 })
  p.need = 'pearl'
  p.deadline = 2
  assert.ok(ask({ offer: prom }))
  assert.ok(conclude(s, id, 'promise'))
  assert.equal(conclude(s, id, 'settle'), false)
  advance(s, 8)
  assert.ok(p.stock.pearl >= 3)
  assert.ok(p.offer.signed)
  advance(s, 1)
  assert.equal(p.offer, null)
  assert.equal(p.trust, -2)
  const recipient = w.mail.find((m) => m.reputation === -1)?.recipient ?? local
  if (recipient !== local) advance(s, 4)
  assert.equal(w.people[recipient].trust, -1)
  assert.ok(w.people[recipient].heard.some((q) => q.reputation === -1))
  assert.equal(s.coins, 115)
})
test('The market moves even if the player stays out of it', () => {
  let changed = 0
  for (let seed = 1; seed < 12; seed++) {
    const { s, w } = setup(seed)
    advance(s, 28)
    changed += Object.values(w.stones).filter((t) => t.trail.length).length
    for (const p of Object.values(w.people)) {
      assert.ok(p.cash >= 0 && Object.values(p.stock).every((v) => v >= 0))
    }
    assert.deepEqual(s.bag, { pearl: 2 })
    assert.equal(s.coins, 115)
  }
  assert.ok(changed > 0)
})
test('Posted sales and purchases handle both sides holding the same commodity', () => {
  const { s, w, p } = setup()
  const old = p.stock.pearl
  p.offer = { ...quote(s, id, 'pearl'), due: w.day }
  assert.ok(conclude(s, id, 'settle'))
  assert.equal(s.bag.pearl, 1)
  assert.equal(p.stock.pearl, old + 1)
  p.offer = { ...quote(s, id, 'pearl', true), due: w.day }
  assert.ok(conclude(s, id, 'settle'))
  assert.equal(s.bag.pearl, 2)
  assert.equal(p.stock.pearl, old)
  assert.equal(s.sold.pearl, 1)
})
const invoke = async (counter, overrides = {}) => {
  const { s, token } = setup()
  const req = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { context: brief(s, id, token), line: 'What do you make of this case?' },
    ...overrides,
  }
  const res = new EventEmitter()
  let result
  res.setHeader = () => {}
  res.end = (text) => {
    result = { status: res.statusCode, body: JSON.parse(text) }
  }
  await counter(req, res)
  return result
}
test('Server chooses the role and schema. Public configuration never contains the key', async () => {
  const env = { OPENAI_API_KEY: 'unused-test-secret' }
  let sent
  const counter = makeCounter({
    env,
    send: async (url, options) => {
      sent = { url, ...options, body: JSON.parse(options.body) }
      return Response.json({
        status: 'completed',
        output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(reply()) }] }],
      })
    },
  })
  const get = await invoke(counter, { method: 'GET' })
  assert.deepEqual(get.body, { enabled: true, locked: false, model: 'gpt-6-luna' })
  const result = await invoke(counter)
  assert.equal(result.status, 200)
  assert.equal(sent.url, 'https://api.openai.com/v1/responses')
  assert.equal(sent.body.store, false)
  assert.equal(sent.body.text.format.strict, true)
  assert.ok(sent.body.instructions.includes(actors[id].name))
  assert.deepEqual(result.body.turn, reply())
  assert.ok(!JSON.stringify(result).includes(env.OPENAI_API_KEY))
})
test('Unconfigured, private, cross-origin, malformed, over-budget and upstream failures', async () => {
  assert.equal((await invoke(makeCounter({ env: {} }))).status, 503)
  const env = { OPENAI_API_KEY: 'fake' }
  assert.equal((await invoke(makeCounter({ env: { ...env, MONSOON_PLAY_CODE: 'private' } }))).status, 401)
  let count = 0
  const counter = makeCounter({
    env,
    send: async () => {
      count++
      return new Response('private upstream failure', { status: 401 })
    },
  })
  assert.equal(
    (
      await invoke(counter, {
        headers: { 'content-type': 'application/json', origin: 'https://example.com', host: 'elsewhere' },
      })
    ).status,
    403,
  )
  assert.equal((await invoke(counter, { body: { line: 'bad' } })).status, 400)
  assert.equal(count, 0)
  assert.deepEqual((await invoke(counter)).body, { error: 'credentials' })
  for (let i = 0; i < 16; i++) await invoke(counter)
  assert.equal((await invoke(counter)).status, 429)
  const invalid = makeCounter({ env, send: async () => Response.json({ status: 'completed', output: [] }) })
  assert.equal((await invoke(invalid)).body.error, 'incomplete')
})
