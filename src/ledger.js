import { draft, occupied, capacityOf, outfits, currentFit, canFit, fitCost } from './hold.js'
import { allPorts as ports } from './coasts.js'
import { reading } from './squalls.js'
import { swell, capacity, trims, dyes, fittings } from './passage.js'
import { button, fold } from './parts.js'
export function gauges(s) {
  const h = s.ship
  return (
    '<div class="provisions">' +
    ['water', 'food', 'hull']
      .map((key) => {
        const pct = Math.ceil((h[key] / (key === 'water' ? capacity(h) : 100)) * 100)
        return (
          '<div class="' +
          (pct < 25 ? 'scarce' : '') +
          '">' +
          key +
          ' ' +
          Math.ceil(h[key]) +
          '<i style="--left:' +
          pct +
          '%"></i></div>'
        )
      })
      .join('') +
    '</div>'
  )
}
export function instruments(s, g) {
  const h = s.ship,
    air = reading(s)
  const ride =
    g.cool > 0 ? 'Gust ' + Math.ceil(g.cool) + 's' : g.speed > 4 && swell(s) > 0.854 ? 'Gust now' : 'Crest'
  const meter = h.mode === 1 ? '' : '<div class="crest">' + ride + '<i><b id="crestPin"></b></i></div>'
  return (
    gauges(s) +
    '<div class="watch">Day ' +
    (1 + Math.floor(h.day)) +
    ' · ' +
    trims[h.mode] +
    ' · ' +
    (air.state === 'fair'
      ? Math.round(Math.abs(g.speed)) + ' kn'
      : (air.state === 'squall' || air.state === 'rain') && h.mode === 1
        ? 'Collecting rain'
        : air.title) +
    '</div>' +
    meter
  )
}
const guide =
  '<p class="caption">Steer with A and D, hold W to sail. On touch, push the stick up and steer. Q or Look lines you up. Press Space or Gust as the crest marker reaches green for a faster recharge. Trim cycles full sail, reefed and pressing on. Hold Space or Gust to ease the sheet when a gust lays her over.</p>'
const trade =
  '<p class="caption">Press for speed at the cost of water and storm damage. Squalls are rain clouds that cross the sea: run before the gust at their leading edge, reef in the rain to fill the jars and protect the hull, and expect light airs behind them. With crew aboard, keys 1 and 2 give them an order. Empty jars, no food or a broken hull mean death.</p>'
export function ledger(k, s, outing) {
  const h = s.ship,
    i = s.port,
    silver = s.coins + ' silver'
  let title = 'Sailing orders',
    sub = (i < 0 ? 'Day ' + (1 + Math.floor(h.day)) : ports[i].name) + ' · ' + silver,
    body = ''
  if (k === 'yard') {
    title = 'The shipwright'
    body =
      '<div class="paint">' +
      dyes
        .map(
          ([name, c, d], n) =>
            '<button class="' +
            (h.dye === n ? 'chosen' : '') +
            '" data-a="dye-' +
            n +
            '"><i style="background:linear-gradient(114deg,' +
            c +
            ' 45%,' +
            d +
            ' 46%)"></i>' +
            name +
            '</button>',
        )
        .join('') +
      '</div>'
    body +=
      '<div class="yardRow">' +
      button('spin', 'Turn ship') +
      button('flag', 'Pennants · ' + (h.burgee + 1)) +
      button('orders', 'Sailing orders', true) +
      '</div>'
    const t = h.trade
    body +=
      '<div class="tag">' +
      occupied(s) +
      ' / ' +
      capacityOf(t) +
      ' spaces · ' +
      draft(s) +
      ' ft draught · ' +
      s.coins +
      ' silver</div>'
    for (const [k, list] of Object.entries(outfits)) {
      body += '<h3>' + { rig: 'Sail', deck: 'Deck', furniture: 'Rail', hullType: 'Hull' }[k] + '</h3>'
      for (const [id, [label, , effect]] of Object.entries(list)) {
        const cost = fitCost(t, k, id),
          fitted = currentFit(t, k) === id
        body +=
          '<div class="part"><div>' +
          label +
          '<small>' +
          effect +
          '</small></div>' +
          button(
            'outfit-' + k + '-' + id,
            fitted ? 'Fitted' : cost ? cost + ' silver' : 'Switch',
            false,
            !canFit(s, k, id),
          ) +
          '</div>'
      }
    }
    for (const [key, [name, price, info]] of Object.entries(fittings)) {
      if (['sail', 'helm', 'tank'].includes(key)) continue
      const installed = key === 'sail' ? s.upgrade >= 2 : h.gear[key]
      body +=
        '<div class="part"><div>' +
        name +
        (key === 'sail' ? ' · ' + s.upgrade + '/2' : '') +
        '<small>' +
        info +
        '</small></div>' +
        button('fit-' + key, installed ? 'Fitted' : price + ' silver', false, installed || price > s.coins) +
        '</div>'
    }
  } else {
    title = i < 0 ? 'Ship’s log' : 'Sailing orders'
    if (outing) sub += ' · practice only'
    body = gauges(s)
    if (i >= 0) {
      body +=
        '<div class="flex">' +
        button('yard', 'Shipwright', true) +
        button(
          'victual',
          'Full stores & repairs · 12 silver',
          false,
          s.coins < 12 || (h.water >= capacity(h) && h.food === 100 && h.hull === 100),
        ) +
        '</div>'
    } else
      body +=
        '<div class="flex">' +
        button('trim', 'Trim · ' + trims[h.mode], true) +
        button('close', 'Take the helm') +
        '</div>'
    body +=
      fold('How to sail', guide + trade) +
      '<div class="tag">Day ' +
      (1 + Math.floor(h.day)) +
      '</div>' +
      h.log.map((msg) => '<div class="caption">' + msg + '</div>').join('')
  }
  return [title, sub, body]
}
// How to play, and what is from the record and what is invented.
export function manual(k) {
  if (k === 'sources')
    return [
      'History and invention',
      'Indian Ocean · 1679',
      `<p>The twelve ports are real places and the year is 1679. The three travelers, the merchants and captains, their names, the prices and the voyages are invented. The chart uses approximate positions, and each port is compressed into a few streets you can walk.</p><p>The harbour officers’ names are invented. The officer’s title at Mannar, Surat, Madras and Melaka, and the customs rate at Mannar, Mocha, Muscat, Madras and Melaka, come from accounts written between 1668 and 1697, and each officer’s page gives the passage. The other titles and rates have not been checked against a source. The fine for landing a cargo unseen, the odds of being seen, and the robbers on the inland roads are invented for play.</p>` +
        fold(
          'Squalls',
          `<p class="caption">Squalls are drawn from how tropical squalls behave: a rain cloud a few miles across that travels a little to the right of the breeze north of the equator and to the left south of it, with a gust front running ahead of the rain, the wind blowing out of the cloud the way it is going, and light airs behind it. William Dampier’s <i>Discourse of Trade-Winds</i> (1699), writing of thunder squalls on the coast of Jamaica, has the wind come “fresh out of the Clouds”. Thunder follows each flash at the speed of sound. The game shrinks the distances and the minutes, and a ship here still makes way to windward more easily than a real lateen-rigged trader would.</p>`,
        ) +
        fold(
          'Orders to the crew',
          `<p class="caption">Each order to the crew is a duty recorded for that post. The A’in-i Akbari (c. 1595) lists twelve classes in a ship’s company, among them the mu‘allim who knew the soundings and guided the ship, the lookout who gave notice from the masthead of land, a ship or a rising storm, the clerk who kept the accounts and served out the water, the storekeeper, the gunners, and seamen who set and furled the sails and stopped leaks. John Smith’s <i>A Sea Grammar</i> (1627) gives the English counterparts: a carpenter “ever ready for calking, breaming, stopping leakes”, a steward who delivers the victuals “according to the Captaines directions”, a master gunner in charge of shot, powder and match, and “he that doth cun the ship”. How long an order lasts and what it is worth are invented for play.</p>`,
        ) +
        fold(
          'Capsizing',
          `<p class="caption">A gust on the beam can capsize the ship. Smith’s chapter on handling a ship has the order for it: “when we say, let fly the sheats, then they let go amaine, which commonly is in some gust”. He defines the danger too: to overset a ship is “by bearing too much saile you bring her Keele upwards”. To “beare up” is to bring her before the wind. The game gives the same three answers: let the sheet fly, bear away, or shorten sail before the cloud arrives. How quickly she goes over and how long a swimmer lasts are invented for play. The rainbow stands where the geometry puts it, 42 degrees from the point opposite the sun, in sunlit rain.</p>`,
        ) +
        fold(
          'Closing a sale by touch',
          `<p class="caption">Closing a sale by touch, with the two hands hidden under the seller’s sash, is a custom Jean-Baptiste Tavernier describes for all kinds of goods in his <i>Travels in India</i>, book 2, chapter 15. The gestures to read before the handshake, and how much they add to a price, are invented for play.</p>`,
        ) +
        button('close', 'Return'),
    ]
  const keys = (list) => list.map(([a, b]) => `<div class="row caption"><kbd>${a}</kbd>${b}</div>`).join('')
  const body =
    '<p>You are a merchant with one small ship. In port, press E at a merchant’s stall to buy, sell and take freight. Then go to the pier and sail for the next port. The compass opens the chart, your cargo and what you have agreed to.</p>' +
    keys([
      ['W A S D', 'Move · steer at sea'],
      ['Drag / ← →', 'Turn the camera'],
      ['E', 'Talk, board, land, lift or throw'],
      ['Shift / C', 'Run / creep'],
      ['Q', 'Face where you are going'],
      ['T', 'Sit down and rest · move to stand'],
      ['M / B / Esc', 'Port map / cargo / pause'],
      ['N / V', 'Captains and crew / the ship'],
      ['G', 'Clothes and equipment'],
    ]) +
    fold(
      'At sea',
      guide +
        trade +
        '<p class="caption">Near a coast, R casts the lead. If the ship sinks, face land with Q and swim. Face another ship and press E to hail her or C to fire.</p>',
    ) +
    fold(
      'Climbing, swimming and small boats',
      keys([
        ['Space', 'Jump · face a wall to climb'],
        ['A D · W', 'Move along a ledge · pull up'],
        ['X', 'Drop from a ledge · roll'],
        ['Q · Space', 'Line up a jump between roofs · leap'],
        ['E · W S', 'Take a moored boat and row · E lands'],
      ]) +
        '<p class="caption">Walk into the sea to swim. Shift swims faster. Press E beside your boat to climb aboard. None of this is needed to trade, and none of it pays.</p>',
    ) +
    fold(
      'If robbers or the watch stop you',
      '<p class="caption">Robbers: F strikes. Hold R to guard, or tap it on the amber cue to parry. Space or X dodges a red attack. Q locks on and E changes opponent. You can also pause and hand the goods over.</p><p class="caption">The watch are the port’s guards. They come for a cargo landed unseen, a stolen boat, or a blow struck in the street. Get out of their sight, or walk up to the guard and press E to pay the fine.</p>',
    ) +
    fold(
      'Controller',
      '<p class="caption">A jump, B roll, X staff, Y line, RB interact, LB aim, LT creep. Hold the left stick button to run. View opens the chart and Menu pauses. Use the directional pad in menus.</p>',
    ) +
    '<div class="flex">' +
    button('sources', 'History and invention') +
    button('close', 'Ready', true) +
    '</div>'
  return ['How to play', 'Controls', body]
}
