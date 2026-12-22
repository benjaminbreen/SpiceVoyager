import { allPorts as ports } from './coasts.js'
import { star } from './windArt.js'
import { cut, rosette, ship, vine, pieceCut, pieceView, cargoCut } from './prints.js'
import { people } from './world.js'
import { actors, titleOf } from './factors.js'
import { ready, inventory, quote, errand } from './exchange.js'
import { finding, label, measure, provenance, state, sworn, trials, trialsFor, unchecked } from './lots.js'
import { asset } from './assets.js'

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const go = (key, text, cls = '', icon = '') =>
  `<button data-a="${key}" class="${cls}">${icon ? cut(icon) : ''}${text}</button>`
const act = (key, text, cls = '', icon = '') =>
  `<button type="button" data-p="${key}" class="${cls}">${icon ? cut(icon) : ''}${text}</button>`
const type = (name, content) => `<div class="${name}">${content}</div>`
const rubric = (t) => type('rubric', t)
const names = ['Talk', 'Examine', 'Trade', 'Record']
export const leaves = ['talk', 'inspect', 'stock', 'book']
const tab = (key, j, mode) =>
  `<button type="button" data-p="${key}" aria-pressed="${key === mode}" title="${names[j]} (${j + 1})" aria-keyshortcuts="${j + 1}">${cut(key)}${names[j]}</button>`
const money = (n) => `<span class="money">${cut('silver')} ${n} <span>silver</span></span>`
const block = (id, title, mark, caption, primary = false) =>
  `<button data-a="${id}" class="settingChoice${primary ? ' chosen' : ''}" aria-pressed="${primary}">${mark}<span><strong>${title}</strong><small>${caption}</small></span>${primary ? cut('check') : ''}</button>`
const helmMark =
  '<svg class="cut" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="13" r="8" opacity=".35"/><path d="M13 5a8 8 0 1 1-8 8M27 9h9M27 15h6"/><path d="M5 31h30" opacity=".35"/><path d="M5 31h19" stroke-width="4.4"/></svg>'
export function switcher(layout) {
  return type(
    'chooseLayout',
    block('layout-windrose', 'Windrose', star, 'Compass menu', layout === 'windrose') +
      block('layout-helm', 'Helm', helmMark, 'Live instruments', layout === 'helm') +
      block('layout-calico', 'Calico', rosette, 'Printed folios', layout === 'calico') +
      block('layout-classic', 'Classic', cut('compass'), 'Original layouts', layout === 'classic'),
  )
}
export function cover(id, save, btn, ongoing) {
  const h = people[id]
  const row = (key, title, caption, icon, main = false) =>
    `<button data-a="${key}" class="voyage${main ? ' featured' : ''}">${cut(icon)}<span>${title}<small>${caption}</small></span>${cut('right')}</button>`
  return `<div class="selvage"></div><div class="corner">${btn('help', 'How to play') + btn('settings', 'Settings')}</div>
 ${vine}<article class="coverPage">
 <div class="frontispiece"><div class="seaTitle">Indian Ocean ${ship} Anno 1679</div>
 <h1>Monsoon</h1><div class="seaSubtitle">The Western Sea</div></div>
 <div class="traveler"><div class="travelerLine">${btn('prev', 'Previous traveler')}<h2>${h.name}</h2>${btn('next', 'Next traveler')}</div>
 <div class="byline">${h.role} &nbsp; / &nbsp; ${h.origin}</div>
 <p>${h.story}</p><div class="knack">${rosette} ${h.perk}</div></div>
 <nav class="sailList" aria-label="Voyages">${save ? row('continue', 'Continue', people[save.id].name + ' · ' + (ports[save.port]?.name ?? 'At sea'), 'sail', true) : ''}
 ${row('atlas', 'Twelve ports', 'Choose a starting port', 'sail', false)}
 ${row('new', save ? 'New voyage' : 'Begin voyage', h.goal, 'sail', !save)}
 ${row('botica', 'Private trade', (ongoing ? 'Resume' : 'Negotiate in your own words') + ' · ' + (ongoing ? h.name : 'Goa'), 'stock')}
 ${row('trader', 'Merchant voyage', 'Carry freight between Mannar and Goa', 'chest')}
 </nav>
 <nav class="sideTrips" aria-label="Outings">
 ${go('trails', 'Explore') + go('regatta', 'Sailing') + go('caves', 'Expeditions') + go('bandits', 'Bandit road') + (!save ? go('visit', 'Pearl diving') : '')}
 </nav></article>`
}
export function quayTitle(s) {
  return '<div class="quayTitle">' + ship + rubric(ports[s.port].name + ' · At the quay') + '</div>'
}
export function pageHead(k, name, sub, close) {
  const icon = {
    settings: 'controls',
    map: 'map',
    journal: 'book',
    market: 'stock',
    bag: 'chest',
    pause: 'compass',
    kit: 'case',
    host: 'house',
    orders: 'sail',
    passages: 'sail',
  }[k]
  return `<div class="head"><div class="pageTitle">${icon ? cut(icon) : rosette}<div>${rubric(sub)}<h2>${name}</h2></div></div>${close}</div>`
}
export function pausePage(actions, report) {
  return `<div class="rest">${ship}<div>${report}</div></div><div class="restMenu">${actions.map(([key, t], i) => go(key, t, i === 0 ? 'main' : '', ['right', 'map', 'book', 'chest', 'case', 'controls', 'compass', 'leave', 'paper'][i])).join('')}</div>`
}

const goodsArt = { bark: 'cinchona_bark', bezoar: 'bezoar_stone', cinnamon: 'cinnamon' }
const picture = (w, key) =>
  key === 'pearl'
    ? cargoCut(0)
    : w.stones[key]
      ? pieceCut(w.stones[key])
      : goodsArt[key]
        ? `<img loading="eager" alt="" src="${asset(goodsArt[key] + '_icon.webp')}">`
        : cut(key === 'silver' ? 'silver' : 'case')
function sides(w, k, n, c, label) {
  const goods = n ? [n + ' × ' + titleOf(k, w)] : []
  if (c > 0) goods.push(c + ' silver')
  return `<div class="side"><i>${picture(w, n ? k : 'silver')}</i><div>${rubric(label)}<strong>${goods.join(' + ')}</strong></div></div>`
}
export function deal(s, p, w, canSpeak) {
  const o = p.offer
  if (!o) return ''
  const due = o.due === w.day ? 'today' : 'by day ' + o.due
  return `<section class="termsSlip">${rubric((o.signed ? 'Pledged' : o.posted ? 'Counter price' : 'Offer') + ' · ' + due)}
 <div class="swap">${sides(w, o.take, o.takeCount, -o.pay, 'You give')}${cut('right')}${sides(w, o.give, o.giveCount, o.pay, 'You receive')}</div>
 ${o.warrant ? '<p class="bondLine">Warranted sound. If warm water shows paste under the coats, the stone comes back to you and the silver goes back.</p>' : ''}
 <div class="paperActions">${ready(s, o) ? act('settle', 'Exchange now', 'main', 'stock') : '<small>Missing goods or silver</small>'}
 ${!o.signed && o.days ? act('promise', 'Pledge delivery') : ''}${!o.signed && canSpeak ? act('counter', 'Counter', 'textAction') : ''}
 ${act('decline', o.signed ? 'Break pledge' : 'Decline', 'textAction')}</div></section>`
}
function casePage(item, mine, a, armed, study, scene) {
  const owned = mine ? 'Yours' : a.name + '’s'
  const tools = trialsFor(item).filter((k) => mine || !trials[k].own)
  return `<div class="engraving${study ? ' opened' : ''}">${pieceView(item, study && scene)}<div>
 ${rubric(owned + ' · ' + state(item))}
 <h3>${label(item)}</h3><i>${provenance(item)}</i>
 ${study && sworn(item) ? `<small class="sworn">${escape(sworn(item))}</small>` : ''}
 ${!study ? act('inspect', 'Examine', 'textAction', 'inspect') : ''}</div></div>
 ${
   study
     ? `<div class="tests">${tools.map((k) => act(k, armed === k ? 'Confirm' : trials[k].name, armed === k ? 'main' : item.found.includes(k) ? 'done' : '', trials[k].mark)).join('')}</div>
 <div class="observations">${item.found
   .slice()
   .reverse()
   .map((k) => type('finding', cut(trials[k]?.mark ?? 'inspect') + escape(finding(item, k))))
   .join('')}</div>
 <div class="bookLine">${rubric('By the book')}<p>${escape(measure(item))}</p></div>
 <div class="caption">${a.name} witnesses each trial. Water and the hot iron cannot be undone.</div>`
     : ''
 }`
}
export function shelves(s, a, p, w, armed) {
  const mine = inventory(s, 'you'),
    stock = inventory(s, a.key)
  return `<div class="shelfTitle">${rubric(a.name + '’s purse')} ${money(p.cash)}</div>
 <section class="shelves">${Object.keys({ ...mine, ...stock })
   .map((t) => {
     const buy = stock[t] && quote(s, a.key, t, true),
       sell = mine[t] && quote(s, a.key, t),
       bond = sell && quote(s, a.key, t, false, true)
     return `<div class="stockLine"><i>${picture(w, t)}</i><div><strong>${titleOf(t, w)}</strong><small>You × ${mine[t] || 0} &nbsp; ${a.name} × ${stock[t] || 0}${unchecked(w.stones[t], a.key) ? ' &nbsp; Priced as described' : ''}</small></div><div>${p.offer?.signed ? '' : (sell ? act('price-' + t, (bond ? 'As it is · ' : 'Sell · ') + sell.pay) + (bond ? act('bond-' + t, 'Warranted · ' + bond.pay) : '') : errand(s, a.key, t) ? act('send-' + t, armed === 'send-' + t ? 'Confirm' : 'Send to be sold', armed === 'send-' + t ? 'main' : '') : '') + (buy ? act('buy-' + t, 'Buy · ' + -buy.pay) : '')}</div></div>`
   })
   .join('')}</section>
 <div class="tomorrow">${act('day', 'Wait until tomorrow', 'textAction', 'right')}<small>Orders and prices may change.</small></div>`
}

function conversation(s, a, p, w, studyCase) {
  const last = p.history.at(-1)
  if (last?.reply)
    return `<div class="lastWord current">${rubric('You')}<p class="yourLine">${escape(last.player)}</p>
 ${rubric(a.name)}<blockquote>“${escape(last.reply)}”</blockquote></div>`
  if (p.offer) return ''
  const news = p.heard.at(-1)
  const lead =
    a.line && !news
      ? '“' + a.line + '”'
      : news
        ? 'Word about ' +
          titleOf(news.subject, w) +
          ' has reached ' +
          a.name +
          ' from ' +
          actors[news.from].name +
          '.'
        : s.botica && w.turn === 0 && w.day === 1 && a.key === '1-0' && studyCase && s.coins === 115
          ? 'A dealer sold you this piece. Find out what it is before you sell it on.'
          : a.name + ' is looking for ' + titleOf(p.need) + ' by day ' + p.deadline + '.'
  return `<div class="briefing">${rubric(studyCase ? 'At the counter' : 'Local trade')}<p>${lead}</p>
 ${studyCase}
 <div class="fineLines">${a.line || news || lead.startsWith('A dealer') ? type('linePair', rubric('Wants') + titleOf(p.need) + ' by day ' + p.deadline) : ''}
 ${type('linePair', rubric('Contacts') + p.links.map((k) => actors[k].name).join(' & ') + act('book', 'Find', 'textAction'))}</div></div>`
}
export function parleyPage({
  s,
  w,
  p,
  a,
  source,
  mode,
  focus,
  active,
  busy,
  blade,
  scene,
  message,
  status,
  compose,
  record,
}) {
  const item = w.stones[focus]
  const study = mode === 'inspect'
  const cases =
    active.length > 1
      ? type(
          'cases',
          active
            .map((k) =>
              act(
                'lot-' + k,
                label(w.stones[k]) + ' · ' + (w.stones[k].owner === 'you' ? 'Yours' : a.name + '’s'),
                k === focus ? 'on' : '',
              ),
            )
            .join(''),
        )
      : ''
  const detail = item ? casePage(item, item.owner === 'you', a, blade, study, scene) : ''
  const offer = deal(s, p, w, status.enabled)
  const content =
    mode === 'talk'
      ? conversation(s, a, p, w, detail) + offer + cases
      : study
        ? cases + (detail || '<p>Neither of you has a single piece to examine.</p>')
        : mode === 'stock'
          ? offer + shelves(s, a, p, w, blade)
          : record()
  const business =
    source === 'host'
      ? act('normal', 'Household work', 'textAction', 'house')
      : source === 'market'
        ? act('normal', 'Market', 'textAction', 'stock')
        : s.botica
          ? ''
          : act('normal', 'Other business', 'textAction', 'paper')
  return `<section class="panel counter leaf" role="dialog" aria-label="Private trade with ${escape(a.name)}" data-leaf="${mode}" aria-busy="${busy}">
 <div class="sitter"><div class="placeMark">${cut('port')}<span>${ports[s.port].name} · 1679<em>${escape(a.place)}</em></span></div>
 <div class="signature"><div class="craft">${rosette} ${escape(a.craft)}</div><h2>${a.name}</h2></div></div>
 <div class="pageTop">${rubric('Day ' + w.day)}${money(s.coins)}${act('leave', 'Leave', 'textAction', 'leave')}</div>
 <nav class="tabs" aria-label="Business with ${a.name}">${leaves.map((k, j) => tab(k, j, mode)).join('')}</nav>
 <div class="scroll" tabindex="0" aria-label="${names[leaves.indexOf(mode)]}">${content}</div>
 <div class="counterNotice" role="status">${escape(message)}</div>
 ${mode === 'talk' ? compose() : ''}
 <div class="counterFoot">${business}${act('journal', 'House book', 'textAction', 'book')}<button type="button" data-p="settings" title="Settings" aria-label="Settings" class="textAction petalSettings">${rosette}<span>Settings</span></button></div>
 </section>`
}
