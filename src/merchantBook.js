// The merchant's screen: the one place in a port where cargo changes hands.
// Every row is something this person buys, sells or asks the player to carry.
import { inline } from './world.js'
import { mayHaggle } from './haggle.js'
import { entries, localKeys } from './gazetteer.js'
import { goodInfo, tokenOf } from './goods.js'
import { priceTag } from './silver.js'
import { regionOf } from './coasts.js'
import { carried, quoteDeck, rate } from './consignments.js'
import { occupied, capacityOf, fullHold } from './hold.js'
import { goodsForSale, invoice, schedule, requestFor, bid } from './trade.js'
import { defaultBuyer, freight, priceAt, reservationPrice } from './commerce.js'
import { heardAgo, lastWord } from './market.js'
import { sampleShows } from './lots.js'
import { merchantOf } from './cast.js'
import { ledger } from './deals.js'
import { houseLot, sealFee, ownSale } from './house.js'
import { officerOf } from './cast.js'
import { rate as dutyRate, dutyOn, landedUnseen, fineFor } from './customs.js'
import { mayPlease, patient, physicFee, pleased, presentCost, presentShare } from './gifts.js'
import { face } from './portraits.js'
import { barReport, resin, noteOfSale, fort, ort, shore, label, port, plus } from './freightBook.js'
import { button, note, fold, group, row } from './parts.js'
import { ranks, rankIn, mayIntroduce } from './goodname.js'
import { captainsAt } from './company.js'
import { stoneIds } from './factors.js'
import { label as pieceLabel, verdict } from './lots.js'
import { pieceCut } from './prints.js'

const act = (op, id, text, main = false) => button('book-' + op + '-' + id, text, main)
function rareCounter(s, i) {
  const w = s.bourse
  if (!w?.stones) return ''
  const mid = i + '-m'
  const visible = stoneIds
    .map((k) => w.stones[k])
    .filter((item) => item?.weight && (item.owner === 'you' || item.owner === mid))
  if (!visible.length) return ''
  const rows = visible
    .slice(0, 4)
    .map((item) => {
      const v = verdict(item)
      const who = item.owner === 'you' ? 'Yours' : buyer(i) + '’s'
      return row(
        pieceLabel(item),
        who + '. ' + v.head + '.',
        button('examine-' + item.id, 'Examine'),
        pieceCut(item),
      )
    })
    .join('')
  return group('Rare pieces', rows)
}
function harbourRivals(s, i) {
  const locals = captainsAt(s, i)
  if (!locals.length) return ''
  const list = locals
    .slice(0, 3)
    .map(
      (c) =>
        '<b>' +
        c.name +
        '</b> (' +
        c.ship +
        ')' +
        (c.sighting && c.sighting.port !== i ? ', from ' + port(c.sighting.port) + ',' : '') +
        ' loading ' +
        inline(label(c.cargo)) +
        ' for ' +
        port(c.to),
    )
    .join(' · ')
  return group(
    'Captains in harbour',
    note(list + '.') + '<div class="flex">' + button('co:offers', 'See the captains') + '</div>',
  )
}
const buyer = (i) => merchantOf(i).name
// Helm asks for the brief page: goods and prices first, rules folded away.
const sum = (n, brief) => (brief && n >= 0 ? n + ' silver' : plus(n))

// What the player could sell here that the harbour officer takes a share of.
export const dutiable = (s, i = s.port, local = invoice(s, i)) =>
  local.taxed + (carried(s) && s.quay.lot.id !== i ? quoteDeck(s, i) : 0)
// The officer's share of what is sold here, and the way round it.
// The duty on this cargo in a line, and the offer to land it at night.
function customs(s, i, local) {
  const o = officerOf(i)
  const value = dutiable(s, i, local)
  if (!o || !value) return ['', '']
  const eased = Math.round(dutyOn(s, value, i) * presentShare)
  if (landedUnseen(s, i)) return [note('This cargo came ashore unseen. You pay no duty on it.'), '']
  return [
    note(
      o.name +
        ', the ' +
        o.craft +
        ', takes ' +
        dutyRate(i) +
        ' in every hundred as duty. The prices here are what you keep.' +
        (pleased(s, i) ? ' He has had your present, and asks for a quarter of it.' : ''),
    ),
    (mayPlease(s) && dutyOn(s, value, i) - eased > presentCost
      ? row(
          'A present for ' + o.name,
          'He would then ask ' + eased + ' silver in duty here and not ' + dutyOn(s, value, i) + '.',
          s.coins >= presentCost
            ? button('please', priceTag('Give', presentCost))
            : '<small>Costs ' + presentCost + '</small>',
          face(o),
        )
      : '') +
      fold(
        'Land the cargo unseen',
        note(
          'The boatmen will bring it ashore after dark, away from the customs house, and you pay no duty on this call. If ' +
            o.name +
            '’s men see the boat, the watch comes for you. Lose them and you keep the duty. If they catch you, the fine is ' +
            fineFor(s, value, i) +
            ' silver, or a lot of your cargo if you cannot pay.',
        ) + button('land-unseen', 'Land it unseen'),
      ),
  ]
}

// Somebody in the port is ill, and has heard that a physician has landed.
function sickbed(s) {
  const p = patient(s)
  return p
    ? row(
        p.name + ' is ill',
        p.craft[0].toUpperCase() + p.craft.slice(1) + '. Asks for you as a physician.',
        button('treat', priceTag('Treat', physicFee(s))),
        face(p),
      )
    : ''
}

// What the player holds that this merchant will take.
function selling(s, i, local, brief) {
  const t = s.ship.trade
  let rows = ''
  for (const l of t.lots) {
    if (!local.rows.some((r) => r.lot === l)) continue
    const bill = invoice(s, i, l.id),
      value = bill.cash
    const about = l.hire
      ? brief
        ? l.owner +
          '’s freight. Pays ' +
          l.hire +
          (bill.fee ? ', less ' + bill.fee + ' for the passage.' : '.')
        : 'Freight for ' + l.owner + '. The fee is paid here.'
      : (l.owed ? 'You owe ' + l.owed + ' for it' : 'You paid ' + l.cost) +
        ' in ' +
        port(l.from) +
        (l.reserved ? '. Price fixed at ' + l.reserved.amount : '') +
        (l.wet ? '. The wrapper is wet: 9 less' : '') +
        expected(s, i, l, bill.gross) +
        '.' +
        (l.flaw ? ' ' + buyer(i) + ' opened it. ' + sampleShows(tokenOf(l.key), true) : '')
    rows += row(
      label(l.key),
      about,
      s.coins + value >= 0 ? act('sell', l.id, priceTag(l.hire ? 'Deliver' : 'Sell', value)) : '',
      l.key,
    )
    if (l.wet && s.coins >= 4) rows += act('wrap', l.id, 'Change the wrapper · 4')
    if (l.resin) rows += resin(l, true, i, t.furniture === 'cabinet')
  }
  const c = carried(s)
  if (c && s.quay.lot.id !== i)
    rows += row(
      c.name,
      'You paid ' + s.quay.lot.paid + ' in ' + port(s.quay.lot.id) + '.',
      button('house-sell', priceTag('Sell', ownSale(s, i).cash)),
    )
  if (!rows) return ''
  const [duty, unseen] = customs(s, i, local)
  if (!brief) rows = duty + unseen + rows
  const o = requestFor(s, i)
  if (o?.aboard)
    rows += o.signed
      ? note(o.buyer + ' has seen your sample and pays ' + o.bonus + ' more.')
      : row(
          'A buyer for ' + o.item.toLowerCase(),
          o.buyer + ' pays ' + o.bonus + ' more after seeing a sample.',
          button('track-door-' + i + '-' + o.j, 'Find ' + o.buyer),
        )
  if (local.count > 1) {
    const all = row(
      'Everything at once',
      'Sales ' +
        local.gross +
        (local.fee ? ', less ' + local.fee + ' for the passage' : '') +
        (local.duty ? ', less ' + local.duty + ' duty' : '') +
        (local.debt ? ', less ' + local.debt + ' owed' : '') +
        (local.premium ? ', plus ' + local.premium + ' in extras' : '') +
        '.',
      button('unload', priceTag('Sell all', local.cash), true, s.coins + local.cash < 0),
    )
    rows = brief ? all + rows : rows + all
  }
  if (mayHaggle(s))
    rows += row(
      'Bargain instead',
      'Sell everything by bargaining. A good bargain ends up to a third higher.',
      button('haggle', 'Bargain'),
    )
  const rule =
    local.count > 1
      ? 'Each price is for selling that lot first. A second lot of the same good fetches less.'
      : ''
  if (!brief) return group('Sell to ' + buyer(i), rows, rule)
  // What just happened stays in view. The rate and the rule are for whoever asks.
  if (landedUnseen(s, i)) return group('Sell', duty + rows + (rule && fold('About these prices', note(rule))))
  const small = duty + (rule && note(rule))
  return group(
    'Sell',
    rows + (small && fold(duty ? 'Duty and prices' : 'About these prices', small)) + unseen,
  )
}

// How old the prices of a port are, and who brought them.
export const byWhom = (s, to) => {
  const { by } = lastWord(s, to)
  return heardAgo(s, to) + (by ? ' from ' + by : '')
}
// What was expected here when the ship set out, beside what is offered.
function expected(s, i, l, now) {
  const h = s.ship.trade.hoped
  if (l.hire || l.reserved || h?.port !== i || !h.word) return ''
  const then = priceAt(s, l.key, i, l.baseCost ?? l.cost, 0, h.word)
  return Math.abs(then - now) < 3 ? '' : '. You had heard ' + then
}
// What this merchant sells, priced against the port the player means to sail for.
function buying(s, i, to, brief) {
  const t = s.ship.trade
  const room = !fullHold(s)
  let rows = ''
  const kinds = localKeys(i)
  if (i === 8 && kinds.length >= 2) [kinds[0], kinds[1]] = [kinds[1], kinds[0]]
  if (t.warrants?.[i]) kinds.unshift(i + 6)
  if (room)
    for (const k of kinds) {
      const cost = goodsForSale[k][1],
        next = bid(s, k, to),
        info = goodInfo(k),
        warrant = k >= 6 && k <= 8,
        credit = warrant || (s.coins < cost && k === localKeys(i)[1] && !t.lots.length)
      const best = entries
        .filter((e) => e.id !== i && e.id !== to)
        .map((e) => ({ to: e.id, value: bid(s, k, e.id) }))
        .sort((a, b) => b.value - a.value)[0]
      const bestHint =
        best && best.value >= next + 12 ? ' Best in ' + port(best.to) + ', about ' + best.value + '.' : ''
      rows += row(
        label(k),
        brief
          ? 'About ' +
              next +
              ' in ' +
              port(to) +
              (lastWord(s, to).landed[k] ? '. ' + buyer(to) + ' has some' : '') +
              '.' +
              bestHint
          : (info?.note ? info.note + ' ' : '') +
              buyer(to) +
              ' pays about ' +
              next +
              ' in ' +
              port(to) +
              (lastWord(s, to).landed[k] ? ', and has some already' : '') +
              '.' +
              bestHint,
        credit
          ? button('load-' + k, 'On credit · owe ' + (cost + (warrant ? 0 : 5)))
          : s.coins >= cost
            ? button('load-' + k, priceTag('Buy', cost))
            : '<small class="figure">' + priceTag('Costs', cost) + '</small>',
        k,
      )
    }
  const h = houseLot(s, i)
  if (room && !h.taken && !carried(s)) {
    const prices = h.good.buyers.map((j) => rate(s, i, j) + ' in ' + port(j)).join(', ')
    rows += row(
      h.good.name,
      'Sells for ' + prices + '.',
      s.coins >= h.price
        ? button('house-buy', priceTag('Buy', h.price))
        : '<small class="figure">' + priceTag('Costs', h.price) + '</small>',
    )
    if (s.coins >= h.price + sealFee) {
      const sealed = row(
        'The same, sealed for ' + buyer(h.to),
        'Pays ' + h.extra + ' more if ' + port(h.to) + ' is your next port. Any other call breaks the seal.',
        button('house-sealed', priceTag('Buy', h.price + sealFee)),
      )
      rows += brief ? fold('Or buy it sealed for ' + port(h.to), sealed) : sealed
    }
  }
  if (!room) rows += note('Your hold is full.')
  if (brief)
    return (
      '<div class="billRoute"><div><div class="tag">Buy for ' +
      port(to) +
      '</div><small>Prices there ' +
      byWhom(s, to) +
      '</small></div>' +
      button('passages', 'Change port') +
      '</div>' +
      rows
    )
  return (
    '<div class="tag">Buy from ' +
    buyer(i) +
    '</div><div class="billRoute"><b>Prices are for ' +
    port(to) +
    ', ' +
    byWhom(s, to) +
    '</b>' +
    button('passages', 'Change port') +
    '</div>' +
    rows
  )
}

// What the merchant asks the player to carry.
function carrying(s, i, to, brief) {
  const t = s.ship.trade
  const held = t.lots.find((l) => l.hire)
  let rows = ''
  if (held && ![i, to].includes(held.to))
    rows += note('Your freight is for ' + port(held.to) + '. Sailing to ' + port(to) + ' earns no fee on it.')
  if (!held && !fullHold(s)) {
    const job = freight(i, to)
    rows += row(
      label(job.key) + ' for ' + buyer(to),
      'One lot to ' + port(to) + '. The fee is paid there, and your stores for the passage are paid here.',
      act('carry', to, brief ? 'Carry · pays ' + job.hire : 'Carry · ' + sum(job.hire, brief), !occupied(s)),
      job.key,
    )
  }
  if (mayIntroduce(s, to))
    rows += row(
      'A letter to ' + buyer(to),
      buyer(i) +
        ' introduces you to ' +
        buyer(to) +
        ' in ' +
        port(to) +
        '. Your first sale there pays a tenth more.',
      button('introduce-' + to, 'Take the letter'),
    )
  const letter = s.regard?.letter
  if (letter)
    rows += note('You carry a letter of introduction to ' + buyer(letter.to) + ' in ' + port(letter.to) + '.')
  if (i === 8 && !t.night && !t.letter) {
    const kaveriCrew = !!s.company?.crew?.some((p) => p.key === '8-5')
    rows += fold(
      'Thomas, the Company’s warehouse clerk, has a letter for Aceh',
      '<p>The boatmen refuse to cross the surf at night. Thomas wants his letter sent now. Kaveri, a boatman’s sister, wants to carry their account to her brother in Aceh and will wait for daylight.</p><div class="flex">' +
        act('night', 1, 'Take the letter · 6') +
        (kaveriCrew
          ? note('Kaveri is already sailing with your crew.')
          : fullHold(s)
            ? note('Kaveri needs one space in the hold.')
            : act('night', 2, 'Take Kaveri too · 16, one space, one day')) +
        '</div>' +
        fort,
    )
  }
  if (i === 8 && t.night)
    rows += note(
      t.night === 'witness'
        ? 'The boat crews remember Kaveri. They will see your bales through the surf.'
        : 'Thomas has word that his letter arrived. The boatmen still want someone to speak for them.',
    )
  return group(brief ? 'Carry' : 'Carry for ' + buyer(i), rows)
}

// What is in the hold and stays there.
function aboard(s, i, to, local, brief) {
  const t = s.ship.trade
  const fixed = t.lots.some((l) => l.reserved)
  let rows = ''
  for (const l of t.lots) {
    if (local.rows.some((r) => r.lot === l)) continue
    const price = reservationPrice(s, l, to)
    const mayFix =
      !fixed &&
      !l.hire &&
      !l.sailed &&
      !l.wet &&
      l.from === i &&
      (s.bourse?.people[to + '-m']?.cash ?? Infinity) >= price
    rows += row(
      label(l.key),
      l.hire
        ? 'Freight for ' + buyer(l.to) + ' in ' + port(l.to) + '. Pays ' + l.hire + ' there.'
        : (l.owed ? 'You owe ' + l.owed : 'You paid ' + l.cost) +
            ' in ' +
            port(l.from) +
            (l.reserved
              ? '. ' + buyer(l.reserved.to) + ' pays ' + l.reserved.amount + ' in ' + port(l.reserved.to)
              : '') +
            (l.sample ? '. Marked swatch: 6 more at Aceh' : '') +
            '.',
      mayFix ? act('reserve', l.id, 'Fix the price · ' + price) : '',
      l.key,
    )
    if (l.resin) rows += resin(l, true, i, t.furniture === 'cabinet')
  }
  const c = carried(s)
  if (c && s.quay.lot.id === i) {
    const lot = s.quay.lot
    const sealed = lot.to != null && lot.due === t.legs + 1
    rows += row(
      c.name,
      'You paid ' +
        lot.paid +
        '. ' +
        (sealed
          ? 'Sealed for ' +
            buyer(lot.to) +
            ', who pays ' +
            quoteDeck(s, lot.to, true) +
            ' in ' +
            port(lot.to) +
            '.'
          : 'Not sealed.'),
      button('house-sell', 'Sell back · ' + plus(ownSale(s, i).cash)),
    )
  }
  if (t.letter)
    rows += row(
      t.passenger ? 'Kaveri and Thomas’s letter' : 'Thomas’s letter',
      'For Aceh. Pays ' + (t.letter.pay ?? (t.passenger ? 16 : 6)) + ' there.',
    )
  if (
    t.lots.at(-1)?.from === i &&
    !t.lots.at(-1).reserved &&
    !t.lots.at(-1).advanced &&
    !t.lots.at(-1).sailed
  )
    rows += button('unpack', 'Return the last lot')
  // Folded only when there is nothing to do with what is aboard.
  return (brief && !rows.includes('<button') ? fold : group)(
    'In your hold · ' + occupied(s) + ' of ' + capacityOf(t) + ' spaces',
    rows || note(occupied(s) ? 'All of it can be sold here. It is listed above.' : 'Empty.'),
    rows && !fixed ? 'Fixing a price commits that lot to the named port.' : '',
  )
}

// The passage to the chosen port, and getting ready for it.
function sailing(s, i, to, brief) {
  const h = s.ship
  const q = schedule(s, to, false)
  const short = h.water < q.water + 11 || h.food < q.food + 8
  let rows = note(
    port(to) +
      ' is ' +
      q.days +
      ' days away' +
      (q.season ? ' on the ' + q.season : '') +
      '.' +
      (q.count
        ? ' The passage costs ' + q.fee + ' and what you carry should clear ' + plus(q.profit) + '.'
        : ''),
  )
  if (q.cut != null) rows += note(barReport(s, q))
  if (!q.sponsored && (short || h.hull < 18))
    rows += note(
      'You are short of stores for ' + port(to) + '. Refill here, or carry freight and have them paid.',
    )
  return (
    group('Sail for ' + port(to), rows) +
    '<div class="flex">' +
    button('depart', brief ? 'Open the chart' : 'Go to the pier', true) +
    (!q.ok || short || h.water < 50 || h.food < 40 || h.hull < 50
      ? button('provision', 'Refill stores · 12')
      : '') +
    button('ship', 'Refit the ship') +
    '</div>'
  )
}

function elsewhere(s, i, to) {
  const kinds = localKeys(i)
  const rows = kinds
    .map((k) => {
      const best = entries
        .filter((e) => e.id !== i && e.id !== to)
        .map((e) => ({ to: e.id, value: bid(s, k, e.id) }))
        .sort((a, b) => b.value - a.value)[0]
      if (best.value <= bid(s, k, to)) return ''
      const route = schedule(s, best.to, false)
      return row(
        label(k),
        buyer(best.to) +
          ' pays about ' +
          best.value +
          ' in ' +
          port(best.to) +
          ', ' +
          route.days +
          ' days away.',
        button('quote-' + best.to, 'Price for ' + port(best.to)),
      )
    })
    .join('')
  const rank = rankIn(s, i)
  return (
    (rows ? fold('Better prices elsewhere', rows) : '') +
    fold(
      'Your standing in ' + port(i) + ' · ' + ranks[rank].name,
      note(
        'Standing rises once in a call for each kind of dealing: a sale, an order kept for a captain, a crew brought in from the sea.',
      ) +
        ranks
          .slice(2)
          .map((r, j) => note('<b>' + r.name + (rank >= j + 2 ? ' ✓' : '') + '</b> · ' + r.gain))
          .join(''),
    ) +
    fold(
      'How prices work',
      note(
        'Goods are dearer the farther they come. A price falls while the monsoon is bringing ships in with that good, rises when they cannot come, and drops with each lot landed. Of another port you know only the last price you heard. Captains bring news from the port they left, and letters come from any port where you are known. Fix a price before sailing and it holds, but the lot must go to that port. The passage is paid once, out of the first sale.',
      ) +
        (i === 9
          ? note(
              'Muthu will witness the opening of a dark lot of benzoin. Rub a shaving before you promise it to a buyer.',
            ) + ort
          : '') +
        (to === 9 ? shore : ''),
    )
  )
}

function arrival(s, i) {
  const a = s.ship.trade.arrival
  if (!a?.rival || a.to !== i) return ''
  return (
    note(
      s.ship.trade.lostSail
        ? 'The Red Kite was lost.'
        : a.rival.sold
          ? 'Aminah of the Red Kite sold two lots of ' +
            inline(label(a.rival.key)) +
            (a.won ? ' after your first sale.' : ' before you. Prices already fixed still hold.')
          : 'You reached the market before the Red Kite.',
    ) + (a.expense ? note('The boat crews were paid ' + a.expense + ' silver.') : '')
  )
}

// [title, subtitle, body] for the market panel.
export function merchantPage(s, brief = false) {
  const i = regionOf(s),
    to = defaultBuyer(s, i),
    m = merchantOf(i),
    local = invoice(s, i)
  const deals = ledger(s).length
  const body =
    '<div class="freight bills">' +
    arrival(s, i) +
    noteOfSale(s.ship.trade) +
    sickbed(s) +
    selling(s, i, local, brief) +
    buying(s, i, to, brief) +
    rareCounter(s, i) +
    carrying(s, i, to, brief) +
    aboard(s, i, to, local, brief) +
    harbourRivals(s, i) +
    sailing(s, i, to, brief) +
    (i === 8 && s.ship.trade.lots.some((l) => l.key === 20 && !l.reserved && !l.sample && !l.sailed)
      ? button('track-door-8-0', 'Ask Meenakshi for a marked swatch')
      : '') +
    elsewhere(s, i, to) +
    '</div>'
  return [
    m.name,
    m.craft + ' · ' + port(i) + (brief ? '' : ' · you have ' + s.coins + ' silver'),
    body,
    deals,
  ]
}
