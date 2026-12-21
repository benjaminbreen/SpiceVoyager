// The cargo, the load marks on the hull and the handling model use these same spaces.
export const capacityOf = (t) =>
  (t.lifetime ? 4 : 3) +
  (t.hullType === 'trader' ? 1 : 0) -
  (t.deck === 'jars' ? 1 : 0) -
  Number(t.furniture === 'cabinet')
export const occupied = (s) =>
  s.ship.trade.lots.length + Number(!!s.quay?.lot) + Number(!!s.ship.trade.passenger)
export const fullHold = (s) => occupied(s) >= capacityOf(s.ship.trade)
export function draft(s, off = 0) {
  const t = s.ship.trade
  return Math.max(
    2,
    2 + 1.5 * (occupied(s) - off) + (t.hullType === 'coaster' ? -1 : t.hullType === 'trader' ? 1 : 0),
  )
}
export const outfits = {
  rig: {
    plain: ['Plain sail', 0, 'Steady in a crosswind'],
    spread: ['Wide lateen', 55, '15% faster, more leeway and wider turns'],
    handy: ['Coastal rig', 38, 'Turn 28% faster and stop quickly. Lose 9% speed'],
  },
  deck: {
    clear: ['Clear deck', 0, 'Keep every space free'],
    jars: ['Water jars', 46, '50 extra water and longer legs. Costs one freight space'],
    chest: ['Raised chest', 42, 'Keep the first private bale dry'],
    tow: ['Tow a boat', 58, 'Lighter one lot free. Lose 8% speed'],
  },
  furniture: {
    open: ['Free rail', 0, 'Room to work the sheets'],
    gun: ['Second swivel', 56, 'Reload 22% faster. 6% less speed under sail'],
    cabinet: ['Specimen cabinet', 41, 'Fragrant tested benzoin earns 9 extra in Goa. Uses one freight space'],
  },
  hullType: {
    standard: ['Small trading boat', 0, 'Standard draught'],
    coaster: ['Shoal coaster', 276, 'Draw a foot less. Take more storm damage'],
    trader: ['Deep trader', 335, 'One extra lot. Draw a foot more and turn slower'],
  },
}
export const currentFit = (t, k) => t[k] || Object.keys(outfits[k])[0]
export function fitCost(t, k, id) {
  return t.owned?.[id] ? 0 : outfits[k][id][1]
}
export function canFit(s, k, id) {
  const t = s.ship.trade
  return !!(
    s.openVoyage &&
    s.port >= 0 &&
    !s.skiff &&
    Object.hasOwn(outfits, k) &&
    Object.hasOwn(outfits[k], id) &&
    currentFit(t, k) !== id &&
    fitCost(t, k, id) <= s.coins &&
    occupied(s) <= capacityOf({ ...t, [k]: id })
  )
}
export function changeFit(s, k, id) {
  if (!canFit(s, k, id)) return false
  const h = s.ship,
    t = h.trade
  s.coins -= fitCost(t, k, id)
  ;(t.owned ??= {})[id] = true
  t[k] = id
  if (k === 'deck') {
    h.gear.tank = id === 'jars'
    if (!h.gear.tank) h.water = Math.min(h.water, 100)
  }
  if (k === 'rig') {
    h.gear.helm = id === 'handy'
    s.upgrade = Number(id === 'spread')
  }
  return true
}
export function prepareHold(s) {
  const h = s.ship,
    t = h.trade
  if (!s.openVoyage || t.owned) return
  const owned = (t.owned = {})
  if (h.gear.tank) {
    owned.jars = true
    t.deck = 'jars'
  }
  if (h.gear.helm) {
    owned.handy = true
    t.rig = 'handy'
  }
  if (s.upgrade) {
    owned.spread = true
    t.rig = 'spread'
    h.gear.helm = false
    s.upgrade = 1
  }
}
