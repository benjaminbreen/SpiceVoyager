// Five empty islands and bays that can be reached from the sea chart, and what
// is hidden in the cave near each port. Smugglers and wreckers use such places
// because no customs officer goes there. The caves themselves are in caves.js.
import { entries } from './gazetteer.js'
import { regionOf } from './coasts.js'
import { hands } from './company.js'
import { caveOf } from './caves.js'

const { round, max, hypot } = Math

export const wildIslands = [
  {
    id: 0,
    slug: 'lantern-reef',
    name: 'Lantern Reef',
    sub: 'Laccadive Sea · Coral Atoll',
    lon: 72.1,
    lat: 6.8,
    biome: 'coral',
    rareKinds: ['pearl', 'ambergris'],
    cargoKey: 0,
    note: 'A ring of coral with a few palms and no village. Boats put in here to hide goods from the customs house.',
    rumour: 'Pearls, ambergris cast up by the sea, and a cave in the old reef.',
  },
  {
    id: 1,
    slug: 'socotra',
    name: 'Socotra Isle',
    sub: 'Arabian Sea · Dragon-Tree Crags',
    lon: 53.9,
    lat: 12.5,
    biome: 'dragon',
    rareKinds: ['dragonsblood', 'bezoar'],
    cargoKey: 39,
    note: 'An empty bay below dry limestone hills, where the dragon’s-blood trees grow. A deep cave opens in the cliff.',
    rumour: 'Dragon’s blood, bitter aloes, and bezoars from the wild goats.',
  },
  {
    id: 2,
    slug: 'smugglers-cay',
    name: 'Smuggler’s Cay',
    sub: 'Bay of Bengal · Shipwreck Sandbank',
    lon: 87.5,
    lat: 10.6,
    biome: 'sand',
    rareKinds: ['saffron', 'musk'],
    cargoKey: 32,
    note: 'A sandbank with broken ships on it. Men who live by the wrecks keep what they save in a cave in the rock.',
    rumour: 'Saffron and musk out of a lost ship, and silver.',
  },
  {
    id: 3,
    slug: 'barus-cove',
    name: 'Barus Cove',
    sub: 'Sumatran Coast · Emerald Cliffs',
    lon: 97.6,
    lat: 1.9,
    biome: 'jungle',
    rareKinds: ['camphor', 'benzoin'],
    cargoKey: 48,
    note: 'Forested cliffs above an empty cove. Camphor and benzoin come down to it from the hills, past the customs.',
    rumour: 'Barus camphor and benzoin, and a cave with cold springs in it.',
  },
  {
    id: 4,
    slug: 'amber-atoll',
    name: 'Amber Atoll',
    sub: 'Swahili Sea · Driftwood Shoal',
    lon: 48.2,
    lat: -8.8,
    biome: 'coral',
    rareKinds: ['ambergris', 'bezoar'],
    cargoKey: 35,
    note: 'A low desert island. The current brings ambergris and wreckage to its beach, and stranded sailors watch for both.',
    rumour: 'Pale grey ambergris, and chests out of wrecks.',
  },
]

// The fine pieces and the cargo that the smugglers near each port deal in.
const hidden = [
  [['pearl', 'bezoar'], 27],
  [['bezoar', 'dragonsblood'], 29],
  [['saffron', 'musk'], 32],
  [['ambergris', 'pearl'], 35],
  [['ambergris', 'dragonsblood'], 38],
  [['dragonsblood', 'musk'], 39],
  [['bezoar', 'saffron'], 43],
  [['saffron', 'bezoar'], 44],
  [['pearl', 'musk'], 47],
  [['camphor', 'benzoin'], 48],
  [['camphor', 'musk'], 52],
  [['benzoin', 'camphor'], 53],
]

export function portCaveInfo(portId) {
  const id = 'port-' + portId,
    [rareKinds, cargoKey] = hidden[portId] ?? hidden[0]
  return { id, portId, name: caveOf({ key: id }).name, rareKinds, cargoKey }
}

export function islandSchedule(s, islandId) {
  const isl = wildIslands[islandId]
  if (!isl) return null
  const from = regionOf(s)
  const origin = entries[from] ?? entries[0]
  const miles = max(160, round(hypot(isl.lon - origin.lon, isl.lat - origin.lat) * 60))
  const days = max(2, round(miles / 145))
  const food = max(2, Math.ceil(days * 1.4 * (1 - 0.25 * hands(s, 'cook'))))
  const water = max(3, Math.ceil(days * 2.1))
  const h = s.ship
  const ok = h.water >= water + 4 && h.food >= food + 3 && h.hull >= 12
  return { island: isl, from, miles, days, food, water, ok }
}
