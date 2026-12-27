import test from 'node:test'
import assert from 'node:assert/strict'
import { pull, around } from '../src/wake.js'

// A look half way between two cells reads the mean of both.
const between = (at, k) => (Math.abs(at) % 1 ? Math.cos(k / 2) : 1)
// How hard the water pulls back against a wave with this many radians to a cell.
const strength = (x, z) =>
  pull.reduce((sum, row) => {
    const places = around(row)
    const mean = places.reduce((s, [a, b]) => s + Math.cos(x * a + z * b) * between(a, x) * between(b, z), 0)
    return sum + row[2] * (1 - mean / places.length)
  }, 0)

test('Waves on the water travel as they do over deep water, the same in every direction', () => {
  for (let k = 0.25; k <= 2.5; k += 0.05)
    for (let a = 0; a <= Math.PI / 4; a += Math.PI / 24) {
      const ratio = strength(k * Math.cos(a), k * Math.sin(a)) / k
      assert.ok(ratio > 0.86 && ratio < 1.17, `${k.toFixed(2)} at ${a.toFixed(2)}: ${ratio}`)
    }
})
test('The water never gains strength, whatever the frame rate', () => {
  let most = 0
  for (let x = 0; x <= Math.PI; x += Math.PI / 48)
    for (let z = 0; z <= Math.PI; z += Math.PI / 48) {
      const s = strength(x, z)
      assert.ok(s > -1e-9)
      most = Math.max(most, s)
    }
  // The longest step is 1/45 of a second. Each view has its own width of water,
  // number of cells and haste. Above 4 a step would overshoot and grow.
  for (const [wide, cells, haste] of [
    [32, 512, 1.15],
    [26, 256, 1.15],
    [64, 512, 2.2],
    [96, 512, 2.2],
    [72, 256, 2.2],
  ])
    assert.ok((9.8 * haste ** 2 * most) / (wide / cells) / 45 ** 2 < 1)
})
test('Each place is looked at once, and every one has its opposite', () => {
  const all = pull.flatMap(around)
  assert.equal(new Set(all.map(String)).size, all.length)
  for (const [x, z] of all) assert.ok(all.some(([a, b]) => a === -x && b === -z) || !x || !z)
})
