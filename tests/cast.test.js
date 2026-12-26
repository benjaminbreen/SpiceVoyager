import test from 'node:test'
import assert from 'node:assert/strict'
import { cast, castOf, officers, merchantOf, officerOf, roleLine, grounds } from '../src/cast.js'
import { entries } from '../src/gazetteer.js'

test('Every port has one named merchant and one named officer', () => {
  for (const { id, name } of entries) {
    assert.ok(merchantOf(id)?.name, name + ' has no merchant')
    assert.ok(officerOf(id)?.name, name + ' has no officer')
    assert.equal(castOf(id).filter((p) => p.kind === 'merchant').length, 1)
    assert.equal(castOf(id).filter((p) => p.kind === 'officer').length, 1)
  }
})
test('Everyone in the cast has a name, a role and a port', () => {
  for (const p of Object.values(cast)) {
    assert.ok(p.name && p.craft && p.port >= 0 && p.port < 12, p.key)
    assert.match(roleLine(p), / · /)
  }
})
test('An officer never shares a name with someone else in the same port', () => {
  for (const o of officers)
    assert.equal(castOf(o.port).filter((p) => p.name === o.name).length, 1, o.name + ' in port ' + o.port)
})
// VISION.md rule 3. An office is either sourced or openly marked as unchecked.
test('Each office carries a source or says it is unchecked', () => {
  for (const o of officers) assert.ok(o.source || o.unchecked === true, o.key)
  // The offices whose title was read in a source, and the rates that were.
  assert.deepEqual(
    officers.filter((o) => !o.unchecked).map((o) => o.port),
    [0, 7, 8, 10],
  )
  assert.deepEqual(
    officers.filter((o) => o.rated).map((o) => [o.port, o.duty]),
    [
      [0, 7.5],
      [5, 5],
      [6, 4],
      [8, 3],
      [10, 10],
    ],
  )
  // The page says which it is.
  assert.match(grounds(officerOf(10)), /Bort/)
  assert.match(grounds(officerOf(9)), /No source was read.*game’s own/)
})
// VISION.md rule 2. These stand-ins were how odd jobs reached the player.
test('No one in the cast is a generic stand-in', () => {
  for (const p of Object.values(cast))
    assert.doesNotMatch(p.craft, /^(quay clerk|keeper|agent|host|sorter)$/i, p.key)
})
