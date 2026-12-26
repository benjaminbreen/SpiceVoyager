import test from 'node:test'
import assert from 'node:assert/strict'
import { bone, joined, skinOf } from '../src/flesh.js'

test('a modelled skin is closed and faces outward', () => {
  const f = joined([bone([0, 0, 0], [3, 0, 0], 1, 0.7), bone([0, 0, 0], [0, 3, 0], 1, 0.7)], 0.6)
  const work = skinOf(f, [-2, -2, -2], [5, 5, 2], 0.25, () => [1, 1, 1])
  let step
  do step = work.next()
  while (!step.done)
  const { index, attributes } = step.value,
    p = attributes.position,
    edges = new Map()
  let volume = 0
  for (let i = 0; i < index.count; i += 3) {
    const t = [0, 1, 2].map((k) => index.getX(i + k)),
      [a, b, c] = t.map((k) => [p.getX(k), p.getY(k), p.getZ(k)])
    volume +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6
    for (let k = 0; k < 3; k++) {
      const e = [t[k], t[(k + 1) % 3]]
      edges.set(e.join(), (edges.get(e.join()) ?? 0) + 1)
    }
  }
  for (const e of edges.keys()) assert.ok(edges.has(e.split(',').reverse().join()), 'no open edge')
  assert.ok(volume > 10 && volume < 25, `volume ${volume}`)
})
