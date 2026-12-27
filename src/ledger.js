import { caveNotes } from './caves.js'
import { relics } from './relics.js'
import { reading } from './squalls.js'
import { swell, capacity, trims } from './passage.js'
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
    g.cool > 0 ? 'Gust ' + Math.ceil(g.cool) + 's' : g.speed > 4 && swell(s) > 0.78 ? 'Gust now' : 'Crest'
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
      : ['squall', 'rain', 'drizzle'].includes(air.state) && h.mode === 1
        ? 'Collecting rain'
        : air.title) +
    '</div>' +
    meter
  )
}
const guide =
  '<p class="caption">Steer with A and D, hold W to sail. On touch, push the stick up and steer. Q or Look lines you up. Press Space or Gust as the crest marker reaches green for a faster recharge. Trim cycles full sail, reefed and pressing on. Hold Space or Gust to ease the sheet when a gust lays her over.</p>'
const trade =
  '<p class="caption">Press for speed at the cost of water and storm damage. Squalls are rain clouds that cross the sea: run before the gust at their leading edge, reef in the rain to fill the jars and protect the hull, and expect light airs behind them. A gale lasts longer: reef for it or keep the wind astern. Drizzle fills the jars slowly under a reefed sail. Mist hides rocks, land and squalls until they are close. Dark ruffled patches on the water are puffs of wind that recharge the gust. With crew aboard, keys 1 and 2 give them an order. Empty jars, no food or a broken hull mean death.</p>'
// How to play, and what is from the record and what is invented.
export function manual(k) {
  if (k === 'sources')
    return [
      'History and invention',
      'Indian Ocean',
      `<p>The twelve ports are real historical trading hubs of the early modern Indian Ocean. The travelers, merchants, captains, prices, wild islands, and voyages are stylized for play. The chart uses approximate positions, and each port is compressed into walkable streets and a stretch of country with one cave in it.</p><p>The harbour officers’ names are fictional; several titles and customs rates draw on early modern travel and company accounts, while fines, smugglers’ landings, and inland bandits are tuned for play.</p>` +
        fold(
          'Squalls',
          `<p class="caption">Squalls are drawn from how tropical squalls behave: a rain cloud a few miles across that travels a little to the right of the breeze north of the equator and to the left south of it, with a gust front running ahead of the rain, the wind blowing out of the cloud the way it is going, and light airs behind it. William Dampier’s <i>Discourse of Trade-Winds</i> (1699), writing of thunder squalls on the coast of Jamaica, has the wind come “fresh out of the Clouds”. Thunder follows each flash at the speed of sound. The game shrinks the distances and the minutes, and a ship here still makes way to windward more easily than a real lateen-rigged trader would.</p>`,
        ) +
        fold(
          'Mist, drizzle and gales',
          `<p class="caption">Each coast has its own odds of mist, drizzle, high wind, dust haze, light airs and gales, and they change with the monsoon. Where Dampier’s <i>Discourse of Trade-Winds</i> (1699) describes a coast, they follow him: strong south-westers in the Red Sea from May, hot land winds that raise the sand at Fort St. George in June, July and August until ships in the road have “their Decks covered with this Sand”, and the same winds on the Malabar coast from December to February. The violent, rainy northers about Madagascar are in his account from a Captain Rogers. He wrote of fog lying “like Smoak over the Land” at night in the West Indies, and the mist here gathers by night and burns off in the forenoon in the same way. The other coasts follow their modern climate. How long each spell lasts is invented for play.</p>`,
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
          'On a passage',
          `<p class="caption">The pale light in a squall is from William Dampier’s <i>New Voyage Round the World</i> (1697), chapter 15. He saw a “Corpus Sant” at the masthead in a storm of July 1687, and says that seamen take it aloft as a sign the worst is over, and on the deck as a bad one. A leak is stopped as Henry Mainwaring’s <i>Seaman’s Dictionary</i> (printed 1644) has it done from inside, by driving in tallow and coals. The fishing line is dressed as John Fryer saw it on his way to India in 1673, with a white rag and feathers to pass for a flying fish. He names bonito and albacore, and the dorado is added here. The other captains are the ones you meet in port. How often they cross your road, and that they sell from the hold in open sea, is invented for play.</p><p class="caption">Dampier (chapter 4) tells of a lump of ambergris that swam past a ship at the Cape Verde Islands. Fryer writes that water-snakes on the Indian coast warn a ship she is near land. Mainwaring gives the lead for deep water as 14 pounds. George Shelvocke’s crew caught rain in sheets and blankets. The diary of Fort St George records the storm of March 1679 at Madras. The reefs of the Maldives and Laccadives took many ships. H. C. P. Bell’s <i>The Máldive Islands</i> (1883) lists the <i>Corbin</i> in 1602 and the English ship <i>Persia</i>, whose crew got ashore in their boat, bought a vessel from the islanders and sailed on to Ceylon. Not checked against any source: a ship found with nobody aboard, a pilgrim ship out of water, rain that is salt from the awning at first, and the way a storm sea is met here. How often any of this happens is invented for play.</p>`,
        ) +
        fold(
          'Caves and old things',
          `<p class="caption">The caves are invented, and so are the men in them. The pictures on their walls follow real sites on the same coast, and the old things buried in them are kinds that have been dug up at real sites. Many of these sites were found by scholars long after 1679, and several are disputed in date. They are listed here with what was read for each.</p><p class="caption">Limestone does go on shining for a moment after a light is taken away, but in life it lasts under a second and a lantern would hardly start it. The game makes it stronger and slower. John Fryer saw the sea glow at night on his way to India in 1673, and a mushroom on Ambon that shines in the dark carries Rumphius’s name, though his own page on it was not read for this. No record was found of a glowing pool in a cave on these coasts.</p><ul class="caption">${caveNotes()
            .map(
              (q) =>
                `<li><b>${q.name}.</b> ${q.text} <a href="${q.url}" target="_blank" rel="noopener">Source</a></li>`,
            )
            .join('')}${Object.values(relics)
            .map(
              (q) =>
                `<li><b>${q.name}.</b> ${q.real} <a href="${q.source[1]}" target="_blank" rel="noopener">${q.source[0]}</a></li>`,
            )
            .join('')}</ul>`,
        ) +
        fold(
          'Closing a sale by touch',
          `<p class="caption">Closing a sale by touch, with the two hands hidden under the seller’s sash, is a custom Jean-Baptiste Tavernier describes for all kinds of goods in his <i>Travels in India</i>, book 2, chapter 15. The gestures to read before the handshake, and how much they add to a price, are invented for play.</p>`,
        ),
    ]
  const keys = (list) =>
    `<dl class="keys">${list.map(([a, b]) => `<dt><kbd>${a}</kbd></dt><dd>${b}</dd>`).join('')}</dl>`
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
      ['G', 'Your skills and clothes'],
    ]) +
    fold(
      'At sea',
      guide +
        trade +
        '<p class="caption">On a passage you may be called up to take a star, stop a leak, haul in a fish or fill the water cask. Now and then there is something rarer, for better or worse. In a storm or among breakers, steer with A and D. Most of it can be left to the crew. Near a coast, R casts the lead. Close to a beach, E drops anchor and takes you in by boat. The anchor can drag if the wind blows on to that shore, and running aground hurts the ship. If the ship sinks, face land with Q and swim. Face another ship and press E to hail her or C to fire.</p>',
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
      '<p class="caption">F strikes. Hold F for the special move on your Character page. From level 3, hold it longer for the second. Each uses up part of your guard. Hold R to guard, or tap it on the amber cue to parry. Space or X dodges a red attack. Q locks on and E changes opponent. C eats or throws what is ready in your pouch. Choose it on the Character page, under Carried. If robbers want your goods, you can also pause and hand them over.</p><p class="caption">The watch are the port’s guards. They come for a cargo landed unseen, a stolen boat, or a blow struck in the street. Get out of their sight, or let the guard come up to you. He stops and waits: press E to pay the fine, run, or stay and fight. If you win you pay nothing, but you lose standing in that port.</p>',
    ) +
    fold(
      'Controller',
      '<p class="caption">A jump, B roll, X strike, hold X for a special move, Y guard, RB interact, LB aim, LT creep. In a fight LT uses what is in your pouch. Hold the left stick button to run. View opens the chart and Menu pauses. Use the directional pad in menus.</p>',
    ) +
    '<div class="flex shopFoot">' +
    button('sources', 'History and invention') +
    '</div>'
  return ['How to play', 'Controls', body]
}
