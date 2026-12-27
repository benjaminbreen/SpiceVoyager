// What each traveler carries in one hand. One table for the whole game: the
// swing, the fight, the figure and the pages all read it. Each thing is one a
// person of that trade could have carried, and `use` is something it was for.
//
// reach: from the hand to the far end, in paces. time: how long a strike takes,
// beside the boathook. harm: what a blow does, beside the boathook. guard: what
// it costs to hold off a blow, so less is better. choke: how far up a long shaft
// the hand moves to strike. tilt: how a short thing hangs at rest. size: how much
// thicker and longer it is drawn than life, so it reads from behind. moves: what
// holding the button does, first from the start and then from level three. The
// moves themselves are in specials.js.
import { people } from './world.js'
import { LEARNED, mastered } from './skills.js'
import { specials } from './specials.js'
const { max, min, round } = Math

export const tools = {
  boathook: {
    name: 'Boathook',
    does: 'Hook',
    reach: 1.16,
    size: [1.15, 1],
    moves: ['drag', 'fend'],
    time: 1,
    harm: 1,
    guard: 1,
    choke: 0.23,
    use: 'Catches a slipping line from farther down the pier. Doubles the reach for salvage at sea.',
    hook: 2,
  },
  paddle: {
    name: 'Paddle',
    does: 'Paddle',
    reach: 1.2,
    size: [1.15, 1],
    moves: ['round', 'scoop'],
    time: 1.12,
    harm: 1.25,
    guard: 0.7,
    choke: 0.25,
    use: 'You row a small boat a fifth faster.',
    row: 1.2,
  },
  pestle: {
    name: 'Iron pestle',
    does: 'Pestle',
    reach: 0.84,
    size: [1.28, 1.2],
    moves: ['pepper', 'pound'],
    time: 1.2,
    harm: 1.35,
    guard: 1.2,
    choke: 0,
    tilt: 1.75,
    use: 'Compare drug samples at the counter. A blow in a fight staggers your opponent.',
    stagger: true,
  },
  telescope: {
    name: 'Telescope',
    does: 'Glass',
    reach: 0.84,
    size: [1.3, 1.35],
    moves: ['look', 'size'],
    time: 0.84,
    harm: 0.75,
    guard: 1.3,
    choke: 0,
    tilt: 1.75,
    use: 'At sea you see half as far again through it.',
    sight: 1.5,
  },
  cutlass: {
    name: 'Cutlass',
    does: 'Cutlass',
    reach: 0.97,
    size: [1.25, 1.15],
    moves: ['disarm', 'beat'],
    time: 0.94,
    harm: 1.15,
    guard: 0.85,
    choke: 0,
    tilt: 1.75,
    use: 'Its iron hilt gives you longer to turn a blow aside.',
    hilt: 0.13,
  },
  pistol: {
    name: 'Pistol',
    does: 'Pistol',
    reach: 0.62,
    size: [1.3, 1.3],
    moves: ['aim', 'warn'],
    time: 0.96,
    harm: 0.75,
    guard: 1.4,
    choke: 0,
    tilt: 1.75,
    use: 'It fires once, and then takes ten seconds to load.',
    load: 10,
  },
  sabre: {
    name: 'Curved sword',
    does: 'Sword',
    reach: 1.1,
    size: [1.25, 1.12],
    moves: ['pass', 'unbroken'],
    time: 0.96,
    harm: 1,
    guard: 1.1,
    choke: 0,
    tilt: 1.75,
    use: 'Each cut in a row comes faster than the last.',
    follow: 0.8,
  },
  dagger: {
    name: 'Dagger',
    does: 'Dagger',
    reach: 0.62,
    size: [1.3, 1.3],
    moves: ['inside', 'sample'],
    time: 0.74,
    harm: 0.75,
    guard: 1.4,
    choke: 0,
    tilt: 1.75,
    thrust: true,
    use: 'It slips past a raised shield.',
    slip: true,
  },
  spear: {
    name: 'Fishing spear',
    does: 'Spear',
    reach: 1.5,
    size: [1.15, 1],
    moves: ['cast', 'brace'],
    time: 1.08,
    harm: 1,
    guard: 1.15,
    choke: 0.2,
    thrust: true,
    use: 'You spear fish on the way, so a passage takes a fifth less food.',
    fish: 0.8,
  },
}
// What is left when the thing in the hand has been thrown.
export const fists = {
  name: 'Fists',
  does: 'Hit',
  reach: 0.4,
  time: 0.8,
  harm: 0.75,
  guard: 1.5,
  choke: 0,
  thrust: true,
}
export const inHand = (g) => (g.thrown ? fists : toolOf(g.s))
export const movesOf = (s) => toolOf(s).moves
export const toolOf = (s) => tools[people[s.id]?.tool] ?? tools.boathook
// Four short bars, from one to five.
const five = (v, low, high) => max(1, min(5, round(1 + (4 * (v - low)) / (high - low))))
export const measures = ({ reach, time, harm, guard }) => [
  ['Reach', five(reach, 0.5, 1.5)],
  ['Speed', five(-time, -1.2, -0.74)],
  ['Force', five(harm, 0.5, 1.5)],
  ['Guard', five(-guard, -1.4, -0.7)],
]
// Line drawings, each laid corner to corner.
const marks = {
  boathook: 'M7 34 28 11M28 11c3-3.5 7-1 5 2.6',
  paddle: 'M6 35 22 18M22 18c1-6 6-11 12-12-1 6-5 11-12 12Z',
  pestle: 'M9 32 26 14M24 11l5 5 4-5-4-4ZM7 30l4 4',
  telescope: 'M6 30l4 4 11-10-5-5ZM16 19l5 5 8-8-4-4ZM25 12l4 4 6-6-4-4Z',
  cutlass: 'M12 28C22 22 29 15 34 5c1 13-7 21-19 26M9 23c0 5 3 8 8 8M12 28l-6 6',
  pistol: 'M7 33c1-6 4-9 8-11L33 7l3 3-17 16c-3 2-6 2-7 8ZM20 22c0 4 2 5 5 3',
  sabre: 'M12 29C24 27 32 18 33 5c4 15-5 27-19 28M8 26l8 8M12 29l-5 6',
  dagger: 'M15 25C20 22 26 17 32 7c-1 11-6 18-14 21M12 23l8 8M15 27l-6 6',
  spear: 'M5 36 28 12M28 12l2-7 6-1-1 6-7 2ZM25 10l3 6',
}
export const toolMark = (kind) =>
  `<svg class="toolMark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[kind]}"/></svg>`
// The two moves, with how to do each. `s` is the run, when there is one.
const moveList = (moves, s) =>
  `<ul class="toolMoves">${moves
    .map((k, i) => {
      const shut = i && !(s && mastered(s))
      const how = i ? (shut ? `Level ${LEARNED}: hold longer` : 'Hold longer') : 'Hold the strike button'
      return `<li class="${shut ? 'shut' : ''}"><b>${specials[k].name}</b> <em>${how}</em><small>${specials[k].does}</small></li>`
    })
    .join('')}</ul>`
// What a page says of it: the drawing, the name, the use, the bars and the moves.
export function toolLine(id, s = null) {
  const kind = people[id].tool,
    t = tools[kind]
  const bars = measures(t)
    .map(
      ([name, n]) =>
        `<span>${name}<i class="bar" aria-label="${n} of 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'full' : ''}"></i>`).join('')}</i></span>`,
    )
    .join('')
  return `<div class="toolLine">${toolMark(kind)}<div><b>${t.name}</b><small>${t.use}</small><div class="toolBars">${bars}</div></div>${moveList(t.moves, s)}</div>`
}
