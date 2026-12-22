// The letter of introduction on screen: three seals, the next lead, and the
// pages for a landmark and for your name in a port.
import { localId, entries } from './gazetteer.js'
import { kinds, ranks, nameIn, rankIn, visit, regard, landmark } from './goodname.js'
import { lead, sightsIn } from './leads.js'
import { button } from './journal.js'
import { parcelOf, parcelTime, parcelPay } from './manners.js'

const glyphs = {
  quay: 'M12 4v14M8.5 7h7M5 13c1 4 4 6 7 6s6-2 7-6',
  craft: 'M6 6l12 12M18 6L6 18M9 4.5h6M9 19.5h6',
  errand: 'M4 7h16v11H4zM4 7l8 6 8-6',
  trade: 'M12 4v15M6 8h12M6 8l-2.5 6h5zM18 8l-2.5 6h5zM8.5 19h7',
  roof: 'M3.5 13L12 5l8.5 8M7 11v8h10v-8',
  sight: 'M12 3l5 6H7zM8 9v10h8V9M11 19v-5h2v5',
  stores: 'M7 5h10l1.5 7L17 19H7l-1.5-7zM5.5 12h13',
  captain: 'M4 15h16l-3 4H7zM12 15V4l6 8h-6',
  sea: 'M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 12V4l5 6',
  wild: 'M12 20V11M12 12C7 12 5 9 5 5c5 0 7 3 7 7zM12 11c0-3 2-6 7-6 0 4-2 6-7 6z',
  dive: 'M5 4l8 3 5 7M13 7l-6 5M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
}
const seal = (q, fresh) =>
  q
    ? `<i class="wax${fresh ? ' fresh' : ''}" title="${kinds[q.kind]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[q.kind]}"/></svg></i>`
    : '<i class="wax blank"></i>'
export const seals = (list, fresh = false) =>
  [0, 1, 2].map((n) => seal(list[n], fresh && n === Math.min(3, list.length) - 1)).join('')
const portName = (i) => entries[i]?.name ?? ''
const upper = (t) => t[0].toUpperCase() + t.slice(1)

function headline(s, r) {
  const n = r.news,
    here = portName(s.port)
  if (n?.landed) {
    const bits = []
    if (n.from != null) bits.push('Letter from ' + portName(n.from) + ' read · first sale +10%')
    if (n.mended) bits.push('The shipwright has mended your hull')
    return bits.join(' · ')
  }
  if (n?.lost) return 'Trouble in the street · a seal is lost'
  if (n?.sealed) return 'Letter sealed · it opens the next port'
  if (n)
    return (
      kinds[n.kind] +
      ' · ' +
      (n.rose ? here + ' calls you ' + ranks[rankIn(s, s.port)].name.toLowerCase() : 'a seal from ' + here)
    )
  return ''
}

export function mountLetter(hud, sound) {
  const box = document.createElement('div'),
    inner = document.createElement('div')
  box.id = 'letterSlip'
  inner.className = 'slipInner'
  box.hidden = true
  box.append(inner)
  hud.append(box)
  let text = '',
    beat = null,
    key = '',
    until = 0
  return (s, show, now) => {
    const r = show && visit(s)
    if (box.hidden === !!r) box.hidden = !r
    if (!r) return
    if (key !== r.key) {
      // A landing is news. A resumed game is not.
      if (beat === null || !r.news) beat = r.beat
      key = r.key
      until = now + 7000
    }
    if (beat !== r.beat) {
      beat = r.beat
      until = now + 6500
      sound(r.news?.lost ? 'miss' : r.news?.sealed || r.news?.landed ? 'burst' : 'chime')
    }
    const open = now < until,
      next = lead(s)
    const html =
      `<button data-a="myname" class="slipTop" title="Your name in ${portName(s.port)}"><span class="seals">${seals(r.seals, open && !!r.news && !r.news.lost && !r.news.landed)}</span><b>${r.written ? 'Letter sealed' : 'Letter · ' + r.seals.length + ' of 3'}</b></button>` +
      (open
        ? `<p>${r.news ? '<strong>' + headline(s, r) + '</strong>' : ''}${next ? '<span>' + next.who + ' says ' + next.line + '.</span>' : ''}</p>`.replace(
            'Word on the quay says',
            'Word on the quay:',
          )
        : '') +
      (next
        ? `<button data-a="track-${next.goal}" class="slipNext${s.goal === next.goal ? ' on' : ''}">${s.goal === next.goal ? '◆' : '◇'} ${next.label}</button>`
        : '')
    if (html !== text) inner.innerHTML = text = html
    box.classList.toggle('open', open)
  }
}

// The bundle on your shoulder: who it is for, its state, and the time for a tip.
export function mountBundle() {
  const el = document.createElement('div')
  el.id = 'parcelSlip'
  el.hidden = true
  document.getElementById('letterSlip').append(el)
  let text = ''
  return (s, show) => {
    const p = show && parcelOf(s)
    if (el.hidden === !!p) el.hidden = !p
    if (!p) return
    const left = parcelTime(s, p)
    const html = `<span>${p.name}</span><span role="img" aria-label="${p.sound} of 3 sound">${[0, 1, 2]
      .map((n) => `<i class="${n < p.sound ? 'on' : ''}"></i>`)
      .join('')}</span><b>${left > 0 && p.sound === 3 ? left + ' s' : parcelPay(s, p).pay + ' silver'}</b>`
    if (html !== text) el.innerHTML = text = html
  }
}

// What the port thinks of you and what that is worth.
export function namePanel(s, i = localId(s)) {
  if (!s.openVoyage) return ''
  const r = regard(s),
    here = s.port === i && visit(s),
    rank = rankIn(s, i),
    n = Math.max(0, nameIn(s, i))
  const next = here && lead(s)
  const from = r.letter && r.letter.from !== i ? r.letter.from : null
  return `<section class="nameHere"><h3>Your name in ${portName(i)} · ${ranks[rank].name}</h3>
    <div class="nameBar" role="img" aria-label="${n} of 6">${Array.from({ length: 6 }, (_, j) => `<i class="${j < n ? 'on' : ''}"></i>`).join('')}</div>
    <ul>${ranks
      .slice(2)
      .map((q, j) => `<li class="${rank >= j + 2 ? 'on' : ''}"><b>${q.name}</b> ${q.gain}</li>`)
      .join(
        '',
      )}<li class="${rank >= 2 ? 'on' : ''}"><b>At sea</b> Crews from ${portName(i)} deal with you by this name.</li></ul>
    ${
      here
        ? `<div class="letterRow"><span class="seals">${seals(here.seals)}</span><p>${
            here.written
              ? 'Your letter is sealed. Sail to any other port: the first sale there pays a tenth more and you start with a name.'
              : 'Three different kinds of help in one call earn a letter of introduction to your next port.'
          }</p></div>${next ? button('track-' + next.goal, next.label, true) : ''}`
        : ''
    }${from != null ? `<p class="caption">You carry a letter from ${portName(from)}.</p>` : ''}</section>`
}

// The overseas ports each keep one landmark in the port guide as well.
function tally(s) {
  const keys = sightsIn(s.port).map((q) => q.key)
  if (s.port > 2) keys.push(s.port + '-home')
  return keys.filter((k) => regard(s).seen.includes(k)).length + ' of ' + keys.length + ' landmarks seen'
}

// The view from the top is the page until you find what you came up for.
export function findPage(s, view) {
  const { target } = view.look
  return [
    'Find ' + landmark(target.name),
    'From the top of ' + landmark(view.name),
    `<p id="outlookClue"></p><p class="caption">${matchMedia('(pointer: coarse)').matches ? 'Drag to look round.' : 'Drag, or hold A or D, to look round.'}</p>${button('close', 'Climb down')}<div class="outlookRing" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle id="outlookArc" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="0 100"/></svg><b id="outlookName"></b></div>`,
  ]
}
export function sightPage(s, view) {
  if (view.look && !view.look.done) return findPage(s, view)
  const next = lead(s)
  return [
    view.name,
    portName(s.port) + ' · ' + tally(s),
    `<p>${view.about}</p>${next ? `<p class="caption">${upper(next.who)}${next.who.startsWith('Word') ? ': ' : ' says '}${next.line}.</p>` : ''}<div class="flex">${next ? button('track-' + next.goal, next.label, true) : ''}${button('myname', 'Your name here')}${button('close', 'Return')}</div>`,
  ]
}
export const namePage = (s) => [
  portName(s.port),
  tally(s),
  namePanel(s) +
    `<h3>Landmarks</h3><div class="flex">${sightsIn(s.port)
      .map((q) => button('track-' + q.goal, (regard(s).seen.includes(q.key) ? '✓ ' : '') + q.name))
      .join('')}</div><div class="flex">${button('close', 'Return')}</div>`,
]
