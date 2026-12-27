// The traveler's own page: their figure and what it wears, the skills they can
// learn, and the things they carry. Skills are drawn as five constellations.
import { toolLine } from './tools.js'
import { choose, count, fill, items, pouchOf, refill } from './pouch.js'
import { people, clamp } from './world.js'
import { goods as wardrobe, nameOf, slots, unlocked, equip } from './kit.js'
import { exchange, inventory } from './exchange.js'
import { titleOf } from './factors.js'
import { state } from './lots.js'
import { pieceCut } from './pieceArt.js'
import { asset } from './assets.js'
import { ship, tokenCut } from './prints.js'
import { entries } from './gazetteer.js'
import { merchantOf, officerOf } from './cast.js'
import {
  acceptTie,
  affiliation,
  canSupply,
  contact,
  introduced,
  introductionPorts,
  localPatron,
  patrons,
  prospects,
  status,
} from './affiliations.js'
import { occupied, capacityOf } from './hold.js'
import { sign } from './windArt.js'
import { sheetHead } from './parts.js'
import {
  ability,
  barred,
  benefit,
  branches,
  branchOf,
  has,
  learn,
  MOST,
  progress,
  skills,
  TOP,
  unspent,
} from './skills.js'
const { sin, cos, PI, hypot, round, min } = Math
const order = Object.keys(branches)
export const button = (a, label, cls = '', more = '') =>
  `<button type="button" data-a="${a}" class="${cls}" ${more}>${label}</button>`

// Each star's distance from the middle and how far it stands to one side, on a
// plate of radius 300. The shapes follow the constellations they are named for.
const shapes = {
  sailing: [
    [96, -3],
    [152, -57],
    [150, 53],
    [206, -1],
  ],
  trading: [
    [96, -10],
    [154, -61],
    [151, 52],
    [206, -3],
  ],
  knowledge: [
    [96, 0],
    [148, -58],
    [149, 58],
    [201, 0],
  ],
  agility: [
    [96, 0],
    [149, -58],
    [148, 58],
    [201, 0],
  ],
  fighting: [
    [96, -9],
    [151, -63],
    [150, 47],
    [206, -7],
  ],
}
// The names stand clear of the outermost star of each.
const plaques = {
  sailing: [0, -245],
  trading: [200, -124],
  knowledge: [146, 208],
  agility: [-146, 208],
  fighting: [-200, -124],
}
const spot = (b, [out, side]) => {
  const a = (order.indexOf(b) * 2 * PI) / order.length
  return [sin(a) * out + cos(a) * side, -cos(a) * out + sin(a) * side]
}
const at = ([x, y]) => `left:${(50 + x / 6).toFixed(2)}%;top:${(50 + y / 6).toFixed(2)}%`
const starAt = (key) => {
  const b = branchOf(key)
  return spot(b, shapes[b][branches[b].skills.indexOf(key)])
}
const links = (b) => {
  const [root, l, r, last] = branches[b].skills
  return [
    [root, l],
    [root, r],
    [l, last],
    [r, last],
  ]
}
const glint =
  '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path class="rays" d="M0-19 2.6-2.6 19 0 2.6 2.6 0 19-2.6 2.6-19 0-2.6-2.6Z"/><path class="cross" d="M0-10 1.8-1.8 10 0 1.8 1.8 0 10-1.8 1.8-10 0-1.8-1.8Z" transform="rotate(45)"/><circle r="4.4"/></svg>'

// The engraved plate behind the stars.
const plate = (() => {
  const ticks = Array.from({ length: 120 }, (_, i) => {
    const a = (i * PI) / 60,
      r = i % 24 === 12 ? 268 : i % 2 ? 283 : 278
    return `M${(sin(a) * 290).toFixed(1)} ${(-cos(a) * 290).toFixed(1)}L${(sin(a) * r).toFixed(1)} ${(-cos(a) * r).toFixed(1)}`
  }).join('')
  let n = 7
  const roll = () => (n = (n * 16807) % 2147483647) / 2147483647
  const dust = Array.from({ length: 95 }, () => {
    const a = roll() * 2 * PI,
      r = 84 + 178 * Math.sqrt(roll())
    return `<circle cx="${(sin(a) * r).toFixed(1)}" cy="${(cos(a) * r).toFixed(1)}" r="${(0.5 + roll() * 1.1).toFixed(1)}" style="--d:${(-roll() * 7).toFixed(1)}s"/>`
  }).join('')
  const spokes = order
    .map((_, i) => {
      const a = ((i + 0.5) * 2 * PI) / order.length
      return `M${(sin(a) * 84).toFixed(1)} ${(-cos(a) * 84).toFixed(1)}L${(sin(a) * 262).toFixed(1)} ${(-cos(a) * 262).toFixed(1)}`
    })
    .join('')
  return `<circle class="ground" r="296"/><g class="dust">${dust}</g><path class="ticks" d="${ticks}"/><path class="spokes" d="${spokes}"/><circle class="rim" r="296"/><circle class="rim thin" r="272"/><circle class="orbit" r="128"/><circle class="orbit" r="184"/>`
})()

function sky(s, fit) {
  const { level: l, into, need } = progress(s)
  const lines = order
    .flatMap((b) =>
      links(b).map(([from, to]) => {
        const [x1, y1] = starAt(from),
          [x2, y2] = starAt(to)
        const lit = has(s, from) && has(s, to),
          fresh = lit && [from, to].includes(fit.fresh)
        // A fresh line is drawn toward the star that was just learned.
        const d = fit.fresh === from ? [x2, y2, x1, y1] : [x1, y1, x2, y2]
        return `<path pathLength="1" class="${lit ? 'lit' : has(s, from) && !barred(s, to) ? 'near' : ''} ${fresh ? 'fresh' : ''}" d="M${d[0].toFixed(1)} ${d[1].toFixed(1)}L${d[2].toFixed(1)} ${d[3].toFixed(1)}"/>`
      }),
    )
    .join('')
  const stars = Object.keys(skills)
    .map((key) => {
      const [name] = skills[key],
        why = barred(s, key)
      const kind = has(s, key) ? 'known' : why ? 'shut' : 'open'
      return button(
        'star-' + key,
        glint,
        `skyStar ${kind} ${fit.pick === key ? 'on' : ''} ${fit.fresh === key ? 'fresh' : ''}`,
        `style="${at(starAt(key))}" data-star="${key}" aria-label="${name}. ${why ?? 'You can learn this now'}"`,
      )
    })
    .join('')
  const names = order
    .map((b) => {
      const n = ability(s, b)
      return button(
        'star-' + b,
        `<span>${branches[b].name}</span><b>${n}</b>`,
        `skyName ${fit.pick === b ? 'on' : ''} ${fit.fresh && branchOf(fit.fresh) === b ? 'fresh' : ''}`,
        `style="${at(plaques[b])}" data-star="${b}" aria-label="${branches[b].name} ${n}. ${benefit(n, b)}"`,
      )
    })
    .join('')
  return `<div class="sky"><svg class="skyPlate" viewBox="-300 -300 600 600" fill="none" aria-hidden="true">${plate}<g class="lines">${lines}</g><circle class="need" r="70" pathLength="100"/><circle class="got" r="70" pathLength="100" stroke-dasharray="${round((100 * into) / need)} 100" transform="rotate(-90)"/></svg>${names}${stars}${button(
    'star-level',
    `<small>Level</small><b>${l}</b>`,
    `skyLevel ${fit.pick === 'level' ? 'on' : ''}`,
    'data-star="level"',
  )}</div>`
}

function card(s, key, fit) {
  if (branches[key]) {
    const n = ability(s, key)
    const pips = Array.from({ length: MOST }, (_, i) => `<i class="${i < n ? 'full' : ''}"></i>`).join('')
    return `<div class="skyText"><small>${branches[key].sign}</small><h3>${branches[key].name}</h3><p>${benefit(n, key)}.</p></div><div class="pips" aria-label="${n} of ${MOST}">${pips}</div>`
  }
  if (!skills[key]) {
    const { level: l, into, need } = progress(s)
    return `<div class="skyText"><small>${l === TOP ? 'Top level' : `${into} of ${need} experience`}</small><h3>Level ${l}</h3><p>Trade, sail, explore, fight and test goods to gain experience. Each level lets you learn one skill.</p></div>`
  }
  const b = branchOf(key),
    n = ability(s, b),
    why = barred(s, key),
    [name, does] = skills[key]
  const rise = has(s, key)
    ? ''
    : `<span class="rise">${branches[b].name} ${n} → <b>${n + 1}</b> · ${benefit(n + 1, b)}</span>`
  return `<div class="skyText"><small>${branches[b].name}</small><h3>${name}</h3><p>${does}</p>${rise}</div>${
    has(s, key)
      ? `<span class="skyWhy known">${fit.fresh === key ? 'Just learned' : 'Learned'}</span>`
      : why
        ? `<span class="skyWhy">${why}</span>`
        : button('learn', 'Learn', 'main')
  }`
}

const cloths = {
  wrap: 'madder',
  pilot: 'linen',
  broker: 'ajrak',
  straw: 'cane',
  soft: 'linen',
  scarf: 'ajrak',
  runner: 'linen',
  lamp: 'cane',
}
const swatch = (id) =>
  `<i class="chip ${id}" ${cloths[id] ? `style="--swatch:url('${asset(cloths[id] + '.webp')}')"` : ''}></i>`

function clothes(s, fit) {
  return `<div class="closet">${Object.entries(slots)
    .map(([slot, title]) => {
      const list = Object.entries(wardrobe)
        .filter(([, v]) => v[0] === slot)
        .map(([id, [, , does, price, gate]]) => {
          const worn = s.kit[slot] === id,
            mine = unlocked(s, id),
            tried = !worn && fit.selected === id
          const note = worn ? 'Worn' : mine ? '' : price ? price + ' silver' : gate
          const short = price - s.coins
          return `<div class="garment ${worn ? 'worn' : ''} ${tried ? 'tried' : ''} ${mine || price ? '' : 'locked'}">${button(
            'try-' + id,
            `${swatch(id)}<span><b>${nameOf(s, id)}</b><small>${does}</small></span><em>${note}</em>`,
            '',
            `aria-pressed="${worn}"`,
          )}${tried && !mine && price ? button('buy', short > 0 ? `${short} silver short` : 'Buy and wear', 'main', short > 0 ? 'disabled' : '') : ''}</div>`
        })
        .join('')
      return `<section data-slot="${slot}"><h3>${title}</h3>${list}</section>`
    })
    .join('')}</div>`
}

// Small line drawings, each on a square of forty.
const marks = {
  dates:
    'M14 13c5-2 9 3 9 9s-4 10-8 9-7-6-6-11 2-6 5-7ZM26 9c4 0 6 5 5 10s-5 8-8 7M14 13c0-4 3-7 7-8M26 9c-1-2-3-4-5-4',
  betel:
    'M20 5c9 5 13 13 11 20-2 6-7 9-11 10-4-1-9-4-11-10C7 18 11 10 20 5ZM20 9v22M20 17l-6-3M20 17l6-3M20 25l-7-3M20 25l7-3',
  opium:
    'M20 14c7 0 11 5 11 10s-5 9-11 9-11-4-11-9 4-10 11-10ZM11 19c5 3 13 3 18 0M20 14V8M15 8h10M16 5l4 3 4-3',
  pepper:
    'M11 17c-4 8-2 17 9 17s13-9 9-17M11 17h18M13 17c0-6 3-9 7-9s7 3 7 9M15 23h.1M21 21h.1M26 25h.1M18 28h.1M24 30h.1M13 28h.1',
  silver:
    'M8 26a9 4 0 1 0 18 0a9 4 0 1 0-18 0M8 26v4c0 5 18 5 18 0v-4M14 15a9 4 0 1 0 18 0a9 4 0 1 0-18 0M14 15v4c0 1 1 2 3 3M32 15v4c0 2-2 3-5 4',
  pot: 'M12 19c-6 6-3 16 8 16s14-10 8-16M14 15h12v4H14ZM20 15c0-4 2-6 5-7M27 6l1-3M29 9l3 0M24 4l-2-2',
}
const pouchMark = (k) =>
  `<svg class="toolMark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[k]}"/></svg>`
// One thing ready for a fight. Choosing it and filling it are both done here.
function pouch(s) {
  const { kind } = pouchOf(s)
  const rows = Object.entries(items)
    .map(([k, it]) => {
      const on = k === kind,
        n = count(s, k),
        r = refill(s, k)
      const full = it.many ? `${n} of ${it.many}` : n === 1 ? '1 throw' : `${n} throws`
      const more = !r
        ? ''
        : r.why
          ? `<span class="refill">${r.why}</span>`
          : button(
              'fill-' + k,
              r.cost ? `Fill · ${r.cost} silver` : 'Fill from your cargo',
              'refill',
              `aria-label="Fill the pouch with ${it.name.toLowerCase()}"`,
            )
      return `<div class="garment pouched ${on ? 'worn' : ''}">${button(
        'pouch-' + k,
        `${pouchMark(k)}<span><b>${it.name}</b><small>${it.how}. ${it.does}</small></span><em>${on ? 'Ready · ' : ''}${full}</em>`,
        '',
        `aria-pressed="${on}"`,
      )}${more}</div>`
    })
    .join('')
  return `<section class="pouch"><h3>In your pouch</h3><p>One of these is ready in a fight. Use it with C, with LT on a controller, or with its own button on a phone.</p>${rows}</section>`
}

function carried(s) {
  // A piece opens on the Cargo page, where it can be turned over and tried.
  const line = (art, name, about, a) => {
    const inside = `<span class="thingArt">${art}</span><span><b>${name}</b><small>${about}</small></span>`
    return a ? button(a, inside + '<i class="go"></i>', 'thing') : `<div class="thing">${inside}</div>`
  }
  const w = s.bourse ? exchange(s) : null
  const rare = w
    ? Object.entries(inventory(s, 'you')).map(([t, n]) => {
        const lot = w.stones[t],
          art = lot ? pieceCut(lot) : tokenCut(t)
        const about = lot ? state(lot) : n > 1 ? n + ' of them' : ''
        return line(art, titleOf(t, w), about.charAt(0).toUpperCase() + about.slice(1), 'rare-' + t)
      })
    : []
  const shot = s.life?.ammo ?? 0
  return `<div class="satchel"><div class="thing inHand">${toolLine(s.id, s)}</div>${pouch(s)}${rare.join('')}${
    shot ? line('<i class="shot"></i>', shot + ' shot', 'For the swivel gun') : ''
  }${line(sign('bag'), 'Cargo aboard', `${occupied(s)} of ${capacityOf(s.ship.trade)} spaces filled`, 'bag')}</div>`
}

const portNames = (ports) => ports.map((i) => entries[i].name).join(' · ')
function correspondents(s) {
  const refs = Object.entries(s.ship.trade.references ?? {}).sort((a, b) => b[1].day - a[1].day)
  if (!refs.length) return ''
  return (
    '<details class="more"><summary>Merchants you’ve served · ' +
    refs.length +
    '</summary>' +
    refs
      .map(
        ([i, r]) =>
          '<p><b>' +
          merchantOf(+i).name +
          ' · ' +
          entries[i].name +
          '</b><br>Delivery with ' +
          merchantOf(r.by).name +
          ' in ' +
          entries[r.by].name +
          ' · day ' +
          (r.day + 1) +
          '</p>',
      )
      .join('') +
    '</details>'
  )
}
function ties(s, fit) {
  const a = affiliation(s),
    current = patrons[a.id],
    i = s.port,
    local = localPatron(i)
  const { actions = [], reason } = prospects(s)
  const pending = actions.find((o) => o.key === fit.contract)
  const obligation =
    'A sponsored parcel takes one cargo space. Your patron pays the passage fee. Deliver it before taking a new commission.'
  const info = a.service
    ? obligation
    : current
      ? 'Your contact can arrange a shared cargo. You owe no service.'
      : 'You sail on your own account. A local introduction can open a partnership.'
  const ports = current ? portNames(introductionPorts(s)) : ''
  const salutation = current ? contact(s) : people[s.id].role + ' · ' + people[s.id].origin
  let html = `<div class="patrons" data-slot="ties"><section class="tieHead">${ship}<div>
    <small>${current ? status(a) : 'Private merchant'}</small>
    <h3>${current?.name ?? status(a)}</h3>
    <p>${salutation}</p></div></section>
    <p>${info}</p>${ports ? `<b>${a.service ? 'Routes to or from ' : 'Introduction in '}${ports}</b>` : ''}`
  if (fit.signed) html += `<p role="status" class="tieNews">${fit.signed}</p>`
  if (s.id === 1 || s.id === 8) html += `<p>${people[s.id].story} You can go halves there.</p>`
  if (s.id === 0 && !s.mannarSupplied)
    html += `<section><strong>Hendrik’s offer · Mannar</strong><p>The Dutch Company chief will refill your food and water once.</p>${
      canSupply(s) ? button('tie-stores', 'Take provisions', 'main') : ''
    }</section>`
  if (local) {
    html += `<section><strong>${i === 4 ? 'Fort Jesus' : entries[i].name} · ${local.name}</strong>`
    if (introduced(s, i))
      html += `<p>${merchantOf(i).name} knows of you. Ask about going halves at the market.</p>`
    if (reason) html += `<p>${reason}</p>`
    if (s.id === 4 && a.id === 'eic')
      html += `<p>${
        actions.some((o) => o.key === 'siam')
          ? 'Burnaby’s letter offers you a place with Kosa Lek in the service of Siam.'
          : 'Deliver freight to Madras or Melaka for a letter from Burnaby about Siamese service.'
      }</p>`
    if (pending) {
      const p = patrons[pending.next.id]
      html += `<div class="tieSign" data-slot="sign"><b>${p?.name ?? 'Sail independently'}</b><p>${
        !p
          ? (a.id === 'ethiopia' ? 'You must give up the imperial seal for the rest of this voyage. ' : '') +
            'You lose this patron’s backing and introductions. Your earned standing stays.'
          : pending.next.service
            ? (pending.key === 'siam' ? 'This ends your English Company tie. ' : '') + obligation
            : officerOf(i).name + ' will vouch for you in ' + entries[i].name + '. You owe no service.'
      }</p>${p && pending.next.service ? `<p>Routes to or from ${portNames(p.ports)}</p>` : ''}
        <div class="flex">${button('sign-' + pending.key, 'Confirm', 'main')}${button('tie-cancel', 'Cancel')}</div></div>`
    } else if (actions.length) {
      html += `<div class="flex">${actions.map((o) => button('tie-' + o.key, o.label, o.key === 'leave' ? '' : 'main')).join('')}</div>`
    }
    html += '</section>'
  } else html += `<section><p>${reason}</p></section>`
  return (
    html +
    correspondents(s) +
    `<details class="more"><summary>Port authorities</summary>
    ${Object.values(patrons)
      .filter((p) => !p.abroad)
      .map((p) => `<p><b>${p.name}</b><br>${portNames(p.ports)}</p>`)
      .join('')}
    <p>At Mombasa the Portuguese garrison and the Swahili households have separate interests.</p></details></div>`
  )
}

export function openCharacter(s) {
  const ready = Object.keys(skills).find((k) => !barred(s, k))
  return {
    tab: 'skills',
    pick: ready ?? 'level',
    selected: s.kit.coat,
    turn: -0.27,
    spin: 0,
    detail: false,
  }
}
export function characterPage(s, fit) {
  const who = people[s.id],
    free = unspent(s)
  fit.outfit = { ...s.kit, [wardrobe[fit.selected][0]]: fit.selected }
  const doll = Object.entries(slots)
    .map(([slot, title]) => {
      const id = s.kit[slot]
      return button(
        'slot-' + slot,
        `${swatch(id)}<span><small>${title}</small><b>${nameOf(s, id)}</b></span>`,
        'slot',
        `data-slot="${slot}" aria-label="${title}: ${nameOf(s, id)}"`,
      )
    })
    .join('')
  const tabs = [
    ['skills', 'Skills' + (free > 0 ? `<i class="free">${free}</i>` : '')],
    ['clothes', 'Clothes'],
    ['carried', 'Carried'],
    ['ties', 'Ties'],
  ]
    .map(([k, label]) =>
      button('tab-' + k, label, fit.tab === k ? 'selected' : '', `aria-pressed="${fit.tab === k}"`),
    )
    .join('')
  const body =
    fit.tab === 'ties'
      ? ties(s, fit)
      : fit.tab === 'clothes'
        ? clothes(s, fit)
        : fit.tab === 'carried'
          ? carried(s)
          : `<div class="heavens"><div class="skyRoom">${sky(s, fit)}</div><div class="skyCard" aria-live="polite">${card(s, fit.pick, fit)}</div></div>`
  return `<section class="panel charPage" tabindex="-1" role="dialog" aria-label="${who.name}" data-tab="${fit.tab}">
 <div class="doll">${doll}<div class="dollTurn">${button('left', '‹', '', 'aria-label="Turn left"')}<span>Drag to turn</span>${button('right', '›', '', 'aria-label="Turn right"')}</div></div>
 <div class="charSheet">${sheetHead(who.name, `${who.role} · ${who.origin.replace(/\s+/g, ' ')}`, s.coins)}
 <nav class="charTabs">${tabs}</nav><div class="charBody">${body}</div></div></section>`
}

// Pointing at a star reads it out. Choosing one holds it there.
export function connectCharacter(root, s, fit) {
  const text = root.querySelector('.skyCard')
  if (text) {
    const read = (e) => {
      const key = e.target.closest?.('[data-star]')?.dataset.star
      if (!key) return
      if (e.type === 'focusin') fit.pick = key
      if (key !== text.dataset.at) text.innerHTML = card(s, (text.dataset.at = key), fit)
    }
    const back = () => {
      if (text.dataset.at === fit.pick) return
      text.dataset.at = fit.pick
      text.innerHTML = card(s, fit.pick, fit)
    }
    const heavens = root.querySelector('.sky')
    text.dataset.at = fit.pick
    heavens.addEventListener('pointerover', read)
    heavens.addEventListener('focusin', read)
    heavens.addEventListener('pointerleave', back)
  }
  turntable(root.querySelector('.doll'), fit)
}
// Dragging turns what is shown, and a push keeps it turning for a moment.
export function turntable(doll, fit) {
  let held = null
  doll.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return
    held = { x: e.clientX, at: e.timeStamp }
    fit.want = null
    fit.spin = 0
    doll.setPointerCapture(e.pointerId)
  })
  doll.addEventListener('pointermove', (e) => {
    if (!held) return
    const dx = (e.clientX - held.x) * 0.0105,
      dt = Math.max(1, e.timeStamp - held.at)
    fit.turn += dx
    fit.spin = clamp(fit.spin * 0.6 + ((dx * 1000) / dt) * 0.4, -7, 7)
    held = { x: e.clientX, at: e.timeStamp }
  })
  const drop = (e) => {
    if (held && e.timeStamp - held.at > 90) fit.spin = 0
    held = null
  }
  doll.addEventListener('pointerup', drop)
  doll.addEventListener('pointercancel', drop)
}
export function turnBy(fit, dt) {
  if (fit.want == null) {
    fit.turn += fit.spin * dt
    fit.spin *= Math.exp(-3.2 * dt)
  } else fit.turn += (fit.want - fit.turn) * (1 - Math.exp(-7 * dt))
}
// Arrow keys go from star to star once one has the focus.
export function characterKey(root, k) {
  const here = document.activeElement
  if (!here?.dataset.star || !root.contains(here)) return false
  const [dx, dy] = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]
  const mid = (el) => {
    const r = el.getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  }
  const [x, y] = mid(here)
  let best = null,
    least = Infinity
  for (const el of root.querySelectorAll('[data-star]')) {
    const [u, v] = mid(el),
      along = (u - x) * dx + (v - y) * dy
    if (el === here || along < 4) continue
    const far = hypot(u - x, v - y) + 1.6 * Math.abs((u - x) * dy + (v - y) * dx)
    if (far < least) [best, least] = [el, far]
  }
  best?.focus()
  return true
}

// Returns the sound to play and whether to save, or null for someone else's button.
export function characterAct(s, fit, a) {
  const [verb, ...rest] = a.split('-'),
    key = rest.join('-')
  fit.fresh = null
  const face = (slot) => {
    fit.want = slot === 'item' && fit.selected !== 'lamp' ? PI + 0.57 : -0.29
    fit.spin = 0
    fit.detail = slot === 'head'
  }
  if (a === 'left' || a === 'right') {
    fit.want = (fit.want ?? fit.turn) + (a === 'left' ? -0.8 : 0.8)
    return { still: true }
  }
  if (verb === 'tab') {
    fit.contract = fit.signed = null
    fit.tab = key
    fit.detail = false
    return { sound: 'click' }
  }
  if (fit.tab === 'ties' && (verb === 'tie' || verb === 'sign')) {
    fit.signed = null
    if (verb === 'tie' && key !== 'stores') {
      fit.contract = key === 'cancel' ? null : key
      return {
        sound: 'paper',
        focus: fit.contract ? 'sign-' + key : 'tab-ties',
        scroll: fit.contract ? 'sign' : 'ties',
      }
    }
    const confirm = key === 'stores' || key === fit.contract
    fit.contract = null
    if (!confirm || !acceptTie(s, key)) return {}
    fit.signed =
      key === 'stores'
        ? 'Food and water replenished.'
        : key === 'leave'
          ? 'Released from your obligations.'
          : 'Your letter has been signed.'
    return { sound: 'paper', save: true, focus: 'tab-ties', scroll: 'ties' }
  }
  if (verb === 'star') {
    fit.pick = key
    return { sound: 'notch', focus: skills[key] && !barred(s, key) ? 'learn' : a }
  }
  if (a === 'learn') {
    if (!learn(s, fit.pick)) return {}
    fit.fresh = fit.pick
    fit.act = { name: 'cheer', long: 1.7 }
    fit.want = -0.12
    fit.detail = false
    return { sound: 'star', save: true, focus: 'star-' + fit.pick }
  }
  if (verb === 'slot') {
    fit.tab = 'clothes'
    fit.selected = s.kit[key]
    face(key)
    return { sound: 'cloth', scroll: key }
  }
  if (verb === 'pouch') return choose(s, key) ? { sound: 'click', save: true, focus: a } : {}
  if (verb === 'fill') {
    const paid = refill(s, key)?.cost
    if (!fill(s, key)) return {}
    choose(s, key)
    return { sound: paid ? 'silver' : 'cloth', save: true, focus: 'pouch-' + key }
  }
  if (verb === 'try') {
    fit.selected = key
    face(wardrobe[key][0])
    if (!unlocked(s, key)) return { sound: 'cloth', focus: 'buy' }
    equip(s, key)
    return { sound: 'cloth', save: true, focus: a }
  }
  if (a === 'buy') {
    if (!equip(s, fit.selected)) return {}
    fit.act = { name: 'pleased', long: 1.5 }
    return { sound: 'silver', save: true, focus: 'try-' + fit.selected }
  }
  return null
}

// ── The level beside the name on the harbour screen ──
// It fills as experience comes in, says what it was for, and turns into a star
// when there is a skill to choose.
export function mountLevel(hud) {
  const badge = document.createElement('button')
  Object.assign(badge, { type: 'button', className: 'youLevel' })
  badge.dataset.a = 'kit'
  badge.innerHTML = '<b></b>'
  const gains = document.createElement('div')
  gains.className = 'youGains'
  let from, count, shown
  // Returns the new level when one has just been reached.
  return (s, menu) => {
    const host = hud.querySelector(
      document.body.dataset.hud === 'astrolabe' ? '.asDialHead' : '.landName .landDetails',
    )
    if (host && badge.parentNode !== host) host.append(badge, gains)
    const { level: l, into, need } = progress(s),
      free = unspent(s),
      last = s.craft?.last
    const now = [l, into, free].join()
    let rose = 0
    if (from !== s) {
      from = s
      count = last?.count ?? 0
      gains.textContent = ''
    } else if (last && last.count !== count && !menu) {
      count = last.count
      const line = document.createElement('span')
      line.innerHTML = `<b>+${last.n}</b> `
      line.append(last.why)
      gains.append(line)
      while (gains.children.length > 3) gains.firstChild.remove()
      setTimeout(() => line.remove(), 2900)
      if (shown && l > +shown.split(',')[0]) rose = l
    }
    if (now !== shown) {
      shown = now
      badge.firstChild.textContent = l
      badge.style.setProperty('--full', min(100, round((100 * into) / need)) + '%')
      badge.classList.toggle('ready', free > 0)
      const says = free > 0 ? `Level ${l} · choose a skill (G)` : `Level ${l} (G)`
      badge.title = says
      badge.setAttribute('aria-label', says)
    }
    return rose
  }
}
// Five short bars for the page where a traveler is chosen.
export const abilities = (id) =>
  `<div class="abilities">${order
    .map((b) => {
      const n = ability({ id }, b)
      return `<div><span>${branches[b].name}</span><i class="bar" aria-label="${n}">${Array.from({ length: 4 }, (_, i) => `<i class="${i < n ? 'full' : ''}"></i>`).join('')}</i></div>`
    })
    .join('')}</div>`

// The part of the window a page leaves to its picture: the middle, and how wide
// and tall, as shares of the window.
export function pictureOf(root) {
  const b = root.querySelector('.doll').getBoundingClientRect(),
    sheet = root.querySelector('.charSheet').getBoundingClientRect(),
    head = root.querySelector('.charSheet > header').getBoundingClientRect(),
    beside = sheet.left > b.left + 40,
    // On a phone the name stands over the picture and the sheet is below it.
    top = beside ? b.top : Math.max(b.top, Math.min(head.bottom, sheet.top) - 8),
    low = beside ? b.bottom : sheet.top
  return [
    (b.left + b.width / 2) / innerWidth,
    (top + low) / 2 / innerHeight,
    b.width / innerWidth,
    (low - top) / innerHeight,
  ]
}
