const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export function battleHUD(g, view, set, touch, pad) {
  const c = g.fight
  const mouse = !!g.previewAim || !!g.windup
  const evade = touch ? 'Dodge' : pad ? 'B' : 'Space',
    guard = touch ? 'Guard' : mouse ? 'RMB' : pad ? 'Y' : 'R',
    strike = touch ? 'Hit' : pad ? 'X' : 'F'
  const target = c.target
  const threat = c.foes.find((e) => e.hp && (e.mode === 'wind' || (e.mode === 'strike' && !e.connected)))
  const buttons = pad ? ['X', 'B', 'Y', 'LB', 'RB'] : ['F', 'Space', 'R', 'Q', 'E']
  if (mouse) {
    buttons[0] = 'LMB'
    buttons[2] = 'RMB'
    buttons[3] = 'MMB'
    buttons[4] = 'Wheel'
  }
  const round = 'Round ' + (c.round + 1) + ' / ' + c.waves.length
  set(
    'status',
    '<div class="fightCard"><header>' +
      round +
      '<b>' +
      c.score +
      '</b></header><div class="vigor">' +
      Array.from({ length: 8 }, (_, i) => '<i class="' + (i < c.hp ? 'full' : '') + '"></i>').join('') +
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
            '<span><kbd>' +
            b +
            '</kbd> ' +
            ['Hit', 'Dodge', 'Guard', c.lock ? 'Free' : 'Lock', 'Switch'][i] +
            '</span>',
        )
        .join(''),
    )
  const notice = c.result
    ? c.win
      ? 'Road clear'
      : 'Down'
    : !c.started
      ? touch
        ? 'Move to begin · hold Guard or tap Dodge'
        : mouse
          ? 'Click to strike · hold to charge'
          : 'Move to begin · hold ' + guard + ' to guard'
      : c.between
        ? 'Next round · +1 health'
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
    let y = clamp(p.y, 58, innerHeight - 83)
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
      : e.mode === 'stagger'
        ? 'Open'
        : e.spec.name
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
