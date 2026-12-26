// Fine goods are single pieces. Each has a weight on the balance, perhaps a
// hidden fault, and a record of what has been tried on it and who watched.
// The frauds, trials, and pricing rules draw on Garcia da Orta (Goa, 1563),
// Jean-Baptiste Tavernier (Paris, 1676), and early modern materia medica.

import { relicOf } from './relics.js'

const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const pick = (r, list) => list[Math.floor(r() * list.length)]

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
  camphor: {
    name: 'Bornean camphor',
    step: 8,
    silver: 110,
    power: 1.4,
    floor: 4,
    tail: 3,
    cap: 32,
    keep: 10,
    buyer: 'an imperial perfumer',
    trials: ['weigh', 'light', 'float'],
    places: ['Barus in Sumatra', 'Brunei', 'Aceh'],
  },
  musk: {
    name: 'Musk pod',
    step: 8,
    silver: 240,
    power: 1.55,
    floor: 3,
    tail: 3,
    cap: 24,
    keep: 8,
    buyer: 'a Mughal court perfumer',
    trials: ['weigh', 'pin'],
    places: ['Tibet', 'Patna', 'Yunnan'],
  },
  dragonsblood: {
    name: 'Dragon’s blood',
    step: 4,
    silver: 95,
    power: 1.35,
    floor: 4,
    tail: 3,
    cap: 28,
    keep: 10,
    buyer: 'a guild of lacquer-makers',
    trials: ['weigh', 'fracture', 'iron'],
    places: ['Socotra', 'Qishn', 'Mocha'],
  },
  saffron: {
    name: 'Saffron cake',
    step: 8,
    silver: 185,
    power: 1.3,
    floor: 3,
    tail: 3,
    cap: 24,
    keep: 8,
    buyer: 'a princely kitchen',
    trials: ['weigh', 'stain'],
    places: ['Kashmir', 'Khorasan', 'Isfahan'],
  },
  benzoin: {
    name: 'Almond benzoin',
    step: 4,
    silver: 82,
    power: 1.35,
    floor: 4,
    tail: 3,
    cap: 32,
    keep: 10,
    buyer: 'a Goan church sacristan',
    trials: ['weigh', 'fracture', 'iron'],
    places: ['interior Sumatra', 'Barus', 'Siam'],
  },
}
// Old things out of a cave are pieces too, priced each on its own. No dealer
// stocks them, so they are left out of every list of the kinds of goods.
Object.defineProperty(kinds, 'relic', {
  value: {
    name: 'Old thing',
    step: 1,
    floor: 1,
    tail: 1,
    cap: 1,
    keep: 1,
    buyer: 'a collector of curiosities',
    trials: [],
    places: [],
  },
})
const carriers = [
  'a ship from Surat',
  'a Goan household sale',
  'a packet landed at Mannar',
  'a dealer upriver',
]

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
    tells: 'Paste and false resin fry under it.',
    cost: 'Scorches even a sound piece.',
    warn: 'The iron scorches even a sound piece.',
  },
  pin: {
    name: 'Try with a pin',
    mark: 'pin',
    sound: 'prick',
    tells: 'Draws oil from true ambergris, or reveals lead and clay hidden inside a musk pod.',
  },
  light: {
    name: 'Hold to the light',
    mark: 'light',
    tells: 'Shows a pearl’s water and shape, or the clarity of Bornean camphor.',
  },
  float: {
    name: 'Drop in water',
    mark: 'bowl',
    sound: 'steep',
    tells: 'Pure Barus camphor sinks clean; chalk-cut lumps float and cloud the bowl.',
  },
  stain: {
    name: 'Press in damp paper',
    mark: 'paper',
    sound: 'paper',
    tells: 'True saffron bleeds bright gold; oiled safflower leaves a greasy red blot.',
  },
  fracture: {
    name: 'Snap a corner',
    mark: 'knife',
    sound: 'prick',
    tells: 'Shows the inner break: glassy crimson or pale almond tears, versus pitch and bark.',
  },
}

const parts = ['', '¼', '½', '¾']
export function weightOf(kind, n) {
  if (kind === 'relic') return 'one piece'
  if (!n) return 'nothing'
  const { step } = kinds[kind]
  if (step === 8) {
    const oz = Math.floor(n / 8),
      dr = n % 8
    return [oz ? oz + (oz > 1 ? ' ounces' : ' ounce') : '', dr ? dr + (dr > 1 ? ' drams' : ' dram') : '']
      .filter(Boolean)
      .join(' ')
  }
  const unit = kind === 'pearl' ? 'carat' : 'ounce'
  return (Math.floor(n / step) || '') + parts[(n % step) * (4 / step)] + ' ' + unit + (n > step ? 's' : '')
}

// Most pieces are small. A long tail makes a great one possible anywhere.
export function draw(r, kind, floor = kinds[kind].floor) {
  const k = kinds[kind]
  return clamp(Math.round(floor * (1 - r()) ** (-1 / k.tail)), floor, k.cap)
}

// Tavernier: there is more deceit in the large bezoar.
const padded = (weight) => clamp(0.18 + 0.035 * weight, 0.2, 0.6)
function odds(lot) {
  if (lot.kind === 'bezoar') return { padded: padded(lot.weight), paste: 0.14 }
  if (lot.kind === 'ambergris' && lot.colour === 'pale grey') return { gypsum: 0.34 }
  if (lot.kind === 'camphor') return { chalk: 0.32 }
  if (lot.kind === 'musk') return { lead: 0.35 }
  if (lot.kind === 'dragonsblood') return { rosin: 0.32 }
  if (lot.kind === 'saffron') return { safflower: 0.34 }
  if (lot.kind === 'benzoin') return { bark: 0.32 }
  return {}
}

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
    lot.clarity,
    lot.grade,
    ...(lot.relic ? [lot.relic] : []),
  ].join('|'))
    h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
export function mint(r, about) {
  const lot = forge(r, about)
  lot.look = mark(lot)
  return lot
}
function forge(r, { id, owner, kind, own = false, place, by, weight, floor, relic }) {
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
  if (relic) lot.relic = relic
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
  if (kind === 'camphor') {
    const u = r()
    lot.clarity = u < 0.48 ? 'crystal' : u < 0.82 ? 'cloudy' : 'yellowed'
  }
  if (kind === 'musk') {
    lot.grade = r() < 0.62 ? 'grainy' : 'dry'
  }
  if (kind === 'dragonsblood') {
    lot.grade = r() < 0.58 ? 'tear' : 'cake'
  }
  if (kind === 'saffron') {
    lot.grade = r() < 0.6 ? 'crimson' : 'pale'
  }
  if (kind === 'benzoin') {
    lot.grade = r() < 0.55 ? 'almond' : 'dark'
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
  } else if (u < (chance.chalk || 0)) {
    lot.flaw = 'chalk'
  } else if (u < (chance.lead || 0)) {
    lot.flaw = 'lead'
  } else if (u < (chance.rosin || 0)) {
    lot.flaw = 'rosin'
  } else if (u < (chance.safflower || 0)) {
    lot.flaw = 'safflower'
  } else if (u < (chance.bark || 0)) {
    lot.flaw = 'bark'
  }
  if (r() < 0.3) lot.said = w + Math.max(1, Math.round(w * (0.06 + 0.12 * r())))
  return lot
}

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
const grade = (lot) => {
  if (lot.kind === 'pearl')
    return { white: 1, yellowish: 0.6 }[lot.water] * { round: 1, 'off-round': 0.6, baroque: 0.3 }[lot.shape]
  if (lot.kind === 'ambergris') return { 'pale grey': 1, veined: 0.85, black: 0.3 }[lot.colour]
  if (lot.kind === 'camphor') return { crystal: 1, cloudy: 0.72, yellowed: 0.4 }[lot.clarity] ?? 1
  if (lot.kind === 'musk') return { grainy: 1, dry: 0.65 }[lot.grade] ?? 1
  if (lot.kind === 'dragonsblood') return { tear: 1, cake: 0.72 }[lot.grade] ?? 1
  if (lot.kind === 'saffron') return { crimson: 1, pale: 0.62 }[lot.grade] ?? 1
  if (lot.kind === 'benzoin') return { almond: 1, dark: 0.65 }[lot.grade] ?? 1
  return 1
}
export function worth(lot) {
  if (lot.relic) return relicOf(lot).silver
  return price(lot.kind, lot.weight) * grade(lot) * (lot.marked && !lot.clean ? 0.9 : 1)
}
export const flawShare = (lot) =>
  ({
    padded: (lot.core / lot.weight) ** 2,
    paste: 0.02,
    gypsum: 0.12,
    chalk: 0.14,
    lead: 0.12,
    rosin: 0.15,
    safflower: 0.15,
    bark: 0.18,
  })[lot.flaw] ?? 1

export const free = (kind) => kinds[kind].trials.filter((t) => !trials[t].own)

export function appraise(lot, known = [], { expert = false, trust = 0, warranted = false } = {}) {
  if (lot.relic) return relicOf(lot).silver
  const weight = known.includes('weigh') ? lot.weight : lot.said
  const silver = price(lot.kind, weight) * (lot.marked && !lot.clean ? 0.9 : 1)
  if (lot.kind === 'pearl') return silver * (known.includes('light') ? grade(lot) : 1)
  if (lot.kind === 'ambergris')
    return silver * grade(lot) * (known.includes('pin') && lot.flaw === 'gypsum' ? 0.12 : 1)
  if (lot.kind === 'camphor')
    return (
      silver *
      (known.includes('light') ? grade(lot) : 1) *
      (known.includes('float') && lot.flaw === 'chalk' ? 0.14 : 1)
    )
  if (lot.kind === 'musk')
    return silver * grade(lot) * (known.includes('pin') && lot.flaw === 'lead' ? 0.12 : 1)
  if (lot.kind === 'dragonsblood') {
    const caught = (known.includes('fracture') && lot.flaw === 'rosin') || (lot.marked && lot.fried)
    return silver * grade(lot) * (caught ? 0.15 : 1)
  }
  if (lot.kind === 'saffron')
    return silver * grade(lot) * (known.includes('stain') && lot.flaw === 'safflower' ? 0.15 : 1)
  if (lot.kind === 'benzoin') {
    const caught = (known.includes('fracture') && lot.flaw === 'bark') || (lot.marked && lot.fried)
    return silver * grade(lot) * (caught ? 0.18 : 1)
  }
  if (known.includes('blow') && lot.flaw === 'paste') return silver * 0.03
  if (lot.steeped) return silver
  if (lot.marked) return silver * (lot.fried ? 0.2 : 1)
  if (warranted) return silver
  const doubt = clamp(1.75 - 0.2 * trust, 0.8, 2.4)
  const share = 1 - 0.85 * Math.min(0.95, padded(weight) * doubt)
  return silver * (expert ? (share + flawShare(lot)) / 2 : share)
}
export const doubtful = (lot) => lot.kind === 'bezoar' && !!lot.weight && !lot.steeped && !lot.marked

export const trialsFor = (lot) =>
  !lot.weight
    ? []
    : kinds[lot.kind].trials.filter(
        (t) => !((t === 'steep' || t === 'iron') && lot.steeped) && !(t === 'iron' && lot.marked),
      )
// A steady hand tries a sound piece with the iron and leaves no scorch.
export function attempt(lot, trial, steady = false) {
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
    if (steady && !lot.fried) lot.clean = true
  }
  return true
}

// Goods sold by the lot can be false as well: what is passed off for each, the
// trial that shows it, and what the false article is worth beside the true.
const blends = {
  cinnamon: { flaw: 'cassia', trial: 'fracture', share: 0.35 },
  bark: { flaw: 'cherry', trial: 'fracture', share: 0.1 },
  pearl: { flaw: 'yellow', trial: 'light', share: 0.35 },
  bezoar: { flaw: 'paste', trial: 'blow', share: 0.08 },
  ambergris: { flaw: 'gypsum', trial: 'pin', share: 0.12 },
  camphor: { flaw: 'chalk', trial: 'float', share: 0.14 },
  musk: { flaw: 'lead', trial: 'pin', share: 0.12 },
  dragonsblood: { flaw: 'rosin', trial: 'fracture', share: 0.15 },
  saffron: { flaw: 'safflower', trial: 'stain', share: 0.15 },
  benzoin: { flaw: 'bark', trial: 'fracture', share: 0.18 },
}
export const falseShare = (key) => blends[key].share
export const sampleTrial = (key) => blends[key].trial
// What the trial of a sample shows. The reader has to judge what it means.
export function sampleShows(key, bad) {
  const { flaw, trial } = blends[key]
  if (key === 'cinnamon')
    return bad
      ? 'It breaks hard and woody, in one thick curl, and tastes slimy.'
      : 'It crumbles into many thin quills, sweet and clean on the tongue.'
  if (key === 'bark')
    return bad
      ? 'The bitterness is all on the outside. The wood under it is pale and tastes of nothing.'
      : 'It snaps short and is bitter all the way through.'
  const sound = {
    kind: key,
    flaw: bad ? flaw : 'none',
    colour: 'pale grey',
    clarity: 'crystal',
    grade: key === 'benzoin' ? 'almond' : 'grainy',
    water: bad ? 'yellowish' : 'white',
    shape: bad ? 'baroque' : 'round',
  }
  return finding(sound, trial)
}

const looks = (lot) =>
  (lot.water === 'white' ? 'White water' : 'A yellowish water') +
  ({ round: ' and round', 'off-round': ', a little off the round', baroque: ', and of an uneven shape' }[
    lot.shape
  ] +
    '.')
const camphorLook = (lot) =>
  ({
    crystal: 'Clear white crystal, bright as mountain ice.',
    cloudy: 'Cloudy grain, but cool and fragrant.',
    yellowed: 'Yellowed and dull — lower grade.',
  })[lot.clarity]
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
  if (trial === 'iron') {
    if (k === 'dragonsblood')
      return lot.fried
        ? 'Under the hot bodkin it bubbles and gives off acrid pine-rosin smoke.'
        : 'The hot iron melts a ruby bead with a clean, faint balsamic smell.'
    if (k === 'benzoin')
      return lot.fried
        ? 'It chars black and smells of scorched bark and pitch.'
        : 'Sweet vanilla-like incense rises cleanly from the scorch.'
    return lot.fried
      ? 'The hot bodkin went in and the stone fried: there is a mixture.'
      : 'The hot bodkin would not enter. It left ' + (lot.clean ? 'no mark.' : 'a scorch.')
  }
  if (trial === 'pin') {
    if (k === 'musk')
      return lot.flaw === 'lead'
        ? 'The pin strikes hard lead shot and brings out dull dried blood.'
        : lot.grade === 'grainy'
          ? 'The pin draws out dark reddish-brown grains of potent musk.'
          : 'Dry brown grains, faint in scent, but unadulterated.'
    return lot.flaw === 'gypsum'
      ? 'The pin comes out dry, with a white dust on it.'
      : lot.colour === 'black'
        ? 'A little dark oil at the pin hole.'
        : 'Oil wells up at the pin hole.'
  }
  if (trial === 'light') return k === 'camphor' ? camphorLook(lot) : looks(lot)
  if (trial === 'float')
    return lot.flaw === 'chalk'
      ? 'It floats high and sheds a milky trail of chalk in the bowl.'
      : 'It sinks straight to the bottom — dense, pure Barus camphor.'
  if (trial === 'stain')
    return lot.flaw === 'safflower'
      ? 'The damp paper takes a greasy red blotch — oiled safflower.'
      : 'Bright warm gold spreads evenly into the damp paper.'
  if (trial === 'fracture') {
    if (k === 'dragonsblood')
      return lot.flaw === 'rosin'
        ? 'The break is dull and crumbly, pale amber beneath dyed dust.'
        : 'It snaps clean like ruby glass, deep crimson throughout.'
    return lot.flaw === 'bark'
      ? 'Splinters of dark bark and coarse tar sit inside the break.'
      : lot.grade === 'almond'
        ? 'Pale ivory almond tears gleam inside warm brown resin.'
        : 'Clean dark resin with no bark mixed in.'
  }
  if (trial === 'eye')
    return (
      'To a practised hand ' +
      (k === 'pearl'
        ? 'it is as it looks. ' + looks(lot)
        : k === 'ambergris'
          ? lot.flaw === 'gypsum'
            ? 'it is too white and too heavy.'
            : 'the smell and the grain are right.'
          : k === 'camphor'
            ? lot.flaw === 'chalk'
              ? 'it feels dusty and light for Barus camphor.'
              : 'the crystal sparkles cold and sharp.'
            : k === 'musk'
              ? lot.flaw === 'lead'
                ? 'the pod sits too heavy in the palm — likely weighted.'
                : 'the seam is natural and the scent pierces the room.'
              : k === 'dragonsblood'
                ? lot.flaw === 'rosin'
                  ? 'the red rubs off too readily on the thumb.'
                  : 'it has the deep garnet shine of true Socotra resin.'
                : k === 'saffron'
                  ? lot.flaw === 'safflower'
                    ? 'the threads look oily and too uniform.'
                    : 'the stigmas curl tight with a honey-sharp scent.'
                  : k === 'benzoin'
                    ? lot.flaw === 'bark'
                      ? 'the lump is coarse and dull at the edges.'
                      : 'the resin is sweet and rich with almond tears.'
                    : lot.flaw === 'paste'
                      ? 'it is too light and has no grain.'
                      : lot.flaw === 'padded'
                        ? 'the outer coat is too even for a stone of this size.'
                        : 'it sits right: close-grained and even.')
    )
}

export const shown = (lot) => (lot.found.includes('weigh') ? lot.weight : lot.said)
export const label = (lot) =>
  !lot
    ? 'Piece'
    : lot.relic
      ? relicOf(lot).name
      : !lot.weight
        ? 'Lump of paste'
        : kinds[lot.kind].name + ' of ' + weightOf(lot.kind, shown(lot))
export const provenance = (lot) =>
  lot.by === 'your own find'
    ? 'Your own find at ' + lot.place
    : 'Said to be from ' + lot.place + ', by ' + lot.by
export const state = (lot) =>
  lot.relic
    ? 'very old'
    : !lot.weight
      ? 'spoiled'
      : [lot.steeped && 'steeped', lot.marked && (lot.clean ? 'tried with the iron' : 'scorched')]
          .filter(Boolean)
          .join(', ') || 'untried'

export const claims = (lot) =>
  lot.by === 'your own find' || !lot.weight
    ? []
    : [
        !lot.found.includes('weigh') && !lot.steeped && 'the weight',
        lot.kind === 'pearl' && !lot.found.includes('light') && 'a white water and a round shape',
        lot.kind === 'bezoar' &&
          !lot.found.includes('blow') &&
          !lot.steeped &&
          !lot.marked &&
          'stone throughout',
        lot.kind === 'ambergris' &&
          lot.colour === 'pale grey' &&
          !lot.found.includes('pin') &&
          'nothing mixed in',
        lot.kind === 'camphor' && !lot.found.includes('light') && 'clear crystal grade',
        lot.kind === 'camphor' && !lot.found.includes('float') && 'unmixed Barus camphor',
        lot.kind === 'musk' && !lot.found.includes('pin') && 'unweighted pod',
        lot.kind === 'dragonsblood' && !lot.found.includes('fracture') && !lot.marked && 'pure Socotra resin',
        lot.kind === 'saffron' && !lot.found.includes('stain') && 'pure saffron threads',
        lot.kind === 'benzoin' && !lot.found.includes('fracture') && !lot.marked && 'clean resin throughout',
      ].filter(Boolean)

export function verdict(lot) {
  const k = lot.kind,
    has = (t) => lot.found.includes(t),
    open = claims(lot)
  const say = (tone, head, ...lines) => ({ tone, head, text: lines.filter(Boolean).join(' ') })
  if (lot.relic) return say('sound', 'Very old', relicOf(lot).about)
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
    const burn = lot.marked && !lot.clean && 'It carries a burn from the iron.'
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
      return say(
        tone,
        'A sound stone',
        'The hot iron would not enter, and left ' + (lot.clean ? 'no mark.' : 'its scorch.'),
        short,
        word,
      )
    return unproved(!open.length && 'Paste under the coats shows only in warm water or under the hot iron.')
  }
  if (k === 'pearl') {
    if (!has('light')) return unproved(!open.length && 'It has not been held to the light.')
    const fine = lot.water === 'white' && lot.shape === 'round'
    return say(fine ? tone : 'less', fine ? 'A fine pearl' : 'A lesser pearl', looks(lot), short, word)
  }
  if (k === 'ambergris') {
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
  if (k === 'camphor') {
    if (has('float') && lot.flaw === 'chalk')
      return say('less', 'Cut with chalk', 'It floated and clouded the water.', short)
    if (!has('light') || !has('float'))
      return unproved(!open.length && 'Hold to the light and drop in water to prove its grade.')
    const fine = lot.clarity === 'crystal'
    return say(
      fine ? tone : 'less',
      fine ? 'Fine Barus camphor' : 'Lower-grade camphor',
      camphorLook(lot),
      short,
      word,
    )
  }
  if (k === 'musk') {
    if (has('pin') && lot.flaw === 'lead')
      return say('less', 'Loaded with lead', 'Lead shot and dried blood pad the weight inside.', short)
    if (!has('pin')) return unproved('A sealed pod may hide lead shot or clay inside.')
    return say(
      tone,
      lot.grade === 'grainy' ? 'True Tibetan musk' : 'Dry musk pod',
      lot.grade === 'grainy'
        ? 'Rich dark grains, fragrant and clean.'
        : 'Genuine, though dry and fainter in scent.',
      short,
      word,
    )
  }
  if (k === 'dragonsblood') {
    if ((has('fracture') && lot.flaw === 'rosin') || lot.fried)
      return say(
        'less',
        'Dyed pine rosin',
        'Not true Socotra resin — dull inside and acrid under heat.',
        short,
      )
    if (!has('fracture') && !lot.marked) return unproved('Snap a corner to check for glassy crimson resin.')
    return say(
      tone,
      lot.grade === 'tear' ? 'True dragon’s blood' : 'Pressed dragon’s blood',
      lot.grade === 'tear' ? 'Pure ruby-glass drops from Socotra.' : 'Genuine resin, pressed in cakes.',
      short,
      word,
    )
  }
  if (k === 'saffron') {
    if (has('stain') && lot.flaw === 'safflower')
      return say(
        'less',
        'Oiled safflower',
        'Damp paper shows a greasy crimson blot instead of pure gold.',
        short,
      )
    if (!has('stain')) return unproved('Press between damp paper to test for safflower dye.')
    return say(
      tone,
      lot.grade === 'crimson' ? 'Fine saffron' : 'Pale saffron',
      lot.grade === 'crimson'
        ? 'Rich crimson stigmas, bright golden stain.'
        : 'Genuine saffron, paler in strength.',
      short,
      word,
    )
  }
  // benzoin
  if ((has('fracture') && lot.flaw === 'bark') || lot.fried)
    return say('less', 'Bark-filled pitch', 'Coarse tar and wood splinters inside the resin.', short)
  if (!has('fracture') && !lot.marked) return unproved('Snap a corner to look for pale almond tears.')
  return say(
    tone,
    lot.grade === 'almond' ? 'Fine almond benzoin' : 'Dark benzoin',
    lot.grade === 'almond'
      ? 'Sweet balsamic tears marbled with pale almond flecks.'
      : 'Clean dark Sumatran resin.',
    short,
    word,
  )
}

const idle = (lot, k) =>
  (k === 'weigh' && lot.steeped) ||
  (k === 'blow' && (lot.steeped || (lot.marked && !lot.fried))) ||
  (k === 'steep' && lot.marked && !lot.fried) ||
  (k === 'iron' && (lot.kind === 'dragonsblood' || lot.kind === 'benzoin') && lot.found.includes('fracture'))
export const bench = (lot, mine) =>
  kinds[lot.kind].trials
    .filter((k) => lot.found.includes(k) || (trialsFor(lot).includes(k) && !idle(lot, k)))
    .map((k) => ({ key: k, done: lot.found.includes(k), barred: !mine && !!trials[k].own }))

export const unchecked = (lot, holder) => !!lot && lot.owner === holder && claims(lot).length > 0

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

export function measure(lot) {
  if (lot.relic) return relicOf(lot).real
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
  if (lot.kind === 'ambergris')
    return w >= 40
      ? 'Orta: a catty of ambergris, twenty ounces, fetched 1,500 cruzados in China.'
      : lot.colour === 'black'
        ? 'Orta: the black ambergris is very bad.'
        : lot.colour === 'veined'
          ? 'Orta: the best ambergris is greyish, or veined white and grey, and light in weight.'
          : 'Orta: the nearer ambergris comes to white the better, but one as white as an ostrich’s egg must be mixed with gypsum.'
  if (lot.kind === 'camphor')
    return 'Tomé Pires and Garcia da Orta note that true Barus camphor from Sumatra and Borneo fetches ten times the price of distilled Chinese camphor, and sinks clean in water.'
  if (lot.kind === 'musk')
    return 'Tavernier warns that musk pods from Tibet and Patna are frequently slit and weighted with lead shot or dried blood before being sewn shut.'
  if (lot.kind === 'dragonsblood')
    return 'True Socotrine dragon’s blood comes from Dracaena trees and breaks like deep crimson glass, whereas counterfeit lumps are dyed pine rosin.'
  if (lot.kind === 'saffron')
    return 'Each crocus flower yields only three threads. Merchants press saffron between damp papers: pure stigmas bleed bright gold, never greasy red.'
  return 'Orta’s ninth colloquy praises Sumatran almond benzoin, whose pale tears gleam inside dark fragrant resin, while lesser lots hide bark and pitch.'
}
