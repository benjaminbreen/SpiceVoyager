import { entries } from './gazetteer.js'

// Named commissions travel separately from ordinary freight and private specimens.
// Water and food are the difference in stores used under each carriage agreement.
export const consignments = [
  [
    'Mannar seed pearls',
    'A paper of the smallest Gulf pearls. The diver’s family wants a share for the man who held the line.',
    'shell',
    '#1c7775',
    '#ffb250',
    28,
    [1, 7],
    -4,
    3,
    'The boat sends water. Feed the guard.',
    'sieve the oyster sweepings',
    'chips of shell',
  ],
  [
    'Cased Goa stone',
    'The silver case opens on a manufactured bezoar. Rosa sells it under seal and makes no promise of a cure.',
    'case',
    '#982e38',
    '#efc586',
    52,
    [7, 10],
    6,
    -3,
    'The courier brings rice. He draws from your jars.',
    'inspect the silver hinges',
    'split seams',
  ],
  [
    'Thatta indigo cakes',
    'Blue dust on the wrapper tells Farid more than the mark on the bale. A wet cake smears the cloth beside it.',
    'cake',
    '#30356e',
    '#d4513f',
    34,
    [8, 7],
    4,
    -4,
    'Rice comes with the load. Allow water for washing down.',
    'break a cake in daylight',
    'damp centres',
  ],
  [
    'Kirimba milwani cloth',
    'Amina unrolls a length dyed blue on the Kirimba islands up the coast. It is local indigo. She checks the measure twice.',
    'bolt',
    '#263e6b',
    '#c47d47',
    27,
    [4, 6],
    -5,
    4,
    'Fresh jars included. Two extra hands to feed.',
    'measure the blue borders',
    'short lengths',
  ],
  [
    'Martaban water jar',
    'A broad-shouldered stoneware jar from across the ocean. Run a nail around the lip before you accept it.',
    'jar',
    '#306458',
    '#cf8350',
    23,
    [5, 3],
    -9,
    5,
    'An extra fill of water. Its cradle displaces rice.',
    'tap the stoneware rims',
    'hairline cracks',
  ],
  [
    'Highland coffee in the green',
    'The highland caravan has come down to Mocha. The buyer wants unroasted beans, picked clean of husks.',
    'sack',
    '#8a3342',
    '#b2ab64',
    39,
    [7, 4],
    5,
    -3,
    'The factor supplies bread. His men draw water.',
    'winnow the beans',
    'empty husks',
  ],
  [
    'Pressed dates in palm matting',
    'Cut the ties and lift the top layer. Rashid wants to see the fruit at the bottom of each pack.',
    'dates',
    '#873c31',
    '#dc9b36',
    19,
    [2, 0],
    4,
    -9,
    'A separate ration of dates. Carry water for the packers.',
    'open the woven packs',
    'sour fruit',
  ],
  [
    'Broach baftas',
    'Fine plain cotton from Broach, folded for the roadstead. Count full widths, even where the selvedge curls.',
    'bolt',
    '#225269',
    '#bb5f4b',
    32,
    [3, 9],
    -6,
    5,
    'The lighter brings water. One rice chest stays ashore.',
    'stretch out the cotton',
    'narrow pieces',
  ],
  [
    'Mordant-painted chintz',
    'The red was drawn in mordant before the cloth went into the dye bath. Venkata checks the edges of the flowers.',
    'print',
    '#b12727',
    '#223e63',
    42,
    [10, 11],
    5,
    -5,
    'The merchant sends rice. Keep rinse water aside.',
    'wash a corner of the print',
    'bleeding reds',
  ],
  [
    'Sumatran benzoin tears',
    'From the west coast of Sumatra. Nur pays for pale pieces of resin picked free of bark.',
    'resin',
    '#254b47',
    '#d9932e',
    36,
    [1, 5],
    -5,
    3,
    'Water supplied at loading. Feed the sorter.',
    'pick through the resin',
    'splinters of bark',
  ],
  [
    'Perak tin pigs',
    'The boat has come down the strait. Lim checks the cast bars one by one against the weight in his book.',
    'tin',
    '#285e6a',
    '#d45130',
    33,
    [9, 11],
    6,
    -6,
    'Rations for the extra hands. Water is on you.',
    'weigh a casting',
    'short castings',
  ],
  [
    'Banda mace blades',
    'The red covering of the nutmeg dries to amber. The Company ships it here from estates worked by enslaved people on Banda.',
    'mace',
    '#a63731',
    '#244974',
    49,
    [8, 7],
    -4,
    5,
    'Casks come from the warehouse. Feed the escort.',
    'turn the drying blades',
    'mouldy blades',
  ],
].map(([name, note, form, dye, trim, cost, buyers, water, food, terms, work, flaw], id) => ({
  id,
  name,
  note,
  form,
  dye,
  trim,
  cost,
  buyers,
  water,
  food,
  terms,
  work,
  flaw,
}))

export function carried(s) {
  return consignments[s.quay?.lot?.id]
}
export function rate(s, id, to) {
  const c = consignments[id]
  if (id === to) return c.cost - 5
  const variation = ((s.seed >>> 0) + id * 11 + to * 7) % 6
  return c.cost + (c.buyers.includes(to) ? Math.round(c.cost * 0.54) + 5 : 3) + variation
}
export const allowance = (c) =>
  [
    ['water', c.water],
    ['food', c.food],
  ]
    .map(([k, n]) => (n > 0 ? '+' : '−') + Math.abs(n) + ' ' + k)
    .join(' / ')

// The premium is for an intact through shipment. Calling at a different
// port on the way ends the guarantee, even if the parcel stays on deck.
export function quoteDeck(s, to, planning = false) {
  const lot = s.quay.lot
  const direct = lot.to === to && lot.due === s.ship.trade.legs + (planning ? 1 : 0)
  return rate(s, lot.id, to) + (direct ? lot.extra : 0)
}
export function carriageNote(s, to) {
  const c = carried(s)
  if (!c) return ''
  return (
    '<p class="caption"><b>' +
    c.name +
    '</b> · ' +
    quoteDeck(s, to, true) +
    ' silver at the ' +
    entries[to].name +
    ' quay. ' +
    (s.quay.lot.due === s.ship.trade.legs + 1
      ? s.quay.lot.to === to
        ? 'Includes the through premium. '
        : 'A stop here forfeits the through premium. '
      : '') +
    'Passage use includes ' +
    allowance(c) +
    '.</p>'
  )
}
