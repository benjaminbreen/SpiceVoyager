import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { appearance } from '../src/appearance.js'
import { actors } from '../src/factors.js'
import { faceOf } from '../src/faces.js'
import { headOf } from '../src/figure.js'
import { people } from '../src/world.js'

test('residents keep their own faces when their clothes or detail level changes', () => {
  const cast = new Set()
  for (const person of Object.values(actors)) {
    const look = appearance(person)
    const first = faceOf(look.id, look.seed, look)
    const street = faceOf(look.id, look.seed, { ...look, head: 'cap', street: true })
    assert.deepEqual(first, street)
    const shape = JSON.stringify([first.jaw, first.eye, first.nose])
    assert.ok(!cast.has(shape), look.key)
    cast.add(shape)
  }
})

test('each traveller can blink, look around and speak without rebuilding the head', () => {
  for (const [id, person] of people.entries()) {
    const face = person.figure?.face ?? faceOf(id, 0)
    const { eyes, pupils, mouth, articulate } = headOf(new T.Group(), person, face)
    assert.equal(eyes.length, 2)
    for (const [i, eye] of eyes.entries()) {
      assert.equal(pupils[i].parent, eye)
      let draws = 0
      eye.traverse((o) => {
        if (!o.isMesh) return
        draws++
        for (const name of ['position', 'normal', 'color'])
          assert.ok(o.geometry.attributes[name].array.every(Number.isFinite), person.name)
      })
      assert.equal(draws, 2)
      const before = pupils[i].getWorldPosition(new T.Vector3())
      pupils[i].position.x = 0.005
      const gaze = pupils[i].getWorldPosition(new T.Vector3())
      assert.ok(gaze.x > before.x)
      const bounds = new T.Box3().setFromObject(eye)
      eye.scale.y = 0.1
      const blink = new T.Box3().setFromObject(eye)
      assert.ok(blink.max.y - blink.min.y < (bounds.max.y - bounds.min.y) / 3)
    }
    const pos = mouth.geometry.attributes.position
    const rest = pos.array.slice()
    articulate(1, 0.6, 0.8)
    assert.equal(mouth.geometry.attributes.position, pos)
    assert.ok(pos.array.every(Number.isFinite))
    assert.notDeepEqual(pos.array, rest)
  }
})
