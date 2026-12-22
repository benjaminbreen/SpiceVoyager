import { draft, occupied, capacityOf, outfits, currentFit, canFit, fitCost } from './hold.js'
import { allPorts as ports } from './coasts.js'
import { reading } from './squalls.js'
import { swell, capacity, trims, dyes, fittings } from './passage.js'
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
      guide +
      trade +
      '<div class="tag">Day ' +
      (1 + Math.floor(h.day)) +
      '</div>' +
      h.log.map((msg) => '<div class="caption">' + msg + '</div>').join('')
  }
  return [title, sub, body]
}
