// Opt-in integration test. Uses the configured API, never a player's save.
import { loadEnv } from 'vite'
import { EventEmitter } from 'node:events'
import assert from 'node:assert/strict'
import { allPorts } from '../src/coasts.js'
import { buy } from '../src/trade.js'
import { agree } from '../src/bargains.js'
import { Game } from '../src/game.js'
import { newRun } from '../src/world.js'
import { brief, exchange, receive, valuation } from '../src/exchange.js'
import { makeCounter } from '../server/counter.js'
import { actors } from '../src/factors.js'

const env = loadEnv('development', '.', ['OPENAI_API_KEY', 'MONSOON_'])
if (!env.OPENAI_API_KEY) throw Error('Set OPENAI_API_KEY in .env.local before running the live test.')
const counter = makeCounter({
  env,
  send: async (...args) => {
    const res = await fetch(...args)
    if (!res.ok) {
      const body = await res
        .clone()
        .json()
        .catch(() => ({}))
      console.log('API status', res.status, body.error?.type, body.error?.code, body.error?.param)
    }
    return res
  },
})
const freight = process.argv.includes('--freight')
const inland = process.argv.includes('--workshop')
const s = new Game({
  ...newRun(1, 13),
  botica: !freight,
  port: inland ? 7 : 1,
  country: inland,
  coins: 115,
  bag: { pearl: 2 },
  ...(freight ? { port: 8, openVoyage: true, network: true, ...allPorts[8].market } : {}),
}).s
const w = exchange(s),
  token = Object.keys(w.stones).find((t) => w.stones[t].owner === 'you')
const id = freight ? '8-m' : inland ? '7-5' : '1-0',
  local = w.people[id].links[0],
  name = actors[local].name
async function ask(who, line) {
  const context = brief(s, who, token)
  const req = {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-play-code': env.MONSOON_PLAY_CODE?.trim() },
    body: { context, line },
  }
  const res = new EventEmitter()
  let result
  res.setHeader = () => {}
  res.end = (data) => {
    result = JSON.parse(data)
  }
  await counter(req, res)
  assert.equal(res.statusCode, 200, result.error)
  console.log(actors[who].name, result.turn.speech, result.turn.offer, result.turn.dispatch)
  assert.ok(receive(s, who, token, line, result.turn), 'Invalid transaction or observation')
  return result.turn
}
if (freight) {
  assert.ok(buy(s, 20))
  const quote = await ask(
    id,
    'Venkata, I want to fix a price at Aceh for the blue cloth I have aboard. Can your correspondent set aside 43 silver for that one bale?',
  )
  console.log('Proposed freight', quote.freight)
  if (quote.freight) {
    const spoken = w.people[id].history.at(-1).reply
    console.log('In game', spoken)
    assert.ok(spoken.includes('Nur') && spoken.includes(String(quote.freight.silver)))
    assert.ok(agree(s, id))
    assert.equal(s.ship.trade.lots[0].reserved.amount, quote.freight.silver)
  }
} else {
  const before = valuation(s, local, token)
  const one = await ask(
    id,
    inland
      ? 'Hira, why has your shuttle stopped? Would it be worth my while to speak to someone in Surat for you?'
      : 'Look closely at the hinge and the metal on my case. Would you write to ' +
          name +
          ' today with your honest opinion of the workmanship? I want a fair hearing when I bring it round.',
  )
  if (!process.argv.includes('--one')) {
    console.log('Local appraisal before and after', before, valuation(s, local, token))
    const next = one.dispatch?.recipient === local ? local : id
    await ask(
      next,
      'What have you heard about my piece? I might take silver for it today if you will make me a firm offer.',
    )
    assert.equal(w.turn, 2)
  }
}
console.log('Validated live turns', w.turn)
