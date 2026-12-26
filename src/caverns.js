// Simulation for uncharted desert islands and glowing subterranean sea caves.
// No 2D mini-games: real 3D walking, jumping, Zelda-like staff combat against
// raiders/guardians, foraging rare drugs & spices, and opening glowing vaults.
import { jumps, once } from './skills.js'
import { entries } from './gazetteer.js'
import { wildIslands, portCaveInfo, islandSchedule } from './islands.js'
import { claimPiece } from './exchange.js'
import { fullHold } from './hold.js'
import { stamp } from './commerce.js'
import { goodsForSale } from './trade.js'
import { startFight } from './combat.js'
import { clamp, wrap, dist, rng } from './world.js'
import { label as pieceLabel } from './lots.js'

const { sin, cos, hypot, max, min, PI } = Math

// Cave chamber topology: entry, crystal hall (guardians), west alcove (cache), star chamber (vault)
export const caveRooms = [
  { id: 'entry', x: 0, z: 2, r: 8.8, label: 'Cave Mouth' },
  { id: 'hall', x: 0, z: -17, r: 9.8, label: 'Crystal Hall' },
  { id: 'alcove', x: -16, z: -17, r: 7.4, label: 'Smuggler Alcove' },
  { id: 'vault', x: 0, z: -37, r: 11.4, label: 'The Star Chamber' },
]
export const caveLinks = [
  [0, 1, 3.8],
  [1, 2, 3.3],
  [1, 3, 4.0],
]

function smoothMax(a, b) {
  const h = max(0, 1 - Math.abs(a - b) / 1.5)
  return max(a, b) + h * h * 0.35
}

export function caveClearance(x, z) {
  let d = -Infinity
  for (const r of caveRooms) d = smoothMax(d, r.r - hypot(x - r.x, z - r.z))
  for (const [ia, ib, w] of caveLinks) {
    const a = caveRooms[ia],
      b = caveRooms[ib]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
    d = smoothMax(d, w - hypot(x - (a.x + dx * u), z - (a.z + dz * u)))
  }
  return d
}

// Shallow glowing turquoise water surrounds the Star Chamber's central sandy islet.
export function caveWaterDepth(x, z) {
  const dVault = hypot(x, z + 37)
  if (dVault < 11.5) {
    // Dry central sandy islet (r ~ 4.4) and entry causeway from south
    const islet = dVault - 4.4
    const causeway = z > -35.5 && Math.abs(x) < 2.2 ? -1 : 1
    if (causeway < 0) return -0.5
    return clamp(islet * 0.14, -0.5, 0.45)
  }
  const c = caveClearance(x, z)
  return clamp((1.6 - c) * 0.18, -0.5, 0.35)
}

export function wildHeight(w, x, z) {
  if (!w) return 0
  if (w.mode === 'cave') {
    const wd = caveWaterDepth(x, z)
    return wd > 0 ? -wd * 0.45 : 0.04
  }
  // Desert / wild island terrain: circular mound rising gently toward north cave cliffs
  const r = hypot(x, z)
  const rim = clamp((24.5 - r) / 7, 0, 1)
  const hill = 0.25 + 1.55 * rim * rim * (3 - 2 * rim)
  const northRidge = clamp((-z - 6) / 18, 0, 1) * 1.15 * clamp((22 - r) / 8, 0, 1)
  const dune = 0.18 * sin(x * 0.24 + w.id) * cos(z * 0.22 - w.id)
  return max(-0.35, hill + northRidge + dune * rim - (r > 23 ? (r - 23) * 0.32 : 0))
}

export function wildPassable(w, x, z) {
  if (!w) return false
  if (w.mode === 'cave') {
    // Don't clip straight through the central vault chest pedestal
    if (hypot(x, z + 37) < 1.35) return false
    return caveClearance(x, z) > 0.65
  }
  return hypot(x, z) < 23.6
}

export function wildSpots(w) {
  if (!w) return []
  if (w.mode === 'cave') {
    return [
      { id: 'exit', kind: 'exit', x: 0, z: 7.5, label: 'Surface · leave the cavern' },
      { id: 'alcove', kind: 'cache', x: -16, z: -17, label: 'Smuggler’s spice chest' },
      { id: 'vault', kind: 'vault', x: 0, z: -37, label: 'Open the vault chest' },
    ]
  }
  const isl = wildIslands[w.id] ?? wildIslands[0]
  return [
    {
      id: 'ship',
      kind: 'exit',
      x: 0,
      z: 20.5,
      label:
        w.cast != null
          ? 'Float the ship · sail for ' + entries[w.cast].name
          : 'Board ship · return to ' + entries[w.fromPort].name,
    },
    { id: 'cave', kind: 'descend', x: 0, z: -18.5, label: 'Descend into ' + isl.caveName },
    { id: 'east', kind: 'cache', x: 12.5, z: 2, label: 'Salvage shipwreck crate' },
    {
      id: 'west',
      kind: 'cache',
      x: -11.5,
      z: -4,
      label: 'Forage wild ' + goodsForSale[isl.cargoKey][0].toLowerCase(),
    },
  ]
}

export function enterIsland(g, islandId, { free = false } = {}) {
  const s = g.s,
    q = islandSchedule(s, islandId)
  if (!q || (!free && !q.ok)) return false
  if (!free) {
    s.ship.day += q.days
    s.ship.food = max(1, s.ship.food - q.food)
    s.ship.water = max(1, s.ship.water - q.water)
    s.ship.log.unshift(entries[q.from].name + ' → ' + q.island.name + ' · ' + q.days + ' days')
    s.ship.log.length = min(s.ship.log.length, 5)
  }
  const isl = q.island
  const returnPos = {
    port: s.port,
    fromPort: q.from,
    x: s.x,
    y: s.y,
    z: s.z,
    yaw: s.yaw,
    heading: s.heading,
    country: !!s.country,
    foreignSea: s.foreignSea ?? null,
  }
  s.wildCleared ??= {}
  const key = 'isl-' + isl.id
  const prior = s.wildCleared[key] ?? {}
  s.port = q.from
  s.country = false
  s.room = null
  s.foreignSea = null
  s.course = null
  s.wild = {
    mode: 'island',
    id: isl.id,
    key,
    name: isl.name,
    sub: isl.sub,
    biome: isl.biome,
    caveName: isl.caveName,
    rareKinds: isl.rareKinds,
    cargoKey: isl.cargoKey,
    fromPort: q.from,
    returnPos,
    looted: [...(prior.looted ?? [])],
    fought: !!prior.fought,
    caveLooted: [...(prior.caveLooted ?? [])],
    caveFought: !!prior.caveFought,
    vaultOpen: !!prior.vaultOpen,
  }
  Object.assign(s, { x: 0, z: 17.5, y: wildHeight(s.wild, 0, 17.5), yaw: 0, heading: 0 })
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.roll = g.swing = 0
  once(s, 'island-' + isl.id, 15, 'New island')
  g.emit('travel', isl.name)
  g.notice('Landfall · ' + isl.name)
  g.emit('save')
  return true
}

export function enterPortCave(g, portId) {
  const s = g.s,
    info = portCaveInfo(portId)
  const returnPos = {
    port: portId,
    x: s.x,
    y: s.y,
    z: s.z,
    yaw: s.yaw,
    heading: s.heading,
    country: !!s.country,
    foreignSea: s.foreignSea ?? null,
  }
  s.wildCleared ??= {}
  const prior = s.wildCleared[info.id] ?? {}
  s.wild = {
    mode: 'cave',
    fromIsland: false,
    id: portId,
    key: info.id,
    name: info.name,
    sub: entries[portId].name + ' · Underground Grotto',
    biome: 'coral',
    caveName: info.name,
    rareKinds: info.rareKinds,
    cargoKey: info.cargoKey,
    fromPort: portId,
    returnPos,
    looted: [],
    fought: false,
    caveLooted: [...(prior.caveLooted ?? [])],
    caveFought: !!prior.caveFought,
    vaultOpen: !!prior.vaultOpen,
  }
  Object.assign(s, { x: 0, z: 4.5, y: wildHeight(s.wild, 0, 4.5), yaw: 0, heading: 0 })
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.roll = g.swing = 0
  g.emit('travel', info.name)
  g.notice('Entered · ' + info.name)
  g.emit('save')
  return true
}

export function descendCave(g) {
  const s = g.s,
    w = s.wild
  if (!w || w.mode !== 'island') return false
  w.mode = 'cave'
  w.fromIsland = true
  Object.assign(s, { x: 0, z: 4.5, y: wildHeight(w, 0, 4.5), yaw: 0, heading: 0 })
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.roll = g.swing = 0
  g.emit('travel', w.caveName)
  g.notice('Descended · ' + w.caveName)
  g.emit('save')
  return true
}

function saveProgress(s) {
  const w = s.wild
  if (!w) return
  s.wildCleared ??= {}
  s.wildCleared[w.key] = {
    looted: w.looted,
    fought: w.fought,
    caveLooted: w.caveLooted,
    caveFought: w.caveFought,
    vaultOpen: w.vaultOpen,
  }
}

export function exitWild(g) {
  const s = g.s,
    w = s.wild
  if (!w) return false
  saveProgress(s)
  if (w.mode === 'cave' && w.fromIsland) {
    w.mode = 'island'
    w.fromIsland = false
    Object.assign(s, { x: 0, z: -15.5, y: wildHeight(w, 0, -15.5), yaw: PI, heading: PI })
    g.speed = g.vx = g.vz = g.vertical = g.jumpCount = 0
    g.emit('travel', w.name)
    g.notice('Surfaced · ' + w.name)
    g.emit('save')
    return true
  }
  const back = w.returnPos
  s.wild = null
  Object.assign(s, {
    port: back.port,
    x: back.x,
    y: back.y,
    z: back.z,
    yaw: back.yaw,
    heading: back.heading,
    country: back.port >= 0 && !!back.country,
    foreignSea: back.foreignSea ?? null,
  })
  // A wrecked ship comes in to land where she was bound.
  if (w.approach) s.ship.trade.approach = w.approach
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.wading = g.lean = g.load = g.eased = 0
  g.swimming = false
  g.over = null
  const where = back.port >= 0 ? entries[back.port].name : 'the open sea'
  g.emit('travel', where)
  g.notice(w.approach ? 'Off ' + entries[w.cast].name : 'Returned to ' + where)
  g.emit('save')
  return true
}

function awardCargoOrSilver(s, cargoKey, fallbackSilver) {
  if (!fullHold(s) && goodsForSale[cargoKey]) {
    const lot = {
      key: cargoKey,
      from: s.wild?.fromPort ?? s.port,
      cost: 0,
      baseCost: goodsForSale[cargoKey][1],
      owed: 0,
      sailed: true,
    }
    s.ship.trade.lots.push(lot)
    stamp(s, lot)
    return '1 lot of ' + goodsForSale[cargoKey][0]
  }
  s.coins += fallbackSilver
  return fallbackSilver + ' silver'
}

export function wildAction(g) {
  const s = g.s,
    w = s.wild
  if (!w || g.fight) return null
  const spots = wildSpots(w)
  const doneList = w.mode === 'cave' ? w.caveLooted : w.looted
  for (const spot of spots) {
    const r = spot.kind === 'exit' || spot.kind === 'descend' ? 3.8 : 3.2
    if (hypot(s.x - spot.x, s.z - spot.z) > r) continue
    if (spot.kind === 'cache' && doneList.includes(spot.id)) continue
    if (spot.kind === 'vault' && w.vaultOpen) continue
    if (spot.kind === 'vault' && !w.caveFought)
      return ['Clear the Crystal Hall guardians first', 'wild-fight']
    return [spot.label, 'wild-' + spot.kind, spot.id]
  }
  const guardPos = w.mode === 'cave' ? { x: 0, z: -17 } : { x: 0, z: -4 }
  const fought = w.mode === 'cave' ? w.caveFought : w.fought
  if (!fought && hypot(s.x - guardPos.x, s.z - guardPos.z) < 5.5) {
    return [w.mode === 'cave' ? 'Fight the cave guardians' : 'Challenge the corsairs', 'wild-fight']
  }
  return null
}

export function triggerWildFight(g) {
  const s = g.s,
    w = s.wild
  if (!w || g.fight) return false
  const isCave = w.mode === 'cave'
  const center = isCave ? { x: 0, z: -17 } : { x: 0, z: -4 }
  const waves = isCave ? [[0, 1], [2]] : [[0], [1, 0]]
  return startFight(g, {
    at: center,
    facing: Math.atan2(center.x - s.x, -(center.z - s.z)),
    waves,
    title: isCave ? 'Cave raiders' : 'Island corsairs',
    sub: isCave ? w.caveName : w.name,
    stake: { lots: [], names: isCave ? 'the vault' : 'the island hoard' },
    onWin(game) {
      if (!game.s.wild) return
      if (isCave) game.s.wild.caveFought = true
      else game.s.wild.fought = true
      const bounty = isCave ? 40 : 35
      game.s.coins += bounty
      saveProgress(game.s)
      game.emit('silver')
      game.notice(
        isCave
          ? 'Guardians defeated · +' + bounty + ' silver · the Star Chamber awaits'
          : 'Corsairs defeated · +' + bounty + ' silver',
      )
    },
    onLose(game) {
      const sw = game.s.wild
      if (!sw) return
      const retreat = isCave ? { x: 0, z: -10 } : { x: 0, z: 3 }
      if (wildPassable(sw, retreat.x, retreat.z)) {
        game.s.x = retreat.x
        game.s.z = retreat.z
        game.s.y = wildHeight(sw, retreat.x, retreat.z)
      }
      sw.guardCool = game.s.time + 3.5
    },
  })
}

export function actWild(g, what, id) {
  const s = g.s,
    w = s.wild
  if (!w) return false
  if (what === 'wild-exit') return exitWild(g)
  if (what === 'wild-descend') return descendCave(g)
  if (what === 'wild-fight') return triggerWildFight(g)
  if (what === 'wild-cache') {
    const list = w.mode === 'cave' ? w.caveLooted : w.looted
    if (list.includes(id)) return false
    list.push(id)
    const gained = awardCargoOrSilver(s, w.cargoKey, 36)
    saveProgress(s)
    g.emit('silver')
    g.notice('Found · ' + gained)
    g.emit('save')
    return true
  }
  if (what === 'wild-vault') {
    if (w.vaultOpen) return false
    w.vaultOpen = true
    once(s, 'vault-' + w.key, 25, 'Vault opened')
    w.vaultOpenedAt = s.time
    const seedId = (w.mode === 'island' ? 100 : 0) + w.id
    const r = rng((s.seed ^ (seedId * 9173 + 41)) >>> 0)
    const silver = 65 + Math.floor(r() * 35)
    s.coins += silver
    const kind = w.rareKinds[Math.floor(r() * w.rareKinds.length)] ?? 'bezoar'
    const piece = claimPiece(s, kind, w.caveName)
    saveProgress(s)
    g.emit('silver')
    g.notice('Vault opened · ' + silver + ' silver' + (piece ? ' and ' + pieceLabel(piece) : ''))
    g.emit('save')
    return true
  }
  return false
}

export function wildPress(g, key, aim, beginSwing) {
  const s = g.s,
    w = s.wild
  if (!w) return
  if (key === 'e') {
    const a = wildAction(g)
    if (a) actWild(g, a[1], a[2])
    else {
      const targetPos =
        w.mode === 'cave'
          ? w.vaultOpen
            ? { x: 0, z: 7.5, label: 'Cave exit' }
            : { x: 0, z: -37, label: 'The Star Chamber' }
          : { x: 0, z: -18.5, label: w.caveName }
      g.notice(targetPos.label + ' · ' + Math.round(dist(s, targetPos)) + ' paces')
    }
    return
  }
  if (key === 'r' && w.mode === 'cave') return exitWild(g)
  if (key === ' ' && g.jumpCount < jumps(s)) {
    g.jumpCount++
    g.vertical = 8.4
    g.emit('jump')
    return
  }
  if (key === 'shift' && g.cool <= 0) {
    g.roll = 0.42
    g.cool = 0.72
    g.dash = 0.5
    g.emit('roll')
    return
  }
  if (key === 'f' && g.swing <= 0 && !g.roll) beginSwing(g, aim)
}

export function wildTick(g, dt, input) {
  const s = g.s,
    w = s.wild
  if (!w) return
  s.time += dt
  for (const k of ['cool', 'swing', 'roll', 'dash', 'hit']) g[k] = max(0, (g[k] || 0) - dt)
  const { x = 0, z = 0, run = false, sprint = false, slow = false } = input ?? {}
  const mag = min(1, hypot(x, z))
  const top = g.roll > 0 ? 9.5 : slow ? 2.6 : run || sprint ? 7.6 : 5.4
  if (mag > 0.05 || g.roll > 0) {
    const moveYaw = mag > 0.05 ? s.yaw + Math.atan2(x, z) : s.heading
    if (mag > 0.05) s.heading += wrap(moveYaw - s.heading) * min(1, dt * 14)
    const step = top * (g.roll > 0 ? 1 : mag) * dt
    const nx = s.x + sin(moveYaw) * step
    const nz = s.z - cos(moveYaw) * step
    if (wildPassable(w, nx, nz)) {
      s.x = nx
      s.z = nz
    } else if (wildPassable(w, nx, s.z)) {
      s.x = nx
    } else if (wildPassable(w, s.x, nz)) {
      s.z = nz
    }
    g.speed = step / max(dt, 1e-4)
    g.stride = (g.stride || 0) + g.speed * dt * 2.5
  } else {
    g.speed = 0
  }
  const floorY = wildHeight(w, s.x, s.z)
  if (g.jumpCount > 0 || s.y > floorY + 0.02) {
    g.vertical -= 23 * dt
    s.y += g.vertical * dt
    if (s.y <= floorY) {
      s.y = floorY
      g.vertical = 0
      g.jumpCount = 0
    }
  } else {
    s.y = floorY
  }
  // Auto-trigger Zelda combat when walking directly into active cave guardians or island corsairs
  const guardPos = w.mode === 'cave' ? { x: 0, z: -17 } : { x: 0, z: -4 }
  const fought = w.mode === 'cave' ? w.caveFought : w.fought
  if (!fought && !slow && !(w.guardCool > s.time) && hypot(s.x - guardPos.x, s.z - guardPos.z) < 4.2) {
    triggerWildFight(g)
  }
}
