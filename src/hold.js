// The cargo, the load marks on the hull and the handling model use these same spaces.
export const capacityOf = (t) =>
  (t.lifetime ? 4 : 3) +
  (t.hullType === 'trader' ? 1 : 0) +
  (t.stowage || 0) -
  (t.deck === 'jars' ? 1 : 0) -
  Number(t.furniture === 'cabinet')
// A lump of ambergris lies in the cabin and takes no space below.
export const occupied = (s) =>
  s.ship.trade.lots.filter((l) => !l.small).length + Number(!!s.quay?.lot) + Number(!!s.ship.trade.passenger)
export const fullHold = (s) => occupied(s) >= capacityOf(s.ship.trade)
export function draft(s, off = 0) {
  const t = s.ship.trade
  return Math.max(
    2,
    2 + 1.5 * (occupied(s) - off) + (t.hullType === 'coaster' ? -1 : t.hullType === 'trader' ? 1 : 0),
  )
}
// What can be fitted to each part of the ship: name, price, and what the ship
// page does not already show as a number.
export const outfits = {
  rig: {
    plain: ['Plain sail', 0, 'Steady in a crosswind.'],
    spread: ['Wide lateen', 55, 'More canvas. She drifts more in a crosswind.'],
    handy: ['Coastal rig', 38, 'A smaller sail and a long tiller. She stops quickly.'],
  },
  deck: {
    clear: ['Clear deck', 0, 'Only your own casks at the bow.'],
    jars: ['Water jars', 46, 'Fewer stops for water on a long passage.'],
    chest: ['Raised chest', 42, 'Keeps one lot of cargo dry.'],
    tow: ['Tow a boat', 58, 'Lightens you by one lot at a sandbar, free of charge.'],
  },
  furniture: {
    open: ['Free rail', 0, 'Room to work the ropes.'],
    gun: ['Second swivel gun', 56, 'Reloads 22% faster.'],
    cabinet: ['Specimen cabinet', 41, 'Tested benzoin earns 9 silver more in Goa.'],
  },
  hullType: {
    standard: ['Small trading boat', 0, 'Good at everything, best at nothing.'],
    coaster: ['Shoal coaster', 276, 'Crosses shallower water.'],
    trader: ['Deep trader', 335, 'Carries more and sits deeper.'],
  },
  frame: {
    plain: ['Plain frames', 0, 'As she was built.'],
    ribs: ['Hull braces', 62, 'Strong enough to carry a longer gun at the bow.'],
  },
  stern: {
    bare: ['Clear stern', 0, 'Nothing to catch.'],
    net: ['Stern net', 36, 'Brings in fish for the crew while the sail is reefed.'],
  },
}
export const currentFit = (t, k) => t[k] || Object.keys(outfits[k])[0]
export function fitCost(t, k, id) {
  return t.owned?.[id] ? 0 : outfits[k][id][1]
}
// Why a fitting cannot go on now, in words for its button. Null when it can.
export function fitBar(s, k, id) {
  const t = s.ship.trade
  if (s.port < 0 || s.skiff) return 'Only in port'
  if (currentFit(t, k) === id) return 'Fitted'
  const over = occupied(s) - capacityOf({ ...t, [k]: id })
  if (over > 0) return over === 1 ? 'Sell one lot first' : 'Sell ' + over + ' lots first'
  const short = fitCost(t, k, id) - s.coins
  return short > 0 ? short + ' silver short' : null
}
export const canFit = (s, k, id) => !!outfits[k] && Object.hasOwn(outfits[k], id) && !fitBar(s, k, id)
function fitOut(s, k, id) {
  const h = s.ship
  h.trade[k] = id
  if (k === 'deck') {
    h.gear.tank = id === 'jars'
    if (!h.gear.tank) h.water = Math.min(h.water, 100)
  }
  if (k === 'rig') {
    h.gear.helm = id === 'handy'
    s.upgrade = Number(id === 'spread')
  }
  if (k === 'stern') h.gear.net = id === 'net'
  if (k === 'frame') h.gear.ribs = id === 'ribs'
}
// A copy of the voyage with one thing changed, to look at and to measure.
export function asFitted(s, k, id) {
  const h = s.ship,
    copy = { ...s, ship: { ...h, gear: { ...h.gear }, trade: { ...h.trade } } }
  fitOut(copy, k, id)
  return copy
}
export function changeFit(s, k, id) {
  if (!canFit(s, k, id)) return false
  const t = s.ship.trade
  s.coins -= fitCost(t, k, id)
  ;(t.owned ??= {})[id] = true
  fitOut(s, k, id)
  return true
}
export function prepareHold(s) {
  const h = s.ship,
    t = h.trade
  // Older saves kept the net and the braces only as gear.
  for (const [key, part] of [
    ['net', 'stern'],
    ['ribs', 'frame'],
  ])
    if (h.gear[key] && !t[part]) {
      t[part] = key
      if (t.owned) t.owned[key] = true
    }
  if (t.owned) return
  const owned = (t.owned = {})
  for (const key of ['net', 'ribs']) if (h.gear[key]) owned[key] = true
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
