import { slowSky } from './squalls.js'
import { rng, bearing, dist, clamp, wrap } from './world.js'
import { capacity } from './passage.js'
import { ports } from './coasts.js'
import { dockTalk, jobsFor, portsOfCall } from './commissions.js'
export { jobsFor } from './commissions.js'

// Keep the persisted station IDs and address keys from earlier voyages.
export const caveNames = portsOfCall.map((p) => p.name)
export const trials = ['echo', 'prism', 'tide']
export const roomNames = {
  entry: 'The factor’s desk',
  echo: 'The Pepper Sample',
  prism: 'The Pilot’s Chart',
  tide: 'The Salvage Dive',
  vault: 'The counting house',
}

function draw(random, options) {
  return options.splice(Math.floor(random() * options.length), 1)[0]
}

// Build a connected district from the landing. A loop at the first fork
// lets players approach the far yards from either direction.
export function caveLayout(voyage, port) {
  const seed = ((voyage * 31793) ^ ((port + 1) * 1223917)) >>> 0
  const random = rng(seed)
  const rooms = [],
    edges = []
  const count = 10 + Math.floor(random() * 3)
  const at = (u, v) => rooms.find((r) => r.u === u && r.v === v)
  const link = (a, b) => {
    edges.push({ a: a.id, b: b.id, r: 3.3 + 1.16 * random() })
    a.links.push(b.id)
    b.links.push(a.id)
  }
  function add(u, v, parent) {
    const id = rooms.length
    const room = {
      id,
      u,
      v,
      links: [],
      x: u * 27 + (id > 1 ? (random() - 0.5) * 6 : 0),
      z: -v * 27 + (id ? (random() - 0.5) * 6 : 0),
      r: id ? 7.5 + 3.2 * random() : 10,
      seed: Math.floor(random() * 1e9),
    }
    rooms.push(room)
    if (parent) link(parent, room)
    return room
  }
  const start = add(0, 0)
  const fork = add(0, 1, start)
  const sign = random() < 0.5 ? -1 : 1
  const side = add(sign, 1, fork)
  const north = add(0, 2, fork)
  link(add(sign, 2, side), north)
  while (rooms.length < count) {
    const options = []
    for (const from of rooms.slice(1)) {
      for (const [u, v] of [
        [from.u + 1, from.v],
        [from.u - 1, from.v],
        [from.u, from.v + 1],
        [from.u, from.v - 1],
      ]) {
        if (v >= 1 && v <= 5 && Math.abs(u) <= 2 && !at(u, v)) options.push([u, v, from])
      }
    }
    const room = add(...draw(random, options))
    for (const other of rooms) {
      if (
        Math.abs(other.u - room.u) + Math.abs(other.v - room.v) === 1 &&
        !room.links.includes(other.id) &&
        random() < 0.36
      )
        link(room, other)
    }
  }
  const frontier = [start]
  start.depth = 0
  for (const r of frontier)
    for (const id of r.links) {
      if (rooms[id].depth == null) {
        rooms[id].depth = r.depth + 1
        frontier.push(rooms[id])
      }
    }
  const choices = trials.slice()
  start.kind = 'entry'
  fork.kind = draw(random, choices)
  const vault = frontier.at(-1)
  vault.kind = 'vault'
  vault.r = 10.8
  const candidates = rooms.filter((r) => !r.kind)
  const second = draw(random, candidates)
  second.kind = draw(random, choices)
  // Distribute work across the district.
  const far = candidates.sort((a, b) => dist(b, second) - dist(a, second))[0]
  far.kind = choices[0]
  const extras = ['cache', 'spring', 'relic', 'cache', 'relic', 'spring', 'cache']
  const region = portsOfCall[port]
  // Begin with the most characteristic work of the port.
  const first = rooms.find((r) => r.kind === region.first)
  first.kind = fork.kind
  fork.kind = region.first
  const labels = { relic: region.records.slice(), cache: region.stores.slice(), spring: region.pumps.slice() }
  for (const r of rooms) {
    if (!r.kind) r.kind = extras.shift()
    r.name = roomNames[r.kind] || draw(random, labels[r.kind])
  }
  const layout = { seed, port, rooms, edges, vault: vault.id }
  layout.distance = rooms.map((r) => routes(layout, r.id))
  return layout
}

function blend(a, b) {
  const h = Math.max(0, 1 - Math.abs(a - b) / 1.6)
  return Math.max(a, b) + h * h * 0.4
}

// The walkable boundary is shared by the paths, camera and collision checks.
export function clearance(layout, x, z) {
  let d = -Infinity
  for (const room of layout.rooms) {
    const dx = x - room.x,
      dz = z - room.z
    d = blend(d, room.r - Math.sqrt(dx * dx + dz * dz))
  }
  for (const edge of layout.edges) {
    const a = layout.rooms[edge.a],
      b = layout.rooms[edge.b]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
    const px = x - a.x - dx * u,
      pz = z - a.z - dz * u
    d = blend(d, edge.r - Math.sqrt(px * px + pz * pz))
  }
  return d
}

export function mouth(i) {
  const p = ports[i]
  return { x: p.x - [6.5, 8.12, 5.7][i], z: p.z + p.sign * [12, 13.38, 12.5][i] }
}

export function approachDesk(i) {
  const yaw = i === 1 ? 0 : -Math.PI / 2
  const point = mouth(i)
  return { x: point.x - Math.sin(yaw) * 1.75, z: point.z + Math.cos(yaw) * 1.75, yaw, heading: yaw }
}

function routes(layout, destination) {
  const distance = layout.rooms.map(() => Infinity),
    dest = layout.rooms[destination]
  const queue = [dest]
  distance[destination] = 0
  for (const r of queue) {
    for (const id of r.links) {
      const d = distance[r.id] + dist(r, layout.rooms[id])
      if (distance[id] > d) {
        distance[id] = d
        queue.push(layout.rooms[id])
      }
    }
  }
  return distance
}

export function followClue(g) {
  const p = g.progress
  if (p.stages[0] !== 1 || p.detour) return
  p.detour = true
  g.cavern.jobs = jobsFor(g.cavern, true)
  chooseRoom(g, g.cavern.jobs[0].marker, 0)
  g.emit('save')
}

export function migrateExpedition(s) {
  if (s.starRay) {
    // Preserve the value of the old companion as a pilot introduction.
    const completed = Object.entries(s.caves ?? {}).filter(([, p]) =>
      p.stages?.every((stage, i) => stage >= [2, 2, 3][i]),
    )
    for (const [port] of completed) s.ship.trade.guide[port] = true
    if (!completed.length) s.ship.trade.guide[s.port >= 0 ? s.port : (s.ship.from ?? 0)] = true
    delete s.starRay
  }
  for (const progress of Object.values(s.caves ?? {})) {
    if (progress.edition === 2) continue
    // Old jobs also had two, two and three stops. Keep the completed
    // work and point an active errand at the corresponding new station.
    if (progress.timeLeft != null) {
      delete progress.timeLeft
      progress.stages[1] = 0
    }
    progress.retarget = true
    progress.edition = 2
  }
}

export function restoreCave(g) {
  const s = g.s
  const progress = (g.progress = s.caves[s.port])
  const layout = (g.cavern = caveLayout(s.seed + progress.level * 8191, s.port))
  layout.jobs = jobsFor(layout, progress.detour)
  layout.talk = dockTalk(layout)
  if (progress.retarget) {
    if (progress.job != null) progress.focus = questTarget(g) ?? progress.focus
    delete progress.retarget
  }
  g.guided = false
  g.path = null
  g.foundPilot = false
  g.disputed = false
  g.wet = false
  g.dash = g.cool = g.speed = g.vertical = g.jumpCount = g.roll = g.swing = g.feet = 0
}

export function descend(g, deeper = false) {
  const s = g.s
  if (
    s.port < 0 ||
    s.room ||
    s.trial ||
    g.swimming ||
    g.dive ||
    g.fight ||
    g.kites ||
    g.motion ||
    g.reel ||
    g.local?.held ||
    g.jumpCount
  )
    return false
  s.caves ??= {}
  const old = s.caves[s.port]
  if (deeper && (!s.below || !old?.open)) return false
  if (!old || deeper) {
    s.caves[s.port] = {
      edition: 2,
      level: old ? old.level + 1 : 0,
      seen: [0],
      solved: [],
      stages: [0, 0, 0],
      focus: 1,
      job: null,
    }
  }
  s.below = { x: -1.35, z: 4.85, y: 0, yaw: 0, heading: 0 }
  if (s.goal?.startsWith('cave')) s.goal = 'auto'
  g.local = null
  restoreCave(g)
  g.emit('travel')
  g.emit('save')
  return true
}

export function surface(g) {
  if (!g.s.below) return
  const s = g.s
  if (g.progress.timeLeft != null) missBoat(g)
  delete s.below
  g.progress = g.cavern = g.path = null
  g.guided = false
  g.dash = g.cool = g.speed = g.feet = 0
  g.emit('travel')
  g.emit('save')
  g.finish()
}

export function seals(g) {
  return g.cavern.rooms.filter((r) => trials.includes(r.kind) && g.progress.solved.includes(r.id)).length
}

export function questTarget(g) {
  const { job, stages } = g.progress
  if (job != null) return g.cavern.jobs[job].route[stages[job]]
}

export function chooseRoom(g, id, job = null) {
  g.progress.focus = id
  g.progress.job = job
  g.path = null
  g.guided = false
}
export function nextSeal(g) {
  const room = g.cavern.rooms
    .filter((r) => trials.includes(r.kind) && !g.progress.solved.includes(r.id))
    .sort((a, b) => dist(a, g.s.below) - dist(b, g.s.below))[0]
  chooseRoom(g, room?.id ?? g.cavern.vault)
}

export function nearRoom(g) {
  return g.cavern.rooms.find((r) => dist(r, g.s.below) < 3.7)
}

// A deadline takes priority when two errands meet at the same landing.
function activeJob(g, r) {
  const p = g.progress
  const here = (i) => g.cavern.jobs[i].route[p.stages[i]] === r.id
  if (p.timeLeft != null && here(1)) return 1
  if (p.job != null && here(p.job)) return p.job
  return g.cavern.jobs.findIndex((job, i) => here(i))
}
export function caveAction(g) {
  const r = nearRoom(g)
  if (!r) return null
  const p = g.progress
  const index = activeJob(g, r)
  const job = g.cavern.jobs[index]
  const done = p.solved.includes(r.id)
  let label
  if (job && (done || !trials.includes(r.kind) || index === p.job || p.timeLeft != null))
    label = job.actions[p.stages[index]]
  else if (r.kind === 'entry') label = 'Open the dispatch book'
  else if (r.kind === 'vault')
    label = p.open
      ? 'Take another commission'
      : seals(g) === 3
        ? 'Settle the commission'
        : 'Review outstanding work'
  else if (trials.includes(r.kind)) label = done ? 'Open the dispatch book' : 'Begin the ' + r.name.slice(4)
  else if (!done)
    label = { relic: 'Copy a shipping record', cache: 'Tally the bales', spring: 'Fill water jars' }[r.kind]
  else label = 'Open the dispatch book'
  return [label, 'cave', r.id]
}

function pay(g, n) {
  g.s.coins += n
  g.s.earned += n
}

function missBoat(g) {
  const p = g.progress
  delete p.timeLeft
  p.stages[1] = 0
  if (p.job === 1) chooseRoom(g, g.cavern.jobs[1].route[0], 1)
}

export function winTrial(g, id) {
  const p = g.progress,
    r = g.cavern?.rooms[id]
  if (!p || !r || !trials.includes(r.kind) || p.solved.includes(id)) return false
  p.solved.push(id)
  pay(g, 15)
  if (p.focus === id && p.job == null) nextSeal(g)
  g.emit('save')
  g.emit('victory')
  g.notice(r.name + ' · ' + seals(g) + '/3 complete · +15 silver')
  return true
}

function finishJob(g, i) {
  const p = g.progress
  const job = g.cavern.jobs[i]
  pay(g, job.pay)
  if (i === 1) delete p.timeLeft
  if (p.job === i || (p.job == null && p.focus === job.route.at(-1))) nextSeal(g)
  g.foundPilot = g.cavern.jobs.every((j, n) => p.stages[n] === j.route.length)
  if (g.foundPilot) g.s.ship.trade.guide[g.s.port] = true
  g.emit(g.foundPilot ? 'victory' : 'silver')
  g.emit('jobDone', i)
}

export function counteroffer(g, amount) {
  const p = g.progress,
    job = g.cavern?.jobs[2]
  if (!job || p.stages[2] !== 2 || nearRoom(g)?.id !== job.route[2]) return false
  if (amount !== job.answer) {
    g.disputed = true
    g.emit('miss')
    g.emit('caveHearing')
    return false
  }
  p.stages[2]++
  if (!p.solved.includes(job.route[2])) {
    p.solved.push(job.route[2])
    pay(g, 8)
  }
  finishJob(g, 2)
  g.emit('save')
  return true
}

// The handling fee is for packing work. The freight itself still belongs
// to the agent until it is sold. A second refusal ends this negotiation.
export function packingOffer(g, amount) {
  const p = g.progress,
    bid = p?.bargain
  if (!bid || bid.paid != null || !p.open) return false
  const { quotes, ceiling, opening } = g.cavern.talk
  if (bid.counter != null) {
    if (amount !== bid.counter && amount !== bid.final) return false
    bid.paid = amount <= ceiling ? amount : 0
  } else {
    if (!quotes.includes(amount)) return false
    if (amount <= ceiling) bid.paid = amount
    else {
      bid.counter = Math.max(opening, ceiling - 2)
      bid.final = Math.ceil((amount + bid.counter) / 2)
    }
  }
  if (bid.paid != null) {
    pay(g, bid.paid)
    g.emit(bid.paid ? 'silver' : 'miss')
  }
  g.emit('save')
  g.emit('caveBargain')
  return true
}

function interact(g) {
  const r = nearRoom(g),
    p = g.progress
  g.guided = false
  if (!r) return g.notice('Follow the compass · Q to walk to your next stop')
  const i = activeJob(g, r)
  if (i === 2 && p.stages[2] === 2) return g.emit('caveHearing')
  const done = p.solved.includes(r.id)
  if (trials.includes(r.kind) && !done && i !== p.job && !(p.timeLeft != null && i === 1))
    return g.emit('trialCave', r.id)
  if (r.kind === 'vault') {
    if (p.open) return g.emit('caveDepth')
    if (seals(g) < 3) {
      nextSeal(g)
      return g.notice('Finish the three assignments · ' + seals(g) + '/3 complete')
    }
    p.open = true
    p.solved.push(r.id)
    const amount = 80
    pay(g, amount)
    const t = g.s.ship.trade
    t.warrants ??= [0, 0, 0]
    t.warrants[g.s.port]++
    p.bargain = {}
    g.emit('victory')
    g.emit('save')
    g.emit('caveReceipt')
    return
  }
  if (i < 0 && (r.kind === 'entry' || done)) return g.emit('caveChart')
  let message = []
  if (!done && !trials.includes(r.kind) && r.kind !== 'entry') {
    p.solved.push(r.id)
    if (r.kind === 'spring') {
      g.s.ship.water = capacity(g.s.ship)
      message.push('Water jars filled')
    } else {
      pay(g, 8)
      message.push(r.kind === 'cache' ? 'Bales tallied · +8 silver' : 'Record copied · +8 silver')
    }
  }
  if (i >= 0) {
    const job = g.cavern.jobs[i]
    p.stages[i]++
    if (p.stages[i] === job.route.length) {
      finishJob(g, i)
    } else {
      if (i === 1) p.timeLeft = job.limit
      chooseRoom(g, job.route[p.stages[i]], i)
      if (i === 0 && p.stages[0] === 1) g.emit('caveClue')
      else if (i === 2) message.push(job.papers[p.stages[i] - 1][1])
      else message.push(job.title + ' · ' + p.stages[i] + '/' + job.route.length)
    }
  }
  if (p.job == null && p.focus === r.id && !trials.includes(r.kind)) nextSeal(g)
  if (message.length) g.notice(message.join(' · '))
  if (i < 0 || p.stages[i] < g.cavern.jobs[i].route.length) g.emit('paper')
  g.emit('save')
}

// Aim along the lanes, even from halfway down a passage. A visible room
// with the shortest remaining walk is the next waypoint.
export function waypoint(g) {
  const pos = g.s.below,
    map = g.cavern,
    target = g.progress.focus
  if (g.path && g.path.id === target && dist(g.path, pos) < 0.84) return g.path.room
  const costs = map.distance[target]
  // On a straight run both ends of the same lane can tie. Prefer the
  // far end, or the guide can head back into the monument it just passed.
  const rooms = map.rooms
    .slice()
    .sort((a, b) => (costs[a.id] - costs[b.id]) * 1.0001 + dist(pos, a) - dist(pos, b))
  let room = rooms.find((r) => {
    const length = dist(pos, r)
    for (let j = 0.42; j < length; j += 0.48) {
      const f = j / length
      if (clearance(map, pos.x + (r.x - pos.x) * f, pos.z + (r.z - pos.z) * f) < 0.92) return false
    }
    return true
  })
  room ??= rooms.sort((a, b) => dist(pos, a) - dist(pos, b))[0]
  g.path = { x: pos.x, z: pos.z, id: target, room }
  return room
}

export function cavePress(g, key) {
  const p = g.s.below
  if (key === 'e' || key === 'enter') return interact(g)
  if (key === 'r') return g.emit('caveExit')
  if (key === 'q') {
    g.guided = !g.guided
    if (g.guided) p.yaw = bearing(p, waypoint(g))
  }
  if ((key === ' ' || key === 'shift') && g.cool <= 0) {
    g.dash = 0.33
    g.cool = 1.25
    p.heading = p.yaw
    g.emit('whoosh')
  }
}

function stepClear(g, p, x, z) {
  if (clearance(g.cavern, x, z) < 0.65) return false
  for (const r of g.cavern.rooms) if (Math.hypot(x - r.x, z - r.z) < 1.52) return false
  p.x = x
  p.z = z
  return true
}

export function caveTick(g, dt, { x, z }) {
  const s = g.s,
    p = s.below,
    progress = g.progress
  s.time += dt
  slowSky(s, dt)
  if (progress.timeLeft != null && (progress.timeLeft -= dt) <= 0) {
    missBoat(g)
    g.emit('miss')
    g.notice('The boat has left · collect another dispatch for the next one')
    g.emit('save')
  }
  g.cool = Math.max(0, g.cool - dt)
  g.dash = Math.max(0, g.dash - dt)
  let m = Math.min(1, Math.hypot(x, z))
  if (m > 0.05) g.guided = false
  if (g.guided && dist(p, g.cavern.rooms[progress.focus]) < 3.06) {
    g.guided = false
    g.dash = 0
  }
  let a = p.yaw + Math.atan2(x, z)
  if (g.guided) {
    const goal = waypoint(g)
    a = bearing(p, goal)
    p.yaw += wrap(a - p.yaw) * (1 - Math.exp(-8 * dt))
    m = 1
    // Steer around the chamber's centerpiece rather than walking through it.
    for (const r of g.cavern.rooms) {
      const d = dist(r, p)
      if (d > 4.3 || r === goal) continue
      const offset = wrap(a - bearing(p, r))
      const spread = Math.asin(Math.min(1, 1.88 / d))
      if (Math.abs(offset) < spread) a += (offset < 0 ? -spread : spread) - offset
    }
  } else if (g.dash) a = p.heading
  const ox = p.x,
    oz = p.z
  const step = (g.dash ? 14.5 : 6.25 * m) * dt
  if (step > 0) {
    p.heading += wrap(a - p.heading) * (1 - Math.exp(-18 * dt))
    const nx = p.x + Math.sin(a) * step,
      nz = p.z - Math.cos(a) * step
    if (!stepClear(g, p, nx, nz)) {
      stepClear(g, p, nx, p.z)
      stepClear(g, p, p.x, nz)
    }
  }
  g.speed = dt > 0 ? Math.hypot(p.x - ox, p.z - oz) / dt : 0
  if ((g.feet += g.speed * dt) > 1.87) {
    g.feet = 0
    if (!g.dash) g.emit('step')
  }
  for (const room of g.cavern.rooms) {
    if (!progress.seen.includes(room.id) && dist(p, room) < room.r - 1.25) {
      progress.seen.push(room.id)
      g.emit('chamber', room.name)
      g.emit('save')
    }
  }
}
