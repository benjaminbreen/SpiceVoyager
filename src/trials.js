import { clamp, rng, TAU } from './world.js'
import { portsOfCall } from './commissions.js'

const { sin, cos, abs, floor, hypot } = Math
const range = (n) => Array.from({ length: n }, (_, i) => i)
const repeat = (n, fn) => range(n).map(fn).join('')
const pick = (random, values) => values[floor(random() * values.length)]
const letters = 'ABCD'
const titles = {
  echo: [
    'The Pepper Sample',
    'Split a sample. Accept hollow or full berries. Return any lot mixed with stone or cut stems.',
    'Split sample',
  ],
  prism: [
    'The Pilot’s Chart',
    'Tap a depth or use ↑ ↓. Follow the red line to check the landmark, then plot your course.',
    'Plot course',
  ],
  tide: [
    'The Salvage Dive',
    'Tap a parcel or swim with the arrows. Surface with Space before your breath runs out. Carry two at a time.',
    'Dive',
  ],
}

export function mountTrial(host, kind, seed, { sound, win, close, port = 0 }) {
  const [title, prompt, action] = titles[kind]
  const client = portsOfCall[port]
  host.innerHTML = `<section class="panel caveTrial" role="dialog" aria-labelledby="trial-heading">
    <div class="trialTitle"><div><div class="tag">${client.place} · <span data-progress></span></div><h2 id="trial-heading">${title}</h2></div>
      <button class="round" data-trial="close" aria-label="Leave trial" title="Leave trial (Esc)"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M5 19L19 5" stroke="currentColor" stroke-width="2"/></svg></button>
    </div>
    <div class="trialBoard"><div class="trialArt"></div><div class="trialTools"></div></div>
    <div class="trialCopy"><div class="trialStatus" role="status"></div><p class="caption">${prompt}</p></div>
    <div class="trialControls"><button data-trial="hint" title="Hint (H)">Hint</button>
      <button data-trial="retry" title="Retry (R)">Retry</button>
      <button class="main" data-trial="go" title="${action} (Space)">${action}</button></div>
  </section>`
  const root = host.firstElementChild
  const find = (selector) => root.querySelector(selector)
  const art = find('.trialArt'),
    go = find('[data-trial=go]'),
    tip = find('[data-trial=hint]')
  const status = (text) => {
    find('.trialStatus').textContent = text
  }
  const progress = (text) => {
    find('[data-progress]').textContent = text
  }
  const tools = find('.trialTools')
  const question = find('.trialCopy p')
  const play = (k, n) => sound.fire(k, n)
  let finished = false,
    removed = false,
    timer
  const finish = (text) => {
    finished = true
    status(text)
    root.classList.add('resolved')
    play('chime')
    timer = setTimeout(() => {
      if (!removed) win()
    }, 670)
  }
  const game = { echo: inspectPepper, prism: plotCourse, tide: recoverCargo }[kind]({
    seed,
    client,
    port,
    tools,
    question,
    art,
    go,
    tip,
    status,
    progress,
    play,
    finish,
  })
  function press(key) {
    if (removed || finished) return
    if (key === 'escape') return close()
    if (key === 'h' || key === 'shift') return game.hint()
    if (key === 'r') return game.retry()
    if (key === ' ' || key === 'enter' || key === 'e') return game.go()
    game.press(key)
  }
  root.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b || removed || finished) return
    if (e.detail) b.blur()
    const action = b.dataset.trial
    if (action) press({ close: 'escape', hint: 'h', retry: 'r', go: ' ' }[action])
    else game.click?.(b)
  }
  // Let tab users activate a focused button without also triggering the default action.
  root.onkeydown = (e) => {
    if (e.key.startsWith('Arrow')) e.target.blur()
    if ((e.key === ' ' || e.key === 'Enter') && e.target.matches('button:focus-visible')) e.stopPropagation()
  }
  return {
    press,
    destroy() {
      removed = true
      clearTimeout(timer)
      game.destroy?.()
      root.remove()
    },
  }
}

// Every scoop has the same volume. Hollow pepper and chopped stalks both
// weigh light, so the buyer needs to open a few of the dark pieces.
const evidence = {
  berry: ['Pale, solid kernels under wrinkled skins.', 'Sound pepper. The kernels fill their skins.', true],
  husk: ['Thin round skins with empty centres.', 'A hollow berry is still pepper.', true],
  grit: ['Grey chips scratch the dish.', 'These hard chips add weight to the lot.', false],
  stem: ['Straight fibres run through the broken pieces.', 'These cut stalks add bulk to the scoop.', false],
}

export function pepperLots(seed) {
  const random = rng(seed ^ 0x5592)
  const stock = ['berry', 'husk', 'grit', 'stem']
  return range(4).map(() => {
    const [kind] = stock.splice(floor(random() * stock.length), 1)
    const [finding, hint, accept] = evidence[kind]
    const weight = kind === 'berry' ? 0 : (kind === 'grit' ? 1 : -1) * (4 + floor(random() * 5))
    return { kind, finding, hint, accept, weight, seed: floor(random() * 1e6) }
  })
}

function grain(random, x, y, size, kind) {
  const wrinkle = repeat(11, (i) => {
    const a = (i * TAU) / 11
    const r = 8 + random() * 2.5
    return (i ? 'L' : 'M') + (cos(a) * r).toFixed(1) + ' ' + (sin(a) * r).toFixed(1)
  })
  const interior = {
    berry: '<path d="M-7 -2L-3 -7 4 -6 7 0 4 6 -3 7 -7 4Z" fill="#ecd299"/><circle r="4" fill="#fff1bd"/>',
    husk: '<path d="M-7 0Q-6 -11 2 -7L7 -3 8 4 0 8 -5 6Z" fill="#be956c"/><ellipse rx="5.5" ry="6" fill="#35231d"/>',
    stem: '<path d="M-13 -4L11 -6 13 3 -10 6Z" fill="#935028" stroke="#3c211b"/><path d="M-12 -1L10 -3 M-11 2L10 0 M-8 4L12 2" stroke="#f1b878"/>',
    grit: '<path d="M-10 -3L-1 -10 9 -4 7 7 -5 9Z" fill="#525358"/><path d="M-9 -3L-1 -9 3 -1 0 4Z" fill="#d9d5bd"/><path d="M-1 -9L9 -4 3 -1Z" fill="#848e8c"/>',
  }
  return `<g transform="translate(${x} ${y}) scale(${size}) rotate(${floor(random() * 160)})">
    <path d="${wrinkle}Z" fill="url(#pepper)" stroke="#261917" stroke-width="1.3"/>
    <path d="M-7 -3Q-6 -7 -2 -6M2 -8L3 -4 6 -5M-3 -1L-5 2 -2 5M2 1L5 4" stroke="#c6ab75" stroke-width="1.1" fill="none" opacity=".55"/>
    ${interior[kind] || ''}</g>`
}

function scoop(lot, split) {
  const random = rng(lot.seed)
  const angle = -lot.weight
  const lift = sin((angle * Math.PI) / 180) * 113
  const tray = repeat(75, (i) => {
    const a = i * 2.4
    const r = Math.sqrt(i) * 11
    return grain(random, 159 + cos(a) * r, 151 + sin(a) * r, 0.87 + 0.31 * random())
  })
  const scale = (
    x,
    y,
    sample,
  ) => `<g transform="translate(${x} ${y})"><g class="trialPan" style="--offset:${76 - y}px">
    <path d="M-58 100L0 0 58 100M0 0V101" stroke="#f1bd76" fill="none" stroke-width="2"/>
    <circle r="5" fill="#fbd785" stroke="#5b3221"/>
    <ellipse cy="103" rx="60" ry="12" fill="#724327" stroke="#fddc93" stroke-width="3"/>
    ${
      sample
        ? repeat(25, (j) => grain(random, ((j % 9) - 4) * 10, 99 - floor(j / 9) * 7 + random() * 4, 0.65))
        : '<path d="M-28 99L-22 65Q0 60 22 65L28 99Z" fill="url(#brass)" stroke="#431e14"/><ellipse cy="65" rx="22" ry="5" fill="#ffe598"/><rect x="-9" y="51" width="18" height="14" rx="5" fill="url(#brass)"/>'
    }
    <path d="M-62 101Q0 116 62 101Q44 132 0 130Q-45 132 -62 101Z" fill="url(#brass)" stroke="#814b30" stroke-width="2"/>
    <path d="M-58 106Q0 121 58 106" fill="none" stroke="#fff0a4" stroke-width="3"/>
   </g></g>`
  return `<svg viewBox="0 0 680 328" aria-hidden="true" class="${split ? '' : 'weighing'}">
    <defs>
      <radialGradient id="pepper" cx=".3" cy=".3"><stop stop-color="#806443"/><stop offset=".7" stop-color="#3b2d28"/><stop offset="1" stop-color="#180f14"/></radialGradient>
      <linearGradient id="brass"><stop stop-color="#95542e"/><stop offset=".24" stop-color="#ffdc8d"/><stop offset=".58" stop-color="#c48543"/><stop offset=".8" stop-color="#ffe78b"/><stop offset="1" stop-color="#81472c"/></linearGradient>
      <radialGradient id="cloth"><stop stop-color="#256968"/><stop offset="1" stop-color="#0b2c37"/></radialGradient>
      <pattern id="weave" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
        <rect width="12" height="12" fill="#8b512d"/><path d="M0 3H6M6 9H12M3 6V12M9 0V6" stroke="#eabd75" stroke-width="5"/>
      </pattern>
    </defs>
    <rect width="680" height="328" fill="url(#cloth)"/>
    ${repeat(14, (j) => repeat(8, (i) => `<path d="M${j * 52} ${i * 49}l7 -13 7 13 -7 13Z" fill="none" stroke="#8bd2b6" opacity=".13"/>`))}
    <rect x="8" y="8" width="664" height="312" fill="none" stroke="#ba8951"/>
    <rect x="13" y="13" width="654" height="302" fill="none" stroke="#cc9f62" stroke-dasharray="2 5"/>
    <circle cx="160" cy="160" r="133" fill="#061318" opacity=".6"/>
    <circle cx="159" cy="151" r="130" fill="url(#weave)" stroke="#522f24" stroke-width="5"/>
    <circle cx="159" cy="151" r="125" fill="none" stroke="#ffe298" stroke-width="8" stroke-dasharray="3 3"/>
    <circle cx="159" cy="151" r="115" fill="#bd7639" stroke="#99582e" stroke-width="6"/>
    <circle cx="159" cy="151" r="109" fill="url(#weave)" stroke="#f1bf75" stroke-width="3"/>
    ${tray}
    <g transform="translate(350 254) rotate(-24) scale(.77)">
      ${repeat(4, (i) => `<g transform="rotate(${-50 + 50 * i})"><path d="M0 0Q-38 -43 0 -72Q39 -39 0 0" fill="#477b4b" stroke="#122e24"/><path d="M0 0V-64M0 -13L-11 -35M0 -26L12 -43" stroke="#b7ba64" fill="none"/></g>`)}
      ${repeat(23, (i) => `<circle cx="${(i % 2) * 8 + 7 * sin(i * 0.28)}" cy="${i * 4}" r="5.6" fill="${i < 14 ? '#b84b2c' : '#85a34e'}" stroke="#492820"/>`)}
    </g>
    <g stroke="#422115" stroke-width="2" fill="url(#brass)">
      <path d="M460 268L476 65H493L510 268Z"/><path d="M421 279L428 266Q477 265 477 232H493Q494 265 542 266L549 279Z"/>
      <ellipse cx="485" cy="281" rx="68" ry="8"/><path d="M485 27L502 56 485 90 468 56Z"/>
      <g transform="translate(485 76) rotate(${angle})"><g class="trialBeam" style="--tilt:${-angle}deg"><path d="M-118 -3L-32 -8Q0 -18 32 -8L118 -3V4L32 7Q0 14 -32 7L-118 4Z"/>
      <path d="M-4 -5L0 -33 4 -5Z"/><circle r="9" fill="#9b4c30" stroke="#ffe392" stroke-width="3"/></g></g>
    </g>
    ${scale(372, 76 - lift, true)}${scale(598, 76 + lift, false)}
    ${
      split
        ? `<g class="trialCut"><rect x="42" y="213" width="236" height="88" rx="43" stroke="#b69054" stroke-width="4" fill="#f5e3ba"/>
      ${repeat(3, (i) => grain(random, 90 + i * 68, 257, 2.7, lot.kind))}</g>`
        : ''
    }
  </svg>`
}

function inspectPepper({ seed, client, art, tools, status, progress, play, finish, go, question }) {
  const lots = pepperLots(seed)
  go.insertAdjacentHTML('beforebegin', '<button data-return>Return ↓</button>')
  const reject = go.previousElementSibling
  let current, split
  const show = () => {
    const lot = lots[current]
    const balance = lot.weight < 0 ? 'Light' : lot.weight ? 'Heavy' : 'Level'
    progress(`Lot ${letters[current]} · ${current + 1} of 4`)
    art.innerHTML = scoop(lot, split)
    reject.hidden = !split
    if (!split) play('scale')
    status(split ? balance + ' · ' + lot.finding : balance + ' against the merchant’s weight')
    question.textContent = split
      ? 'Keep full or hollow berries. Return lots cut with stone or stems.'
      : `${client.client} wants pure pepper. Split a few pieces from the tray to check for fillers.`
    go.textContent = split ? 'Keep ↑' : 'Split sample'
    go.title = go.textContent + ' (Space)'
    tools.innerHTML = lots
      .map(
        (_, i) =>
          `<span class="${i < current ? 'done' : i === current ? 'now' : ''}">${i < current ? '✓' : letters[i]}</span>`,
      )
      .join('')
  }
  function retry() {
    current = 0
    split = false
    show()
  }
  function decide(accept) {
    if (!split) {
      split = true
      play('stamp', 0)
      show()
    } else if (accept !== lots[current].accept) {
      play('miss')
      status(lots[current].hint)
    } else if (current === 3) finish('The buyer accepts your grading')
    else {
      current++
      split = false
      show()
    }
  }
  retry()
  return {
    retry,
    go() {
      decide(true)
    },
    click(b) {
      if (b.hasAttribute('data-return')) decide(false)
    },
    press(k) {
      if (split && (k === 'arrowup' || k === 'arrowdown')) decide(k === 'arrowup')
    },
    hint() {
      if (!split) decide()
      status(lots[current].hint)
    },
  }
}

const landmarks = [
  { name: 'fort', x: 52, y: 47 },
  { name: 'palms', x: 340, y: 48 },
  { name: 'rocks', x: 628, y: 49 },
]
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
export function compassPoint(from, to) {
  const angle = Math.atan2(to.x - from.x, from.y - to.y)
  return compass[(8 + Math.round((angle * 8) / TAU)) % 8]
}

// The correct mark shares its bearing with a shoal, and the other deep
// sounding has a different bearing. Both observations matter on every leg.
export function pilotChart(seed) {
  const random = rng(seed ^ 0x533cca)
  return [166, 340, 514].map((x) => {
    const marks = [118, 200, 282].map((y) => ({ x: x + floor(random() * 19) - 9, y }))
    const options = landmarks.filter((land) => new Set(marks.map((m) => compassPoint(m, land))).size === 2)
    const land = pick(random, options)
    const bearings = marks.map((m) => compassPoint(m, land))
    const bearing = bearings.find((b, i) => bearings.indexOf(b) !== i)
    const shoal = pick(
      random,
      marks.filter((_, i) => bearings[i] === bearing),
    )
    const minimum = pick(random, [4, 5, 6])
    for (const m of marks)
      m.depth = m === shoal ? minimum - pick(random, [1, 2]) : minimum + floor(random() * 4)
    return { marks, land, bearing, minimum }
  })
}

export function safeMark(leg) {
  return leg.marks.findIndex((m) => m.depth >= leg.minimum && compassPoint(m, leg.land) === leg.bearing)
}

function coastline(seed) {
  const random = rng(seed)
  const contour = (offset) => {
    const shore = rng(seed)
    return (
      'M0 0H680V65' +
      repeat(69, (i) => {
        const x = 680 - 10 * i
        return `L${x} ${floor(55 + offset + 10 * sin(x / 42) + 6 * cos(x / 13) + 8 * shore())}`
      }) +
      'Z'
    )
  }
  const waves = repeat(
    160,
    () =>
      `<path d="M${floor(random() * 680)} ${floor(random() * 326)}q3 -4 6 0t6 0" stroke="#7a7354" fill="none" opacity=".31"/>`,
  )
  return `<svg viewBox="0 0 680 328" aria-hidden="true" class="trialCoast">
    <defs>
      <radialGradient id="vellum"><stop stop-color="#fcefc3"/><stop offset=".78" stop-color="#f8dfac"/><stop offset="1" stop-color="#dfbb7d"/></radialGradient>
      <pattern id="hills" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="5" height="5" fill="#9d9955"/><path d="M0 0V5" stroke="#534f36" stroke-width="1.3"/>
      </pattern>
    </defs>
    <rect width="680" height="328" fill="url(#vellum)"/>${waves}
    <g stroke="#895333" stroke-width=".6" opacity=".4">
      ${repeat(28, (i) => `<path d="M62 272h800" transform="rotate(${(i * 360) / 28} 62 272)"/>`)}
    </g>
    <path d="${contour(20)}" fill="#79ada1" opacity=".45"/>
    ${repeat(3, (i) => `<path d="${contour(i * 5 + 4)}" stroke="#506962" fill="none" stroke-width=".6"/>`)}
    <path d="${contour(0)}" fill="#d3b367" stroke="#59341f" stroke-width="2"/>
    <path d="${contour(-7)}" fill="url(#hills)" opacity=".88"/>
    <g transform="translate(52 47)" stroke="#5b321e" stroke-width="1.7">
      <path d="M-26 4V-13H23V4Z" fill="#ecb679"/>
      ${[-20, 17].map((x) => `<path transform="translate(${x} 0)" d="M-7 3V-26H-3V-22H2V-26H7V3Z" fill="#fcdfac"/>`).join('')}
      <path d="M-6 4V-4C-6 -12 4 -12 4 -4V4Z" fill="#613525"/>
      <path d="M-20 -24V-39L-3 -34L-20 -30Z" fill="#bd4028"/>
    </g>
    <g transform="translate(340 48)">
      ${[-20, 0, 24]
        .map(
          (x) => `<g transform="translate(${x} 0) rotate(${x * 0.74})">
        <path d="M0 7Q-5 -10 1 -25" stroke="#553721" stroke-width="4" fill="none"/>
        ${repeat(5, (j) => `<path d="M0 -24Q-11 -37 -20 -18Q-9 -25 0 -24Z" transform="rotate(${j * 54 - 28} 0 -24)" stroke="#264536" fill="#326343"/>`)}
      </g>`,
        )
        .join('')}
    </g>
    <g transform="translate(628 49)" stroke="#503724" stroke-width="1.6">
      <path d="M-43 6L-15 -38 8 3ZM-8 4L14 -28 35 5Z" fill="#e4ad72"/>
      ${repeat(7, (j) => `<path d="M-15 -36l${j * 3} 38 M14 -26l${j * 2.7} 30"/>`)}
    </g>
    ${landmarks.map(({ x, y, name }) => `<circle cx="${x}" cy="${y}" r="4" fill="#982f20" stroke="#ffffd8"/><text x="${x}" y="${y + 34}" text-anchor="middle" font-size="18" font-family="Caslon" font-style="italic" fill="#3b2719" stroke="#fce5b5" stroke-width="5" paint-order="stroke">${name}</text>`).join('')}
    <g transform="translate(62 268)" stroke="#5d4730">
      <circle r="34" stroke-width="4" stroke-dasharray="1 4" fill="#fbe3af"/>
      <circle r="31" fill="none"/>
      ${repeat(
        8,
        (i) => `<g transform="rotate(${i * 45}) scale(${i % 2 ? 0.66 : 1})">
        <path d="M0 0L-6 -6 0 -30 6 -6Z" fill="${i === 0 ? '#a72b22' : '#195559'}"/>
        <path d="M0 0V-30L6 -6Z" fill="#fff1b9"/>
      </g>`,
      )}
      <text y="-40" font-size="17" text-anchor="middle" fill="#6e2619" stroke="none">N</text>
    </g>
    <g transform="translate(618 215)" fill="#517854">
      <path d="M-37 -28Q3 -47 20 -31Q66 -7 33 30T-22 19L-34 5 -48 1Z" stroke="#589f8e" stroke-width="10"/>
      <path d="M-36 -25Q3 -44 16 -29Q62 -6 28 26T-20 16L-30 3 -44 -1Z" fill="url(#hills)" stroke="#704421"/>
      ${repeat(4, (i) => `<path transform="translate(${i * 11 - 20} ${6 * sin(i * 2)})" fill="#fceabe" stroke="#54321c" d="M-6 2V-11L0 -18 6 -11V2ZM-6 -11H6L0 -18Z"/>`)}
      <text y="63" text-anchor="middle" font-size="18" font-family="Caslon" font-style="italic" fill="#4b3626">Roadstead</text>
    </g>
    <rect x="5" y="5" width="670" height="318" fill="none" stroke="#6e4622" stroke-width="2"/>
    <rect x="9" y="9" width="662" height="310" fill="none" stroke="#724421"/>
  </svg>`
}

function plotCourse({ seed, art, tools, progress, status, play, finish }) {
  const legs = pilotChart(seed)
  const start = { x: 65, y: 182 }
  let leg, selected
  art.innerHTML = coastline(seed) + '<div class="trialMarks"></div>'
  const overlay = art.querySelector('.trialMarks')
  function show(message) {
    const { land, marks, bearing, minimum } = legs[leg]
    const target = marks[selected]
    const path = [start, ...legs.slice(0, leg).map((l) => l.marks[safeMark(l)])]
    const boat = path.at(-1)
    const coord = (m) => `${m.x},${m.y}`
    overlay.innerHTML =
      `<svg viewBox="0 0 680 328" aria-hidden="true">
      <path d="M${path.map(coord).join('L')}" fill="none" stroke="#154d50" stroke-width="4" stroke-dasharray="3 5"/>
      <path d="M${coord(boat)}L${coord(target)}" stroke="#743e2a" stroke-dasharray="7 6" stroke-width="2"/>
      <path d="M${coord(target)}L${coord(land)}" stroke="#b43828" stroke-width="2.5" opacity=".82"/>
      <g transform="translate(${coord(boat)})" stroke="#502d17" stroke-width="1.6" fill="#fff4ce">
       <path d="M-31 -6L-18 7H18L34 -9Q0 0 -31 -6" fill="#90472a"/>
       <path d="M-3 -6V-49L-30 -15Z M0 -45Q20 -35 23 -9L0 -6Z"/>
       <path d="M-3 -47L-15 -42L-3 -39" fill="#933325"/>
       <path d="M-20 12H13 M-34 9H-24M17 9H31" stroke="#24706a"/>
      </g></svg>` +
      marks
        .map(
          (m, i) =>
            `<button data-mark="${i}" aria-pressed="${i === selected}" aria-label="${letters[i]}, ${m.depth} fathoms" style="left:${m.x / 6.8}%;top:${m.y / 3.28}%">${letters[i]} · ${m.depth}</button>`,
        )
        .join('')
    tools.textContent = `${letters[selected]} · ${target.depth} fathoms · ${land.name} to the ${compassPoint(target, land)}`
    progress(`Leg ${leg + 1} of 3`)
    status(message || `Keep the ${land.name} ${bearing} in at least ${minimum} fathoms.`)
  }
  function select(i) {
    selected = (i + 3) % 3
    play('click')
    show()
  }
  function retry() {
    leg = 0
    selected = 1
    show()
  }
  retry()
  return {
    retry,
    click(b) {
      select(Number(b.dataset.mark))
    },
    press(key) {
      if (['arrowleft', 'arrowup'].includes(key)) select(selected - 1)
      if (['arrowright', 'arrowdown'].includes(key)) select(selected + 1)
    },
    go() {
      const course = legs[leg]
      if (safeMark(course) !== selected) {
        play('miss')
        const shallow = course.marks[selected].depth < course.minimum
        show(
          shallow
            ? `Too shallow. Find ${course.minimum} fathoms or more.`
            : `Wrong bearing. Keep the ${course.land.name} ${course.bearing}.`,
        )
      } else if (leg === 2) finish('You reach the anchorage')
      else {
        play('paper')
        leg++
        selected = 1
        show()
      }
    },
    hint() {
      selected = safeMark(legs[leg])
      show(`Mark ${letters[selected]} gives you both depth and bearing.`)
    },
  }
}

const column = (n) => 90 + n * 125
const level = (n) => 84 + n * 94
const capacity = 2,
  deliveries = 4

export function salvage(seed) {
  const random = rng(seed ^ 0xc43f)
  const parcels = range(5).map((i) => {
    const row = pick(random, [1, 2])
    return { col: i, row, x: column(i), y: level(row) }
  })
  const col = pick(random, [1, 2, 3])
  const row = 3 - parcels[col].row
  parcels.push({ col, row, x: column(col), y: level(row) })
  return {
    parcels,
    x: column(2),
    y: level(0),
    col: 2,
    row: 0,
    boat: column(2),
    time: 0,
    air: 1,
    current: random() * TAU,
    dive: 0,
    wet: false,
    net: [],
    ashore: [],
    result: '',
    guide: false,
    facing: 1,
  }
}

export function steer(s, col, row) {
  if (s.result) return
  s.row = clamp(row, 0, 2)
  s.col = clamp(col, 0, 4)
  if (!s.wet && s.row) {
    s.dive++
    s.wet = true
  }
}

function stream(s, y) {
  return 44 * sin(s.current + s.time * 1.36 + y / 79) * (s.guide ? 0.42 : 1)
}

function closestCargo(s) {
  return s.parcels
    .filter((p) => !s.ashore.includes(p) && !s.net.includes(p))
    .sort((a, b) => hypot(a.x - s.x, a.y - s.y) - hypot(b.x - s.x, b.y - s.y))[0]
}

export function advanceSalvage(s, dt) {
  if (s.result) return
  s.time += dt
  const dx = column(s.col) - s.x,
    dy = level(s.row) - s.y
  const speed = 161 - s.net.length * 16
  const step = Math.min(5.8, speed / Math.max(1, hypot(dx, dy)))
  s.x += (dx * step + (s.wet ? stream(s, s.y) : 0)) * dt
  s.y += dy * step * dt
  s.boat += (s.x - s.boat) * dt * 1.9
  if (abs(dx) > 9) s.facing = Math.sign(dx)
  if (!s.wet) return
  s.air -= dt / (s.guide ? 12 : 8.5)
  if ((!s.row && s.y < level(0) + 7) || s.air <= 0) {
    const rescued = s.air <= 0
    if (!rescued) s.ashore.push(...s.net)
    s.net = []
    s.wet = false
    s.air = 1
    s.row = 0
    s.y = level(0)
    if (s.ashore.length >= deliveries) s.result = 'won'
    else if (s.dive === 3) s.result = 'short'
    return rescued ? 'rescued' : 'surfaced'
  }
  const parcel = s.parcels.find((p) => p.col === s.col && p.row === s.row)
  if (
    parcel &&
    s.net.length < capacity &&
    !s.ashore.includes(parcel) &&
    !s.net.includes(parcel) &&
    hypot(s.x - parcel.x, s.y - parcel.y) < 21
  ) {
    s.net.push(parcel)
    return 'picked'
  }
}

function drawSalvage(c, s, port) {
  const { time: t } = s
  const line = (color, width, ...points) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.stroke()
  }
  const shape = (color, ...points) => {
    c.fillStyle = color
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fill()
  }
  const disc = (x, y, r, color) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fill()
  }
  const wash = (top, bottom, colors) => {
    const g = c.createLinearGradient(0, top, 0, bottom)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    c.fillStyle = g
    c.fillRect(0, top, 680, bottom - top)
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  wash(0, 67, ['#ee985d', '#ffeaa2'])
  disc(535, 38, 30, '#fff7c4')
  for (let i = 0; i < 3; i++) {
    const path = range(70).map((j) => [j * 10, 39 + i * 9 + 10 * sin(j * 0.25 + i) + 4 * sin(j * 0.7)])
    shape(['#bb7154', '#8e6454', '#3a5555'][i], [0, 70], ...path, [690, 70])
  }
  if (port) {
    // Quayside warehouses on the Mandovi and the Indus.
    for (let i = 0; i < 8; i++) {
      const x = 410 + i * 28
      const y = 39 + 8 * sin(i * 2)
      c.fillStyle = i % 2 ? '#b47c53' : '#cb995e'
      c.fillRect(x, y, 27, 64 - y)
      shape('#733f32', [x - 2, y], [x + 13, y - (port === 1 ? 12 : 2)], [x + 29, y])
      c.fillStyle = '#48322a'
      c.fillRect(x + 8, y + 4, 8, 63 - y - 4)
    }
  }
  for (const x of [14, 33, 38, 74, 86, 105, 587, 606, 639, 660]) {
    const y = 25 + 9 * sin(x)
    line('#293c37', 2, [x, 64], [x - 4, y + 12], [x - 2, y])
    for (let j = -2; j <= 2; j++) {
      shape('#293c37', [x - 2, y], [x + j * 5, y - 10 + abs(j) * 3], [x + j * 8, y - 9 + abs(j) * 7])
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = 179 + i * 25 + sin(t * 0.6 + i) * 19,
      y = 13 + i * 5,
      wing = 5 * sin(t * 4 + i)
    line('#654b3a', 1.3, [x - 6, y + wing], [x, y + 2], [x + 6, y + wing])
  }
  const waters = [
    ['#72d7bd', '#128f97', '#135174', '#09263e'],
    ['#83c4a1', '#306f70', '#184956', '#082d3b'],
    ['#b8b175', '#5d8677', '#376261', '#1c3640'],
  ]
  wash(63, 328, waters[port])
  for (let i = 0; i < 9; i++) {
    const x = i * 94 + 15 * cos(t * 0.65 + i)
    shape('#f3ffc620', [x, 63], [x + 42, 63], [x - 22, 315], [x - 137, 315])
    shape('#fffede14', [x + 50, 63], [x + 55, 63], [x - 12, 315], [x - 23, 315])
  }
  for (let i = 0; i < 76; i++) {
    const x = (i * 161 + t * 6) % 680
    line('#edffdf95', 1 + (i % 2), [x, 64 + (i % 6) * 2], [x + 11 * cos(i), 64 + (i % 6) * 2])
    disc(x, 315 - ((i * 123 + t * 9) % 227), 0.8 + (i % 7) * 0.15, '#ccffe28a')
  }
  for (let j = 0; j < 3; j++) {
    const y = 133 + j * 49,
      flow = stream(s, y)
    for (let i = 0; i < 6; i++) {
      const x = 44 + i * 120 - 32 * cos(s.current + t * 1.36 + y / 79)
      const v = y + 5 * sin(i + j * 2)
      line('#c2fdea75', 1.6, [x - flow * 0.8, v], [x, v])
      line('#c2fdea75', 1.6, [x - Math.sign(flow) * 5, v - 3], [x, v], [x - Math.sign(flow) * 5, v + 3])
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = 659 - ((i * 41 + 24 * t) % 710),
      y = 102 + 18 * i + 13 * sin(t * 2 + i)
    shape(
      '#073a4ba6',
      [x - 12, y],
      [x - 2, y - 5],
      [x + 8, y],
      [x + 15, y - 6],
      [x + 14, y + 5],
      [x + 7, y + 1],
      [x - 3, y + 5],
    )
  }
  for (let i = 0; i < 3; i++) {
    const bottom = range(71).map((j) => [
      j * 10,
      260 + 25 * i + 13 * sin(j * 0.17 + 2 * i) + 6 * sin(j * 1.3),
    ])
    shape(['#06273c52', '#538c79', '#173f4c'][i], [0, 330], ...bottom, [700, 330])
  }
  // The cargo is scattered among the ribs of the stranded hull.
  c.save()
  c.translate(343, 287)
  c.rotate(-0.09)
  for (let i = -5; i <= 5; i++) {
    const x = i * 28
    line('#4e3430', 10, [x + 24, 13], [x, -8], [x - 7, -53 - 24 * sin(i * 3.9)])
    line('#996241', 3, [x + 1, -12], [x - 6, -53 - 24 * sin(i * 3.9)])
  }
  for (let i = 0; i < 4; i++) {
    const y = i * 11
    line('#432e29', 11, [-170 + y, -54 + y], [3, -21 + y], [163 - y, -36 + y])
    line('#93674d', 2, [-170 + y, -58 + y], [3, -25 + y], [163 - y, -40 + y])
  }
  c.restore()
  for (let i = 0; i < 34; i++) {
    const x = 19 * i + 22 * sin(i * 3),
      y = 311 + 12 * sin(i)
    for (let j = -2; j < 3; j++) {
      const tip = y - 13 - abs(24 * sin(i + j))
      const color = i % 4 ? '#229579' : '#d47245'
      const top = x + j * 8 + 4 * sin(t * 2 + i)
      line(color, 4, [x, y], [x + j * 3, y - 11], [top, tip])
      disc(top, tip, 2.6, i % 4 ? '#7cc078' : '#ffbc6e')
    }
  }
  function parcel(x, y, scale) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.rotate(0.09)
    shape('#9c4325', [-20, -10], [12, -15], [21, -7], [18, 13], [-14, 16], [-22, 9])
    shape('#df913e', [-14, -5], [20, -7], [18, 12], [-15, 15])
    shape('#ffcb70', [-20, -10], [12, -15], [21, -7], [-14, -5])
    for (const x of [-9, 8]) {
      line('#64311f', 4, [x - 6, -11], [x, -6], [x - 1, 13])
      line('#ffecb1', 2, [x - 6, -11], [x, -6], [x - 1, 13])
    }
    line('#fff1b7', 2, [-19, -1], [-14, 5], [18, 3])
    disc(0, 4, 4, '#a0271e')
    c.restore()
  }
  for (const p of s.parcels) {
    if (s.ashore.includes(p) || s.net.includes(p)) continue
    parcel(p.x, p.y, 1)
  }
  if (s.wet) {
    const x = column(s.col),
      y = level(s.row)
    c.beginPath()
    c.strokeStyle = '#fff3b9'
    c.lineWidth = 2
    c.setLineDash([4, 5])
    c.arc(x, y, 29, 0, TAU)
    c.stroke()
    if (s.guide) line('#fff3b9', 1.5, [s.x, s.y], [x, y])
    c.setLineDash([])
  }
  c.save()
  c.translate(s.boat, 63 + 2 * sin(t * 2.6))
  c.rotate(0.018 * sin(t * 3))
  shape('#452321', [-74, -26], [-42, -10], [47, -10], [76, -25], [50, 2], [-42, 2])
  line('#b46838', 4, [-62, -18], [-34, -5], [46, -6], [67, -18])
  line('#ebc87a', 2, [-70, -25], [-40, -11], [47, -11], [72, -23])
  line('#4a2c22', 3, [26, -10], [26, -57])
  shape('#ac3c2d', [26, -57], [52, -52 + sin(7 * t) * 3], [26, -46])
  line('#725238', 1, [-48, -15], [26, -56], [59, -17])
  for (let i = 0; i < s.ashore.length; i++) parcel(-34 + i * 14, -16, 0.35)
  disc(-11, -32, 6, '#733b29')
  line('#ece2bc', 9, [-11, -25], [-9, -14])
  line('#832e27', 4, [-16, -35], [-6, -35])
  line('#57372b', 2, [-16, -21], [9, -21], [18, 11])
  c.restore()
  // Stroke and kick around the shoulder and hip as the swimmer changes depth.
  c.save()
  c.translate(s.x, s.y + sin(t * 5) * 2)
  c.scale(s.facing, 1)
  const angle = s.wet ? Math.atan2(level(s.row) - s.y, 43 + abs(column(s.col) - s.x)) : -1.38
  c.rotate(angle)
  const kick = sin(t * (s.wet ? 7 : 3))
  for (const sign of [-1, 1]) {
    const skin = sign < 0 ? '#62332b' : '#a45934'
    const k = sign * kick
    line(skin, 6, [-8, 0], [-22, k * 7 + 4], [-35, k * 11], [-40, k * 11 + 3])
    line(skin, 5, [8, sign * 4], [15, sign * (12 - 5 * k)], [26 + 6 * k, sign * 6])
  }
  line('#172c40', 13, [-13, 0], [-5, 0])
  line('#f6d8a2', 13, [-4, 0], [9, 0])
  line('#b63f26', 5, [-5, -6], [-5, 6])
  disc(18, -1, 7, '#8c4932')
  line('#291e21', 5, [12, -3], [16, -7], [21, -6])
  line('#f5c072', 2, [14, -3], [23, -4])
  for (let i = 0; i < s.net.length; i++) parcel(-7 + i * 13, 12, 0.38)
  c.restore()
}

function recoverCargo({ seed, port, client, art, tools, question, progress, status, play, finish, go, tip }) {
  art.innerHTML = '<canvas width="1360" height="656" aria-label="Swim to the tied parcels"></canvas>'
  const canvas = art.querySelector('canvas'),
    c = canvas.getContext('2d')
  c.scale(2, 2)
  tools.innerHTML =
    '<label>Breath <meter min="0" max="1" low=".35" optimum="1"></meter></label><strong></strong>'
  const breath = tools.querySelector('meter')
  const haul = tools.querySelector('strong')
  let s, frame, last
  function message(note) {
    const carried = s.net.length
    progress(`${s.ashore.length} / 4 aboard · ${s.dive} / 3 dives`)
    tip.textContent = s.guide ? 'Guide on' : 'Hint'
    tip.setAttribute('aria-pressed', String(s.guide))
    go.textContent = s.result ? 'Try again' : s.wet ? 'Surface' : 'Dive'
    go.title = go.textContent + ' (Space)'
    haul.textContent = `Carrying ${carried} / 2`
    status(
      note ||
        (s.result
          ? 'The boat has to leave. Try another run.'
          : !s.wet
            ? `${client.client} needs four parcels in three dives.`
            : carried === 2
              ? 'Both hands full. Surface now.'
              : carried
                ? 'One parcel. Take another or surface.'
                : 'Swim to a tied parcel.'),
    )
    question.textContent = s.guide
      ? 'The guide slows the current and gives you more time. Tap Surface or press Space to return.'
      : 'Tap a parcel or steer with the arrows. Tap Surface or press Space before your breath runs out.'
  }
  function render() {
    breath.value = s.air
    canvas.dataset.carried = s.net.length
    canvas.dataset.aboard = s.ashore.length
    drawSalvage(c, s, port)
  }
  function animate(now) {
    const dt = clamp((now - last) / 1000, 0, 0.08)
    last = now
    const before = s.air
    const event = advanceSalvage(s, dt)
    if (before >= 0.33 && s.air < 0.33) {
      play('miss')
      status('Low on breath. Surface now.')
    }
    if (event === 'picked') play('pluck', s.net.length + 1)
    if (event === 'surfaced') play('splash', { kind: 'stroke', side: s.facing, power: 0.87 })
    if (event === 'rescued') play('miss')
    if (event)
      message(event === 'rescued' && !s.result ? 'The crew pulled you up. This haul slipped away.' : '')
    render()
    if (s.result === 'won') return finish('Four parcels safe aboard')
    if (!s.result) frame = requestAnimationFrame(animate)
  }
  function retry() {
    cancelAnimationFrame(frame)
    const guide = s?.guide || false
    s = salvage(seed)
    s.guide = guide
    message()
    render()
    last = performance.now()
    frame = requestAnimationFrame(animate)
  }
  function target(col, row) {
    if (s.result) return
    if (!s.wet && row > 0) play('splash', { kind: 'plunge', side: s.facing, power: 1 })
    steer(s, col, row)
    message()
  }
  canvas.onpointerdown = (e) => {
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) * 680) / rect.width
    const y = ((e.clientY - rect.top) * 328) / rect.height
    target(Math.round((x - column(0)) / 125), Math.round((y - level(0)) / 94))
  }
  retry()
  return {
    retry,
    go() {
      if (s.result) return retry()
      if (s.wet) return target(s.col, 0)
      const p = closestCargo(s)
      target(p.col, p.row)
    },
    hint() {
      s.guide = !s.guide
      message()
    },
    press(k) {
      const dx = { arrowleft: -1, arrowright: 1 }[k] || 0
      const dy = { arrowup: -1, arrowdown: 1 }[k] || 0
      if (dx || dy) target(s.col + dx, s.row + dy)
    },
    destroy() {
      cancelAnimationFrame(frame)
    },
  }
}
