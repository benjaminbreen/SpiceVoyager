// One cast for the whole game. Every person the player deals with is here,
// with a role that existed in their port. See DESIGN.md, rules 2 and 3.
//
// The named residents and dealers come from factors.js. This file adds the
// officer each port's ruler set over its harbour, and one way to look anyone
// up. All names are invented. An office is from the record where it gives a
// source, and is `unchecked` where no source was read.
import { actors, familyOf } from './factors.js'
import { entries } from './gazetteer.js'

// Each row: name, title, what the office is, the share of a cargo's value
// owed on landing in hundredths, the source for the title, and the source for
// the rate. A source is given only where the passage was read. Without one the
// title or the rate is the game's own and the page says so.
//
// Leads that were not read in the source, for Ben to check:
// Goa: 10 in the hundred on entry in 1661 (Junta da Real Fazenda, vol. 3) and
//   Pearson, Merchants and Rulers in Gujarat, p. 43; Ames, Renascent Empire?,
//   p. 123 has 7.125 from 1569.
// Mozambique: 5 on private goods in 1673-80, 20 from 1681 (Ames, pp. 190-1).
// Mombasa: 6 and 1 for the fort by the regimento of 1594 (Boxer and Azevedo,
//   Fort Jesus, pp. 27, 41).
// Muscat: a "Shawbunder of the port" in 1659 (English Factories 1655-60).
// Surat: private merchants paid "as much as 4 and 5 per cent" (Tavernier, in
//   Sen's notes to Thevenot and Careri).
// Aceh: "Shabandares" in Bowrey; ships from Coromandel paid 5 in the 1640s and
//   European ships 6.25 (Ito, The World of the Adat Aceh, pp. 287-8).
// Batavia: "sabandar en licentmeester"; cloth paid 10 in and other goods 5 by
//   the tariff of 1671 (Nederlandsch-Indisch Plakaatboek, vol. 2, pp. 535-44).
// Lahari Bandar: nothing found for the office or the rate.
const love = 'H. D. Love, Vestiges of Old Madras (1913), vol. 1'
const offices = [
  [
    'Hendrik',
    'Company chief',
    'the Dutch Company’s head at Mannar, who answers to the commander at Jaffna',
    7.5,
    'The memoir Hendrick Zwaardecroon, commander at Jaffna, wrote for his council in 1697 (translated by Sophia Pieters, Colombo, 1911) speaks of “the Opperhoofd and the Council at Manaar”.',
    'The same memoir gives “the usual Customs duty of the Alphandigo, which is 7½ per cent”, charged on goods sent out by sea, and says the customs were let to a tax farmer. No rate was found for the 1670s.',
  ],
  ['Lourenço', 'customs judge', 'the judge of the customs house, the alfândega, on the Mandovi', 5],
  ['Mir Qasim', 'shahbandar', 'the officer set over the harbour and its foreign merchants', 4],
  ['Estêvão', 'customs factor', 'the Crown’s factor at the island’s customs house', 5],
  ['Simão', 'customs factor', 'the Crown’s factor at the customs house under the fort', 5],
  [
    'Ali',
    'customs officer',
    'the governor’s officer at the customs house, where a merchant’s goods are examined and the duty set',
    5,
    '',
    'John Ovington, A Voyage to Suratt (1696), writing of about 1690: Europeans paid 3 per cent. “The Goods of all other Merchants are Examined, and the Customs stated; which are 5 per Cent.”',
  ],
  [
    'Saif',
    'customs officer',
    'the ruler’s officer at the customs house',
    4,
    '',
    'John Ovington, A Voyage to Suratt (1696), writing of about 1690: the ruler asked only 2 per cent of a shipwrecked captain, “whilst he made other Strangers pay 4”.',
  ],
  [
    'Mirza Baqir',
    'shahbandar',
    'the chief officer of the customs house, whom an English visitor called the king of the port',
    4,
    'John Fryer, who was at Surat in the 1670s, calls the “Shawbunder” the “King of the Port, or Chief Customer” (A New Account of East India and Persia, vol. 1).',
  ],
  [
    'Edmund',
    'Customer',
    'the Company servant, fourth in the council, who collects the sea and land customs',
    3,
    love +
      ': “The Fourth of Council was Choultry Justice and Customer”, and as Customer he “collected the Sea and Land customs”. The sea and land customs were separated in 1684.',
    love +
      ': in 1684 the duty “on goods imported or exported by sea was 3 per cent”, and from 1688 imports paid 5. No rate was found for 1679.',
  ],
  ['Syamsuddin', 'shahbandar', 'the officer set over the harbour and its foreign merchants', 6],
  [
    'Cornelis',
    'shahbandar',
    'the Company’s officer at the customs house, who goes out to each ship that anchors and lists its cargo',
    10,
    'Balthasar Bort, Report on Malacca (1678), gives the orders for the shahbandar: he “must be in the custom-house every day except Sunday”, and goes out to each vessel “to ascertain the cargo”.',
    'Bort’s report: cloth and piece goods pay “10% for import and 5% for export”, by a memorandum of 1668.',
  ],
  ['Willem', 'shahbandar', 'the Company’s officer over foreign shipping and its tolls', 5],
]
export const officers = offices.map(([name, craft, gloss, duty, source = '', rated = ''], port) => ({
  key: port + '-o',
  port,
  name,
  craft,
  gloss,
  duty,
  source,
  rated,
  place: 'Customs house',
  authority: entries[port].rule,
  kind: 'officer',
  unchecked: !source,
}))
// What the officer's page says about where its title and rate come from.
export const grounds = (o) =>
  '<p class="caption">' +
  (o.source || 'No source was read for the title of ' + o.craft + ' here.') +
  '</p><p class="caption">' +
  (o.rated || 'The rate of ' + o.duty + ' in the hundred is the game’s own.') +
  '</p><p class="caption">' +
  o.name +
  ' is an invented name.</p>'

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
