// Holding the strike button. Every traveler has two moves with what they carry:
// one from the start, and one from the third level, reached by holding on to a
// second mark. One table for all eighteen. The poses are in specialPose.js, what
// is drawn round them in specialArt.js.
import { inHand, movesOf, toolOf } from './tools.js'
import { mastered } from './skills.js'
import { bearing, clamp, dist, floor, wrap } from './world.js'
import { breakCargo, burst, scare } from './action.js'
import { cue, nearest, runOff, shift, stance, throwOver, wound } from './combat.js'
import { loose, shatter } from './looseCargo.js'
import { shapes } from './rigid.js'
import { nearby } from './wildlife.js'
import { bed } from './swimming.js'
import { surfaceHeight } from './habitat.js'
import { spend } from './pouch.js'
const { sin, cos, abs, min, max, hypot, PI } = Math

export const FIRST = 0.4
export const SECOND = 0.95
// In a fight a move takes this much of the guard, and waits until there is as much to take.
export const COST = [0.6, 0.8]

// ── Who and what is near ──
const front = (s, p) => abs(wrap(bearing(s, p) - s.heading))
// Nobody, outside a fight. The moves can be made there too.
const foes = (g, range, half = PI) =>
  (g.fight?.foes ?? [])
    .filter((e) => e.hp && e.mode !== 'aloft' && dist(g.s, e) < range && front(g.s, e) < half)
    .sort((a, b) => dist(a, g.s) - dist(b, g.s))
const facing = (g, range, half) => {
  const list = foes(g, range, half)
  return list.includes(g.attack.target) ? g.attack.target : list[0]
}
const watchman = (g, range, half) => {
  const w = g.s.alarm
  return w && g.s.time > w.called && dist(g.s, w) < range && front(g.s, w) < half ? w : null
}
const ahead = (s, d, side = 0) => ({
  x: s.x + sin(s.heading) * d + cos(s.heading) * side,
  z: s.z - cos(s.heading) * d + sin(s.heading) * side,
})
// Crates, jars and casks lying about, nearest first.
function goods(g, range, half) {
  const s = g.s,
    out = []
  const add = (o, p, set) => {
    if (dist(s, p) < range && front(s, p) < half && abs(p.y - s.y) < 2) out.push({ o, p, set })
  }
  for (const o of g.local?.port === s.port && !g.local.room ? g.local.objects : [])
    if (!o.broken && o !== g.local.carried)
      add(o, o.body.position, (x, y, z) => {
        o.body.wakeUp()
        o.body.velocity.set(x, y, z)
      })
  if (!s.wild)
    for (const o of loose(s))
      if (!o.gone && !o.held && !o.stem)
        add(o, o, (x, y, z) => Object.assign(o, { vx: x, vy: y, vz: z, sleep: false }))
  return out.sort((a, b) => dist(a.p, s) - dist(b.p, s))
}
function smash(g, q, dx, dz) {
  if (q.o.body) return breakCargo(g, g.local, q.o, dx, dz, 9)
  if (shapes[q.o.kind].fragile) {
    Object.assign(q.o, { vx: dx * 9, vz: dz * 9 })
    return shatter(g, q.o, 99)
  }
  q.set(dx * 7, 2.4, dz * 7)
}
function animals(g, range, half) {
  const list = []
  if (g.s.port >= 0 && g.s.port < 3 && !g.s.wild)
    nearby(g, (p) => {
      if (p.health && dist(g.s, p) < range && front(g.s, p) < half) list.push(p)
    })
  return list
}
const spook = (g, p, health = p.health) => {
  const d = max(0.01, dist(g.s, p))
  g.herd[p.key] = { health, when: g.s.time, dx: (p.x - g.s.x) / d, dz: (p.z - g.s.z) / d }
  if (!p.pig) g.emit('goat')
}
// A watchman still on his way. The harm is kept until he gets here and fights.
function daze(g, w, seconds, harm = 0) {
  w.hurt = (w.hurt ?? 0) + harm
  w.mode = 'stagger'
  w.timer = seconds
  burst(g, { ...w, y: w.y + 1 }, 'spark')
  g.emit('thud', 3)
}
const bystanders = (g, range) => {
  for (const w of g.local?.port === g.s.port ? g.local.walkers : [])
    if (dist(w.body.position, g.s) < range) scare(w, g.s)
}
// A mark on the scene for specialArt.js to draw: sand, pepper, smoke, a ring.
const show = (g, kind, more = {}) => {
  g.shows ??= []
  g.shows.push({ kind, t: g.s.time, x: g.s.x, y: g.s.y, z: g.s.z, yaw: g.s.heading, port: g.s.port, ...more })
  if (g.shows.length > 12) g.shows.shift()
}
const jolt = (g, freeze, shake, slow = 0) => {
  const c = g.fight
  if (!c) return
  c.freeze = max(c.freeze, freeze)
  c.shake = max(c.shake, shake)
  c.slow = max(c.slow, slow)
}
// Moving with the blow. Ashore the ordinary walk carries it out, so walls still stop it.
function glide(g, speed, dt, yaw = g.s.heading) {
  if (g.fight) shift(g, g.s, sin(yaw) * speed * dt, -cos(yaw) * speed * dt)
  else g.lunge = speed
}
const close = (g, a, dt, stop, speed) => {
  const e = a.target
  if (e && dist(g.s, e) > stop) glide(g, min(speed, (dist(g.s, e) - stop) / dt), dt, bearing(g.s, e))
}
// Men lose their sight once, and then know to cover their eyes.
function blind(g, e, seconds) {
  if (g.fight.clock < (e.wary ?? 0)) return cue(g.fight, 'He covers his eyes')
  e.wary = g.fight.clock + seconds + 5
  e.flail = 0.5
  e.hit = 0.7
  stance(e, 'blind', seconds)
  cue(g.fight, 'Blinded')
}
const muzzle = (g, up) => {
  const s = g.s,
    d = up ? 0.1 : 1.1
  return { x: s.x + sin(s.heading) * d, y: s.y + (up ? 2.3 : 1.48), z: s.z - cos(s.heading) * d }
}
function fire(g, up) {
  g.loadedAt = g.s.time + toolOf(g.s).load
  const p = muzzle(g, up)
  burst(g, p, 'powder', up ? 0 : sin(g.s.heading), up ? 0 : -cos(g.s.heading))
  show(g, 'smoke', { ...p, up })
  g.emit('ordnance', { arm: 'pistol', distance: 6, pan: 0 })
}

// time: seconds. safe: until what share of it no blow can reach you. live: when
// the weapon itself is dangerous to whatever it passes, outside a fight. beats:
// what happens, and when. step: what goes on all the while.
export const specials = {
  drag: {
    name: 'Hook and drag',
    does: 'Hooks a man by the leg and pulls him down. Outside a fight, drags a crate or barrel to you.',
    time: 1.05,
    safe: 0.4,
    live: [],
    beats: [
      [
        0.27,
        (g, a) => {
          if (!g.fight) {
            a.caught = goods(g, 5, 0.8)[0]
            if (a.caught) {
              burst(g, a.caught.p, 'spark')
              g.emit('thud', 4)
              return
            }
            const w = watchman(g, 3.4, 0.8)
            if (w) daze(g, w, 1.8, 2)
            return
          }
          const e = (a.man = facing(g, 3.7, 0.9))
          if (!e) return
          wound(g, e, 2, {
            push: 0,
            height: 0.25,
            sound: 'clash',
            freeze: 0.1,
            mode: 'floored',
            time: 1.75,
            say: 'Hooked',
          })
        },
      ],
      [0.44, (g, a) => (a.man || a.caught) && (g.emit('whoosh'), jolt(g, 0, 0.5))],
    ],
    step(g, a, dt) {
      if (a.phase < 0.27) close(g, a, dt, 2.3, 7)
      if (a.phase < 0.36 || a.phase > 0.68) return
      if (a.man) {
        const d = dist(g.s, a.man),
          v = min(9, max(0, d - 1.2) / dt),
          y = bearing(a.man, g.s)
        shift(g, a.man, sin(y) * v * dt, -cos(y) * v * dt)
        if (v > 2 && g.s.time > (a.dust ?? 0)) {
          a.dust = g.s.time + 0.05
          burst(g, a.man, 'dust', -sin(y), cos(y))
        }
      } else if (a.caught) {
        const to = ahead(g.s, 1.25),
          { p, set } = a.caught
        const k = 1 / max(0.05, (0.68 - a.phase) * a.length)
        set(clamp((to.x - p.x) * k, -11, 11), 0.6, clamp((to.z - p.z) * k, -11, 11))
      }
    },
  },
  fend: {
    name: 'Fend off',
    does: 'Whirls the hook overhead. No blow reaches you, and everyone close is thrown back.',
    time: 1.35,
    safe: 0.88,
    live: [[0.14, 0.8]],
    beats: [
      [0.14, (g) => show(g, 'wind', { life: 0.85, follow: true })],
      ...[0.26, 0.42, 0.58].map((f) => [
        f,
        (g) => {
          g.emit('swing')
          if (g.fight)
            for (const e of foes(g, 2.75))
              wound(g, e, 0.7, {
                part: true,
                push: 6,
                freeze: 0.025,
                height: 1.5,
                mode: 'stagger',
                time: 0.8,
              })
        },
      ]),
      [
        0.77,
        (g) => {
          show(g, 'ring', { size: 3.2 })
          if (!g.fight) return
          for (const e of foes(g, 3.3))
            wound(g, e, 1, { push: 17, freeze: 0.07, mode: 'floored', time: 1.2, say: 'Thrown back' })
          jolt(g, 0.03, 0.9)
        },
      ],
    ],
  },
  round: {
    name: 'Full sweep',
    does: 'A low turn on one heel that knocks down everyone close.',
    time: 1.15,
    safe: 0.42,
    live: [[0.24, 0.62]],
    beats: [[0.24, (g) => (g.emit('whoosh'), show(g, 'ring', { size: 2.7, sand: true, life: 0.75 }))]],
    step(g, a, dt) {
      if (a.phase < 0.24) close(g, a, dt, 1.7, 7)
      if (!g.fight || a.phase < 0.24 || a.phase > 0.62) return
      // The blade turns away from the side it is held on, and takes each man as it comes to him.
      const gone = 0.5 + ((a.phase - 0.24) / 0.36) * 2 * PI
      for (const e of foes(g, 2.6)) {
        const at = (wrap(bearing(g.s, e) - g.s.heading) + 0.9 + 2 * PI) % (2 * PI)
        if (a.hit.has(e) || at > gone) continue
        a.hit.add(e)
        wound(g, e, 2, {
          push: 5,
          height: 0.3,
          freeze: 0.07,
          mode: 'floored',
          time: 1.6,
          say: 'Off his feet',
        })
      }
    },
  },
  scoop: {
    name: 'Scoop',
    does: 'Throws sand or water in their faces. For a while they swing blind and hit each other.',
    time: 1,
    safe: 0.45,
    live: [[0.24, 0.42]],
    beats: [
      [0.17, (g) => burst(g, { ...ahead(g.s, 0.8, -0.3), y: g.s.y }, 'dust')],
      [
        0.33,
        (g) => {
          show(g, g.wading ? 'water' : 'sand', { size: 4.6 })
          g.emit(
            g.wading ? 'splash' : 'whoosh',
            g.wading ? { kind: 'entry', side: 0, power: 0.7 } : undefined,
          )
          if (g.fight) for (const e of foes(g, 5.2, 0.85)) blind(g, e, 2.8)
          const w = watchman(g, 5, 0.85)
          if (w) daze(g, w, 3)
          for (const p of animals(g, 5, 0.85)) spook(g, p)
        },
      ],
    ],
  },
  pepper: {
    name: 'Pepper',
    does: 'A handful of ground pepper in one man’s eyes. He sneezes and swings at anyone.',
    time: 1,
    safe: 0.42,
    live: [],
    beats: [
      [
        0.35,
        (g) => {
          show(g, 'pepper', { size: 3.4 })
          g.emit('throw')
          if (g.fight) {
            const e = facing(g, 4.4, 0.7)
            if (e) {
              blind(g, e, 4)
              e.sneeze = g.s.time
            }
          }
          const w = watchman(g, 4.4, 0.7)
          if (w) daze(g, w, 4)
          for (const p of animals(g, 4, 0.7)) spook(g, p)
        },
      ],
    ],
  },
  pound: {
    name: 'Pound',
    does: 'A leap, and a blow from overhead that breaks any guard and any crate.',
    time: 1.2,
    safe: 0.62,
    live: [],
    beats: [
      [0.16, (g) => (g.emit('jump'), burst(g, g.s, 'dust'))],
      [
        0.53,
        (g, a) => {
          const at = { ...ahead(g.s, 1.3), y: g.s.y }
          show(g, 'ring', { ...at, size: 3.4, crack: true })
          for (let j = 0; j < 3; j++) burst(g, { ...at, y: at.y + 0.05 }, 'dust')
          g.emit('thud', 9)
          if (!g.fight) {
            for (const q of goods(g, 2.4, PI)) {
              const d = max(0.1, dist(g.s, q.p))
              smash(g, q, (q.p.x - g.s.x) / d, (q.p.z - g.s.z) / d)
            }
            const w = watchman(g, 2.4, 1.6)
            if (w) daze(g, w, 2.4, 3)
            return
          }
          const first = facing(g, 2.7, 1.3)
          for (const e of foes(g, 3)) {
            const yaw = bearing(g.s, e)
            wound(g, e, e === first ? 4 : 2, {
              part: e !== first,
              push: 0,
              sound: 'thud',
              height: 0.8,
              freeze: 0.12,
            })
            if (e.hp)
              throwOver(
                e,
                { x: e.x + sin(yaw) * 1.7, z: e.z - cos(yaw) * 1.7 },
                e === first ? 1.1 : 0.7,
                0.55,
              )
          }
          cue(g.fight, first ? 'Pounded' : 'The ground shakes')
          jolt(g, 0.12, 1.6)
          a.hit.add(first)
        },
      ],
    ],
    step(g, a, dt) {
      if (g.fight && a.phase > 0.16 && a.phase < 0.52) close(g, a, dt, 1.35, 6.5)
    },
  },
  look: {
    name: 'Look through it',
    does: 'Names the place you look at, and marks your way to it. In a fight everything slows while you watch for the next blow.',
    time: 0.8,
    safe: 0.5,
    live: [],
    beats: [
      [0.2, (g) => g.emit('pluck', 2)],
      [
        0.4,
        (g) => {
          const e = facing(g, 2.9, 0.8)
          if (e)
            wound(g, e, 2, {
              push: 9,
              height: 1.5,
              freeze: 0.08,
              mode: 'stagger',
              time: 1.1,
              say: 'Seen coming',
            })
        },
      ],
    ],
    step(g, a, dt) {
      if (a.phase > 0.2 && a.phase < 0.4) close(g, a, dt, 1.45, 12)
    },
  },
  size: {
    name: 'Size him up',
    does: 'Finds where he is open and drives the tube home. For a while every blow on him does more.',
    time: 1.2,
    safe: 0.66,
    live: [],
    fight: true,
    beats: [
      [0.15, (g, a) => (g.emit('pluck', 2), a.target && (a.target.read = g.fight.clock + 7))],
      [0.24, (g) => g.emit('whoosh')],
      [
        0.55,
        (g) => {
          const e = facing(g, 2.9, 0.9)
          if (!e) return
          wound(g, e, 3, { push: 3, height: 1.62, sound: 'clash', freeze: 0.14, say: 'Just there' })
          jolt(g, 0.14, 1.1, 0.3)
          const yaw = bearing(g.s, e)
          if (e.hp) throwOver(e, { x: e.x + sin(yaw) * 1.9, z: e.z - cos(yaw) * 1.9 }, 0.75, 0.5)
        },
      ],
    ],
    step(g, a, dt) {
      if (a.phase > 0.22 && a.phase < 0.54) close(g, a, dt, 1.4, 9)
    },
  },
  disarm: {
    name: 'Disarm',
    does: 'Winds round his weapon and throws it out of his hand. He fights on with his fists.',
    time: 1.05,
    safe: 0.52,
    live: [[0.14, 0.5]],
    beats: [
      [
        0.17,
        (g, a) =>
          facing(g, 2.7, 1) &&
          !a.clash &&
          ((a.clash = true), g.emit('clash', 2), burst(g, { ...ahead(g.s, 0.95), y: g.s.y + 1.35 }, 'spark')),
      ],
      [0.29, (g, a) => a.clash && burst(g, { ...ahead(g.s, 0.95, -0.15), y: g.s.y + 1.1 }, 'spark')],
      [
        0.44,
        (g) => {
          const w = !g.fight && watchman(g, 2.7, 1)
          if (w) return daze(g, w, 2.2, 2)
          const e = g.fight && facing(g, 2.8, 1.1)
          if (!e) return
          if (e.unarmed)
            return wound(g, e, 2.5, {
              push: 11,
              height: 1.5,
              freeze: 0.09,
              mode: 'floored',
              time: 1.4,
              say: 'Hilt to the jaw',
            })
          const caught = e.mode === 'wind' || e.mode === 'strike'
          e.unarmed = true
          show(g, 'weapon', { x: e.x, y: e.y + 1.3, z: e.z, land: ahead(e, 1.6, e.side * 2.6), type: e.type })
          wound(g, e, caught ? 3 : 1.5, {
            push: 5,
            height: 1.4,
            sound: 'parry',
            freeze: 0.1,
            mode: 'stagger',
            time: 1.3,
            say: caught ? 'Disarmed as he struck' : 'Disarmed',
          })
          jolt(g, 0.1, 0.6, 0.25)
        },
      ],
    ],
    step(g, a, dt) {
      if (a.phase < 0.2) close(g, a, dt, 1.55, 8)
    },
  },
  beat: {
    name: 'Beat and two cuts',
    does: 'Knocks his weapon wide and cuts twice before he can bring it back.',
    time: 1.25,
    safe: 0.76,
    live: [
      [0.05, 0.15],
      [0.3, 0.42],
      [0.58, 0.72],
    ],
    beats: [
      [
        0.12,
        (g) => {
          const e = g.fight && facing(g, 2.8, 1)
          if (!e) return
          wound(g, e, 0, {
            push: 1,
            height: 1.4,
            sound: 'clash',
            freeze: 0.05,
            mode: 'stagger',
            time: 1.5,
            say: 'Beaten aside',
          })
        },
      ],
      [
        0.38,
        (g) => {
          g.emit('swing')
          const e = g.fight && facing(g, 2.7, 1.1)
          if (e) wound(g, e, 1.7, { part: true, push: 2, freeze: 0.06, mode: 'stagger', time: 1.1 })
        },
      ],
      [
        0.67,
        (g) => {
          g.emit('swing')
          const e = g.fight && facing(g, 2.9, 1.2)
          if (e)
            wound(g, e, 2.3, {
              push: 12,
              freeze: 0.12,
              height: 1.3,
              mode: 'floored',
              time: 1.2,
              say: 'One, two',
            })
          jolt(g, 0, 0.7)
        },
      ],
    ],
    step(g, a, dt) {
      if (a.phase < 0.66) close(g, a, dt, 1.5, 6)
    },
  },
  aim: {
    name: 'Take aim',
    does: 'Hold it steady and let go to fire. When it is empty, holding loads it faster.',
    time: 1,
    safe: 0,
    live: [],
    beats: [
      [
        0.001,
        (g) => {
          fire(g)
          if (g.fight) {
            const e = facing(g, 12, 0.5)
            if (!e) return
            show(g, 'ball', { ...muzzle(g), to: { x: e.x, y: e.y + 1.2, z: e.z } })
            wound(g, e, 4, { push: 15, height: 1.2, freeze: 0.09, mode: 'floored', time: 1.35, say: 'Shot' })
            return jolt(g, 0.09, 1)
          }
          bystanders(g, 9)
          const w = watchman(g, 13, 0.3)
          const prey =
            w ??
            [...animals(g, 13, 0.24), ...goods(g, 13, 0.2).map((q) => ({ ...q.p, q }))].sort(
              (a, b) => dist(a, g.s) - dist(b, g.s),
            )[0]
          const to = prey
            ? { x: prey.x, y: prey.y + (prey.q ? 0 : 0.8), z: prey.z }
            : { ...ahead(g.s, 13), y: g.s.y + 1.5 }
          show(g, 'ball', { ...muzzle(g), to })
          if (!prey) return
          burst(g, to, 'spark')
          const dx = sin(g.s.heading),
            dz = -cos(g.s.heading)
          if (w) daze(g, w, 2.6, 3)
          else if (prey.q) {
            const { o, p } = prey.q
            const q = { o, p, set: prey.q.set }
            smash(g, q, dx, dz)
          } else {
            spook(g, prey, 0)
            g.s.ship.food = min(100, g.s.ship.food + 5)
            g.notice('Provisions +5')
          }
        },
      ],
    ],
  },
  warn: {
    name: 'Warning shot',
    does: 'A shot at the sky. They all flinch, and the weakest of them runs.',
    time: 1.15,
    safe: 0.5,
    live: [],
    beats: [
      [
        0.001,
        (g) => {
          fire(g, true)
          if (!g.fight) {
            bystanders(g, 16)
            for (const p of animals(g, 16, PI)) spook(g, p)
            const w = watchman(g, 9, PI)
            if (w) {
              g.s.alarm = null
              g.notice('The watchman runs')
            }
            return
          }
          const list = foes(g, 14)
          for (const e of list) {
            e.hit = 0.6
            stance(e, 'stagger', 1.6)
          }
          const weak = [...list].sort((a, b) => a.hp - b.hp)[0]
          cue(g.fight, 'They flinch')
          jolt(g, 0.06, 1.2)
          // A fresh man on his own holds his ground.
          if (weak && (list.length > 1 || weak.hp <= weak.spec.hp / 2)) g.attack.weak = weak
        },
      ],
      [0.42, (g, a) => a.weak?.hp > 0 && runOff(g, a.weak)],
    ],
  },
  pass: {
    name: 'Passing cut',
    does: 'One long stride through them. It cuts everyone along the line.',
    time: 1.25,
    safe: 0.42,
    live: [[0.14, 0.34]],
    free: true,
    beats: [
      [
        0.13,
        (g, a) => {
          a.from = { x: g.s.x, z: g.s.z }
          const d = a.target ? dist(g.s, a.target) : 3
          a.speed = clamp(d + 1.75, 3.6, 6.4) / (0.17 * a.length)
          g.emit('whoosh')
          burst(g, g.s, 'dust', -sin(g.s.heading), cos(g.s.heading))
          if (!g.fight) return
          // Who is on the line is settled as he starts.
          a.line = foes(g, 6.6, PI).filter((e) => {
            const q = wrap(bearing(g.s, e) - g.s.heading),
              r = dist(g.s, e)
            return cos(q) > 0 && abs(r * sin(q)) < 1.15
          })
        },
      ],
      [
        0.31,
        (g, a) => show(g, 'cut', { x: a.from.x, z: a.from.z, y: g.s.y + 1.12, to: { x: g.s.x, z: g.s.z } }),
      ],
      [
        0.5,
        (g, a) => {
          if (!g.fight) return
          for (const e of a.line)
            if (e.hp)
              wound(g, e, 3, {
                push: 4,
                height: 1.2,
                sound: 'clash',
                freeze: 0.16,
                mode: 'floored',
                time: 1.5,
                say: 'Passed through',
              })
          if (a.line.length) jolt(g, 0.16, 0.8, 0.35)
        },
      ],
    ],
    step(g, a, dt) {
      if (a.phase > 0.13 && a.phase < 0.3) glide(g, a.speed, dt, a.heading)
    },
  },
  unbroken: {
    name: 'Unbroken cuts',
    does: 'Six cuts without a pause, turning as you go.',
    time: 1.9,
    safe: 0.9,
    live: [[0.04, 0.88]],
    beats: [0.08, 0.22, 0.38, 0.52, 0.67, 0.84].map((f, j) => [
      f,
      (g) => {
        g.emit('swing')
        if (!g.fight) return
        const last = j === 5
        for (const e of last ? [facing(g, 2.8, 1.2)] : foes(g, 2.5, j === 2 || j === 4 ? PI : 1.3))
          if (e)
            wound(g, e, last ? 2.2 : 0.75, {
              part: !last,
              push: last ? 14 : 0.8,
              height: last ? 1 : 1.2 + 0.2 * sin(j * 2),
              freeze: last ? 0.13 : 0.03,
              mode: last ? 'floored' : 'stagger',
              time: last ? 1.4 : 0.7,
              say: last ? 'Six' : ['One', 'Two', 'Three', 'Four', 'Five'][j],
            })
        if (last) {
          show(g, 'ring', { ...ahead(g.s, 1), size: 2.2 })
          jolt(g, 0, 1.2)
        }
      },
    ]),
    step(g, a, dt) {
      if (g.fight) {
        const e = (a.target = a.target?.hp ? a.target : nearest(g.fight, g.s))
        if (e) g.s.heading += wrap(bearing(g.s, e) - g.s.heading) * min(1, dt * 7)
        close(g, a, dt, 1.55, 4.4)
      } else glide(g, a.phase < 0.85 ? 2.6 : 0, dt)
    },
  },
  inside: {
    name: 'Step inside',
    does: 'Ducks under his arm and stabs from behind. If he was striking, it does double harm.',
    time: 1.15,
    safe: 0.5,
    live: [[0.42, 0.6]],
    free: true,
    beats: [
      [
        0.1,
        (g, a) => {
          g.emit('roll')
          burst(g, g.s, 'dust')
          const e = g.fight && facing(g, 4.2, PI)
          if (!e) return
          a.man = e
          a.caught = e.mode === 'wind' || e.mode === 'strike'
          a.start = bearing(e, g.s)
          a.gap = dist(e, g.s)
        },
      ],
      [
        0.49,
        (g, a) => {
          const e = a.man
          if (!e?.hp) return
          wound(g, e, a.caught ? 5 : 2.5, {
            push: 7,
            height: 1.05,
            freeze: a.caught ? 0.15 : 0.09,
            mode: 'floored',
            time: 1.45,
            say: a.caught ? 'Under his arm · double' : 'Behind him',
          })
          jolt(g, 0, a.caught ? 1.1 : 0.6, a.caught ? 0.35 : 0)
        },
      ],
    ],
    step(g, a, dt) {
      if (!a.man) {
        if (!g.fight && a.phase > 0.1 && a.phase < 0.45) glide(g, 5, dt)
        return
      }
      if (a.phase < 0.1 || a.phase > 0.48) return
      // Half a circle round him, close enough to touch.
      const e = a.man,
        f = clamp((a.phase - 0.1) / 0.36, 0, 1),
        k = f * f * (3 - 2 * f)
      const yaw = a.start + a.side * PI * 0.94 * k,
        r = a.gap + (1.16 - a.gap) * min(1, k * 1.7)
      shift(g, g.s, e.x + sin(yaw) * r - g.s.x, e.z - cos(yaw) * r - g.s.z)
      g.s.heading = bearing(g.s, e)
      e.heading = a.phase < 0.3 ? e.heading : e.heading + wrap(a.start - e.heading) * min(1, dt * 10)
    },
  },
  sample: {
    name: 'Cut a sample',
    does: 'Slits his belt. He trips and drops his silver. At a dealer’s, every ware is sampled before you ask.',
    time: 1.15,
    safe: 0.5,
    live: [
      [0.15, 0.26],
      [0.31, 0.41],
    ],
    beats: [
      [
        0.22,
        (g) => {
          g.emit('swing')
          const e = g.fight && facing(g, 2.7, 1)
          if (e)
            wound(g, e, 0.75, { part: true, push: 0, height: 0.95, freeze: 0.04, mode: 'stagger', time: 0.9 })
        },
      ],
      [
        0.38,
        (g) => {
          g.emit('swing')
          const e = g.fight && facing(g, 2.7, 1)
          if (!e) return
          const silver = e.cut ? 0 : 2 + e.type
          e.cut = true
          if (silver) {
            g.s.coins += silver
            show(g, 'coins', { x: e.x, y: e.y + 0.95, z: e.z, n: silver + 5, to: { x: g.s.x, z: g.s.z } })
            g.emit('silver')
          }
          wound(g, e, 1.5, {
            push: 0.6,
            height: 0.9,
            freeze: 0.08,
            mode: 'tripped',
            time: 1.9,
            say: silver ? `Belt cut · +${silver} silver` : 'Tripped',
          })
        },
      ],
    ],
    step(g, a, dt) {
      if (a.phase < 0.3) close(g, a, dt, 1.4, 8)
      // Back out of the way as he falls.
      else if (g.fight && a.phase > 0.37 && a.phase < 0.6) glide(g, -5.2, dt)
    },
  },
  cast: {
    name: 'Throw it',
    does: 'Throws the spear at a man, or into the shallows for fish. Walk over it to pick it up.',
    time: 0.95,
    safe: 0,
    live: [],
    beats: [
      [
        0.3,
        (g, a) => {
          const s = g.s,
            to = a.target ?? null
          const prey =
            !g.fight &&
            (watchman(g, 14, 0.35) ?? animals(g, 14, 0.3).sort((p, q) => dist(p, s) - dist(q, s))[0])
          const yaw = to ? bearing(s, to) : prey ? bearing(s, prey) : s.heading
          g.thrown = {
            x: s.x + sin(yaw) * 1.3,
            y: s.y + 1.52,
            z: s.z - cos(yaw) * 1.3,
            yaw,
            fall: 0,
            left: g.fight ? 11 : 12,
            t: s.time,
            port: s.port,
            flying: true,
            trail: [],
          }
          g.emit('throw')
          g.emit('whoosh')
        },
      ],
    ],
  },
  brace: {
    name: 'Brace it',
    does: 'Sets the butt in the ground. The next man who comes at you goes over your head.',
    time: 2.5,
    safe: 0,
    live: [],
    beats: [
      [0.05, (g) => (g.emit('thud', 3), burst(g, { ...ahead(g.s, -0.3), y: g.s.y }, 'dust'))],
      // He beckons, and whoever is nearest takes it badly.
      [
        0.2,
        (g) => {
          const c = g.fight
          if (!c) return
          c.next = 0
          const e = nearest(c, g.s)
          if (e?.mode === 'circle') {
            c.turn = e.index
            e.timer = 0
          }
          cue(c, 'Come on')
        },
      ],
    ],
    step(g) {
      const e = g.fight?.target
      if (e) g.s.heading += wrap(bearing(g.s, e) - g.s.heading) * 0.12
    },
  },
  // What bracing turns into when somebody comes.
  heave: {
    name: 'Brace it',
    time: 1.2,
    safe: 1,
    live: [],
    beats: [[0.06, (g) => g.emit('clash', 2)]],
  },
  // What is in the pouch, eaten, scattered or thrown. Nothing guards you meanwhile.
  bite: {
    name: 'Eat',
    time: 1.05,
    safe: 0,
    live: [],
    beats: [
      [0.14, (g) => g.emit('cloth')],
      [0.5, spend],
    ],
  },
  strew: { name: 'Scatter', time: 0.85, safe: 0, live: [], beats: [[0.36, spend]] },
  toss: {
    name: 'Throw',
    time: 0.95,
    safe: 0,
    live: [],
    beats: [
      [0.16, (g) => g.emit('pluck', 1)],
      [0.44, spend],
    ],
    // A step back from a man too close to throw it at.
    step(g, a, dt) {
      if (a.phase < 0.36 && a.target && dist(g.s, a.target) < 3.4) glide(g, -6.5, dt)
    },
  },
}

// A blow that lands on a planted spear.
export function runOnto(g, e) {
  begin(g, 'heave')
  const s = g.s,
    yaw = bearing(s, e)
  s.heading = yaw
  g.attack.heading = yaw
  wound(g, e, 0, { push: 0, height: 1, sound: 'parry', freeze: 0.14, say: 'Over he goes' })
  throwOver(e, { x: s.x - sin(yaw) * 2.5, z: s.z + cos(yaw) * 2.5 }, 2.35, 0.78, 3)
  e.fallHarm = 5
  jolt(g, 0.14, 1, 0.55)
}

// ── Holding and letting go ──
const usable = (g, key) => !!g.fight || !specials[key].fight
const empty = (g) => !!toolOf(g.s).load && g.s.time < (g.loadedAt ?? 0)
// How far the hold has got: nothing, the first mark or the second.
export function mark(g) {
  const w = g.windup
  if (!w || g.thrown || w.time < FIRST) return 0
  return w.time >= SECOND && mastered(g.s) && usable(g, movesOf(g.s)[1]) ? 2 : 1
}
export const held = (g) => {
  const n = mark(g)
  return n ? movesOf(g.s)[n - 1] : null
}
// How far the eye has drawn in: closer while the button is held, and back as the blow goes.
export const tension = (g) =>
  g.windup && !g.thrown
    ? clamp((g.windup.time - 0.1) / SECOND, 0, 1)
    : g.attack?.special
      ? -0.45 * sin(PI * min(1, g.attack.phase * 1.4))
      : 0
export const looking = (g) => held(g) === 'look' && g.windup.time < (g.fight ? 3.4 : Infinity)
// On land the glass is for finding the way.
export const peering = (g) => !g.fight && !g.s.wild && looking(g)
// How full the two parts of the ring are.
export function filling(g) {
  const w = g.windup
  if (!w || g.thrown) return [0, 0]
  if (w.loading) return [1 - clamp((g.loadedAt - g.s.time) / toolOf(g.s).load, 0, 1), 0]
  const more = mastered(g.s) && usable(g, movesOf(g.s)[1])
  return [
    clamp((w.time - 0.12) / (FIRST - 0.12), 0, 1),
    more ? clamp((w.time - FIRST) / (SECOND - FIRST), 0, 1) : 0,
  ]
}
export function holdStep(g, dt) {
  const w = g.windup
  if (!w || g.swing) return
  w.down = (w.down ?? 0) + dt
  if (g.thrown) return
  w.loading = empty(g)
  if (w.loading) {
    g.loadedAt -= dt * 3
    if (empty(g)) return
    w.loading = false
    g.emit('pluck', 3)
  }
  const was = mark(g)
  // Too tired to go on to the next mark: the arms stay up and wait.
  const next = w.time < FIRST ? FIRST : SECOND,
    c = g.fight
  w.tired = !!c && w.time < SECOND && w.time + dt >= next && c.meter < COST[next === FIRST ? 0 : 1]
  if (w.tired) return
  w.time += dt
  if (mark(g) > was) {
    w.flash = g.s.time
    g.emit('pluck', mark(g) === 2 ? 5 : 3)
  }
}
export function begin(g, key) {
  const s = g.s,
    c = g.fight,
    spec = specials[key]
  // Outside a fight there is nobody to hit with it.
  if (key === 'look' && !c && !s.wild) return false
  const target = c ? (c.lock && c.target?.hp ? c.target : nearest(c, s)) : null
  if (target) s.heading = bearing(s, target)
  g.swing = spec.time
  g.chain = 0
  g.nextChain = 0
  g.attack = {
    special: key,
    tool: inHand(g),
    n: 1,
    hit: new Set(),
    length: spec.time,
    live: spec.live,
    free: !!spec.free,
    phase: 0,
    before: 0,
    strong: true,
    aim: null,
    beat: 0,
    target,
    heading: s.heading,
    side: target && c.foes.length > 1 ? 1 : -1,
  }
  if (c) {
    c.attackBuffer = 0
    c.chainUntil = 0
    // The braced spear is paid for once, when it is set.
    const n = movesOf(s).indexOf(key)
    if (n >= 0) c.meter = max(0, c.meter - COST[n])
  }
  g.emit('swing')
  return true
}
export function specialStep(g, dt) {
  const a = g.attack,
    spec = specials[a.special]
  if (g.fight && a.phase < spec.safe) g.fight.inv = max(g.fight.inv, 0.05)
  while (a.beat < spec.beats.length && a.phase >= spec.beats[a.beat][0]) {
    spec.beats[a.beat++][1](g, a)
    if (g.attack !== a || g.fight?.result) return
  }
  spec.step?.(g, a, dt)
}

// ── A spear in the air, and in the ground ──
export function thrownStep(g, dt) {
  const q = g.thrown,
    s = g.s,
    c = g.fight
  if (!q) return
  if (q.port !== s.port || s.room || s.life.over || s.time - q.t > 25) {
    g.thrown = null
    return
  }
  if (!q.flying) {
    if (s.time - q.t > 0.55 && dist(s, q) < 1.25 && !g.swing) {
      g.thrown = null
      g.caughtAt = s.time
      g.emit('pluck', 4)
    }
    return
  }
  const level = (x, z) =>
    s.wild ? s.y : s.port < 3 ? floor(s.port, x, z) : surfaceHeight(s.port, x, z, s.country)
  const land = (x, z) => {
    if (c) {
      const d = max(1, hypot(x - c.center.x, z - c.center.z) / (c.size - 0.65))
      x = c.center.x + (x - c.center.x) / d
      z = c.center.z + (z - c.center.z) / d
    }
    Object.assign(q, { flying: false, x, z, y: max(level(x, z), s.port >= 0 && !s.wild ? -0.35 : -9) })
    burst(g, { x, y: q.y + 0.05, z }, 'dust')
    g.emit('thud', 3)
  }
  const step = 24 * dt,
    before = { x: q.x, z: q.z }
  q.x += sin(q.yaw) * step
  q.z -= cos(q.yaw) * step
  q.fall += 5 * dt
  q.y -= q.fall * dt
  q.left -= step
  // How near the shaft passed to somebody during this step.
  const passed = (p, r) => {
    const u = (p.x - before.x) * sin(q.yaw) - (p.z - before.z) * cos(q.yaw),
      v = (p.x - before.x) * cos(q.yaw) + (p.z - before.z) * sin(q.yaw)
    return abs(v) < r && u > -0.6 && u < step + 0.5
  }
  const behind = (p, d) => land(p.x + sin(q.yaw) * d, p.z - cos(q.yaw) * d)
  if (c) {
    const e = c.foes.find((e) => e.hp && e.mode !== 'aloft' && passed(e, 0.6))
    if (e) {
      wound(g, e, 3, {
        angle: q.yaw,
        push: 14,
        height: 1.2,
        freeze: 0.11,
        mode: 'floored',
        time: 1.5,
        say: 'Speared',
      })
      jolt(g, 0.11, 0.9)
      return behind(e, 0.7)
    }
  } else {
    const w = s.alarm
    if (w && s.time > w.called && passed(w, 0.6)) {
      daze(g, w, 2.4, 3)
      return behind(w, 0.6)
    }
    const beast = animals(g, 16, PI).find((p) => passed(p, 0.6))
    if (beast) {
      spook(g, beast, 0)
      s.ship.food = min(100, s.ship.food + 5)
      g.notice('Provisions +5')
      return behind(beast, 0.4)
    }
    const hit = goods(g, 16, PI).find((o) => passed(o.p, 0.35) && o.p.y > q.y - 1.6)
    if (hit && shapes[hit.o.kind]?.fragile) {
      smash(g, hit, sin(q.yaw), -cos(q.yaw))
      return behind(hit.p, 0.2)
    }
  }
  const wet = s.port >= 0 && !s.wild && !c && bed(s, q.x, q.z) < 0.02
  if (wet && (q.left < 7 || q.y < 0.35)) {
    burst(g, { x: q.x, y: 0.1, z: q.z }, 'spark')
    show(g, 'water', { x: q.x, y: 0, z: q.z, yaw: q.yaw, size: 1.2, up: true })
    g.emit('splash', { kind: 'entry', side: 0, power: 0.5 })
    land(q.x, q.z)
    // There are fish to be had again after a while.
    if (s.time >= (g.fishAt ?? 0) && s.ship.food < 100) {
      g.fishAt = s.time + 40
      s.ship.food = min(100, s.ship.food + 6)
      q.fish = true
      g.notice('A fish · provisions +6')
    }
    return
  }
  if (q.left <= 0 || q.y < level(q.x, q.z) + 0.1) land(q.x, q.z)
}
