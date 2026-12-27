// Small islands and caves on foot: walking, the people who guard what is hidden
// there, and what can be carried away. Smugglers keep goods in a cave because
// no customs officer looks there. A few caves also hold something far older.
// The shape of each cave is in caveShape.js and what is in it is in caves.js.
import { furnishings, furnitureBlocks, wreckCase, camp } from './seaChest.js'
import { brace, puff } from './contact.js'
import { plantContact } from './plantContact.js'
import { jumps, once } from './skills.js'
import { entries } from './gazetteer.js'
import { wildIslands, portCaveInfo, islandSchedule } from './islands.js'
import { inCrag } from './crag.js'
import { caveOf, relicFor } from './caves.js'
import { isleHeight, isleOf } from './isle.js'
import { clearance, floorAt, waterDepth } from './caveShape.js'
import { claimPiece } from './exchange.js'
import { fullHold } from './hold.js'
import { stamp } from './commerce.js'
import { goodsForSale } from './trade.js'
import { startFight } from './combat.js'
import { clamp, wrap, dist, rng, inline } from './world.js'
import { label as pieceLabel } from './lots.js'

const { sin, cos, hypot, max, min, PI } = Math

export function wildHeight(w, x, z) {
  if (!w) return 0
  if (w.mode === 'cave') {
    return floorAt(caveOf(w).shape, x, z)
  }
  return isleHeight(w, x, z)
}

export function wildPassable(w, x, z, from) {
  if (!w || furnitureBlocks(w, x, z, from)) return false
  if (w.mode === 'cave') {
    const c = caveOf(w)
    if (z > c.shape.mouth.z) return false
    return clearance(c.shape, x, z) > 0.65
  }
  return !isleOf(w).blocks(x, z, from)
}

export function wildSpots(w) {
  if (!w) return []
  if (w.mode === 'cave') {
    const c = caveOf(w)
    return [
      { id: 'exit', kind: 'exit', ...c.at.exit, label: 'Go out into the daylight' },
      { id: 'alcove', kind: 'cache', ...c.at.cache, label: 'Open the smugglers’ case' },
      { id: 'stash', kind: 'stash', ...c.at.stash, label: 'Search what they have hidden' },
      ...(w.relic
        ? [{ id: 'relic', kind: 'find', ...c.at.find, label: 'Dig out something half buried' }]
        : []),
      ...c.walls.map((q, n) => ({ id: n, kind: 'art', ...q.stand, label: q.label })),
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
    {
      id: 'cave',
      kind: 'descend',
      x: 0,
      z: -17.5,
      label: 'Go into the ' + inline(caveOf({ key: 'isl-' + isl.id }).name),
    },
    { id: 'east', kind: 'cache', ...wreckCase, label: 'Open a case from the wreck' },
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
    caveName: caveOf({ key }).name,
    rareKinds: isl.rareKinds,
    cargoKey: isl.cargoKey,
    fromPort: q.from,
    returnPos,
    looted: [...(prior.looted ?? [])],
    fought: !!prior.fought,
    caveLooted: [...(prior.caveLooted ?? [])],
    caveFought: !!prior.caveFought,
    stash: !!(prior.stash ?? prior.vaultOpen),
    relic: prior.relicTaken ? null : relicFor(s, key),
    relicTaken: !!prior.relicTaken,
  }
  Object.assign(s, { x: 0, z: 17.5, y: wildHeight(s.wild, 0, 17.5), yaw: 0, heading: 0 })
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.roll = g.swing = 0
  once(s, 'island-' + isl.id, 15, 'New island')
  g.emit('travel', isl.name)
  g.emit('save')
  return true
}

export function enterPortCave(g, portId) {
  const s = g.s,
    info = portCaveInfo(portId),
    { name } = info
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
  const key = info.id,
    prior = s.wildCleared[key] ?? {}
  s.wild = {
    mode: 'cave',
    fromIsland: false,
    id: portId,
    key,
    name,
    sub: 'Near ' + entries[portId].name,
    biome: 'coral',
    caveName: name,
    rareKinds: info.rareKinds,
    cargoKey: info.cargoKey,
    fromPort: portId,
    returnPos,
    looted: [],
    fought: false,
    caveLooted: [...(prior.caveLooted ?? [])],
    caveFought: !!prior.caveFought,
    stash: !!(prior.stash ?? prior.vaultOpen),
    relic: prior.relicTaken ? null : relicFor(s, key),
    relicTaken: !!prior.relicTaken,
  }
  Object.assign(s, { x: 0, z: 6.4, y: wildHeight(s.wild, 0, 6.4), yaw: 0, heading: 0 })
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.roll = g.swing = 0
  if (s.goal === 'cave') s.goal = 'auto'
  g.emit('travel', name)
  g.emit('save')
  return true
}

export function descendCave(g) {
  const s = g.s,
    w = s.wild
  if (!w || w.mode !== 'island') return false
  w.mode = 'cave'
  w.fromIsland = true
  Object.assign(s, { x: 0, z: 6.4, y: wildHeight(w, 0, 6.4), yaw: 0, heading: 0 })
  g.speed = g.vx = g.vz = g.vertical = g.jumpCount = g.roll = g.swing = 0
  g.emit('travel', w.caveName)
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
    stash: w.stash,
    relicTaken: w.relicTaken,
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
  if (w.approach) g.notice('Off ' + entries[w.cast].name)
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
    const r =
      { art: 2.4, find: 1.8, exit: 3.8, descend: 3.8, cache: spot.id === 'west' ? 2.9 : 1.5 }[spot.kind] ??
      2.9
    if (hypot(s.x - spot.x, s.z - spot.z) > r) continue
    if (spot.kind === 'cache' && doneList.includes(spot.id)) continue
    if (spot.kind === 'stash' && w.stash) continue
    if (spot.kind === 'stash' && !w.caveFought) return ['The smugglers’ men are still about', 'wild-near']
    if (spot.kind === 'art') return [spot.label, 'sight', caveOf(w).walls[spot.id]]
    return [spot.label, 'wild-' + spot.kind, spot.id]
  }
  const guardPos = w.mode === 'cave' ? caveOf(w).at.guard : camp
  const fought = w.mode === 'cave' ? w.caveFought : w.fought
  if (!fought && hypot(s.x - guardPos.x, s.z - guardPos.z) < 5.5) {
    return [w.mode === 'cave' ? 'Face the smugglers’ men' : 'Face the corsairs', 'wild-fight']
  }
  return null
}

export function triggerWildFight(g) {
  const s = g.s,
    w = s.wild
  if (!w || g.fight) return false
  const isCave = w.mode === 'cave'
  const center = isCave ? caveOf(w).at.guard : camp
  const waves = isCave ? [[0, 1], [2]] : [[0], [1, 0]]
  return startFight(g, {
    at: center,
    facing: Math.atan2(center.x - s.x, -(center.z - s.z)),
    waves,
    title: isCave ? 'Smugglers’ men' : 'Island corsairs',
    sub: isCave ? w.caveName : w.name,
    stake: { lots: [], names: isCave ? 'what they have hidden' : 'what is on the shore' },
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
          ? 'They run for it · +' + bounty + ' silver · their goods are in the far chamber'
          : 'The corsairs run for it · +' + bounty + ' silver',
      )
    },
    onLose(game) {
      const sw = game.s.wild
      if (!sw) return
      const retreat = isCave ? caveOf(w).at.retreat : { x: 0, z: 3 }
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
    if (!wildSpots(w).some((q) => q.kind === 'cache' && q.id === id)) return false
    const list = w.mode === 'cave' ? w.caveLooted : w.looted
    if (list.includes(id)) return false
    list.push(id)
    const { box } = furnishings(w)
    if (id === box.id) {
      g.openCase = { box, at: s.time, silver: fullHold(s) || !goodsForSale[w.cargoKey] }
      g.emit('unlatch')
    }
    const gained = awardCargoOrSilver(s, w.cargoKey, 36)
    saveProgress(s)
    g.emit('silver')
    g.notice('Found · ' + gained)
    g.emit('save')
    return true
  }
  if (what === 'wild-near') {
    g.notice('Their fire is in the tall chamber')
    return true
  }
  if (what === 'wild-find') {
    const relic = w.relic
    if (!relic) return false
    w.relic = null
    w.relicTaken = true
    const piece = claimPiece(s, 'relic', w.caveName, undefined, relic)
    once(s, 'relic-' + relic, 20, 'Something very old')
    saveProgress(s)
    g.emit('silver')
    g.notice('Out of the silt · ' + pieceLabel(piece).toLowerCase() + ' · it is in your cabinet')
    g.emit('save')
    return true
  }
  if (what === 'wild-stash') {
    if (w.stash) return false
    w.stash = true
    once(s, 'vault-' + w.key, 25, 'Smugglers’ goods')
    w.stashAt = s.time
    const seedId = (w.mode === 'island' ? 100 : 0) + w.id
    const r = rng((s.seed ^ (seedId * 9173 + 41)) >>> 0)
    const silver = 65 + Math.floor(r() * 35)
    s.coins += silver
    const kind = w.rareKinds[Math.floor(r() * w.rareKinds.length)] ?? 'bezoar'
    const piece = claimPiece(s, kind, w.caveName)
    saveProgress(s)
    g.emit('silver')
    g.notice(
      'Under the matting · ' + silver + ' silver' + (piece ? ' and ' + pieceLabel(piece).toLowerCase() : ''),
    )
    g.emit('save')
    return true
  }
  return false
}

// What to make for next: the men, then their goods, then the way out.
export function wildGoal(w) {
  if (w.mode !== 'cave') return { x: 0, z: -18.5, label: w.caveName }
  const { at } = caveOf(w)
  if (w.stash) return { ...at.exit, label: 'The way out' }
  return w.caveFought
    ? { ...at.stash, label: 'The smugglers’ goods' }
    : { ...at.guard, label: 'A fire further in' }
}

export function wildPress(g, key, aim, beginSwing) {
  const s = g.s,
    w = s.wild
  if (!w) return
  if (key === 'e') {
    const a = wildAction(g)
    // A picture on the wall opens as any other sight does.
    if (a) g.act()
    else {
      const to = wildGoal(w)
      g.notice(to.label + ' · ' + Math.round(dist(s, to)) + ' paces')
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
  if (key === 'f' && g.swing <= 0 && !g.roll) {
    if (aim?.prop) s.heading = aim.yaw
    beginSwing(g, aim)
  }
}

export function wildTick(g, dt, input) {
  const s = g.s,
    w = s.wild
  if (!w) return
  s.time += dt
  for (const k of ['cool', 'swing', 'roll', 'dash', 'hit']) g[k] = max(0, (g[k] || 0) - dt)
  const { x = 0, z = 0, run = false, sprint = false, slow = false } = input ?? {}
  const mag = min(1, hypot(x, z))
  const box = g.openCase?.box
  if (box && s.time - g.openCase.at < 0.46 && mag < 0.05 && !g.attack && box === furnishings(w).box) {
    const look = Math.atan2(box.x - s.x, s.z - box.z)
    s.heading += wrap(look - s.heading) * min(1, dt * 14)
  }
  // Water to the knee is slow going.
  const deep = w.mode === 'cave' ? waterDepth(caveOf(w).shape, s.x, s.z) : 0
  const drag = 1 - 0.42 * clamp((deep - 0.08) / 0.4, 0, 1)
  const top = (g.roll > 0 ? 9.5 : slow ? 2.6 : run || sprint ? 7.6 : 5.4) * drag
  if (mag > 0.05 || g.roll > 0) {
    const moveYaw = mag > 0.05 ? s.yaw + Math.atan2(x, z) : s.heading
    if (mag > 0.05) s.heading += wrap(moveYaw - s.heading) * min(1, dt * 14)
    const step = top * (g.roll > 0 ? 1 : mag) * dt
    const oldX = s.x,
      oldZ = s.z
    const nx = s.x + sin(moveYaw) * step
    const nz = s.z - cos(moveYaw) * step
    if (wildPassable(w, nx, nz, s)) {
      s.x = nx
      s.z = nz
    } else if (wildPassable(w, nx, s.z, s)) {
      s.x = nx
    } else if (wildPassable(w, s.x, nz, s)) {
      s.z = nz
    }
    const stoppedBy = Math.hypot(s.x - nx, s.z - nz)
    if (stoppedBy > 0.0001 && !g.jumpCount) {
      const dx = (s.x - nx) / stoppedBy,
        dz = (s.z - nz) / stoppedBy
      const furniture = furnitureBlocks(w, nx, nz, s)
      if (
        furniture ||
        (w.mode === 'cave' ? nz <= caveOf(w).shape.mouth.z : inCrag(isleOf(w).mouth, nx, nz))
      ) {
        const person = furniture && furnishings(w).men.some((p) => hypot(p.x - nx, p.z - nz) < 0.56)
        const offset = furniture ? 0.3 : w.mode === 'cave' ? 0.65 : 0.36
        const point = {
          x: s.x - dx * offset,
          y: s.y + (person ? 1.17 : furniture ? 0.53 : 0.84),
          z: s.z - dz * offset,
        }
        brace(g, point, dx, dz, stoppedBy / dt, person ? 'cloth' : furniture ? 'wood' : 'stone')
      }
    }
    if (w.mode === 'island') plantContact(g, oldX, oldZ, dt, nx, nz)
    const moved = hypot(s.x - oldX, s.z - oldZ)
    const stopped = moved < 0.38 * step && stoppedBy > 0
    if (stopped && !g.wildBlocked && !g.jumpCount && g.speed > 4 && !g.hit) {
      g.hit = 0.55
      g.roll = g.dash = 0
    }
    g.wildBlocked = stopped
    g.speed = moved / max(dt, 1e-4)
    g.stride = (g.stride || 0) + g.speed * dt * 2.5
  } else {
    g.speed = 0
    g.wildBlocked = false
  }
  const floorY = wildHeight(w, s.x, s.z)
  if (g.jumpCount > 0 || s.y > floorY + 0.02) {
    g.vertical -= 23 * dt
    s.y += g.vertical * dt
    if (s.y <= floorY) {
      s.y = floorY
      if (g.vertical < -5) puff(g, s, deep > 0.06 ? 'water' : 'dust', 0, 0, -g.vertical / 11)
      g.vertical = 0
      g.jumpCount = 0
    }
  } else {
    s.y = floorY
  }
  // Walk up to them and they come at you.
  const guardPos = w.mode === 'cave' ? caveOf(w).at.guard : camp
  const fought = w.mode === 'cave' ? w.caveFought : w.fought
  if (!fought && !slow && !(w.guardCool > s.time) && hypot(s.x - guardPos.x, s.z - guardPos.z) < 4.2) {
    triggerWildFight(g)
  }
}
