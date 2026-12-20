import { households, crafts, lots, resident, address } from './households'
import { ports, doors, nearestDoor, dist } from './world'
import { hint } from './work'
export const button = (id, label, primary = false) =>
  `<button data-a="${id}" class="${primary ? 'main' : ''}">${label}</button>`
const back = button('close', 'Return')
export function commission(s) {
  const o = s.order
  if (!o) return ''
  const [p, i] = o.to,
    door = doors[p][i],
    left = Math.ceil(o.due - s.time)
  return `<div class="letter"><div class="tag">Freight · ${o.pay} silver${left > 0 ? ' + 40 if delivered in ' + left + ' s' : ''}</div>Deliver the ${lots[o.from]} to ${door.name} in ${ports[p].name}. ${door.title}.<div class="flex">${button('track-dispatch', s.room ? 'Leave & follow route' : 'Follow route')}</div></div>`
}
export function journal(s) {
  let html = `<p>${s.visits.filter((k) => Number(k.split('-')[0]) < 3).length} of 14 households visited · ${s.notes.filter((k) => Number(k.split('-')[0]) < 3).length} objects recorded · ${s.deliveries} deliveries</p>
 <p class="caption">Each coast has a different craft. Speak to a resident at the left table. Find the open book on the right to record a keepsake. Collect 3, 7 and 14 objects for 50 silver each.</p>${commission(s)}`
  for (let [j, port] of ports.entries()) {
    html += `<div class="tag">${port.name} · ${crafts[j]} · ${s.work[j]} complete</div>`
    for (let [k, [title, name, , object, note]] of households[j].entries()) {
      const a = address(j, k),
        seen = s.notes.includes(a)
      html += `<div class="houseEntry"><button class="row" data-a="track-door-${a}"><span>${s.visits.includes(a) ? '✓ ' : ''}${title}</span><i>${name} ↗</i></button>${seen ? '<p class="caption"><b>' + object + '</b> · ' + note + '</p>' : ''}</div>`
    }
  }
  return html + back
}
function dial(p) {
  const motif = (r, i) =>
    `<g transform="rotate(${p.rings[i] * 45} 150 150)">${Array.from({ length: 8 }, (_, j) => `<g transform="rotate(${j * 45} 150 150)"><path d="M150 ${150 - r - 13}q${r * 0.416} 12 0 26q-${r * 0.416} -14 0 -26Z" fill="${j === 0 ? '#f37454' : i === p.selected ? '#ffdea2' : '#b17943'}" stroke="#ffe0a0"/><circle cx="150" cy="${150 - r}" r="${j === 0 ? 7 : 4}" fill="${j === 0 ? '#ffefe5' : '#47221f'}"/></g>`).join('')}<circle cx="150" cy="150" r="${r + 17}" fill="none" stroke="${i === p.selected ? '#ffcb65' : '#9e633a'}" stroke-width="3"/></g>`
  return `<svg class="dial" viewBox="0 0 300 300"><circle cx="150" cy="150" r="141" fill="#381720" stroke="#da905b" stroke-width="4"/><path d="M138 0h24l-12 20Z" fill="#ffedc2"/>${[47, 82, 117].map(motif).join('')}<circle cx="150" cy="150" r="26" fill="#aa5c2b"/><circle cx="144" cy="142" r="11" fill="#ffc977"/></svg>`
}
const grid = (cells, active, p) =>
  `<div class="stamps">${cells
    .map((c, i) => {
      let tag = active ? 'button' : 'i'
      return `<${tag} class="${c ? 'madder' : ''} ${active && i === p.selected ? 'cursor' : ''}" ${active ? 'data-a="tile-' + i + '" aria-label="Stamp ' + (i + 1) + '"' : ''}><svg viewBox="0 0 42 42"><path fill="none" stroke="currentColor" stroke-width="2" d="M21 2 40 21 21 40 2 21Z"/>${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a} 21 21)" d="M21 6q-10 7 0 14q10-7 0-14" fill="currentColor"/>`).join('')}<circle cx="21" cy="21" r="3" fill="#eabd76"/></svg></${tag}>`
    })
    .join('')}</div>`
export function workshop(s, p) {
  let tip = p.tip ? hint(p) : null
  if (s.port === 1)
    return `<p>Move all three white stones to the top. Turning a ring carries its next larger neighbour. Work from the centre out.</p>${dial(p)}
 <div class="bandPicker">${['Inner', 'Middle', 'Outer'].map((k, i) => `<button data-a="pick-${i}" class="${p.selected === i ? 'on' : ''}">${k}</button>`).join('')}</div>
 <div class="bandPicker">${button('turn-left', '↶ Left')}${button('turn-right', 'Right ↷')}</div>
 <p class="caption">↑ ↓ select · ← → turn · ${p.moves} moves · bonus in 8 or fewer</p>
 ${tip ? `<p class="tag">Try the ${['inner', 'middle', 'outer'][tip[0]]} ring · ${tip[1] > 0 ? 'right' : 'left'}</p>` : ''}
 <div class="flex">${button('tip', 'Hint')}${button('restart', 'Reset')}${back}</div>`
  return `<p>Match the sample. Press a block to swap its dye and the dye of its neighbours above, below and beside it.</p>
 <div class="swatches"><div><div class="tag">Your cloth</div>${grid(p.cells, true, p)}</div><div><div class="tag">Sample</div>${grid(p.pattern, false, p)}</div></div>
 <p class="caption">Tap a block or use the arrows and Space · ${p.moves} impressions · bonus in 7 or fewer</p>
 ${tip ? '<p class="tag">Try row ' + (Math.floor(tip[0] / 4) + 1) + ', column ' + ((tip[0] % 4) + 1) + '</p>' : ''}
 <div class="flex">${button('tip', 'Hint')}${button('restart', 'Reset')}${back}</div>`
}
export function pageFor(k, g, puzzle) {
  const s = g.s,
    i = s.port
  if (k === 'journal') return ['House book', 'The Western Sea · 1679', journal(s)]
  if (k === 'delivered') {
    const r = g.receipt
    return [
      resident(s)[1],
      ports[i].name + ' · delivery received',
      `<p>“${['The lustre is good. I’ll have the smaller ones strung together.', 'I’ve never seen a case so fine. My customer will want the gold weighed separately.', 'Good, the ends are still dry. Let me see the repeat.'][r.from]}”</p><h3>+${r.pay + (r.fast ? 40 : 0)} silver${r.fast ? ' · early arrival' : ''}</h3><div class="flex">${button('settle', 'Continue', true)}</div>`,
    ]
  }
  if (k === 'wages') {
    const { pay, perfect, report, first } = g.result
    return [
      perfect ? 'A master’s hand' : 'Work complete',
      ports[i].name + ' · household trade',
      `<p>${report ? report.count + ' oysters · ' + (Math.ceil(report.pearls / 3) + report.bonus) + ' pearls kept · best haul ' + s.bestDive : 'Your host pays for the finished work.'}</p><h3>+${pay} silver</h3><p>${first ? 'A customer across the water has placed an order.' : 'Your previous delivery is still waiting.'}</p>${commission(s)}<div class="flex">${button('begin-work', 'Again')}${back}</div>`,
    ]
  }
  const [title, name, voice, object, note] = resident(s)
  if (k === 'host')
    return [
      name,
      ports[i].name + ' · ' + title,
      `${s.botica ? '' : '<p>“' + voice + '”</p>'}<p class="caption">${['Swim over oysters. Space dashes. R surfaces with your haul. Come up before your air runs out or lose the basket. Twelve shells earn double wages. Chain four quick catches for an extra pearl.', 'Line up the pierced bands of a case for a manufactured Goa stone.', 'Reproduce a pattern in madder red and indigo.'][i]} Earn silver and carry an order to another port.</p><div class="flex">${button('begin-work', crafts[i], true)}${back}</div>`,
    ]
  if (k === 'folio')
    return [
      object,
      title + ' · object ' + s.notes.filter((k) => Number(k.split('-')[0]) < 3).length + ' / 14',
      `<p>${note}</p><p class="caption">${g.noteBonus ? '+50 silver · ' : ''}Recorded in your house book. The residents and their conversations are fictional.</p><div class="flex">${button('journal', 'House book')}${back}</div>`,
    ]
  if (k === 'work')
    return [i === 1 ? 'The Goa stone' : 'Cloth for Thatta', name + ' · ' + title, workshop(s, puzzle)]
}
