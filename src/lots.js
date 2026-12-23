// Fine goods are single pieces. Each has a weight on the balance, perhaps a
// hidden fault, and a record of what has been tried on it and who watched.
// The frauds, the trials and the rule of price come from Garcia da Orta (Goa,
// 1563) and Tavernier (Paris, 1676). The README gives the passages and marks
// what the game adds: the odds, the silver and what each trial costs.

const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const pick = (r, list) => list[Math.floor(r() * list.length)]

// step: divisions of the unit that prices are quoted in. silver: the price of
// one unit. power: how fast the price outruns the weight. Tavernier squares
// the carats of a diamond and says bezoar advances in price the same way.
// Orta says an ounce of ambergris is worth more in a larger piece, as with
// precious stones, and gives no figure, so 1.5 is the game's own. Pearls go
// by Tavernier's table of chegos, below, and silver is the price of a chego.
// floor and tail shape how weights are drawn. cap is the heaviest piece the
// game will make: Tavernier's bezoar of four and a half ounces and the Prince
// of Muscat's pearl of a little over twelve carats (12 1/16). The bezoar's
// weight follows the English translation of 1678, part 2, book 2, chapter 22,
// which the other bezoar quotations here also follow. Ball's translation
// (1889, vol. 2, p. 148) and the Paris quarto print four and a quarter.
// Ambergris stops at the catty of twenty
// ounces that Orta prices, though he and Tavernier report far larger masses.
// keep: a find this heavy is kept apart from the common run. Tavernier says
// a pearl of Manar rarely passes three or four carats.
// buyer: who takes a piece too dear for a shop. Orta says great lords prize
// the largest bezoars and that ambergris is worth most in China. Tavernier
// says the kings and great nobles of Asia pay best for pearls.
export const kinds = {
  bezoar: {
    name: 'Bezoar',
    step: 8,
    silver: 320,
    power: 2,
    floor: 3,
    tail: 3,
    cap: 36,
    keep: 8,
    buyer: 'a great lord inland',
    trials: ['weigh', 'blow', 'steep', 'iron'],
    places: ['Golconda', 'Khorasan'],
  },
  pearl: {
    name: 'Pearl',
    step: 4,
    silver: 10,
    floor: 2,
    tail: 2.5,
    cap: 48,
    keep: 12,
    buyer: 'a court of Asia',
    trials: ['weigh', 'light'],
    places: ['the Manar fishery', 'Bahrain', 'al-Qatif'],
  },
  ambergris: {
    name: 'Ambergris',
    step: 2,
    silver: 60,
    power: 1.5,
    floor: 3,
    tail: 3,
    cap: 40,
    keep: 8,
    buyer: 'the China trade',
    trials: ['weigh', 'pin'],
    places: ['the coast of Melinde', 'Mozambique'],
  },
}
const carriers = [
  'a ship from Surat',
  'a Goan household sale',
  'a packet landed at Mannar',
  'a dealer upriver',
]

// tells: what the trial can show, said before it is made. cost: what it
// takes, in a few words, for a page that prints it on the trial. sound: what
// is heard as it is made.
// own: only the owner may do it, because it changes the piece. day: it takes
// the rest of the day. Water is sure and costs time. The iron is quick.
// Tavernier gives the two as the ways the cheat is found. The scorch on a
// sound stone is the game's own.
export const trials = {
  weigh: {
    name: 'Weigh',
    mark: 'stock',
    sound: 'scale',
    tells: 'The true weight against the weight named.',
  },
  blow: {
    name: 'Squeeze and blow',
    mark: 'breath',
    sound: 'breath',
    tells: 'Air comes through a stone that is paste throughout.',
  },
  steep: {
    name: 'Steep in warm water',
    mark: 'bowl',
    sound: 'steep',
    own: true,
    day: true,
    tells: 'Carries off any paste.',
    cost: 'Takes until tomorrow.',
    warn: 'Warm water carries off any paste, and the stone must dry before it is weighed again. That takes until tomorrow.',
  },
  iron: {
    name: 'Hot bodkin',
    mark: 'bodkin',
    sound: 'sizzle',
    own: true,
    tells: 'Paste fries under it.',
    cost: 'Scorches even a sound stone.',
    warn: 'The iron scorches even a sound stone.',
  },
  pin: {
    name: 'Try with a pin',
    mark: 'pin',
    sound: 'prick',
    tells: 'True ambergris gives oil at the pin hole. Gypsum gives dust.',
  },
  light: { name: 'Hold to the light', mark: 'light', tells: 'Its water and its shape.' },
}

const parts = ['', '¼', '½', '¾']
export function weightOf(kind, n) {
  if (!n) return 'nothing'
  if (kind === 'bezoar') {
    const oz = Math.floor(n / 8),
      dr = n % 8
    return [oz ? oz + (oz > 1 ? ' ounces' : ' ounce') : '', dr ? dr + (dr > 1 ? ' drams' : ' dram') : '']
      .filter(Boolean)
      .join(' ')
  }
  const { step } = kinds[kind]
  const unit = kind === 'pearl' ? 'carat' : 'ounce'
  return (Math.floor(n / step) || '') + parts[(n % step) * (4 / step)] + ' ' + unit + (n > step ? 's' : '')
}

// Most pieces are small. A long tail makes a great one possible anywhere.
export function draw(r, kind, floor = kinds[kind].floor) {
  const k = kinds[kind]
  return clamp(Math.round(floor * (1 - r()) ** (-1 / k.tail)), floor, k.cap)
}

// Tavernier, in the English of 1678: there is more deceit in the large bezoar.
const padded = (weight) => clamp(0.18 + 0.035 * weight, 0.2, 0.6)
function odds(lot) {
  if (lot.kind === 'bezoar') return { padded: padded(lot.weight), paste: 0.14 }
  if (lot.kind === 'ambergris' && lot.colour === 'pale grey') return { gypsum: 0.34 }
  return {}
}

// own: the traveler took it from the animal, the bank or the sea, so it is
// what it seems. A dealer's piece may be padded, false or short of its weight.
// A number for the artist, fixed when the piece is made. Its portrait is drawn
// from this, so a stone looks the same after the water has taken its coats.
function mark(lot) {
  let h = 2166136261
  for (const c of [
    lot.id,
    lot.weight,
    lot.said,
    lot.core,
    lot.place,
    lot.by,
    lot.water,
    lot.shape,
    lot.colour,
  ].join('|'))
    h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
export function mint(r, about) {
  const lot = forge(r, about)
  lot.look = mark(lot)
  return lot
}
function forge(r, { id, owner, kind, own = false, place, by, weight, floor }) {
  const k = kinds[kind]
  const w = weight ?? draw(r, kind, floor)
  const lot = {
    id,
    kind,
    owner,
    weight: w,
    said: w,
    flaw: 'none',
    core: w,
    place: place ?? pick(r, k.places),
    by: by ?? pick(r, carriers),
    found: [],
    witnesses: {},
    trail: [],
  }
  if (kind === 'pearl') {
    lot.water = r() < (lot.place === 'the Manar fishery' ? 0.12 : 0.45) ? 'yellowish' : 'white'
    const u = r()
    lot.shape = u < 0.5 ? 'round' : u < 0.82 ? 'off-round' : 'baroque'
  }
  if (kind === 'ambergris') {
    const u = r()
    lot.colour = u < 0.5 ? 'pale grey' : u < 0.82 ? 'veined' : 'black'
    lot.heft = r() < 0.2 ? 'heavy' : 'light'
  }
  if (own) return lot
  const chance = odds(lot),
    u = r()
  if (u < (chance.paste || 0)) {
    lot.flaw = 'paste'
    lot.core = 0
  } else if (u < (chance.paste || 0) + (chance.padded || 0)) {
    lot.flaw = 'padded'
    lot.core = Math.max(1, Math.round(w * (0.4 + 0.35 * r())))
  } else if (u < (chance.gypsum || 0)) {
    lot.flaw = 'gypsum'
    lot.heft = 'heavy'
  }
  if (r() < 0.3) lot.said = w + Math.max(1, Math.round(w * (0.06 + 0.12 * r())))
  return lot
}

// Tavernier prints the table by which the Portuguese in India sold pearls:
// carats against a nominal weight called chegos. From seven carats up the
// chegos are the square of ten twelfths of the carats, so twelve carats count
// for a hundred and twenty-four for four hundred. Below seven he prints 5, 8,
// 11, 16, 21 and 27. Quarter carats are read between the rows.
const chegoRows = [0, 5, 8, 11, 16, 21, 27, (70 / 12) ** 2]
export function chegos(carats) {
  if (carats >= 7) return ((carats * 10) / 12) ** 2
  const i = Math.floor(carats)
  return chegoRows[i] + (chegoRows[i + 1] - chegoRows[i]) * (carats - i)
}
const price = (kind, weight) => {
  const k = kinds[kind]
  return k.silver * (kind === 'pearl' ? chegos(weight / k.step) : (weight / k.step) ** k.power)
}
const grade = (lot) =>
  lot.kind === 'pearl'
    ? { white: 1, yellowish: 0.6 }[lot.water] * { round: 1, 'off-round': 0.6, baroque: 0.3 }[lot.shape]
    : lot.kind === 'ambergris'
      ? { 'pale grey': 1, veined: 0.85, black: 0.3 }[lot.colour]
      : 1
// What the piece fetches when every trial has been made and it has stood them.
export function worth(lot) {
  return price(lot.kind, lot.weight) * grade(lot) * (lot.marked ? 0.9 : 1)
}
const truth = (lot) =>
  lot.flaw === 'padded'
    ? (lot.core / lot.weight) ** 2
    : lot.flaw === 'paste'
      ? 0.02
      : lot.flaw === 'gypsum'
        ? 0.12
        : 1

// The trials that cost nothing. A dealer makes them on anything put on the
// counter. The traveler has to remember to.
export const free = (kind) => kinds[kind].trials.filter((t) => !trials[t].own)

// What a piece is taken for by someone who knows the answers to the trials in
// `known`. Until a thing is checked it is taken at the seller's word: the
// weight named, a white round pearl, ambergris with no gypsum in it, a bezoar
// that is stone throughout. Padding cannot be seen. Until water or the iron
// has spoken, a buyer pays less for the doubt, and least for the largest
// stones. Trust in the seller narrows the doubt. A practised hand comes half
// way to the truth unaided. A warranted stone is paid for in full, because
// the seller's purse stands behind it.
export function appraise(lot, known = [], { expert = false, trust = 0, warranted = false } = {}) {
  const weight = known.includes('weigh') ? lot.weight : lot.said
  const silver = price(lot.kind, weight) * (lot.marked ? 0.9 : 1)
  if (lot.kind === 'pearl') return silver * (known.includes('light') ? grade(lot) : 1)
  if (lot.kind === 'ambergris')
    return silver * grade(lot) * (known.includes('pin') && lot.flaw === 'gypsum' ? 0.12 : 1)
  if (known.includes('blow') && lot.flaw === 'paste') return silver * 0.03
  if (lot.steeped) return silver
  if (lot.marked) return silver * (lot.fried ? 0.2 : 1)
  if (warranted) return silver
  const doubt = clamp(1.75 - 0.2 * trust, 0.8, 2.4)
  const share = 1 - 0.85 * Math.min(0.95, padded(weight) * doubt)
  return silver * (expert ? (share + truth(lot)) / 2 : share)
}
// Only a bezoar that neither water nor iron has tried leaves anything to warrant.
export const doubtful = (lot) => lot.kind === 'bezoar' && !!lot.weight && !lot.steeped && !lot.marked

// Once water has proved a stone, neither water nor iron has more to say.
export const trialsFor = (lot) =>
  !lot.weight
    ? []
    : kinds[lot.kind].trials.filter(
        (t) => !((t === 'steep' || t === 'iron') && lot.steeped) && !(t === 'iron' && lot.marked),
      )
// Returns false when the trial does not apply or has been spent.
export function attempt(lot, trial) {
  if (!trialsFor(lot).includes(trial)) return false
  if (trial === 'steep') {
    lot.steeped = true
    lot.shed = lot.weight - lot.core
    lot.weight = lot.said = lot.core
    lot.flaw = 'none'
  }
  if (trial === 'iron') {
    lot.marked = true
    lot.fried = lot.flaw !== 'none'
  }
  return true
}

const looks = (lot) =>
  (lot.water === 'white' ? 'White water' : 'A yellowish water') +
  ({ round: ' and round', 'off-round': ', a little off the round', baroque: ', and of an uneven shape' }[
    lot.shape
  ] +
    '.')
export function finding(lot, trial) {
  const k = lot.kind
  if (trial === 'weigh')
    return (
      weightOf(k, lot.weight) +
      ' on the balance' +
      (lot.said > lot.weight ? ' · sold as ' + weightOf(k, lot.said) : '') +
      (k === 'ambergris' ? ' · ' + lot.heft + ' for its size' : '') +
      '.'
    )
  if (trial === 'blow')
    return (
      'Squeezed in the hand and blown on: ' +
      (lot.flaw === 'paste' ? 'air comes through.' : 'no air comes through.')
    )
  if (trial === 'steep')
    return !lot.weight
      ? 'It went to paste in the warm water. Nothing of a stone is left.'
      : lot.shed
        ? 'The water clouded and the outer coats came away. What is left weighs ' +
          weightOf(k, lot.weight) +
          '.'
        : 'Weighed, steeped in warm water and weighed again: the water is clear and the weight is the same.'
  if (trial === 'iron')
    return lot.fried
      ? 'The hot bodkin went in and the stone fried: there is a mixture.'
      : 'The hot bodkin would not enter. It left a scorch.'
  if (trial === 'pin')
    return lot.flaw === 'gypsum'
      ? 'The pin comes out dry, with a white dust on it.'
      : lot.colour === 'black'
        ? 'A little dark oil at the pin hole.'
        : 'Oil wells up at the pin hole.'
  if (trial === 'light') return looks(lot)
  if (trial === 'eye')
    return (
      'To a practised hand ' +
      (k === 'pearl'
        ? 'it is as it looks. ' + looks(lot)
        : k === 'ambergris'
          ? lot.flaw === 'gypsum'
            ? 'it is too white and too heavy.'
            : 'the smell and the grain are right.'
          : lot.flaw === 'paste'
            ? 'it is too light and has no grain.'
            : lot.flaw === 'padded'
              ? 'the outer coat is too even for a stone of this size.'
              : 'it sits right: close-grained and even.')
    )
}

// The traveler goes by the weight named until the balance says otherwise.
export const shown = (lot) => (lot.found.includes('weigh') ? lot.weight : lot.said)
export const label = (lot) =>
  !lot
    ? 'Piece'
    : !lot.weight
      ? 'Lump of paste'
      : kinds[lot.kind].name + ' of ' + weightOf(lot.kind, shown(lot))
export const provenance = (lot) =>
  lot.by === 'your own find'
    ? 'Your own find at ' + lot.place
    : 'Said to be from ' + lot.place + ', by ' + lot.by
export const state = (lot) =>
  !lot.weight
    ? 'spoiled'
    : [lot.steeped && 'steeped', lot.marked && 'scorched'].filter(Boolean).join(', ') || 'untried'

// What the traveler is still taking on the seller's word.
export const claims = (lot) =>
  lot.by === 'your own find' || !lot.weight
    ? []
    : [
        !lot.found.includes('weigh') && !lot.steeped && 'the weight',
        lot.kind === 'pearl' && !lot.found.includes('light') && 'a white water and a round shape',
        // The iron settles it one way or the other, as water does.
        lot.kind === 'bezoar' &&
          !lot.found.includes('blow') &&
          !lot.steeped &&
          !lot.marked &&
          'stone throughout',
        lot.kind === 'ambergris' &&
          lot.colour === 'pale grey' &&
          !lot.found.includes('pin') &&
          'nothing mixed in',
      ].filter(Boolean)

// What the trials so far come to, as a heading and a line. tone is 'less' when
// a trial has gone against the piece, 'open' while something rests on the
// seller's word or cannot be seen, and 'sound' when nothing is left to doubt.
// A stone that shed false coats in water is sound: what is left is proved.
export function verdict(lot) {
  const k = lot.kind,
    has = (t) => lot.found.includes(t),
    open = claims(lot)
  const say = (tone, head, ...lines) => ({ tone, head, text: lines.filter(Boolean).join(' ') })
  if (!lot.weight) return say('less', 'Paste', 'It went to nothing in the warm water.')
  const short =
    has('weigh') &&
    lot.said > lot.weight &&
    'It is ' + weightOf(k, lot.said - lot.weight) + ' short of the weight named.'
  const word = open.length && 'On the seller’s word: ' + open.join(', ') + '.'
  const tone = short ? 'less' : open.length ? 'open' : 'sound'
  const unproved = (...lines) =>
    say(short ? 'less' : 'open', short ? 'Short weight' : 'Unproved', short, word, ...lines)
  if (k === 'bezoar') {
    const burn = lot.marked && 'It carries a burn from the iron.'
    if (lot.steeped)
      return lot.shed
        ? say(
            'sound',
            'A true stone under false coats',
            weightOf(k, lot.shed) + ' of coating came away in the water.',
            burn,
          )
        : say('sound', 'A sound stone', 'Warm water took nothing from it.', burn)
    if (has('blow') && lot.flaw === 'paste')
      return say('less', 'Paste', 'Air comes through it. It is no stone.', short)
    if (lot.fried)
      return say(
        'less',
        'A mixture',
        'It fried under the hot iron. Warm water would show what stone is under the coats.',
        short,
      )
    if (lot.marked)
      return say(tone, 'A sound stone', 'The hot iron would not enter, and left its scorch.', short, word)
    // The doubt no free trial settles is named once the free trials are made.
    return unproved(!open.length && 'Paste under the coats shows only in warm water or under the hot iron.')
  }
  if (k === 'pearl') {
    if (!has('light')) return unproved(!open.length && 'It has not been held to the light.')
    const fine = lot.water === 'white' && lot.shape === 'round'
    return say(fine ? tone : 'less', fine ? 'A fine pearl' : 'A lesser pearl', looks(lot), short, word)
  }
  if (has('pin') && lot.flaw === 'gypsum')
    return say('less', 'Mixed with gypsum', 'It is white because of the gypsum in it.', short)
  if (open.includes('nothing mixed in')) return unproved('A piece this white may be mixed with gypsum.')
  return say(
    tone,
    'True ambergris',
    {
      'pale grey': 'Pale grey: the nearer to white the better.',
      veined: 'Veined white and grey, among the best.',
      black: 'Black, the worst sort.',
    }[lot.colour],
    short,
    word,
  )
}

// A trial that could tell nothing new. Water settles the weight and the
// paste, and a stone the iron would not enter is sound.
const idle = (lot, k) =>
  (k === 'weigh' && lot.steeped) ||
  (k === 'blow' && (lot.steeped || (lot.marked && !lot.fried))) ||
  (k === 'steep' && lot.marked && !lot.fried)
// The trials of a piece in a fixed order, each as it stands: done, open to
// try, or barred because only the owner may alter the piece.
export const bench = (lot, mine) =>
  kinds[lot.kind].trials
    .filter((k) => lot.found.includes(k) || (trialsFor(lot).includes(k) && !idle(lot, k)))
    .map((k) => ({ key: k, done: lot.found.includes(k), barred: !mine && !!trials[k].own }))

// A dealer's piece the traveler has not finished checking is priced as described.
export const unchecked = (lot, holder) => !!lot && lot.owner === holder && claims(lot).length > 0

// The same, as a line for the page. No buyer can tell a padded bezoar from a
// sound one by looking, so that doubt stays until one of the two trials.
export function sworn(lot) {
  const open = claims(lot)
  return [
    open.length && 'On the seller’s word: ' + open.join(', ') + '.',
    doubtful(lot) &&
      'No buyer can tell paste under the outer coats until the stone has been in warm water or under the hot iron.',
  ]
    .filter(Boolean)
    .join(' ')
}

// What the books say of a piece like this one, with weights and prices as printed.
export function measure(lot) {
  const w = shown(lot)
  if (lot.kind === 'bezoar')
    return w >= 36
      ? 'Tavernier sold a bezoar of four and a half ounces for 2,000 livres.'
      : w >= 8
        ? 'Tavernier: in a stone of one ounce, the ounce is worth fully 100 francs. When five or six weigh an ounce it is worth 15 to 18.'
        : w >= 4 && w <= 5
          ? 'Orta had a bezoar of nearly five eighths of an ounce. It went for 32,000 réis in Portugal.'
          : 'Tavernier: when five or six bezoars weigh an ounce, the ounce is worth 15 to 18 francs.'
  if (lot.kind === 'pearl')
    return w >= 48
      ? 'The Prince of Muscat’s pearl weighs a little over twelve carats. Tavernier calls it the most beautiful in the world for its clearness. The prince refused 40,000 écus for it.'
      : w > 16 && /Mann?ar/.test(lot.place)
        ? 'Tavernier: the pearls of Manar are the finest for water and roundness, but one rarely passes three or four carats.'
        : w >= 28
          ? 'By the Portuguese table a pearl of twelve carats counts for a hundred chegos and one of twenty-four for four hundred.'
          : 'The Portuguese in India sell pearls by chegos. One carat counts for five, four carats for sixteen.'
  return w >= 40
    ? 'Orta: a catty of ambergris, twenty ounces, fetched 1,500 cruzados in China.'
    : lot.colour === 'black'
      ? 'Orta: the black ambergris is very bad.'
      : lot.colour === 'veined'
        ? 'Orta: the best ambergris is greyish, or veined white and grey, and light in weight.'
        : 'Orta: the nearer ambergris comes to white the better, but one as white as an ostrich’s egg must be mixed with gypsum.'
}
