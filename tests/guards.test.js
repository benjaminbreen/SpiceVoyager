import test from 'node:test'
import assert from 'node:assert/strict'
import { measure } from './guards.js'

// Pins from the day of the rebuild. Lower a pin when the number falls.
// Raising one means a new screen, handler or way to be paid: read DESIGN.md
// first, and say why in the commit.
const pins = {
  panels: 118,
  actions: 82,
  mainLines: 2638,
  gameLines: 953,
  modules: 177,
  modeFlags: 95,
  paySites: 12,
}
// commerce and trade: a sale. house: the merchant's own cargo. company: a
// captain's order. exchange: single pieces. landfall: a letter carried.
// shipping: dealings with other ships.
const payFiles = [
  'commerce.js',
  'company.js',
  'exchange.js',
  'house.js',
  'landfall.js',
  'shipping.js',
  'trade.js',
]

test('the code has no more screens, handlers, mode flags or pay sites than it did', () => {
  const now = measure()
  for (const [key, pin] of Object.entries(pins))
    assert.ok(now[key] <= pin, key + ' is ' + now[key] + ', pinned at ' + pin)
})
test('silver reaches the player only through the listed modules', () => {
  assert.deepEqual(
    measure().payFiles.filter((f) => !payFiles.includes(f)),
    [],
  )
})
