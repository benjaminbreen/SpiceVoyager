// Robbers on the inland road. A lot bought from a workshop in the country is
// carried back to the town gate on foot, and on some calls robbers wait on
// that road for it. See DESIGN.md, "Robbers on the road".
import { watchSeed } from './quay.js'
import { portPlan } from './portPlan.js'
import { startFight } from './combat.js'
import { goodsForSale } from './trade.js'
import { inline } from './world.js'
import { housesOf } from './neighbours.js'
import { camp, site } from './coasts.js'
import { portCaveInfo } from './islands.js'
import { claimPiece } from './exchange.js'
import { label as pieceLabel } from './lots.js'

const { hypot, atan2, sin, cos, PI } = Math
// Someone in the country who sells a lot at the door. Without one there is
// nothing to carry on the road and nobody waits on it.
export const inlandMaker = (i) => housesOf(i).find((a) => a.country && a.makes != null)
// Robbers are out on about one call in two. The roll is fixed for the call.
export const robbersOut = (s, i = s.port) => !!inlandMaker(i) && (watchSeed(s, i) >>> 11) % 2 === 0
// True until the robbers of this call have been met.
export const roadWatched = (s, i = s.port) => robbersOut(s, i) && s.road?.met !== watchSeed(s, i)
// Mark a lot as carried on the inland road during this call.
export const carryInland = (s, lot) => (lot.road = watchSeed(s))
const carried = (s) => s.ship.trade.lots.filter((l) => l.road === watchSeed(s))
// Once through the gate the goods are in the town and out of reach.
export function passGate(s) {
  for (const l of s.ship.trade.lots) delete l.road
}
// Open-world hinterland bandit camp ready to challenge once per port call.
export function campReady(s, i = s.port) {
  if (s.campCleared?.[i] === s.ship.trade.legs) return false
  if (i >= 3) {
    const at = ambush(i)
    return !!at && hypot(s.x - at.x, s.z - at.z) < 5.5
  }
  return !!camp[i]
}
export function challengeBandits(g) {
  const s = g.s,
    i = s.port
  if (!campReady(s, i) || g.fight) return false
  const at = i >= 3 ? ambush(i) : site(i, camp[i][0], camp[i][1])
  if (!at) return false
  const info = portCaveInfo(i)
  return startFight(g, {
    at,
    facing: atan2(at.x - s.x, -(at.z - s.z)),
    waves: foes[(watchSeed(s) + i) % foes.length],
    title: 'Backcountry raiders',
    sub: 'Inland camp',
    stake: { lots: [], names: 'their contraband stash' },
    onWin(game) {
      game.s.campCleared ??= {}
      game.s.campCleared[i] = game.s.ship.trade.legs
      game.s.coins += 38
      const piece = claimPiece(game.s, info.rareKinds[0], info.name)
      game.emit('silver')
      game.notice('Raiders routed · +38 silver' + (piece ? ' and ' + pieceLabel(piece) : ''))
    },
  })
}

// Where they wait: the first stretch of the main road from the gate with
// clear ground all round it.
const spots = new Map()
export function ambush(i) {
  if (!spots.has(i)) {
    const plan = portPlan(i, true)
    const clear = ([x, z]) =>
      Array.from({ length: 12 }, (_, k) => (k * PI) / 6).every((a) =>
        plan.free(x + 5.2 * sin(a), z + 5.2 * cos(a)),
      )
    const at = plan.roads[0].slice(5, 16).find(clear)
    spots.set(i, at ? { x: at[0], z: at[1] } : null)
  }
  return spots.get(i)
}
// One of each kind at most in a round.
const foes = [
  [[0], [1, 0]],
  [[1], [0, 2]],
  [[0, 1], [2]],
]
export function roadTick(g) {
  const s = g.s
  if (!s.country || s.port < 3 || s.room || g.fight || s.alarm || s.life.over) return
  if (!roadWatched(s)) return
  const lots = carried(s)
  const at = lots.length && ambush(s.port)
  if (!at || hypot(s.x - at.x, s.z - at.z) > 3) return
  s.road = { met: watchSeed(s) }
  const names = [...new Set(lots.map((l) => inline(goodsForSale[l.key][0])))].join(' and ')
  startFight(g, {
    at,
    facing: atan2(at.x - s.x, s.z - at.z),
    waves: foes[watchSeed(s) % foes.length],
    stake: { lots, names },
  })
  g.notice('Robbers on the road · they want the ' + names)
  g.emit('save')
}
