import test from 'node:test'
import assert from 'node:assert/strict'
import { cast, castOf, officers, merchantOf, officerOf, roleLine } from '../src/cast.js'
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
// DESIGN.md rule 3. An office is either sourced or openly marked as unchecked.
test('Each office carries a source or says it is unchecked', () => {
  for (const o of officers) assert.ok(o.source || o.unchecked === true, o.key)
})
// DESIGN.md rule 2. These stand-ins were how odd jobs reached the player.
test('No one in the cast is a generic stand-in', () => {
  for (const p of Object.values(cast))
    assert.doesNotMatch(p.craft, /^(quay clerk|keeper|agent|host|sorter)$/i, p.key)
})
