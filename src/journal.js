import { households, crafts, resident, address } from './households.js'
import { ports } from './world.js'
export const button = (id, label, primary = false) =>
  `<button data-a="${id}" class="${primary ? 'main' : ''}">${label}</button>`
const back = button('close', 'Return')
export function journal(s) {
  let html = `<p>${s.visits.filter((k) => Number(k.split('-')[0]) < 3).length} of 14 households visited · ${s.notes.filter((k) => Number(k.split('-')[0]) < 3).length} objects recorded</p>
 <p class="caption">Each coast has a different craft. Speak to a resident at the left table. The open book on the right records a keepsake.</p>`
  for (let [j, port] of ports.entries()) {
    html += `<div class="tag">${port.name} · ${crafts[j]}</div>`
    for (let [k, [title, name, , object, note]] of households[j].entries()) {
      const a = address(j, k),
        seen = s.notes.includes(a)
      html += `<div class="houseEntry"><button class="row" data-a="track-door-${a}"><span>${s.visits.includes(a) ? '✓ ' : ''}${title}</span><i>${name} ↗</i></button>${seen ? '<p class="caption"><b>' + object + '</b> · ' + note + '</p>' : ''}</div>`
    }
  }
  return html + back
}
export function pageFor(k, g) {
  const s = g.s,
    i = s.port
  if (k === 'journal') return ['House book', 'The Western Sea · 1679', journal(s)]
  const [title, name, voice, object, note] = resident(s)
  if (k === 'host') return [name, ports[i].name + ' · ' + title, '<p>“' + voice + '”</p>' + back]
  if (k === 'folio')
    return [
      object,
      title + ' · object ' + s.notes.filter((k) => Number(k.split('-')[0]) < 3).length + ' / 14',
      `<p>${note}</p><p class="caption">Recorded in your house book. The residents and their conversations are fictional.</p><div class="flex">${button('journal', 'House book')}${back}</div>`,
    ]
}
