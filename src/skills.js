// What a traveler is good at, and how they get better. Five abilities, each with
// four skills to learn. Doing things in the game earns experience, every level
// gives one skill, and learning a skill also raises its ability by one.
const { min, max, round } = Math

// a and b both follow root. The last skill needs either of them.
export const branches = {
  sailing: {
    name: 'Sailing',
    sign: 'Southern Cross',
    per: (n) => `Gusts come back ${4 * n}% sooner`,
    skills: ['hands', 'gust', 'lead', 'monsoon'],
  },
  trading: {
    name: 'Trading',
    sign: 'The Scales',
    per: (n) => `You sell for ${2 * n}% more`,
    skills: ['measure', 'patience', 'customs', 'stowage'],
  },
  knowledge: {
    name: 'Knowledge',
    sign: 'The Serpent Bearer',
    per: (n) => `Dealers pay ${3 * n}% more for single pieces`,
    skills: ['drugs', 'iron', 'word', 'physic'],
  },
  agility: {
    name: 'Agility',
    sign: 'The Dolphin',
    per: (n) => `You run ${round(15 * n) / 10}% faster`,
    skills: ['climb', 'second', 'swim', 'topman'],
  },
  fighting: {
    name: 'Fighting',
    sign: 'Hercules',
    per: (n) => `You recover ${5 * n}% sooner in a fight`,
    skills: ['tough', 'guard', 'blow', 'wind'],
  },
}
export const skills = {
  hands: ['Quick hands', 'Gusts come back a fifth sooner.'],
  gust: ['Long gust', 'Each gust lasts twice as long.'],
  lead: ['Lead line', 'Reefs and storms do half the damage to your hull.'],
  monsoon: ['Monsoon pilot', 'Every passage takes two days less.'],

  measure: ['Fair measure', 'Everything you sell brings 4% more.'],
  patience: ['Patient haggler', 'A buyer forgives one more mistake when you haggle.'],
  customs: ['Customs friend', 'You pay a third less duty.'],
  stowage: ['Close stowage', 'Your ship holds one more cargo.'],

  drugs: ['Knows drugs', 'Drugs and medicines sell for 8% more.'],
  iron: ['Steady iron', 'The hot iron leaves no mark on a sound piece.'],
  word: ['Trusted word', 'Dealers pay a tenth more for a piece you have tested.'],
  physic: ['Physic', 'You take a third less harm outside a fight.'],

  climb: ['Sure grip', 'You climb a third faster.'],
  second: ['Second jump', 'Jump again while you are in the air.'],
  swim: ['Strong swimmer', 'You can swim half as far again.'],
  topman: ['Topman’s leap', 'Leap farther between roofs.'],

  tough: ['Hard to down', 'You start a fight with two more health.'],
  guard: ['Firm guard', 'A guarded blow tires you half as much.'],
  blow: ['Heavy blow', 'Your special moves do one more damage.'],
  wind: ['Second wind', 'Once in each fight, the blow that would beat you leaves you standing.'],
}
export const branchOf = (key) => Object.keys(branches).find((b) => branches[b].skills.includes(key))

// In the order of `people` in world.js. The two skills each begins with are
// counted in the ability as shown, so every traveler starts with eleven points.
// A personal gift applies in the relevant activity, independently of skill levels.
const starts = [
  {
    base: { sailing: 2, trading: 1, knowledge: 1, agility: 2, fighting: 3 },
    got: ['climb', 'second'],
    gift: 'hook',
  },
  {
    base: { sailing: 2, trading: 2, knowledge: 2, agility: 2, fighting: 1 },
    got: ['hands', 'gust'],
    gift: 'swell',
  },
  {
    base: { sailing: 1, trading: 3, knowledge: 3, agility: 1, fighting: 1 },
    got: ['measure', 'drugs'],
    gift: 'pinch',
  },
  {
    base: { sailing: 1, trading: 2, knowledge: 3, agility: 2, fighting: 1 },
    got: ['hands', 'lead'],
    gift: 'malay',
  },
  {
    base: { sailing: 2, trading: 2, knowledge: 2, agility: 1, fighting: 2 },
    got: ['measure', 'patience'],
    gift: 'court',
  },
  {
    base: { sailing: 1, trading: 2, knowledge: 2, agility: 2, fighting: 2 },
    got: ['drugs', 'iron'],
    gift: 'physic',
  },
  {
    base: { sailing: 1, trading: 3, knowledge: 2, agility: 1, fighting: 2 },
    got: ['drugs', 'word'],
    gift: 'letter',
  },
  {
    base: { sailing: 2, trading: 3, knowledge: 2, agility: 1, fighting: 1 },
    got: ['measure', 'patience'],
    gift: 'freight',
  },
  {
    base: { sailing: 3, trading: 1, knowledge: 2, agility: 1, fighting: 2 },
    got: ['climb', 'swim'],
    gift: 'stars',
  },
]
export const gifted = (s, gift) => starts[s.id]?.gift === gift
export const MOST = 7
export const TOP = 10
// Experience needed to leave each level.
export const step = (level) => 15 + 25 * level
const total = (level) => {
  let n = 0
  for (let l = 1; l < level; l++) n += step(l)
  return n
}

export const craft = (s) => (s.craft ??= { xp: 0, got: [], once: [] })
export const has = (s, key) => !!starts[s.id]?.got.includes(key) || !!s.craft?.got.includes(key)
export function ability(s, b) {
  const from = starts[s.id]
  return from ? from.base[b] + branches[b].skills.filter((k) => has(s, k)).length : 1
}
// One is untrained. Only the points above it count for anything.
const above = (s, b) => ability(s, b) - 1
export const benefit = (n, b) => (n > 1 ? branches[b].per(n - 1) : 'No bonus yet')

export function level(s) {
  const xp = s.craft?.xp ?? 0
  let l = 1
  while (l < TOP && xp >= total(l + 1)) l++
  return l
}
// The second move with what they carry comes at the third level.
export const LEARNED = 3
export const mastered = (s) => level(s) >= LEARNED
export function progress(s) {
  const l = level(s),
    into = (s.craft?.xp ?? 0) - total(l)
  return l === TOP ? { level: l, into: 1, need: 1 } : { level: l, into, need: step(l) }
}
export const unspent = (s) => level(s) - 1 - (s.craft?.got.length ?? 0)

export function earn(s, n, why) {
  const c = craft(s),
    was = level(s)
  c.xp = min(total(TOP), c.xp + round(n))
  c.last = { n: round(n), why, count: (c.last?.count ?? 0) + 1 }
  return level(s) > was
}
// The first time only.
export function once(s, key, n, why) {
  const c = craft(s)
  if (c.once.includes(key)) return false
  c.once.push(key)
  earn(s, n, why)
  return true
}

// Why a skill can't be learned yet, or null when it can.
export function barred(s, key) {
  const [root, a, b, last] = branches[branchOf(key)].skills
  if (has(s, key)) return 'Learned'
  if (key !== root && !has(s, root)) return 'Learn ' + skills[root][0] + ' first'
  if (key === last && !has(s, a) && !has(s, b)) return `Learn ${skills[a][0]} or ${skills[b][0]} first`
  if (unspent(s) < 1) return level(s) === TOP ? 'No more skills to choose' : 'Reach level ' + (level(s) + 1)
  return null
}
export function learn(s, key) {
  if (!skills[key] || barred(s, key)) return false
  craft(s).got.push(key)
  // The hold is measured from the ship's own record.
  if (key === 'stowage') s.ship.trade.stowage = 1
  return true
}

// ── What it all does ──
export const gustRest = (s) => (1 - 0.04 * above(s, 'sailing')) * (has(s, 'hands') ? 0.8 : 1)
export const gustTime = (s, plain) => (has(s, 'gust') ? 2.9 : plain)
export const hullWear = (s) => (has(s, 'lead') ? 0.5 : 1)
export const daysSaved = (s) => (has(s, 'monsoon') ? 2 : 0) + (gifted(s, 'stars') ? 1 : 0)
// Aceh, Melaka and Batavia, where Malay was the language of the market.
const malay = [9, 10, 11]
export const salesSkill = (s, drug, port) =>
  (1 + 0.02 * above(s, 'trading') + (has(s, 'measure') ? 0.04 : 0)) *
  (drug && has(s, 'drugs') ? 1.08 : 1) *
  (gifted(s, 'malay') && malay.includes(port) ? 1.15 : 1)
export const dutyShare = (s) => (has(s, 'customs') ? 2 / 3 : 1)
export const pieceSkill = (s, tested) =>
  1 + 0.03 * above(s, 'knowledge') + (tested && has(s, 'word') ? 0.1 : 0)
export const harmShare = (s) => (has(s, 'physic') ? 2 / 3 : 1)
export const pace = (s) => 1 + 0.015 * above(s, 'agility')
export const climbTime = (s) => (has(s, 'climb') ? 2 / 3 : 1)
export const jumps = (s) => (has(s, 'second') ? 2 : 1)
export const swimEffort = (s) => (has(s, 'swim') ? 2 / 3 : 1)
export const leapReach = (s) => (has(s, 'topman') ? 1.6 : 0)
export const fightHealth = (s) => (has(s, 'tough') ? 10 : 8)
export const guardCost = (s) => (has(s, 'guard') ? 0.18 : 0.36)
export const recovery = (s) => max(0.6, 1 - 0.05 * above(s, 'fighting'))
