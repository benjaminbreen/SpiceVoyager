import test from 'node:test'
import assert from 'node:assert/strict'
import { heap, heaped, purse, rolled } from '../src/silver.js'

test('The heap of silver grows with the purse and is never without a coin', () => {
  let last = 0
  for (const n of [0, 5, 20, 60, 200, 400, 1000, 5000]) {
    const coins = heap(n).match(/class="face"/g).length
    assert.equal(coins, Math.max(1, heaped(n)))
    assert.ok(coins >= last)
    last = coins
  }
  assert.match(heap(0), /heap none/)
  assert.match(purse(320, 'Huda has'), /aria-label="Huda has 320 silver"/)
})

test('Only the digits that changed roll, lined up from the right', () => {
  assert.deepEqual(rolled(420, 426), [
    ['4', '4'],
    ['2', '2'],
    ['6', '0'],
  ])
  assert.deepEqual(rolled(96, 143), [
    ['1', ''],
    ['4', '9'],
    ['3', '6'],
  ])
  assert.deepEqual(rolled(100, 96), [
    ['9', '0'],
    ['6', '0'],
  ])
})
