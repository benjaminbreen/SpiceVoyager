// An engraved scene for each port, with one thing in it that moves. The movement
// is in scenes.css. Ink, paper and gold come from the page: currentColor, --ws
// and --wax. A part that turns is drawn round its own origin and then moved into
// place, so that it turns about the right point.
const ink = 'currentColor',
  paper = 'var(--ws)',
  gold = 'var(--wax)'
const SEA = 128
const { sin, cos, PI, round, max } = Math
const f = (v) => +v.toFixed(1)
const copies = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
// The same uneven line every time a scene is drawn.
const chance = (k) => {
  const v = sin(k * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}
const jog = (k, by) => (chance(k) - 0.5) * 2 * by

const fill = (d, color = ink) => `<path d="${d}" fill="${color}" stroke="none"/>`
// Its length counts as 1, so that it can be drawn from end to end.
const line = (d, w = 1.2, color = ink) =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" pathLength="1"/>`
// A line with a margin of paper, for rigging in front of the sun.
const rig = (d, w = 1.2) => line(d, w + 2.2, paper) + line(d, w)
// White line: cut out of the ink.
const cut = (d, w = 1) => line(d, w, paper)
// Ink with a margin of paper round it, to stand clear of what is behind.
const clear = (d, color = ink, w = 3) =>
  `<path d="${d}" fill="${color}" stroke="${paper}" stroke-width="${w}" paint-order="stroke"/>`
const at = (x, y, html, scale = 1, flip = false) =>
  `<g transform="translate(${f(x)} ${f(y)})${scale !== 1 || flip ? ` scale(${flip ? -scale : scale} ${scale})` : ''}">${html}</g>`
const moving = (name, html, style = '') => `<g class="${name}"${style ? ` style="${style}"` : ''}>${html}</g>`

// ── Sky ──
const sun = (x, y, r, from = -100, to = 100) => {
  const n = round((to - from) / 5)
  return at(
    x,
    y,
    `<g class="dawn" stroke="${gold}" stroke-width="1.5">${copies(n + 1, (k) => {
      const long = k % 2 ? 6 + jog(k, 1) : 14 + jog(k, 2.5)
      return `<path d="M0-${f(r + 6)}v-${f(long)}" transform="rotate(${f(from + k * 5)})"/>`
    })}</g><circle r="${r}" fill="${gold}" stroke="none"/><g stroke="${paper}">${copies(11, (k) => {
      const y = 1 + k * (r / 11)
      return `<path stroke-width="${f(0.8 + k * 0.13)}" d="M-${f(r + 1)} ${f(y)}H${f(r + 1)}"/>`
    })}</g>`,
  )
}
const bird = (x, y, s = 1) =>
  line(`M${x} ${y}q${5 * s} ${-3.4 * s} ${7 * s} ${2 * s}q${2 * s}-${5 * s} ${8 * s}-${4.6 * s}`, 1.7)
// Distant ground: a pale wash with a few strokes down its slopes.
const far = (d, strokes = '') =>
  `<path d="${d}" fill="${ink}" opacity=".13" stroke="none"/>${strokes ? `<g opacity=".5">${line(strokes, 0.9)}</g>` : ''}`

const head = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" stroke="${paper}" stroke-width="2.4" paint-order="stroke"/>`

// ── Water ──
// Rows of short waves, narrowing toward the foot. Alternate rows drift apart.
const waves = (x, half, seed = 0, y = SEA + 7, rows = 8) => {
  const row = (k) => {
    const reach = half * (1 - (k / rows) ** 1.7 * 0.82) + jog(seed + k * 7, 7),
      n = max(2, round((2 * reach) / 22))
    let d = `M${f(x - reach + jog(seed + k * 3, 9))} ${f(y + k * 4.8)}`
    for (let j = 0; j < n; j++)
      d +=
        chance(seed + k * 31 + j * 5) > 0.88 && j && j < n - 1
          ? 'm22 0'
          : `q5.5 ${(j + k) % 2 ? -1.9 : -3.1} 11 0t11 0`
    return line(d, k % 3 ? 1.1 : 1.8)
  }
  const every = (odd) => copies(rows, (k) => (k % 2 === odd ? row(k) : ''))
  return moving('tide', every(0)) + moving('tide back', every(1))
}
// The edge of the land, solid on the shore and feathering out into the water.
const shore = (left, right, y = SEA, seed = 0) =>
  fill(
    `M${left} ${y + 1}q${(right - left) / 4}-3 ${(right - left) / 2}-2t${(right - left) / 2} 2l-14 3H${left + 16}Z`,
  ) +
  line(
    copies(4, (k) => {
      const a = left - 12 + k * 9 + jog(seed + k, 10),
        b = right + 14 - k * 8 + jog(seed + k + 9, 10)
      return `M${f(a)} ${f(y + 1.4 + k * 1.9)}H${f(b)}`
    }),
    1.1,
  )

// ── Trees ──
const frond = 'M0 0Q7-19 31-22Q24-16 20-15L22-19 16-13 17-17 12-9 12-14 7-6 7-10Z'
const palm = (x, y, s, flip = false) =>
  at(
    x,
    y,
    fill('M0 0Q7-39-5-79Q10-39 5 0Z') +
      cut(
        copies(7, (k) => `M${f(1.5 + sin(k / 2.4) * 1.6)} ${-10 - k * 9}h4`),
        0.8,
      ) +
      at(
        -5,
        -78,
        moving(
          'sway',
          [-108, -77, -43, -12, 19, 52, 87, 127, 150]
            .map((a, j) => `<g transform="rotate(${a}) scale(${j % 2 ? 0.8 : 1})">${fill(frond)}</g>`)
            .join(''),
          `--n:${f(chance(x) * 4)}`,
        ),
      ),
    s,
    flip,
  )
// The palmyra of the Coromandel coast has a straight trunk and stiff fans.
const palmyra = (x, y, s) =>
  at(
    x,
    y,
    fill('M-2.6 0L-1.6-58H1.6L2.6 0Z') +
      at(
        0,
        -60,
        moving(
          'sway',
          copies(9, (k) => {
            const stalk = k % 2 ? 7 : 11
            return `<g transform="rotate(${-132 + k * 33})">${line(`M0 0V-${stalk}`, 1.4)}${fill(`M0-${stalk - 1}L-6.6-${stalk + 6}l2.6 0-.6-3 3 2.2L0-${stalk + 12}l1.6-4.8 3-2.2-.6 3 2.6 0Z`)}</g>`
          }),
          `--n:${f(chance(x) * 4)}`,
        ),
      ),
    s,
  )
const baobab = (x, y, s) =>
  at(
    x,
    y,
    fill(
      'M-11 0Q-7-8-8-20Q-9-28-14-34L-10-35Q-6-31-4-27Q-3-36-6-45L-3-45Q0-37 1-28Q4-34 9-40L12-38Q8-30 8-21Q8-8 12 0Z',
    ) +
      line('M-12-34-24-41M-19-38-22-48M-5-44-12-54M-4-44 1-57M10-39 22-46M16-42 18-53M11-33 25-35', 2) +
      copies(13, (k) => {
        const [u, v] = [
          [-25, -42],
          [-29, -38],
          [-22, -50],
          [-16, -47],
          [-12, -56],
          [-5, -53],
          [2, -59],
          [7, -52],
          [18, -55],
          [23, -48],
          [27, -42],
          [27, -35],
          [11, -46],
        ][k]
        return `<ellipse cx="${u}" cy="${v}" rx="${f(5.4 + jog(k, 1.3))}" ry="3.1" fill="${ink}" stroke="none"/>`
      }) +
      cut('M-4-3Q-2-14-4-24M1-2Q3-13 2-24M6-4Q4-14 6-22', 0.9),
    s,
  )
const reeds = (x, y, n, seed = 0) =>
  line(
    copies(n, (k) => {
      const lean = jog(seed + k, 7),
        tall = 13 + chance(seed + k * 3) * 15
      return `M${f(x + k * 3.4)} ${y}q${f(lean / 4)}-${f(tall * 0.6)} ${f(lean)}-${f(tall)}`
    }),
    1.4,
  )

// ── Buildings ──
const panes = (x, y, w, h, across, down, long = 3) =>
  cut(
    copies(down, (j) =>
      copies(
        across,
        (i) => `M${f(x + ((i + 0.5) * w) / across)} ${f(y - h + ((j + 0.5) * h) / down + long / 2)}v-${long}`,
      ),
    ),
    1.5,
  )
// The shaded side of a wall, in short strokes.
const shade = (x, y, h, w = 5, gap = 3) =>
  cut(
    copies(max(1, Math.floor((h - 4) / gap)), (k) => `M${f(x + 1)} ${f(y - h + 5 + k * gap)}l${w}-1.6`),
    0.8,
  )
const flat = (x, w, h, y = SEA, across = max(1, round(w / 8)), down = max(1, round(h / 14))) =>
  fill(`M${x} ${y}V${y - h}l1.4-2 1.4 2H${x + w - 2.8}l1.4-2 1.4 2V${y}Z`) +
  cut(`M${x + 1} ${y - h + 3.4}H${x + w - 1}`, 0.9) +
  shade(x, y - 2, h - 5, w * 0.16) +
  panes(x + w * 0.16, y - 2, w * 0.8, h - 6, across, down)
const pitched = (x, w, h, y = SEA, rise = w * 0.24) =>
  fill(`M${x} ${y}V${y - h}h${w}V${y}Z`) +
  clear(
    `M${x - 3} ${y - h + 1}L${f(x + w * 0.16)} ${f(y - h - rise)}H${f(x + w * 0.84)}L${x + w + 3} ${y - h + 1}Z`,
    ink,
    1.4,
  ) +
  cut(
    copies(round(w / 3.4), (k) => {
      const u = k / round(w / 3.4)
      return `M${f(x + w * (0.18 + u * 0.66))} ${f(y - h - rise + 1.6)}L${f(x + w * (0.02 + u))} ${f(y - h - 1)}`
    }),
    0.7,
  ) +
  panes(x + 2, y, w - 4, h, max(1, round(w / 8)), max(1, round(h / 13)))
// A stepped Dutch gable, end on to the quay.
const gabled = (x, w, h, y = SEA) => {
  const s = w / 8
  return (
    fill(
      `M${x} ${y}V${y - h}h${f(s)}v-4h${f(s)}v-4h${f(s)}v-4h${f(s / 2)}v-3h${f(s)}v3h${f(s / 2)}v4h${f(s)}v4h${f(s)}v4h${f(s)}V${y}Z`,
    ) +
    cut(`M${x + 1.4} ${y - h + 1.6}h${w - 2.8}M${x + 1.4} ${f(y - h * 0.5)}h${w - 2.8}`, 0.8) +
    panes(x + 1, y - h * 0.52, w - 2, h * 0.44, 3, 1, 4) +
    panes(x + 1, y - 7, w - 2, h * 0.36, 3, 1, 4) +
    cut(`M${x + w / 2} ${y - 1}v-5M${x + w / 2} ${f(y - h - 5)}v-2.4`, 2)
  )
}
const teeth = (x, y, w, n) =>
  cut(
    copies(n, (k) => `M${f(x + ((k + 0.5) * w) / n)} ${y - 0.4}v2.6`),
    f(w / n / 2.1),
  ).replace('stroke-width', 'stroke-linecap="butt" stroke-width')
const drum = (x, w, h, y = SEA) =>
  fill(`M${x - 2} ${y}L${x} ${y - h}h${w}L${x + w + 2} ${y}Z`) +
  teeth(x, y - h, w, 5) +
  cut(`M${x} ${y - h + 6}q${w / 2} 2.4 ${w} 0M${f(x + w * 0.5)} ${f(y - h * 0.45)}v-4`, 1.1) +
  shade(x, y - 1, h - 8, w * 0.24, 3.4)
const dome = (x, y, r) =>
  fill(
    `M${x - r} ${y}Q${x - r * 1.12} ${f(y - r * 0.9)} ${x} ${f(y - r * 1.34)}Q${x + r * 1.12} ${f(y - r * 0.9)} ${x + r} ${y}Z`,
  ) +
  line(`M${x} ${f(y - r * 1.3)}v-5`, 1.5) +
  cut(
    `M${f(x - r * 0.62)} ${y - 1}Q${f(x - r * 0.72)} ${f(y - r * 0.7)} ${f(x - r * 0.2)} ${f(y - r * 1.06)}M${f(x - r * 0.26)} ${y - 1}Q${f(x - r * 0.36)} ${f(y - r * 0.7)} ${f(x - r * 0.04)} ${f(y - r * 1.06)}`,
    0.8,
  )
// A flag flying from its staff. `x`, `y` is the foot of the staff.
const flag = (x, y, h, s = 1, color = gold) =>
  line(`M${x} ${y}v-${h}`, 1.4) +
  at(x + 0.6, y - h + 0.6, moving('flag', fill('M0 0Q5-2.4 9 0T18 0V9Q13 11.4 9 9T0 9Z', color)), s)

// ── Craft ──
const sloop = (x, y, s, flip = false) =>
  at(
    x,
    y,
    moving(
      'afloat',
      clear(
        'M-54-19Q-5-5 54-21L34-3H-32ZM-3-91Q-7-26-48-29ZM-1-84L27-33-4-22ZM23-60L48-29 24-26Z',
        ink,
        3.4,
      ) +
        line('M-7-11V-95m30 79v-51M-52-27 0-95M12-42 37-69M-52-22Q0-10 51-24M-47-18-7-83M47-21 22-60', 1.7) +
        cut('M-34-13Q0-4 41-15M-29-8l11-1m1 3 31-2M-1-76L23-34l-23 8ZM26-51l18 21-18 2Z', 1.2) +
        cut(
          copies(
            8,
            (i) => `M${f(2 + i * 2.55)} ${f(-31 - i * 0.45)}l-${f(i * 0.75 + 2)}-${f(33 - i * 4.65)}`,
          ),
          1.1,
        ) +
        fill('M-6-95C-20-103-25-89-40-94L-29-90-33-87C-19-84-17-95-6-92Z', gold),
      `--n:${f(chance(x) * 5)}`,
    ),
    s,
    flip,
  )
// A European ship at anchor, her sails furled on the yards.
const ship = (x, y, s, flip = false) =>
  at(
    x,
    y,
    moving(
      'afloat',
      line('M-45-16-68-28M-26-11V-66M2-8V-84M32-18V-62', 4.6, paper) +
        line('M-42-46h32M-37-59h22M-18-56H22M-12-74H16M21-46H43', 6.4, paper) +
        clear(
          'M-47-17L-41-13Q-6-6 24-12L27-20 40-22 44-33 54-35Q55-18 47-4Q42 6 32 8H-27Q-41 3-47-17Z',
          ink,
          2.4,
        ) +
        line('M-45-16-68-28M-26-11V-66M2-8V-84M32-18V-62', 2) +
        line('M-42-46h32M-37-59h22M-18-56H22M-12-74H16M21-46H43', 3.6) +
        line(
          'M-26-66-66-27M-26-64 2-82M2-82 32-60M32-60 52-34M-40-14-26-62-14-11M-14-9 2-78 16-10M22-15 32-58 44-24',
          1.1,
        ) +
        cut('M-38-8Q-4 0 26-5L46-9M29-15l20-4M31-20l19-5', 1.1) +
        cut(
          copies(8, (k) => `M${-32 + k * 8} ${f(-3.6 + sin(k / 2.2) * 1.8)}h2.6`),
          2.4,
        ) +
        at(2, -84, moving('flag', fill('M0-8Q6-10.4 11-8T22-8L17-4 22 0Q16 2 11 0T0 0Z', gold))),
      `--n:${f(chance(x) * 5)}`,
    ),
    s,
    flip,
  )
// A pearl boat lies to her anchor with the yard lowered along her.
const doni = (x, y, s, crew = '') =>
  at(
    x,
    y,
    crew +
      clear('M-50-13Q-40-3-24-2H24Q42-3 52-15Q48 2 34 8H-30Q-44 4-50-13Z', ink, 2) +
      rig('M4-2V-46M-34-12 36-24M4-44-44-10M4-44 46-12', 1.3) +
      cut('M-40-2Q0 5 44-4M-32 3H32', 1),
    s,
  )

// ── The scenes ──
const mannar = () => {
  const top = 74
  // Shorter water lines on each side leave a clear shaft for the diver.
  const deep = copies(13, (k) => {
    const y = top + 13 + k * 6.6,
      half = 212 * (1 - (k / 14.5) ** 2.1),
      gap = 34 + jog(k, 6)
    const a = `M${f(240 - half + jog(k, 8))} ${f(y)}H${f(262 - gap)}`,
      b = `M${f(262 + gap)} ${f(y)}H${f(240 + half + jog(k + 40, 8))}`
    return `<g opacity="${f(0.62 - k * 0.034)}">${line((262 - gap > 250 - half ? a : '') + b, k % 2 ? 0.9 : 1.4)}</g>`
  })
  const shell = (x, y, s) =>
    at(x, y, fill('M-9 0Q-10-9 0-10Q10-9 9 0Q0 4-9 0Z') + cut('M0 0V-7M-3 0-5-6M3 0 5-6', 0.9), s)
  const fish = 'M-5 0Q0-3.6 5 0L9-2.6V2.6L5 0Q0 3.6-5 0Z'
  return (
    sun(276, top - 4, 34, -90, 90) +
    fill(`M170 ${top + 4}H390V${top + 48}H170Z`, paper) +
    far(`M14 ${top}Q80 ${top - 20} 150 ${top - 7}T246 ${top}Z`) +
    shore(22, 216, top, 3) +
    fill(`M30 ${top}V52l5-3h8V45h30v4h9l5 3V${top}Z`) +
    teeth(43, 45, 30, 6) +
    cut(`M31 57H86M52 ${top - 1}v-6a4 4 0 0 1 8 0v6`, 1) +
    shade(31, top, 16, 7) +
    flag(74, 46, 22, 0.8) +
    [
      [97, 24, 19],
      [125, 26, 22],
      [155, 20, 17],
    ]
      .map(
        ([x, w, h]) =>
          fill(`M${x + 2} ${top}V${top - 9}H${x + w - 2}V${top}Z`) +
          cut(`M${x + w / 2} ${top - 1}v-5`, 3) +
          clear(
            `M${x - 3} ${top - 6}Q${f(x + w * 0.2)} ${top - h + 5} ${f(x + w * 0.3)} ${top - h}H${f(x + w * 0.7)}Q${f(x + w * 0.8)} ${top - h + 5} ${x + w + 3} ${top - 6}Q${x + w / 2} ${top - 4} ${x - 3} ${top - 6}Z`,
            ink,
            1.4,
          ) +
          cut(
            copies(
              7,
              (k) => `M${f(x + w * (0.32 + k * 0.06))} ${top - h + 2}L${f(x + (k * w) / 6)} ${top - 8}`,
            ),
            0.7,
          ),
      )
      .join('') +
    baobab(200, top + 1, 0.76) +
    palm(20, top + 2, 0.5) +
    line(`M222 ${top + 5}h200M206 ${top + 8}h30M300 ${top + 8.5}h150`, 1.3) +
    doni(368, top + 4, 0.6) +
    doni(432, top + 2, 0.42) +
    doni(
      276,
      top + 3,
      1,
      // The man who tends the rope.
      clear('M-25-1Q-26-15-19-20Q-12-15-12-1Z') +
        head(-18, -24, 3.7) +
        rig('M-19-16-27-9', 2) +
        clear('M20-3Q19-12 25-15Q31-12 31-3Z') +
        head(25, -18.6, 3.4),
    ) +
    deep +
    fill('M168 170Q206 160 246 162T330 166Q300 178 246 178T168 170Z') +
    cut('M196 169q24-3 44-2M262 171q22-1 38-3', 0.9) +
    shell(222, 163, 0.8) +
    shell(236, 165, 1) +
    shell(292, 165, 0.9) +
    shell(306, 168, 0.7) +
    line('M184 168q-4-9 1-17t-1-15M190 168q5-7 1-14M322 167q4-8-1-15t2-13', 1.6) +
    at(236, 152, moving('glint', fill('M0-9 1.8-1.8 9 0 1.8 1.8 0 9-1.8 1.8-9 0-1.8-1.8Z', gold))) +
    moving(
      'shoal',
      [
        [330, 112],
        [344, 118],
        [347, 107],
        [361, 113],
      ]
        .map(([x, y]) => at(x, y, clear(fish, ink, 3), 0.95))
        .join(''),
    ) +
    // Rope, diver and stone go down together. The surface hides what has come up.
    `<svg x="200" y="${top + 9}" width="120" height="100" viewBox="200 ${top + 9} 120 100" overflow="hidden">` +
    at(
      252,
      111,
      moving(
        'dive',
        line('M0 0V-110', 1.3) +
          // One hand on the rope, the other holding his nose, feet on the stone.
          line('M0 1Q-2 9 2 15', 3) +
          clear('M0 14Q4 11 9 14Q12 20 11 27L10 34 11.5 45H7.5L5.6 36 3 45H-1L1 34Q-1 22 0 14Z', ink, 1.6) +
          line('M10 16Q16 16 11.5 9.5', 2.4) +
          head(6.5, 7.5, 4.3) +
          fill('M2.2 7Q2 2 7 2.6Q11.6 3 10.6 7.6Q7 4.4 2.2 7Z') +
          cut('M0 28.5Q5 31 11 28', 1.6) +
          line('M11 28 16 31M14 31q4 9 11 1M14 31q5-3 11 1M16.5 33l5 4M21 32l-3 5', 1.1) +
          clear('M-3 45H12L14 53Q5 57-5 53Z', ink, 1.6),
      ),
    ) +
    [0, 1, 2, 3]
      .map((k) =>
        at(
          262 + jog(k + 3, 4),
          116,
          moving('bubble', `<circle r="${1.7 + (k % 3) * 0.7}" stroke-width="1.1"/>`, `--n:${k * 0.34}`),
        ),
      )
      .join('') +
    '</svg>'
  )
}

const goa = () => {
  const bell = (x, y, s, color, n) =>
    at(
      x,
      y,
      moving(
        'bell',
        fill('M-1.6 0H1.6Q4 2 4.4 7L6.6 11H-6.6L-4.4 7Q-4 2-1.6 0Z', color) +
          `<circle cy="12.6" r="1.8" fill="${color}" stroke="none"/>`,
        `--n:${n}`,
      ),
      s,
    )
  // The tower stage is a dark opening with the bell hung in it.
  const tower = (x, w, h, color, n) =>
    fill(`M${x} ${SEA}V${SEA - h}h${w}V${SEA}Z`) +
    fill(`M${x - 2} ${SEA - h + 1}v-3h${w + 4}v3Z`) +
    fill(`M${x + 1} ${SEA - h - 2}l${w / 2 - 1}-8 ${w / 2 - 1} 8Z`) +
    line(`M${x + w / 2} ${SEA - h - 9}v-9m-3 3.4h6`, 1.6) +
    fill(
      `M${x + 3.4} ${SEA - h + 23}V${SEA - h + 9}a${w / 2 - 3.4} ${w / 2 - 3.4} 0 0 1 ${w - 6.8} 0v14Z`,
      paper,
    ) +
    bell(x + w / 2, SEA - h + 6, 1.05, color, n) +
    cut(`M${x + 1} ${SEA - h + 27}h${w - 2}M${x + 1} ${SEA - h + 48}h${w - 2}`, 1) +
    panes(x + 2, SEA - h + 45, w - 4, 14, 2, 1, 5)
  return (
    far(`M10 ${SEA}Q60 78 120 92T236 104T330 ${SEA}Z`) +
    sun(346, 106, 42) +
    palm(28, SEA, 0.72) +
    // Our Lady of Grace, on its hill at the back of the town.
    fill(`M56 ${SEA}V112h40V${SEA}Z`) +
    fill(`M62 114V40h17v74Z`) +
    fill('M60 41v-3h21v3ZM63 38l7.5-8 7.5 8Z') +
    line('M70.5 31v-9m-3 3.4h6', 1.6) +
    cut('M63 58h15M63 76h15M63 94h15', 1) +
    panes(63, 56, 15, 14, 1, 1, 7) +
    panes(63, 74, 15, 14, 1, 1, 6) +
    panes(63, 92, 15, 14, 1, 1, 6) +
    pitched(82, 26, 22) +
    pitched(38, 22, 14) +
    // The Sé, with both its towers.
    fill(`M126 ${SEA}V62h54V${SEA}Z`) +
    fill('M136 63V50Q136 44 142 44H164Q170 44 170 50V63Z') +
    fill('M140 45 153 34 166 45Z') +
    line('M153 35v-9m-3 3.4h6', 1.6) +
    cut('M127 66H179M127 92H179M144 128V104a9 9 0 0 1 18 0v24M137 60H169', 1.1) +
    cut('M134 68V90M144 68V90M162 68V90M172 68V90M134 94V126M172 94V126', 0.8) +
    panes(144, 90, 18, 18, 1, 1, 9) +
    `<circle cx="153" cy="53" r="3.4" fill="${paper}" stroke="none"/>` +
    tower(108, 20, 72, ink, 0.5) +
    tower(178, 20, 72, gold, 0) +
    pitched(200, 24, 18) +
    // The Viceroys' Arch at the landing.
    fill(`M228 ${SEA}V80h50V${SEA}Z`) +
    fill('M224 81v-4h58v4ZM240 78V62h26v16Z') +
    fill('M237 63 253 52 269 63Z') +
    fill(`M240 ${SEA + 1}V103a13 13 0 0 1 26 0V${SEA + 1}Z`, paper) +
    cut('M229 85H277M233 126V90M273 126V90', 1) +
    fill('M248 77V69a5 5 0 0 1 10 0v8Z', paper) +
    fill('M251 77q-1-6 2-8.4q3 2.4 2 8.4Z') +
    shore(14, 300, SEA, 5) +
    waves(238, 214, 11) +
    sloop(396, 140, 0.8) +
    moving(
      'flock',
      [
        [0, 0],
        [15, -7],
        [27, 3],
        [36, -10],
        [51, -2],
      ]
        .map(([x, y], k) => at(210 + x, 36 + y, moving('wing', bird(0, 0, 0.78), `--n:${k * 0.13}`)))
        .join(''),
    )
  )
}

const lahari = () => {
  // Scoops on the roofs, all turned to the south-west wind.
  const scoop = (x, y, s = 1) =>
    at(
      x,
      y,
      clear('M0 1V-15L12-22V1Z', ink, 1.4) + cut('M2.4-3V-12.5L9.6-17V-3ZM4.8-4V-13M7.2-4V-14.4', 0.9),
      s,
    )
  const heron =
    line('M1-25V1M6-25 9-13 5 1', 1.7) +
    moving(
      'stoop',
      clear('M-10-36Q-2-45 11-37Q23-29 31-19Q17-20 6-23Q-9-25-10-36Z', ink, 2.6) +
        cut('M2-34Q12-32 21-24M0-30Q8-28 15-24', 1) +
        at(
          -6,
          -34,
          moving(
            'neck',
            `<path d="M3 3Q-10-3-4-14Q3-23-5-30" stroke="${paper}" stroke-width="6.5"/>` +
              line('M3 3Q-10-3-4-14Q3-23-5-30', 3.7) +
              clear('M-1-35Q-7-37-10-32L-28-27-10-28.5Q-5-26-2-29Z', ink, 1.6) +
              line('M-2-34Q5-36 11-31', 1.3) +
              at(-26, -27.4, moving('catch', fill('M0 0Q-3 4 0 9Q3 4 0 0ZM0 8-2.6 12H2.6Z', gold))),
          ),
        ),
    )
  return (
    far(`M10 ${SEA}Q120 112 220 118T470 ${SEA}Z`) +
    sun(280, 106, 42) +
    // Brick and blue tile, a seamark for the bar.
    fill(`M142 ${SEA}V96H198V${SEA}Z`) +
    dome(170, 90, 17) +
    fill('M154 97V89H186V97Z') +
    dome(150, 96, 5.6) +
    dome(190, 96, 5.6) +
    fill(`M157 ${SEA + 1}V113Q157 104 170 100Q183 104 183 113V${SEA + 1}Z`, paper) +
    line('M163 128V115Q163 109 170 107Q177 109 177 115V128', 1) +
    cut('M143 100H197M148 126V104M192 126V104', 1) +
    cut(
      copies(9, (k) => `M${155 + k * 3.6} 95l1.8-3.6 1.8 3.6`),
      0.8,
    ) +
    flat(26, 30, 26) +
    flat(52, 26, 38) +
    flat(75, 34, 24) +
    flat(106, 24, 33) +
    flat(127, 20, 19) +
    scoop(31, 102) +
    scoop(57, 90, 1.1) +
    scoop(80, 104, 0.9) +
    scoop(94, 104, 0.9) +
    scoop(111, 95) +
    palm(16, SEA, 0.62) +
    palm(210, SEA, 0.44) +
    shore(8, 226, SEA, 2) +
    waves(236, 214, 23) +
    // A river boat with a high stern and a patched square sail.
    at(
      320,
      140,
      moving(
        'afloat',
        line('M-2-4V-78M38-22 58 6', 2) +
          clear('M-34-68Q0-75 32-66Q40-42 33-15Q0-8-33-16Q-41-42-34-68Z', ink, 2) +
          line('M-38-69 36-67', 2.4) +
          cut('M-20-70Q-26-42-19-14M-2-71V-12M16-69Q22-42 16-13M-37-50Q0-56 36-48M-37-32Q0-37 36-31', 0.8) +
          `<path d="M-17-49H-4V-37H-18ZM18-30H33L32-18H17Z" fill="${paper}" opacity=".28" stroke="none"/>` +
          clear('M-60-7Q-40 0-18 0H22Q40-4 52-30L58-31Q58-6 44 8H-38Q-54 4-60-7Z', ink, 2) +
          cut('M-48-1Q-4 7 44-4M-40 4H40', 1) +
          fill('M36-14Q34-28 41-33Q47-28 45-14Z') +
          `<circle cx="41" cy="-37" r="3.8" fill="${ink}" stroke="none"/>` +
          line('M41-28 49-20', 2.2),
        '--n:1',
      ),
      0.86,
    ) +
    at(426, 160, heron) +
    reeds(448, 163, 7, 4)
  )
}

const mozambique = () =>
  far(`M250 ${SEA}Q330 112 380 117T474 ${SEA}Z`) +
  sun(304, 106, 40) +
  palm(204, SEA, 0.66) +
  baobab(228, SEA, 0.74) +
  // The college of São Paulo, away down the island.
  fill(`M160 ${SEA}V74h13V${SEA}ZM173 ${SEA}V100h24V${SEA}Z`) +
  fill('M158 75v-3h17v3ZM160 72l6.5-10 6.5 10ZM172 101l13-9 13 9Z') +
  line('M166.5 63v-8m-3 3h6', 1.5) +
  cut('M161 90h11M161 107h11', 1) +
  panes(160, 88, 13, 12, 1, 1, 6) +
  panes(174, 124, 22, 18, 3, 1, 5) +
  // The fort: long walls and pointed bastions on the coral tip.
  fill(`M20 ${SEA}L25 96H55L61 104H118L124 96H152L158 ${SEA}Z`) +
  fill('M72 105V88H104V105ZM70 89 88 79 106 89Z') +
  line('M88 80v-8m-3 3h6', 1.5) +
  teeth(26, 96, 28, 5) +
  teeth(62, 104, 56, 9) +
  teeth(125, 96, 26, 5) +
  cut('M24 103H54M124 103H153M60 112H120M55 97 61 127M124 97 119 127M40 97 42 127M138 97 137 127', 1) +
  cut(`M84 127V119a5 5 0 0 1 10 0v8`, 1.4) +
  panes(74, 103, 28, 12, 3, 1, 4) +
  clear('M19 97v-9q4-7 8 0v9Z', ink, 1.2) +
  clear('M150 97v-9q4-7 8 0v9Z', ink, 1.2) +
  shade(26, SEA, 22, 10) +
  shade(126, SEA, 22, 8) +
  flag(45, 96, 40) +
  shore(10, 250, SEA, 7) +
  waves(244, 218, 31) +
  ship(316, 138, 0.94) +
  // Humpbacks come into the Channel to breed. The clip is the surface.
  `<svg x="376" y="86" width="96" height="62" viewBox="376 86 96 62" overflow="hidden">` +
  at(
    424,
    148,
    moving(
      'fluke',
      clear(
        'M-12 34Q-8 6-3.6-12Q-14-15-24-23Q-31-29-36-41Q-25-36-15-35Q-5-34 0-27Q5-34 15-35Q25-36 36-41Q31-29 24-23Q14-15 3.6-12Q8 6 12 34Z',
        ink,
        2.6,
      ) + cut('M-4-13Q0-10 4-13M-28-33Q-16-27-6-19M28-33Q16-27 6-19M-3-2 -4 14M3-2 4 14', 1),
    ),
  ) +
  '</svg>' +
  at(424, 148, moving('ring', line('M-22 0q22-5 44 0M-34 4q34-6 68 0', 1.5)))

const mombasa = () => {
  const mtepe =
    line('M4-2Q0-40-7-80', 2.2) +
    clear('M-36-72Q-8-80 20-70Q28-44 22-16Q-6-8-32-17Q-44-44-36-72Z', ink, 2.4) +
    // Palm matting, plaited on the slant.
    `<g opacity=".85">${cut(
      'M-38-60-26-75M-40-46-13-77M-39-32 1-77M-35-20 13-74M-24-14 22-66M-10-12 25-52M5-12 26-36M-38-52-4-13M-39-38-16-14M-35-66 11-13M-27-74 21-18M-14-77 25-32M0-77 26-46M12-74 24-60',
      0.7,
    )}</g>` +
    line('M-41-73 25-71M-37-17 26-16', 2.2) +
    clear(
      'M-76-31Q-60-12-38-5Q-6 2 30-3Q46-7 58-27L62-26Q60-4 46 6Q36 11 20 11H-24Q-44 9-56-4Q-70-18-76-31Z',
      ink,
      2.2,
    ) +
    cut('M-54-8Q-8 9 52-7', 1) +
    cut(
      copies(13, (k) => `M${-40 + k * 7} ${f(1.6 + sin(k / 4) * 3)}l2.4 3.6m0-3.6-2.4 3.6`),
      0.8,
    ) +
    `<circle cx="-62" cy="-17" r="1.6" fill="${paper}" stroke="none"/>` +
    fill('M40-7Q39-19 45-23Q51-19 50-7Z') +
    `<circle cx="45" cy="-26.6" r="3.6" fill="${ink}" stroke="none"/>`
  return (
    far(`M190 ${SEA}Q270 108 350 112T474 ${SEA}Z`) +
    sun(272, 106, 42) +
    // Coral cliff, then the walls of Fort Jesus.
    fill(`M12 ${SEA}Q16 116 22 112L30 96 182 94 190 104 194 116 206 ${SEA}Z`) +
    cut(
      'M34 101l-5 11 3 13M50 99l3 12-4 14M70 100l-4 9 5 17M92 98l3 13-4 15M114 99l-4 12 4 14M136 98l5 10-3 18M158 98l-3 12 5 15M176 99l5 11-2 15',
      1,
    ) +
    cut('M40 114h9M58 107h7M78 118h9M101 108h6M122 117h9M146 107h6M166 116h8', 1) +
    fill('M24 98L30 60H66L72 72H132L138 58H176L184 96Z') +
    teeth(31, 60, 34, 6) +
    teeth(73, 72, 58, 9) +
    teeth(139, 58, 36, 6) +
    cut('M29 68H67M70 80H134M137 67H178M67 61 74 95M136 60 130 95M46 61 49 96M158 59 156 95', 1) +
    cut('M98 95V86a5 5 0 0 1 10 0v9', 1.4) +
    fill('M84 73V60h30V73ZM81 61 99 51 117 61Z') +
    cut('M85 62H113', 0.9) +
    panes(86, 72, 26, 10, 3, 1, 3.4) +
    clear('M25 62v-9q4-7 8 0v9Z', ink, 1.2) +
    clear('M171 60v-9q4-7 8 0v9Z', ink, 1.2) +
    shade(31, 96, 27, 9) +
    shade(140, 95, 27, 8) +
    flag(56, 60, 34) +
    // The old town across the harbour, low roofs and a pillar.
    flat(366, 26, 20) +
    flat(389, 22, 30) +
    flat(408, 28, 22) +
    flat(433, 20, 16) +
    fill(`M421 108Q421 76 425 66Q429 76 429 108Z`) +
    cut('M422 88h6M422 97h6', 0.9) +
    baobab(354, SEA, 0.72) +
    palm(446, SEA, 0.62) +
    shore(340, 462, SEA, 8) +
    shore(12, 206, SEA, 6) +
    waves(240, 220, 41) +
    at(264, 142, moving('crossing', moving('afloat', mtepe, '--n:0')), 0.96)
  )
}

const mocha = () => {
  // Pacing: the legs on one side go together.
  const leg = (x, near) =>
    at(x, -17, moving('pace' + (near ? '' : ' off'), line('M0 0Q1 8-.5 9T0 17M0 17h-2.2', 2.4)))
  const camel =
    leg(-6, false) +
    leg(9, false) +
    leg(-8, true) +
    leg(11, true) +
    moving(
      'nod',
      clear(
        'M-11-24Q-8-28-3-28Q1-37 6-28Q12-27 14-20L12-15Q4-13-4-14Q-11-13-15-19Q-20-24-20-33L-27-31.5Q-30-33-27-35.5L-20-38Q-16.5-38-16.6-34Q-17-26-14-23Q-13-22-11-24Z',
        ink,
        2.2,
      ),
    ) +
    clear('M-3-26Q3-30 9-26Q12-20 9-15Q3-12-3-15Q-6-20-3-26Z', gold, 1.4) +
    cut('M3-27V-14M-4-21H10', 1) +
    line('M14-21Q18-18 16-12', 1.2)
  const driver =
    at(-1, -12, moving('pace', line('M0 0V12h-2', 2.2))) +
    at(1, -12, moving('pace off', line('M0 0V12h-2', 2.2))) +
    clear('M-4-9Q-5-22 0-25Q5-22 5-9Z', ink, 2) +
    clear('M-3.6-28a3.6 3.6 0 1 1 7.2 0Z', ink, 1.4) +
    `<circle cy="-27.5" r="3.2" fill="${ink}" stroke="none"/>` +
    line('M3-18 13-22', 1.2)
  const string =
    at(-34, 0, driver) + camel + at(46, 0, camel, 0.97) + line('M-21-22Q-26-24-29-32M14-22Q18-28 20-30', 0.9)
  return (
    far(
      `M206 ${SEA}L250 100 276 108 312 82 344 104 372 88 410 108 440 96 474 ${SEA}Z`,
      'M312 84l-8 16M312 84l10 14M250 102l-9 12M372 90l-8 12M372 90l12 12M440 98l8 14',
    ) +
    sun(346, 104, 40) +
    moving('caravan', at(0, SEA, string), '--n:13') +
    moving('caravan', at(0, SEA, string), '--n:35') +
    // White houses, and the mosque of the shaykh who is said to have found coffee.
    fill(`M96 ${SEA}V50L99 48V38H111V48L114 50V${SEA}Z`) +
    fill('M97 49H113V45H97ZM100 38Q105 26 110 38Z') +
    line('M105 31v-7', 1.5) +
    cut('M97 60H113M97 74H113M97 90H113M100 58V52M105 58V52M110 58V52', 1) +
    cut(
      copies(4, (k) => `M${98 + k * 4} 72l2-5 2 5M${98 + k * 4} 88l2-5 2 5`),
      0.8,
    ) +
    fill(`M113 ${SEA}V102H152V${SEA}Z`) +
    dome(124, 102, 8) +
    dome(141, 102, 8) +
    cut('M114 106H151', 1) +
    panes(115, 126, 36, 16, 4, 1, 6) +
    flat(18, 26, 36) +
    flat(42, 24, 50) +
    flat(64, 32, 32) +
    flat(152, 26, 44) +
    flat(176, 24, 32) +
    flat(198, 24, 43) +
    fill('M188 97V72Q192 64 196 72V97ZM186 80H198V76H186Z') +
    cut('M189 87h6', 1) +
    // The camels go in at this gate.
    fill(`M218 ${SEA + 1}V86H254V${SEA + 1}Z`) +
    teeth(218, 86, 36, 6) +
    fill(`M226 ${SEA + 1}V108Q236 92 246 108V${SEA + 1}Z`, paper) +
    line(`M229.5 ${SEA}V110Q236 99 242.5 110V${SEA}`, 1) +
    cut('M220 92H252', 1) +
    shade(218, SEA, 30, 5) +
    palm(16, SEA, 0.56) +
    shore(10, 470, SEA, 9) +
    waves(240, 214, 53)
  )
}

const muscat = () => {
  const fire = (n) =>
    moving(
      'signal',
      copies(
        12,
        (k) =>
          `<path stroke="${gold}" stroke-width="1.5" d="M0-7v-${k % 2 ? 4 : 8}" transform="rotate(${k * 30})"/>`,
      ) + fill('M0-7Q5-1 3.4 3Q0 6-3.4 3Q-5-1 0-7Z', gold),
      `--n:${n}`,
    )
  const glimmer = (x, n) =>
    moving(
      'glimmer',
      line(
        copies(5, (k) => `M${f(x - 9 + k * 1.5 + jog(k + x, 3))} ${SEA + 10 + k * 6}h${f(18 - k * 3)}`),
        2,
        gold,
      ),
      `--n:${n}`,
    )
  const spark = (x, y, r) =>
    at(
      x,
      y,
      fill(
        `M0-${r}L${f(r / 4)}-${f(r / 4)} ${r} 0 ${f(r / 4)} ${f(r / 4)} 0 ${r}-${f(r / 4)} ${f(r / 4)}-${r} 0-${f(r / 4)}-${f(r / 4)}Z`,
      ),
    )
  return (
    // The young moon over the pass, and no sun.
    at(238, 40, fill('M8-19A21 21 0 1 0 19 9A17 17 0 1 1 8-19Z', gold)) +
    spark(196, 22, 4) +
    spark(284, 34, 5) +
    spark(262, 14, 3) +
    spark(212, 62, 3) +
    spark(306, 14, 3.4) +
    spark(174, 48, 2.6) +
    far(
      `M120 ${SEA}L150 92 172 100 196 74 216 94 238 82 258 98 284 70 306 94 330 86 360 ${SEA}Z`,
      'M196 76l-9 15M196 76l10 15M284 72l-10 16M284 72l12 17M238 84l-6 10M150 94l-7 12M330 88l8 14',
    ) +
    // The town between the rocks.
    flat(168, 24, 16) +
    flat(190, 20, 22) +
    flat(208, 28, 15) +
    flat(234, 22, 24) +
    flat(254, 26, 16) +
    flat(278, 22, 20) +
    fill('M240 105V88Q245 80 250 88V105Z') +
    palm(300, SEA, 0.4) +
    shore(150, 326, SEA, 12) +
    // Al Mirani on the left, Al Jalali on the right.
    fill(
      `M8 ${SEA + 3}L16 110 24 104 30 88 42 80 48 70 116 68 124 80 136 86 142 100 156 108 164 ${SEA + 3}Z`,
    ) +
    cut(
      'M48 74 38 90 42 104 32 124M66 73 60 92 68 108 60 126M86 72 90 90 82 106 88 126M106 74 104 90 114 106 108 126M122 84 126 100 134 110 132 126M28 100 24 122M146 106 148 124',
      1,
    ) +
    cut('M44 86l8 5M70 96l9-4M92 100l8 5M116 92l7-3M50 112l8-3M74 116l7 4M120 117l7-3M98 116l6-4', 1) +
    drum(44, 24, 32, 71) +
    fill('M66 71V52H96V71Z') +
    teeth(66, 52, 30, 5) +
    cut('M67 58H95', 1) +
    panes(68, 70, 26, 10, 3, 1, 4) +
    drum(94, 20, 25, 70) +
    fill(
      `M312 ${SEA + 3}L320 112 332 106 340 92 352 86 358 76 436 74 444 86 456 94 462 110 474 ${SEA + 3}Z`,
    ) +
    cut(
      'M360 80 350 98 354 110 344 126M380 79 376 96 384 110 376 126M402 78 408 96 400 110 406 126M424 80 420 96 430 110 424 126M442 90 446 106 454 114 452 127M334 108 332 124',
      1,
    ) +
    cut('M356 92l8 4M386 100l8-4M410 104l8 5M434 98l7-3M366 116l8-3M392 119l7 3M436 118l7-3', 1) +
    drum(356, 19, 25, 77) +
    fill('M374 77V60H408V77Z') +
    teeth(374, 60, 34, 6) +
    cut('M375 66H407', 1) +
    panes(376, 76, 30, 9, 3, 1, 4) +
    drum(406, 25, 34, 76) +
    waves(240, 222, 61) +
    line(
      copies(5, (k) => `M${f(222 + jog(k, 6))} ${SEA + 9 + k * 6}h${f(24 - k * 3)}`),
      1.8,
      gold,
    ) +
    glimmer(62, 0) +
    glimmer(414, 4) +
    sloop(216, 156, 0.5, true) +
    sloop(300, 147, 0.34) +
    at(56, 30, fire(0)) +
    at(418.5, 33, fire(4))
  )
}

const surat = () => {
  const kite = (color, tail) =>
    moving(
      'flutter',
      clear('M0-11 9.5 0 0 12-9.5 0Z', color, 2.2) +
        clear('M0 10-4.6 17H4.6Z', color, 1.4) +
        cut('M0-10V11M-8.6 0Q0-10 8.6 0', 1.1),
      `--n:${tail}`,
    )
  // Hand, string and kite turn together about the hand.
  const flown = (x, y, u, v, color, n, s = 1) =>
    at(
      x,
      y,
      moving(
        'aloft',
        line(`M0 0Q${f(u * 0.62)} ${f(v * 0.26)} ${u} ${v}`, 0.9) + at(u, v, kite(color, n), s),
        `--n:${n}`,
      ),
    )
  const flyer = (x, y) =>
    at(
      x,
      y,
      fill('M-3.6 0Q-4-10 0-13Q4-10 3.6 0Z') +
        `<circle cy="-16" r="3" fill="${ink}" stroke="none"/>` +
        line('M1-11 8-17M0-9 6-14', 1.7),
    )
  return (
    far(`M150 ${SEA}Q230 108 320 114T474 ${SEA}Z`) +
    sun(388, 104, 40) +
    // One is flown from somewhere behind the mosque.
    flown(184, 82, 34, -56, ink, 3.1, 0.66) +
    // The mosque of Khudawand Khan, and the brokers' temple.
    fill(`M150 ${SEA}V88H204V${SEA}Z`) +
    dome(177, 88, 13) +
    dome(159, 89, 7) +
    dome(195, 89, 7) +
    fill(
      `M142 ${SEA}V58h8V${SEA}ZM140 74h12v-3h-12ZM142 58q4-9 8 0ZM204 ${SEA}V58h8V${SEA}ZM202 74h12v-3h-12ZM204 58q4-9 8 0Z`,
    ) +
    cut('M151 92H203M143 66h6M143 82h6M205 66h6M205 82h6', 1) +
    fill(`M262 ${SEA}V104Q262 78 274 60Q286 78 286 104V${SEA}Z`) +
    line('M274 61v-8', 1.6) +
    cut(
      'M268 126V100Q269 82 274 68M280 126V100Q279 82 274 68M263 106H285M264 94H284M266 84H282M269 75H279',
      0.9,
    ) +
    // Surat Castle on the river.
    fill(`M30 ${SEA}V88H132V${SEA}Z`) +
    teeth(46, 88, 68, 9) +
    cut('M31 95H131', 1) +
    panes(54, 118, 52, 14, 5, 1, 4) +
    fill('M58 89V74H102V89Z') +
    teeth(58, 74, 44, 7) +
    panes(60, 88, 40, 8, 5, 1, 3.4) +
    drum(18, 27, 50) +
    drum(112, 27, 50) +
    flag(80, 74, 34) +
    pitched(146, 30, 20) +
    flat(174, 26, 25) +
    pitched(198, 34, 21) +
    flat(231, 26, 30) +
    pitched(256, 32, 18) +
    flat(286, 22, 23) +
    // The porters' banyan.
    fill(`M314 ${SEA}Q316 114 312 106H330Q326 114 329 ${SEA}Z`) +
    fill(
      'M296 108Q290 98 300 92Q302 82 314 84Q324 76 332 86Q346 86 344 97Q350 106 340 109Q318 114 296 108Z',
    ) +
    line('M302 108V126M307 108V122M336 108V126M341 107V120', 1.4) +
    cut('M302 100q6-6 12-2M316 92q7-5 13 0M328 102q5-5 11-1M312 106q6-4 11 0', 1) +
    shore(12, 352, SEA, 14) +
    waves(240, 220, 71) +
    sloop(398, 140, 0.86) +
    flyer(241, 96) +
    flyer(294, 103) +
    flown(249, 79, 45, -50, gold, 0) +
    flown(302, 86, 40, -48, ink, 1.7, 0.84)
  )
}

const madras = () => {
  const rower = (x, k) =>
    at(
      x,
      -1,
      moving(
        'pull',
        fill('M-3.6 0Q-6-10-1.5-14Q4-11 4 0Z') +
          `<circle cx="-2" cy="-17" r="3.1" fill="${ink}" stroke="none"/>` +
          line('M-1-11-9-6', 1.9),
        `--n:${k * 0.05}`,
      ),
    )
  const oar = (x, k) =>
    at(
      x,
      0,
      moving(
        'oar',
        `<path d="M6-6-13 21" stroke="${paper}" stroke-width="4"/>` +
          line('M6-6-13 21', 1.6) +
          fill('M-11 16l-6 8 3 2.6 5.4-8.4Z'),
        `--n:${k * 0.05}`,
      ),
    )
  // Planks sewn with coir over wadding. High sides, for the surf.
  const surfboat =
    copies(5, (k) => rower(-24 + k * 12, k)) +
    fill('M38-9Q36-25 42-30Q49-26 47-9Z') +
    `<circle cx="42" cy="-34" r="3.6" fill="${ink}" stroke="none"/>` +
    line('M42-25 54-17M34-32 74 10', 1.9) +
    clear('M-58-15Q-42-2 0-1Q42-2 58-17Q56 4 40 13Q22 18 0 18T-40 13Q-54 4-58-15Z', ink, 2.4) +
    cut('M-50-5Q-30 6 0 7T50-6M-46 4Q-26 12 0 12T44 4', 0.9) +
    cut(
      copies(
        17,
        (k) => `M${f(-44 + k * 5.5)} ${f(3 + 5.6 * (1 - ((k - 8) / 8) ** 2) - 3.6)}l2.2 3.6m0-3.6-2.2 3.6`,
      ),
      0.8,
    ) +
    copies(5, (k) => oar(-26 + k * 12, k))
  return (
    far(`M10 ${SEA}Q140 112 260 118T474 ${SEA}Z`) +
    sun(372, 104, 38) +
    palmyra(24, SEA, 0.72) +
    palmyra(262, SEA, 0.9) +
    palmyra(280, SEA, 0.68) +
    // The town temple, north of the fort.
    fill(`M210 ${SEA}V108H250V${SEA}ZM214 109L221 62H239L246 109Z`) +
    fill('M219 63Q230 48 241 63Z') +
    cut('M213 100H247M214 90H246M216 81H244M217 72H243M218 65H242', 1.1) +
    cut(
      copies(4, (j) => copies(5, (k) => `M${f(219 + j * 0.8 + k * (5.4 - j * 0.4))} ${98 - j * 9.2}v-4`)),
      1.4,
    ) +
    cut(`M225 ${SEA}V115h10v13`, 1.4) +
    // Fort St George: the Fort House stands inside four low walls.
    fill(`M88 112V74H150V112Z`) +
    fill('M84 75v-3h70v3ZM106 73V62h26v11Z') +
    cut('M89 78H149M89 94H149M107 66H131', 1) +
    panes(90, 93, 58, 13, 7, 1, 6) +
    panes(90, 110, 58, 13, 7, 1, 6) +
    fill(`M36 ${SEA}L40 104H198L202 ${SEA}Z`) +
    teeth(62, 104, 112, 16) +
    fill(`M28 ${SEA}L34 97H60L68 ${SEA}ZM170 ${SEA}L178 97H204L210 ${SEA}Z`) +
    teeth(35, 97, 24, 4) +
    teeth(179, 97, 24, 4) +
    cut('M33 104H62M176 104H206M68 111H170M47 98 48 127M191 98 190 127', 1) +
    cut(`M113 ${SEA}V118a6 6 0 0 1 12 0v10`, 1.5) +
    shade(34, SEA, 24, 9) +
    flag(162, 104, 64, 1.15) +
    shore(14, 312, SEA, 15) +
    // The surf runs in along the open beach.
    waves(240, 220, 83, SEA + 9, 8) +
    moving(
      'breaker',
      clear(
        'M196 160Q226 158 250 149Q282 134 318 134Q352 135 384 148Q412 158 440 159Q410 166 372 165Q330 168 288 166Q238 168 196 160Z',
        ink,
        4,
      ) +
        cut(
          'M226 160Q262 154 288 145M250 162Q286 156 312 147M284 163Q316 158 338 150M322 163Q348 159 362 154M354 163Q376 160 390 156',
          1,
        ) +
        fill('M236 156q-4-6 2-8q1-6 7-5q4-5 9-1q7-4 10 2q-13 5-28 12Z'),
    ) +
    at(326, 138, moving('ride', surfboat), 0.94)
  )
}

const aceh = () => {
  // Three roofs of thatch, one above another.
  const tier = (x, y, w, h, top) =>
    clear(
      `M${x - w} ${y}Q${x - w * 0.62} ${f(y - h * 0.42)} ${x - top} ${y - h}H${x + top}Q${x + w * 0.62} ${f(y - h * 0.42)} ${x + w} ${y}Q${x} ${y + 3} ${x - w} ${y}Z`,
      ink,
      1.8,
    ) +
    cut(
      copies(round(w / 3), (k) => {
        const u = (k + 0.5) / round(w / 3) - 0.5
        return `M${f(x + u * top * 1.9)} ${y - h + 2}L${f(x + u * w * 1.72)} ${y - 2}`
      }),
      0.7,
    )
  const stilt = (x, w, h, s = 1) =>
    at(
      x,
      SEA,
      line(
        copies(4, (k) => `M${f(2 + (k * (w - 4)) / 3)} 0V-10`),
        1.8,
      ) +
        fill(`M0-9V-${h}H${w}V-9Z`) +
        panes(1, -9, w - 2, h - 10, 3, 1, 4) +
        clear(`M-6-${h + 15}Q${w / 2}-${h + 8} ${w + 6}-${h + 15}L${w + 2}-${h - 2}H-2Z`, ink, 1.6) +
        cut(
          copies(round(w / 3.4), (k) => `M${f(1 + k * 3.4)}-${h + 10}V-${h + 0.6}`),
          0.7,
        ),
      s,
    )
  const elephant =
    clear(
      'M-30-34Q-30-46-20-49Q-12-50-9-45Q4-54 19-47Q34-40 34-20L33 3H22L21-9Q16-13 12-11V3H2L1-12Q-3-11-6-13V3H-16L-17-14Q-22-17-26-21Q-31-26-30-34Z',
      ink,
      3,
    ) +
    line('M30-37Q39-30 37-13', 1.8) +
    at(
      -17,
      -42,
      moving('ear', clear('M0 0Q9-3 11 7Q10 17 3 19Q-3 13-2 5Z', ink, 1.8) + cut('M2 5Q7 6 6.5 13', 0.9)),
    ) +
    `<circle cx="-22.5" cy="-36" r="1.3" fill="${paper}" stroke="none"/>` +
    line('M-27-23Q-32-18-39-20', 4.4, paper) +
    line('M-25-24Q-32-18-39-20', 2.2) +
    at(
      -27,
      -30,
      moving(
        'trunk',
        `<circle cy="-1.5" r="7" fill="${ink}" stroke="none"/>` +
          fill('M4-10Q-6-10-9-19Q-12-32-4-41L0-39Q-6-31-3.6-20Q-1-11 8-4L5 4Q-2 6-5 0Z') +
          cut('M-6-15l4-1.6M-8.4-21h4.2M-8.6-27h4M-7-33l3.6 1', 0.8),
      ),
    ) +
    `<g fill="none">${[
      'M-28-70Q-18-92 2-62',
      'M-28-70Q-12-102 18-62',
      'M-28-70Q-22-82-12-62',
      'M-28-70Q-4-108 31-56',
    ]
      .map(
        (d, k) => `<path class="spray" pathLength="60" style="--n:${k * 0.12}" stroke-width="2" d="${d}"/>`,
      )
      .join('')}</g>`
  return (
    sun(312, 66, 30, -110, 110) +
    `<path d="M152 ${SEA}Q196 116 226 84Q246 60 260 44L268 47 276 43Q296 66 322 86Q372 118 440 ${SEA}Z" fill="${paper}" stroke="none"/>` +
    far(
      `M152 ${SEA}Q196 116 226 84Q246 60 260 44L268 47 276 43Q296 66 322 86Q372 118 440 ${SEA}Z`,
      'M262 48Q250 70 234 88M266 50Q260 76 250 96M271 50Q276 74 272 100M276 48Q290 72 296 96M280 50Q302 74 318 96M322 90Q340 104 352 112M226 88Q212 104 196 114',
    ) +
    palm(70, SEA, 0.94) +
    // The great mosque, before the domes.
    fill(`M100 ${SEA}V104H176V${SEA}Z`) +
    panes(102, 126, 72, 18, 8, 1, 9) +
    tier(138, 106, 52, 22, 27) +
    fill('M114 86V80H162V86Z') +
    tier(138, 82, 35, 18, 17) +
    fill('M124 65V60H152V65Z') +
    tier(138, 62, 23, 26, 1.4) +
    line('M138 37v-10', 1.7) +
    `<circle cx="138" cy="28" r="2" fill="${ink}" stroke="none"/>` +
    stilt(22, 36, 24) +
    stilt(194, 32, 21) +
    stilt(238, 34, 24) +
    palm(184, SEA, 0.72, true) +
    palm(286, SEA, 0.62) +
    palm(296, SEA + 1, 0.46, true) +
    palm(12, SEA, 0.6) +
    shore(8, 320, SEA, 16) +
    waves(240, 220, 97) +
    at(408, 158, elephant, 1.12) +
    cut('M364 158q11-4 22 0t22 0 22 0 22 0', 3) +
    line('M358 159q11-4 22 0t22 0 22 0 22 0M372 164q11-4 22 0t22 0 22 0', 1.6)
  )
}

const melaka = () => {
  // Matting stretched on battens. It folds down on the boom like a blind.
  const sail = (x, y, d, ribs, n) => at(x, y, moving('reef', clear(d, ink, 2) + cut(ribs, 1.1), `--n:${n}`))
  const junk =
    line('M-34-10V-60M4-8V-94M42-18V-58', 2.2) +
    sail(
      -34,
      -14,
      'M-15 0L-18-14-14-34-1-44 12-33 14-13 12 0Z',
      'M-17-8 13-7M-17-17 13-15M-15-26 12-23M-11-35 8-31',
      0.25,
    ) +
    sail(
      4,
      -12,
      'M-20 0L-25-24-20-54-2-76 19-56 25-26 21 0Z',
      'M-22-10 22-9M-24-21 24-19M-23-32 23-29M-22-43 21-39M-18-54 18-49M-11-64 11-60',
      0,
    ) +
    sail(
      42,
      -22,
      'M-11 0L-13-13-10-27 0-35 11-26 13-12 11 0Z',
      'M-12-7 12-6M-12-14 12-13M-11-21 11-20M-7-29 8-27',
      0.4,
    ) +
    clear('M-68-22L-58-10Q-10 2 34-10L50-24 70-30Q70-12 58 2Q50 11 34 13H-34Q-54 9-62-6Z', ink, 2.6) +
    cut('M-60-7Q-8 9 58-8M-50 3Q-6 12 50 2M50-20l16-5M52-14l16-5', 1) +
    // Eyes, so that the ship can see her way.
    `<circle cx="-54" cy="-3" r="3.2" fill="${paper}" stroke="none"/><circle cx="-54.5" cy="-3" r="1.4" fill="${ink}" stroke="none"/>` +
    at(4, -94, moving('flag', fill('M0-1Q6-3.4 11-1T22-1L0 5Z', gold)))
  return (
    far(`M250 ${SEA}Q330 110 400 114T474 ${SEA}Z`) +
    sun(376, 104, 42) +
    // St Paul's Hill.
    fill(`M36 ${SEA}Q62 118 84 96Q104 76 134 72H176Q202 78 216 98Q228 116 252 ${SEA}Z`) +
    cut(
      'M92 96q-12 10-20 24M112 86q-10 14-16 34M136 80q-6 16-8 30M190 86q8 10 11 18M204 98q8 10 13 24M164 80q2 10 0 18',
      0.9,
    ) +
    fill('M134 74V52H172V74ZM130 53 153 40 176 53Z') +
    fill('M170 74V34H184V74ZM168 35v-3h18v3Z') +
    line('M153 41v-8m-3 3h6M177 32v-7', 1.5) +
    cut('M135 57H171M148 74V66a5 5 0 0 1 10 0v8M171 48h12M171 60h12', 1) +
    panes(171, 46, 12, 10, 1, 1, 5) +
    panes(171, 58, 12, 9, 1, 1, 4) +
    panes(136, 71, 34, 11, 4, 1, 4) +
    palm(74, 108, 0.42) +
    palm(214, 100, 0.46, true) +
    // The Stadthuys at its foot.
    clear(`M142 ${SEA}V100H232V${SEA}Z`, ink, 1.6) +
    clear('M138 101L150 82H224L236 101Z', ink, 1.6) +
    cut(
      copies(19, (k) => `M${151 + k * 4} 84L${f(142 + k * 5.1)} 99`),
      0.7,
    ) +
    panes(144, 114, 86, 11, 10, 1, 5) +
    panes(144, 127, 86, 11, 10, 1, 5) +
    cut('M143 114.5H231', 0.9) +
    fill('M179 84V70H195V84ZM177 71 187 62 197 71Z') +
    `<circle cx="187" cy="76" r="3.4" fill="${paper}" stroke="none"/>` +
    line('M187 76v-2.2h1.6', 0.9) +
    // The old Portuguese gate and wall.
    fill(`M58 ${SEA}V104H92V${SEA}Z`) +
    fill('M56 105v-4h38v4ZM66 102 75 94 84 102Z') +
    cut(`M68 ${SEA}V117a7 7 0 0 1 14 0v11M60 108H90`, 1.4) +
    fill(`M92 ${SEA}V113H142V${SEA}Z`) +
    teeth(92, 113, 50, 8) +
    // The bridge, and the trading street over the river.
    line(`M232 122Q250 112 270 122M232 126Q250 117 270 126M240 121V130M250 118V130M260 121V130`, 1.8) +
    pitched(268, 24, 17, SEA, 9) +
    pitched(291, 22, 22, SEA, 9) +
    pitched(312, 26, 16, SEA, 9) +
    shore(20, 236, SEA, 18) +
    shore(262, 346, SEA, 19) +
    waves(240, 220, 103) +
    at(384, 146, moving('afloat', junk, '--n:0'), 0.96)
  )
}

const batavia = () => {
  const lift = 58
  const bridge =
    // The leaf, with its chain kept upright as it rises.
    at(
      216,
      118,
      moving(
        'leaf',
        clear('M0-2H50V3H0Z', ink, 2) +
          cut(
            copies(9, (k) => `M${5 + k * 5}-1.5v4`),
            0.8,
          ) +
          line('M4-2V-9M20-2V-9M36-2V-9M48-2V-9M0-9H50', 1.2) +
          at(46, 0, moving('plumb', line('M0 0V-42', 1.1))),
      ),
    ) +
    clear(`M210 ${SEA}V78H215V${SEA}ZM219 ${SEA}V78H224V${SEA}Z`, ink, 1.6) +
    fill('M206 80V76H228V80Z') +
    line('M215 92 219 86M215 110 219 104', 1.2) +
    at(216, 76, moving('leaf', clear('M-32-3.5H48V.5H-32Z', ink, 1.8) + clear('M-36-6H-24V4H-36Z', ink, 1.4)))
  const prow = moving(
    'through',
    line('M0-2V-58', 1.8) +
      clear('M-2-56Q22-36 17-10Q6-6-2-9Z', ink, 1.8) +
      cut('M2-48Q14-32 12-12M1-36Q7-26 6-12', 0.9) +
      clear('M-15-9Q0-5 15-9Q12 6 0 9Q-12 6-15-9Z', ink, 2) +
      cut('M0-5V8M-9-5Q-7 3-1 7M9-5Q7 3 1 7', 1) +
      fill('M-9-8Q-10-17-6-20Q-2-17-3-8Z') +
      `<circle cx="-6" cy="-22.5" r="3" fill="${ink}" stroke="none"/>`,
  )
  return (
    far(
      `M214 ${SEA}Q262 106 292 78Q302 68 310 72Q334 100 380 112T474 ${SEA}Z`,
      'M300 76Q288 94 276 106M306 76Q306 92 300 108M312 78Q322 94 336 106',
    ) +
    sun(384, 104, 40) +
    // The Church of the Cross, eight-sided under its lantern.
    fill(`M80 ${SEA}V76H138V${SEA}Z`) +
    fill('M76 77v-4h66v4ZM80 74Q86 50 104 46H114Q132 50 138 74Z') +
    fill('M103 47V33H115V47ZM101 34 109 24 117 34Z') +
    line('M109 25v-9', 1.6) +
    cut('M81 80H137M94 74Q97 56 106 48M124 74Q121 56 112 48M109 74V48M98 78V126M120 78V126', 1) +
    cut('M106 45v-7M112 45v-7', 1.8) +
    gabled(18, 25, 30) +
    gabled(42, 22, 38) +
    gabled(63, 26, 32) +
    gabled(88, 23, 40) +
    gabled(110, 25, 31) +
    gabled(134, 23, 42) +
    gabled(156, 26, 33) +
    fill(`M180 ${SEA}V112H212V${SEA}Z`) +
    cut('M181 116H211M186 122h6M198 122h6', 1) +
    // A corner of the castle guards the river mouth.
    fill(`M266 ${SEA}L270 104H298L304 111H328L332 ${SEA}Z`) +
    teeth(271, 104, 26, 5) +
    cut('M269 111H299M298 106 303 127M283 105 284 127M306 118H328', 1) +
    clear('M266 105v-9q4-7 8 0v9Z', ink, 1.2) +
    flag(290, 104, 34) +
    shore(8, 212, SEA, 21) +
    shore(264, 336, SEA, 22) +
    waves(240, 222, 113) +
    ship(398, 138, 0.94) +
    at(240, SEA, prow) +
    `<g style="--lift:-${lift}deg">${bridge}</g>`
  )
}

// Out of sight of any port.
const atSea = () =>
  sun(262, 106, 44) +
  line(`M52 ${SEA + 1}H430M76 ${SEA + 3.5}H392`, 1.2) +
  waves(240, 214, 7, SEA + 6) +
  sloop(96, 134, 0.44) +
  sloop(230, 146, 1.04) +
  sloop(388, 134, 0.36, true) +
  bird(118, 42) +
  bird(136, 56, 0.8) +
  bird(352, 54) +
  bird(372, 40, 0.8)

// Each with the height its sky starts at, so that a low town is not left under
// a band of nothing.
const scenes = [
  [mannar, 12],
  [goa, 14],
  [lahari, 38],
  [mozambique, 34],
  [mombasa, 26],
  [mocha, 20],
  [muscat, 4],
  [surat, 8],
  [madras, 34],
  [aceh, 12],
  [melaka, 22],
  [batavia, 12],
]
const drawn = new Map()
// The scene of a port, or of the open sea for any other number.
export function portScene(i) {
  const port = scenes[i] ? i : -1
  if (!drawn.has(port)) {
    const [draw, top] = scenes[port] ?? [atSea, 34]
    drawn.set(
      port,
      `<svg class="horizonCut" data-port="${port}" viewBox="0 ${top} 480 ${180 - top}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${draw()}</svg>`,
    )
  }
  return drawn.get(port)
}
// For an element that stays on the page while the player moves from port to port.
export function showScene(el, port) {
  if (el.dataset.port === String(port)) return
  el.innerHTML = portScene(port)
  el.dataset.port = port
}
// A page is drawn afresh when something on it is pressed. If it still shows the
// same port, its scene goes on from where it was.
export function keepTime(was, now) {
  if (!now) return
  const same = was?.dataset.port === now.dataset.port
  now.dataset.since = (same && was.dataset.since) || document.timeline.currentTime
  if (same) for (const a of now.getAnimations({ subtree: true })) a.startTime = +now.dataset.since
}
