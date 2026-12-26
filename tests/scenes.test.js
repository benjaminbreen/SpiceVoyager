import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { portScene } from '../src/portScenes.js'
import { entries } from '../src/gazetteer.js'

const css = readFileSync(new URL('../src/scenes.css', import.meta.url), 'utf8')
// Water, palms, hulls and flags stir in many scenes. The rest belong to one port.
const shared = new Set(['tide', 'back', 'sway', 'afloat', 'flag', 'dawn'])
const movers = (i) =>
  new Set(
    [...portScene(i).matchAll(/ class="([^"]+)"/g)]
      .flatMap(([, c]) => c.split(' '))
      .filter((c) => c !== 'horizonCut'),
  )

test('every port has its own scene, with a movement no other port has', () => {
  const seen = new Set()
  for (const { id, name } of entries) {
    const own = [...movers(id)].filter((c) => !shared.has(c))
    assert.ok(own.length, name + ' has nothing of its own that moves')
    for (const c of own) assert.ok(!seen.has(c), name + ' shares “' + c + '” with another port')
    own.forEach((c) => seen.add(c))
    assert.doesNotMatch(portScene(id), /NaN|undefined/, name)
  }
})

test('everything that is marked to move has a movement', () => {
  for (const { id, name } of entries)
    for (const c of movers(id)) assert.match(css, new RegExp('\\.' + c + '\\b'), name + ': ' + c)
  for (const [, used] of css.matchAll(/animation:[^;]*?\b((?:scene|vista)\w+)/g))
    assert.ok(css.includes('@keyframes ' + used), used + ' is not defined')
})

test('away from the ports the scene is the open sea', () => {
  assert.equal(portScene(-1), portScene(99))
  assert.notEqual(portScene(-1), portScene(3))
})
