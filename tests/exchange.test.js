import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { Game } from '../src/game.js'
import { newRun, target, priest, ports } from '../src/world.js'
import { actors, stoneIds, validReply } from '../src/factors.js'
import {
  exchange,
  valuation,
  receive,
  inventory,
  inspect,
  brief,
  quote,
  conclude,
  errand,
  send,
} from '../src/exchange.js'
import { appraise, free, label, mint } from '../src/lots.js'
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

test('A dealer checks what is on the counter. Only padding stays hidden, until water shows it', () => {
  const { s, w, token, ask } = setup()
  const item = w.stones[token]
  const told = (k) => brief(s, k, token).items.find((t) => t.key === token)
  const clues = (k) => told(k).clues
  assert.equal(item.kind, 'bezoar')
  // The goldsmith weighs and blows like anyone. The Jesuit apothecary also has an eye for drugs.
  assert.deepEqual(Object.keys(clues(id)), ['weigh', 'blow'])
  assert.deepEqual(Object.keys(clues('1-1')), ['weigh', 'blow', 'eye'])
  assert.equal(ask({ appraisal: 'steep' }), false)
  assert.equal(ask({ appraisal: 'weigh' }), true)
  assert.equal(inspect(s, id, token, 'weigh'), true)
  assert.deepEqual(item.found, ['weigh'])
  assert.equal(brief(s, '1-1', token).privateMemory, '')
  assert.equal(brief(s, '1-1', token).history.length, 0)
  // Another's piece cannot be steeped, and a pin is no trial of a bezoar.
  const theirs = stoneIds.find((k) => w.stones[k].owner === id)
  assert.equal(inspect(s, id, theirs, 'weigh'), true)
  assert.equal(inspect(s, id, theirs, 'steep'), false)
  assert.equal(inspect(s, id, token, 'pin'), false)
  Object.assign(item, { weight: 7, said: 7, flaw: 'padded', core: 3 })
  const price = valuation(s, id, token)
  // A buyer pays less for the doubt, and nothing like full price for a large untried stone.
  assert.ok(price < appraise(item, free('bezoar'), { warranted: true }) * 0.7)
  assert.ok(inspect(s, id, token, 'steep'))
  assert.equal(inspect(s, id, token, 'steep'), false)
  assert.match(clues(id).steep, /coats came away.*weighs 3 drams/)
  assert.equal(item.weight, 3)
  assert.ok(valuation(s, id, token) < price)
  assert.equal(told(id).condition, 'steeped')
  for (const hidden of ['flaw', 'core', 'weight', 'witnesses', 'warrant'])
    assert.equal(told(id)[hidden], undefined)
  assert.equal(brief(s, id, token).seed, undefined)
})
test('Let the buyer beware: a seller asks on their word until the traveler checks', () => {
  const { s, w } = setup()
  const put = (k, owner, kind, over) =>
    (w.stones[k] = { ...mint(() => 0.5, { id: k, owner, kind, own: true, weight: 8 }), ...over })
  w.people[id].cash = 5000
  s.coins = 5000
  const ask = (k) => -quote(s, id, k, true).pay
  // Short weight.
  put('N', id, 'bezoar', { weight: 8, said: 10, steeped: true })
  let before = ask('N')
  inspect(s, id, 'N', 'weigh')
  assert.ok(ask('N') < before * 0.7)
  // Paste throughout: the seller knows, and says nothing to a stranger.
  put('N', id, 'bezoar', { flaw: 'paste', core: 0 })
  before = ask('N')
  assert.ok(valuation(s, id, 'N') < before / 10)
  inspect(s, id, 'N', 'blow')
  assert.ok(ask('N') < before / 5)
  // A pearl shown in a poor light is sold as white and round.
  put('N', id, 'pearl', { water: 'yellowish', shape: 'baroque' })
  before = ask('N')
  inspect(s, id, 'N', 'light')
  assert.ok(ask('N') < before / 4)
  // Pale ambergris mixed with gypsum.
  put('N', id, 'ambergris', { colour: 'pale grey', heft: 'heavy', flaw: 'gypsum' })
  before = ask('N')
  inspect(s, id, 'N', 'weigh')
  assert.equal(ask('N'), before)
  inspect(s, id, 'N', 'pin')
  assert.ok(ask('N') < before / 5)
  // Someone who trusts the traveler names what they believe it is worth, unasked.
  put('N', id, 'bezoar', { flaw: 'paste', core: 0 })
  w.people[id].trust = 2
  assert.ok(ask('N') < 20)
  // The same goods cannot be passed to a dealer. Whatever is offered is checked.
  put('O', 'you', 'bezoar', { flaw: 'paste', core: 0 })
  assert.ok(quote(s, id, 'O').pay < 20)
  assert.equal(quote(s, id, 'O', false, true), null)
  put('O', 'you', 'pearl', { water: 'yellowish', shape: 'baroque' })
  assert.ok(quote(s, id, 'O').pay < quote(s, id, 'pearl').pay * 3)
})
test('A warranted stone is paid for in full, and comes back if it sheds its coats', () => {
  const run = (over, coins = 5000) => {
    const { s, w, p } = setup()
    w.stones.N = {
      ...mint(() => 0.5, {
        id: 'N',
        owner: 'you',
        kind: 'bezoar',
        own: true,
        weight: 8,
        place: 'Goa',
        by: 'a dealer upriver',
      }),
      ...over,
    }
    p.cash = 5000
    s.coins = coins
    return { s, w, p }
  }
  let { s, w, p } = run({})
  const plain = quote(s, id, 'N'),
    bond = quote(s, id, 'N', false, true)
  assert.ok(bond.warrant)
  assert.equal(plain.warrant, undefined)
  // A stranger pays about half for an untried ounce. A warranty brings the rest.
  assert.ok(bond.pay > plain.pay * 1.6, plain.pay + ' ' + bond.pay)
  assert.equal(bond.pay, Math.round(320 * 0.78))
  p.offer = { ...bond, due: w.day }
  assert.ok(conclude(s, id, 'settle'))
  assert.deepEqual(w.stones.N.warrant, { to: id, pay: bond.pay })
  assert.match(w.log.at(-1).text, /warranted sound/)
  const trust = p.trust
  advance(s, 12)
  // The stone was sound. It stood the water and the seller's word is worth more.
  assert.equal(w.stones.N.owner, id)
  assert.equal(w.stones.N.steeped, true)
  assert.equal(w.stones.N.warrant, undefined)
  assert.equal(s.coins, 5000 + bond.pay)
  assert.ok(p.trust > trust)
  assert.ok(
    w.log.some((row) =>
      /Isabel steeped the bezoar of 1 ounce you warranted\. It stood the water/.test(row.text),
    ),
  )

  // A padded stone comes back as its core, and the money goes back too.
  ;({ s, w, p } = run({ flaw: 'padded', core: 4 }))
  p.offer = { ...quote(s, id, 'N', false, true), due: w.day }
  assert.ok(conclude(s, id, 'settle'))
  assert.equal(s.sold.bezoar, 1)
  advance(s, 12)
  assert.equal(w.stones.N.owner, 'you')
  assert.equal(w.stones.N.weight, 4)
  assert.equal(s.coins, 5000)
  assert.equal(s.sold.bezoar, 0)
  assert.ok(p.trust <= -1)
  assert.ok(
    w.mail.some((m) => m.reputation === -1) || w.people[p.links[0]].heard.some((h) => h.reputation === -1),
  )
  assert.match(
    w.tidings.join(' '),
    /you warranted\. .*coats came away.* Isabel sent it back and took 250 silver\./,
  )
  // Isabel will not take the traveler's warranty again for now.
  assert.equal(quote(s, id, 'N', false, true), null)

  // With the silver spent, the debt costs every bit of trust.
  ;({ s, w, p } = run({ flaw: 'padded', core: 4 }))
  p.offer = { ...quote(s, id, 'N', false, true), due: w.day }
  conclude(s, id, 'settle')
  s.coins = 40
  advance(s, 12)
  assert.equal(s.coins, 0)
  assert.equal(p.trust, -4)
  assert.match(w.tidings.join(' '), /took 40 silver of the 250 owed/)

  // Sold as it was, a padded stone stays sold. The buyer only thinks the less of the seller.
  ;({ s, w, p } = run({ flaw: 'padded', core: 4 }))
  const before = p.trust
  p.offer = { ...quote(s, id, 'N'), due: w.day }
  conclude(s, id, 'settle')
  const got = s.coins
  advance(s, 40)
  assert.equal(w.stones.N?.owner === 'you', false)
  assert.equal(s.coins, got)
  assert.ok(w.log.some((row) => /you sold as it was/.test(row.text)) || w.stones.N === undefined)
  assert.ok(p.trust <= before + 1)
  // Proven stones leave nothing to warrant.
  ;({ s, w, p } = run({ steeped: true }))
  assert.equal(quote(s, id, 'N', false, true), null)
})
test('A stone that was paste throughout lies on the counter a day as a lump, then is thrown out', () => {
  const { s, w, token } = setup()
  Object.assign(w.stones[token], { weight: 6, said: 6, flaw: 'paste', core: 0, found: [] })
  assert.ok(inspect(s, id, token, 'steep'))
  assert.equal(label(w.stones[token]), 'Lump of paste')
  // The counter moves on a day when a stone is steeped. The lump is still there to be seen.
  advance(s, 1)
  assert.equal(w.stones[token].weight, 0)
  assert.equal(quote(s, id, token), null)
  advance(s, 1)
  assert.equal(w.stones[token], undefined)
})

test('Stock turns over, and a practised dealer has already steeped the sound stones', () => {
  let steeped = 0,
    sound = 0,
    arrived = 0
  for (let seed = 1; seed < 40; seed++) {
    const { s, w } = setup(seed * 37)
    // Seven pieces at the start, three of them bezoars.
    assert.equal(stoneIds.filter((k) => w.stones[k]).length, 7)
    for (const k of stoneIds.filter((k) => w.stones[k])) {
      const item = w.stones[k]
      if (item.kind !== 'bezoar' || item.owner === 'you') continue
      const practised = item.owner !== '1-3'
      if (item.steeped) {
        assert.ok(practised)
        steeped++
      } else if (practised && item.flaw === 'none') sound++
    }
    const first = JSON.stringify(Object.keys(w.stones))
    advance(s, 30)
    arrived += stoneIds.filter((k) => w.stones[k]?.since).length
    assert.ok(stoneIds.filter((k) => w.stones[k]).length <= stoneIds.length)
    assert.ok(first.length)
    for (const item of Object.values(w.stones)) assert.ok(item.weight > 0)
  }
  // An apothecary's untried bezoar is seldom a sound one.
  assert.ok(steeped > sound * 2, steeped + ' ' + sound)
  assert.ok(arrived > 60, String(arrived))
})

test('An improvised opinion influences one correspondent, crosses the sea slowly and fades', () => {
  const { s, w, token, local, remote, ask } = setup()
  // A piece of a kind in demand is worth more, so hold this buyer's want still.
  Object.assign(w.people[local], { need: 'cinnamon', deadline: 99 })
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
    { appraisal: 'steep' },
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
  // This traveler's stone is paste throughout, and no dealer would be fooled. Make it sound.
  Object.assign(w.stones[token], { flaw: 'none', core: w.stones[token].weight })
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
test('A shop that cannot pay for a great piece sends it to a buyer who can', () => {
  const { s, w, p, token } = setup()
  const put = (k, over = {}) =>
    (w.stones[k] = {
      ...mint(() => 0.5, {
        id: k,
        owner: 'you',
        kind: 'bezoar',
        own: true,
        weight: 16,
        place: 'Goa',
        by: 'your own find',
      }),
      ...over,
    })
  // The shop can pay for the dealer's stone, so it makes no errand of it.
  assert.ok(quote(s, id, token))
  assert.equal(errand(s, id, token), null)
  put('N')
  assert.equal(quote(s, id, 'N'), null)
  // Two ounces at 320 the ounce, squared, less the shop's share.
  assert.deepEqual(errand(s, id, 'N'), { pay: Math.round(320 * 4 * 0.85), due: w.day + 6 })
  assert.equal(errand(s, id, 'A'), null)
  assert.ok(send(s, id, 'N'))
  assert.equal(send(s, id, 'N'), false)
  assert.equal(inventory(s, 'you').N, undefined)
  assert.equal(inventory(s, id).N, undefined)
  assert.equal(
    brief(s, id, token).items.some((t) => t.key === 'N'),
    false,
  )
  const trust = p.trust
  advance(s, 5)
  assert.ok(w.stones.N.sale)
  assert.equal(s.coins, 115)
  advance(s, 1)
  assert.equal(w.stones.N, undefined)
  assert.equal(s.coins, 115 + 1088)
  assert.equal(s.sold.bezoar, 1)
  assert.equal(p.trust, Math.min(4, trust + 1))
  assert.match(w.log.at(-1).text, /Isabel’s buyer took your bezoar of 2 ounces · 1088 silver paid to you/)
  assert.deepEqual(w.tidings, [w.log.at(-1).text])

  // A padded stone is tried before it is paid for. It fetches what the core is worth.
  put('O', { flaw: 'padded', core: 8, said: 17 })
  assert.equal(errand(s, id, 'O').pay, Math.round(320 * (17 / 8) ** 2 * 0.85))
  assert.ok(send(s, id, 'O'))
  const before = p.trust
  advance(s, 6)
  assert.equal(s.coins, 115 + 1088 + Math.round(320 * 0.85))
  assert.equal(p.trust, Math.max(-4, before - 2))
  assert.match(
    w.log.at(-1).text,
    /had your bezoar of 2 ounces 1 dram tried\. .*coats came away.* · 272 silver paid to you/,
  )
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
