import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { daylight, hourOf } from '../src/daylight.js'
import { roomLight } from '../src/lamplight.js'
import { household, kitchenHour } from '../src/hearths.js'
import { ports } from '../src/world.js'
import { lodge } from '../src/coasts.js'

test('Households share the voyage clock but light their fires at different times', () => {
  assert.equal(kitchenHour(hourOf({ ship: { day: 0 } })), 1)
  assert.ok(kitchenHour(5.8, 0) < kitchenHour(5.8, 1))
  assert.ok(kitchenHour(15) < kitchenHour(12))
  assert.ok(kitchenHour(19) > kitchenHour(21))
  assert.equal(kitchenHour(0), 0)
  assert.equal(roomLight(daylight(12)), 0)
  assert.ok(roomLight(daylight(20)) > roomLight(daylight(1)))
  assert.ok(roomLight(daylight(5)) > roomLight(daylight(1)))
  assert.equal(roomLight(daylight(24)), roomLight(daylight(0)))
})

test('Town and village use one set of shades and wisps at a time', () => {
  const scene = new Scene()
  for (const [i, p] of ports.entries()) {
    for (const site of [p, lodge(i)]) {
      const render = (hour) => household(scene, i, site, daylight(hour), { rain: 0 }, 6, 0.1, true)
      render(8)
      const root = scene.getObjectByName('Household hours')
      assert.equal(scene.children.length, 1)
      assert.equal(root.children.length, 2)
      const smoke = root.getObjectByName('Kitchen smoke')
      assert.ok(smoke.visible && smoke.geometry.instanceCount > 0)
      assert.ok(smoke.geometry.instanceCount <= smoke.geometry.attributes.wisp.count)
      const first = smoke.geometry.attributes.origin.array.slice(0, 4)
      render(23)
      assert.equal(smoke.visible, false)
      render(8)
      assert.equal(scene.getObjectByName('Kitchen smoke'), smoke)
      assert.deepEqual(smoke.geometry.attributes.origin.array.slice(0, 4), first)
    }
  }
})
