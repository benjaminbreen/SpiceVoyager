// Five uncharted desert & wild islands across the Indian Ocean, plus regional
// caves tucked into port hinterlands. Players can sail to any island from the
// sea chart, fight corsairs, forage spices/drugs, and descend into glowing sea caves.
import { entries } from './gazetteer.js'
import { regionOf } from './coasts.js'
import { hands } from './company.js'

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
    caveName: 'The Star Chamber',
    note: 'A turquoise coral ring hiding a luminous sea grotto. Divers and smugglers prize its pearl beds and sea-cast ambergris.',
    rumour: 'Fine pearls, sea-cast ambergris, and a sunken vault below the reef.',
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
    caveName: 'Crimson Resin Grotto',
    note: 'Arid limestone cliffs crowned with umbrella-shaped dragon’s-blood trees. Limestone caves hold ruby resin and wild bezoars.',
    rumour: 'True Socotra dragon’s blood, bitter aloes, and mountain goat bezoars.',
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
    caveName: 'Corsair Tide Vault',
    note: 'A bleached desert sandbank littered with shattered hulls, where freebooters stash saffron cakes and Tibetan musk pods.',
    rumour: 'Kashmiri saffron, Tibetan musk pods, and salvaged silver.',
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
    caveName: 'Crystal Camphor Grotto',
    note: 'Steep forested cliffs above a hidden rocky cove. Inside its cold subterranean springs lie caches of Barus camphor and benzoin.',
    rumour: 'Pure Barus camphor crystals, almond benzoin, and wild aloeswood.',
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
    caveName: 'Sunken Coral Grotto',
    note: 'A lonely desert atoll swept by warm channel currents that cast pale ambergris onto its beaches — watched by stranded raiders.',
    rumour: 'Pale grey ambergris, red coral, and shipwrecked chests.',
  },
]

const portCaves = [
  ['Mannar Pearl Grotto', ['pearl', 'bezoar'], 27],
  ['Goa Laterite Cavern', ['bezoar', 'dragonsblood'], 29],
  ['Sindh Salt Grotto', ['saffron', 'musk'], 32],
  ['Coral Channel Cave', ['ambergris', 'pearl'], 35],
  ['Swahili Creek Cavern', ['ambergris', 'dragonsblood'], 38],
  ['Red Sea Resin Grotto', ['dragonsblood', 'musk'], 39],
  ['Omani Mountain Cave', ['bezoar', 'saffron'], 43],
  ['Tapti Smuggler Vault', ['saffron', 'bezoar'], 44],
  ['Coromandel Sea Cave', ['pearl', 'musk'], 47],
  ['Aceh Crystal Grotto', ['camphor', 'benzoin'], 48],
  ['Strait Tin Cavern', ['camphor', 'musk'], 52],
  ['Java Reef Grotto', ['benzoin', 'camphor'], 53],
]

export function portCaveInfo(portId) {
  const [name, rareKinds, cargoKey] = portCaves[portId] ?? portCaves[0]
  return { id: 'port-' + portId, portId, name, rareKinds, cargoKey }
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
