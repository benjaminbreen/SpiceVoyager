import { earn, fightHealth, guardCost, has, recovery } from './skills.js'
import { slowSky } from './squalls.js'
import { harm } from './survival.js'
import { bearing, clamp, dist, floor, wrap, rng } from './world.js'
import { clearings, location } from './field.js'
import { surfaceHeight } from './habitat.js'
import { burst, intersects, duration, strikeTime } from './action.js'
import { inHand, toolOf } from './tools.js'
import { holdStep, looking, runOnto, specialStep, thrownStep } from './specials.js'
import { wildHeight } from './caverns.js'
import { lobStep, numb, refillRate, useItem } from './pouch.js'
const { sin, cos, abs, min, max, hypot, PI } = Math
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt))
const turn = (a, b, rate, dt) => a + wrap(b - a) * (1 - Math.exp(-rate * dt))
const dec = (a, dt) => max(0, a - dt)

export const roles = [
  { name: 'Robber', hp: 5, pace: 4.35, wind: 0.58, range: 3.25, rest: 0.68 },
  { name: 'Shield man', hp: 7, pace: 2.55, wind: 0.93, range: 2.45, rest: 1.12 },
  { name: 'Their leader', hp: 9, pace: 3.48, wind: 0.67, range: 2.95, rest: 0.77 },
]
// The same three ways of fighting, for whoever it is.
const names = { watch: ['Watchman', 'Shield guard', 'Their captain'] }
export const nameOf = (c, e) => names[c.kind]?.[e.type] ?? e.spec.name
// What the pages say of a fight, for anyone who does not say it otherwise.
export function wordsOf(c) {
  const what = c.stake?.names ?? 'goods'
  return {
    wants: 'They want the ' + what + '.',
    yields: 'Give them the ' + what,
    won: 'The way is clear. You claim ' + what + '.',
    lost: 'You were driven back and lost ' + what + '.',
    clear: 'Road clear',
    ...c.words,
  }
}
// Each entry is a coast. Each group within it is one round.
const routes = [
  [[0], [1, 0]],
  [[1], [0, 2]],
  [[0, 1], [2]],
]
// The older western ports and the newer ones keep their ground in different places.
export const ground = (s, x, z) =>
  s.wild
    ? wildHeight(s.wild, x, z)
    : s.port < 3
      ? floor(s.port, x, z)
      : surfaceHeight(s.port, x, z, s.country)
// The robbers take what the fight was over.
function loseStake(g) {
  const c = g.fight,
    t = g.s.ship.trade
  if (!c.stake || c.stake.lost) return
  c.stake.lost = true
  t.lots = t.lots.filter((l) => !c.stake.lots.includes(l))
  g.notice('They take the ' + c.stake.names)
  g.emit('save')
}
function clean(g) {
  g.hit =
    g.recoil =
    g.vx =
    g.vz =
    g.speed =
    g.roll =
    g.cool =
    g.swing =
    g.sprint =
    g.bound =
    g.jumpCount =
    g.landing =
    g.vertical =
    g.dash =
    g.nextChain =
    g.grace =
    g.jumpBuffer =
    g.rollBuffer =
      0
  g.attack = g.motion = g.thrown = g.lob = null
  g.lunge = 0
  g.shows = []
  g.creep = false
  g.impacts.length = 0
}
// A staff fight on open ground. `at` is the middle of the ground, `facing`
// the way the player looks at the start, `waves` the opponents of each round,
// and `stake` the lots the fight is over, with their names. `size` is how far the
// ground is clear, `kind` who they are, and `words` what the pages say of it. With
// `stay` the traveler is left where it ended.
export function startFight(
  g,
  {
    at,
    facing,
    waves,
    size = 5.65,
    kind = 'robbers',
    words = null,
    stay = false,
    cut = !stay,
    stake = null,
    title = null,
    sub = null,
    onWin = null,
    onLose = null,
  } = {},
) {
  const s = g.s
  if (s.port < 0 || s.room || g.local?.held) return
  const { x, y, z, yaw, heading } = s
  const back = g.fight?.back ?? { x, y, z, yaw, heading }
  clean(g)
  const center = at ?? location(s.port, clearings[s.port])
  g.fight = {
    rand: rng(9789 + s.seed * 977 + s.port * 345),
    back,
    size,
    kind,
    words,
    stay,
    cut,
    stake,
    title,
    sub,
    onWin,
    onLose,
    center,
    facing: facing ?? [0.47, -1.4, 1.99][s.port] ?? 0,
    round: 0,
    waves: waves ?? routes[s.port] ?? routes[0],
    hp: fightHealth(g.s),
    full: fightHealth(g.s),
    meter: 1,
    lock: true,
    clock: 0,
    elapsed: 0,
    combo: 0,
    parries: 0,
    evades: 0,
    hits: 0,
    block: 0,
    held: 0,
    dodge: 0,
    cool: 0,
    guardLock: 0,
    counter: 0,
    inv: 0,
    stun: 0,
    freeze: 0,
    slow: 0,
    pushX: 0,
    pushZ: 0,
    msg: '',
    flash: 0,
    shake: 0,
    attackBuffer: 0,
    evadeBuffer: 0,
    guardBuffer: 0,
    itemBuffer: 0,
    foes: [],
  }
  spawn(g)
  g.emit('road')
  return true
}
function spawn(g) {
  const c = g.fight,
    s = g.s
  const a = c.facing
  const at = (r, side) => {
    const x = c.center.x + sin(a) * r + cos(a) * side,
      z = c.center.z - cos(a) * r + sin(a) * side
    return { x, z, y: ground(s, x, z) }
  }
  Object.assign(s, at(-2.1, 0), { yaw: a, heading: a })
  c.foes = c.waves[c.round].map((type, i) => {
    const q = at(1.8 + i, c.waves[c.round].length === 1 ? 0 : i ? 1.82 : -0.94)
    const spec = roles[type]
    return {
      ...q,
      index: i,
      type,
      spec,
      hp: spec.hp,
      heading: bearing(q, s),
      mode: 'circle',
      timer: 0.66 + i * 0.94,
      hit: 0,
      speed: 0,
      stride: 0,
      block: 0,
      side: (s.seed + i + c.round) % 2 ? -1 : 1,
      pushX: 0,
      pushZ: 0,
      swings: 0,
      wind: 0,
    }
  })
  c.target = c.foes[0]
  c.nextAim = g.previewAim = g.windup = g.thrown = g.lob = null
  c.chainUntil = 0
  c.turn = 0
  c.next = 0.7
  c.between = 0
  c.pushX = c.pushZ = 0
  c.block =
    c.held =
    c.dodge =
    c.inv =
    c.slow =
    c.stun =
    c.cool =
    c.counter =
    c.guardLock =
    c.attackBuffer =
    c.evadeBuffer =
    c.itemBuffer =
      0
  g.speed = g.swing = g.hit = 0
  g.attack = null
  c.chainUntil = 0
  c.counter = 0
  c.block = 0
  c.dodge = 0
  c.guarding = false
  c.combo = 0
  c.flash = 0
  c.lateral = 0
  c.wait = 0
  s.yaw = s.heading = bearing(s, c.target)
}
// Walking away before it is settled gives the robbers what they came for.
export function leaveFight(g) {
  const c = g.fight
  if (!c) return
  if (c.win) c.onWin?.(g)
  else loseStake(g)
  if (!c.stay) Object.assign(g.s, c.back)
  if (!c.win) c.onLose?.(g)
  g.fight = g.previewAim = g.windup = null
  clean(g)
  g.emit('road')
}
export function fightPress(g, key, aim) {
  const c = g.fight
  if (c.finished || c.between || c.result) return
  if (key === 'q') {
    c.lock = !c.lock
    if (c.lock) c.target = nearest(c, g.s)
    g.emit('pluck', 1)
  } else if (key === 'e') {
    const alive = c.foes.filter((e) => e.hp)
    c.target = alive[(alive.indexOf(c.target) + 1) % alive.length]
    c.lock = true
    g.emit('pluck', 2)
  } else if (key === 'f') {
    c.attackBuffer = c.counter ? 0.41 : 0.215
    c.nextAim = c.lock ? aim : null
  } else if (key === 'r') c.guardBuffer = 0.24
  else if (key === 'c') c.itemBuffer = 0.3
  else if (key === ' ' || key === 'shift') c.evadeBuffer = 0.14
}
export function nearest(c, s) {
  return c.foes.filter((e) => e.hp).sort((a, b) => dist(a, s) - dist(b, s))[0]
}
export function stance(e, mode, time) {
  e.mode = mode
  e.timer = e.duration = time
}
export function cue(c, label) {
  c.msg = label
  c.flash = 0.67
}
export function shove(p, a, v) {
  p.pushX += sin(a) * v
  p.pushZ -= cos(a) * v
}
export function shift(g, p, dx, dz) {
  const c = g.fight,
    x = p.x + dx - c.center.x,
    z = p.z + dz - c.center.z
  const scale = min(1, c.size / max(0.001, hypot(x, z)))
  p.x = c.center.x + x * scale
  p.z = c.center.z + z * scale
  p.y = ground(g.s, p.x, p.z)
}
function inertia(g, p, b, dt) {
  shift(g, p, b.pushX * dt, b.pushZ * dt)
  const r = dist(p, g.fight.center)
  if (r > g.fight.size - 0.01) {
    const nx = (p.x - g.fight.center.x) / r,
      nz = (p.z - g.fight.center.z) / r
    const out = nx * b.pushX + nz * b.pushZ
    if (out > 2.2) {
      b.pushX -= nx * 1.42 * out
      b.pushZ -= nz * 1.42 * out
      burst(g, p, 'dust', -nx, -nz)
    }
  }
  const drag = Math.exp(-9 * dt)
  b.pushX *= drag
  b.pushZ *= drag
}
function impact(g, p, kind, amount, height = 1) {
  const c = g.fight
  c.freeze = amount
  c.shake = amount * 10
  burst(g, { x: p.x, y: p.y + height, z: p.z }, kind === 'parry' ? 'deflect' : 'spark')
  burst(g, p, 'dust')
  g.emit(kind, kind === 'thud' ? 5 : 2)
}
function opening(g, e, dodge) {
  const c = g.fight
  c.counter = 1.05
  c.slow = 0.24
  c.target = e
  c.lock = true
  if (dodge) c.evades++
  else c.parries++
  stance(e, 'stagger', dodge ? 0.84 : 1.06)
  e.hit = 0.68
  e.follow = false
  impact(g, e, 'parry', 0.066)
  cue(c, dodge ? 'Perfect dodge' : 'Parry')
}
function incoming(g, e) {
  const c = g.fight,
    s = g.s
  if (e.connected || c.inv > 0 || c.result) return
  const d = dist(e, s),
    front = abs(wrap(bearing(e, s) - e.heading))
  if (c.dodge > 0.065 && d < 2.74 && front < 1.85) {
    e.connected = true
    opening(g, e, true)
    return
  }
  if (d > 1.98 || front > 1.17 || abs(s.y - e.y) > 1.34) return
  e.connected = true
  if (g.attack?.special === 'brace' && cos(s.heading - bearing(s, e)) > 0) return runOnto(g, e)
  const guarded = c.guarding && cos(s.heading - bearing(s, e)) > -0.08
  if (guarded && !e.heavy) {
    if (c.held <= 0.275 + (toolOf(s).hilt ?? 0)) {
      opening(g, e, false)
      return
    }
    c.meter = max(0, c.meter - guardCost(s) * toolOf(s).guard)
    shove(c, e.heading, 4.2)
    impact(g, s, 'clash', 0.036)
    if (c.meter > 0) {
      cue(c, 'Guarded')
      return
    }
    c.guardLock = 2.4 * recovery(s)
    c.stun = 0.6 * recovery(s)
    c.guarding = false
    cue(c, 'Guard broken')
  } else {
    c.hp = max(0, c.hp - (e.heavy && !numb(c) ? 2 : 1))
    c.hits++
    // Under opium he takes the blow and goes on with what he was doing.
    if (numb(c) && c.hp) {
      c.inv = 0.6
      g.hit = 0.6
      shove(c, e.heading, 3)
      impact(g, s, 'thud', 0.03)
      cue(c, 'You feel nothing')
      return
    }
    c.stun = 0.34 * recovery(s)
    c.inv = 0.87
    c.combo = 0
    cue(c, e.heavy ? 'Breakthrough' : 'Staggered')
  }
  g.windup = null
  g.hit = 1
  g.hitSide = sin(e.heading - s.heading) > 0 ? 1 : -1
  g.attack = null
  g.swing = 0
  shove(c, e.heading, e.heavy ? 14 : 9)
  impact(g, s, 'thud', 0.062)
  if (!c.hp && has(s, 'wind') && !c.stood) {
    c.stood = true
    c.hp = 3
    cue(c, 'Second wind')
    g.emit('chime')
  }
  if (!c.hp) end(g, false)
}
// A man goes down, or runs. The last of them ends the round.
function fell(g, e, how = 'down', time = 1.1) {
  const c = g.fight
  e.over = null
  stance(e, how, time)
  if (c.target === e) c.target = nearest(c, g.s)
  if (!c.target) {
    c.freeze = max(c.freeze || 0, 0.095)
    c.slow = max(c.slow || 0, 0.42)
    c.shake = max(c.shake || 0, 1.05)
    c.finishZoom = 1
    burst(g, { x: e.x, y: e.y + 1.1, z: e.z }, 'deflect')
    if (c.round + 1 === c.waves.length) end(g, true)
    else {
      c.between = 1.22
      cue(c, 'More of them · +1 health')
      g.emit('chime')
    }
  } else {
    c.slow = max(c.slow || 0, 0.16)
    c.finishZoom = max(c.finishZoom || 0, 0.45)
  }
}
export function runOff(g, e) {
  e.hp = 0
  e.heading = bearing(g.fight.center, e)
  fell(g, e, 'flee', 1.7)
  cue(g.fight, 'He runs')
}
// Whether the next blow he strikes will be one to dodge.
export const nextBlow = (e) => !e.unarmed && (e.type === 1 || (e.type === 2 && e.swings % 2 === 1))
// Harm from a special move, and what it leaves him doing. `part` is one blow of several.
export function wound(g, e, harm, o = {}) {
  const c = g.fight
  const more = harm && !o.part ? (has(g.s, 'blow') ? 1 : 0) + (e.read > c.clock ? 1 : 0) : 0
  e.hp = max(0, e.hp - harm - more)
  if (e.hp < 0.05) e.hp = 0
  e.hit = 1
  e.crack = 0
  e.follow = e.landed = false
  if (o.push) shove(e, o.angle ?? bearing(g.s, e), e.hp ? o.push : max(13, o.push))
  g.recoil = 0.125
  impact(g, e, o.sound ?? 'thud', o.freeze ?? 0.06, o.height ?? 1)
  c.combo++
  c.lastHit = c.clock
  if (o.say) cue(c, o.say)
  if (!e.hp) return fell(g, e)
  if (o.mode) stance(e, o.mode, o.time)
}
// Off the ground and down again somewhere else. `turns` is how many half turns he makes.
export function throwOver(e, to, high, time, turns = 1) {
  e.over = { from: { x: e.x, z: e.z }, to, high, turns }
  e.pushX = e.pushZ = 0
  e.landed = false
  stance(e, 'aloft', time)
}
// Sample each opponent once per swing, using the same arc as the wrist and ribbon.
function outgoing(g, e) {
  const a = g.attack,
    s = g.s,
    c = g.fight
  if (!a || a.special || a.hit.has(e) || !e.hp || a.phase < 0.205 || a.phase > 0.73) return
  if (!intersects(s, a, { x: e.x, z: e.z, y: e.y + 0.93 }, 0.445, 0.85)) return
  a.hit.add(e)
  const tool = a.tool ?? toolOf(s)
  const frontal = cos(bearing(e, s) - e.heading) > 0.18
  const high = a.aim?.zone === 'high',
    low = a.aim?.zone === 'low'
  const breach = high && e.crack > 0
  if (e.type === 1 && e.mode === 'circle' && frontal && !a.counter && !a.strong && !breach && !tool.slip) {
    if (high) e.crack = 1.55
    shove(c, e.heading, 3.65)
    e.brace = 0.23
    impact(g, e, 'clash', 0.034)
    cue(c, high ? 'Guard cracked · high again' : 'Shield · chain three')
    return
  }
  if (e.mode === 'wind' && !a.counter && (e.heavy || e.type === 2)) {
    shove(c, e.heading, 3)
    impact(g, e, 'clash', 0.025)
    cue(c, e.heavy ? 'Dodge!' : 'Brace!')
    return
  }
  const damage = tool.harm * (a.counter ? 3 : (a.strong || breach ? 2 : 1) + (e.read > c.clock ? 1 : 0))
  if (breach) e.crack = 0
  e.hp = max(0, e.hp - damage)
  e.hit = 1
  const angle = bearing(s, e) + (a.aim?.dir || 0) * (low ? 0.56 : 0.34)
  e.sway = a.aim?.dir || 0
  e.stumble = low ? 0.38 : 0
  shove(e, angle, !e.hp ? 15 : a.strong || a.counter ? 9 : low ? 5.4 : 3.1)
  g.recoil = 0.125
  impact(g, e, 'thud', a.counter ? 0.085 : a.strong ? 0.063 : 0.039, high ? 1.52 : low ? 0.35 : 1)
  c.combo++
  c.lastHit = c.clock
  if (a.counter) cue(c, 'Counter ×3')
  if (!e.hp) fell(g, e)
  else if (e.mode === 'stoop') stance(e, 'stagger', 0.6)
  else if (breach) {
    stance(e, 'stagger', 0.68)
    cue(c, 'Guard open')
  } else if (low && e.mode === 'circle' && !e.balance) {
    stance(e, 'stagger', 0.58)
    e.balance = 2.25
    cue(c, 'Off balance')
  } else if (e.mode === 'wind' || e.mode === 'strike') {
    if (a.counter || ((a.strong || tool.stagger) && !e.heavy && e.mode === 'wind' && e.timer > 0.22))
      stance(e, 'stagger', 0.51)
  } else if (e.mode === 'circle' || e.mode === 'retreat') {
    if (tool.stagger) stance(e, 'stagger', 0.36)
    else if (e.type === 0) stance(e, 'retreat', 0.4)
    else if (a.strong) stance(e, 'stagger', 0.46)
  }
}
function end(g, win) {
  const c = g.fight
  c.result = win ? 'win' : 'loss'
  c.outro = 0.82
  c.win = win
  if (win) earn(g.s, 20, 'Fight won')
  else loseStake(g)
}
function hero(g, dt, input) {
  const s = g.s,
    c = g.fight
  const airborne = c.dodge > 0
  for (const k of ['inv', 'guardLock', 'stun', 'cool', 'counter', 'dodge']) c[k] = dec(c[k], dt)
  g.hit = dec(g.hit, dt * 2.7)
  g.recoil = dec(g.recoil, dt)
  g.landing = dec(g.landing, dt * 4.7)
  if (airborne && !c.dodge) {
    g.landing = 0.63
    burst(g, s, 'dust')
    g.emit('land')
  }
  const x = input.x || 0,
    z = input.z || 0,
    mag = min(1, hypot(x, z))
  const aim = bearing(s, c.target)
  if (c.lock) s.yaw = turn(s.yaw, aim, 6.8, dt)
  let a = s.yaw + Math.atan2(x, z)
  const guard = input.guard || c.guardBuffer > 0
  if (!c.stun && c.evadeBuffer && !c.cool && (!g.swing || g.swing < 0.196)) {
    c.dodge = 0.355
    c.cool = (s.kit.feet === 'soft' ? 0.46 : 0.56) * recovery(s)
    c.evadeBuffer = 0
    c.evadeAim = mag > 0.14 ? a : s.heading + PI
    c.evadeSide = sin(c.evadeAim - s.heading)
    c.flip = cos(c.evadeAim - s.heading) < -0.69
    g.attack = null
    g.swing = 0
    burst(g, s, 'dust')
    g.emit('roll')
  }
  if (c.itemBuffer && !g.swing && !c.stun && !c.dodge) {
    c.itemBuffer = 0
    useItem(g)
  }
  c.guarding = !!(
    guard &&
    !c.guardLock &&
    !c.stun &&
    !c.dodge &&
    (!g.swing || g.swing < 0.09) &&
    !(c.counter && c.attackBuffer)
  )
  c.held = c.guarding ? c.held + dt : 0
  c.block = ease(c.block, c.guarding ? 1 : 0, 24, dt)
  if (!c.guarding && !g.attack?.special) c.meter = min(1, c.meter + dt * 0.4 * refillRate(c))
  if (!g.swing && !c.guarding && !c.stun && !c.dodge && c.attackBuffer) {
    const n = c.clock < c.chainUntil ? (g.chain % 3) + 1 : 1
    g.chain = n
    c.chainUntil = c.clock + 0.76
    const tool = inHand(g)
    const aim = c.nextAim
    c.nextAim = null
    const length = strikeTime(tool, n, aim?.zone === 'low' ? 0.43 : aim?.zone === 'high' ? 0.455 : duration)
    g.swing = length
    g.attack = {
      n,
      aim,
      tool,
      length,
      phase: 0,
      hit: new Set(),
      counter: c.counter > 0,
      strong: n === 3,
    }
    c.attackBuffer = c.counter = 0
    g.emit('swing')
  }
  for (const k of ['attackBuffer', 'evadeBuffer', 'guardBuffer', 'itemBuffer']) c[k] = dec(c[k], dt)
  if (g.swing) {
    g.swing = dec(g.swing, dt)
    if (!g.swing) g.attack = null
    else {
      g.attack.before = g.attack.phase
      g.attack.phase = 1 - g.swing / g.attack.length
      if (g.attack.special) specialStep(g, dt)
      if (c.result || c.between) return
    }
  }
  thrownStep(g, dt)
  lobStep(g)
  if (c.result || c.between) return
  const oldX = s.x,
    oldZ = s.z
  const special = !!g.attack?.special
  if (!(c.stun || c.dodge || special)) {
    if (c.lock) s.heading = turn(s.heading, aim, 23, dt)
    else if (mag) s.heading = turn(s.heading, a, 20, dt)
  }
  let speed =
    c.stun || special
      ? 0
      : mag * (c.guarding ? 2.46 : g.windup?.time > 0.14 ? 2.85 : g.swing ? 1.81 : c.lock ? 4.47 : 6.45)
  if (c.dodge) {
    speed = (s.kit.head === 'scarf' ? 13 : 10) * sin((PI * c.dodge) / 0.355)
    a = c.evadeAim
  }
  // A long shaft stops a pace farther off than a short blade.
  const stop = max(1.34, inHand(g).reach * 1.155)
  if (g.attack && !special && g.attack.phase < 0.43 && c.lock) {
    const d = dist(s, c.target),
      counter = g.attack.counter
    if (d > stop && d < (counter ? 5 : 3.13))
      shift(
        g,
        s,
        sin(aim) * min(d - stop, dt * (counter ? 19 : 9)),
        -cos(aim) * min(d - stop, dt * (counter ? 19 : 9)),
      )
  }
  shift(g, s, sin(a) * speed * dt, -cos(a) * speed * dt)
  inertia(g, s, c, dt)
  g.speed = min(7, hypot(s.x - oldX, s.z - oldZ) / dt)
  c.lateral = sin(a - s.heading) * mag
  c.backward = cos(a - s.heading) < -0.4
  g.stride += (c.backward ? -1 : 1) * dt * g.speed * 2.68
  if (g.stride < 0) g.stride += PI * 2
}
function enemy(g, e, dt) {
  const s = g.s,
    c = g.fight,
    dir = bearing(e, s),
    d = dist(e, s)
  e.timer = dec(e.timer, dt)
  e.hit = dec(e.hit, dt * 3)
  for (const key of ['crack', 'balance', 'stumble']) e[key] = dec(e[key] || 0, dt)
  e.brace = dec(e.brace || 0, dt)
  e.block = ease(e.block, e.type === 1 && e.mode === 'circle' ? 1 : 0, 18, dt)
  let a = dir,
    v = 0
  if (e.mode === 'circle') {
    e.heading = turn(e.heading, dir, 11, dt)
    const ready = c.next <= 0 && c.turn === e.index
    const band = ready ? e.spec.range - 0.42 : 3.05
    v = clamp((d - band) * 3, -2.31, e.spec.pace)
    const mate = c.foes[1 - e.index]
    const jam = mate?.hp && dist(e, mate) < 1.55 && dist(mate, s) < d
    const side = jam ? e.side * 3.6 : ready ? 0.26 : e.side * (e.type === 0 ? 1.95 : 0.97)
    a += Math.atan2(side, v)
    v = hypot(side, v)
    if (ready && jam && d > e.spec.range && mate.mode === 'circle') c.turn = mate.index
    if (ready && !e.timer && d <= e.spec.range) {
      e.heavy = nextBlow(e)
      e.swings++
      e.follow = e.type === 2 && !e.heavy && !e.unarmed
      e.n = e.heavy ? 3 : 1
      e.side = c.rand() < 0.5 ? 1 : -1
      stance(
        e,
        'wind',
        e.spec.wind + (e.unarmed ? 0.15 : 0) + (e.heavy ? 0.09 : 0) + c.rand() * 0.175 - 0.055,
      )
      c.next = e.timer + 0.8 + c.rand() * 0.18 + (e.follow ? 0.46 : 0)
      c.turn = (e.index + 1) % c.foes.length
      g.emit('tell', e.heavy ? 1 : 0)
    }
  } else if (e.mode === 'retreat') {
    v = -3.6
    if (!e.timer) stance(e, 'circle', 0.35)
  } else if (e.mode === 'wind') {
    if (e.timer > 0.26) e.heading = turn(e.heading, dir, 14, dt)
    if (!e.timer) {
      stance(e, 'strike', 0.354)
      e.connected = false
      g.emit('swing')
    }
  } else if (e.mode === 'strike') {
    const f = 1 - e.timer / e.duration
    a = e.heading
    if (f < 0.42 && d > 1.05) v = e.type === 0 ? 14.7 : 11.4
    if (f >= 0.32 && f < 0.66) incoming(g, e)
    if (!e.timer && e.mode === 'strike') {
      if (e.follow) {
        e.follow = false
        e.n = 2
        stance(e, 'wind', 0.325)
        g.emit('tell', 0)
      } else stance(e, 'rest', e.spec.rest)
    }
  } else if (e.mode === 'aloft') {
    const f = e.timer ? 1 - e.timer / e.duration : 1,
      { from, to } = e.over
    shift(g, e, from.x + (to.x - from.x) * f - e.x, from.z + (to.z - from.z) * f - e.z)
    if (!e.timer) {
      e.over = null
      e.landed = true
      stance(e, 'floored', 1.35)
      impact(g, e, 'thud', 0.05, 0.2)
      if (e.fallHarm) {
        e.hp = max(0, e.hp - e.fallHarm)
        e.fallHarm = 0
        if (!e.hp) return fell(g, e)
      }
    }
  } else if (e.mode === 'blind') {
    // He strikes out at whoever he bumps into, and it is never the traveler.
    const mate = c.foes.find((m) => m !== e && m.hp && m.mode !== 'aloft')
    e.heading += sin(c.clock * 3.3 + e.index * 2) * dt * 3
    if (mate) e.heading = turn(e.heading, bearing(e, mate), 2.6, dt)
    a = e.heading
    v = 1.5
    const was = e.flail
    e.flail = dec(e.flail, dt)
    if (was > 0.3 && e.flail <= 0.3) {
      g.emit('swing')
      if (mate && dist(e, mate) < 1.75)
        wound(g, mate, 2, {
          part: true,
          angle: bearing(e, mate),
          push: 7,
          mode: 'stagger',
          time: 1,
          say: 'They hit each other',
        })
    }
    if (!e.flail) e.flail = 0.95
    if (!e.timer) stance(e, 'circle', 0.4)
  } else if (!e.timer) stance(e, 'circle', 0.26)
  const x = e.x,
    z = e.z
  shift(g, e, sin(a) * v * dt, -cos(a) * v * dt)
  inertia(g, e, e, dt)
  e.speed = hypot(e.x - x, e.z - z) / dt
  e.stride += min(e.speed, 6) * dt * 2.91
}
function separate(g, p, q, r) {
  const d = dist(p, q)
  if (d >= r) return
  const a = bearing(p, q),
    k = (r - d) * 0.5,
    dx = sin(a) * k,
    dz = -cos(a) * k
  shift(g, p, -dx, -dz)
  shift(g, q, dx, dz)
}
// Somebody who is out of it: lying where he fell, or on his way home.
function leaving(g, e, dt) {
  e.timer = dec(e.timer, dt)
  e.hit = dec(e.hit, dt * 3)
  inertia(g, e, e, dt)
  if (e.mode !== 'flee') return
  const v = 7 * min(1, (e.duration - e.timer) * 4)
  e.x += sin(e.heading) * v * dt
  e.z -= cos(e.heading) * v * dt
  e.y = ground(g.s, e.x, e.z)
  e.speed = v
  e.stride += v * dt * 2.7
}
export function fightTick(g, dt, input) {
  const c = g.fight,
    s = g.s
  if (c.finished) return
  c.elapsed += c.result ? 0 : dt
  if (c.freeze > 0) {
    c.freeze = dec(c.freeze, dt)
    return
  }
  if (c.slow) {
    c.slow = dec(c.slow, dt)
    dt *= 0.43
  }
  if (g.windup) {
    if (c.stun || c.dodge || c.result || c.between || input.guard) g.windup = null
    else holdStep(g, dt)
    // Through the glass there is time to see what is coming.
    if (looking(g)) dt *= 0.42
  }
  s.time += dt
  slowSky(s, dt)
  c.clock += dt
  c.flash = dec(c.flash, dt)
  c.shake = dec(c.shake, dt * 4)
  c.finishZoom = dec(c.finishZoom || 0, dt * 1.8)
  while (g.impacts.length && s.time - g.impacts[0].t > 1.25) g.impacts.shift()
  if (c.clock - c.lastHit > 1.63) c.combo = 0
  if (c.result || c.between) {
    g.speed = 0
    g.swing = dec(g.swing, dt)
    if (g.swing && g.attack) g.attack.phase = 1 - g.swing / g.attack.length
    else g.attack = null
    c.block = dec(c.block, dt * 5)
    c.dodge = dec(c.dodge, dt)
    g.landing = dec(g.landing, dt * 5)
    g.hit = dec(g.hit, dt * 1.4)
    c.lateral = 0
    for (const e of c.foes) leaving(g, e, dt)
    if (c.result) {
      c.outro = dec(c.outro, dt)
      if (!c.outro) {
        if (!c.win) {
          harm(g, 30, c.title ? 'Beaten by ' + c.title.toLowerCase() : 'Beaten by robbers on the road')
          if (s.life.over) return
        }
        c.finished = true
        g.emit('fightResult')
      }
    } else {
      c.between = dec(c.between, dt)
      if (!c.between) {
        c.round++
        c.hp = min(c.full, c.hp + 1)
        spawn(g)
        g.emit('road')
      }
    }
    return
  }
  c.next = dec(c.next, dt)
  // Let the closer bandit take a turn when the other is stuck behind them.
  c.wait = c.next ? 0 : (c.wait || 0) + dt
  if (c.wait > 0.58 && c.foes.length > 1) {
    const near = c.foes.filter((e) => e.hp && e.mode === 'circle').sort((a, b) => dist(a, s) - dist(b, s))[0]
    if (near && dist(s, near) <= near.spec.range) c.turn = near.index
  }
  if (c.foes[c.turn].hp <= 0) c.turn = 1 - c.turn
  hero(g, dt, input)
  for (const [j, e] of c.foes.entries()) {
    if (!e.hp) {
      leaving(g, e, dt)
      continue
    }
    outgoing(g, e)
    if (!e.hp || c.result) continue
    enemy(g, e, dt)
    if (!c.dodge && !g.attack?.free && e.mode !== 'aloft') separate(g, s, e, 0.97)
    for (let k = 0; k < j; k++)
      if (c.foes[k].hp && e.mode !== 'aloft' && c.foes[k].mode !== 'aloft') separate(g, e, c.foes[k], 1.18)
  }
}
