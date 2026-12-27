import { looking, specials } from './specials.js'
import { movesOf } from './tools.js'
import { chosen, count, label } from './pouch.js'
import { nameOf, nextBlow, wordsOf } from './combat.js'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const fallen = ['floored', 'tripped', 'aloft']
export function battleHUD(g, view, set, touch, pad) {
  const c = g.fight
  const mouse = !!g.previewAim || !!g.windup
  const evade = touch ? 'Dodge' : pad ? 'B' : 'Space',
    guard = touch ? 'Guard' : mouse ? 'RMB' : pad ? 'Y' : 'R',
    strike = touch ? 'Hit' : pad ? 'X' : 'F'
  const target = c.target,
    move = specials[movesOf(g.s)[0]].name
  const threat = c.foes.find((e) => e.hp && (e.mode === 'wind' || (e.mode === 'strike' && !e.connected)))
  const buttons = pad ? ['X', 'B', 'Y', 'LB', 'RB', 'LT'] : ['F', 'Space', 'R', 'Q', 'E', 'C']
  const { tag } = chosen(g.s),
    left = count(g.s)
  if (mouse) {
    buttons[0] = 'LMB'
    buttons[2] = 'RMB'
    buttons[3] = 'MMB'
    buttons[4] = 'Wheel'
  }
  set(
    'status',
    '<div class="fightCard' +
      (c.numb > c.clock ? ' numb' : '') +
      (c.brisk > c.clock ? ' brisk' : '') +
      '"><header>' +
      (c.stake ? 'They want the ' + c.stake.names : (c.title ?? 'Robbers')) +
      '</header><div class="vigor">' +
      Array.from({ length: c.full }, (_, i) => '<i class="' + (i < c.hp ? 'full' : '') + '"></i>').join('') +
      '</div><div class="guardLine"><i id="guardFill"></i></div></div>',
  )
  const fill = document.getElementById('guardFill')
  fill.style.transform = 'scaleX(' + c.meter + ')'
  fill.style.background = c.guardLock ? '#ee643b' : '#77e2c4'
  if (!touch)
    set(
      'tools',
      buttons
        .map(
          (b, i) =>
            (i === 5 && !left ? '<span class="spent"><kbd>' : '<span><kbd>') +
            b +
            '</kbd> ' +
            ['Hit', 'Dodge', 'Guard', c.lock ? 'Free' : 'Lock', 'Switch', label(g.s)][i] +
            '</span>',
        )
        .join(''),
    )
  else {
    const pad = document.querySelector('#pads [data-k="c"]'),
      text = tag + '<br>' + left
    if (pad && pad.innerHTML !== text) pad.innerHTML = text
    pad?.classList.toggle('spent', !left)
  }
  const notice = c.result
    ? c.win
      ? wordsOf(c).clear
      : 'Down'
    : c.elapsed < 4 && !c.round
      ? touch
        ? 'Tap Hit to strike · hold it: ' + move
        : mouse
          ? 'Click to strike · hold: ' + move
          : strike + ' to strike · hold ' + strike + ': ' + move
      : c.between
        ? 'More of them · +1 health'
        : c.counter
          ? (c.flash ? c.msg + ' · ' : '') + (mouse ? 'Click to' : strike) + ' counter'
          : c.flash
            ? c.msg
            : c.guardLock
              ? 'Guard broken'
              : c.combo >= 2
                ? 'Chain ×' + c.combo
                : ''
  set('hint', notice ? '<span>' + notice + '</span>' : '')
  let previous
  for (const [j, e] of c.foes.entries()) {
    const id = 'rival' + j,
      el = document.getElementById(id)
    el.hidden = !e.hp || !!c.result
    if (el.hidden) continue
    const wind = e === threat
    const p = view.project(e.x, e.y + (e.type === 1 ? 2.53 : 2.29), e.z)
    const locked = e === target && c.lock
    el.className = 'rival' + (locked ? ' locked' : '') + (wind ? (e.heavy ? ' hot' : ' warn') : '')
    const x = clamp(p.x, 64, innerWidth - 64)
    let y = clamp(p.y, 58, innerHeight - (touch ? 178 : 83))
    if (x < 198 && y < 121) y = 121
    if (previous && Math.abs(previous.x - x) < 119 && Math.abs(previous.y - y) < 44)
      y += previous.y > y && y > 110 ? -47 : 47
    previous = { x, y }
    el.style.left = x + 'px'
    el.style.top = y + 'px'
    if (wind && (e.mode === 'strike' || e.timer < 0.158)) el.classList.add('beat')
    const label = wind
      ? e.heavy
        ? evade + ' · Dodge'
        : guard + ' · Guard'
      : looking(g) || e.read > c.clock
        ? 'Next: ' + (nextBlow(e) ? 'dodge' : 'guard')
        : fallen.includes(e.mode)
          ? 'Down'
          : e.mode === 'blind'
            ? 'Blinded'
            : e.mode === 'stagger' || e.mode === 'stoop'
              ? 'Open'
              : nameOf(c, e)
    const text = touch && wind ? (e.heavy ? 'Dodge!' : 'Guard!') : label
    set(
      id,
      '<strong>' +
        (!p.visible ? (p.x < innerWidth / 2 ? '◀ ' : '▶ ') : '') +
        text +
        '</strong><i><b style="width:' +
        (e.hp / e.spec.hp) * 100 +
        '%"></b></i>',
    )
    if (wind) el.style.setProperty('--beat', e.mode === 'wind' ? 1 - e.timer / e.duration : 1)
  }
  if (c.foes.length < 2) document.getElementById('rival1').hidden = true
}
