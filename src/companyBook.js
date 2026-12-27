import { entries, homeOf } from './gazetteer.js'
import { hullOf } from './hulls.js'
import { goodsForSale } from './trade.js'
import { outfits, currentFit } from './hold.js'
import { actors } from './factors.js'
import { ship, cargoCut, cut } from './prints.js'
import { nearestShip } from './shipping.js'
import {
  patches,
  vessel,
  hireSurvivor,
  advanceFleet,
  accept,
  availableHere,
  captainsAt,
  day,
  validIntel,
  validLot,
  offers,
  fulfil,
  roles,
  wages,
  mate,
  animal,
  feed,
  part,
  aboard,
  localPerson,
  share,
  recruit,
  hireCaptain,
  questMate,
  targetName,
  remember,
} from './company.js'
import { orderNote } from './orders.js'
import { face } from './portraits.js'
import { sheetHead } from './parts.js'
import { people, inline, shortName } from './world.js'

const port = (i) => entries[i]?.name
const safe = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const btn = (key, text, kind = '', disabled = false) =>
  `<button type="button" data-a="co:${key}" class="${kind}" ${disabled ? 'disabled' : ''}>${text}</button>`
const place = (key) => goodsForSale[key][0]
const badge = (c) =>
  `<svg viewBox="0 0 58 42" aria-hidden="true" class="burgee"><path d="M1 1v40" stroke="currentColor" stroke-width="2"/><path fill="${patches[c.paint].dye}" d="M3 2q15-4 28 3t26 0L45 19l12 12q-14 5-26-1T3 28Z"/><g fill="#ffedc7">${Array.from({ length: 1 + (c.slot % 3) }, (_, j) => `<path transform="translate(${13 + 12 * j} ${14 + 2 * j})" d="M0 -7 5 0 0 7 -5 0Z"/>`).join('')}</g></svg>`
function relation(c) {
  return c.wreck
    ? 'Ship lost'
    : c.retired
      ? 'Signed on'
      : c.relation <= -3
        ? 'Hostile'
        : c.relation < 0
          ? 'Wary'
          : c.relation >= 3
            ? 'Trusted'
            : c.relation > 0
              ? 'Friendly'
              : 'Unacquainted'
}
const master = (c) => ({ key: 'master-' + c.id, name: c.name, port: c.home })
function ask(s, c, active, faces) {
  const age = day(s) - c.report.day
  return btn(
    'see:' + c.id,
    `${faces ? `<span class="bust">${face(master(c))}${badge(c)}</span>` : badge(c)}<span><b>${c.name}</b><small>${c.ship}${availableHere(s, c) ? (faces && relation(c) === 'Unacquainted' ? '' : ' · ' + relation(c)) : ' · ' + port(c.report.port) + ' · ' + (age ? age + 'd ago' : 'today')}</small></span>`,
    'skipper' + (active ? ' chosen' : ''),
  )
}
function words(s, j) {
  const where = port(j.to)
  if (j.source != null)
    return [
      'Find ' + inline(place(j.key)),
      'Bring one dry, paid lot back to ' +
        where +
        '. My contacts buy it in ' +
        port(j.source) +
        '. Return here to settle before you sell.',
    ]
  if (j.kind === 'guard')
    return [
      j.foe === 'raider'
        ? 'Corsair at the bar'
        : j.foe === 'patrol'
          ? 'Turn back the patrol'
          : 'A private quarrel',
      (j.foe === 'rival'
        ? s.company.captains[j.target].name + ' is bidding for my cargo. '
        : j.foe === 'patrol'
          ? 'They mean to search my hold. '
          : 'She’s taken two lighters. ') +
        'Drive off ' +
        targetName(s, j) +
        ' outside ' +
        where +
        '. Face the ship and fire (C) for 36 damage.' +
        (j.foe === 'raider'
          ? ' She fires first.'
          : ' You risk retaliation and loss of standing in ' +
            (j.foe === 'rival' ? port(s.company.captains[j.target].home) : where) +
            '.'),
    ]
  if (j.kind === 'news')
    return [
      'Word from ' + where,
      'Sell your account of ' +
        where +
        '. Reports must be at most 48 days old. I’ll use yours to plan my next run.',
    ]
  if (j.kind === 'mate') {
    const p = mate(s, s.company.captains[j.by])
    return [
      p.name + ' seeks a berth',
      'Bring ' +
        inline(place(j.key)) +
        ' from ' +
        port(homeOf(j.key)) +
        ' or news of ' +
        where +
        '. ' +
        p.name +
        ' will join as ' +
        roles[p.role][0].toLowerCase() +
        ' for ' +
        p.wage +
        ' silver per passage.',
    ]
  }
  return [
    place(j.key) + ' for ' + where,
    'Deliver one dry, paid lot from ' +
      port(homeOf(j.key)) +
      ' to my factor in ' +
      where +
      '. Settle here before selling it at market.',
  ]
}
function offerCard(s, j, signed = false) {
  const f = s.company,
    c = f.captains[j.by]
  const [title, text] = words(s, j)
  const info = validIntel(s, j),
    lot = validLot(s, j)
  const ready = s.port >= 0 && !s.skiff && !s.country
  const canHire = j.kind !== 'mate' || f.crew.length < 2
  const deadline = j.due - day(s)
  const art = j.kind === 'guard' ? ship : j.kind === 'news' ? cut('feather') : cargoCut(j.key)
  let actions = ''
  if (!signed) {
    const taken = f.jobs.some((q) => q.kind === j.kind && q.by === j.by)
    const unavailable =
      j.kind === 'guard' &&
      (s.port < 0 || s.waters?.ships?.some((b) => b.id === 'lane-1' && (b.withdrawn || !b.hp)))
    const reason = taken
      ? 'Already signed'
      : f.jobs.length >= 3
        ? 'Three jobs open'
        : !canHire
          ? 'Crew full'
          : unavailable
            ? 'Next port'
            : ''
    actions = btn('accept:' + j.id, reason || 'Accept', 'seal', !!reason)
  } else {
    if (ready && canHire && lot && (j.kind === 'mate' || (j.kind === 'freight' && s.port === j.to)))
      actions += btn('lot:' + j.id, 'Hand over lot', 'seal')
    if (ready && canHire && info && ['news', 'mate'].includes(j.kind))
      actions += btn('news:' + j.id, 'Send report', 'seal')
    const destination = j.source != null && !lot ? j.source : j.to
    if (!actions && j.kind !== 'guard' && destination !== s.port && (j.kind === 'freight' || !info))
      actions += btn('course:' + destination, 'Chart ' + port(destination), 'seal')
    if (j.kind === 'guard') actions += '<small>Follow the bearing at sea.</small>'
    actions += btn('break:' + j.id, 'Break word', 'quitWord')
  }
  return `<article class="offerSlip"><div class="offerArt">${art}</div><div><small>${signed ? c.name + ' · ' : ''}${{ mate: 'Introduction', news: 'Intelligence', guard: 'Armed assistance', freight: 'Purchase order' }[j.kind]} · ${deadline} days</small><h3>${title}</h3><p>${text}</p>${!canHire ? '<p>Make room on deck first.</p>' : ''}${info && ['news', 'mate'].includes(j.kind) ? '<strong>Report in hand · day ' + f.charts[j.to].day + (f.charts[j.to].bid ? ' · ' + place(f.charts[j.to].key) + ' at ' + f.charts[j.to].bid + ' silver' : '') + '</strong>' : ''}</div><div class="terms"><b>${j.pay ? j.pay + ' silver' : 'One berth'}</b>${actions}</div></article>`
}
function listed(s) {
  if (s.port >= 0) return s.country ? [] : captainsAt(s, s.port)
  const b = nearestShip(s, 16)
  return b?.master != null ? [s.company.captains[b.master]] : []
}
export function marketCall(s) {
  const j = s.company.jobs.find((j) => j.kind === 'freight' && j.to === s.port && validLot(s, j))
  if (j)
    return btn(
      'signed',
      'Deliver ' + place(j.key) + ' to ' + s.company.captains[j.by].name + '’s factor · ' + j.pay + ' silver',
    )
  const ready = s.company.jobs.some((q) => (q.kind === 'mate' || q.kind === 'news') && validIntel(s, q))
  return ready ? btn('signed', 'Send a report to the captain') : btn('offers', 'Captains in port')
}
function onBoard(s, p) {
  const o = orderNote(s, p)
  return `<div class="mateLine"><span><small>${roles[p.role][0]} · ${p.wage ? p.wage + ' silver' : 'No wage'}</small><h3>${p.name}</h3><p>${roles[p.role][1]}</p>${o ? '<p>Order' + (o.key ? ' · key ' + o.key + ' at sea' : '') + ' · ' + o.name + '</p>' : ''}</span>${btn('focus:' + p.key, 'Visit')}</div>`
}
// Everyone in port who could take a berth, with the action that opens them.
function seekers(s, ui) {
  const f = s.company,
    free = (p) => p && !aboard(s, p.key)
  const pets = ['parrot', 'monkey']
    .map((type) => ({ p: animal(s, s.port, type), open: 'pet:' + type }))
    .filter(({ p }) => free(p))
  const locals = Object.values(actors)
    .filter((a) => a.port === s.port && !(a.key === '8-5' && s.ship.trade.passenger))
    .map((a) => ({ p: localPerson(s, a.key), open: 'meet:' + a.key }))
    .filter(({ p }) => free(p))
  // One seaman for each berth is enough to choose from.
  const seamen = new Map()
  for (const p of ui.walkers ?? [])
    if (free(p) && !seamen.has(p.role)) seamen.set(p.role, { p, open: 'walk:' + p.key })
  return { pets, locals, seamen: [...seamen.values()], kaveri: f.kaveri && !f.settled.kaveri }
}
// The animals that sit on the rail in port, whether or not they have joined.
export const atRail = (s) =>
  s.port >= 0 && !s.skiff && !s.country ? seekers(s, {}).pets.map(({ p }) => p) : []
function roster(s, ui) {
  const f = s.company,
    crew = f.crew,
    land = s.port >= 0 && !s.skiff && !s.country
  const visitor = ui.guest,
    view = ui.tab === 'deck'
  let content = ''
  if (view) {
    const p = visitor
    if (p) {
      const aboardNow = aboard(s, p.key),
        pet = ['monkey', 'parrot'].includes(p.role)
      content = `<small>${roles[p.role][0]} · ${port(p.port)}</small><h2>${p.name}</h2><p>${roles[p.role][1]}.</p>`
      const o = orderNote(s, p)
      if (o)
        content += `<p><b>${o.name}</b>${aboardNow && o.key ? ' · key ' + o.key + ' under sail' : ''} · ${o.lasts} s, then ${o.rest} s of rest. ${o.gain}${o.cost ? ' ' + o.cost : ''}</p><p class="caption">${o.record}</p>`
      if (aboardNow) {
        content +=
          '<p>' +
          p.voyages +
          ' passages · ' +
          (p.wage ? p.wage + ' silver per leg' : 'No wage') +
          '</p><p>' +
          (p.visited
            ? 'Has been to ' + port(p.wish) + ' with you.'
            : p.wage
              ? 'Wants to see ' + port(p.wish) + '. Reach it to lower wages by one.'
              : 'Happiest in the rigging.') +
          '</p>'
        if (!pet)
          content +=
            '<p>' +
            (p.loyalty > 1 ? 'Loyal' : p.loyalty > 0 ? 'Settling in' : 'Restless') +
            ' · ' +
            p.craft +
            '</p>'
        if (!pet) content += conversation(p, 'What do you need?', ui.talking)
        if (land) content += btn('part:' + p.key, 'Leave ashore in ' + port(s.port))
      } else if (pet) {
        content += f.fed[p.key]
          ? '<p>A familiar hand. Ready to travel with you.</p>' +
            btn('feed:' + p.role, 'Invite aboard', 'seal', crew.length >= 2)
          : '<p>A visitor from the quay. Offer some fruit and see if ' +
            p.name +
            ' stays.</p>' +
            btn('feed:' + p.role, 'Share fruit · 4 food', 'seal', s.ship.food < 5)
      } else {
        const friendly = f.friends[p.key] || s.bourse?.people[p.key]?.trust > 0
        content += '<p>' + p.craft + ' · ' + p.wage + ' silver per leg</p>'
        content += friendly
          ? btn('invite:' + p.key, 'Ask to join', 'seal', crew.length >= 2)
          : '<p>Earn trust through trade or share your food.</p>' +
            btn('share:' + p.key, 'Share supper · 8 food', 'seal', s.ship.food < 12)
      }
      content += btn('crew', 'All crew')
    } else {
      content =
        '<small>' +
        outfits.hullType[currentFit(s.ship.trade, 'hullType')][0] +
        ' · W / S or tap</small><h2>On deck</h2><div class="deckSteps">' +
        btn('aft', 'Stern') +
        btn('bow', 'Forward') +
        '</div><p>' +
        s.ship.trade.lots.map((l) => place(l.key)).join(' · ') +
        (s.ship.trade.lots.length ? '' : 'Empty hold') +
        '</p><button data-a="bag">Examine cargo</button> ' +
        (land ? '<button data-a="ship">Refit the ship</button>' : '')
      content += crew.map((p) => onBoard(s, p)).join('')
    }
  } else {
    content = `<small>Two berths · ${wages(s)} silver per passage</small><h2>Ship’s company</h2>${crew.map((p) => onBoard(s, p)).join('')}`
    if (!crew.length)
      content +=
        '<p>You sail alone. Ask a friend to come aboard or find a captain offering an introduction.</p>'
    content += btn('deck', 'Walk the deck', 'seal')
    if (land) {
      if (f.rescued)
        content += btn(
          'rescue',
          'Invite ' +
            f.rescued.name +
            ' · rescued ' +
            roles[f.rescued.role][0].toLowerCase() +
            ' · ' +
            f.rescued.wage +
            ' silver',
          'seal',
          crew.length >= 2,
        )
      if (seekers(s, ui).kaveri && !aboard(s, '8-5'))
        content += btn('quest', 'Invite Kaveri · topman', 'seal', crew.length >= 2)
      const { pets, locals, seamen } = seekers(s, ui)
      content += '<h4>At the rail</h4>'
      for (const { p, open } of pets) content += btn(open, p.name + ' · ' + roles[p.role][0])
      content += '<h4>From this port</h4>'
      for (const { p, open } of locals)
        content += btn(
          open,
          p.name + ' · ' + p.craft + ' · would sign on as ' + roles[p.role][0].toLowerCase(),
        )
      if (seamen.length) content += '<h4>Seamen looking for a berth</h4>'
      for (const { p, open } of seamen) content += btn(open, p.name + ' · ' + p.craft)
    }
  }
  return '<div class="crewSheet">' + content + '</div>'
}
// The crew page in Helm. People are faces first. Choosing one opens what they
// do and what they cost. The rest waits behind "More about".
const badges = {
  pilot: 'compass',
  carpenter: 'adze',
  cook: 'bowl',
  gunner: 'gun',
  purser: 'book',
  topman: 'sail',
  parrot: 'feather',
  monkey: 'leaf',
}
const bust = (p) =>
  `<span class="bust">${face(p)}${p.role ? `<i class="rank">${cut(badges[p.role])}</i>` : ''}</span>`
const disc = (p, open, on, note = roles[p.role][0]) =>
  `<button type="button" data-a="co:${open}" class="disc" aria-pressed="${!!on}">${bust(p)}<b>${p.name}</b><small>${note}</small></button>`
const more = (label, lines) =>
  `<details class="more"><summary>${label}</summary>${lines
    .filter(Boolean)
    .map((t) => '<p>' + t + '</p>')
    .join('')}</details>`

function sailorCard(s, ui, p) {
  const f = s.company,
    here = aboard(s, p.key),
    pet = !p.wage,
    full = f.crew.length >= 2,
    land = s.port >= 0 && !s.skiff && !s.country
  const friend = pet ? f.fed[p.key] : f.friends[p.key] || s.bourse?.people[p.key]?.trust > 0
  const need = pet ? 4 : 8,
    short = s.ship.food < need + (pet ? 1 : 4)
  const mood = p.loyalty > 1 ? 'Loyal' : p.loyalty > 0 ? 'Settling in' : 'Restless'
  let act = '',
    hint = ''
  if (!here) {
    act = friend
      ? btn(pet ? 'feed:' + p.role : 'invite:' + p.key, pet ? 'Invite aboard' : 'Ask to join', 'seal', full)
      : btn(
          pet ? 'feed:' + p.role : 'share:' + p.key,
          (pet ? 'Share fruit · ' : 'Share supper · ') + need + ' food',
          'seal',
          short,
        )
    hint =
      friend && full
        ? 'Both berths are taken.'
        : !friend && short
          ? 'You have ' + Math.floor(s.ship.food) + ' food left.'
          : friend
            ? ''
            : pet
              ? p.name + ' is wary of strangers.'
              : 'Eat together first, then ask.'
  }
  const o = orderNote(s, p)
  const facts = [
    !pet && p.craft && p.craft[0].toUpperCase() + p.craft.slice(1) + ', from ' + port(p.port) + '.',
    o &&
      '<b>' +
        o.name +
        '</b>' +
        (here && o.key ? ' · key ' + o.key + ' at sea' : ', an order at sea') +
        '. ' +
        o.gain +
        (o.cost ? ' ' + o.cost : '') +
        ' Lasts ' +
        o.lasts +
        ' s, then ' +
        o.rest +
        ' s of rest.',
    here &&
      (p.voyages
        ? p.voyages + (p.voyages === 1 ? ' passage' : ' passages') + ' with you.'
        : 'No passages with you yet.'),
    here &&
      !pet &&
      (p.visited
        ? 'Has been to ' + port(p.wish) + ' with you.'
        : 'Wants to see ' + port(p.wish) + '. Take them there and the wage falls by 1.'),
  ]
  return `<article class="sailorCard">${bust(p)}<div><h2>${p.name}</h2><p class="job">${roles[p.role][0]}${here && !pet ? ' · ' + mood : ''}</p></div>
 <p class="use">${roles[p.role][1]}</p>
 <p class="cost">${p.wage ? '<b>' + p.wage + '</b> silver a passage' : 'No wage'}</p>
 ${act || hint ? `<div class="doing">${act}${hint ? '<small>' + hint + '</small>' : ''}</div>` : ''}
 ${here && !pet ? conversation(p, 'What do you need?', ui.talking) : ''}
 ${more('More about ' + p.name, facts)}
 ${here && land ? btn('part:' + p.key, 'Leave ashore in ' + port(s.port), 'quiet') : ''}</article>`
}
function muster(s, ui) {
  const f = s.company,
    land = s.port >= 0 && !s.skiff && !s.country,
    deck = ui.tab === 'deck',
    guest = deck ? ui.guest : null
  const you = { hero: s.id, kit: s.kit, name: shortName(people[s.id]) }
  const berths = [0, 1].map((i) =>
    f.crew[i]
      ? disc(f.crew[i], 'focus:' + f.crew[i].key, guest?.key === f.crew[i].key)
      : '<div class="disc free"><span class="bust"></span><b>Free berth</b></div>',
  )
  let card = ''
  if (guest) card = sailorCard(s, ui, guest)
  else if (deck)
    card = `<article class="sailorCard you"><div><h2>On deck</h2><p class="job">${outfits.hullType[currentFit(s.ship.trade, 'hullType')][0]}</p></div>
 <div class="doing">${btn('aft', 'Walk aft') + btn('bow', 'Walk forward')}<button data-a="bag">Cargo</button>${land ? '<button data-a="ship">Refit the ship</button>' : ''}</div></article>`
  const ask = (action, p, note) =>
    `<div class="caller">${bust(p)}<span><b>${p.name}</b><small>${note}</small></span>${btn(action, 'Welcome aboard', 'seal', f.crew.length >= 2)}</div>`
  let ashore = '<p class="aside">You can take on crew in port.</p>'
  if (land) {
    const { pets, locals, seamen, kaveri } = seekers(s, ui)
    const special =
      (f.rescued
        ? ask(
            'rescue',
            f.rescued,
            'Rescued at sea · ' +
              roles[f.rescued.role][0].toLowerCase() +
              ' · ' +
              f.rescued.wage +
              ' silver a passage',
          )
        : '') +
      (kaveri && !aboard(s, '8-5') ? ask('quest', localPerson(s, '8-5'), 'Wants to join · topman') : '')
    // One person for each job, the port's own people first.
    const jobs = new Set(locals.map(({ p }) => p.role))
    const spare = seamen.filter(({ p }) => !jobs.has(p.role))
    ashore = `<section>${special}<h4>In ${port(s.port)} today</h4><div class="faces">${[
      ...locals,
      ...spare,
      ...pets,
    ]
      .filter(({ p }) => !(kaveri && p.key === '8-5'))
      .map(({ p, open }) => disc(p, open, guest?.key === p.key))
      .join('')}</div></section>`
  }
  const pay = wages(s)
  return `<div class="crewSheet muster"><div class="berths">${disc(you, 'deck', deck && !guest, 'You') + berths.join('')}<p>${pay ? '<b>' + pay + '</b> silver<br>a passage' : f.crew.length ? 'No wages' : ''}</p></div>${card}${ashore}</div>`
}
function conversation(c, label, open = false) {
  return `<details class="parleyNote" ${open ? 'open' : ''}><summary>Talk to ${c.name}</summary><p>${safe(c.reply || label)}</p><form id="captainTalk"><input aria-label="Speak to ${c.name}" required maxlength="360" placeholder="Ask about the voyage…"><button class="seal">Send</button></form><small>Live speech sends your words and voyage details to OpenAI.</small></details>`
}
export function book(game, faces = false) {
  const ui = game.book,
    s = game.s,
    f = s.company,
    local = listed(s)
  let body = ''
  const crew = ['crew', 'deck'].includes(ui.tab)
  if (crew) body = (faces ? muster : roster)(s, ui)
  else if (ui.tab === 'signed') {
    body =
      '<div class="paper"><small>Up to three promises</small><h2>In your name</h2>' +
      (f.jobs.map((j) => offerCard(s, j, true)).join('') ||
        '<p>No outstanding promises. Meet a captain to take a commission.</p>') +
      '<h4>From the log</h4>' +
      f.news.map((n) => '<p>Day ' + n.day + '　' + safe(n.text) + '</p>').join('') +
      '</div>'
  } else {
    const all = ui.tab === 'list'
    const list = all ? f.captains : local
    const c = list.find((c) => c.id === ui.selected) ?? list[0]
    ui.selected = c?.id
    const nearby = c && availableHere(s, c)
    const left =
      '<aside><small>' +
      (all ? 'Thirty ships' : s.port < 0 ? 'Alongside' : 'In harbour') +
      '</small>' +
      list.map((q) => ask(s, q, q === c, faces)).join('') +
      '</aside>'
    let right =
      '<p>Meet a captain at the quay or pull alongside a moving sail to hail them.</p>' +
      btn('list', 'View all ships')
    if (c) {
      const last = c.report
      const details = nearby
        ? c.laidUp
          ? 'Seeking credit'
          : (c.loaded ? place(c.cargo) + ' × ' + c.loaded : 'Seeking ' + inline(place(c.cargo))) +
            ' · bound for ' +
            port(c.to) +
            ' · ' +
            patches[c.paint].name +
            ' sail patch'
        : c.retired
          ? 'Serving aboard your ship'
          : c.wreck
            ? 'Lost at sea'
            : 'Last seen at ' +
              port(last.port) +
              ' · day ' +
              last.day +
              (last.to != null ? ' · bound for ' + port(last.to) : '')
      const intro = `<div class="signature">${faces ? face(master(c)) : ship}<div><small>${port(c.home)} · ${c.temper}${faces && relation(c) === 'Unacquainted' ? '' : ' · ' + relation(c)}</small><h2>${c.name} <i>of the ${c.ship}</i></h2><p>${details}</p></div></div>`
      const tasks = offers(s, c)
      const profile = vessel(s, c)
      const priority = c.loss
        ? 'guard'
        : c.cash < 45
          ? 'news'
          : c.temper === 'sharp'
            ? 'news'
            : c.temper === 'daring'
              ? 'guard'
              : c.temper === 'patient'
                ? 'mate'
                : 'freight'
      const first = tasks.find((q) => q.kind === priority)
      if (first) tasks.unshift(...tasks.splice(tasks.indexOf(first), 1))
      right =
        intro +
        (c.history.length
          ? '<p class="lastDeed">Day ' + c.history[0].day + ' · ' + safe(c.history[0].what) + '</p>'
          : '')
      if (nearby) {
        right +=
          '<p class="rigNote">' +
          profile.kind +
          ' · ' +
          profile.crew +
          ' aboard · ' +
          (c.loss
            ? 'Lost last cargo'
            : c.laidUp
              ? 'Awaiting a loan'
              : c.trip
                ? c.trip + ' passages'
                : 'First voyage') +
          '</p>'
        right += conversation(c, 'What shall we discuss?', ui.talking)
        if (c.relation >= 3 && s.port >= 0)
          right += btn(
            'captain:' + c.id,
            'Invite as pilot · leave the ship to the mate',
            'seal',
            f.crew.length >= 2 || f.jobs.some((j) => j.by === c.id || j.target === c.id),
          )
        right +=
          tasks
            .filter((j) => s.port >= 0 || j.kind !== 'guard')
            .map((j) => offerCard(s, j))
            .join('') ||
          (c.relation <= -3
            ? '<p>No terms until we settle our quarrel at sea.</p>'
            : '<p>No further orders on this leg.</p>')
      } else {
        right +=
          '<p>A master’s plans can change before word reaches you. Fresh sightings arrive with other ships.</p>'
        if (!c.wreck && !c.retired && last.port !== s.port)
          right += btn('course:' + last.port, 'Chart ' + port(last.port))
        right += c.history
          .slice(1)
          .map((n) => '<p>Day ' + n.day + ' · ' + safe(n.what) + '</p>')
          .join('')
      }
    }
    body = '<div class="letters">' + left + '<div class="paper">' + right + '</div></div>'
  }
  return `<section role="dialog" aria-label="Ship’s company" class="panel companyBook ${crew ? 'withDeck' : ''}">${sheetHead(crew ? 'Your crew' : 'Captains', `${s.port < 0 ? 'At sea' : port(s.port)} · Day ${day(s)}`, s.coins)}
 <nav>${[
   ['offers', 'Offers'],
   ['signed', 'Signed ' + f.jobs.length],
   ['crew', 'Crew ' + f.crew.length + '/2'],
   ['list', 'Fleet'],
 ]
   .map(([k, v]) => btn(k, v, ui.tab === k || (crew && k === 'crew') ? 'active' : ''))
   .join('')}</nav>
 ${ui.notice ? '<div role="status" class="logFlash">' + safe(ui.notice) + '</div>' : ''}${body}</section>`
}

export function bookAction(g, action, walkers) {
  const s = g.s,
    f = s.company
  if (!f || s.room || s.skiff || g.fight || s.life.wreck || s.life.over || s.ship.trade.crossing) return false
  advanceFleet(s)
  const ui = (g.book ??= { tab: 'offers', walkers })
  const [op, id] = action.split(':')
  const c = f.captains[Number(id)]
  const focus = (p) => {
    if (!p) return false
    ui.guest = p
    ui.tab = 'deck'
    return true
  }
  ui.notice = ''
  ui.talking = false
  let ok = true,
    changed = false
  if (['offers', 'crew', 'deck', 'list', 'signed'].includes(op)) {
    ui.tab = op
    ui.guest = null
  } else if (op === 'see') ui.selected = c.id
  else if (op === 'hail') {
    ui.selected = Number(id)
    ui.tab = 'offers'
  } else if (op === 'focus') ok = focus(f.crew.find((p) => p.key === id))
  else if (op === 'pet') ok = focus(animal(s, s.port, id))
  else if (op === 'meet') ok = focus(localPerson(s, id))
  else if (op === 'walk') ok = focus(ui.walkers?.find((p) => p.key === id))
  else if (op === 'bow' || op === 'aft') {
    g.onDeck.goal = hullOf(s).walk[op === 'bow' ? 1 : 0]
    return true
  } else {
    changed = true
    if (op === 'accept') {
      ok = accept(s, id)
      if (ok) {
        ui.tab = 'signed'
        g.nextPort = s.destination
      }
    } else if (['break', 'lot', 'news'].includes(op)) {
      ok = fulfil(s, id, op)
    } else if (op === 'captain') ok = hireCaptain(s, c.id)
    else if (op === 'invite') ok = recruit(s, id, ui.walkers)
    else if (op === 'share') {
      ok = share(s, id, ui.walkers)
    } else if (op === 'part') {
      ok = part(s, id)
      if (ok) {
        ui.tab = 'crew'
        ui.guest = null
      }
    } else if (op === 'quest') ok = questMate(s)
    else if (op === 'rescue') ok = hireSurvivor(s)
    else if (op === 'feed') {
      ok = feed(s, id)
      if (ok && !aboard(s, ui.guest.key)) ui.notice = ui.guest.name + ' takes the fruit and edges closer.'
    } else ok = false
    if (ok && !ui.notice) ui.notice = f.news[0]?.text ?? 'Entered in the log'
    if (
      ok &&
      (['quest', 'rescue', 'captain', 'invite'].includes(op) || (op === 'feed' && aboard(s, ui.guest.key)))
    )
      focus(f.crew.at(-1))
  }
  if (!ok)
    ui.notice =
      f.crew.length >= 2
        ? 'Both berths are taken. Visit a crewmate in port to part ways.'
        : 'Terms have changed. Check your cargo and position.'
  if (['crew', 'deck'].includes(ui.tab) && !s.country) {
    g.onDeck ??= { z: hullOf(s).walk[0], face: 0, stride: 0 }
    g.onDeck.guest = ui.guest
  } else g.onDeck = null
  return changed ? 'save' : true
}

export function sailorCall(s, id) {
  const a = localPerson(s, id)
  if (!a) return ''
  const f = s.company
  const here = aboard(s, id)
  const trust = f.friends[id] || s.bourse.people[id].trust >= 1
  return `<div class="crewInvite"><span>${here ? a.name + ' is aboard as your ' + roles[a.role][0].toLowerCase() : a.name + ' would sign on as your ' + roles[a.role][0].toLowerCase() + ' · ' + a.wage + ' silver a passage'}<small>${roles[a.role][1]}</small></span>${here ? '' : '<button data-p="' + (trust ? 'sign' : 'meal') + '" ' + (f.crew.length >= 2 || (!trust && s.ship.food < 12) ? 'disabled' : '') + '>' + (f.crew.length >= 2 ? 'Crew full' : trust ? 'Ask to join' : 'Share supper · 8 food') + '</button>'}</div>`
}

export async function captainTalk(g, form, save, redraw) {
  const ui = g.book,
    s = g.s,
    crew = ui.tab === 'deck',
    c = crew ? ui.guest : s.company.captains[ui.selected]
  if (!c || !(crew ? aboard(s, c.key) : availableHere(s, c)) || form.querySelector('button').disabled) return
  const line = form.querySelector('input').value.trim()
  if (!line) return
  const tasks = crew
    ? []
    : offers(s, c).filter(
        (j) =>
          (j.kind !== 'guard' || s.port >= 0) &&
          !s.company.jobs.some((q) => q.kind === j.kind && q.by === c.id),
      )
  const situation = crew
    ? {
        person: c.name,
        home: c.port,
        day: day(s),
        role: roles[c.role][0],
        job: 'shipmate',
        wage: c.wage,
        dream: port(c.wish),
        passages: c.voyages,
        memory: c.memory,
        history: s.company.news.slice(0, 4),
        available: [],
        port: port(s.port) || 'at sea',
      }
    : {
        master: c.id,
        home: c.home,
        day: day(s),
        person: c.name,
        vessel: c.ship,
        temper: c.temper,
        port: port(c.port) || 'at sea',
        destination: port(c.to),
        openToBargain: c.quoteLeg !== s.ship.trade.legs,
        cargo: c.loaded ? place(c.cargo) + ' × ' + c.loaded : 'Seeking ' + place(c.cargo),
        history: c.history,
        memory: c.memory,
        standing: c.relation,
        crew: s.company.crew.map((p) => p.name),
        available: tasks.map((j) => ({ kind: j.kind, request: words(s, j).join(' · '), pay: j.pay })),
        promises: s.company.jobs.filter((j) => j.by === c.id).map((j) => words(s, j)[0]),
      }
  const button = form.querySelector('button')
  button.disabled = true
  button.textContent = '…'
  try {
    const code = form.parentElement.querySelector('[type=password]')?.value
    const res = await fetch('/api/parley', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(code ? { 'x-play-code': code } : {}) },
      body: JSON.stringify({ captain: situation, line }),
    })
    if (!form.isConnected) return
    if (res.status === 401 && !form.parentElement.querySelector('[type=password]'))
      form.insertAdjacentHTML(
        'afterend',
        '<input form="captainTalk" type="password" aria-label="Play code" placeholder="Play code">',
      )
    if (!res.ok)
      throw Error(
        res.status === 401
          ? 'Enter your play code for live speech.'
          : 'Speech is offline. The posted terms still stand.',
      )
    const { turn } = await res.json()
    if (!form.isConnected || !turn?.speech || g.book !== ui || g.s !== s) throw Error()
    c.reply = turn.speech
    c.memory = turn.memory
    if (
      !crew &&
      turn.raise > 0 &&
      turn.raise <= 3 &&
      c.quoteLeg !== s.ship.trade.legs &&
      tasks.some((q) => q.kind === 'freight')
    ) {
      c.quoteLeg = s.ship.trade.legs
      c.quote = Math.max(0, c.relation) * 2 + turn.raise
    }
    if (!crew && turn.trust && c.spoke !== day(s)) {
      c.spoke = day(s)
      remember(s, c, turn.trust, turn.trust > 0 ? 'We found common ground' : 'I doubt your account')
    }
    if (crew && turn.trust && c.spoke !== day(s)) {
      c.loyalty = Math.max(-3, Math.min(6, c.loyalty + turn.trust))
      c.spoke = day(s)
    }
    ui.talking = true
    save()
    redraw()
  } catch (e) {
    if (form.isConnected)
      form.previousElementSibling.textContent = e.message?.startsWith('Enter')
        ? e.message
        : 'Speech unavailable. The posted terms still stand.'
  } finally {
    button.disabled = false
    button.textContent = 'Send'
  }
}
