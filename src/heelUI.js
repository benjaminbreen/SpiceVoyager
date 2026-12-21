// The heel gauge: how far a gust has laid the ship over, and the key that
// lets the sheet fly. It shows only while there is weight in the sail or the
// sheet is eased.
export function mountHeel(hud, keyName = () => 'Space') {
  const el = document.createElement('div')
  el.className = 'heelMeter'
  el.hidden = true
  el.setAttribute('role', 'status')
  el.innerHTML = '<span>Heel</span><i><b></b></i><em></em>'
  hud.append(el)
  const bar = el.querySelector('b'),
    note = el.querySelector('em')
  let state = '',
    text = '',
    width = -1
  return {
    el,
    frame(game, sea) {
      const lean = game.lean || 0
      const on = sea && !game.s.life.wreck && !game.s.life.over && (lean > 0.04 || game.eased || !!game.over)
      if (el.hidden === on) el.hidden = !on
      if (!on) return
      const next = game.over ? 'over' : game.eased ? 'eased' : lean > 0.6 ? 'danger' : 'warn'
      if (next !== state) el.dataset.s = state = next
      const key = '<kbd>' + keyName() + '</kbd>'
      const words =
        next === 'over'
          ? 'Overset'
          : next === 'eased'
            ? lean > 0.04
              ? 'Sheet flying · she is coming up'
              : 'Sheet eased · half speed'
            : next === 'danger'
              ? 'Hold ' + key + ' · let fly the sheet'
              : 'Hold ' + key + ' to ease the sheet'
      if (words !== text) note.innerHTML = text = words
      const share = Math.round((game.over ? 1 : lean) * 100)
      if (share !== width) bar.style.setProperty('--lean', (width = share) / 100)
    },
  }
}
