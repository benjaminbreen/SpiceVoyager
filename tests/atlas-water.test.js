import test from 'node:test'
import assert from 'node:assert/strict'
import { entries } from '../src/gazetteer.js'
import { lane } from '../src/seaLanes.js'
import { shore } from '../src/atlasShore.js'
const rings = shore
  .split('Z')
  .filter(Boolean)
  .map((s) =>
    s
      .slice(1)
      .split(' ')
      .map((p) => p.split(',').map(Number)),
  )
function inRing(x, y, pts) {
  let odd = false
  for (let j = 0, k = pts.length - 1; j < pts.length; k = j++) {
    const [u, v] = pts[j],
      [a, b] = pts[k]
    if (v > y !== b > y && x < ((a - u) * (y - v)) / (b - v) + u) odd = !odd
  }
  return odd
}
test('Open-water segments stay off the atlas land polygons', () => {
  const seen = new Set()
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++) {
      const path = lane(i, j).path
      for (let n = 1; n < path.length; n++) {
        const [u, v] = path[n - 1],
          [a, b] = path[n],
          key = [path[n - 1], path[n]].sort().join(' to ')
        if (seen.has(key)) continue
        seen.add(key)
        const steps = Math.ceil(Math.hypot(u - a, v - b) * 15)
        const onshore = []
        for (let k = 1; k < steps; k++) {
          const f = k / steps,
            x = u + (a - u) * f,
            y = v + (b - v) * f
          // A landing dot can be inland along an estuary on this small-scale map.
          if (
            (n === 1 && Math.hypot(x - u, y - v) < (entries[i].slug === 'lahari' ? 0.6 : 0.25)) ||
            (n === path.length - 1 && Math.hypot(x - a, y - b) < (entries[j].slug === 'lahari' ? 0.6 : 0.25))
          )
            continue
          if (rings.some((r) => inRing((x - 31) * 10, (31 - y) * 10, r)))
            onshore.push([+x.toFixed(2), +y.toFixed(2)])
        }
        assert.deepEqual(onshore, [], key)
      }
    }
})
