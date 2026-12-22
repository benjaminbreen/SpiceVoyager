// One cast for the whole game. Every person the player deals with is here,
// with a role that existed in their port. See DESIGN.md, rules 2 and 3.
//
// The named residents and dealers come from factors.js. This file adds the
// officer each port's ruler set over its harbour, and one way to look anyone
// up. All names are invented. An office is from the record where it gives a
// source, and says `unchecked` where no source was read.
import { actors } from './factors.js'
import { entries } from './gazetteer.js'

// `duty` is the share of a cargo's value owed on landing, in hundredths.
// The rates are the game's own figures.
const offices = [
  [
    'Hendrik',
    'Company chief',
    'the Dutch Company’s head at Mannar, who licenses the boats and taxes the fishery',
    5,
  ],
  ['Lourenço', 'customs judge', 'the judge of the customs house, the alfândega, on the Mandovi', 5],
  ['Mir Qasim', 'shahbandar', 'the officer set over the harbour and its foreign merchants', 4],
  ['Estêvão', 'customs factor', 'the Crown’s factor at the island’s customs house', 5],
  ['Simão', 'customs factor', 'the Crown’s factor at the customs house under the fort', 5],
  ['Ali', 'port officer', 'the governor’s officer at the jetty, who boards and lists each ship', 4],
  ['Saif', 'customs officer', 'the governor’s officer at the customs house', 4],
  ['Mirza Baqir', 'shahbandar', 'the officer set over the harbour and the customs house', 4],
  ['Edmund', 'Sea Customer', 'the Company servant who collects the sea customs at the beach', 5],
  ['Syamsuddin', 'shahbandar', 'the officer set over the harbour and its foreign merchants', 6],
  ['Cornelis', 'shahbandar', 'the Company’s officer over the harbour and its tolls', 5],
  ['Willem', 'shahbandar', 'the Company’s officer over foreign shipping and its tolls', 5],
]
export const officers = offices.map(([name, craft, gloss, duty], port) => ({
  key: port + '-o',
  port,
  name,
  craft,
  gloss,
  duty,
  place: 'Customs house',
  authority: entries[port].rule,
  kind: 'officer',
  // No source was read for any of these offices yet. Ben to check.
  unchecked: true,
}))

// What a role lets a person do with the player. The first match wins.
const families = [
  ['fine', /apothecary|goldsmith|jewel|drug|dispensary|perfumer|compounder|surgeon|aromatics|incense/],
  ['dealer', /broker|merchant|dealer|trader|factor|shroff|agent|chandler|shipowner|outfitter|victualler/],
  ['mariner', /pilot|master|boat|ferryman|canoe|lighter|captain/],
  ['resident', /./],
]
export const familyOf = (craft) => families.find(([, test]) => test.test(craft))[0]

export const cast = {}
for (const a of Object.values(actors))
  cast[a.key] = { ...a, kind: a.key.endsWith('-m') ? 'merchant' : familyOf(a.craft) }
for (const o of officers) cast[o.key] = o

export const person = (key) => cast[key]
export const merchantOf = (port) => cast[port + '-m']
export const officerOf = (port) => cast[port + '-o']
export const castOf = (port) => Object.values(cast).filter((p) => p.port === port)
// "Farid · inland factor"
export const roleLine = (p) => p.name + ' · ' + p.craft
