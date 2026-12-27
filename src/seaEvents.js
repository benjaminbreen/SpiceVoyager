// What happens on a passage. By night the pilot calls you up to take the star,
// or a seam opens below. By day a fish takes the hook, another ship comes within
// hail, there is rain to be caught, or the lead is cast for the bottom. Now and
// then it is something rarer: seaFinds.js has the lucky meetings, seaPerils.js
// the storm and the reef, and seaLuck.js how often each comes. The sources page
// says what is drawn from the period and what is invented.
import { allPorts as ports } from './coasts.js'
import { clamp, inline } from './world.js'
import { goodInfo, homePortOf, tokenOf } from './goods.js'
import { heardAgo } from './market.js'
import { priceAt, quoteRow, stamp, pledged } from './commerce.js'
import { fullHold } from './hold.js'
import { company, day, hands, remember, vessel } from './company.js'
import { earn, once, gifted } from './skills.js'
import { wetBale } from './landfall.js'
import { canSight, keepSight, newSight, shorten, spareDays, tickSight } from './starSight.js'
import { damage, fate, luck } from './seaLuck.js'
import { amber, hulk, pilgrims } from './seaFinds.js'
import { reef, storm } from './seaPerils.js'
const { abs, floor, hypot, max, min, round } = Math

// How far along the passage each watch falls, from 0 to 1.
export const NIGHT = 0.42,
  SMALL_HOURS = 0.6,
  BEFORE_DAWN = 0.76,
  DAY = 0.8

// ── A leak ──
// A worn hull opens a seam more often, and braces hold it together.
export function leaks(s, q) {
  const t = s.ship.trade
  if (!t.legs || t.leaked === t.legs - 1) return false
  const chance = (0.14 + 0.75 * (1 - s.ship.hull / 100)) * (t.frame === 'ribs' ? 0.5 : 1)
  return luck(s, q, 'leak')() < chance
}
// The planks run from 0 to 1 along the side and from 0 at the water to 1 above it.
function newLeak(s, q) {
  const r = luck(s, q, 'seam'),
    side = r() < 0.5 ? 0 : 1
  const spot = { x: side ? 0.62 + 0.32 * r() : 0.06 + 0.32 * r(), y: 0.2 + 0.6 * r() }
  // Other seams are only damp. They shine too, but nothing runs from them.
  const damp = [0.12, 0.34, 0.5, 0.68, 0.88]
    .map((x) => ({ x: x + 0.1 * (r() - 0.5), y: 0.15 + 0.7 * r() }))
    .filter((p) => abs(p.x - spot.x) > 0.11)
  return {
    spot,
    damp,
    lamp: { x: 0.5, y: 0.6 },
    water: 0,
    plug: 0,
    near: 0,
    skill: hands(s, 'carpenter') ? 1.6 : 1,
  }
}
// `aim` is where the hand points, or how far it moves the lantern.
function tickLeak(v, dt, held, aim) {
  const { lamp, spot } = v
  if (aim?.to) {
    const k = 1 - Math.exp(-11 * dt)
    lamp.x += (aim.to.x - lamp.x) * k
    lamp.y += (aim.to.y - lamp.y) * k
  } else if (aim) {
    lamp.x += aim.x * dt * 0.55
    lamp.y += aim.y * dt * 1.1
  }
  lamp.x = clamp(lamp.x, 0, 1)
  lamp.y = clamp(lamp.y, 0, 1)
  // The side is about three times as long as it is high.
  const off = hypot((lamp.x - spot.x) * 3, lamp.y - spot.y)
  v.near = clamp(1.25 - off / 1.1, 0, 1)
  v.found = off < 0.3
  v.held = held
  if (held && v.found) v.plug = min(1, v.plug + (dt / 1.5) * v.skill)
  else v.plug = max(0, v.plug - dt * 0.25)
  v.water = min(1, v.water + (dt / 24) * (1 - v.plug * 0.8) * (v.skill > 1 ? 0.7 : 1))
  if (v.plug === 1) v.grade = v.water < 0.42 ? 'quick' : 'slow'
  else if (v.water === 1) v.grade = 'lost'
  return !!v.grade
}
function keepLeak(g, q, v) {
  const s = g.s,
    grade = v.grade ?? (hands(s, 'carpenter') ? 'quick' : 'slow')
  const hull = { quick: 0, slow: 4, lost: 8 }[grade]
  if (hull) damage(s, hull)
  s.ship.trade.leaked = s.ship.trade.legs
  q.leak = { grade, hull, wet: grade === 'lost' && wetBale(s) }
  if (v.grade && grade !== 'lost') earn(s, grade === 'quick' ? 8 : 5, 'Leak stopped')
  return q.leak
}

// ── A fish on the line ──
const fishes = {
  dorado: { name: 'dorado', food: 12, haul: 6.2, rest: [1.5, 2.6], run: [0.9, 1.5] },
  bonito: { name: 'bonito', food: 8, haul: 4.6, rest: [0.9, 1.7], run: [0.85, 1.25] },
}
function newFish(s, q) {
  const r = luck(s, q, 'fish')
  return {
    fish: r() < 0.6 ? 'dorado' : 'bonito',
    r,
    far: 1,
    strain: 0,
    slack: 0,
    runs: false,
    turn: 2.4,
    side: 1,
  }
}
function tickFish(v, dt, held) {
  const f = fishes[v.fish]
  // It has to strike before there is anything to haul.
  if (v.t < 1.5) return false
  v.turn -= dt
  if (v.turn <= 0) {
    v.runs = !v.runs
    if (v.runs) v.side = -v.side
    v.turn = (([a, b]) => a + (b - a) * v.r())(v.runs ? f.run : f.rest)
    v.changed = v.t
  }
  v.held = held
  // It turns a moment before the pull comes, which is the time to let go.
  const pull = v.runs && v.t - (v.changed ?? 0) > 0.32
  if (held && !pull) v.far = max(0, v.far - dt / f.haul)
  if (!held && v.runs) v.far = min(1.15, v.far + dt * 0.07)
  v.strain = clamp(v.strain + dt * (held && pull ? 2.2 : -1.1), 0, 1)
  v.slack = held || v.runs ? max(0, v.slack - dt) : v.slack + dt
  if (v.far === 0) v.grade = 'caught'
  else if (v.strain === 1) v.grade = 'parted'
  else if (v.slack > 4.5) v.grade = 'thrown'
  return !!v.grade
}
function keepFish(g, q, v) {
  const s = g.s,
    caught = v.grade === 'caught'
  const food = caught ? round(fishes[v.fish].food * (hands(s, 'cook') ? 1.5 : 1)) : 0
  // It is eaten on the way, so the stores last longer.
  q.food = max(0, q.food - food)
  if (caught) earn(s, 5, 'Fish caught')
  return (q.day = { kind: 'fish', fish: v.fish, grade: v.grade ?? 'none', food })
}

// ── Another ship ──
// Captains already carry cargoes between the ports. One who is at sea now, and
// whose road crosses yours, may have something to sell or a use for what you hold.
export function offersAt(s, q, c) {
  const list = [],
    t = s.ship.trade,
    name = (key) => inline(goodInfo(key).name)
  const cost = goodInfo(c.cargo).cost,
    ask = max(cost, round(cost * (1.16 - 0.03 * c.relation))),
    worth = priceAt(s, c.cargo, q.to, cost)
  if (
    c.loaded !== 0 &&
    c.at !== q.to &&
    homePortOf(c.cargo) !== q.to &&
    worth > ask + 6 &&
    !fullHold(s) &&
    s.coins >= ask
  )
    list.push({
      a: 'meet-buy',
      price: ask,
      say: `Buy ${name(c.cargo)} · ${ask} silver`,
      note: `Fetches about ${worth} in ${ports[q.to].name}, ${heardAgo(s, q.to)}`,
    })
  if (c.to !== q.to) {
    const best = t.lots
      .filter((l) => !pledged(l) && !l.owed && !l.wet && l.key !== c.cargo)
      .filter((l) => homePortOf(l.key) !== c.to && l.from !== c.to)
      .map((lot) => ({
        lot,
        price: min(c.cash, round(quoteRow(s, lot, c.to, 0) * (0.86 + 0.02 * c.relation))),
        there: quoteRow(s, lot, q.to, 0),
      }))
      .filter((o) => o.price > o.lot.cost && o.price > o.there)
      .sort((a, b) => b.price - b.there - (a.price - a.there))[0]
    if (best)
      list.push({
        a: 'meet-sell',
        price: best.price,
        lot: best.lot.id,
        say: `Sell your ${name(best.lot.key)} · ${best.price} silver`,
        note: best.there
          ? `Fetches about ${best.there} in ${ports[q.to].name}`
          : `Nobody buys it in ${ports[q.to].name}`,
      })
  }
  const h = s.ship
  if (s.coins >= 6 && (h.water - q.water < 45 || h.food - q.food < 45))
    list.push({
      a: 'meet-stores',
      price: 6,
      say: 'Buy water and rice · 6 silver',
      note: 'Enough for eight days',
    })
  return list
}
export function passing(s, q) {
  const near = (company(s)?.captains ?? []).filter(
    (c) =>
      c.port < 0 &&
      !c.wreck &&
      !c.retired &&
      c.loaded !== 0 &&
      c.id !== q.rival?.master &&
      c.relation > -3 &&
      [c.at, c.to].some((i) => i === q.to || i === q.from) &&
      !(c.at === q.from && c.to === q.to) &&
      offersAt(s, q, c).length,
  )
  return near[floor(luck(s, q, 'captain')() * near.length)]
}
function newShip(s, q) {
  const c = passing(s, q),
    b = vessel(s, c)
  return { c, offers: offersAt(s, q, c), ship: b, out: max(1, day(s) - (c.wake - c.duration)) }
}
export function answerShip(g, q, v, a) {
  const s = g.s,
    t = s.ship.trade,
    c = v.c,
    o = v.offers.find((x) => x.a === a)
  if (v.grade || (a !== 'meet-on' && !o)) return false
  if (a === 'meet-buy') {
    if (c.loaded === 0 || fullHold(s) || s.coins < o.price) return false
    s.coins -= o.price
    c.cash += o.price
    c.loaded = Math.max(0, (c.loaded ?? 1) - 1)
    t.lots.push({
      key: c.cargo,
      from: c.at,
      cost: o.price,
      baseCost: goodInfo(c.cargo).cost,
      owed: 0,
      sailed: true,
      // Nobody opens a lot at sea, and one in five of the dearer goods is not what it is sold as.
      ...(tokenOf(c.cargo) && luck(s, q, 'false')() < 0.2 && { flaw: true, known: false }),
    })
    stamp(s, t.lots.at(-1))
  } else if (a === 'meet-sell') {
    const j = t.lots.findIndex((l) => l.id === o.lot && !pledged(l) && !l.owed)
    if (j < 0) return false
    s.coins += o.price
    c.cash -= o.price
    t.profit += o.price - t.lots[j].cost
    t.lots.splice(j, 1)
  } else if (a === 'meet-stores') {
    const h = s.ship
    s.coins -= o.price
    h.food = min(100 + q.food, h.food + 16)
    h.water = min((h.gear.tank ? 150 : 100) + q.water, h.water + 24)
  }
  v.grade = a.slice(5)
  if (o) {
    remember(s, c, 1, 'Traded with you at sea')
    earn(s, 6, 'Trade at sea')
  } else once(s, 'met', 4, 'Ship met at sea')
  return true
}
function keepShip(g, q, v) {
  return (q.day = { kind: 'ship', name: v.c.name, ship: v.c.ship, grade: v.grade ?? 'on' })
}

// ── Rain ──
// An awning is spread and dished to a spout. It is salt from the spray at first,
// so what runs off early spoils the cask, and the cloth splits if it is let fill.
export const rain = {
  make(s, q) {
    const r = luck(s, q, 'rain')
    return {
      belly: 0.12,
      clean: 0,
      cask: 0,
      foul: 0,
      rate: 0.13 + 0.05 * r(),
      rinse: 4.2 + 2.2 * r(),
      left: 13 + 3 * r(),
    }
  },
  tick(v, dt, held) {
    if (v.t < 1) return false
    v.held = held
    v.left -= dt
    v.clean = min(1, v.clean + dt / v.rinse)
    v.belly = max(0, v.belly + dt * (v.left > 0 ? v.rate : 0) - (held && v.belly > 0 ? dt * 0.19 : 0))
    if (held && v.belly > 0) {
      v.cask = min(1, v.cask + dt / 5.5)
      v.foul += (dt / 5.5) * max(0, 0.75 - v.clean)
    }
    if (v.belly >= 1) v.grade = v.cask > 0.45 ? 'some' : 'split'
    else if (v.cask === 1 || v.left <= 0) v.grade = v.foul > 0.16 ? 'salt' : v.cask > 0.7 ? 'full' : 'some'
    return !!v.grade
  },
  keep(g, q, v) {
    const grade = v.grade ?? 'some',
      water = min(q.water, { full: 18, some: 9, salt: 4, split: 0 }[grade])
    // It is drunk on the way. Rain water does not keep.
    q.water -= water
    if (v.grade && water) earn(g.s, grade === 'full' ? 6 : 3, 'Rain caught')
    return (q.day = { kind: 'rain', grade, water })
  },
  words(v) {
    const got = v.kept?.water
    return {
      title: 'Rain',
      say:
        v.grade === 'full'
          ? `The cask is full and sweet. ${got} water saved.`
          : v.grade === 'some'
            ? `The cask is part full. ${got} water saved.`
            : v.grade === 'salt'
              ? `It is brackish. Only ${got} of it is fit to drink.`
              : v.grade === 'split'
                ? 'The awning splits and it all goes down the scuppers.'
                : v.belly > 0.8
                  ? 'The awning is near splitting. Let some run out.'
                  : v.held
                    ? v.clean < 0.75
                      ? 'It tastes of salt.'
                      : v.belly > 0
                        ? 'It runs sweet.'
                        : 'It has run dry. Let it fill.'
                    : v.clean < 0.75
                      ? 'The first of it washes the salt out of the awning. Wait until it runs clear.'
                      : 'It is clear. Hold to fill the cask.',
      tone: v.grade
        ? v.grade === 'full' || v.grade === 'some'
          ? 'true'
          : 'bad'
        : v.belly > 0.8 || (v.held && v.clean < 0.75)
          ? 'warn'
          : '',
      hold: 'Hold to fill the cask',
      skip: 'Leave it to the crew',
    }
  },
  log: (d) =>
    d.water ? 'The crew wash their shirts in the last of the rain.' : 'The awning is sent below to be sewn.',
}

// ── The lead ──
// The line runs while the lead falls and goes slack when it touches. Stopped too
// soon it finds no bottom, and too late the depth is read too deep.
const grounds = [
  'grey mud and broken shells',
  'fine white sand',
  'coarse sand with black specks',
  'soft green mud',
]
export const casts = 2
const fathoms = 8.5
export const leadLine = {
  make(s, q) {
    const r = luck(s, q, 'lead')
    return { deep: 20 + floor(r() * 32), out: 0, ground: grounds[floor(r() * 4)], tries: 0, r, best: null }
  },
  tick(v, dt, held) {
    if (v.rest) {
      v.rest -= dt
      if (v.rest > 0) return false
      v.rest = 0
      if (v.best === 'true' || v.tries >= casts) {
        v.grade = v.best ?? 'none'
        return true
      }
      v.out = 0
      return false
    }
    if (held) {
      v.held = true
      v.last = null
      v.out += fathoms * dt
      v.slack = max(0, v.out - v.deep)
      if (v.slack > 13) held = false
    }
    if (!held && v.held) {
      v.held = false
      if (v.out < 3) {
        v.out = 0
        return false
      }
      v.tries++
      v.last = v.out < v.deep ? 'short' : v.slack < 4.2 ? 'true' : 'near'
      v.read = round(v.out)
      if (v.last !== 'short') v.best = v.last === 'true' || v.best === 'true' ? 'true' : 'near'
      v.rest = v.last === 'true' ? 0.5 : 1.7
    }
    return false
  },
  keep(g, q, v) {
    const grade = v.grade ?? 'none',
      saved = grade === 'true' ? spareDays(q) && 1 : 0
    shorten(q, saved)
    if (saved || grade === 'true') earn(g.s, 6, 'Bottom found')
    return (q.day = { kind: 'lead', grade, saved })
  },
  words(v, s, touch) {
    const left = casts - v.tries,
      run = round(v.out)
    return {
      title: v.held || v.last ? `${v.held ? run : v.read} fathoms` : 'Water-snakes',
      say:
        v.grade === 'true'
          ? `The tallow brings up ${v.ground}. The pilot knows the place` +
            (v.kept?.saved ? ', and a day is saved.' : '.')
          : v.grade
            ? 'The pilot shrugs and holds the course.'
            : v.last === 'short'
              ? 'No bottom. The line was stopped too soon.'
              : v.last === 'near'
                ? `The tallow brings up ${v.ground}, but too much line went out to trust the depth.`
                : v.last
                  ? `The tallow brings up ${v.ground}.`
                  : v.held
                    ? v.slack > 0.6
                      ? 'It has gone slack.'
                      : 'Let go when the line goes slack.'
                    : 'They keep near the land, so the pilot wants a sounding. Hold to let the lead run.',
      tone: v.grade
        ? v.grade === 'true'
          ? 'true'
          : ''
        : v.last === 'short' || v.last === 'near'
          ? 'warn'
          : v.slack > 0.6 && v.held
            ? 'warn'
            : '',
      note: v.grade || v.held || !left ? '' : left === 1 ? 'Last cast' : left + ' casts',
      hold: v.held ? 'Let go at the bottom' : 'Hold to let it run',
      skip: 'Leave it to the pilot',
    }
  },
  log: (d) => (d.grade === 'true' ? 'The lead has found the bank.' : 'The snakes are still about the ship.'),
}

// ── The watch ──
const kinds = {
  sight: {
    make: (s, q, steady) => newSight(q, steady, gifted(s, 'stars')),
    tick: tickSight,
    keep: (g, q, v) => keepSight(q, v),
  },
  leak: { make: newLeak, tick: tickLeak, keep: keepLeak, words: leakWords },
  fish: {
    make: newFish,
    tick: tickFish,
    keep: keepFish,
    words: fishWords,
    log: (d) =>
      d.grade === 'caught' ? `There is ${d.fish} for every mess tonight.` : 'The line is baited again.',
  },
  ship: {
    make: newShip,
    tick: (v) => !!v.grade,
    choose: answerShip,
    keep: keepShip,
    words: shipWords,
    log: (d) => `The ${d.ship} drops astern.`,
  },
  rain,
  lead: leadLine,
  amber,
  hulk,
  pilgrims,
  storm,
  reef,
}
export const steered = (kind) => kind === 'storm' || kind === 'reef'
// An ordinary day. The same thing never comes twice running.
const dry = [2, 5, 6]
function ordinary(s, q) {
  const list = [
    'fish',
    passing(s, q) && 'ship',
    !(dry.includes(q.from) && dry.includes(q.to)) && 'rain',
    // Whoever has the star needs no soundings.
    q.sight?.grade !== 'true' && 'lead',
  ].filter((k) => k && k !== s.ship.trade.met)
  return list[floor(luck(s, q, 'met')() * list.length)]
}
// What comes up now, if anything does.
export function due(s, q, f) {
  if (!q || q.phase === 'decision') return null
  if (f >= NIGHT && f < SMALL_HOURS && canSight(q, s) && !q.leak && !q.struck)
    return !q.fast && leaks(s, q) ? 'leak' : 'sight'
  if (f < SMALL_HOURS || q.day) return null
  const { night, day } = q.struck ? { night: 'reef' } : fate(s, q)
  if (night) return night
  if (day === 'storm' && f >= BEFORE_DAWN) return day
  return f < DAY ? null : (day ?? ordinary(s, q))
}
// How far along something rare is waiting. Skipping ahead stops there.
export function waiting(s, q) {
  if (!q || q.day || q.phase === 'decision' || (q.fast && q.phase === 'out')) return null
  const { night, day } = q.struck ? { night: 'reef' } : fate(s, q)
  return night ? SMALL_HOURS : day === 'storm' ? BEFORE_DAWN : day ? DAY : null
}
export function begin(kind, s, q, steady = false) {
  if (['fish', 'ship', 'rain', 'lead'].includes(kind)) s.ship.trade.met = kind
  return { t: 0, over: 0, ...kinds[kind].make(s, q, steady), kind }
}
// True when it is finished and the last word has been read.
export function tickBeat(v, dt, held, aim) {
  if (v.kind === 'sight') return tickSight(v, dt, held)
  v.t += dt
  if (v.over) {
    v.over += dt
    return (
      v.over >
      (v.kind === 'ship' ? 1.7 : kinds[v.kind].choose || steered(v.kind) || v.kind === 'amber' ? 3.6 : 2.6)
    )
  }
  if (kinds[v.kind].tick(v, dt, held, aim)) v.over = 0.001
  return false
}
export const keepBeat = (g, q, v) => kinds[v.kind].keep(g, q, v)
export const chooseBeat = (g, q, v, a) => !!kinds[v.kind].choose?.(g, q, v, a)

// ── In words ──
const sentence = (text) => text[0].toUpperCase() + text.slice(1)
export const wordsFor = (v, s, touch) => kinds[v.kind].words(v, s, touch)
function leakWords(v, s, touch) {
  const wet = v.kept?.wet
  return {
    title: 'A leak in the hold',
    say:
      v.grade === 'quick'
        ? 'Stopped. The cargo is dry.'
        : v.grade === 'slow'
          ? 'Stopped at last. The hull is 4 the worse for it.'
          : v.grade === 'lost'
            ? 'The water has reached the cargo. ' +
              (wet ? 'One wrapper is wet, and the hull' : 'The hull') +
              ' is 8 the worse for it.'
            : v.found
              ? v.plug > 0.02
                ? 'Keep on. Drive it home.'
                : (touch ? 'There. Keep your finger on it' : 'There. Press and hold') +
                  ' to drive in tallow and coal.'
              : v.near > 0.45
                ? 'Water is running close by.'
                : 'Move the lantern along the side. Look and listen for running water.',
    tone: v.grade && (v.grade === 'lost' ? 'bad' : 'true'),
    skip: hands(s, 'carpenter') ? 'Leave it to your carpenter' : 'Leave it to the crew',
  }
}
function fishWords(v) {
  const f = fishes[v.fish]
  return {
    title: v.t < 1.5 && !v.grade ? 'Something is after the lure' : `A ${f.name} on the line`,
    say:
      v.grade === 'caught'
        ? `${sentence(f.name)} for the crew. ${v.kept?.food ?? f.food} food saved.`
        : v.grade === 'parted'
          ? 'The line has parted.'
          : v.grade === 'thrown'
            ? 'The line went slack and it threw the hook.'
            : v.t < 1.5
              ? 'The hook is dressed as a flying fish, with a white rag and two feathers.'
              : v.runs
                ? 'It runs. Let go.'
                : v.far < 0.25
                  ? 'Nearly alongside.'
                  : 'Hold to haul it in. Let go when it runs.',
    tone: v.grade ? (v.grade === 'caught' ? 'true' : 'bad') : v.runs ? 'warn' : '',
    hold: v.runs ? 'Let it run' : 'Hold to haul',
    skip: 'Leave the line',
  }
}
function shipWords(v) {
  const { c } = v,
    cargo = inline(goodInfo(c.cargo).name)
  return {
    title: `${c.name} of the ${c.ship}`,
    say:
      v.grade === 'on'
        ? 'You wish each other a fair wind.'
        : v.grade === 'buy'
          ? `They swing the ${cargo} across to you.`
          : v.grade === 'sell'
            ? 'They count out the silver and take it aboard.'
            : v.grade === 'stores'
              ? 'Water and rice come over the side.'
              : `${sentence(ordinal(v.out))} out of ${ports[c.at].name} for ${ports[c.to].name} with ${cargo}.`,
    tone: v.grade && v.grade !== 'on' ? 'true' : '',
    choices: v.grade ? [] : [...v.offers, { a: 'meet-on', say: 'Wish them a fair wind' }],
  }
}
const ordinal = (n) => (n === 1 ? 'one day' : n + ' days')
// The line in the log once it is over.
export const logOf = (q) => (q.day ? kinds[q.day.kind].log(q.day) : null)
