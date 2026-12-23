import { districts, housesOf } from './neighbours.js'
import { overseas } from './gazetteer.js'
// Stable addresses connect people to the occupants of playable rooms.
// Their immediate needs, correspondents and stock belong to the save.
import { label, trials } from './lots.js'
export const actors = {}
function register(key, name, place, [craft, goods, eye]) {
  actors[key] = { key, name, place, craft, goods, eye, port: Number(key.split('-')[0]) }
}
register('1-b', 'Bento', 'College garden', ['Jesuit with family in Bahia', 'bark', 'paper'])
register('0-m', 'Ana', 'Mannar landing', ['broker for a boat syndicate', 'pearl', 'weight'])
register('1-m', 'Rosa', 'Rua Direita', ['independent apothecary', 'ambergris', 'core'])
register('2-m', 'Farid', 'Lahari Bandar', ['inland factor', 'bezoar', 'weight'])
for (const p of overseas)
  p.contacts.forEach(([name, craft, place, goods, eye], n) =>
    register(p.id + '-' + (n ? n - 1 : 'm'), name, place, [craft, goods, eye]),
  )
for (const d of districts)
  for (const person of d.people) {
    actors[person.key] = person
  }
for (const port of [0, 1, 2]) for (const person of housesOf(port)) actors[person.key] = person
// What a person's trade lets them do with the player. The first match wins.
// `fine` and `dealer` buy and sell rare goods. A `resident` talks, sells a lot
// at the door if they make one of the port's goods, and may sign on as crew
// if their trade is a ship's trade (company.js). A rice grower or a water
// carrier is a resident, so nobody is sent to one for a pearl or a bezoar.
const families = [
  [
    'fine',
    /apothecar|goldsmith|jewel|pearl driller|drug|dispens|perfumer|compounder|surgeon|aromatic|incense|aloe|Jesuit/i,
  ],
  [
    'dealer',
    /broker|merchant|dealer|trader|factor\b|shroff|agent|chandler|shipowner|outfitter|Company (warehouse )?clerk/i,
  ],
  ['resident', /./],
]
export const familyOf = (craft) => families.find(([, test]) => test.test(craft))[0]
export const dealer = (a) => familyOf(a.craft) !== 'resident'
// Where a marked route leads for a person.
export const goalFor = (k) =>
  k.endsWith('-m') ? 'stall-' + actors[k].port : k === '1-b' ? 'garden' : 'door-' + k
export const commodities = {
  pearl: 'Gulf pearl',
  cinnamon: 'Cinnamon',
  bark: 'Jesuit’s bark',
  bezoar: 'Bezoar',
  ambergris: 'Ambergris',
  camphor: 'Bornean camphor',
  musk: 'Musk pod',
  dragonsblood: 'Dragon’s blood',
  saffron: 'Saffron cake',
  benzoin: 'Almond benzoin',
}
// Single pieces of fine goods. Seven are in play at the start, one of them
// the traveler’s. The rest are places for what the traveler finds and for
// what dealers take in later. Pass the ledger to name one.
export const stoneIds = 'ABCDEFGHIJKLMNOP'.split('')
export const tokens = [...Object.keys(commodities), ...stoneIds]
// What a trade has a use for, so that nobody looks for goods their work does
// not explain. A merchant or broker deals in whatever pays. The goldsmith with
// a bezoar is in the English case of 1603. The other rows are unchecked.
const uses = [
  [/goldsmith/i, ['pearl', 'bezoar'], 'to set in gold'],
  [/jewel/i, ['pearl', 'bezoar']],
  [/pearl driller/i, ['pearl'], 'to drill and string'],
  [/perfum|aromatic|incense|aloe/i, ['ambergris', 'cinnamon', 'camphor', 'musk', 'benzoin']],
  [
    /apothecar|drug|dispens|compounder|surgeon/i,
    ['bezoar', 'bark', 'ambergris', 'cinnamon', 'camphor', 'musk', 'dragonsblood', 'saffron', 'benzoin'],
  ],
]
const useOf = (a) => uses.find(([trade]) => trade.test(a.craft))
export const wantsOf = (a) => useOf(a)?.[1] ?? Object.keys(commodities)
export const purposeOf = (a) => useOf(a)?.[2] ?? ''
export const titleOf = (key, w) => commodities[key] ?? label(w?.stones?.[key])
export const dayOf = (s) => 1 + Math.floor(s.ship.day)
export const contactAt = (s, panel) =>
  panel === 'factor'
    ? s.port + '-' + s.contact
    : panel === 'market'
      ? s.port + '-m'
      : panel === 'talk'
        ? '1-b'
        : s.port + '-' + s.room?.id
// One response can propose any combination of stock, silver and time, and
// independently originate a piece of news for a named correspondent.
const choice = (xs) => ({ type: 'string', enum: xs })
const object = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
})
const optional = (properties) => ({ anyOf: [object(properties), { type: 'null' }] })
const string = { type: 'string' },
  integer = { type: 'integer' }
export const replySchema = object({
  speech: string,
  memory: string,
  trust: { type: 'integer', enum: [-1, 0, 1] },
  feeling: choice(['pride', 'relief', 'worry']),
  appraisal: choice(['none', 'eye', ...Object.keys(trials)]),
  freight: optional({
    action: choice(['reserve', 'witness', 'sample', 'passage']),
    lot: integer,
    silver: integer,
  }),
  offer: optional({
    give: choice(['none', ...tokens]),
    giveCount: integer,
    take: choice(['none', ...tokens]),
    takeCount: integer,
    pay: integer,
    days: integer,
  }),
  dispatch: optional({
    recipient: choice(Object.keys(actors)),
    subject: choice(tokens),
    opinion: { type: 'integer', enum: [-1, 0, 1] },
    claim: string,
  }),
})
function fits(schema, v) {
  if (schema.anyOf) return schema.anyOf.some((x) => fits(x, v))
  if (schema.enum) return schema.enum.includes(v)
  if (schema.type === 'null') return v === null
  if (schema.type === 'object')
    return (
      !!v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      Object.keys(v).length === schema.required.length &&
      schema.required.every((k) => Object.hasOwn(v, k) && fits(schema.properties[k], v[k]))
    )
  return schema.type === 'integer' ? Number.isSafeInteger(v) : typeof v === 'string' && !!v.trim()
}
export function validReply(v) {
  if (
    !fits(replySchema, { freight: null, ...v }) ||
    !!(v.freight && (v.offer || v.freight.lot < 0 || v.freight.silver < 0 || v.freight.silver > 200)) ||
    v.speech.length > 560 ||
    v.memory.length > 250 ||
    v.dispatch?.claim.length > 200
  )
    return false
  const o = v.offer
  if (!o) return true
  return (
    o.days >= 0 &&
    o.days <= 36 &&
    Math.abs(o.pay) <= 500 &&
    o.give !== o.take &&
    ['give', 'take'].every((side) => {
      const n = o[side + 'Count']
      return o[side] === 'none' ? n === 0 : n >= 1 && n <= (stoneIds.includes(o[side]) ? 1 : 3)
    }) &&
    (o.give !== 'none' || o.pay > 0) &&
    (o.take !== 'none' || o.pay < 0)
  )
}
