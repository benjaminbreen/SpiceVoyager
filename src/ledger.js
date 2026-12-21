import { draft, occupied, capacityOf, outfits, currentFit, canFit, fitCost } from './hold.js'
import { allPorts as ports } from './coasts.js'
import { reading } from './squalls.js'
import { inns, chores } from './coasts'
import { swell, order, capacity, trims, dyes, fittings, cargoes } from './passage'
export const hosts = ['Selvi · fish curer', 'Antão · sluice keeper', 'Hamid · caravan broker']
export const stops = [
  'Dried fish and ropework among the palmyras',
  'Irrigated rice plots and the village granary',
  'Pack camels, a well and the cotton fields',
]
const talk = [
  '“The divers sleep here when the oyster banks open. The shells go on the heap. The fish we split and dry for the crossing. Take a basket to the next house.”',
  '“At low tide we let the fields drain. When the river turns, the gate must keep the salt out. I have rice put by for the road.”',
  '“The boatmen bring bales up from the port. Here we split the loads between camels. Count your jars before you go. There’s a long stretch without a well.”',
]
function button(id, label, main = false, disabled = false) {
  return (
    '<button data-a="' +
    id +
    '" ' +
    (main ? 'class="main" ' : '') +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>'
  )
}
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
    r = h.run
  const mark = r ? ' · ' + Math.max(0, Math.ceil(r.limit - r.time)) + 's · +' + r.bonus : ''
  const air = reading(s)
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
    mark +
    '</div>' +
    meter
  )
}
const guide =
  '<p class="caption">Steer with A and D, hold W to sail. On touch, push the stick up and steer. Q or Look lines you up. Press Space or Gust as the crest marker reaches green for a faster recharge and up to 25 silver. Trim cycles full sail, reefed and pressing on. Hold Space or Gust to ease the sheet when a gust lays her over.</p>'
const trade =
  '<p class="caption">Press for speed at the cost of water and storm damage. Squalls are rain clouds that cross the sea: run before the gust at their leading edge, reef in the rain to fill the jars and protect the hull, and expect light airs behind them. With crew aboard, keys 1 and 2 give them an order. Empty jars, no food or a broken hull mean death.</p>'
export function ledger(k, s, outing) {
  const h = s.ship,
    i = s.port,
    r = h.run,
    silver = s.coins + ' silver'
  let title = 'Sailing orders',
    sub = (i < 0 ? 'Day ' + (1 + Math.floor(h.day)) : ports[i].name) + ' · ' + silver,
    body = ''
  if (k === 'court') {
    const to = (i + 1) % 3
    title = inns[i]
    sub = hosts[i] + ' · ' + silver
    body =
      '<p>' +
      talk[i] +
      '</p>' +
      gauges(s) +
      '<div class="flex">' +
      button('rest', 'Rest, repair & fill jars', true) +
      button('ride', 'Ride to the harbour') +
      '</div>'
    body +=
      '<p class="caption">A night here costs no silver. The keeper puts in a fresh supply of food and water. A carrier can take you back to the pier.</p>'
    if (h.jobs?.[i] !== h.runs) body += button('track-job' + i, chores[i] + ' · 18 silver & food')
    if (h.parcel === i) body += button('deliver', 'Hand over the panniers · 65 silver', true)
    else if (h.parcel == null) body += button('accept', 'Carry stores to ' + inns[to] + ' · 65 silver')
    else body += button('track-inn' + h.parcel, 'Track the consignment · ' + ports[h.parcel].name)
    body +=
      '<p class="caption">Deliver a consignment at each stop to earn the three houses’ trade rate. ' +
      h.courts.length +
      ' / 3 supplied.</p>'
  } else if (k === 'yard') {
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
    if (s.openVoyage) {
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
    }
    for (const [key, [name, price, info]] of Object.entries(fittings)) {
      if (s.openVoyage && ['sail', 'helm', 'tank'].includes(key)) continue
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
  } else if (k === 'rendezvous') {
    title = 'A lighter comes alongside'
    sub = 'Halfway · ' + ports[r.to].name + ' bound'
    body =
      gauges(s) +
      '<p>The boatman has room for one exchange. The clock stops while you decide.</p><div class="decisions">' +
      button('take-stock', 'Fill the hold · full supplies, lose 5 seconds', true) +
      button('take-patch', 'Caulk the seams · full hull, add 25 water') +
      button(
        'take-chest',
        'Take freight · lose 20 food and water, earn 36',
        false,
        h.food <= 20 || h.water <= 20,
      ) +
      '</div>'
  } else if (k === 'loss') {
    title = 'You died at sea'
    sub = 'Passage lost · ' + ports[i].name
    body =
      '<p>' +
      h.loss.cause +
      ' The passage ends here. You lose ' +
      h.loss.loss +
      ' silver and the unfinished charter.</p><p>Restart at your last pier with your fittings, field finds and fresh provisions.</p>' +
      button('orders', 'Plan another sailing', true) +
      ' ' +
      button('close', 'Walk ashore')
  } else if (k === 'receipt') {
    const v = h.receipt
    title = 'Freight delivered'
    sub = ports[i].name + ' · ' + (v.record ? 'Personal best' : 'Landed') + ' · ' + v.time.toFixed(1) + ' s'
    body =
      '<p>' +
      v.pay +
      ' silver earned. Freight ' +
      (v.pay - v.bonus - v.early) +
      ' · flag and cargo bonuses ' +
      v.bonus +
      ' · time bonus ' +
      v.early +
      '.</p>' +
      gauges(s) +
      '<div class="flex">' +
      button('orders', 'Next charter', true) +
      button('yard', 'Shipwright') +
      button('close', 'Walk ashore') +
      '</div>'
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
          'Full stores & repairs · ' + (h.courts.length === 3 ? 'free' : '12 silver'),
          false,
          (h.courts.length !== 3 && s.coins < 12) ||
            (h.water >= capacity(h) && h.food === 100 && h.hull === 100),
        ) +
        (i >= 3
          ? button('track-landmark', 'Find the port agent')
          : button('track-inn' + i, 'Free rest inland')) +
        '</div>'
      if (h.parcel != null) body += button('track-inn' + h.parcel, 'Panniers for ' + ports[h.parcel].name)
      if (!r && i < 3) {
        const to = (i + 1) % 3
        body += '<h3>' + cargoes[i] + ' to ' + ports[to].name + '</h3>'
        for (const long of [false, true]) {
          const run = order(i, long),
            best = h.best[to + '-' + Number(long)]
          body +=
            '<button class="trek" data-a="charter-' +
            Number(long) +
            '"><b>' +
            (long ? 'Offshore' : 'Coastal') +
            ' · ' +
            run.pay +
            ' silver</b><span>' +
            run.points.length +
            ' flags · beat ' +
            run.limit +
            ' s for 25 more' +
            (best ? ' · best ' + best.toFixed(1) + ' s' : '') +
            '</span></button>'
        }
        body +=
          '<p class="caption">Choose a charter to sail immediately. Pass between the flags in sequence. Aim through the middle to chain bonuses and recharge Gust. Meet the lighter halfway, then land at the marked port.</p>'
      }
    } else
      body +=
        '<div class="flex">' +
        button('trim', 'Trim · ' + trims[h.mode], true) +
        button('close', 'Take the helm') +
        '</div>'
    if (r)
      body +=
        '<p>' +
        ports[r.to].name +
        ' · ' +
        r.leg +
        ' of ' +
        r.points.length +
        ' flags · ' +
        r.time.toFixed(1) +
        ' / ' +
        r.limit +
        ' s · ' +
        (r.pay + r.bonus) +
        ' silver</p>' +
        button('abandon', 'Abandon charter')
    body +=
      guide +
      trade +
      '<div class="tag">Day ' +
      (1 + Math.floor(h.day)) +
      ' · ' +
      h.runs +
      ' cargoes · ' +
      h.losses +
      ' losses</div>' +
      h.log.map((msg) => '<div class="caption">' + msg + '</div>').join('')
  }
  return [title, sub, body]
}
