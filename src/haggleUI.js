// The bargain on screen: a price, how the talk is going, and three answers.
import { inline } from './world.js'
import { moves, offered, tells, showing, limit, treat } from './haggle.js'
import { button } from './parts.js'
const signed = (n) => (n < 0 ? '−' : '+') + Math.abs(n)

const signs = {
  hold: 'M8 20V9.5a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0v3.5V5a1.5 1.5 0 0 1 3 0v8c0 4-2 7-5 7z',
  show: 'M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8',
  treat:
    'M5 9h11v4a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 5h-2M8 6c0-2 2-1 2-3M12 6c0-2 2-1 2-3',
  leaf: 'M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM5 19L15 9',
}
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const list = (all) => {
  const names = [...new Set(all)]
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + inline(names.at(-1)) : names[0]
}
// What the last gesture was asking for.
const meant = (h) =>
  ({
    keen: 'Leaning in meant hold your price.',
    doubt: 'Chin in hand meant show ' + (h.deal?.buy ? 'your silver.' : 'the goods.'),
    restless: 'Folded arms meant offer ' + treat(h.port) + '.',
  })[h.rounds[h.n - 1].kind]
const gesture = (h) => {
  const k = showing(h)
  return k ? `${h.who} ${tells[k].text[h.rounds[h.n].line]}.` : ''
}
function line(h) {
  const who = h.who
  if (h.phase === 'greet' && h.freight && h.t < 1.6)
    return `${h.freight.owner}’s freight is signed for · ${signed(h.freight.cash)} silver.`
  if (h.phase === 'greet')
    return h.known
      ? `${h.known} sent word ahead. ${who} starts higher.`
      : h.woven
        ? `${who} feels the cloth between two fingers.`
        : `${who} weighs a little on the hand balance.`
  // Described while you are learning. After that you read it yourself.
  if (h.phase === 'tell') return (h.learning && gesture(h)) || 'Your answer.'
  if (h.phase === 'answer')
    return h.last.right
      ? [
          'That was the word to say.',
          `${who} gives way.`,
          `${who} laughs and comes ${h.deal?.buy ? 'down' : 'up'} again.`,
        ][Math.min(2, h.won - 1)]
      : h.pressing
        ? `${who} draws the hand back. Half of the gain is gone.`
        : h.last.move === 'silence'
          ? `${who} waited long enough.`
          : `${who} did not want that. ${meant(h)}`
  if (h.phase === 'close') return `${who} holds out a hand. Take it, or press for more.`
  if (h.phase === 'clasp') return 'Hands under the sash. Nobody else hears the price.'
  if (h.phase === 'count') return h.deal?.buy ? `You count it out to ${who}.` : `${who} counts it out.`
  const over = h.sold?.over ?? 0
  const made = h.sold?.voyage
  return (
    (h.deal?.buy
      ? over > 0
        ? `Yours for ${over} silver less.`
        : 'Bought at the asking price.'
      : over > 0
        ? `${over} silver above the asking price.`
        : 'Sold at the asking price.') +
    (Number.isFinite(made) ? ` The voyage has made ${signed(made)}.` : '')
  )
}
// The gesture in words for a screen reader, when the page does not print it.
const unseen = (h) => (h.phase === 'tell' && !h.learning ? gesture(h) : '')
// Which gesture asks for which answer. Shown while you are learning.
const cues = {
  hold: 'when they lean in',
  show: 'when they rub their chin',
  treat: 'when they fold their arms',
}
function strip(s, h) {
  const buying = !!h.deal?.buy,
    text = moves(h.port, buying),
    price = offered(s, h),
    gain = h.sold ? h.sold.over : Math.abs(price - h.asked)
  const talk = ['greet', 'tell', 'answer', 'close'].includes(h.phase),
    off = h.phase === 'tell' ? '' : 'disabled'
  const knots = h.rounds
    .map(
      (_, n) =>
        `<i class="${n < h.won + h.misses ? (h.marks?.[n] ? 'won' : 'lost') : n === h.n && talk ? 'now' : ''}"></i>`,
    )
    .join('')
  const sign = (k) => icon(k === 'treat' && treat(h.port) === 'betel' ? signs.leaf : signs[k])
  const answers = Object.entries(text)
    .map(
      ([k, label], j) =>
        `<button class="move" data-a="deal-${k}" ${off}>${sign(k)}<span>${label}${h.learning ? `<small>${cues[k]}</small>` : ''}</span><kbd>${j + 1}</kbd></button>`,
    )
    .join('')
  return `<div class="haggle" data-phase="${h.phase}">
    <div class="haggleTop"><div class="haggleWho"><b>${h.who}</b><small>${(buying ? 'Selling you ' : '') + (buying ? inline(list(h.names)) : list(h.names))}</small></div>
      <p class="haggleSay" aria-live="polite"><span>${line(h)}</span><em>${unseen(h)}</em></p>
      <div class="haggleCord" role="img" aria-label="${h.won} won, ${h.misses} missed">${knots}</div>
      <div class="hagglePrice"><b>${price}</b><small>silver</small>${gain > 0 ? `<em>${buying ? '−' : '+'}${gain}</em>` : ''}</div></div>
    <u id="hagglePatience"></u>
    ${
      talk
        ? h.phase === 'close'
          ? `<div class="haggleMoves closing"><button class="main" data-a="deal-shake">Shake on ${price}<kbd>E</kbd></button><button class="move press" data-a="deal-press">${icon('M12 20V5M6 11l6-6 6 6')}<span>Press for more<small>Read them right for a tenth ${buying ? 'off' : 'more'}. Wrong, and half of your ${gain} goes.</small></span><kbd>1</kbd></button>${button(h.deal ? 'deal-back' : 'close', buying ? 'Leave it' : 'Keep the goods')}</div>`
          : `<div class="haggleMoves">${answers}${button('deal-shake', 'Shake on ' + price, h.won > 0)}${button(h.deal ? 'deal-back' : 'close', buying ? 'Leave it' : 'Keep the goods')}</div>`
        : h.phase === 'done'
          ? `<div class="haggleMoves over">${h.deal ? button('deal-back', 'Back to ' + h.who, true) : button('close', 'Step back', true) + (s.ship.trade.lots.length ? button('market', 'See the accounts') : '')}</div>`
          : ''
    }</div>`
}
export const hagglePage = (s, h) => [h.who, list(h.names), strip(s, h)]

// Redraw inside the page, so a press or the focus is never lost to a new gesture.
export function drawHaggle(s, h, wordsOnly) {
  const root = document.querySelector('#overlay .haggle')
  if (!root) return false
  if (wordsOnly) {
    root.querySelector('.haggleSay span').textContent = line(h)
    root.querySelector('.haggleSay em').textContent = unseen(h)
  } else {
    const held = document.activeElement?.dataset.a
    root.outerHTML = strip(s, h)
    if (held)
      document.querySelector(`#overlay .haggle [data-a="${held}"]:enabled`)?.focus({ preventScroll: true })
  }
  return true
}
// The line runs out while the buyer waits. Only after the first two bargains.
export function drawPatience(h) {
  const el = document.getElementById('hagglePatience')
  if (!el) return
  const max = limit(h)
  el.style.transform = `scaleX(${h.phase === 'tell' && Number.isFinite(max) ? Math.max(0, 1 - h.t / max) : 0})`
}
