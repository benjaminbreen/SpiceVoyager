import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, rng } from '../src/world.js'
import { stoneIds, titleOf } from '../src/factors.js'
import { exchange, strike, inventory } from '../src/exchange.js'
import {
  kinds,
  trials,
  weightOf,
  draw,
  mint,
  worth,
  appraise,
  chegos,
  claims,
  doubtful,
  free,
  measure,
  trialsFor,
  attempt,
  bench,
  finding,
  label,
  provenance,
  state,
  sworn,
  verdict,
} from '../src/lots.js'
import { pieceCut, pieceLook, pieceView } from '../src/pieceArt.js'

// A spread of seeds. The game's generator gives near-equal first draws for
// neighbouring seeds, so the tests step widely.
const each = (n, f) => {
  for (let i = 1; i <= n; i++) f(rng(i * 7919 + 13), i)
}
const bezoar = (over = {}) => ({
  ...mint(rng(5), { owner: 'you', kind: 'bezoar', own: true, weight: 8, place: 'Goa', by: 'your own find' }),
  ...over,
})

test('Weights are named in the units the trade used', () => {
  assert.equal(weightOf('bezoar', 36), '4 ounces 4 drams')
  assert.equal(weightOf('bezoar', 8), '1 ounce')
  assert.equal(weightOf('bezoar', 5), '5 drams')
  assert.equal(weightOf('pearl', 14), '3½ carats')
  assert.equal(weightOf('pearl', 4), '1 carat')
  assert.equal(weightOf('pearl', 3), '¾ carat')
  assert.equal(weightOf('ambergris', 40), '20 ounces')
  assert.equal(weightOf('ambergris', 3), '1½ ounces')
})

test('Price outruns weight as Tavernier gives it', () => {
  // A one-ounce bezoar about 100 francs, one of four and a half ounces 2,000 livres.
  const at = (kind, weight) => worth(mint(rng(3), { owner: 'you', kind, own: true, weight }))
  assert.equal(at('bezoar', 36) / at('bezoar', 8), 4.5 ** 2)
  assert.ok(Math.abs((at('bezoar', 36) / at('bezoar', 8)) * 100 - 2000) < 30)
  // Ambergris rises with size too, but less steeply. The figure is the game's.
  const ratio = at('ambergris', 40) / at('ambergris', 2)
  assert.ok(ratio > 20 && ratio < 400)
  // Two halves are worth less than the whole.
  assert.ok(2 * at('bezoar', 4) < at('bezoar', 8))
})

test('Pearls go by the Portuguese table of chegos that Tavernier prints', () => {
  for (const [carats, count] of [
    [1, 5],
    [2, 8],
    [3, 11],
    [4, 16],
    [5, 21],
    [6, 27],
    [7, 34],
    [8, 44],
    [10, 69],
    [12, 100],
    [18, 225],
    [24, 400],
    [30, 625],
    [36, 900],
  ])
    assert.equal(Math.floor(chegos(carats)), count, carats + ' carats')
  // Quarter carats are read between the rows, and the table never steps back.
  for (let q = 1; q <= 48; q++) assert.ok(chegos(q / 4) > chegos((q - 1) / 4))
  assert.equal(chegos(0.5), 2.5)
  const pearl = (weight, over) => ({
    ...mint(rng(3), { owner: 'you', kind: 'pearl', own: true, weight }),
    water: 'white',
    shape: 'round',
    ...over,
  })
  assert.equal(worth(pearl(48)), 100 * kinds.pearl.silver)
  assert.equal(worth(pearl(8)), 8 * kinds.pearl.silver)
  assert.ok(worth(pearl(8, { water: 'yellowish' })) < worth(pearl(8)))
  assert.ok(worth(pearl(8, { shape: 'baroque' })) < worth(pearl(8, { shape: 'off-round' })))
})

test('Most pieces are small, a few are great, none exceeds what the sources report', () => {
  for (const kind of Object.keys(kinds)) {
    const k = kinds[kind]
    let kept = 0,
      top = 0
    const n = 6000
    each(n, (r) => {
      const w = draw(r, kind)
      assert.ok(Number.isInteger(w) && w >= k.floor && w <= k.cap)
      if (w >= k.keep) kept++
      top = Math.max(top, w)
    })
    assert.ok(kept > n / 400 && kept < n / 6, kind + ' ' + kept)
    assert.ok(top > k.keep)
  }
  assert.equal(draw(rng(77), 'pearl'), draw(rng(77), 'pearl'))
})

test('The traveler’s own find is what it seems. A dealer’s large bezoar is more often padded', () => {
  each(300, (r) => {
    const lot = mint(r, { owner: 'you', kind: 'bezoar', own: true })
    assert.equal(lot.flaw, 'none')
    assert.equal(lot.said, lot.weight)
    assert.equal(lot.core, lot.weight)
  })
  const share = (weight) => {
    let padded = 0,
      short = 0
    each(4000, (r) => {
      const lot = mint(r, { owner: '1-0', kind: 'bezoar', weight })
      if (lot.flaw === 'padded') {
        padded++
        assert.ok(lot.core >= 1 && lot.core < lot.weight)
      }
      if (lot.flaw === 'paste') assert.equal(lot.core, 0)
      if (lot.said > lot.weight) short++
      assert.ok(lot.said >= lot.weight)
    })
    return [padded / 4000, short / 4000]
  }
  const [small, shortSmall] = share(4),
    [large] = share(12)
  assert.ok(large > small + 0.15, small + ' ' + large)
  assert.ok(shortSmall > 0.2 && shortSmall < 0.4)
  // Pearls cannot be padded. Only pale, heavy ambergris is ever mixed with gypsum.
  each(600, (r) => {
    assert.equal(mint(r, { owner: '1-0', kind: 'pearl' }).flaw, 'none')
    const amber = mint(r, { owner: '1-0', kind: 'ambergris' })
    if (amber.flaw === 'gypsum') assert.deepEqual([amber.colour, amber.heft], ['pale grey', 'heavy'])
  })
})

test('Warm water strips the paste for good and proves what is left', () => {
  const lot = bezoar({ weight: 8, said: 9, flaw: 'padded', core: 5 })
  const all = free('bezoar')
  assert.deepEqual(all, ['weigh', 'blow'])
  assert.equal(label(lot), 'Bezoar of 1 ounce 1 dram')
  assert.deepEqual(trialsFor(lot), ['weigh', 'blow', 'steep', 'iron'])
  assert.ok(doubtful(lot))
  const before = appraise(lot, all)
  assert.ok(before < worth(lot))
  assert.equal(attempt(lot, 'pin'), false)
  assert.equal(attempt(lot, 'steep'), true)
  lot.found.push('steep')
  assert.deepEqual([lot.weight, lot.said, lot.shed, lot.flaw], [5, 5, 3, 'none'])
  assert.equal(appraise(lot, all), worth(lot))
  assert.equal(doubtful(lot), false)
  assert.equal(state(lot), 'steeped')
  assert.match(finding(lot, 'steep'), /coats came away.*weighs 5 drams/)
  assert.equal(label(lot), 'Bezoar of 5 drams')
  // Neither water nor iron has more to say.
  assert.deepEqual(trialsFor(lot), ['weigh', 'blow'])
  assert.equal(attempt(lot, 'steep'), false)
  assert.equal(attempt(lot, 'iron'), false)

  const sound = bezoar()
  const doubted = appraise(sound, all)
  attempt(sound, 'steep')
  assert.deepEqual([sound.weight, sound.shed], [8, 0])
  assert.match(finding(sound, 'steep'), /weight is the same/)
  // Proof roughly triples what a stranger will give for a sound ounce.
  assert.ok(appraise(sound, all) > doubted * 2.5)

  const fake = bezoar({ flaw: 'paste', core: 0 })
  attempt(fake, 'steep')
  assert.equal(fake.weight, 0)
  assert.equal(label(fake), 'Lump of paste')
  assert.equal(state(fake), 'spoiled')
  assert.deepEqual(trialsFor(fake), [])
  assert.match(finding(fake, 'steep'), /went to paste/)
})

test('The hot bodkin is quick, marks a sound stone and condemns a mixed one', () => {
  const all = free('bezoar')
  const sound = bezoar()
  const whole = worth(sound)
  assert.ok(attempt(sound, 'iron'))
  assert.deepEqual([sound.marked, sound.fried], [true, false])
  assert.equal(worth(sound), whole * 0.9)
  assert.equal(appraise(sound, all), whole * 0.9)
  assert.equal(attempt(sound, 'iron'), false)
  assert.match(finding(sound, 'iron'), /would not enter/)

  const mixed = bezoar({ flaw: 'padded', core: 4 })
  attempt(mixed, 'iron')
  assert.equal(mixed.fried, true)
  assert.equal(mixed.weight, 8)
  assert.equal(appraise(mixed, all), whole * 0.9 * 0.2)
  assert.equal(appraise(mixed, all, { expert: true, trust: 4, warranted: true }), whole * 0.9 * 0.2)
  assert.match(finding(mixed, 'iron'), /fried.*mixture/)
  // Water still recovers the sound part.
  assert.ok(attempt(mixed, 'steep'))
  assert.equal(appraise(mixed, all), worth(mixed))
  assert.equal(state(mixed), 'steeped, scorched')
  // Only water takes the day, and only the owner may use either.
  assert.deepEqual(
    Object.keys(trials).filter((k) => trials[k].own),
    ['steep', 'iron'],
  )
  assert.deepEqual(
    Object.keys(trials).filter((k) => trials[k].day),
    ['steep'],
  )
})

test('A piece is taken at the seller’s word until it is checked', () => {
  // Short weight, and a stone that is paste throughout.
  const short = bezoar({ weight: 7, said: 8, steeped: true })
  assert.ok(appraise(short) > appraise(short, ['weigh']))
  assert.equal(appraise(short, ['weigh']), worth(short))
  const fake = bezoar({ flaw: 'paste', core: 0 }),
    sound = bezoar()
  assert.equal(appraise(fake), appraise(sound))
  assert.ok(appraise(fake, ['blow']) < appraise(sound, ['blow']) / 10)
  assert.equal(appraise(sound, ['blow']), appraise(sound))
  assert.match(finding(fake, 'blow'), /air comes through/)
  assert.match(finding(sound, 'blow'), /no air/)
  // Padding cannot be seen. A buyer pays less for the doubt, least for the largest stones.
  const share = (weight, view) =>
    appraise(bezoar({ weight, said: weight, core: weight }), free('bezoar'), view) / worth(bezoar({ weight }))
  assert.ok(share(4) > share(8) && share(8) > share(16))
  assert.ok(share(4) < 0.75 && share(16) > 0.15)
  assert.ok(share(8, { trust: 3 }) > share(8))
  assert.ok(share(8, { trust: -3 }) < share(8))
  // A practised hand comes half way to the truth, and a warranty covers the rest.
  const padded = bezoar({ flaw: 'padded', core: 4 })
  assert.ok(appraise(sound, [], { expert: true }) > appraise(sound))
  assert.ok(appraise(padded, [], { expert: true }) < appraise(sound, [], { expert: true }))
  assert.equal(appraise(sound, [], { warranted: true }), worth(sound))
  assert.equal(appraise(fake, ['blow'], { warranted: true }), appraise(fake, ['blow']))
  assert.deepEqual(claims(sound), [])
  assert.deepEqual(claims({ ...sound, by: 'a dealer upriver' }), ['the weight', 'stone throughout'])
  assert.deepEqual(claims({ ...sound, by: 'a dealer upriver', found: ['weigh', 'blow'] }), [])

  const pearl = {
    ...mint(rng(9), { owner: '1-0', kind: 'pearl', weight: 12 }),
    water: 'yellowish',
    shape: 'baroque',
  }
  assert.deepEqual(trialsFor(pearl), ['weigh', 'light'])
  assert.equal(doubtful(pearl), false)
  assert.ok(appraise(pearl, ['weigh', 'light']) < appraise(pearl, ['weigh']) / 4)
  assert.equal(appraise(pearl, free('pearl')), worth(pearl))
  assert.match(finding(pearl, 'light'), /yellowish/)
  assert.ok(claims(pearl).includes('a white water and a round shape'))

  const base = {
    ...mint(rng(9), { owner: '1-0', kind: 'ambergris', weight: 6 }),
    said: 6,
    colour: 'pale grey',
    flaw: 'none',
  }
  const mixed = { ...base, heft: 'heavy', flaw: 'gypsum' }
  assert.equal(appraise(mixed, ['weigh']), appraise(base, ['weigh']))
  assert.equal(appraise(mixed, ['weigh', 'pin']), appraise(base, ['weigh']) * 0.12)
  assert.match(finding(base, 'pin'), /oil/i)
  assert.match(finding(mixed, 'pin'), /dry/)
  assert.deepEqual(claims(base), ['the weight', 'nothing mixed in'])
  // Dark ambergris is poor stuff, and anyone can see that it is dark.
  assert.ok(appraise({ ...base, colour: 'black' }) < appraise(base) / 2)
  assert.deepEqual(claims({ ...base, colour: 'black', found: ['weigh'] }), [])
})

test('The balance shows a piece sold above its weight, and the books give a measure', () => {
  const lot = bezoar({ weight: 7, said: 8, core: 7 })
  assert.equal(label(lot), 'Bezoar of 1 ounce')
  lot.found.push('weigh')
  assert.equal(label(lot), 'Bezoar of 7 drams')
  assert.match(finding(lot, 'weigh'), /7 drams on the balance.*sold as 1 ounce/)
  assert.equal(
    provenance(
      mint(rng(4), { owner: 'you', kind: 'pearl', own: true, place: 'Mannar', by: 'your own find' }),
    ),
    'Your own find at Mannar',
  )
  assert.match(provenance(mint(rng(4), { owner: '1-0', kind: 'pearl' })), /^Said to be from .+, by /)
  const of = (kind, weight, over) =>
    measure({ ...mint(rng(4), { owner: 'you', kind, own: true, weight }), ...over })
  assert.match(of('bezoar', 36), /four and a half ounces for 2,000 livres/)
  assert.match(of('bezoar', 8), /fully 100 francs/)
  assert.match(of('bezoar', 5), /Orta.*32,000 réis/)
  assert.match(of('pearl', 48), /Prince of Muscat.*twelve carats.*40,000 écus/)
  assert.match(of('pearl', 20, { place: 'Mannar' }), /rarely passes three or four carats/)
  assert.match(of('pearl', 6), /chegos/)
  assert.match(of('ambergris', 40), /catty.*1,500 cruzados/)
  assert.match(of('ambergris', 6, { colour: 'black' }), /black ambergris is very bad/)
})

test('A find is now and then heavy enough to keep apart, and waits for the ledger', () => {
  const game = new Game({ ...newRun(1, 13), port: 1, coins: 115, bag: {}, botica: true })
  const s = game.s
  assert.equal(strike(s, 'cinnamon', 'Goa'), null)
  let found = []
  for (let i = 0; i < 400; i++) {
    const lot = strike(s, ['bezoar', 'pearl', 'ambergris'][i % 3], 'Goa')
    if (lot) found.push(lot)
  }
  assert.ok(found.length > 4 && found.length < 80, String(found.length))
  for (const lot of found) {
    assert.ok(lot.weight >= kinds[lot.kind].keep)
    assert.deepEqual([lot.owner, lot.flaw, lot.by, lot.place], ['you', 'none', 'your own find', 'Goa'])
  }
  assert.equal(s.bourse, undefined)
  assert.equal(s.kept.length, found.length)
  // The ledger has nine places for finds. Those that fit go on the shelf, the rest wait.
  const w = exchange(s)
  const mine = stoneIds.slice(7).filter((k) => w.stones[k])
  assert.equal(mine.length, Math.min(9, found.length))
  for (const k of mine) {
    assert.equal(w.stones[k].id, k)
    assert.equal(inventory(s, 'you')[k], 1)
    assert.match(titleOf(k, w), /^(Bezoar|Pearl|Ambergris) of /)
  }
  assert.equal(s.kept.length, found.length - mine.length)
  // The same traveler makes the same finds.
  const again = new Game({ ...newRun(1, 13), port: 1, coins: 115, bag: {}, botica: true }).s
  for (let i = 0; i < 400; i++) strike(again, ['bezoar', 'pearl', 'ambergris'][i % 3], 'Goa')
  assert.deepEqual(again.kept.concat(), found)
})

test('The page says what still rests on the seller’s word', () => {
  const lot = mint(rng(5), { id: 'A', owner: '1-0', kind: 'bezoar', weight: 6 })
  assert.match(sworn(lot), /^On the seller’s word: the weight, stone throughout\. No buyer can tell paste/)
  lot.found.push('weigh', 'blow')
  assert.match(sworn(lot), /^No buyer can tell paste under the outer coats/)
  Object.assign(lot, { flaw: 'none', core: lot.weight })
  attempt(lot, 'steep')
  assert.equal(sworn(lot), '')
  const pearl = mint(rng(5), { id: 'B', owner: '1-0', kind: 'pearl', weight: 12 })
  assert.equal(sworn(pearl), 'On the seller’s word: the weight, a white water and a round shape.')
  pearl.found.push('weigh', 'light')
  assert.equal(sworn(pearl), '')
  // Nothing in a traveler's own find rests on anyone's word but a bezoar's coats.
  assert.equal(
    sworn(
      mint(rng(5), { owner: 'you', kind: 'pearl', own: true, weight: 12, place: 'Goa', by: 'your own find' }),
    ),
    '',
  )
})

test('The trials come to a verdict in a heading and a line', () => {
  const dealt = (kind, over) => ({
    ...mint(() => 0.99, { id: 'A', owner: '1-0', kind, weight: 8 }),
    said: 8,
    ...over,
  })
  const tried = (lot, ...keys) => {
    for (const k of keys) {
      assert.ok(attempt(lot, k), k)
      lot.found.push(k)
    }
    return verdict(lot)
  }
  // Nothing tried: the seller's word, and the doubt no eye can settle.
  let lot = dealt('bezoar')
  assert.deepEqual(verdict(lot), {
    tone: 'open',
    head: 'Unproved',
    text: 'On the seller’s word: the weight, stone throughout.',
  })
  assert.deepEqual(tried(lot, 'weigh', 'blow'), {
    tone: 'open',
    head: 'Unproved',
    text: 'Paste under the coats shows only in warm water or under the hot iron.',
  })
  // The balance goes against it.
  lot = dealt('bezoar', { said: 10 })
  assert.deepEqual(
    [tried(lot, 'weigh').tone, verdict(lot).head, verdict(lot).text.split('.')[0]],
    ['less', 'Short weight', 'It is 2 drams short of the weight named'],
  )
  // Water proves a sound stone, and proves what is left of a padded one.
  assert.deepEqual(tried(dealt('bezoar'), 'steep'), {
    tone: 'sound',
    head: 'A sound stone',
    text: 'Warm water took nothing from it.',
  })
  lot = dealt('bezoar', { flaw: 'padded', core: 5 })
  assert.deepEqual(tried(lot, 'iron'), {
    tone: 'less',
    head: 'A mixture',
    text: 'It fried under the hot iron. Warm water would show what stone is under the coats.',
  })
  assert.deepEqual(tried(lot, 'steep'), {
    tone: 'sound',
    head: 'A true stone under false coats',
    text: '3 drams of coating came away in the water. It carries a burn from the iron.',
  })
  // The iron proves a sound stone, so nothing of its substance rests on the seller's word.
  lot = dealt('bezoar')
  assert.deepEqual(tried(lot, 'iron'), {
    tone: 'open',
    head: 'A sound stone',
    text: 'The hot iron would not enter, and left its scorch. On the seller’s word: the weight.',
  })
  assert.equal(tried(lot, 'weigh').tone, 'sound')
  // Paste throughout: breath finds it, and water leaves nothing.
  lot = dealt('bezoar', { flaw: 'paste', core: 0 })
  assert.equal(tried(lot, 'blow').head, 'Paste')
  assert.deepEqual(tried(lot, 'steep'), {
    tone: 'less',
    head: 'Paste',
    text: 'It went to nothing in the warm water.',
  })
  // A pearl is unproved until the light, then fine or lesser.
  lot = dealt('pearl', { water: 'white', shape: 'round' })
  assert.equal(verdict(lot).head, 'Unproved')
  assert.deepEqual(tried(lot, 'weigh', 'light'), {
    tone: 'sound',
    head: 'A fine pearl',
    text: 'White water and round.',
  })
  assert.deepEqual(
    [tried(dealt('pearl', { water: 'yellowish', shape: 'baroque' }), 'light').tone, 'A lesser pearl'],
    ['less', verdict({ ...dealt('pearl', { water: 'yellowish', shape: 'baroque' }), found: ['light'] }).head],
  )
  // Only pale ambergris can hide gypsum, and the pin finds it.
  lot = dealt('ambergris', { colour: 'pale grey', heft: 'heavy', flaw: 'gypsum' })
  assert.match(verdict(lot).text, /nothing mixed in\. A piece this white may be mixed with gypsum\.$/)
  assert.deepEqual([tried(lot, 'pin').tone, verdict(lot).head], ['less', 'Mixed with gypsum'])
  lot = dealt('ambergris', { colour: 'black', heft: 'light' })
  assert.deepEqual(tried(lot, 'weigh'), {
    tone: 'sound',
    head: 'True ambergris',
    text: 'Black, the worst sort.',
  })
  // A traveler's own find rests on nobody's word.
  assert.equal(
    verdict(
      mint(rng(5), { owner: 'you', kind: 'pearl', own: true, weight: 12, place: 'Goa', by: 'your own find' }),
    ).text,
    'It has not been held to the light.',
  )
})

test('Each trial is offered once, in a fixed order, and only while it can tell something', () => {
  const keys = (lot, mine = true) =>
    bench(lot, mine).map((r) => r.key + (r.done ? ':done' : r.barred ? ':barred' : ''))
  const lot = mint(() => 0.99, { id: 'A', owner: 'you', kind: 'bezoar', weight: 8 })
  assert.deepEqual(keys(lot), ['weigh', 'blow', 'steep', 'iron'])
  // Water and the iron change the piece, so they are its owner's alone.
  assert.deepEqual(keys(lot, false), ['weigh', 'blow', 'steep:barred', 'iron:barred'])
  // A trial that has been made keeps its place as a finding.
  lot.found.push('blow')
  assert.deepEqual(keys(lot), ['weigh', 'blow:done', 'steep', 'iron'])
  // A stone the iron would not enter is sound: breath and water have nothing to add.
  const sound = { ...lot, found: [] }
  attempt(sound, 'iron')
  sound.found.push('iron')
  assert.deepEqual(keys(sound), ['weigh', 'iron:done'])
  // A fried one may still hold a stone, and water would show it.
  const mixed = { ...lot, found: [], flaw: 'padded', core: 5 }
  attempt(mixed, 'iron')
  mixed.found.push('iron')
  assert.deepEqual(keys(mixed), ['weigh', 'blow', 'steep', 'iron:done'])
  // Water settles the weight and the paste together.
  attempt(mixed, 'steep')
  mixed.found.push('steep')
  assert.deepEqual(keys(mixed), ['steep:done', 'iron:done'])
  assert.deepEqual(keys(mint(() => 0.99, { id: 'B', owner: 'you', kind: 'pearl', weight: 8 })), [
    'weigh',
    'light',
  ])
  // Every trial says what it can show, and the two that alter the piece say what they cost.
  for (const [k, t] of Object.entries(trials)) {
    assert.ok(t.tells, k)
    assert.equal(!!t.cost, !!t.own, k)
  }
})

test('Every piece has its own portrait, and it does not give away what is hidden', () => {
  // The drawings number their gradients as they go. The numbers are not part of the picture.
  const bare = (svg) => svg.replace(/pc\d+/g, 'pc')
  const seen = new Set()
  each(60, (r, i) => {
    for (const kind of Object.keys(kinds)) {
      const lot = mint(r, { id: stoneIds[i % stoneIds.length], owner: '1-0', kind })
      const art = pieceCut(lot)
      assert.match(art, /^<svg[^>]*class="jewel piece"/)
      assert.doesNotMatch(art, /NaN|undefined|Infinity/)
      // The same piece is drawn the same way each time it is shown.
      assert.equal(bare(pieceCut(lot)), bare(art))
      // Round white pearls of one size are alike, as they should be. Stones and lumps are not.
      if (kind !== 'pearl') seen.add(bare(art))
      // After any trial there is still a drawing, and a model to stand in its place.
      for (const trial of kinds[kind].trials) {
        const tried = { ...lot, found: [...lot.found, trial] }
        attempt(tried, trial)
        assert.doesNotMatch(pieceView(tried, 'locket'), /NaN|undefined|Infinity/)
        const look = pieceLook(tried)
        assert.ok(Number.isFinite(look.seed) && look.size > 0.5 && look.size <= 1, kind + ' ' + trial)
      }
    }
  })
  assert.ok(seen.size > 112, 'portraits differ from piece to piece: ' + seen.size + ' of 120')
  // A pearl not yet held to the light is drawn in shade, white and round, whatever it is.
  const pearl = (over) => ({
    ...mint(rng(5), { id: 'A', owner: '1-0', kind: 'pearl', weight: 12 }),
    core: 12,
    ...over,
  })
  const poor = pearl({ water: 'yellowish', shape: 'baroque' }),
    fine = pearl({ water: 'white', shape: 'round' })
  assert.equal(bare(pieceCut(poor)), bare(pieceCut(fine)))
  assert.notEqual(
    bare(pieceCut({ ...poor, found: ['light'] })),
    bare(pieceCut({ ...fine, found: ['light'] })),
  )
  // A stone sold above its weight is drawn at the weight named until it is on the balance.
  const short = mint(rng(5), { id: 'A', owner: '1-0', kind: 'bezoar', weight: 6 })
  const honest = { ...short, said: 9 }
  assert.notEqual(bare(pieceCut(honest)), bare(pieceCut({ ...honest, found: ['weigh'] })))
  // The page's own drawing is tagged with the piece, so the solid model can take its place.
  assert.equal(bare(pieceView(short)), bare(pieceCut(short)).replace('<svg ', '<svg data-piece="A" '))
  assert.match(pieceView(short, 'locket'), /^<svg data-piece="A"[^>]*class="locket piece"/)
})

test('The solid model is given only what the traveler has found out, and every mark a trial leaves', () => {
  const marks = ({ kind, shed, burn, short, pin, veiled }) => ({ kind, shed, burn, short, pin, veiled })
  const clean = { shed: false, burn: '', short: false, pin: '', veiled: false }
  const tried = (lot, trial) => {
    const next = { ...lot, found: [...lot.found, trial] }
    attempt(next, trial)
    return pieceLook(next)
  }
  // An unlit pearl is the seller's word: round, white and in shade, whatever it is.
  const pearl = (over) => ({
    ...mint(rng(5), { id: 'A', owner: '1-0', kind: 'pearl', weight: 12 }),
    core: 12,
    ...over,
  })
  const poor = pearl({ water: 'yellowish', shape: 'baroque' }),
    fine = pearl({ water: 'white', shape: 'round' })
  assert.deepEqual(pieceLook(poor), pieceLook(fine))
  assert.deepEqual(marks(pieceLook(poor)), { ...clean, kind: 'pearl', veiled: true })
  const lit = tried(poor, 'light')
  assert.deepEqual([lit.veiled, lit.shape, lit.water], [false, 'baroque', 'yellowish'])
  // A stone shows nothing of what is under its coats until a trial brings it out.
  const stone = (over) => ({
    ...mint(rng(5), { id: 'B', owner: '1-0', kind: 'bezoar', weight: 6 }),
    flaw: 'none',
    core: 6,
    said: 6,
    ...over,
  })
  const sound = stone(),
    padded = stone({ flaw: 'padded', core: 4 }),
    paste = stone({ flaw: 'paste', core: 0 })
  for (const lot of [sound, padded, paste])
    assert.deepEqual(marks(pieceLook(lot)), { ...clean, kind: 'bezoar' })
  assert.deepEqual(marks(tried(sound, 'steep')), { ...clean, kind: 'bezoar' })
  assert.deepEqual(marks(tried(padded, 'steep')), { ...clean, kind: 'bezoar', shed: true })
  assert.equal(tried(paste, 'steep').kind, 'paste')
  assert.equal(tried(sound, 'iron').burn, 'scorched')
  assert.equal(tried(paste, 'iron').burn, 'fried')
  // Short weight shows on the balance and not before. The stone is drawn at the weight named until then.
  const dear = stone({ said: 9 })
  assert.equal(pieceLook(dear).short, false)
  assert.equal(tried(dear, 'weigh').short, true)
  assert.equal(tried(sound, 'weigh').short, false)
  assert.ok(pieceLook(dear).size > tried(dear, 'weigh').size)
  // What the pin brings out of ambergris.
  const lump = (over) => ({
    ...mint(rng(5), { id: 'C', owner: '1-0', kind: 'ambergris', weight: 20 }),
    flaw: 'none',
    colour: 'veined',
    ...over,
  })
  assert.equal(pieceLook(lump({ flaw: 'gypsum' })).pin, '')
  assert.equal(tried(lump(), 'pin').pin, 'oil')
  assert.equal(tried(lump({ colour: 'black' }), 'pin').pin, 'dark oil')
  assert.equal(tried(lump({ flaw: 'gypsum' }), 'pin').pin, 'dust')
  // The same piece is the same model each time.
  assert.deepEqual(pieceLook(sound), pieceLook(stone()))
})

test('Expanded early modern drugs test cleanly across all 8 3D piece kinds and 56 trade goods', async () => {
  const { catalog, goodsOfPort } = await import('../src/goods.js')
  const { goodsForSale } = await import('../src/trade.js')
  const { cargoCut } = await import('../src/prints.js')
  assert.ok(catalog.length >= 50, 'expected ~50+ goods, got ' + catalog.length)
  assert.equal(goodsForSale.length, catalog.length)
  for (let i = 0; i < 12; i++) assert.ok(goodsOfPort(i).length >= 4, 'port ' + i + ' goods')
  for (let k = 0; k < catalog.length; k++) {
    const svg = cargoCut(k)
    assert.match(svg, /^<svg/)
    assert.doesNotMatch(svg, /undefined|NaN/)
  }
  const cases = [
    ['camphor', 'float', 'chalk'],
    ['musk', 'pin', 'lead'],
    ['dragonsblood', 'fracture', 'rosin'],
    ['saffron', 'stain', 'safflower'],
    ['benzoin', 'fracture', 'bark'],
  ]
  for (const [kind, testTrial, flaw] of cases) {
    const pure = { ...mint(rng(17), { id: 'K', owner: '1-0', kind, weight: 12 }), flaw: 'none', said: 12 }
    const bad = { ...pure, flaw }
    assert.ok(appraise(bad, ['weigh', testTrial]) < appraise(pure, ['weigh', testTrial]) * 0.3, kind)
    assert.ok(attempt(bad, testTrial), kind + ' ' + testTrial)
    bad.found.push(testTrial)
    assert.equal(verdict(bad).tone, 'less', kind + ' verdict')
    assert.ok(measure(pure).length > 20, kind + ' measure')
    assert.doesNotMatch(pieceCut(bad), /undefined|NaN/)
    assert.equal(pieceLook(bad).kind, kind)
  }
})
