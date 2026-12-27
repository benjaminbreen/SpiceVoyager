// Standard browser gamepad layout. Input is sampled once per display frame.
export class Pad {
  constructor() {
    this.down = []
    this.clear()
  }
  clear() {
    this.x = 0
    this.z = 0
    this.turn = 0
    this.tilt = 0
    this.guard = this.slow = this.sprint = this.ease = false
  }
  // `press` is told when the button can be held, and `release` when that one comes up.
  sample(mode, press, click, device, release) {
    const p = device ?? Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard')
    this.clear()
    if (!p) {
      if (this.down[2]) release?.()
      this.down = []
      return
    }
    let down = p.buttons.map((b) => b.pressed),
      edge = (i) => down[i] && !this.down[i]
    if (this.down[2] && !down[2]) release?.()
    const axis = (n) => (Math.abs(n) < 0.18 ? 0 : (Math.sign(n) * (Math.abs(n) - 0.18)) / 0.82)
    if (mode === 'play' || mode === 'fight') {
      this.x = axis(p.axes[0])
      this.z = -axis(p.axes[1])
      this.turn = axis(p.axes[2])
      this.tilt = axis(p.axes[3])
      this.slow = down[6]
      this.guard = !!down[3]
      this.sprint = !!down[10]
      this.ease = !!down[0]
      for (let [i, key] of [
        ' ',
        'shift',
        'f',
        'r',
        'q',
        'e',
        mode === 'fight' ? 'c' : null,
        'e',
        'm',
        'escape',
      ].entries()) {
        if (key && edge(i)) {
          press(key, true)
          break
        }
      }
      // D-pad left and right give the first and second order to the crew.
      if (edge(14)) press('1')
      else if (edge(15)) press('2')
    } else if (mode === 'caveTrial') {
      if (edge(1) || edge(9)) press('escape')
      else if (edge(0)) press(' ')
      else if (edge(2)) press('h')
      else if (edge(3)) press('r')
      else
        for (const [i, key] of ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].entries())
          if (edge(12 + i)) press(key)
    } else if (mode === 'title') {
      if (edge(14)) click('prev')
      else if (edge(15)) click('next')
      else if (edge(0)) press('enter')
      else if (edge(9)) click('settings')
      else if (edge(3)) click('atlas')
    } else {
      let choices = [
        ...document.querySelectorAll('#overlay button:not(:disabled),#overlay input,#overlay select'),
      ]
      let focused = document.activeElement,
        index = choices.indexOf(focused)
      if (edge(1) || edge(9)) press('escape')
      else if (edge(12) || edge(13))
        choices[index < 0 ? 0 : (index + (edge(12) ? -1 : 1) + choices.length) % choices.length]?.focus()
      else if (edge(0)) {
        if (index < 0) choices[0]?.focus()
        else focused.click()
      } else if (index >= 0 && (edge(14) || edge(15))) {
        const dir = edge(14) ? -1 : 1
        if (focused.type === 'range') focused.value = Number(focused.value) + dir * 5
        if (focused.tagName === 'SELECT')
          focused.selectedIndex = Math.min(
            focused.options.length - 1,
            Math.max(0, focused.selectedIndex + dir),
          )
        focused.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }
    this.down = down
  }
}
