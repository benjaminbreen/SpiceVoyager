import { counterPlace } from './quay.js'

// Fictional people at the covered counters. They keep their old roster keys so
// a person who signed on before this change is still aboard. The tools and
// demonstrations are interpretations, including their placement by the water.
export const benches = [
  ['Francisca', 5, 'pearl grader', 'sieve pearls', 'The smallest pearls pass through to the bowl below.'],
  [
    'Gaspar',
    6,
    'apothecary',
    'grind a compound',
    'The apothecary rolls the paste into small balls called Goa stones.',
  ],
  [
    'Daud',
    4,
    'indigo buyer',
    'test indigo',
    'Some buyers prefer a chip that floats. Sand adds weight to a cake.',
  ],
  [
    'Isuf',
    6,
    'cloth broker',
    'inspect blue cotton',
    'Isuf holds the blue cotton up to the light to check the weave.',
  ],
  ['Pendo', 5, 'provisioner', 'check a storage jar', 'A cracked jar can cost a boat its drinking water.'],
  ['Yusuf', 4, 'coffee sorter', 'sort coffee', 'Yusuf tosses the green beans to separate out bits of husk.'],
  ['Aisha', 5, 'date packer', 'pack dates', 'Soft dates hold together when pressed into a palm-leaf basket.'],
  [
    'Shanti',
    5,
    'cloth measurer',
    'measure cotton',
    'Baftas from Broach come in different widths. Shanti checks the edges.',
  ],
  [
    'Kannan',
    6,
    'cotton painter',
    'draw on cotton',
    'A wad of cotton holds the black liquid against the bamboo pen.',
  ],
  [
    'Lela',
    5,
    'resin sorter',
    'grade benzoin',
    'Lela picks the pale, fragrant pieces out of the darker resin.',
  ],
  ['Latif', 4, 'weigher', 'weigh tin', 'Latif weighs a small casting against a set of brass weights.'],
  [
    'Karta',
    4,
    'warehouse packer',
    'pack mace',
    'The mace comes from Banda, where enslaved people work the nutmeg groves.',
  ],
].map(([name, model, craft, task, detail]) => ({ name, model, craft, task, detail }))

export const benchKey = (s, i = s.port) => i + '-watch-ledger-' + s.seed

export function benchAt(game) {
  const s = game.s,
    i = s.port,
    p = counterPlace(i)
  if (!p || s.x < p.x - 0.12 || s.x > p.x + 1.3 || Math.abs(s.z - p.z) > 1.27 || Math.abs(s.y - p.y) > 0.54)
    return
  if (
    s.room ||
    s.country ||
    s.wild ||
    s.skiff ||
    (s.moor?.beach && Math.hypot(s.x - s.moor.beach.x, s.z - s.moor.beach.z) < 3.6) ||
    s.holding ||
    game.local?.held ||
    game.jumpCount ||
    game.swimming ||
    game.fight ||
    game.motion ||
    game.swing > 0 ||
    game.roll > 0 ||
    s.alarm ||
    game.fleeing?.['quay-clerk']?.left > 0
  )
    return
  if (s.company?.crew.some((q) => q.key === benchKey(s))) return
  return benches[i]
}
