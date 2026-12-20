export const slots = { coat: 'Clothes', head: 'Headwear', feet: 'Footwear', item: 'Equipment' }
export const goods = {
  home: ['coat', 'Voyage clothes', 'Your own cut and colours.'],
  wrap: ['coat', 'Block-print angarkha', 'Spend 24% less time climbing.'],
  pilot: ['coat', 'Waxed sea coat', 'Reduce gust recovery by 35%.', 38],
  broker: ['coat', 'Brocade waistcoat', 'Earn 12% more on sales.', 62],
  hair: ['head', 'Uncovered', 'Keep your usual hairstyle.'],
  straw: ['head', 'Palm-leaf hat', 'Gather shells from twice as far.'],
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
  none: ['item', 'Light pack', 'Carry your staff and satchel.'],
  coil: ['item', 'Coir climbing line', 'Reach rings four paces farther.', 0, 'Ask a host about rope'],
  lamp: ['item', 'Pierced lantern', 'Light the road and nearby stonework.'],
  gourd: ['item', 'Diver’s kit', 'Ten extra seconds on a dive.', 32],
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
export function learn(g) {
  const s = g.s
  if (!s.room) return
  s.owned ??= []
  if (!s.owned.includes('coil')) {
    s.owned.push('coil')
    s.kit.item = 'coil'
    g.emit('chime')
    g.emit('save')
  }
}
