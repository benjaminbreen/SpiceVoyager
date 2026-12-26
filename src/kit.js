import { people } from './world.js'
export const slots = { coat: 'Clothes', head: 'Headwear', feet: 'Footwear', item: 'Equipment' }
export const goods = {
  home: ['coat', 'Voyage clothes', 'Your own cut and colours.'],
  wrap: ['coat', 'Block-print angarkha', 'Spend 24% less time climbing.'],
  pilot: ['coat', 'Waxed sea coat', 'Reduce gust recovery by 35%.', 38],
  broker: ['coat', 'Brocade waistcoat', 'Earn 10% more on sales.', 62],
  hair: ['head', 'Uncovered', 'As you usually go.'],
  straw: ['head', 'Palm-leaf hat', 'Shade on the strand.'],
  scarf: ['head', 'Indigo headcloth', 'Roll 35% farther.', 28],
  boots: ['feet', 'Leather boots', 'Standard stride and jump.'],
  soft: ['feet', 'Dyed gaiters', 'Recover from rolls 40% sooner.'],
  runner: [
    'feet',
    'Runner’s shoes',
    'Run 18% faster and leap farther between roofs.',
    0,
    'Reach two different roofs',
  ],
  none: ['item', 'Light pack', 'Carry what is in your hand, and a satchel.'],
  lamp: ['item', 'Pierced lantern', 'Light the road and nearby stonework.'],
}
// What a traveler already has on, for those who do not go bareheaded in boots.
const own = {
  felt: 'Felt hat',
  turban: 'Turban',
  furCap: 'Fur cap',
  buckled: 'Buckled shoes',
  slippers: 'Slippers',
  sandals: 'Sandals',
}
export function nameOf(s, key) {
  const { hat, feet } = people[s.id]?.figure ?? {}
  return own[{ hair: hat, boots: feet }[key]?.kind] ?? goods[key][1]
}
export function unlocked(s, key) {
  const v = goods[key]
  return (!v[3] && !v[4]) || s.owned?.includes(key) || (key === 'runner' && s.roofs?.length >= 2)
}
export function equip(s, key) {
  if (!Object.hasOwn(goods, key)) return false
  const [slot, , , price] = goods[key]
  if (!unlocked(s, key)) {
    if (!price || s.coins < price) return false
    s.coins -= price
    s.owned ??= []
    s.owned.push(key)
  }
  s.kit[slot] = key
  return true
}
