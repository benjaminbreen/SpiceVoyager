import { inline } from './world.js'
import { batch } from './piecework.js'
import { entries } from './gazetteer.js'
import { button } from './journal.js'
import { province, neighbour } from './neighbours.js'
const work = (action, text, on) => button('bench-' + action, text, on)
const trail = (key, text) => button('track-door-' + key, text, true)
export function receipt(s, here) {
  const d = s.errand
  if (!d) return ''
  const to = neighbour(d.port, Number(d.to.split('-')[1]))
  return `<section class="delivery"><div class="tag">Receipt from ${d.sender} · ${d.pay} silver</div>
 <p>${d.receiver} · ${d.shop} · ${to.country ? province(d.port).name : entries[d.port].name}</p>
 <div class="flex">${here === d.to ? work('hand', 'Hand over receipt', true) : trail(d.to, 'Find ' + d.receiver)} ${here === d.from ? work('cancel', 'Return receipt') : ''}</div></section>`
}
function scale(b) {
  const tilt = Math.max(-13, Math.min(13, (b.target - b.sum) * 2.6))
  return `<p>Match the sample on the right. Tap a weight to add or remove it.</p>
 <svg class="workScale" viewBox="0 0 340 103" fill="none" stroke="currentColor" stroke-width="2" aria-label="${b.sum} of ${b.target}">
 <path d="M168 15l-12 80h28l-12-80zM127 95h86"/>
 <g transform="rotate(${tilt} 170 29)"><path d="M46 29H294" stroke-width="5"/><circle cx="170" cy="29" r="7" fill="currentColor"/>
 ${[60, 280].map((x, j) => `<g transform="translate(${x} 29) rotate(${-tilt})"><path d="M-41 39L0 0L41 39Q0 61 -41 39Z"/><text text-anchor="middle" y="34" stroke="none" fill="currentColor" font-size="21">${j ? b.target : b.sum}</text></g>`).join('')}</g></svg>
 <div class="swatches">${b.values.map((n, j) => work('cell-' + j, (b.cells[j] ? '− ' : '+ ') + n, !!b.cells[j])).join('')}</div>`
}
function swatches(b) {
  const tile = (n) =>
    `<svg viewBox="0 0 48 34" aria-label="${['diamond', 'cross', 'bud'][n]}" fill="none" stroke="#fff2cd" stroke-width="2"><rect width="48" height="34" stroke="none" fill="${['#8d352c', '#116361', '#4d3446'][n]}"/><path d="M0 4h48M0 30h48${['M9 17L24 6 39 17 24 28ZM19 17l5-4 5 4-5 4z', 'M14 10l20 14M14 24l20-14M24 7v20M11 17h26', 'M24 26Q8 15 12 12Q23 10 24 26Q25 10 36 12Q40 15 24 26ZM24 15v-7'][n]}"/></svg>`
  return `<p>Match the lower row to the sample. ${b.mode === 'twist' ? 'A turn also moves its right neighbour. Start at the left.' : 'Tap each piece to turn it.'}</p>
 <div class="swatches sample">${b.pattern.map(tile).join('')}</div>
 <div class="swatches">${b.cells.map((n, j) => work('cell-' + j, tile(n), n === b.pattern[j])).join('')}</div>`
}
export function workbench(s, k) {
  const b = batch(s),
    { a } = b
  const info = receipt(s, a.key)
  const recorded = s.notes.includes(a.key)
  const intro =
    k === 'folio' ? `<div class="tag">Recorded · ${a.place}</div><p>${a.detail}</p>` : `<p>“${a.line}”</p>`
  const offer = `<p>A broker at the quay offers ${inline(b.name)} at ${b.cost} silver for one lot. ${recorded ? 'Includes the sample discount.' : 'Examine the book on the right to save another 4 silver.'}</p>`
  const content = b.done
    ? `<h3>Batch complete · ${b.wage} silver earned</h3>${b.record.purchased ? '<p>' + b.name + ' loaded. Return another day.</p>' : offer + (b.canBuy ? work('buy', 'Load ' + b.name, true) : '<p>Free a cargo slot and bring enough silver.</p>')}`
    : `<h3>${b.label} · ${b.wage} silver</h3>${b.mode === 'scale' ? scale(b) : swatches(b)}
 ${b.ready ? `<div class="flex">${work('collect', 'Collect wages', true)}${s.errand ? '' : work('send', 'Collect and carry a receipt to ' + b.to.name + ' · +' + b.pay)}</div>` : `<p class="caption">Finish the batch for wages and a chance to buy ${inline(b.name)} below quay price.</p>`}`
  return [
    k === 'folio' ? a.object : a.place,
    a.name + ' · ' + a.craft + ' · ' + s.coins + ' silver',
    `<div class="benchSheet">${info}${intro}${content}<div class="flex">${button('map', 'District')}${button('close', 'Step back')}</div></div>`,
  ]
}
