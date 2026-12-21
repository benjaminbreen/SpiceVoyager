// The orders strip: one button for each of the crew who can take an order.
// It shows in every interface while the ship is under sail.
import { duties, orderList } from './orders.js'

const titles = {
  pilot: 'Pilot',
  topman: 'Topman',
  carpenter: 'Carpenter',
  gunner: 'Gunner',
  cook: 'Cook',
  purser: 'Purser',
}

export function mountOrders(hud) {
  const root = document.createElement('div')
  root.className = 'orderStrip'
  root.hidden = true
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', 'Orders to the crew')
  hud.append(root)
  let built = '',
    shown = []
  const build = (list) => {
    root.innerHTML = list
      .map(
        (o) =>
          `<button type="button" data-a="order:${o.key}" data-role="${o.role}" data-s="ready"><kbd>${o.key}</kbd><span><strong></strong><small></small></span><i></i></button>`,
      )
      .join('')
    shown = [...root.children].map((el, i) => {
      const o = list[i]
      el.querySelector('strong').textContent = o.name
      el.title = o.gain + (o.cost ? ' ' + o.cost : '') + ' ' + duties[o.role].lasts + ' s.'
      el.setAttribute('aria-label', `${o.name}: order ${o.who}, ${titles[o.role]} (${o.key})`)
      return {
        el,
        note: el.querySelector('small'),
        bar: el.querySelector('i'),
        state: '',
        text: '',
        share: '',
      }
    })
  }
  return {
    // Call once a HUD frame. `sea` is false whenever the ship is not under sail.
    frame(game, sea) {
      const list = sea ? orderList(game) : []
      if (root.hidden !== !list.length) root.hidden = !list.length
      if (!list.length) return
      const key = list.map((o) => o.role + o.who).join('|')
      if (key !== built) {
        built = key
        build(list)
      }
      list.forEach((o, i) => {
        const at = shown[i]
        if (o.state !== at.state) {
          if (at.state === 'on' && o.state === 'rest')
            at.el.animate?.([{ opacity: 0.4 }, { opacity: 1 }], 260)
          at.el.dataset.s = at.state = o.state
        }
        const text =
          o.state === 'on'
            ? Math.ceil(o.left) + ' s'
            : o.state === 'rest'
              ? 'Rested in ' + Math.ceil(o.left) + ' s'
              : titles[o.role] + ' · ' + o.who
        if (text !== at.text) at.note.textContent = at.text = text
        const share = Math.max(0, Math.min(1, o.share)).toFixed(3)
        if (share !== at.share) at.bar.style.setProperty('--share', (at.share = share))
      })
    },
    // The button answers the order with a short press.
    given(role) {
      const el = root.querySelector(`[data-role="${role}"]`)
      el?.animate?.(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(0.94)' },
          { transform: 'scale(1.03)' },
          { transform: 'scale(1)' },
        ],
        { duration: 320, easing: 'ease-out' },
      )
    },
  }
}
