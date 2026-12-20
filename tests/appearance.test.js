import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appearance, passerby, streetCast } from '../src/appearance.js'
import { actors } from '../src/factors.js'
import { portPlan } from '../src/portPlan.js'
import { overseas } from '../src/gazetteer.js'

test('Every household and street contact keeps its identity after a reload', () => {
  const seeds = new Set()
  for (const [key, a] of Object.entries(actors)) {
    const p = appearance(a)
    assert.deepEqual(appearance(structuredClone(a)), p)
    assert.equal(p.key, key)
    if (a.model) assert.equal(p.id, a.model)
    assert.equal(p.kit.head, p.head)
    assert.ok(p.scale.every((n) => n > 0.76 && n < 1.13))
    assert.ok(['linen', 'madder', 'ajrak', 'pinstripe', 'rosette', 'ikat'].includes(p.pattern))
    assert.ok(!seeds.has(p.seed), key + ' has a duplicate face seed')
    seeds.add(p.seed)
  }
  assert.equal(appearance(actors['4-0']).work, 'coil')
  assert.equal(appearance(actors['3-4']).work, 'vials')
  assert.equal(appearance(actors['1-2']).work, 'papers')
})
test('Passersby vary by voyage, region and occupation', () => {
  for (const { id } of overseas) {
    assert.notDeepEqual(passerby(id, 0, false, 324), passerby(id, 0, false, 415))
    assert.equal(passerby(id, 0, true, 1, true).work, 'bale')
    for (const country of [true, false]) {
      const plan = portPlan(id, country)
      const cast = streetCast(plan, 1679)
      assert.deepEqual(streetCast(plan, 1679), cast)
      assert.equal(cast.length, plan.walks.length)
      assert.ok(cast.every((q) => q.port === id))
      if (country) continue
      assert.ok(new Set(cast.map((q) => q.head)).size >= 3)
      assert.ok(new Set(cast.map((q) => [q.dye, q.cut, q.head].join(' '))).size >= 12)
      for (const [a, b, x, z, shopping] of plan.walks) {
        if (!shopping) continue
        for (let t = 0; t <= 1; t += 0.025) assert.ok(plan.free(a + (x - a) * t, b + (z - b) * t))
      }
    }
  }
})
