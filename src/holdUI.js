// While the strike button is held: the name of the move it will do, by the
// traveler's head, and a line that fills to the first mark and then the second.
import { clamp } from './world.js'
import { handheld } from './mesh.js'
import { filling, held, mark, specials } from './specials.js'
import { movesOf } from './tools.js'

export function mountHold(root) {
  const el = document.createElement('div')
  el.id = 'holdMove'
  el.hidden = true
  el.innerHTML = '<b></b><i><u></u></i><i><u></u></i>'
  root.append(el)
  const [name, first, second] = el.children
  let lit = null
  return (g, view) => {
    const w = g.windup,
      s = g.s
    const on =
      !!w && !g.thrown && !s.room && s.port >= 0 && (w.loading || w.time > 0.12) && !(view.glass > 0.3)
    if (!on && el.hidden) return
    const pads = [...document.querySelectorAll('#pads [data-k]')],
      button = pads.find((b) => b.dataset.k === 'f')
    if (lit && lit !== button) lit.style.removeProperty('--fill')
    lit = button
    if (el.hidden === on) el.hidden = !on
    const [a, b] = filling(g)
    button?.style.setProperty('--fill', on ? (a + b) / 2 : 0)
    if (!on) return
    const n = mark(g),
      text = w.loading ? 'Loading' : w.tired && !n ? 'Guard low' : specials[held(g) ?? movesOf(s)[0]].name
    if (name.textContent !== text) name.textContent = text
    el.dataset.mark = n
    first.firstChild.style.transform = `scaleX(${a})`
    second.hidden = w.loading || filling({ ...g, windup: { ...w, time: 9 } })[1] === 0
    second.firstChild.style.transform = `scaleX(${b})`
    // On a phone it stands over the button, clear of the opponent's face.
    if (handheld && button) {
      const r = button.getBoundingClientRect()
      el.style.left = clamp(r.left + r.width / 2, 74, innerWidth - 74) + 'px'
      el.style.top = Math.min(...pads.map((b) => b.getBoundingClientRect().top).filter(Boolean)) - 12 + 'px'
      return
    }
    // Beside the head, on the side away from the weapon and from most opponents.
    const p = view.project(s.x, s.y + 2.1, s.z)
    el.style.left = clamp(p.x + 104, 90, innerWidth - 90) + 'px'
    el.style.top = clamp(p.y, 70, innerHeight - 150) + 'px'
  }
}
